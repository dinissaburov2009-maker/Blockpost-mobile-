#!/usr/bin/env python3
"""Собирает статический сайт из src/ и data/ в dist/ (для GitHub Pages)."""
import html, json, os, re, shutil, urllib.request
from html.parser import HTMLParser
from pathlib import Path

from homelib import render_home

ROOT = Path(__file__).resolve().parents[1]
SRC, DATA, OUT = ROOT / "src", ROOT / "data", ROOT / "dist"
FLAG_RE = re.compile(r"https://flagcdn\.com/(16x12|24x18|48x36|w40)/([a-z]{2})\.png")


def load_site():
    with open(DATA / "site.json", encoding="utf-8") as f:
        site = json.load(f)
    site.setdefault("base_url", "")
    site.setdefault("default_title", "Blockpost mobile HLTV — киберспорт Blockpost Mobile")
    site.setdefault("default_description", "Киберспортивный портал Blockpost mobile HLTV: турниры, матчи, статистика игроков и команд по Blockpost Mobile.")
    return site


def load_players_json():
    p = DATA / "players.json"
    if not p.exists():
        return "[]"
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
        if not isinstance(data, list):
            return "[]"
        return json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    except Exception:
        return "[]"


def parse_page(path: Path):
    text = path.read_text(encoding="utf-8")
    meta = {}
    if text.startswith("---\n"):
        end = text.find("\n---\n", 4)
        if end != -1:
            for line in text[4:end].splitlines():
                if ":" in line:
                    k, v = line.split(":", 1)
                    meta[k.strip()] = v.strip()
            text = text[end + 5:]
    return meta, text


