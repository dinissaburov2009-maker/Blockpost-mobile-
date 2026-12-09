#!/usr/bin/env python3
"""Шаг 2Б рефакторинга: убрать дублирующиеся инлайн <style>/<script>
из src/pages/events/event-*.html (а заодно из teams.html / news.html, если там остались
старые вставки генератора). Все эти правила теперь лежат в assets/site.css,
а скрипты (вкладки #evn, olCopyUrl, toggleRoster, showStatTab, фильтр .ev-tabs) — в assets/app.js.

Запуск из корня проекта:
    python tools/clean_inline_step2.py --dry   # только посчитать
    python tools/clean_inline_step2.py         # применить

Защита от повторного запуска: после успешного применения создаётся файл
tools/.clean_inline_step2.done — пока он есть, скрипт ничего не делает
(для повторного прогона запустите с --force). Сами замены идемпотентны."""
import re, sys, glob, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARK = os.path.join(ROOT, 'tools', '.clean_inline_step2.done')
DRY = '--dry' in sys.argv
FORCE = '--force' in sys.argv

# Признаки ИМЕННО наших дублей (чужие/страничные блоки не трогаем)
STYLE_MARKS = (
    '.ev-awards', '.podium', '.mvp-strip', '.aim-champ', '.aim-theme', '.bracket', '.bb-row',
    '@layer rk-fallback', '@layer ach-fallback', '@layer pform-fallback',
    '.share-bar', '.achb-card',
)
SCRIPT_MARKS = (
    '#evn .evn-tab',            # вкладки турнира
    'function olCopyShare',
    'function olCopyUrl',
    'function toggleRoster',
    'function showStatTab',
    'querySelectorAll(".ev-tab")',   # фильтр турниров
)

def clean(t):
    def st(m):
        return '' if any(k in m.group(1) for k in STYLE_MARKS) else m.group(0)
    def sc(m):
        return '' if any(k in m.group(1) for k in SCRIPT_MARKS) else m.group(0)
    t = re.sub(r'[ \t]*<style\b[^>]*>(.*?)</style>[ \t]*\r?\n?', st, t, flags=re.S)
    t = re.sub(r'[ \t]*<script\b(?![^>]*\bsrc=)[^>]*>(.*?)</script>[ \t]*\r?\n?', sc, t, flags=re.S)
    return t

def main():
    if os.path.exists(MARK) and not FORCE and not DRY:
        print('Шаг 2Б уже применялся (есть tools/.clean_inline_step2.done) — пропуск. Для повтора: --force')
        return 0
    files = sorted(glob.glob(os.path.join(ROOT, 'src/pages/events/event-*.html')))
    for extra in ('src/pages/main/teams.html', 'src/pages/main/news.html'):
        p = os.path.join(ROOT, extra)
        if os.path.exists(p): files.append(p)
    changed = left = 0
    for f in files:
        with open(f, encoding='utf-8', newline='') as fh: s = fh.read()
        n = clean(s)
        if n != s:
            changed += 1
            if not DRY:
                with open(f, 'w', encoding='utf-8', newline='') as fh: fh.write(n)
        if re.search(r'<style\b|<script\b', n):
            left += 1
            print('осталось инлайн-блоков:', os.path.relpath(f, ROOT))
    print('файлов: %d, изменено: %d, с остатками: %d%s' % (len(files), changed, left, ' (dry-run)' if DRY else ''))
    if not DRY:
        with open(MARK, 'w', encoding='utf-8') as fh: fh.write('step2 applied\n')
    return 0

if __name__ == '__main__':
    sys.exit(main())
