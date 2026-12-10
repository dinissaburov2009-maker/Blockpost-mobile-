#!/usr/bin/env python3
"""Общие функции для tools/reset_data.py, tools/move_to_reserve.py и tools/migrate_v2.py
(Blockpost mobile HLTV). Сам по себе не запускается.

Разметка здесь повторяет генераторы assets/admin-core.js (buildPlayerPage, buildTeamPage,
buildTeamsListBlock, teamRankSub, playerDetailHtml и т.д.): так страницы, которые правят
скрипты, остаются такими же, какими их собирает админка.
"""
import calendar
import datetime
import html
import json
import math
import os
import re

PAGES = os.path.join("src", "pages")
DATA = "data"
DRY = False  # True -> файлы не записываются (режим --dry)


# ---------------------------------------------------------------- файлы
def chdir_root():
    """Переходит в корень репозитория (на уровень выше папки tools)."""
    here = os.path.dirname(os.path.abspath(__file__))
    os.chdir(os.path.dirname(here) if os.path.basename(here) == "tools" else here)
    if not os.path.isdir(PAGES):
        raise SystemExit("Запускайте из корня репозитория (там, где лежит папка src).")


def read(path):
    with open(path, encoding="utf-8", newline="") as f:
        return f.read().replace("\r\n", "\n")


def write(path, text):
    if DRY:
        return
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(text)


def load_json(path, default):
    if not os.path.exists(path):
        return default
    try:
        return json.loads(read(path).lstrip("\ufeff") or "null") or default
    except ValueError as e:
        raise SystemExit("Файл %s не читается как JSON: %s" % (path, e))


def save_json(path, data):
    write(path, json.dumps(data, ensure_ascii=False, indent=1) + "\n")


def esc(s):
    return html.escape(str(s), quote=True)


# ---------------------------------------------------------------- html-блоки
DIV = re.compile(r"<div\b|</div>")


def block_end(t, start):
    """Индекс сразу после </div>, закрывающего <div>, который начинается в позиции start."""
    depth = 0
    for m in DIV.finditer(t, start):
        depth += 1 if m.group(0) != "</div>" else -1
        if depth == 0:
            return m.end()
    raise ValueError("не найден закрывающий </div>")


def split_front(t):
    """Страница: '---\\n...\\n---\\n' + содержимое. Возвращает (front, body)."""
    if t.startswith("---\n"):
        end = t.find("\n---\n", 4)
        if end != -1:
            return t[:end + 5], t[end + 5:]
    return "", t


def head_text(block):
    m = re.search(r'class="panel-head[^"]*">(.*?)</div>', block, re.S)
    if not m:
        m = re.search(r'<summary class="panel-head[^"]*">(.*?)</summary>', block, re.S)
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", m.group(1))).strip() if m else ""


def remove_panels(t, pred):
    """Удаляет панели <div class="panel"...>, для которых pred(block) истинно."""
    pos = 0
    rx = re.compile(r'<div class="panel"[^>]*>')
    while True:
        m = rx.search(t, pos)
        if not m:
            return t
        end = block_end(t, m.start())
        if pred(t[m.start():end]):
            if t[end:end + 1] == "\n":
                end += 1
            t = t[:m.start()] + t[end:]
            pos = m.start()
        else:
            pos = m.end()


MVP_BADGES = re.compile(r'\s*<span class="(?:pp-mvp|pcard-mvp|bcard-mvp)"[^>]*>.*?</span>', re.S)


# ---------------------------------------------------------------- роли и подроли
ROLE_INFO = {
    "Entry Fragger": ("entry", "Первый номер атаки: открывает точку и делает первый фраг", "M4 12h13M12 6l6 6-6 6"),
    "AWPer": ("awp", "Основной снайпер команды", "M12 5a7 7 0 100 14 7 7 0 000-14zM12 2v6M12 16v6M2 12h6M16 12h6"),
    "Lurker": ("lurker", "Обход: контролирует фланги, режет ротации, заходит в спину", "M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 10v4"),
    "Support": ("support", "Поддержка: размен, гранаты, закрытие слабых зон", "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"),
    "IGL": ("igl", "Капитан: тактика и коллы", "M4 18h16M4 15L3 7l5 4 4-6 4 6 5-4-1 8z"),
    "Hybrid": ("hybrid", "Универсал: второй снайпер и стрелок", "M4 8h14l-3-3M20 16H6l3 3"),
    "Rifler": ("rifler", "Универсальный стрелок", "M3 9h18v3h-8l-2 6H7l2-6H3z"),
}
SUBROLES = {
    "Опорник": "Держит плент в защите до конца",
    "Ротатор": "Мид и быстрые перетяжки на помощь плентам",
    "Клатчер": "Доигрывает ситуации 1vX",
    "Плеймейкер": "Агрессивные поджимы и инициатива",
    "Спейс-криэйтор": "Отвлекает и создаёт пространство команде",
    "Второй AWP": "Вторая снайперка на двойных сетапах",
}
SVG_CROWN = ('<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 18h16l-1.4-8.2-4.1 2.8L12 6l-2.5 6.6-4.1-2.8L4 18Zm0 '
             '2h16v1.5H4V20Z" fill="currentColor"></path></svg>')


