#!/usr/bin/env python3
"""
Переводит игрока из основного состава команды в запас.

Запуск (из корня репозитория):
    python3 tools/move_to_reserve.py Span1x
    python3 tools/move_to_reserve.py Span1x --dry     # только показать, что изменится

Что меняется:
  - src/pages/teams/team-N.html : карточка убирается из Main Roster и появляется в панели «Запас»
                                  (панель создаётся, если её ещё нет; счётчик «N игроков» обновляется)
  - src/pages/main/teams.html   : игрок убирается из раскрывающегося состава команды
  - data/transfers.json         : добавляется запись «Команда -> Переведён в запас»
"""
import datetime
import glob
import html
import json
import os
import re
import sys

_here = os.path.dirname(os.path.abspath(__file__))
os.chdir(os.path.dirname(_here) if os.path.basename(_here) == "tools" else _here)

args = [a for a in sys.argv[1:] if not a.startswith("--")]
DRY = "--dry" in sys.argv
if not args:
    sys.exit("Укажите ник: python3 tools/move_to_reserve.py Span1x")
NICK = args[0]

PAGES = "src/pages"


def read(p):
    with open(p, encoding="utf-8", newline="") as f:
        return f.read()


def write(p, s):
    if not DRY:
        with open(p, "w", encoding="utf-8", newline="") as f:
            f.write(s)


def plural(n):
    if n % 10 == 1 and n % 100 != 11:
        return f"{n} игрок"
    if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14:
        return f"{n} игрока"
    return f"{n} игроков"


# 1. Находим страницу игрока по нику
pid = None
for path in glob.glob(f"{PAGES}/players/player-*.html"):
    m = re.search(r'<div class="pp-name">\s*(?:<img[^>]*/>\s*)?([^<]*?)\s*</div>', read(path))
    if m and html.unescape(m.group(1)).strip().lower() == NICK.lower():
        pid = re.search(r"player-(\d+)\.html", path).group(1)
        player_page = read(path)
        break
if not pid:
    sys.exit(f"Игрок {NICK} не найден в {PAGES}/players/")

team_m = re.search(r'<a class="pp-team" href="team-(\d+)\.html"><img src="([^"]+)"[^>]*/><span>([^<]*)</span>', player_page)
if not team_m:
    sys.exit(f"У игрока {NICK} не найдена команда на странице игрока.")
tid, team_logo, team_name = team_m.group(1), team_m.group(2), html.unescape(team_m.group(3))
role_m = re.search(r'<span class="pp-chip">([^<]+)</span>', player_page)
role = role_m.group(1) if role_m else ""
print(f"{NICK}: player-{pid}, команда {team_name} (team-{tid})")

# 2. Страница команды
tpath = f"{PAGES}/teams/team-{tid}.html"
t = read(tpath)
card_re = re.compile(r'<a class="pcard" href="player-%s\.html">.*?</a>\n' % pid, re.S)
cm = card_re.search(t)
if not cm:
    sys.exit(f"{NICK} уже не в основном составе {tpath} (возможно, уже в запасе).")
card = cm.group(0)
flag = re.search(r'<img class="flag"[^>]*/>', card).group(0)
rating = re.search(r'<b([^>]*)>([\d.]+)</b><span>Rating</span>', card)
kd = re.search(r'<b([^>]*)>([\d.]+)</b><span>K/D</span>', card)
t = t[:cm.start()] + t[cm.end():]

bcard = (
    f'<a class="bcard" href="player-{pid}.html">\n<span class="bcard-line"></span>\n'
    f'<span class="bavatar">\r\n                                            {html.escape(NICK[:2].upper())}'
    f'                                    </span>\n<span class="binfo">\n'
    f'<span class="bname">{flag} {html.escape(NICK, quote=False)}</span>\n'
    f'<span class="bmeta">{html.escape(role, quote=False)}</span>\n</span>\n'
    f'<span class="bstats">\n<b{rating.group(1) if rating else ""}>{rating.group(2) if rating else "0.00"}</b>\n<span>Rating</span>\n</span>\n'
    f'<span class="bstats">\n<b{kd.group(1) if kd else ""}>{kd.group(2) if kd else "0.00"}</b>\n<span>K/D</span>\n</span>\n'
    f'<span class="btag">Запас</span>\n</a>\n'
)

if 'panel-head--gold' in t:
    # панель «Запас» уже есть: добавить карточку в конец bgrid и обновить счётчик
    head = t.index('panel-head--gold')
    grid = t.index('<div class="bgrid">\n', head) + len('<div class="bgrid">\n')
    end = t.index("</a>\n</div>\n</div>", grid) + len("</a>\n")
    t = t[:end] + bcard + t[end:]
    cnt = t.count('<span class="btag">Запас</span>')
    t = re.sub(r'(color:var\(--dim\)">)\d+ игрок[а-я]*(</span>)', r"\g<1>%s\2" % plural(cnt), t, count=1)
else:
    # панели нет: создать сразу после основного состава
    panel = (
        '<div class="panel">\n<div class="panel-head panel-head--gold">\r\n        Запас\r\n'
        f'        <span style="font-size:11px;font-weight:600;text-transform:none;color:var(--dim)">{plural(1)}</span>\n</div>\n'
        f'<div class="bgrid">\n{bcard}</div>\n</div>\n'
    )
    m = re.search(r'<div class="roster-grid">.*?</a>\n</div>\n</div>\n', t, re.S)
    if not m:
        sys.exit("Не удалось найти конец Main Roster - структура страницы команды изменилась.")
    t = t[:m.end()] + panel + t[m.end():]
write(tpath, t)
print("  страница команды обновлена")

# 3. Список команд (раскрывающийся состав)
tp = f"{PAGES}/main/teams.html"
s = read(tp)
s2, n = re.subn(r'<a class="hltv-player-card" href="player-%s\.html">.*?</a>\n' % pid, "", s, flags=re.S)
if n:
    write(tp, s2)
    print("  убран из состава на странице Teams")

# 4. Трансфер
jp = "data/transfers.json"
tr = json.loads(read(jp) or "[]")
tr.insert(0, {
    "player_id": int(pid),
    "nick": NICK,
    "date": datetime.date.today().strftime("%d.%m.%Y"),
    "from": {"team": team_name, "logo": team_logo},
    "to": {"icon": "bench"},
})
write(jp, json.dumps(tr, ensure_ascii=False, indent=1) + "\n")
print("  добавлен трансфер в data/transfers.json")
print("Готово" + (" (dry-run, файлы не менялись)" if DRY else ""))