def localize_flags(text: str) -> str:
    def repl(m):
        size, code = m.group(1), m.group(2)
        rel = f"assets/flags/{size}/{code}.png"
        dst = OUT / rel
        if not dst.exists():
            dst.parent.mkdir(parents=True, exist_ok=True)
            try:
                req = urllib.request.Request(m.group(0), headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(req, timeout=5) as r:
                    dst.write_bytes(r.read())
            except Exception:
                return m.group(0)
        return rel
    return FLAG_RE.sub(repl, text)


def render_nav(site, active: str) -> str:
    return "".join(
        f'<a href="{html.escape(n["href"])}"'
        + (' class="active"' if n["href"] == active else "")
        + f'>{html.escape(n["label"])}</a>'
        for n in site["nav"]
    )


def rank_delta(t, cur_pos):
    prev = t.get("prev_rank")
    if prev is None:
        return '<span class="side-rank-delta same">—</span>'
    try:
        prev_i = int(prev)
    except (TypeError, ValueError):
        return '<span class="side-rank-delta same">—</span>'
    if prev_i <= 0:
        return '<span class="side-rank-delta new">NEW</span>'
    diff = prev_i - cur_pos
    if diff > 0:
        return f'<span class="side-rank-delta up">▲ +{diff}</span>'
    if diff < 0:
        return f'<span class="side-rank-delta down">▼ {diff}</span>'
    return '<span class="side-rank-delta same">—</span>'


def render_ranking() -> str:
    with open(DATA / "ranking.json", encoding="utf-8") as f:
        teams = json.load(f)
    rows = []
    for i, t in enumerate(teams, 1):
        logo = f'<img src="{html.escape(t["logo"])}" alt="" style="width:24px;height:24px;border-radius:3px;object-fit:cover;"> ' if t.get("logo") else ""
        flag = f'<img class="flag" src="https://flagcdn.com/16x12/{html.escape(t["flag"])}.png" style="width:16px;height:12px;vertical-align:middle;border-radius:2px;"> ' if t.get("flag") else ""
        pts = t.get("pts", 0)
        try:
            pts_val = int(round(float(pts)))
        except (TypeError, ValueError):
            pts_val = 0
        delta = rank_delta(t, i)
        rows.append(
            f'<a class="side-rank-row" href="team-{t["id"]}.html">\n'
            f'<span class="side-rank-num">#{i}</span>\n'
            f'{delta}\n'
            f'{flag}{logo}<span class="side-rank-name">{html.escape(t["name"])}</span>\n'
            f'<span class="side-rank-pts">{pts_val} pts</span>\n'
            f'</a>'
        )
    return '<div class="panel">\n<div class="panel-head">Топ команд <a href="teams.html">Все →</a></div>\n' + "\n".join(rows) + "\n</div>\n"


def render_transfers() -> str:
    with open(DATA / "transfers.json", encoding="utf-8") as f:
        items = json.load(f)
    with open(DATA / "transfer_icons.json", encoding="utf-8") as f:
        icons = json.load(f)

    def side(s):
        title = html.escape(str(s.get("title") or s.get("team") or ""))
        logo = s.get("logo")
        if "team_id" in s or "team" in s or logo:
            img = f'<img src="{html.escape(logo)}" class="transfer-logo" alt=""/>' if logo else \
                  f'<span class="transfer-logo-fallback">{html.escape(str(s.get("team") or "?")[:2].upper())}</span>'
            if "team_id" in s:
                return f'<a href="team-{s["team_id"]}.html" title="{title}">{img}</a>'
            return f'<span title="{title}">{img}</span>'
        ic = icons.get(s.get("icon"), {})
        return (f'<span class="transfer-icon {html.escape(ic.get("cls", ""))}" '
                f'title="{html.escape(ic.get("title", ""))}">{ic.get("svg", "")}</span>')

    rows = [
        f'<div class="transfer-row">\n<div class="transfer-top">\n'
        f'<a class="transfer-nick" href="player-{x["player_id"]}.html">{html.escape(x["nick"])}</a>\n'
        f'<span class="transfer-date">{html.escape(x["date"])}</span>\n</div>\n'
        f'<div class="transfer-move">\n{side(x["from"])}\n<span class="transfer-arrow">→</span>\n{side(x["to"])}\n</div>\n</div>'
        for x in items
    ]
    return '<div class="panel">\n<div class="panel-head">Transfers</div>\n' + "\n".join(rows) + "\n</div>"


def render_search_index() -> str:
    """Индекс для поиска (игроки и команды) -> assets/search-index.js. Только те, у кого есть страница."""
    def load(name):
        f = DATA / name
        try:
            d = json.loads(f.read_text(encoding="utf-8")) if f.exists() else []
        except Exception:
            d = []
        return d if isinstance(d, list) else []
    teams_raw, players_raw = load("ranking.json"), load("players.json")
    pages = SRC / "pages"
    have = {p.name for p in pages.rglob("*.html")}
    teams, names, tags = [], {}, {}
    for x in players_raw:
        if isinstance(x, dict) and x.get("tag") and x.get("teamId") and (x.get("status") or "main") != "free":
            tags.setdefault(x["teamId"], str(x["tag"]))
    for i, t in enumerate(teams_raw, 1):
        if not isinstance(t, dict) or "id" not in t or f"team-{t['id']}.html" not in have:
            continue
        names[t["id"]] = str(t.get("name") or "")
        teams.append({"id": t["id"], "n": names[t["id"]], "l": t.get("logo") or "", "g": tags.get(t["id"], ""), "r": i,
                      "pts": t.get("pts", 0), "w": t.get("w", 0), "ls": t.get("l", 0)})
    players = []
    for x in players_raw:
        if not isinstance(x, dict) or "id" not in x or f"player-{x['id']}.html" not in have:
            continue
        status = x.get("status") or "main"
        players.append({"id": x["id"], "n": str(x.get("nick") or ""), "g": str(x.get("tag") or ""),
                        "t": names.get(x.get("teamId"), ""), "ro": str(x.get("role") or ""),
                        "s": status, "c": 1 if x.get("cap") else 0, "a": x.get("avatar") or ""})
    data = json.dumps({"t": teams, "p": players}, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    return "window.BP_SEARCH=" + data + ";\n"


def wrap_page(fn, content, nav, head, top, bottom, ranking, transfers):
    page_cls = "page-home" if fn in ("index.html", "news.html") else ("page-ranking" if fn == "teams.html" else "page-inner")
    top_p = top.replace('<div class="main-wrap">', f'<div class="main-wrap {page_cls}">', 1)
    side_rank = "" if fn in ("teams.html", "index.html") else ranking
    body = top_p.replace("{{nav}}", nav) + content + bottom.replace("{{ranking}}{{transfers}}", side_rank + transfers)
    # Canvas-инфографика: общий модуль card-core.js должен идти ПЕРЕД match-card.js / event-card.js
    # (defer-скрипты выполняются в порядке следования в документе).
    for prefix, script in (("match-", "match-card.js"), ("event-", "event-card.js")):
        if fn.startswith(prefix) and "assets/" + script not in body:
            tag = ""
            if "assets/card-core.js" not in body:
                tag += '<script defer src="assets/card-core.js"></script>\n'
            tag += '<script defer src="assets/%s"></script>\n' % script
            body = body.replace("</body>", tag + "</body>") if "</body>" in body else (body + "\n" + tag)
    if "assets/ui-enhance.js" not in body:
        tag = '<script defer src="assets/ui-enhance.js"></script>\n'
        body = body.replace("</body>", tag + "</body>") if "</body>" in body else (body + "\n" + tag)
    return head + body


class _DivCounter(HTMLParser):
    """Считает <div>/</div> в содержимом страницы (скрипты/стили игнорируются автоматически)."""
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.depth = 0
        self.extra_close = 0

    def handle_starttag(self, tag, attrs):
        if tag.lower() == "div":
            self.depth += 1

    def handle_endtag(self, tag):
        if tag.lower() == "div":
            if self.depth > 0:
                self.depth -= 1
            else:
                self.extra_close += 1


def div_balance(content: str):
    p = _DivCounter()
    try:
        p.feed(content)
        p.close()
    except Exception:
        return 0, 0
    return p.extra_close, p.depth


def check_links(out: Path):
    existing = {p.name for p in out.glob("*.html")}
    broken = []
    for f in sorted(out.glob("*.html")):
        s = f.read_text(encoding="utf-8", errors="ignore")
        for attr, val in re.findall(r'(href|src)=["\']([^"\'#]+)["\']', s):
            if val.startswith(("http://", "https://", "data:", "mailto:", "tg:", "javascript:", "//")):
                continue
            if val.startswith(("assets/", "uploads/")):
                if not (out / val).exists():
                    broken.append((f.name, val))
            elif val.endswith(".html") and val not in existing:
                broken.append((f.name, val))
    return broken


def main():
    site = load_site()
    players_json = load_players_json()
    head = (SRC / "layout/head.html").read_text(encoding="utf-8")
    top = (SRC / "layout/top.html").read_text(encoding="utf-8")
    bottom = (SRC / "layout/bottom.html").read_text(encoding="utf-8")
    ranking, transfers = render_ranking(), render_transfers()
    home = render_home(DATA)

    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    for folder in ("assets", "uploads"):
        if (ROOT / folder).exists():
            shutil.copytree(ROOT / folder, OUT / folder)
    if (ROOT / "favicon.ico").exists():
        shutil.copy2(ROOT / "favicon.ico", OUT / "favicon.ico")
    if (ROOT / "CNAME").exists():
        shutil.copy2(ROOT / "CNAME", OUT / "CNAME")
    (OUT / ".nojekyll").write_text("", encoding="utf-8")
    (OUT / "assets" / "search-index.js").write_text(render_search_index(), encoding="utf-8")

    pages = []
    seen = {}
    for p in sorted((SRC / "pages").rglob("*.html")):
        assert p.name not in seen, f"Дубль страницы {p.name}: {seen[p.name]} и {p}"
        seen[p.name] = p
        pages.append(p)

    unbalanced = []
    for p in pages:
        meta, content = parse_page(p)
        if "{{home}}" in content:
            content = content.replace("{{home}}", home)
        if "{{players_json}}" in content:
            content = content.replace("{{players_json}}", players_json)
        extra_close, unclosed = div_balance(content)
        if extra_close or unclosed:
            unbalanced.append((p.name, extra_close, unclosed))
        og_url = html.escape(meta.get("og_url", site["base_url"] + p.name))
        page_head = (
            head.replace("{{title}}", html.escape(meta.get("title", site["default_title"])))
                .replace("{{description}}", html.escape(meta.get("description", site["default_description"])))
                .replace("{{og_url}}", og_url)
        )
        nav = render_nav(site, meta.get("active", ""))
        full = localize_flags(wrap_page(p.name, content, nav, page_head, top, bottom, ranking, transfers))
        (OUT / p.name).write_text(full, encoding="utf-8")

    broken = check_links(OUT)
    print(f"Собрано страниц: {len(pages)} -> {OUT}")
    if unbalanced:
        print("ВНИМАНИЕ: нарушен баланс <div> в страницах (лишних </div> / незакрытых <div>):")
        for fn, ec, uc in unbalanced:
            print(f"  {fn}: {ec} / {uc}")
    if broken:
        print(f"ВНИМАНИЕ: битых ссылок {len(broken)}:")
        for src_f, target in broken[:30]:
            print(f"  {src_f} -> {target}")


if __name__ == "__main__":
    main()