def norm_role(v):
    s = str(v or "").lower()
    if "entry" in s or "энтри" in s:
        return "Entry Fragger"
    if "lurk" in s or "люрк" in s:
        return "Lurker"
    if "igl" in s or "капитан" in s or "cap" in s:
        return "IGL"
    if "awp" in s or "снайп" in s or "snip" in s:
        return "AWPer"
    if "sup" in s or "сап" in s:
        return "Support"
    if "hyb" in s or "гиб" in s:
        return "Hybrid"
    return "Rifler"


def norm_subroles(v):
    items = v if isinstance(v, list) else re.split(r"[,;+/]", str(v or ""))
    out = []
    for x in items:
        for s in SUBROLES:
            if str(x).strip().lower() == s.lower() and s not in out:
                out.append(s)
    return out[:2]


def role_badge(role, cap=False):
    name = norm_role(role)
    cls, title, path = ROLE_INFO[name]
    return ('<span class="role-badge role-%s" title="%s"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" '
            'stroke="currentColor" stroke-width="2"><path d="%s"></path></svg>%s</span>' % (cls, title, path, name)
            ) + ('<span class="cap-crown" title="Капитан (IGL)">%s</span>' % SVG_CROWN if cap else "")


def subroles_html(subroles):
    lst = norm_subroles(subroles)
    if not lst:
        return ""
    return '<span class="subroles">%s</span>' % "".join(
        '<span class="subrole-chip" title="%s">%s</span>' % (SUBROLES[s], s) for s in lst)


def flag_img(code):
    return ('<img class="flag" src="https://flagcdn.com/16x12/%s.png" style="width:16px;height:12px;'
            'vertical-align:middle;border-radius:2px;"/>' % esc(code))


def rating_cls(r):
    try:
        r = float(r)
    except (TypeError, ValueError):
        r = 0
    if not r:
        return ""
    return "is-good" if r >= 1.1 else ("is-mid" if r >= 0.9 else "is-low")


# ---------------------------------------------------------------- пустые состояния (как emptyState в admin-core.js)
def _svg(d):
    return ('<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" '
            'stroke-width="1.8" viewBox="0 0 24 24">%s</svg>' % d)


