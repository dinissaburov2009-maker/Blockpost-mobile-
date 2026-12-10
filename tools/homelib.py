#!/usr/bin/env python3
"""Блоки главной страницы (этап 3 редизайна). Подключается из tools/build.py.

Всё считается из data/*.json при сборке: ранжирование команд, матчи, статистика игроков.
Названия бренда здесь нет: заголовки берутся из разметки страницы.
"""
import html
import json
from datetime import datetime, timedelta
from pathlib import Path

MIN_APPEARANCES = 1          # сколько матчей нужно игроку, чтобы попасть в лидеры
MONTH_WINDOW_DAYS = 30       # окно для «Игрока месяца»
UPCOMING_LIMIT = 3
RESULTS_LIMIT = 3
LEADER_ROWS = 4              # лидер + 3 в списке
TOP_TEAMS = 5


def _e(x):
    return html.escape(str(x if x is not None else ""), quote=True)


def _load(path, default):
    try:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    except Exception:
        return default


def _num(x, default=0.0):
    try:
        return float(str(x).replace(",", "."))
    except (TypeError, ValueError):
        return default


def _dt(m):
    """Дата матча «дд.мм.гггг» + «чч:мм» -> datetime (при ошибке самая ранняя дата)."""
    try:
        return datetime.strptime(f'{m.get("date", "")} {m.get("time") or "00:00"}', "%d.%m.%Y %H:%M")
    except ValueError:
        try:
            return datetime.strptime(str(m.get("date", "")), "%d.%m.%Y")
        except ValueError:
            return datetime.min


def _flag(code, w=24, h=18):
    if not code:
        return ""
    return (f'<img class="hm-flag" src="https://flagcdn.com/{w}x{h}/{_e(code)}.png" '
            f'width="{w}" height="{h}" alt="" loading="lazy"/>')


def _logo(team, cls="hm-logo"):
    if team.get("logo"):
        return f'<img class="{cls}" src="{_e(team["logo"])}" alt="" loading="lazy"/>'
    ini = _e((team.get("name") or "?")[:2].upper())
    return f'<span class="{cls} hm-logo--ini">{ini}</span>'


def _avatar(player, cls="hm-ava"):
    if player.get("avatar"):
        return f'<img class="{cls}" src="{_e(player["avatar"])}" alt="" loading="lazy"/>'
    ini = _e((player.get("nick") or "?")[:2].upper())
    return f'<span class="{cls} hm-ava--ini">{ini}</span>'


def _section(title, body, more=None):
    link = f'<a class="hm-more" href="{_e(more)}">Все →</a>' if more else ""
    return f'<section class="hm-sec">\n<div class="hm-head"><h2>{_e(title)}</h2>{link}</div>\n{body}\n</section>\n'


def _compact_empty(text, href=None):
    inner = f'<span class="hm-empty-dot"></span><span>{_e(text)}</span>'
    if href:
        return f'<a class="hm-empty" href="{_e(href)}">{inner}<span class="hm-empty-go">→</span></a>'
    return f'<div class="hm-empty">{inner}</div>'


# ---------------------------------------------------------------- данные

def _flatten_matches(events):
    out = []
    for ev in events:
        for m in ev.get("matches", []):
            row = dict(m)
            row["_event"] = ev.get("name", "")
            row["_dt"] = _dt(m)
            out.append(row)
    return out


def _aggregate(matches):
    """pid -> суммы по завершённым матчам со статистикой."""
    per = {}
    for m in matches:
        if m.get("status") != "finished":
            continue
        st = m.get("stats") or {}
        for side in ("teamA", "teamB"):
            for r in st.get(side, []) or []:
                pid = str(r.get("pid", "")).strip()
                if not pid:
                    continue
                a = per.setdefault(pid, {"n": 0, "k": 0.0, "d": 0.0, "rating": 0.0})
                a["n"] += 1
                a["k"] += _num(r.get("k"))
                a["d"] += _num(r.get("d"))
                a["rating"] += _num(r.get("rating"))
    for a in per.values():
        a["avg"] = a["rating"] / a["n"] if a["n"] else 0.0
    return per


# ---------------------------------------------------------------- блоки

def _hero(n_teams, n_players, n_matches, n_events):
    stats = [(n_teams, "Команды"), (n_players, "Игроки"), (n_matches, "Матчи"), (n_events, "Турниры")]
    tiles = "".join(f'<div class="hm-tile"><b>{v}</b><span>{_e(l)}</span></div>' for v, l in stats)
    return (
        '<section class="hm-hero">\n'
        '<div class="hm-hero-top"><span class="hm-eyebrow">Киберспорт · Blockpost Mobile</span>\n'
        '<h1>Лига: матчи, рейтинг и статистика</h1></div>\n'
        f'<div class="hm-tiles">{tiles}</div>\n'
        '<div class="hm-actions"><a class="hm-btn hm-btn--primary" href="matches.html">Матчи</a>'
        '<a class="hm-btn" href="events.html">Турниры</a></div>\n'
        '</section>\n'
    )


