#!/usr/bin/env python3
"""Локальная миграция v2 для Blockpost mobile HLTV (лёгкая версия кнопки из админки).

Что делает:
  - data/players.json: собирает список игроков из src/pages/players/player-*.html и составов команд
    (id, nick, flag, role, cap, subroles, teamId, tag, avatar, status). Нужен для compare.html;
  - data/ranking.json: добавляет недостающие поля (pts, prev_rank, bonus, w, l, weeks, breakdown = 0)
    и, если есть турниры (data/events.json), пересчитывает очки по формуле 0–1000 как в админке;
  - src/pages/teams/team-*.html: обновляет строку .prof-sub (ранг, очки, W-L, разбивка);
  - src/pages/main/teams.html: пересобирает блоки рейтинга (порядок, очки, дельты, бары).

Чего НЕ делает: не пересобирает player-*.html, match-*.html, event-*.html, players.html, records.html, maps.html.
Для полной пересборки страниц нажмите в админке «Миграция v2: пересобрать все профили, команды, турниры, матчи и рейтинг».

Запуск из корня репозитория (сначала сделайте ветку или копию):
    python tools/migrate_v2.py --dry        # только показать, что изменится
    python tools/migrate_v2.py              # выполнить
    python tools/migrate_v2.py --no-recalc  # не пересчитывать очки, только дополнить поля
Потом: python tools/build.py
"""
import os
import sys

import v2lib as V

DRY = "--dry" in sys.argv
NO_RECALC = "--no-recalc" in sys.argv


def main():
    V.DRY = DRY
    V.chdir_root()

    # --- команды и игроки со страниц
    teams = {tid: V.parse_team(V.read(V.team_path(tid)), tid) for tid in V.list_ids("teams", "team")}
    status = {}
    for t in teams.values():
        for pid in t["main"]:
            status[int(pid)] = "main"
        for pid in t["reserve"]:
            status[int(pid)] = "reserve"
    owner = {pid: t["id"] for t in teams.values() for pid in t["main"] + t["reserve"] for pid in [int(pid)]}

    pj = os.path.join(V.DATA, "players.json")
    old_players = V.load_json(pj, [])
    tags = {tid: V.team_tag(t, old_players) for tid, t in teams.items()}
    players = []
    for pid in V.list_ids("players", "player"):
        p = V.parse_player(V.read(V.player_path(pid)), pid)
        if not p["teamId"] and pid in owner:
            p["teamId"] = owner[pid]
        st = status.get(pid, "main" if p["teamId"] else "free")
        players.append(V.players_record(p, tags.get(p["teamId"], ""), st))
    V.save_json(pj, players)
    print("data/players.json: игроков %d" % len(players))

    # --- рейтинг
    rp = os.path.join(V.DATA, "ranking.json")
    ranking = V.load_json(rp, [])
    known = {str(r.get("id")) for r in ranking}
    for tid, t in teams.items():  # команды, которых нет в рейтинге, добавляем в конец
        if str(tid) not in known:
            ranking.append({"id": tid, "name": t["name"], "flag": t["flag"], "logo": t["logo"]})
    events = V.load_json(os.path.join(V.DATA, "events.json"), [])
    if NO_RECALC:
        ranking = [V.norm_entry(r) for r in ranking]
    else:
        rosters = {tid: len(t["main"]) for tid, t in teams.items()}
        ranking = V.calc_ranking(events, ranking, rosters)
    V.save_json(rp, ranking)
    print("data/ranking.json: команд %d (%s)" % (len(ranking), "поля дополнены" if NO_RECALC else "очки пересчитаны"))

    # --- страницы команд и teams.html
    n = 0
    for place, r in enumerate(ranking, 1):
        path = V.team_path(r["id"])
        if os.path.exists(path):
            text = V.read(path)
            new = V.patch_team_sub(text, place, r)
            if new != text:
                V.write(path, new)
                n += 1
    print("team-*.html: обновлена строка рейтинга у %d команд" % n)
    tp = os.path.join(V.PAGES, "main", "teams.html")
    if os.path.exists(tp):
        V.write(tp, V.patch_teams_html(V.read(tp), ranking))
        print("teams.html: блоки рейтинга пересобраны")
    print("Готово" + (" (dry-run, файлы не менялись)" if DRY else "") + ". Дальше: python tools/build.py")


if __name__ == "__main__":
    main()
