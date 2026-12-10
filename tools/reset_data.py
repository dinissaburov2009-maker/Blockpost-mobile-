#!/usr/bin/env python3
"""Обнуление сайта Blockpost mobile HLTV: команды, игроки, трансферы и карты остаются.

Что происходит:
  - новости, турниры, матчи, календарь, страницы карт и рекордов переезжают в archive/
    (сборка сайта эту папку не видит, поэтому на сайте их нет);
  - data/events.json и data/news.json копируются в archive/data/ и очищаются (иначе кнопка
    «Миграция v2» в админке тут же собрала бы всё обратно);
  - вся статистика игроков и команд обнуляется (Rating, K/D, ADR, DPR, KAST, форма, награды);
  - data/ranking.json получает стартовые очки по составу (как у авто-расчёта без матчей),
    W-L = 0, prev_rank = текущее место (дельта «—»). Ручной bonus сохраняется;
  - teams.html, team-*.html и боковой рейтинг (через ranking.json) приводятся к этим данным.
Роли, подроли, капитаны, data/players.json, data/transfers.json не меняются.

Запуск из корня репозитория:
    python tools/reset_data.py            # обнулить
    python tools/reset_data.py --dry      # только показать, что изменится
    python tools/reset_data.py --zero-bonus   # заодно обнулить ручной bonus
Повторный запуск безопасен: первая копия в archive/ не перезаписывается.
"""
import glob
import os
import re
import shutil
import sys

import v2lib as V

ARCHIVE = "archive"
DRY = "--dry" in sys.argv
ZERO_BONUS = "--zero-bonus" in sys.argv
EMPTY_DATA = ("events.json", "news.json")


# ---------- перенос файлов в archive/ ----------
def move(src, dst):
    if DRY:
        return
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if os.path.exists(dst):
        os.remove(dst)
    shutil.move(src, dst)


def hide_pages():
    n = 0
    for d in ("matches", "news", "events", "calendar", "maps", "records"):
        for f in glob.glob(os.path.join(V.PAGES, d, "*.html")):
            move(f, os.path.join(ARCHIVE, "pages", d, os.path.basename(f)))
            n += 1
        p = os.path.join(V.PAGES, d)
        if not DRY and os.path.isdir(p) and not os.listdir(p):
            os.rmdir(p)
    return n


def hide_tournament_uploads():
    p = os.path.join("uploads", "tournaments")
    if not os.path.isdir(p):
        return
    for f in os.listdir(p):
        move(os.path.join(p, f), os.path.join(ARCHIVE, "uploads", "tournaments", f))
    if not DRY and not os.listdir(p):
        os.rmdir(p)


def backup_main_pages():
    """Копия общих страниц до сброса: только при первом запуске."""
    for name in ("index", "news", "matches", "events", "calendar", "maps", "records", "players", "teams"):
        src = os.path.join(V.PAGES, "main", name + ".html")
        dst = os.path.join(ARCHIVE, "main", name + ".html")
        if os.path.exists(src) and not os.path.exists(dst) and not DRY:
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy(src, dst)


def clear_data_files():
    done = []
    for name in EMPTY_DATA:
        src = os.path.join(V.DATA, name)
        if not os.path.exists(src):
            continue
        dst = os.path.join(ARCHIVE, "data", name)
        if not os.path.exists(dst) and not DRY:
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy(src, dst)
        V.write(src, "[]\n")
        done.append(name)
    return done


# ---------- общие страницы ----------
def write_main(name, body):
    path = os.path.join(V.PAGES, "main", name)
    if not os.path.exists(path):
        return
    front, _ = V.split_front(V.read(path))
    V.write(path, front + body)


def panel(title_html, inner):
    return '<div class="panel">\n<div class="panel-head">%s</div>\n%s</div>\n' % (title_html, inner)