def _match_card(m, teams):
    ta = teams.get(m.get("teamA"), {"name": f'Команда #{m.get("teamA")}'})
    tb = teams.get(m.get("teamB"), {"name": f'Команда #{m.get("teamB")}'})
    status = str(m.get("status", "")).lower()
    sa, sb = int(_num(m.get("scoreA"))), int(_num(m.get("scoreB")))
    if status in ("live", "ongoing"):
        badge = '<span class="hm-badge hm-badge--live">LIVE</span>'
        mid = f'<div class="hm-score"><b>{sa}</b><i>:</i><b>{sb}</b></div>'
    elif status == "finished":
        badge = f'<span class="hm-badge">{_e(m.get("date", ""))}</span>'
        wa = ' class="is-win"' if sa > sb else ""
        wb = ' class="is-win"' if sb > sa else ""
        mid = f'<div class="hm-score"><b{wa}>{sa}</b><i>:</i><b{wb}>{sb}</b></div>'
    else:
        when = " · ".join(x for x in (m.get("date", ""), m.get("time", "")) if x)
        badge = f'<span class="hm-badge hm-badge--time">{_e(when)}</span>'
        mid = '<div class="hm-score hm-score--vs">VS</div>'
    meta = " · ".join(x for x in (m.get("_event", ""), m.get("stage", ""), m.get("format", "")) if x)
    return (
        f'<a class="hm-match" href="match-{_e(m.get("id"))}.html">\n'
        f'<div class="hm-match-meta"><span class="hm-match-ev">{_e(meta)}</span>{badge}</div>\n'
        '<div class="hm-match-teams">\n'
        f'<div class="hm-team">{_logo(ta)}<span class="hm-team-name">{_e(ta.get("name"))}</span></div>\n'
        f'{mid}\n'
        f'<div class="hm-team">{_logo(tb)}<span class="hm-team-name">{_e(tb.get("name"))}</span></div>\n'
        '</div>\n</a>'
    )


def _matches_blocks(matches, teams):
    live = [m for m in matches if str(m.get("status", "")).lower() in ("live", "ongoing")]
    up = sorted((m for m in matches if str(m.get("status", "")).lower() == "upcoming"), key=lambda m: m["_dt"])
    now_list = (live + up)[:UPCOMING_LIMIT]
    done = sorted((m for m in matches if m.get("status") == "finished"), key=lambda m: m["_dt"], reverse=True)[:RESULTS_LIMIT]
    out = ""
    if now_list:
        out += _section("Сейчас и ближайшие матчи", '<div class="hm-list">' + "".join(_match_card(m, teams) for m in now_list) + "</div>", "matches.html")
    else:
        out += _section("Сейчас и ближайшие матчи", _compact_empty("Ближайших матчей пока нет", "matches.html"))
    if done:
        out += _section("Последние результаты", '<div class="hm-list">' + "".join(_match_card(m, teams) for m in done) + "</div>", "matches.html")
    return out


def _player_of_month(matches, per_window, players, teams):
    if not per_window:
        return ""
    best_pid, best = None, None
    for pid, a in per_window.items():
        if pid not in players:
            continue
        key = (a["avg"], a["k"] - a["d"])
        if best is None or key > best:
            best_pid, best = pid, key
    if best_pid is None:
        return ""
    p, a = players[best_pid], per_window[best_pid]
    t = teams.get(p.get("teamId"), {})
    kd = a["k"] / a["d"] if a["d"] else a["k"]
    body = (
        f'<a class="hm-potm" href="player-{_e(p.get("id"))}.html">\n'
        f'{_avatar(p, "hm-ava hm-ava--lg")}\n'
        '<div class="hm-potm-main">'
        f'<div class="hm-potm-nick">{_flag(p.get("flag"))}<span>{_e(p.get("nick"))}</span></div>'
        f'<div class="hm-potm-team">{_e(t.get("name", ""))}</div></div>\n'
        '<div class="hm-potm-stats">'
        f'<div><b class="hm-gold">{a["avg"]:.2f}</b><span>Rating</span></div>'
        f'<div><b>{kd:.2f}</b><span>K/D</span></div>'
        f'<div><b>{int(a["n"])}</b><span>Матчей</span></div></div>\n</a>'
    )
    return _section("Игрок месяца", body)


def _delta(t, pos):
    prev = t.get("prev_rank")
    try:
        prev_i = int(prev)
    except (TypeError, ValueError):
        return '<span class="hm-delta">—</span>'
    if prev_i <= 0:
        return '<span class="hm-delta hm-delta--new">NEW</span>'
    d = prev_i - pos
    if d > 0:
        return f'<span class="hm-delta hm-delta--up">▲ {d}</span>'
    if d < 0:
        return f'<span class="hm-delta hm-delta--down">▼ {abs(d)}</span>'
    return '<span class="hm-delta">—</span>'


