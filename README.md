# OpenLeague (копия сайта на GitHub Pages)

Сайт собирается автоматически: правите файлы - GitHub сам пересобирает и публикует (1-2 минуты).

## Где что лежит
- `data/ranking.json` - рейтинг команд в правой колонке (порядок строк = места)
- `data/transfers.json` - блок Transfers; иконки в `data/transfer_icons.json`
- `data/site.json` - пункты меню
- `src/layout/` - общая обвязка: `head.html` (шапка страницы), `top.html` (логотип и меню), `bottom.html` (правая колонка и подвал)
- `src/pages/` - содержимое каждой страницы по папкам (players, teams, matches, news, events, ...)
- `assets/site.css` - все стили сайта; `assets/style.css` - базовые стили
- `assets/flags/` - флаги стран; `uploads/` - картинки команд, игроков, турниров

## Как править
Откройте файл на GitHub -> значок карандаша -> Commit changes. Сайт обновится сам.

## Массовая замена текста
Actions -> Site -> Run workflow -> заполните "Найти" и "Заменить на". Заменит текст сразу во всех файлах `src/`, `data/`, `assets/`.
