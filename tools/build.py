#!/usr/bin/env python3
"""Сборка сайта: src/ + data/ + assets/ + uploads/  ->  dist/

Запускается из корня репозитория:  python tools/build.py
Страница = layout/head.html + layout/top.html + [содержимое страницы] + layout/bottom.html
"""
import html
import json
import os
import re
import shutil
import sys

SRC, DATA, OUT = "src", "data", "dist"

NAV_LINE = '<a class="{cls}" href="{href}">{label}</a>\n'
RANK_HEAD = ('<div class="panel">\n<div class="panel-head">Team Ranking '
             '<a href="teams.html">Все →</a></div>\n<div>\n')
RANK_ROW = ('<a class="side-rank-row" href="team-{id}.html">\n<span class="side-rank-num">#{n}</span>\n'
            '<img class="flag" src="{flag}" style="width:16px;height:12px;vertical-align:middle;'
            'border-radius:2px;"/> <img src="{logo}" style="width:24px;height:24px;object-fit:contain;'
            'vertical-align:middle;border-radius:3px"/> <span class="side-rank-name">{name}</span>\n</a>\n')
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


def render_ranking(teams):
    rows = "".join(RANK_ROW.format(id=t["id"], n=n, flag=flag_src(t["flag"]), logo=t["logo"],
                                   name=html.escape(t["name"], quote=False))
                   for n, t in enumerate(teams, 1))
    return RANK_HEAD + rows + RANK_FOOT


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
    return localize_flags(head + top + main + bottom)


def load_shared():
    return {
        "nav": load_json("site.json")["nav"],
        "ranking": render_ranking(load_json("ranking.json")),
        "transfers": render_transfers(load_json("transfers.json"), load_json("transfer_icons.json")),
    }


def load_layout():
    return {k: read(os.path.join(SRC, "layout", k + ".html")) for k in ("head", "top", "bottom")}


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
    count, seen = 0, {}
    for folder, _, files in os.walk(os.path.join(SRC, "pages")):
        for f in sorted(files):
            if not f.endswith(".html"):
                continue
            if f in seen:
                sys.exit("Две страницы с одним именем: %s и %s" % (seen[f], folder))
            seen[f] = folder
            meta, content = parse_page(read(os.path.join(folder, f)))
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


if __name__ == "__main__":
    main()