def players_body():
    defs = (("rating", "Rating", "Rating 3.0"), ("adr", "ADR", "ADR"), ("kd", "K–D", "Разница K–D"),
            ("kills", "Убийства", "Всего убийств"), ("kpr", "K/R", "Убийства за раунд"),
            ("dpr", "D/R", "Смерти за раунд · меньше = лучше"), ("ast", "Асс.", "Всего ассистов"),
            ("apr", "A/R", "Ассисты за раунд"), ("kast", "KAST", "KAST%"), ("impact", "Impact", "Impact"))
    chips = "".join('<a href="#lb-%s">%s</a>' % (i, s) for i, s, _ in defs)
    head = ('<div class="panel pl-panel">\n<div class="panel-head">Статистика игроков<span class="pl-cap">'
            'Топ-5 по каждому показателю. Нажмите на игрока, чтобы открыть профиль</span></div>\n'
            '<nav class="pl-jump" aria-label="Быстрый переход к показателю">%s</nav>\n</div>\n' % chips)
    return head + '<div class="lb-grid">\n' + "".join(
        '<div class="lb-card" id="lb-%s">\n<div class="lb-header">%s</div>\n<div class="ev-empty">Нет данных</div>\n</div>\n' % (i, t)
        for i, _, t in defs) + "</div>\n"


def records_body():
    titles = ("Лучший рейтинг за карту", "Лучший ADR за карту", "Больше всех фрагов за карту",
              "Лучший K/D за карту", "Больше всех ассистов за карту")
    cards = "".join('<div class="panel record-panel">\n<div class="panel-head">%s</div>\n<div class="record-list">\n'
                    '<div class="ev-empty">Нет данных</div>\n</div>\n</div>\n' % t for t in titles)
    return ('<div class="panel">\n<div class="panel-head">Рекорды\n<div class="metric-tabs" style="margin:0">'
            '<a class="metric-tab is-active" href="records.html">Все турниры</a></div>\n</div>\n</div>\n'
            '<div class="records-grid">\n' + cards + "</div>\n")


def reset_maps():
    path = os.path.join(V.PAGES, "main", "maps.html")
    if not os.path.exists(path):
        return
    t = V.read(path)
    t = re.sub(r'<a class="metric-tab[^"]*" href="maps-tour-\d+\.html">.*?</a>\n?', "", t)  # вкладки турниров
    while True:  # «Лучший игрок карты»
        m = re.search(r'<a class="map-best"', t)
        if not m:
            break
        end = t.find("</a>", m.start()) + 4
        if t[end:end + 1] == "\n":
            end += 1
        t = t[:m.start()] + t[end:]
    for label, value in (("Игр", "0"), ("Банов", "0"), ("Раундов в среднем", "0.0"), ("Побед A / B", "0 / 0")):
        t = re.sub(r'(<div class="map-stats-row"><span>%s</span><b[^>]*>)[^<]*(</b>)' % re.escape(label),
                   lambda mm, v=value: mm.group(1) + v + mm.group(2), t)
    t = re.sub(r'<td class="map-wr-cell[^"]*">[^<]*<span>[^<]*</span></td>', '<td class="map-wr-empty">—</td>', t)
    V.write(path, t)


def reset_main_pages():
    news = panel("Latest News", V.empty_state("news", "Новостей пока нет", "Следи за обновлениями Blockpost mobile HLTV: новости появятся здесь."))
    write_main("index.html", news)
    write_main("news.html", news)
    write_main("matches.html", panel("Matches", V.empty_state(
        "matches", "Сыгранных матчей пока нет", "Результаты появятся здесь после первых игр.", ("calendar.html", "Календарь матчей"))))
    write_main("events.html", panel("Events", V.empty_state(
        "events", "Турниров пока нет", "Анонсы и результаты турниров появятся здесь.", ("calendar.html", "Календарь матчей"))))
    tabs = '<div class="metric-tabs" style="margin:0">\n<a class="metric-tab is-active" href="calendar.html">Все</a>\n</div>\n'
    write_main("calendar.html", panel("Календарь матчей\n" + tabs, V.empty_state(
        "calendar", "Матчей в календаре пока нет", "Расписание появится, когда матчи будут добавлены в турнир.", ("events.html", "Турниры"))))
    write_main("players.html", players_body())
    write_main("records.html", records_body())
    reset_maps()


# ---------- игроки ----------
def zero_player(text):
    t = V.MVP_BADGES.sub("", text)
    m = re.search(r'<div class="pp-stats">', t)
    if m:
        t = t[:m.start()] + '<div class="pp-stats">' + V.player_stats_inner() + "</div>" + t[V.block_end(t, m.start()):]
    had_hl = "hl-stats" in t
    gone = ("Форма", "Награды", "Достижения", "Recent Matches")
    t = V.remove_panels(t, lambda b: 'class="pform"' in b or "ach-strip" in b or "hl-stats" in b or V.head_text(b).startswith(gone))
    t = re.sub(r'<details class="panel pp-detail">.*?</details>\n?', "", t, flags=re.S)
    h = re.search(r'<div class="panel pp-hero">', t)
    if h:
        end = V.block_end(t, h.start())
        t = t[:end] + "\n" + V.player_detail_html() + ("\n" + V.ZERO_HL_PANEL if had_hl else "") + t[end:]
    return t


