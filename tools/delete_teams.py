#!/usr/bin/env python3
"""
Удаляет команды, всех их игроков и все трансферы (механика трансферов остаётся).

Поддерживает и старый teams.html, и новый (div.team-block с data-team-id / data-pts).
Лежит в tools/ и запускается кнопкой в GitHub: Actions -> Delete teams -> Run workflow.
Локально (из любой папки):
    python3 tools/delete_teams.py          # удалить
    python3 tools/delete_teams.py --dry    # только показать, что будет удалено

Какие команды удалять - см. DELETE_TEAMS (это id команд из data/ranking.json).
Удаляется всё: команды, их игроки (в том числе из data/players.json, откуда
страница сравнения берёт список), трансферы (список), а также матчи, новости,
рекорды и строки таблиц с ними в archive/ и в src/.
"""
import json
import os
import re
import sys
from html.parser import HTMLParser

# Всегда работаем от корня репозитория (папка выше tools/), откуда бы ни запустили.
_here = os.path.dirname(os.path.abspath(__file__))
os.chdir(os.path.dirname(_here) if os.path.basename(_here) == "tools" else _here)

# id команд: Ackerman CLNX, M & E Team, bastards, Oslik Gaming, Ower Powered, MOonz
DELETE_TEAMS = {7, 8, 11, 12, 13, 14}

# Как команды называются в архиве (полные названия, короткие теги, как в HTML).
# Логотипы берутся автоматически из data/ranking.json.
ARCHIVE_NAMES = [
    "Ackerman CLNX", "CASH",
    "M &amp; E Team", "M &amp; E", "M&amp;E",
    "Oslik Gaming", "OG",
    "bastards", "bsts",
    "Ower Powered", "OP",
    "MOonz",
]
ARCHIVE_DIR = "archive"

DRY = "--dry" in sys.argv
PAGES = "src/pages"
TEAMS_PAGE = f"{PAGES}/main/teams.html"
PLAYERS_JSON = "data/players.json"


def read(path):
    with open(path, encoding="utf-8", newline="") as f:
        return f.read()


def write(path, text):
    if DRY:
        return
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(text)


def remove(path):
    if os.path.exists(path):
        print("  удалён", path)
        if not DRY:
            os.remove(path)


VOID = {"img", "br", "hr", "input", "meta", "link", "source", "area", "col", "embed", "param", "track", "wbr", "base"}


class Node:
    __slots__ = ("tag", "cls", "start", "end", "parent")


class Tree(HTMLParser):
    """Разбор HTML с позициями элементов: чтобы вырезать элемент целиком, не ломая вёрстку."""

    def __init__(self, text):
        super().__init__(convert_charrefs=False)
        self.text, self.stack, self.nodes, self.lines = text, [], [], [0]
        for mm in re.finditer("\n", text):
            self.lines.append(mm.end())
        self.feed(text)
        self.close()
        for n in self.nodes:
            if n.end is None:
                n.end = len(text)

    def pos(self):
        line, col = self.getpos()
        return self.lines[line - 1] + col

    def handle_starttag(self, tag, attrs):
        n = Node()
        n.tag, n.cls = tag, (dict(attrs).get("class") or "").split()
        n.start, n.end = self.pos(), None
        n.parent = self.stack[-1] if self.stack else None
        self.nodes.append(n)
        if tag in VOID:
            n.end = n.start + len(self.get_starttag_text())
        else:
            self.stack.append(n)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        n = self.nodes[-1]
        if n.tag not in VOID:
            n.end = n.start + len(self.get_starttag_text())
            self.stack.pop()

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i].tag == tag:
                self.stack[i].end = self.pos() + len(tag) + 3
                del self.stack[i:]
                return



def cut(text, ranges):
    ranges = sorted(set(ranges))
    merged = []
    for a, b in ranges:
        if merged and a < merged[-1][1]:
            merged[-1] = (merged[-1][0], max(b, merged[-1][1]))
        else:
            merged.append((a, b))
    for a, b in reversed(merged):
        if text[b:b + 1] == "\n":
            b += 1
        text = text[:a] + text[b:]
    return text