ES_ICO = {
    "news": _svg('<path d="M4 5h13v14H6a2 2 0 0 1-2-2V5Z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M8 9h5M8 12h5M8 15h3"/>'),
    "events": _svg('<path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4.5a2.5 2.5 0 0 0 2.5 4M17 6h2.5a2.5 2.5 0 0 1-2.5 4M12 14v4M8.5 20h7"/>'),
    "matches": _svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
    "calendar": _svg('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
}


def empty_state(icon, title, hint=None, cta=None):
    return ('<div class="empty-state">\n<div class="empty-state-ico">%s</div>\n<div class="empty-state-title">%s</div>\n' % (ES_ICO[icon], esc(title))
            + ('<div class="empty-state-sub">%s</div>\n' % esc(hint) if hint else "")
            + ('<a class="btn-primary empty-state-cta" href="%s">%s</a>\n' % (cta[0], esc(cta[1])) if cta else "")
            + "</div>\n")


# ---------------------------------------------------------------- статистика игрока (нулевая)
def _rating_green(i, k, v):
    """is-green только у Rating >= 1.10 (раньше ставился жёстко первому показателю)"""
    try:
        return ' class="is-green"' if i == 0 and "rating" in str(k).lower() and float(str(v).replace(",", ".")) >= 1.10 else ""
    except ValueError:
        return ""


def _cells(items):
    return "\n" + "".join('<div class="pp-stat"><b%s>%s</b><span>%s</span></div>\n' % (_rating_green(i, k, v), v, k)
                          for i, (k, v) in enumerate(items))


def player_stats_inner():
    return _cells([("Rating", "0.00"), ("K/D", "0.00"), ("ADR", "0.0"), ("DPR", "0.00"), ("KAST", "0.0%")])


def player_detail_html():
    return ('<details class="panel pp-detail">\n<summary class="panel-head">Подробная статистика</summary>\n'
            '<div class="panel-body" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));'
            'gap:14px;text-align:center">' + _cells([
                ("Rating", "0.00"), ("K/D", "0.00"), ("ADR", "0.0"), ("KPR", "0.00"), ("DPR", "0.00"), ("APR", "0.00"),
                ("Impact", "0.00"), ("KAST", "0.0%"), ("Kills", "0"), ("Deaths", "0"), ("Assists", "0"), ("K-D Diff", "0"),
                ("Убийств/матч", "0.0"), ("Смертей/матч", "0.0"), ("Матчи", "0"), ("Раунды", "0")])
            + "</div>\n</details>\n")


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


# ---------------------------------------------------------------- разбор страниц
def _flag_code(fragment):
    m = re.search(r"/([a-z]{2})\.png", fragment or "", re.I)
    return m.group(1).lower() if m else "ru"


def parse_player(text, pid):
    """Данные игрока со страницы player-ID.html (как parsePlayerHtml в admin-core.js)."""
    front, body = split_front(text)
    nm = re.search(r'<div class="pp-name">(.*?)</div>', body, re.S)
    name_html = nm.group(1) if nm else ""
    nick = html.unescape(re.sub(r"<[^>]+>", "", name_html)).strip() or ("Player%s" % pid)
    i = body.find('class="pp-meta"')
    j = body.find('class="pp-stats"', i if i >= 0 else 0)
    meta = body[i:j] if i >= 0 and j > i else body[:6000]
    hid = re.search(r'<span class="pp-chip" hidden(?:="[^"]*")?>([^<]*)</span>', meta)
    badge = re.search(r'class="role-badge[^"]*"[^>]*>.*?</svg>([^<]+)</span>', meta, re.S)
    chips = [html.unescape(c).strip() for c in re.findall(r'<span class="pp-chip">([^<]*)</span>', meta)]
    age = real = ""
    role = hid.group(1) if hid else (badge.group(1) if badge else "")
    for ch in chips:
        if re.match(r"^\d+\s*лет$", ch):
            age = re.match(r"\d+", ch).group(0)
        elif any(r.lower() == ch.lower() for r in ROLE_INFO):
            role = role or ch
        elif ch:
            real = ch
    team = re.search(r'<a class="pp-team" href="team-(\d+)\.html"', meta)
    ava = re.search(r'<img class="player-avatar" src="([^"]*)"', body)
    return {
        "id": int(pid), "nick": nick, "flag": _flag_code(name_html), "role": norm_role(role or "Rifler"),
        "cap": "cap-crown" in meta or "is-captain" in body[:4000],
        "subroles": norm_subroles([html.unescape(x) for x in re.findall(r'<span class="subrole-chip"[^>]*>([^<]+)</span>', meta)]),
        "age": age, "real": real, "teamId": int(team.group(1)) if team else 0,
        "avatar": html.unescape(ava.group(1)) if ava else "",
    }


def parse_team(text, tid):
    """Данные команды со страницы team-ID.html (как parseTeamHtml в admin-core.js)."""
    front, body = split_front(text)
    nm = re.search(r'<div class="prof-name">(.*?)</div>', body, re.S)
    name_html = nm.group(1) if nm else ""
    logo = re.search(r'<div class="prof-logo"><img src="([^"]*)"', body)
    return {
        "id": int(tid),
        "name": html.unescape(re.sub(r"<[^>]+>", "", name_html)).strip() or ("Team %s" % tid),
        "flag": _flag_code(name_html),
        "logo": html.unescape(logo.group(1)) if logo else "",
        "main": re.findall(r'<a class="pcard" href="player-(\d+)\.html">', body),
        "reserve": re.findall(r'<a class="bcard" href="player-(\d+)\.html">', body),
    }


def list_ids(folder, prefix):
    out = []
    d = os.path.join(PAGES, folder)
    if os.path.isdir(d):
        for f in os.listdir(d):
            m = re.match(r"%s-(\d+)\.html$" % prefix, f)
            if m:
                out.append(int(m.group(1)))
    return sorted(out)


def player_path(pid):
    return os.path.join(PAGES, "players", "player-%s.html" % pid)


def team_path(tid):
    return os.path.join(PAGES, "teams", "team-%s.html" % tid)


# ---------------------------------------------------------------- рейтинг команд (как в admin-events.js)
def num(v):
    try:
        return int(str(v).strip().split(".")[0])
    except (TypeError, ValueError):
        return 0


def fnum(v, default=0.0):
    try:
        x = float(v)
        return x if math.isfinite(x) else default
    except (TypeError, ValueError):
        return default


def clamp(v, a, b):
    return max(a, min(b, v))


def jsround(x):
    return int(math.floor(x + 0.5))


def norm_entry(t):
    """Запись ranking.json со всеми полями; недостающие = 0 (порядок ключей как в спецификации)."""
    b = t.get("breakdown") or {}
    out = {"id": t.get("id"), "name": t.get("name", ""), "flag": t.get("flag", ""), "logo": t.get("logo", ""),
           "pts": num(t.get("pts")), "prev_rank": num(t.get("prev_rank")) if "prev_rank" in t else None,
           "bonus": fnum(t.get("bonus")), "w": num(t.get("w")), "l": num(t.get("l")), "weeks": num(t.get("weeks")),
           "breakdown": {"form": num(b.get("form")), "events": num(b.get("events")), "maps": num(b.get("maps"))}}
    if out["bonus"] == int(out["bonus"]):
        out["bonus"] = int(out["bonus"])
    if out["prev_rank"] is None:
        del out["prev_rank"]
    for k, v in t.items():
        if k not in out:
            out[k] = v
    return out


def rk_delta(place, prev):
    if prev is None or prev == "":
        return "same", "—"
    try:
        p = float(prev)
    except (TypeError, ValueError):
        return "same", "—"
    if not p:
        return "new", "NEW"
    if p > place:
        return "up", "▲ +%d" % (p - place)
    if p < place:
        return "down", "▼ -%d" % (place - p)
    return "same", "—"


def team_sub_html(place, t):
    """<div class="prof-sub"> страницы команды (как teamRankSub в admin-core.js)."""
    d = rk_delta(place, t.get("prev_rank")) if "prev_rank" in t else ("same", "—")
    b = t.get("breakdown") or {}
    w, l = num(t.get("w")), num(t.get("l"))
    wr = jsround(100 * w / (w + l)) if w + l else 0
    dot = '<span class="prof-dot">·</span>'
    return ('<div class="prof-sub">\n<span>Ранг <b>#%d</b> %s</span>\n%s<span>Очки <b>%d</b></span>\n%s<span>Недель %d</span>\n%s'
            '<span style="color:var(--green)">%dW</span> – <span style="color:var(--red-hi)">%dL</span>\n%s<span>Винрейт %d%%</span>\n'
            '%s<span>Форма %d · Турниры %d · Карты %d</span>\n</div>'
            % (place, d[1], dot, num(t.get("pts")), dot, num(t.get("weeks")), dot, w, l, dot, wr, dot,
               num(b.get("form")), num(b.get("events")), num(b.get("maps"))))


def patch_team_sub(text, place, t):
    """Заменяет блок .prof-sub на странице команды. Если блока нет, возвращает текст как есть."""
    return re.sub(r'<div class="prof-sub">.*?</div>', lambda m: team_sub_html(place, t), text, count=1, flags=re.S)


def _ts(s):
    m = re.search(r"(\d+)\.(\d+)\.(\d+)", str(s or ""))
    if not m:
        return 0
    try:
        return calendar.timegm(datetime.date(int(m.group(3)), int(m.group(2)), int(m.group(1))).timetuple()) * 1000
    except ValueError:
        return 0


def _pfloat(s):
    m = re.match(r"\d+(?:\.\d*)?|\.\d+", re.sub(r"[^\d.]", "", str(s or "")))
    return float(m.group(0)) if m else 0.0


def calc_ranking(events, ranking, rosters):
    """Порт calc() из assets/admin-events.js. rosters: {id команды: игроков в основе}.
    Возвращает новый список (отсортирован по pts); prev_rank = место в исходном ranking."""
    matches, strength = [], {}
    for ev in events:
        if ev.get("format") == "aim_1v1":
            continue
        for m in ev.get("matches") or []:
            if m.get("status") == "finished":
                matches.append((_ts(m.get("date") or ev.get("dateStart")), ev, m))
    matches.sort(key=lambda x: -x[0])
    now_ms = datetime.datetime.now(datetime.timezone.utc).timestamp() * 1000

    def one(team):
        tid = str(team.get("id"))
        w = l = i = map_w = map_n = diff = 0
        form = 0.0
        for _, ev, m in matches:
            is_a = str(m.get("teamA")) == tid
            if not is_a and str(m.get("teamB")) != tid:
                continue
            mine = num(m.get("scoreA") if is_a else m.get("scoreB"))
            their = num(m.get("scoreB") if is_a else m.get("scoreA"))
            opp = str(m.get("teamB") if is_a else m.get("teamA"))
            if mine > their:
                w += 1
            elif their > mine:
                l += 1
            if i < 10:
                if mine > their:
                    form += 0.85 ** i * (1 + 0.35 * strength.get(opp, 0) + 0.15 * (mine - their) / (mine + their))
                i += 1
            for mp in m.get("maps") or []:
                a = num(mp.get("scoreA") if is_a else mp.get("scoreB"))
                b = num(mp.get("scoreB") if is_a else mp.get("scoreA"))
                if a + b == 0:
                    continue
                map_n += 1
                map_w += 1 if a > b else 0
                diff += a - b
        full = (1 - 0.85 ** 10) / 0.15
        f_form = jsround(clamp(form / (full * 1.5), 0, 1) * 250)

        ev_pts = 0.0
        for ev in events:
            if ev.get("status") != "finished" or ev.get("format") == "aim_1v1":
                continue
            aw = ev.get("awards") or {}
            pts = 0
            if str(aw.get("win1")) == tid:
                pts = 300
            elif str(aw.get("win2")) == tid:
                pts = 190
            elif str(aw.get("win3")) == tid:
                pts = 120
            for _, e2, m in matches:
                if e2 is not ev:
                    continue
                if (str(m.get("teamA")) == tid and num(m.get("scoreA")) > num(m.get("scoreB"))) or \
                   (str(m.get("teamB")) == tid and num(m.get("scoreB")) > num(m.get("scoreA"))):
                    pts += 15
            weight = clamp(0.4 + 0.6 * len(ev.get("teams") or []) / 16 + 0.4 * _pfloat(ev.get("prize")) / 10000, 0.4, 1.2)
            end = _ts(ev.get("dateEnd") or ev.get("dateStart")) or now_ms
            age = max(0.0, (now_ms - end) / 864e5)
            ev_pts += pts * weight * 0.5 ** (age / 180)
        f_events = jsround(clamp(ev_pts, 0, 500))

        maps = min(1, map_n / 20) * 60 + ((map_w / map_n * 100 + (clamp(diff / map_n / 8, -1, 1) + 1) * 25) if map_n else 0) \
            + min(1, rosters.get(team.get("id"), rosters.get(str(team.get("id")), 0)) / 5) * 40
        f_maps = jsround(clamp(maps, 0, 250))
        bonus = fnum(team.get("bonus"))
        r = dict(team)
        r.update(w=w, l=l, bonus=int(bonus) if bonus == int(bonus) else bonus,
                 breakdown={"form": f_form, "events": f_events, "maps": f_maps},
                 pts=jsround(clamp(f_form + f_events + f_maps + bonus, 0, 1000)))
        return r

    for t in [one(t) for t in ranking]:
        strength[str(t["id"])] = t["pts"] / 1000
    res = []
    for i, t in enumerate(ranking):
        r = one(t)
        r["prev_rank"] = i + 1
        res.append(r)
    res.sort(key=lambda r: (-r["pts"], r["prev_rank"]))
    return [norm_entry(r) for r in res]


# ---------------------------------------------------------------- teams.html (Team Ranking)
def build_rk_block(t, rank, cards):
    nm = str(t.get("name") or "").strip() or ("Команда %s" % t["id"])
    b = t.get("breakdown") or {}
    w, l = num(t.get("w")), num(t.get("l"))
    wr = jsround(100 * w / (w + l)) if w + l else 0
    shown = jsround(fnum(t.get("pts")))
    cls, txt = rk_delta(rank, t.get("prev_rank")) if "prev_rank" in t else ("same", "—")

    def bar(c, v, mx, cap):
        pc = int(clamp(jsround(100 * fnum(v) / mx), 0, 100))
        return '<span class="rk-bar%s" data-s="%s %d" title="%s %d / %d"><i style="width:%d%%"></i></span>' % (
            " " + c if c else "", cap, jsround(fnum(v)), cap, jsround(fnum(v)), mx, pc)

    logo = ('<img class="rk-logo" src="%s" alt=""/>' % esc(t["logo"]) if t.get("logo")
            else '<span class="rk-logo rk-logo--empty">%s</span>' % esc(nm[:2].upper()))
    tid = t["id"]
    return (
        '<div class="team-block" data-team-id="%s" data-pts="%d">\n' % (tid, shown)
        + '<div class="rk-row%s" onclick="toggleRoster(%s)" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();'
          'toggleRoster(%s)}" role="button" tabindex="0" aria-expanded="false">\n' % (" top-%d" % rank if rank <= 3 else "", tid, tid)
        + '<div class="rk-pos">#%d</div>\n<div class="rk-delta %s">%s</div>\n' % (rank, cls, txt)
        + '<div class="rk-team">%s %s <span class="rk-name">%s</span></div>\n' % (flag_img(t["flag"]) if t.get("flag") else "", logo, esc(nm))
        + '<div class="rk-pts"><b>%d</b><span>pts / 1000</span></div>\n' % shown
        + '<div class="rk-wl"><b class="w">%d</b>–<b class="l">%d</b><span>%d%%</span></div>\n' % (w, l, wr)
        + '<div class="rk-bars">%s%s%s</div>\n</div>\n' % (bar("", b.get("form"), 250, "Form"), bar("events", b.get("events"), 500, "Events"), bar("maps", b.get("maps"), 250, "Maps"))
        + '<div class="team-roster" id="roster-%s">\n%s<a class="rk-team-link" href="team-%s.html">Профиль команды →</a>\n</div>\n</div>\n' % (tid, cards, tid))


def patch_teams_html(text, ranking, clear_ratings=False):
    """Пересобирает блоки рейтинга в teams.html по ranking (порядок, очки, дельты, W-L, бары).
    Карточки ростера внутри блоков сохраняются. Нет списка (пустое состояние) -> без изменений."""
    i = text.find('<div class="team-list rk-list">')
    if i < 0:
        return text
    end = block_end(text, i)
    inner_start = text.index(">", i) + 1
    inner = text[inner_start:end - len("</div>")]
    cards, pos = {}, 0
    rx = re.compile(r'<div class="team-block"[^>]*>')
    while True:
        m = rx.search(inner, pos)
        if not m:
            break
        e = block_end(inner, m.start())
        blk = inner[m.start():e]
        pos = e
        idm = re.search(r'data-team-id="(\d+)"', blk)
        rm = re.search(r'<div class="team-roster"[^>]*>\n?(.*?)<a class="rk-team-link"', blk, re.S)
        if idm:
            c = rm.group(1) if rm else ""
            if clear_ratings:
                c = re.sub(r'(<div class="hltv-player-rating">)<b[^>]*>[^<]*</b>', r"\1<b>—</b>", c)
            cards[idm.group(1)] = c
    blocks = "".join(build_rk_block(t, n, cards.get(str(t["id"]), "")) for n, t in enumerate(ranking, 1))
    return text[:inner_start] + "\n" + blocks + text[end - len("</div>"):]


# ---------------------------------------------------------------- data/players.json
KNOWN_TAGS = {1: "HN", 2: "AFK", 3: "OPLT", 4: "AVCN", 5: "L96", 6: "LS", 15: "RFLS", 16: "EG", 17: "ENQ", 18: "HCLN", 19: "9DK"}


def team_tag(team, old_players):
    for p in old_players:
        if p.get("teamId") == team["id"] and p.get("tag"):
            return p["tag"]
    if team["id"] in KNOWN_TAGS:
        return KNOWN_TAGS[team["id"]]
    ini = "".join(w[0] for w in re.sub(r"[^\w\s]", "", team["name"]).split() if w)
    return (ini or "T%s" % team["id"]).upper()


def players_record(p, tag, status):
    return {"id": p["id"], "nick": p["nick"], "flag": p["flag"], "role": p["role"], "cap": bool(p["cap"]),
            "subroles": p["subroles"], "teamId": p["teamId"], "tag": tag, "avatar": p["avatar"], "status": status}
