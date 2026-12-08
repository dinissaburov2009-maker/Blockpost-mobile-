#!/usr/bin/env python3
"""Переводит игрока из основного состава команды в запас (Blockpost mobile HLTV).

Запуск из корня репозитория:
    python tools/move_to_reserve.py Span1x
    python tools/move_to_reserve.py Span1x --dry       # только показать, что изменится
    python tools/move_to_reserve.py Span1x --no-rank   # не трогать очки рейтинга команды

Что меняется:
  - src/pages/teams/team-N.html : карточка .pcard убирается из Main Roster и появляется в панели «Запас»
                                  (.bcard с бейджем роли, короной капитана и подролями; панель создаётся,
                                  если её ещё нет; счётчик обновляется)
  - src/pages/main/teams.html   : игрок убирается из раскрывающегося состава команды
  - data/players.json           : status -> "reserve" (список для compare.html)
  - data/transfers.json         : запись «Команда -> Переведён в запас»
  - data/ranking.json           : в рейтинге команды учитывается неполный состав (часть «Maps & Stability»
                                  даёт до 40 очков за 5 игроков в основе). Это быстрая поправка без перестановки
                                  мест; точный пересчёт: админка -> «Рейтинг» -> «Пересчитать рейтинг…».
"""
import datetime
import html
import os
import re
import sys

import v2lib as V

args = [a for a in sys.argv[1:] if not a.startswith("--")]
V.DRY = "--dry" in sys.argv
NO_RANK = "--no-rank" in sys.argv
if not args:
    sys.exit("Укажите ник: python tools/move_to_reserve.py Span1x")
NICK = args[0]


def plural(n):
    if n % 10 == 1 and n % 100 != 11:
        return "%d игрок" % n
    if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14:
        return "%d игрока" % n
    return "%d игроков" % n


def find_player():
    for pid in V.list_ids("players", "player"):
        p = V.parse_player(V.read(V.player_path(pid)), pid)
        if p["nick"].lower() == NICK.lower():
            return p
    sys.exit("Игрок %s не найден в %s/players/" % (NICK, V.PAGES))


def build_bcard(p, rating_attrs, rating, kd):
    ava = '<img alt="" src="%s"/>' % V.esc(p["avatar"]) if p["avatar"] else V.esc(p["nick"][:2].upper())
    meta = V.role_badge(p["role"], p["cap"]) + V.subroles_html(p["subroles"]) + (" %s лет" % V.esc(p["age"]) if p["age"] else "")
    return (
        '<a class="bcard" href="player-%d.html">\n<span class="bcard-line"></span>\n<span class="bavatar">%s</span>\n'
        '<span class="binfo">\n<span class="bname">%s %s</span>\n<span class="bmeta">%s</span>\n</span>\n'
        '<span class="bstats">\n<b%s>%s</b>\n<span>Rating</span>\n</span>\n'
        '<span class="bstats">\n<b>%s</b>\n<span>K/D</span>\n</span>\n'
        '<span class="btag">Запас</span>\n</a>\n'
        % (p["id"], ava, V.flag_img(p["flag"]), V.esc(p["nick"]), meta, rating_attrs, rating, kd))


def move_in_team_page(p):
    path = V.team_path(p["teamId"])
    if not os.path.exists(path):
        sys.exit("Нет страницы команды %s" % path)
    t = V.read(path)
    cm = re.search(r'<a class="pcard" href="player-%d\.html">.*?</a>\n' % p["id"], t, re.S)
    if not cm:
        sys.exit("%s уже не в основном составе %s (возможно, уже в запасе)." % (NICK, path))
    card = cm.group(0)
    rm = re.search(r'<b([^>]*)>([^<]*)</b><span>Rating</span>', card)
    km = re.search(r'<b([^>]*)>([^<]*)</b><span>K/D</span>', card)
    t = t[:cm.start()] + t[cm.end():]
    bcard = build_bcard(p, rm.group(1) if rm else "", rm.group(2) if rm else "0.00", km.group(2) if km else "0.00")

    if "panel-head--gold" in t:
        head = t.index("panel-head--gold")
        grid = t.index('<div class="bgrid">', head)
        end = V.block_end(t, grid) - len("</div>")
        t = t[:end] + bcard + t[end:]
        cnt = t.count('<span class="btag">Запас</span>')
        t = re.sub(r'(color:var\(--dim\)">)\d+(?: игрок[а-я]*)?(</span>)', r"\g<1>%d\2" % cnt, t, count=1)
    else:
        panel = ('<div class="panel">\n<div class="panel-head panel-head--gold">\nЗапас\n'
                 '<span style="font-size:11px;font-weight:600;text-transform:none;color:var(--dim)">1</span>\n</div>\n'
                 '<div class="bgrid">\n%s</div>\n</div>\n' % bcard)
        g = t.find('<div class="roster-grid">')
        if g < 0:
            sys.exit("Не найден Main Roster: структура страницы команды изменилась.")
        start = t.rfind('<div class="panel">', 0, g)
        end = V.block_end(t, start)
        if t[end:end + 1] == "\n":
            end += 1
        t = t[:end] + panel + t[end:]
    return path, t


