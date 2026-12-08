#!/usr/bin/env python3
"""Сборка сайта Blockpost mobile HLTV: src/ + data/ + assets/ + uploads/  ->  dist/

Запускается из корня репозитория:  python tools/build.py
Страница = layout/head.html + layout/top.html + [содержимое страницы] + layout/bottom.html
"""
import html
import json
import os
import re
import shutil
import sys
from html.parser import HTMLParser

SRC, DATA, OUT = "src", "data", "dist"

NAV_LINE = '<a class="{cls}" href="{href}">{label}</a>\n'
RANK_HEAD = ('<div class="panel">\n<div class="panel-head">Team Ranking '
             '<a href="teams.html">Все →</a></div>\n<div>\n')
RANK_ROW = ('<a class="side-rank-row" href="team-{id}.html">\n<span class="side-rank-num">#{n}</span>\n{delta}\n'
            '{flag} {logo} <span class="side-rank-name">{name}</span>\n'
            '<span class="side-rank-pts">{pts} pts</span>\n</a>\n')
RANK_FLAG = ('<img class="flag" src="{src}" style="width:16px;height:12px;vertical-align:middle;'
             'border-radius:2px;"/>')
RANK_LOGO = ('<img src="{src}" style="width:24px;height:24px;object-fit:contain;'
             'vertical-align:middle;border-radius:3px"/>')
RANK_FOOT = '</div>\n</div>\n'
TR_HEAD = '<div class="panel">\n<div class="panel-head">Transfers</div>\n'
TR_ITEM = ('<a class="transfer-item" href="player-{pid}.html">\n<div class="transfer-top">\n'
           '<span class="transfer-nick">{nick}</span>\n<span class="transfer-date">{date}</span>\n</div>\n'
           '<div class="transfer-move">\n{a}\n<span class="transfer-arrow">→</span>\n{b}\n</div>\n</a>\n')
TR_FOOT = '</div>\n'
TR_LOGO = '<img alt="{t}" class="transfer-logo" src="{logo}" title="{t}"/>'
TR_ICON = '<span class="transfer-icon {cls}" title="{title}">{svg}</span>'

FLAG_RE = re.compile(r"https://flagcdn\.com/([0-9]+x[0-9]+)/([a-z\-]+)\.png")


def read(path):
    with open(path, encoding="utf-8", newline="") as f:
        return f.read()


def write(path, text):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(text)


def load_json(name):
    return json.loads(read(os.path.join(DATA, name)))


def localize_flags(text):
    """Флаги: если файл лежит в assets/flags/ — берём его, иначе остаётся ссылка на flagcdn."""
    def r(m):
        local = "assets/flags/%s/%s.png" % (m.group(1), m.group(2))
        return local if os.path.exists(local) else m.group(0)
    return FLAG_RE.sub(r, text)


def flag_src(code):
    return localize_flags("https://flagcdn.com/16x12/%s.png" % code)


def esc(s):
    return html.escape(s, quote=True)


def render_nav(items, active):
    body = "".join(NAV_LINE.format(cls="active" if i["href"] == active else "", href=i["href"],
                                   label=html.escape(i["label"], quote=False)) for i in items)
    return '<nav class="site-nav">\n' + body + "</nav>"


def to_int(value, default=0):
    try:
        return int(value)
    except (TypeError, ValueError, OverflowError):
        return default


def rank_delta(team, place):
    """Нет поля prev_rank (старый ranking.json) -> «—»; prev_rank = 0 или null -> NEW."""
    cls, text = "same", "—"
    if "prev_rank" in team:
        prev = to_int(team["prev_rank"])
        if prev <= 0:
            cls, text = "new", "NEW"
        elif prev > place:
            cls, text = "up", "▲ +%d" % (prev - place)
        elif prev < place:
            cls, text = "down", "▼ -%d" % (place - prev)
    return '<span class="side-rank-delta %s">%s</span>' % (cls, text)


def render_ranking(teams):
    rows = "".join(RANK_ROW.format(
        id=t["id"], n=n, delta=rank_delta(t, n),
        flag=RANK_FLAG.format(src=flag_src(t["flag"])) if t.get("flag") else "",
        logo=RANK_LOGO.format(src=t["logo"]) if t.get("logo") else "",
        name=html.escape(t["name"], quote=False), pts=to_int(t.get("pts")))
        for n, t in enumerate(teams, 1))
    return RANK_HEAD + rows + RANK_FOOT


