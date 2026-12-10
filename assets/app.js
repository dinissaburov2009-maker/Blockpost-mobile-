/* Blockpost mobile HLTV — единый лёгкий скрипт сайта (подключается один раз в head.html с defer).
 *
 * Содержит:
 *   1. Копирование ссылок            (olCopyShare / olCopyUrl)
 *   2. Делегированные переключатели  (stats-switch, вкладки турнира #evn, фильтр .ev-tabs,
 *                                      раскрытие составов, вкладки карт матча, клик по строке)
 *   3. Шапка: автоскролл активного пункта меню (.site-nav)
 *   4. Compare: поднятие открытого слота поиска (.cmp-slot)
 *   5. Каркас: нижняя панель, шторка «Ещё»; поиск игроков и команд (#searchPanel, индекс assets/search-index.js)
 *
 * Работает в двух режимах разметки:
 *   - новая (без инлайн-JS):  data-copy-share / data-copy-url / data-roster / data-stat-tab /
 *                              data-stats-mode / data-href
 *   - старая (уже собранные страницы): onclick="olCopyShare(this)", toggleRoster(id),
 *                              showStatTab(id, btn) — глобальные функции сохранены ниже.
 * Page-specific логика (compare.html, admin.html) остаётся на своих страницах.
 */
(function () {
  'use strict';

  var doc = document;

  function $all(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }

  /* ------------------------------------------------------------------ */
  /* 1. Копирование ссылок                                              */
  /* ------------------------------------------------------------------ */
  function copyText(text, cb) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { cb(true); }, function () { cb(false); });
      return;
    }
    var ta = doc.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    doc.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
    doc.body.removeChild(ta);
    cb(ok);
  }

  function absUrl(url) {
    try { return new URL(url, location.href).href; } catch (e) { return url; }
  }

  /* Кнопка «Поделиться» (.share-bar): подпись в <span> меняется на 1.8 с */
  function olCopyShare(btn) {
    var url = absUrl(btn.getAttribute('data-url') || location.href);
    copyText(url, function (ok) {
      var label = btn.querySelector('span');
      var old = label ? label.textContent : '';
      if (label) label.textContent = ok ? 'Скопировано' : 'Не удалось';
      btn.classList.add('copied');
      setTimeout(function () {
        if (label) label.textContent = old;
        btn.classList.remove('copied');
      }, 1800);
      if (!ok && navigator.share) { try { navigator.share({ url: url }); } catch (e) {} }
    });
  }

  /* Иконка 🔗 у новости: сама иконка на 1.5 с превращается в ✓ / ✗ */
  function olCopyUrl(el) {
    var url = absUrl(el.getAttribute('data-url') || location.href);
    var old = el.getAttribute('data-icon') || el.textContent;
    el.setAttribute('data-icon', old);
    copyText(url, function (ok) {
      el.textContent = ok ? '✓' : '✗';
      el.classList.add('copied');
      setTimeout(function () { el.textContent = old; el.classList.remove('copied'); }, 1500);
    });
  }

  /* ------------------------------------------------------------------ */
  /* 2. Переключатели                                                   */
  /* ------------------------------------------------------------------ */

  /* «Поверхностная / Подробная»: атрибут data-stats на ближайшем контейнере */
  function setStatsMode(btn, mode) {
    var wrap = btn.closest('[data-stats]');
    if (wrap) wrap.setAttribute('data-stats', mode);
    $all('button', btn.parentNode).forEach(function (b) { b.classList.toggle('active', b === btn); });
  }

  /* Вкладки карт на странице матча (Общая / карта N) */
  function showStatTab(id, btn) {
    $all('.stat-content').forEach(function (el) { el.style.display = 'none'; });
    var pane = doc.getElementById(id);
    if (pane) pane.style.display = 'block';
    $all('.tab-btn').forEach(function (b) { b.classList.remove('active'); });
    if (btn) btn.classList.add('active');
  }

  /* Раскрытие составов на teams.html */
  function toggleRoster(id) {
    var row = doc.getElementById('roster-' + id);
    if (!row) return;
    var wasOpen = row.classList.contains('active');
    $all('.team-roster').forEach(function (el) { el.classList.remove('active'); });
    $all('.rk-row').forEach(function (el) { el.setAttribute('aria-expanded', 'false'); });
    if (!wasOpen) {
      row.classList.add('active');
      var head = row.previousElementSibling;
      if (head) head.setAttribute('aria-expanded', 'true');
    }
  }

  /* Вкладки турнира: #evn .evn-tab[data-t] ↔ .evn-pane#evn-<id>, deep-link по #hash */
  function showEventTab(id) {
    $all('#evn .evn-tab').forEach(function (t) { t.classList.toggle('active', t.getAttribute('data-t') === id); });
    $all('.evn-pane').forEach(function (p) { p.classList.toggle('active', p.id === 'evn-' + id); });
  }

  /* Фильтр турниров на events.html: .ev-tab[data-filter] ↔ #evGrid .ev-card[data-status] */
  function filterEvents(tab) {
    var filter = tab.getAttribute('data-filter');
    $all('.ev-tab').forEach(function (t) { t.classList.toggle('active', t === tab); });
    var visible = 0;
    $all('#evGrid .ev-card').forEach(function (card) {
      var show = filter === 'all' || card.getAttribute('data-status') === filter;
      card.style.display = show ? '' : 'none';
      if (show) visible++;
    });
    var empty = doc.getElementById('evEmpty');
    if (empty) empty.style.display = visible ? 'none' : 'block';
  }

  /* Единый делегированный обработчик кликов */
  doc.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var el;

    if ((el = t.closest('[data-copy-share]'))) { olCopyShare(el); return; }
    if ((el = t.closest('[data-copy-url]'))) {
      e.preventDefault(); e.stopPropagation();
      olCopyUrl(el);
      return;
    }
    if ((el = t.closest('[data-stats-mode]'))) { setStatsMode(el, el.getAttribute('data-stats-mode')); return; }
    if ((el = t.closest('[data-stat-tab]'))) { showStatTab(el.getAttribute('data-stat-tab'), el); return; }
    if ((el = t.closest('[data-roster]'))) { toggleRoster(el.getAttribute('data-roster')); return; }
    if ((el = t.closest('#evn .evn-tab'))) { showEventTab(el.getAttribute('data-t')); return; }
    if ((el = t.closest('.ev-tab[data-filter]'))) { filterEvents(el); return; }
    /* Кликабельная строка/карточка: переход, если клик не по ссылке/кнопке внутри */
    if ((el = t.closest('[data-href]')) && !t.closest('a, button')) { location.href = el.getAttribute('data-href'); }
  });

  /* Клавиатура для раскрывающихся строк составов (role/tabindex задаёт разметка) */
  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var el = e.target && e.target.closest ? e.target.closest('[data-roster]') : null;
    if (!el || el !== e.target) return;
    e.preventDefault();
    toggleRoster(el.getAttribute('data-roster'));
  });

  /* ------------------------------------------------------------------ */
  /* 3. Шапка: активный пункт меню по центру видимой области            */
  /* ------------------------------------------------------------------ */
  function centerActiveNav() {
    var nav = doc.querySelector('.site-nav');
    var act = nav && nav.querySelector('a.active');
    if (!nav || !act || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft = Math.max(0, act.offsetLeft - (nav.clientWidth - act.offsetWidth) / 2);
  }

  /* ------------------------------------------------------------------ */
  /* 4. Compare: открытый слот поднимается над панелью результата       */
  /* ------------------------------------------------------------------ */
  function initCompare() {
    var root = doc.getElementById('cmpRoot');
    if (!root) return;
    function closeAll(except) {
      $all('.cmp-slot.is-open', root).forEach(function (s) { if (s !== except) s.classList.remove('is-open'); });
    }
    root.addEventListener('focusin', function (e) {
      var inp = e.target;
      if (!inp.classList || !inp.classList.contains('cmp-search')) return;
      var slot = inp.closest('.cmp-slot');
      if (!slot) return;
      closeAll(slot);
      slot.classList.add('is-open');
      if (window.matchMedia('(max-width: 768px)').matches) {
        setTimeout(function () {
          var header = doc.querySelector('.site-header');
          var top = slot.getBoundingClientRect().top + window.pageYOffset - (header ? header.offsetHeight : 0) - 8;
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        }, 120);
      }
    });
    doc.addEventListener('click', function (e) {
      $all('.cmp-slot.is-open', root).forEach(function (s) { if (!s.contains(e.target)) s.classList.remove('is-open'); });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Инициализация                                                      */
  /* ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------ */
  /* Каркас: нижняя панель навигации и шторка «Ещё»                      */
  /* ------------------------------------------------------------------ */
  function initShell() {
    var bar = doc.querySelector('.bottom-nav');
    var sheet = doc.getElementById('moreSheet');
    var back = doc.querySelector('.ds-sheet-backdrop');
    if (!bar || !sheet || !back) return;
    var file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    var key = 'more';
    if (file === 'index.html' || file === 'news.html') key = 'home';
    else if (/^match/.test(file)) key = 'matches';
    else if (/^event/.test(file)) key = 'events';
    else if (/^team/.test(file) || /^player-/.test(file)) key = 'ranking';
    var cur = bar.querySelector('[data-nav="' + key + '"]');
    if (cur) { cur.classList.add('is-active'); if (cur.tagName === 'A') cur.setAttribute('aria-current', 'page'); }
    var links = sheet.querySelectorAll('.more-item');
    for (var i = 0; i < links.length; i++) {
      if ((links[i].getAttribute('href') || '').toLowerCase() === file) links[i].setAttribute('aria-current', 'page');
    }
    function setSheet(open) {
      sheet.classList.toggle('is-open', open);
      back.classList.toggle('is-open', open);
      sheet.setAttribute('aria-hidden', open ? 'false' : 'true');
      doc.body.classList.toggle('sheet-open', open);
    }
    doc.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-more-open]')) { setSheet(true); return; }
      if (t.closest('[data-more-close]') || t.closest('.more-item')) setSheet(false);
    });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setSheet(false); });
  }

  /* ------------------------------------------------------------------ */
  /* Поиск: игроки и команды (индекс assets/search-index.js строит build.py) */
  /* ------------------------------------------------------------------ */
  /* Тонкий адаптер хранения: позже заменяется на Supabase/Firebase. */
  var store = window.BP_STORE = window.BP_STORE || {
    get: function (k, def) {
      try { var v = window.localStorage.getItem('bp:' + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; }
    },
    set: function (k, v) {
      try { window.localStorage.setItem('bp:' + k, JSON.stringify(v)); } catch (e) { /* приватный режим */ }
    }
  };

  var SR_EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.`";
  var SR_RU = "йцукенгшщзхъфывапролджэячсмитьбюё";
  function srFlat(s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); }
  function srSwap(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i), a = SR_EN.indexOf(c), b = SR_RU.indexOf(c);
      out += a >= 0 ? SR_RU.charAt(a) : (b >= 0 ? SR_EN.charAt(b) : c);
    }
    return out;
  }
  function srWords(s) { return srFlat(s).split(/[^a-z0-9а-я]+/).filter(Boolean); }

  /* Оценка одного поля по слову запроса: 0 — не подходит */
  function srField(val, q, exact, prefix, word, any) {
    var v = srFlat(val);
    if (!v) return 0;
    if (v === q) return exact;
    if (v.indexOf(q) === 0) return prefix;
    var w = srWords(v);
    for (var i = 0; i < w.length; i++) if (w[i].indexOf(q) === 0) return word;
    return v.indexOf(q) >= 0 ? any : 0;
  }
  function srScore(item, kind, tokens) {
    var total = 0;
    for (var i = 0; i < tokens.length; i++) {
      var q = tokens[i], s;
      if (kind === 'p') {
        s = Math.max(srField(item.n, q, 100, 80, 60, 40), srField(item.g, q, 70, 55, 45, 0),
                     srField(item.ro, q, 20, 18, 16, 0));
      } else {
        s = Math.max(srField(item.n, q, 100, 80, 60, 40), srField(item.g, q, 90, 70, 50, 0));
      }
      if (!s) return 0;
      total += s;
    }
    return total;
  }
  function srFind(data, query) {
    var tokens = srWords(query);
    if (!tokens.length) return { p: [], t: [], tokens: [] };
    function run(tk) {
      var p = [], t = [];
      (data.p || []).forEach(function (x) { var s = srScore(x, 'p', tk); if (s) p.push({ s: s, x: x }); });
      (data.t || []).forEach(function (x) { var s = srScore(x, 't', tk); if (s) t.push({ s: s, x: x }); });
      p.sort(function (a, b) { return b.s - a.s || (a.x.s === 'main' ? 0 : 1) - (b.x.s === 'main' ? 0 : 1) || a.x.n.localeCompare(b.x.n); });
      t.sort(function (a, b) { return b.s - a.s || a.x.r - b.x.r; });
      return { p: p.map(function (o) { return o.x; }), t: t.map(function (o) { return o.x; }), tokens: tk };
    }
    var res = run(tokens);
    if (!res.p.length && !res.t.length) {
      var alt = srWords(srSwap(srFlat(query)));
      if (alt.length) { var r2 = run(alt); if (r2.p.length || r2.t.length) { r2.swapped = true; return r2; } }
    }
    return res;
  }

  function el(tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  /* Подсветка совпадения без innerHTML */
  function srMark(parent, text, tokens) {
    var flat = srFlat(text), idx = -1, len = 0;
    for (var i = 0; i < tokens.length; i++) {
      var k = flat.indexOf(tokens[i]);
      if (k >= 0 && (idx < 0 || k < idx)) { idx = k; len = tokens[i].length; }
    }
    if (idx < 0 || flat.length !== text.length) { parent.appendChild(doc.createTextNode(text)); return; }
    parent.appendChild(doc.createTextNode(text.slice(0, idx)));
    parent.appendChild(el('mark', 'sr-mark', text.slice(idx, idx + len)));
    parent.appendChild(doc.createTextNode(text.slice(idx + len)));
  }
  function srPic(src, label, round) {
    var box = el('span', 'sr-pic' + (round ? ' sr-pic--sq' : ''));
    var ini = (label || '?').replace(/[^A-Za-zА-Яа-я0-9]/g, '').slice(0, 2).toUpperCase() || '?';
    box.appendChild(el('span', 'sr-pic-ini', ini));
    if (src) {
      var img = doc.createElement('img');
      img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.src = src;
      img.addEventListener('error', function () { if (img.parentNode) img.parentNode.removeChild(img); });
      box.appendChild(img);
    }
    return box;
  }
  var SR_STATUS = { reserve: 'Запас', free: 'Свободный агент' };

  function srRow(kind, x, tokens) {
    var a = el('a', 'sr-row');
    a.href = (kind === 'p' ? 'player-' : 'team-') + x.id + '.html';
    a.setAttribute('data-sr-kind', kind);
    a.setAttribute('data-sr-id', x.id);
    a.setAttribute('data-sr-label', x.n);
    a.appendChild(srPic(kind === 'p' ? x.a : x.l, x.n, kind === 't'));
    var main = el('span', 'sr-main'), name = el('span', 'sr-name');
    srMark(name, x.n, tokens || []);
    main.appendChild(name);
    var sub = el('span', 'sr-sub');
    if (kind === 'p') {
      var bits = [];
      if (x.g) bits.push(x.g);
      if (x.t && x.t !== x.g) bits.push(x.t);
      if (x.ro) bits.push(x.ro);
      sub.textContent = bits.join(' · ');
    } else {
      sub.textContent = (x.g ? x.g + ' · ' : '') + '№' + x.r + ' · ' + x.pts + ' очк. · П–П ' + x.w + '–' + x.ls;
    }
    main.appendChild(sub);
    a.appendChild(main);
    if (kind === 'p') {
      if (x.c) a.appendChild(el('span', 'ds-badge ds-badge--gold', 'Капитан'));
      else if (SR_STATUS[x.s]) a.appendChild(el('span', 'ds-badge', SR_STATUS[x.s]));
    } else {
      a.appendChild(el('span', 'ds-badge ds-badge--data', 'Команда'));
    }
    return a;
  }
  function srGroup(title, count, rows) {
    var g = el('section', 'sr-group');
    var h = el('div', 'sr-head'); h.appendChild(el('span', null, title)); h.appendChild(el('span', 'sr-count', String(count)));
    g.appendChild(h);
    rows.forEach(function (r) { g.appendChild(r); });
    return g;
  }

  function initSearch() {
    var panel = doc.getElementById('searchPanel');
    if (!panel) return;
    var input = doc.getElementById('srInput');
    var body = doc.getElementById('srBody');
    var clear = panel.querySelector('[data-search-clear]');
    var form = panel.querySelector('.sr-bar');
    var chips = $all('[data-sr-filter]', panel);
    var filter = 'all', opener = null, data = null, loading = false, failed = false;
    var LIMIT = 12;

    function load(cb) {
      if (window.BP_SEARCH) { data = window.BP_SEARCH; cb(); return; }
      if (loading) return;
      loading = true;
      var s = doc.createElement('script');
      s.src = 'assets/search-index.js';
      s.onload = function () { loading = false; data = window.BP_SEARCH || { p: [], t: [] }; cb(); };
      s.onerror = function () { loading = false; failed = true; cb(); };
      doc.head.appendChild(s);
    }
    function recent() { var r = store.get('search-recent', []); return Array.isArray(r) ? r : []; }
    function remember(a) {
      var item = { k: a.getAttribute('data-sr-kind'), id: +a.getAttribute('data-sr-id'), n: a.getAttribute('data-sr-label') };
      var list = recent().filter(function (r) { return !(r.k === item.k && r.id === item.id); });
      list.unshift(item);
      store.set('search-recent', list.slice(0, 6));
    }
    function note(text, withLink) {
      var n = el('div', 'ds-empty sr-note', text);
      if (withLink) { var l = el('a', 'sr-link', 'Статистика игроков'); l.href = 'players.html'; n.appendChild(l); }
      return n;
    }
    function render() {
      body.textContent = '';
      var q = input.value.trim();
      clear.hidden = !input.value;
      if (failed) { body.appendChild(note('Не удалось загрузить поиск. ', true)); return; }
      if (!data) { body.appendChild(el('div', 'ds-empty sr-note', 'Загрузка…')); return; }
      if (!q) { renderStart(); return; }
      var res = srFind(data, q);
      var showP = filter !== 't', showT = filter !== 'p';
      var p = showP ? res.p : [], t = showT ? res.t : [];
      if (res.swapped) body.appendChild(el('div', 'sr-hint', 'Показаны результаты с исправленной раскладкой'));
      if (!p.length && !t.length) {
        var msg = 'Ничего не найдено по «' + q + '». ';
        if (filter !== 'all' && (res.p.length || res.t.length)) msg = 'В этом разделе ничего нет по «' + q + '». Попробуйте «Все». ';
        body.appendChild(note(msg, false));
        return;
      }
      if (t.length) body.appendChild(srGroup('Команды', t.length, t.slice(0, LIMIT).map(function (x) { return srRow('t', x, res.tokens); })));
      if (p.length) {
        var more = p.length > LIMIT ? p.length - LIMIT : 0;
        var g = srGroup('Игроки', p.length, p.slice(0, LIMIT).map(function (x) { return srRow('p', x, res.tokens); }));
        if (more) g.appendChild(el('div', 'sr-more', 'Ещё ' + more + ' — уточните запрос'));
        body.appendChild(g);
      }
    }
    function renderStart() {
      var rec = recent();
      if (rec.length) {
        var rows = [];
        rec.forEach(function (r) {
          var src = (data[r.k] || []).filter(function (x) { return x.id === r.id; })[0];
          if (src) rows.push(srRow(r.k, src, []));
        });
        if (rows.length) {
          var g = srGroup('Недавние', rows.length, rows);
          var b = el('button', 'sr-reset', 'Очистить историю'); b.type = 'button'; b.setAttribute('data-sr-reset', '');
          g.appendChild(b);
          body.appendChild(g);
        }
      }
      var top = (data.t || []).slice(0, 5).map(function (x) { return srRow('t', x, []); });
      if (top.length) body.appendChild(srGroup('Топ команд', top.length, top));
      body.appendChild(el('div', 'sr-hint', 'Ищите по нику, тегу команды, названию или роли'));
    }
    function setOpen(open) {
      panel.classList.toggle('is-open', open);
      panel.setAttribute('aria-hidden', open ? 'false' : 'true');
      doc.body.classList.toggle('search-open', open);
      if (open) {
        var sheet = doc.getElementById('moreSheet');
        if (sheet) { sheet.classList.remove('is-open'); var bk = doc.querySelector('.ds-sheet-backdrop'); if (bk) bk.classList.remove('is-open'); }
        doc.body.classList.remove('sheet-open');
        render();
        load(render);
        setTimeout(function () { input.focus(); input.select(); }, 30);
      } else if (opener && opener.focus) { opener.focus(); }
    }
    function isOpen() { return panel.classList.contains('is-open'); }
    function setFilter(f) {
      filter = f;
      chips.forEach(function (c) {
        var on = c.getAttribute('data-sr-filter') === f;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      render();
    }
    function links() { return $all('.sr-row', body); }

    doc.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var open = t.closest('[data-search-open]');
      if (open) { e.preventDefault(); opener = open; setOpen(true); return; }
      if (!isOpen()) return;
      if (t.closest('[data-search-close]')) { setOpen(false); return; }
      if (t.closest('[data-search-clear]')) { input.value = ''; render(); input.focus(); return; }
      var chip = t.closest('[data-sr-filter]');
      if (chip) { setFilter(chip.getAttribute('data-sr-filter')); return; }
      if (t.closest('[data-sr-reset]')) { store.set('search-recent', []); render(); return; }
      var row = t.closest('.sr-row');
      if (row) remember(row);
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = links()[0];
      if (first) { remember(first); location.href = first.getAttribute('href'); }
    });
    input.addEventListener('input', render);
    doc.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);
      if (!isOpen()) {
        if ((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) || ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K'))) {
          e.preventDefault(); opener = doc.activeElement; setOpen(true);
        }
        return;
      }
      if (e.key === 'Escape') { setOpen(false); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var list = links();
        if (!list.length) return;
        var i = list.indexOf(doc.activeElement);
        e.preventDefault();
        if (e.key === 'ArrowDown') list[i < 0 ? 0 : Math.min(i + 1, list.length - 1)].focus();
        else if (i <= 0) input.focus(); else list[i - 1].focus();
      }
    });
  }

  // Этап 5: на странице игрока «Показатели» идут выше свёрнутой «Подробной статистики»
  function initProfile() {
    var det = doc.querySelector('details.pp-detail');
    var hl = doc.querySelector('.hl-stats');
    var panel = hl && hl.closest('.panel');
    if (det && panel && (det.compareDocumentPosition(panel) & 4)) det.parentNode.insertBefore(panel, det);
  }
  // Этап 7а: активная вкладка турнира остаётся в видимой части ряда
  function initEventTabs() {
    var bar = doc.getElementById('evn');
    if (!bar) return;
    bar.addEventListener('click', function (e) {
      var tab = e.target.closest && e.target.closest('.evn-tab');
      if (tab && tab.scrollIntoView) tab.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    });
  }
  function init() {
    initShell();
    initSearch();
    initProfile();
    initEventTabs();
    centerActiveNav();
    initCompare();
    var h = (location.hash || '').slice(1);
    if (h && doc.getElementById('evn-' + h)) showEventTab(h);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
  window.addEventListener('load', centerActiveNav);

  /* Совместимость со старой разметкой (inline onclick) и админкой */
  window.olCopyShare = olCopyShare;
  window.olCopyUrl = olCopyUrl;
  window.toggleRoster = toggleRoster;
  window.showStatTab = showStatTab;
  window.BP_UI = {
    copyText: copyText,
    setStatsMode: setStatsMode,
    showStatTab: showStatTab,
    toggleRoster: toggleRoster,
    showEventTab: showEventTab,
    filterEvents: filterEvents
  };
})();
