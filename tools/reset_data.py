#!/usr/bin/env python3
"""Обнуление сайта: команды, игроки, трансферы, карты остаются.
Скрываются (переносятся в archive/, на сайте их нет): новости, турниры, матчи, календарь.
Обнуляется вся статистика (рейтинги, очки, рекорды, достижения).

Запускать из корня репозитория:  python tools/reset_data.py
Безопасно запускать повторно — второй раз ничего не изменится.
"""
import glob
import os
import re
import shutil

PAGES = os.path.join("src", "pages")


def read(p):
    with open(p, encoding="utf-8", newline="") as f:
        return f.read()


def write(p, t):
    with open(p, "w", encoding="utf-8", newline="") as f:
        f.write(t)


DIV = re.compile(r"<div\b|</div>")


def block_end(t, start):
    """Индекс сразу после </div>, который закрывает <div>, начинающийся в позиции start."""
    depth = 0
    for m in DIV.finditer(t, start):
        depth += 1 if m.group(0) != "</div>" else -1
        if depth == 0:
            return m.end()
    raise ValueError("не найден закрывающий </div>")


def head_text(block):
    m = re.search(r'class="panel-head[^"]*">(.*?)</div>', block, re.S)
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", m.group(1))).strip() if m else ""


def remove_panels(t, heads):
    """Удаляет панели верхнего уровня, заголовок которых начинается с одного из heads."""
    pos = 0
    while True:
        m = re.compile(r'<div class="panel"[^>]*>').search(t, pos)
        if not m:
            return t
        end = block_end(t, m.start())
        block = t[m.start():end]
        if any(head_text(block).startswith(h) for h in heads):
            # убираем и перевод строки после блока
            if t[end:end + 1] == "\n":
                end += 1
            t = t[:m.start()] + t[end:]
            pos = m.start()
        else:
            pos = m.end()


def split_front(t):
    """Файл страницы: '---\\n...\\n---\\n' + содержимое."""
    end = t.find("\n---\n", 4)
    return t[:end + 5], t[end + 5:]


def tail_of(body):
    """Хвост страницы (<style>/<script> после содержимого) — оставляем как есть."""
    idx = [i for i in (body.find("<style"), body.find("<script")) if i >= 0]
    return body[min(idx):] if idx else ""


EMPTY = '<div class="ev-empty">{}</div>\n'


# ---------- скрытие страниц ----------
# Всё лишнее не удаляется, а переезжает в папку archive/ — сборка сайта её не видит,
# поэтому на сайте этого нет. Чтобы вернуть страницу, переместите файл обратно в src/pages/...
ARCHIVE = "archive"


def move(src, dst):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if os.path.exists(dst):
        os.remove(dst)
    shutil.move(src, dst)


def hide_pages():
    n = 0
    for d in ("matches", "news", "events", "calendar", "maps", "records"):
        for f in glob.glob(os.path.join(PAGES, d, "*.html")):
            move(f, os.path.join(ARCHIVE, "pages", d, os.path.basename(f)))
            n += 1
        p = os.path.join(PAGES, d)
        if os.path.isdir(p) and not os.listdir(p):
            os.rmdir(p)
    return n


def hide_tournament_uploads():
    p = os.path.join("uploads", "tournaments")
    if os.path.isdir(p):
        dst = os.path.join(ARCHIVE, "uploads", "tournaments")
        os.makedirs(dst, exist_ok=True)
        for f in os.listdir(p):
            move(os.path.join(p, f), os.path.join(dst, f))
        os.rmdir(p)


def backup_main_pages():
    """Копия оригинальных общих страниц (список матчей, новости и т.д.) — только при первом запуске."""
    for name in ("index", "news", "matches", "events", "calendar", "maps", "records", "players", "teams"):
        src = os.path.join(PAGES, "main", name + ".html")
        dst = os.path.join(ARCHIVE, "main", name + ".html")
        if os.path.exists(src) and not os.path.exists(dst):
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy(src, dst)


# ---------- общие страницы ----------
def write_main(name, body_html):
    path = os.path.join(PAGES, "main", name)
    front, body = split_front(read(path))
    write(path, front + body_html + tail_of(body))


def news_body():
    return ('<div class="panel">\n<div class="panel-head">Latest News</div>\n'
            + EMPTY.format("Новостей пока нет") + "</div>\n")