def load_players_json():
    """data/players.json для {{players_json}}. Нет файла или он битый -> []."""
    path = os.path.join(DATA, "players.json")
    players = []
    if os.path.exists(path):
        try:
            players = json.loads(read(path).lstrip("\ufeff"))
        except ValueError as e:
            print("ВНИМАНИЕ: %s не читается (%s), подставлен []" % (path, e))
    if not isinstance(players, list):
        print("ВНИМАНИЕ: в %s должен быть список, подставлен []" % path)
        players = []
    # "<" экранируется, чтобы ник вида </script> не сломал страницу
    return json.dumps(players, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def _slot(s, icons):
    if "icon" in s:
        ic = icons[s["icon"]]
        return TR_ICON.format(cls=s["icon"], title=esc(ic["title"]), svg=ic["svg"])
    return TR_LOGO.format(t=esc(s["team"]), logo=s["logo"])


def render_transfers(items, icons):
    rows = "".join(TR_ITEM.format(pid=t["player_id"], nick=html.escape(t["nick"], quote=False),
                                  date=t["date"], a=_slot(t["from"], icons), b=_slot(t["to"], icons))
                   for t in items)
    return TR_HEAD + rows + TR_FOOT


def parse_page(text):
    """Файл страницы: необязательный блок '---' с og_url/active, дальше HTML содержимого."""
    meta = {}
    if text.startswith("---\n"):
        end = text.find("\n---\n", 4)
        if end != -1:
            for line in text[4:end].split("\n"):
                if ":" in line:
                    k, v = line.split(":", 1)
                    meta[k.strip()] = v.strip()
            text = text[end + 5:]
    return meta, text


def assemble(meta, main, layout, shared):
    head = layout["head"].replace("{{og_url}}", meta.get("og_url", ""))
    top = layout["top"].replace("{{nav}}", render_nav(shared["nav"], meta.get("active", "")))
    bottom = (layout["bottom"].replace("{{ranking}}", shared["ranking"])
              .replace("{{transfers}}", shared["transfers"]))
    main = main.replace("{{players_json}}", shared["players_json"])
    return localize_flags(head + top + main + bottom)


def load_shared():
    return {
        "nav": load_json("site.json")["nav"],
        "players_json": load_players_json(),
        "ranking": render_ranking(load_json("ranking.json")),
        "transfers": render_transfers(load_json("transfers.json"), load_json("transfer_icons.json")),
    }


def load_layout():
    return {k: read(os.path.join(SRC, "layout", k + ".html")) for k in ("head", "top", "bottom")}


class _DivCounter(HTMLParser):
    """Считает <div>/</div> в содержимом страницы (скрипты, стили и комментарии парсер пропускает)."""

    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.open, self.extra = 0, 0

    def handle_starttag(self, tag, attrs):
        if tag == "div":
            self.open += 1

    def handle_endtag(self, tag):
        if tag == "div":
            if self.open:
                self.open -= 1
            else:
                self.extra += 1


def div_balance(content):
    """(лишних </div>, незакрытых <div>) в содержимом страницы."""
    p = _DivCounter()
    p.feed(content)
    p.close()
    return p.extra, p.open


def check_links(out):
    bad = {}
    for name in sorted(os.listdir(out)):
        if not name.endswith(".html"):
            continue
        text = read(os.path.join(out, name))
        for ref in re.findall(r'''(?:href|src)=["']([^"'#][^"']*)["']''', text):
            if re.match(r"(https?:|//|mailto:|tel:|data:|javascript:)", ref):
                continue
            path = ref.split("#")[0].split("?")[0]
            if path and not os.path.exists(os.path.join(out, path)):
                bad.setdefault(path, []).append(name)
    return bad


def main():
    layout, shared = load_layout(), load_shared()
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)
    count, seen, unbalanced = 0, {}, {}
    for folder, _, files in os.walk(os.path.join(SRC, "pages")):
        for f in sorted(files):
            if not f.endswith(".html"):
                continue
            if f in seen:
                sys.exit("Две страницы с одним именем: %s и %s" % (seen[f], folder))
            seen[f] = folder
            meta, content = parse_page(read(os.path.join(folder, f)))
            extra, unclosed = div_balance(content)
            if extra or unclosed:
                unbalanced[f] = (extra, unclosed)
            write(os.path.join(OUT, f), assemble(meta, content, layout, shared))
            count += 1
    for item in ("assets", "uploads"):
        if os.path.isdir(item):
            shutil.copytree(item, os.path.join(OUT, item))
    for item in ("favicon.ico", ".nojekyll"):
        if os.path.exists(item):
            shutil.copy(item, os.path.join(OUT, item))
    bad = check_links(OUT)
    print("Собрано страниц: %d" % count)
    if bad:
        print("ВНИМАНИЕ: не найдены файлы, на которые ссылаются страницы:")
        for p, pages in sorted(bad.items()):
            print("  %s  (страниц: %d, например %s)" % (p, len(pages), pages[0]))
    else:
        print("Битых ссылок на файлы нет.")
    if unbalanced:
        print("ВНИМАНИЕ: нарушен баланс <div> в страницах (лишних </div> / незакрытых <div>):")
        for name, (extra, unclosed) in sorted(unbalanced.items()):
            print("  %s: %d / %d" % (name, extra, unclosed))
    else:
        print("Баланс <div> во всех страницах в порядке.")


if __name__ == "__main__":
    main()

