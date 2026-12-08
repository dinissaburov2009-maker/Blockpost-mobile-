#!/usr/bin/env python3
"""Шаг 1 рефакторинга: убрать дублирующиеся инлайн <style>/<script>
из src/pages/players/player-*.html и src/pages/teams/team-*.html.
Правила уже лежат в assets/site.css, функция olCopyShare — в assets/app.js.
Запуск из корня проекта: python tools/clean_inline_step1.py [--dry]"""
import re, sys, glob, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DRY = '--dry' in sys.argv
STYLE_MARKS = ('.achb-card', '.share-bar', '.team-award', '@layer pform-fallback')
SCRIPT_MARKS = ('function olCopyShare',)
def clean(t):
    def st(m):
        return '' if any(k in m.group(1) for k in STYLE_MARKS) else m.group(0)
    def sc(m):
        return '' if any(k in m.group(1) for k in SCRIPT_MARKS) else m.group(0)
    t = re.sub(r'[ \t]*<style\b[^>]*>(.*?)</style>[ \t]*\n?', st, t, flags=re.S)
    t = re.sub(r'[ \t]*<script\b[^>]*>(.*?)</script>[ \t]*\n?', sc, t, flags=re.S)
    return t
files = sorted(glob.glob(os.path.join(ROOT, 'src/pages/players/player-*.html')) +
               glob.glob(os.path.join(ROOT, 'src/pages/teams/team-*.html')))
changed = left = 0
for f in files:
    s = open(f, encoding='utf-8').read(); n = clean(s)
    if n != s:
        changed += 1
        if not DRY: open(f, 'w', encoding='utf-8').write(n)
    if re.search(r'<style\b|<script\b', n): left += 1; print('осталось инлайн-блоков:', os.path.relpath(f, ROOT))
print(f'файлов: {len(files)}, изменено: {changed}, с остатками: {left}', '(dry-run)' if DRY else '')