def _top_teams(ranking):
    if not ranking:
        return _section("Топ команд", _compact_empty("Рейтинг пока пуст", "teams.html"))
    rows = []
    for i, t in enumerate(ranking[:TOP_TEAMS], 1):
        pts = int(round(_num(t.get("pts"))))
        rows.append(
            f'<a class="hm-row" href="team-{_e(t.get("id"))}.html">'
            f'<span class="hm-rank{" hm-rank--top" if i <= 3 else ""}">{i}</span>'
            f'{_delta(t, i)}{_flag(t.get("flag"))}{_logo(t)}'
            f'<span class="hm-row-name">{_e(t.get("name"))}</span>'
            f'<span class="hm-row-val">{pts}<small>очк.</small></span></a>'
        )
    return _section("Топ команд", '<div class="hm-card">' + "".join(rows) + "</div>", "teams.html")


def _leader_block(title, rows, fmt, players, teams):
    """rows: [(pid, value)] уже отсортированы."""
    rows = [(pid, v) for pid, v in rows if pid in players][:LEADER_ROWS]
    if not rows:
        return ""
    pid, v = rows[0]
    p = players[pid]
    t = teams.get(p.get("teamId"), {})
    lead = (
        f'<a class="hm-lead" href="player-{_e(p.get("id"))}.html">{_avatar(p, "hm-ava hm-ava--md")}'
        f'<div class="hm-lead-main"><div class="hm-lead-nick">{_e(p.get("nick"))}</div>'
        f'<div class="hm-lead-team">{_e(t.get("name", ""))}</div></div>'
        f'<div class="hm-lead-val">{_e(fmt(v))}</div></a>'
    )
    rest = "".join(
        f'<a class="hm-row hm-row--sm" href="player-{_e(players[q].get("id"))}.html">'
        f'<span class="hm-rank">{i}</span>{_avatar(players[q], "hm-ava hm-ava--sm")}'
        f'<span class="hm-row-name">{_e(players[q].get("nick"))}</span>'
        f'<span class="hm-row-val">{_e(fmt(val))}</span></a>'
        for i, (q, val) in enumerate(rows[1:], 2)
    )
    return f'<div class="hm-card hm-leader"><div class="hm-leader-title">{_e(title)}</div>{lead}{rest}</div>'


def _leaders(per_all, players, teams):
    eligible = {pid: a for pid, a in per_all.items() if a["n"] >= MIN_APPEARANCES}
    if not eligible:
        return ""
    by_rating = sorted(((p, a["avg"]) for p, a in eligible.items()), key=lambda x: -x[1])
    by_diff = sorted(((p, a["k"] - a["d"]) for p, a in eligible.items()), key=lambda x: -x[1])
    by_kills = sorted(((p, a["k"]) for p, a in eligible.items()), key=lambda x: -x[1])
    blocks = (
        _leader_block("Rating", by_rating, lambda v: f"{v:.2f}", players, teams)
        + _leader_block("K-D diff", by_diff, lambda v: f"{int(v):+d}", players, teams)
        + _leader_block("Убийства", by_kills, lambda v: f"{int(v)}", players, teams)
    )
    if not blocks:
        return ""
    return _section("Лидеры рейтинга", f'<div class="hm-leaders">{blocks}</div>', "players.html")


def _news_block():
    # Новостей в данных пока нет: одна компактная строка вместо пустого экрана.
    return _section("Новости", _compact_empty("Новостей пока нет", "news.html"))


# ---------------------------------------------------------------- вход

def render_home(data_dir):
    data_dir = Path(data_dir)
    ranking = _load(data_dir / "ranking.json", [])
    players_list = _load(data_dir / "players.json", [])
    events = _load(data_dir / "events.json", [])

    teams = {t.get("id"): t for t in ranking if isinstance(t, dict)}
    players = {str(p.get("id")): p for p in players_list if isinstance(p, dict)}
    matches = _flatten_matches(events)

    per_all = _aggregate(matches)
    finished = [m for m in matches if m.get("status") == "finished" and m["_dt"] != datetime.min]
    if finished:
        last = max(m["_dt"] for m in finished)
        window = [m for m in finished if m["_dt"] >= last - timedelta(days=MONTH_WINDOW_DAYS)]
    else:
        window = []
    per_window = _aggregate(window) if window else per_all

    parts = [
        _hero(len(ranking), len(players_list), len(matches), len(events)),
        _matches_blocks(matches, teams),
        _player_of_month(matches, per_window, players, teams),
        _top_teams(ranking),
        _leaders(per_all, players, teams),
        _news_block(),
    ]
    return '<div class="hm">\n' + "".join(parts) + "</div>\n"
