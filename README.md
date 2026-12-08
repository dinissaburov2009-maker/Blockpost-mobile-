# Blockpost mobile HLTV

Киберспортивный портал по Blockpost Mobile: новости, матчи, турниры, рейтинг команд и статистика игроков. Статический сайт на GitHub Pages.

Стек: HTML, CSS, Vanilla JS и сборщик на Python. Админ-панель работает напрямую через GitHub API.

## Сборка
```
python tools/build.py
```
Запускается из корня репозитория. Результат попадает в `dist/`. Каждая страница собирается так: `head.html` + `top.html` + содержимое + `bottom.html`.

## Структура
- `src/layout/` - общая обвязка: `head.html` (мета-теги, шрифты), `top.html` (логотип и меню), `bottom.html` (правая колонка и подвал)
- `src/pages/` - страницы по папкам (`main`, `players`, `teams`, `matches`, `events`, ...). Имена файлов не должны повторяться
- `src/pages/main/admin.html` - админ-панель
- `assets/` - стили (`style.css`, `site.css`), логотип, флаги (`flags/`)
- `uploads/` - картинки команд, игроков, турниров

## Данные (`data/`)
- `site.json` - пункты меню
- `ranking.json` - рейтинг команд, порядок строк = места. Необязательные поля: `pts`, `prev_rank` (0 = NEW)
- `players.json` - база игроков для сравнения (без файла подставляется пустой список)
- `events.json` - турниры и матчи
- `transfers.json`, `transfer_icons.json` - блок Transfers

## Утилиты (`tools/`)
- `build.py` - сборка сайта
- `rebrand.py` - название и логотип
- `delete_teams.py`, `move_to_reserve.py`, `reset_data.py` - обслуживание команд и данных

## Как править
Через админку или прямо на GitHub: откройте файл, нажмите карандаш, затем Commit changes.