def reset_main_pages():
    write_main("index.html", news_body())
    write_main("news.html", news_body())
    write_main("matches.html",
               '<div class="panel">\n<div class="panel-head">Matches</div>\n'
               + EMPTY.format("Матчей пока нет") + "</div>\n")
    write_main("events.html",
               '<div class="panel">\n<div class="panel-head">Events</div>\n'
               + EMPTY.format("Турниров пока нет") + "</div>\n")
    write_main("calendar.html",
               '<div class="panel">\n<div class="panel-head">Календарь матчей</div>\n'
               + EMPTY.format("Матчей в календаре пока нет") + "</div>\n")

    records = "".join(
        '<div class="panel record-panel">\n<div class="panel-head">%s</div>\n%s</div>\n'
        % (h, EMPTY.format("Рекордов пока нет"))
        for h in ("Лучший рейтинг за карту", "Больше всех фрагов за карту",
                  "Лучший K/D за карту", "Больше всех ассистов за карту"))
    write_main("records.html",
               '<div class="panel">\n<div class="panel-head">Records</div>\n</div>\n'
               '<div class="records-grid">\n' + records + "</div>\n")

    fix_compare()
    reset_players_list()
    reset_maps()
    reset_teams_list()


def reset_players_list():
    path = os.path.join(PAGES, "main", "players.html")
    t = read(path)
    pos = 0
    while True:
        m = re.compile(r'<div class="lb-card">').search(t, pos)
        if not m:
            break
        end = block_end(t, m.start())
        block = t[m.start():end]
        hm = re.search(r'<div class="lb-header">.*?</div>', block, re.S)
        new = '<div class="lb-card">\n' + hm.group(0) + "\n" + EMPTY.format("Нет данных") + "</div>"
        t = t[:m.start()] + new + t[end:]
        pos = m.start() + len(new)
    write(path, t)


def reset_maps():
    path = os.path.join(PAGES, "main", "maps.html")
    t = read(path)
    # вкладки турниров -> остаётся только «Все турниры»
    t = re.sub(r'(<a class="metric-tab" href="maps-tour-\d+\.html">.*?</a>\n?)', "", t)
    # лучший игрок карты
    pos = 0
    while True:
        m = re.compile(r'<a class="map-best"').search(t, pos)
        if not m:
            break
        end = t.find("</a>", m.start()) + 4
        if t[end:end + 1] == "\n":
            end += 1
        t = t[:m.start()] + t[end:]
        pos = m.start()

    for label, value in (("Игр", "0"), ("Банов", "0"), ("Раундов в среднем", "0.0"), ("Побед A / B", "0 / 0")):
        t = re.sub(r'(<div class="map-stats-row"><span>%s</span><b[^>]*>)[^<]*(</b>)' % re.escape(label),
                   lambda mm, v=value: mm.group(1) + v + mm.group(2), t)
    # таблица «Винрейт команд по картам»: все клетки пустые
    t = re.sub(r'<td class="map-wr-cell[^"]*">[^<]*<span>[^<]*</span></td>', '<td class="map-wr-empty">—</td>', t)
    write(path, t)


def reset_teams_list():
    path = os.path.join(PAGES, "main", "teams.html")
    t = read(path)
    t = re.sub(r"(\d+)(\s*<span style=\"font-size: 11px[^>]*>pts)", r"0\2", t)
    write(path, t)