TEAM_ID_RES = (
    re.compile(r'data-team-id="(\d+)"'),
    re.compile(r"toggleRoster\((\d+)\)"),
    re.compile(r'href="team-(\d+)\.html"'),
)
TOP_RE = re.compile(r"top-\d+")
PLACE_PATTERNS = (
    # старая вёрстка: "#3" прямо перед закрывающим </div>
    re.compile(r"(#)\d+(\s*</div>)"),
    # новая вёрстка: <span class="...">#3</span>
    re.compile(r"(>\s*#)\d+(\s*<)"),
    # число без решётки в элементе с классом места/ранга
    re.compile(r'(<[^>]*class="[^"]*(?:rk-(?:pos|place|num|rank)|team-(?:place|rank))[^"]*"[^>]*>\s*)\d+(\s*<)'),
)


def team_blocks(tree):
    return [n for n in tree.nodes if n.tag == "div" and "team-block" in n.cls]


def block_team_id(text):
    """id команды из блока: data-team-id (новый teams.html), toggleRoster(id) или ссылка team-id.html (старый)."""
    for rx in TEAM_ID_RES:
        m = rx.search(text)
        if m:
            return int(m.group(1))
    return None


def renumber_team_blocks(text):
    """Пересчитать места (#1, #2, ...) и классы top-1/top-2/top-3 у блоков команд.
    Работает и со старым teams.html, и с новым (data-team-id / data-pts, .rk-row)."""
    tree = Tree(text)
    edits, changed = [], 0
    for place, b in enumerate(team_blocks(tree), 1):
        chunk = text[b.start:b.end]
        new = chunk
        for rx in PLACE_PATTERNS:
            m = rx.search(new)
            if m:
                new = new[:m.start()] + m.group(1) + str(place) + m.group(2) + new[m.end():]
                break
        new = re.sub(r'(data-(?:place|rank)=")\d+(")', lambda mm: mm.group(1) + str(place) + mm.group(2), new, count=1)
        done = [False]

        def fix_class(mm, place=place, done=done):
            tokens = mm.group(1).split()
            has_top = any(TOP_RE.fullmatch(t) for t in tokens)
            if done[0] or ("rk-row" not in tokens and not has_top):
                return mm.group(0)
            done[0] = True
            tokens = [t for t in tokens if not TOP_RE.fullmatch(t)]
            if place <= 3:
                tokens.append("top-%d" % place)
            return 'class="%s"' % " ".join(tokens)

        new = re.sub(r'class="([^"]*)"', fix_class, new)
        if new != chunk:
            edits.append((b.start, b.end, new))
            changed += 1
    for a, b, v in sorted(edits, reverse=True):
        text = text[:a] + v + text[b:]
    return text, changed


for needed in ("data", "src"):
    if not os.path.isdir(needed):
        sys.exit(f"Не найдена папка {needed}/ - запустите скрипт из корня репозитория.")

# Игроки удаляемых команд (страницы уже могли быть удалены прошлым запуском - id нужны для архива)
dead_players = {"57", "62", "63", "64", "65", "66", "68", "69", "73", "78", "83", "84", "87", "88", "92",
                "151", "157", "160", "161", "162", "168", "179", "182", "274"}

# 1. Страница Teams: убрать блоки команд и собрать игроков из их составов
#    (поддерживаются старый <div class="team-block"> и новый с data-team-id / data-pts)
print("Страница Teams")
s = read(TEAMS_PAGE)
blocks = team_blocks(Tree(s))
if not blocks:
    sys.exit("Не удалось найти блоки команд (div.team-block) в teams.html - структура страницы изменилась.")

cut_ranges = []
for blk in blocks:
    text = s[blk.start:blk.end]
    tid = block_team_id(text)
    if tid is None:
        print("  ВНИМАНИЕ: у блока команды не найден id, блок оставлен (позиция %d)" % blk.start)
    elif tid in DELETE_TEAMS:
        print("  убрана команда id", tid)
        dead_players |= set(re.findall(r'href="player-(\d+)\.html"', text))
        cut_ranges.append((blk.start, blk.end))

s = cut(s, cut_ranges)
s, renumbered = renumber_team_blocks(s)
print("  оставлено команд: %d, обновлено мест/классов: %d" % (len(blocks) - len(cut_ranges), renumbered))
write(TEAMS_PAGE, s)

# 2. Игроки, чьи страницы ссылаются на удалённые команды (запасные и т.п.)
team_link = re.compile(r"team-(%s)\.html" % "|".join(map(str, DELETE_TEAMS)))
players_dir = f"{PAGES}/players"
for name in os.listdir(players_dir):
    mm = re.fullmatch(r"player-(\d+)\.html", name)
    if mm and team_link.search(read(f"{players_dir}/{name}")):
        dead_players.add(mm.group(1))