def main():
    V.chdir_root()
    p = find_player()
    if not p["teamId"]:
        sys.exit("У игрока %s нет команды (свободный агент)." % NICK)
    team_page = V.read(V.team_path(p["teamId"]))
    team = V.parse_team(team_page, p["teamId"])
    print("%s: player-%d, команда %s (team-%d)" % (NICK, p["id"], team["name"], team["id"]))

    # 1. страница команды
    tpath, t = move_in_team_page(p)
    before = len(team["main"])
    after = before - 1

    # 2. рейтинг команды (быстрая поправка)
    rpath = os.path.join(V.DATA, "ranking.json")
    ranking = [V.norm_entry(x) for x in V.load_json(rpath, [])]
    idx = next((i for i, x in enumerate(ranking) if str(x["id"]) == str(team["id"])), None)
    if idx is not None and not NO_RANK:
        e = ranking[idx]
        dm = V.jsround(V.clamp(e["breakdown"]["maps"] + 40 * (min(1, after / 5) - min(1, before / 5)), 0, 250)) - e["breakdown"]["maps"]
        e["breakdown"]["maps"] += dm
        e["pts"] = V.jsround(V.clamp(e["pts"] + dm, 0, 1000))
        V.save_json(rpath, ranking)
        t = V.patch_team_sub(t, idx + 1, e)
        tp = os.path.join(V.PAGES, "main", "teams.html")
        if os.path.exists(tp):
            V.write(tp, V.patch_teams_html(V.read(tp), ranking))
        print("  рейтинг: Maps %+d, pts %d (основа %d -> %d)" % (dm, e["pts"], before, after))
    V.write(tpath, t)
    print("  страница команды обновлена")

    # 3. список команд (раскрывающийся состав)
    tp = os.path.join(V.PAGES, "main", "teams.html")
    if os.path.exists(tp):
        s = V.read(tp)
        s2, n = re.subn(r'<a class="hltv-player-card" href="player-%d\.html">.*?</a>\n' % p["id"], "", s, flags=re.S)
        if n:
            V.write(tp, s2)
            print("  убран из состава на странице Teams")

    # 4. data/players.json (compare.html)
    pj = os.path.join(V.DATA, "players.json")
    players = V.load_json(pj, [])
    hit = next((x for x in players if x.get("id") == p["id"]), None)
    if hit:
        hit["status"] = "reserve"
    else:
        players.append(V.players_record(p, V.team_tag(team, players), "reserve"))
    V.save_json(pj, players)
    print("  data/players.json: status = reserve")

    # 5. трансфер
    jp = os.path.join(V.DATA, "transfers.json")
    tr = V.load_json(jp, [])
    tr.insert(0, {"player_id": p["id"], "nick": NICK if NICK.lower() != p["nick"].lower() else p["nick"],
                  "date": datetime.date.today().strftime("%d.%m.%Y"),
                  "from": {"team": team["name"], "logo": team["logo"]}, "to": {"icon": "bench"}})
    V.save_json(jp, tr)
    print("  добавлен трансфер в data/transfers.json")
    print("Готово" + (" (dry-run, файлы не менялись)" if V.DRY else "") + ". Дальше: python tools/build.py")


if __name__ == "__main__":
    main()