# ---------- сравнение игроков ----------
COMPARE_JS = """
<div id="cmpResult"></div>
<script>
(function () {
  var form = document.getElementById('cmpForm');
  var out = document.getElementById('cmpResult');
  var selA = form.querySelector('select[name=a]');
  var selB = form.querySelector('select[name=b]');
  var LOWER_IS_BETTER = ['Смертей/матч'];

  function load(id) {
    return fetch('player-' + id + '.html').then(function (r) {
      if (!r.ok) throw new Error('нет страницы игрока ' + id);
      return r.text();
    }).then(function (txt) {
      var d = new DOMParser().parseFromString(txt, 'text/html');
      var team = d.querySelector('.pp-team span');
      var stats = [];
      d.querySelectorAll('.pp-stats .pp-stat').forEach(function (s) {
        stats.push({ label: s.querySelector('span').textContent.trim(), val: s.querySelector('b').textContent.trim() });
      });
      return { id: id, nick: d.querySelector('.pp-name').textContent.trim(),
               team: team ? team.textContent.trim() : '', stats: stats };
    });
  }
  function num(v) { return parseFloat(String(v).replace('%', '').replace(',', '.')) || 0; }
  function link(id) { return 'player-' + id + '.html'; }
  function esc(s) { var e = document.createElement('div'); e.textContent = s; return e.innerHTML; }

  function render(a, b) {
    var rows = a.stats.map(function (sa, i) {
      var sb = b.stats[i] || { val: '—' };
      var x = num(sa.val), y = num(sb.val), low = LOWER_IS_BETTER.indexOf(sa.label) >= 0;
      var aBetter = x !== y && (low ? x < y : x > y), bBetter = x !== y && (low ? y < x : y > x);
      return '<div class="cmp-row"><div class="cmp-val' + (aBetter ? ' is-better' : '') + '">' + esc(sa.val) + '</div>' +
             '<div class="cmp-label">' + esc(sa.label) + '</div>' +
             '<div class="cmp-val is-right' + (bBetter ? ' is-better' : '') + '">' + esc(sb.val) + '</div></div>';
    }).join('');
    out.innerHTML = '<div class="panel"><div class="cmp-head">' +
      '<a class="cmp-side" href="' + link(a.id) + '"><span class="cmp-nick">' + esc(a.nick) + '</span><span class="cmp-team">' + esc(a.team) + '</span></a>' +
      '<span class="cmp-mid">VS</span>' +
      '<a class="cmp-side is-right" href="' + link(b.id) + '"><span class="cmp-nick">' + esc(b.nick) + '</span><span class="cmp-team">' + esc(b.team) + '</span></a>' +
      '</div><div class="cmp-rows">' + rows + '</div></div>';
  }
  function msg(t) { out.innerHTML = '<div class="panel"><div class="ev-empty">' + t + '</div></div>'; }

  function run() {
    var a = selA.value, b = selB.value;
    history.replaceState(null, '', a || b ? '?a=' + a + '&b=' + b : location.pathname);
    if (!a || !b) { out.innerHTML = ''; return; }
    if (a === b) { msg('Выберите двух разных игроков'); return; }
    msg('Загрузка…');
    Promise.all([load(a), load(b)]).then(function (r) { render(r[0], r[1]); })
      .catch(function () { msg('У одного из игроков нет страницы профиля — сравнить нельзя'); });
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
  selA.addEventListener('change', run);
  selB.addEventListener('change', run);
  var q = new URLSearchParams(location.search);
  if (q.get('a')) selA.value = q.get('a');
  if (q.get('b')) selB.value = q.get('b');
  if (selA.value && selB.value) run();
})();
</script>
"""


def fix_compare():
    path = os.path.join(PAGES, "main", "compare.html")
    t = read(path)
    if "cmpResult" in t:
        return
    t = re.sub(r'<form action="index\.php" class="cmp-form" method="get">\n', '<form class="cmp-form" id="cmpForm">\n', t)
    t = t.replace('<input name="page" type="hidden" value="compare"/>\n', "")
    end = t.rindex("</form>")
    end = block_end(t, t.rindex('<div class="panel">', 0, end))
    t = t[:end] + "\n" + COMPARE_JS + t[end:]
    write(path, t)


# ---------- игроки ----------
ZERO_PLAYER_STATS = (
    '<div class="pp-stats">\n'
    '<div class="pp-stat"><b class="is-green">0.00</b><span>Rating</span></div>\n'
    '<div class="pp-stat"><b>0.00</b><span>K/D</span></div>\n'
    '<div class="pp-stat"><b>0.0%</b><span>KAST</span></div>\n'
    '<div class="pp-stat"><b>0.0</b><span>Убийств/матч</span></div>\n'
    '<div class="pp-stat"><b>0.0</b><span>Смертей/матч</span></div>\n'
    '</div>')

ZERO_HL_PANEL = (
    '<div class="panel" style="display:none">\n'
    '<div class="panel-head">Показатели <span style="font-weight:600;font-size:10px;color:var(--dim);'
    'letter-spacing:.5px">за всё время</span></div>\n<div class="panel-body hl-stats">\n'
    + "".join('<div class="hl-row">\n<span class="hl-label">%s</span>\n'
               '<div class="hl-bar"><i style="width:2%%;background:#dc2626"></i></div>\n'
               '<span class="hl-val">%s</span>\n</div>\n' % (a, b)
               for a, b in (("Rating", "0.00"), ("K/D", "0.00"), ("KAST", "0.0"),
                            ("Убийств/матч", "0.0"), ("Смертей/матч", "0.0")))
    + "</div>\n</div>\n")