# 3. Удалить страницы команд и игроков
print("Страницы команд и игроков")
for t in sorted(DELETE_TEAMS):
    remove(f"{PAGES}/teams/team-{t}.html")
for p in sorted(dead_players, key=int):
    remove(f"{players_dir}/player-{p}.html")

# 4. Рейтинг в правой колонке
print("data/ranking.json")
ranking = json.loads(read("data/ranking.json"))
dead_logos = {os.path.basename(t["logo"]) for t in ranking if t["id"] in DELETE_TEAMS}
ranking = [t for t in ranking if t["id"] not in DELETE_TEAMS]
write(
    "data/ranking.json",
    "[\n" + ",\n".join(" " + json.dumps(t, ensure_ascii=False) for t in ranking) + "\n]\n",
)

# 5. База игроков для страницы сравнения (compare.html без <select>, список берётся из data/players.json)
print(PLAYERS_JSON)
if os.path.exists(PLAYERS_JSON):
    try:
        players = json.loads(read(PLAYERS_JSON))
    except ValueError:
        sys.exit(f"Не удалось прочитать {PLAYERS_JSON}: файл повреждён.")
    if not isinstance(players, list):
        sys.exit(f"{PLAYERS_JSON}: ожидался список игроков.")
    dead_teams = {str(t) for t in DELETE_TEAMS}
    kept = [
        pl for pl in players
        if not (isinstance(pl, dict)
                and (str(pl.get("id")) in dead_players or str(pl.get("teamId")) in dead_teams))
    ]
    print("  убрано игроков:", len(players) - len(kept))
    write(PLAYERS_JSON, json.dumps(kept, ensure_ascii=False, indent=1) + "\n")
else:
    print("  файла нет - пропускаю (его создаёт «Миграция v2» в админке)")

# 6. Трансферы: очистить список, сама механика (блок, иконки, сборка) остаётся
print("data/transfers.json -> пусто")
write("data/transfers.json", "[]\n")


# 7. Архив (archive/): матчи, новости, записи рекордов, таблицы - насовсем
# Что считается "строкой", которую надо вырезать целиком, если внутри есть упоминание
ROW_TYPES = [
    ("div", "team-block"), ("div", "match-card-new"), ("a", "cal-row"), ("div", "match-row"),
    ("div", "record-row"), ("a", "news-item"), ("a", "news-nav-row"), ("a", "hNh-row"),
    ("div", "po-match"), ("div", "bracket-match"), ("a", "gs-row"), ("tr", None),
]


def row_of(node):
    while node is not None:
        for tag, cls in ROW_TYPES:
            if node.tag == tag and (cls is None or cls in node.cls):
                return node
        node = node.parent
    return None


def innermost(nodes, pos):
    best = None
    for n in nodes:
        if n.start <= pos < n.end and (best is None or n.start >= best.start):
            best = n
    return best


def renumber(text):
    """Пересчитать номера мест после удаления строк (рекорды, таблицы, группы)."""
    tree = Tree(text)
    groups = {}
    for n in tree.nodes:
        if n.tag == "div" and "record-row" in n.cls:
            kind = "rec"
        elif n.tag == "a" and "gs-row" in n.cls:
            kind = "gs"
        elif n.tag == "tr" and n.parent is not None and n.parent.tag == "tbody":
            kind = "tr"
        else:
            continue
        groups.setdefault((kind, id(n.parent)), []).append(n)
    pats = {
        "rec": r'(<span class="record-pos">)(\d+)(</span>)',
        "gs": r'(<span class="gs-pos">)(\d+)(</span>)',
        "tr": r'(<td class="l"[^>]*>)(\d+)(</td>)',
    }
    edits = []
    for (kind, _), rows in groups.items():
        found = [re.search(pats[kind], text[r.start:r.end]) for r in rows]
        if not all(found):
            continue
        nums = [int(m.group(2)) for m in found]
        if any(a >= b for a, b in zip(nums, nums[1:])):
            continue  # не похоже на нумерацию мест
        for i, (r, m) in enumerate(zip(rows, found), 1):
            if nums[i - 1] != i:
                edits.append((r.start + m.start(2), r.start + m.end(2), str(i)))
    for a, b, v in sorted(edits, reverse=True):
        text = text[:a] + v + text[b:]
    return text


def name_re():
    return "|".join(r"(?<![\w])%s(?![\w])" % re.escape(x) for x in ARCHIVE_NAMES)