# ---------- команды ----------
def zero_team(text, place, entry):
    t = V.MVP_BADGES.sub("", text)
    t = V.patch_team_sub(t, place, entry)
    t = re.sub(r'<div class="team-form">.*?</div>', '<div class="team-form">\n<span class="team-form-cap">Форма</span>\n</div>', t, count=1, flags=re.S)
    m = re.search(r'<div class="team-awards">', t)
    if m:
        end = V.block_end(t, m.start())
        if t[end:end + 1] == "\n":
            end += 1
        t = t[:m.start()] + t[end:]
    for label, val, cls in (("Rating", "0.00", ' class=""'), ("K/D", "0.00", ""), ("KAST", "0.0%", "")):
        t = re.sub(r'<div class="pcard-stat"><b[^>]*>[^<]*</b><span>%s</span></div>' % re.escape(label),
                   '<div class="pcard-stat"><b%s>%s</b><span>%s</span></div>' % (cls, val, label), t)
    for label, val, cls in (("Rating", "0.00", ' class=""'), ("K/D", "0.00", "")):
        t = re.sub(r'(<span class="bstats">\s*)<b[^>]*>[^<]*</b>(\s*<span>%s</span>)' % re.escape(label),
                   lambda mm, v=val, c=cls: mm.group(1) + "<b%s>%s</b>" % (c, v) + mm.group(2), t)
    return V.remove_panels(t, lambda b: V.head_text(b).startswith("Recent Matches"))


def baseline_ranking(ranking, mains):
    """Стартовые очки: Form 0, Events 0, Maps = 40 * min(1, игроков в основе / 5), плюс bonus."""
    rows = []
    for t in ranking:
        r = V.norm_entry(t)
        bonus = 0 if ZERO_BONUS else V.fnum(r.get("bonus"))
        maps = V.jsround(V.clamp(min(1, mains.get(r["id"], 0) / 5) * 40, 0, 250))
        r.update(w=0, l=0, weeks=0, bonus=int(bonus) if bonus == int(bonus) else bonus,
                 breakdown={"form": 0, "events": 0, "maps": maps},
                 pts=V.jsround(V.clamp(maps + bonus, 0, 1000)))
        rows.append(r)
    rows.sort(key=lambda r: -r["pts"])  # sort стабильный: при равенстве остаётся прежний порядок
    for place, r in enumerate(rows, 1):
        r["prev_rank"] = place
    return rows


def main():
    V.DRY = DRY
    V.chdir_root()
    backup_main_pages()
    hidden = hide_pages()
    hide_tournament_uploads()
    cleared = clear_data_files()
    reset_main_pages()

    ranking_path = os.path.join(V.DATA, "ranking.json")
    old_rank = V.load_json(ranking_path, [])
    mains = {}
    for tid in V.list_ids("teams", "team"):
        mains[tid] = len(V.parse_team(V.read(V.team_path(tid)), tid)["main"])
    ranking = baseline_ranking(old_rank, mains)
    V.save_json(ranking_path, ranking)

    place = {r["id"]: (i, r) for i, r in enumerate(ranking, 1)}
    teams = 0
    for tid in V.list_ids("teams", "team"):
        if tid in place:
            p = V.team_path(tid)
            V.write(p, zero_team(V.read(p), place[tid][0], place[tid][1]))
            teams += 1
    players = 0
    for pid in V.list_ids("players", "player"):
        p = V.player_path(pid)
        V.write(p, zero_player(V.read(p)))
        players += 1

    tp = os.path.join(V.PAGES, "main", "teams.html")
    if os.path.exists(tp):
        V.write(tp, V.patch_teams_html(V.read(tp), ranking, clear_ratings=True))

    print("Скрыто страниц (перенесено в archive/): %d" % hidden)
    print("Очищены data-файлы (копия в archive/data/): %s" % (", ".join(cleared) or "нечего очищать"))
    print("Обнулено игроков: %d, команд: %d, команд в рейтинге: %d" % (players, teams, len(ranking)))
    print("Готово" + (" (dry-run, файлы не менялись)" if DRY else "") + ". Дальше: python tools/build.py")


if __name__ == "__main__":
    main()