MVP_BADGES = re.compile(r'\s*<span class="(?:pp-mvp|pcard-mvp|bcard-mvp)"[^>]*>.*?</span>', re.S)


def reset_player(path):
    t = read(path)
    t = MVP_BADGES.sub("", t)  # плашка «MVP ×N» возле ника
    # 1) верхние цифры
    m = re.search(r'<div class="pp-stats">', t)
    if m:
        t = t[:m.start()] + ZERO_PLAYER_STATS + t[block_end(t, m.start()):]
    # 2) убрать форму, достижения, последние матчи
    t = remove_panels(t, ("Форма", "Достижения", "Recent Matches"))
    # 3) панель «Показатели» -> нулевая
    pos = 0
    while True:
        m = re.compile(r'<div class="panel"[^>]*>').search(t, pos)
        if not m:
            break
        end = block_end(t, m.start())
        if head_text(t[m.start():end]).startswith("Показатели"):
            if t[end:end + 1] == "\n":
                end += 1
            t = t[:m.start()] + ZERO_HL_PANEL + t[end:]
            break
        pos = m.end()
    write(path, t)


# ---------- команды ----------
def reset_team(path):
    t = read(path)
    t = MVP_BADGES.sub("", t)  # плашка «★ MVP ×N» в карточке игрока
    # шапка: очки / недели / победы-поражения
    t = re.sub(r'(<span>Points <b style="color:#fff">)\d+(</b></span>)', r"\g<1>0\2", t)
    t = re.sub(r"<span>Weeks \d+</span>", "<span>Weeks 0</span>", t)
    t = re.sub(r'(<span style="color:var\(--green\)">)\d+W(</span>)', r"\g<1>0W\2", t)
    t = re.sub(r'(<span style="color:var\(--red-hi\)">)\d+L(</span>)', r"\g<1>0L\2", t)
    # форма (В/П) -> пусто
    t = re.sub(r'<a class="form-pill [^"]*"[^>]*>.*?</a>\n?', "", t)
    # карточки основного состава
    t = re.sub(r'<div class="pcard-stat"><b[^>]*>[\d.]+</b><span>Rating</span></div>',
               '<div class="pcard-stat"><b class="is-low">0.00</b><span>Rating</span></div>', t)
    t = re.sub(r'<div class="pcard-stat"><b[^>]*>[\d.]+</b><span>K/D</span></div>',
               '<div class="pcard-stat"><b>0.00</b><span>K/D</span></div>', t)
    t = re.sub(r'<div class="pcard-stat"><b[^>]*>[\d.]+%</b><span>KAST</span></div>',
               '<div class="pcard-stat"><b>0.0%</b><span>KAST</span></div>', t)
    # карточки запаса
    t = re.sub(r'(<span class="bstats">\n)<b[^>]*>[\d.]+</b>(\n<span>Rating</span>)',
               r'\1<b class="is-low">0.00</b>\2', t)
    t = re.sub(r'(<span class="bstats">\n)<b[^>]*>[\d.]+</b>(\n<span>K/D</span>)',
               r'\1<b>0.00</b>\2', t)
    # награды команды (трофеи за турниры)
    m = re.search(r'<div class="team-awards">', t)
    if m:
        end = block_end(t, m.start())
        if t[end:end + 1] == "\n":
            end += 1
        t = t[:m.start()] + t[end:]
    # последние матчи
    t = remove_panels(t, ("Recent Matches",))
    write(path, t)


def main():
    if not os.path.isdir(PAGES):
        raise SystemExit("Запускайте из корня репозитория (там, где лежит папка src).")
    backup_main_pages()
    deleted = hide_pages()
    hide_tournament_uploads()
    reset_main_pages()
    players = glob.glob(os.path.join(PAGES, "players", "player-*.html"))
    teams = glob.glob(os.path.join(PAGES, "teams", "team-*.html"))
    for p in players:
        reset_player(p)
    for p in teams:
        reset_team(p)
    print("Скрыто страниц (перенесено в archive/): %d" % deleted)
    print("Обнулено игроков: %d, команд: %d" % (len(players), len(teams)))


if __name__ == "__main__":
    main()