if os.path.isdir(ARCHIVE_DIR):
    print("Архив и остальные страницы с упоминаниями")
    logo_re = "|".join(re.escape(x) for x in sorted(dead_logos)) or r"(?!)"
    id_re = "|".join(sorted(dead_players, key=int)) or r"(?!)"
    NAME = re.compile(name_re())
    LOGO = re.compile(logo_re)
    PLAYER = re.compile(r"player-(?:%s)\.html" % id_re)

    def dead_files(sub, prefix):
        folder = f"{ARCHIVE_DIR}/pages/{sub}"
        found = []
        if os.path.isdir(folder):
            for name in sorted(os.listdir(folder)):
                mm = re.fullmatch(prefix + r"-(\d+)\.html", name)
                if mm:
                    t = read(f"{folder}/{name}")
                    if LOGO.search(t) or NAME.search(t):
                        found.append((mm.group(1), f"{folder}/{name}"))
        return found

    dead_matches = dead_files("matches", "match")
    dead_news = dead_files("news", "news_item")
    for _, path in dead_matches + dead_news:
        remove(path)
    parts = []
    if dead_matches:
        parts.append(r"match-(?:%s)\.html|page=match&amp;id=(?:%s)\b" % (("|".join(i for i, _ in dead_matches),) * 2))
    if dead_news:
        parts.append(r"news_item-(?:%s)\.html|page=news_item&amp;id=(?:%s)\b" % (("|".join(i for i, _ in dead_news),) * 2))
    LINK = re.compile("|".join(parts)) if parts else None

    leftovers = []
    walk = [x for d in (ARCHIVE_DIR, "src") for x in sorted(os.walk(d))]  # архив и действующие страницы (maps и т.п.)
    for root, _, files in walk:
        for f in sorted(files):
            if not f.endswith(".html"):
                continue
            path = os.path.join(root, f).replace(os.sep, "/")
            if not os.path.exists(path):
                continue
            text = read(path)
            tree = Tree(text)
            ranges, rows_removed, unhandled = [], 0, []
            for rx in (LOGO, PLAYER, NAME, LINK):
                if rx is None:
                    continue
                for mm in rx.finditer(text):
                    row = row_of(innermost(tree.nodes, mm.start()))
                    if row is None:
                        unhandled.append(mm.group(0))
                    else:
                        ranges.append((row.start, row.end))
            if not ranges and not unhandled:
                continue
            new = cut(text, ranges)
            if ranges:
                new = renumber(new)
            if unhandled:
                # тег команды рядом с ником ("ник · bsts") просто убираем
                tags = "|".join(re.escape(x) for x in ARCHIVE_NAMES)
                new = re.sub(r"\s*·\s*(?:%s)(?![\w])" % tags, "", new)
                unhandled = sorted(set(m.group(0) for m in NAME.finditer(new)) |
                                   set(m.group(0) for m in LOGO.finditer(new)))
            # пустые дни в календаре
            if "cal-day" in new:
                t2 = Tree(new)
                empty = [(n.start, n.end) for n in t2.nodes
                         if n.tag == "div" and "cal-day" in n.cls and "cal-row" not in new[n.start:n.end]]
                new = cut(new, empty)
            # пересчёт мест на странице команд (старая и новая вёрстка)
            if ranges and "team-block" in new:
                new, _ = renumber_team_blocks(new)
            if new != text:
                print(f"  {path}: убрано строк/блоков {len(set(ranges))}")
                write(path, new)
            if unhandled:
                leftovers.append((path, sorted(set(unhandled))))
    if leftovers:
        print("  ВНИМАНИЕ, остались упоминания вне строк (проверьте вручную):")
        for path, what in leftovers:
            print("   ", path, what)

# 8. Проверка: не осталось ли ссылок на удалённое
bad = []
for root, _, files in os.walk("src"):
    for f in files:
        path = os.path.join(root, f)
        if not os.path.exists(path):
            continue
        text = read(path)
        if team_link.search(text) or any(
            re.search(r"player-%s\.html" % p, text) for p in dead_players
        ):
            bad.append(path)

print()
print(("ТЕСТОВЫЙ ЗАПУСК, ничего не изменено. " if DRY else "") +
      f"Команд: {len(DELETE_TEAMS)}, игроков: {len(dead_players)}.")
if bad and not DRY:
    print("Остались ссылки на удалённое в файлах:", *bad, sep="\n  ")
