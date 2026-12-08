/* Blockpost mobile HLTV — единый лёгкий скрипт сайта (подключается один раз в head.html с defer).
 *
 * Содержит:
 *   1. Копирование ссылок            (olCopyShare / olCopyUrl)
 *   2. Делегированные переключатели  (stats-switch, вкладки турнира #evn, фильтр .ev-tabs,
 *                                      раскрытие составов, вкладки карт матча, клик по строке)
 *   3. Шапка: автоскролл активного пункта меню (.site-nav)
 *   4. Compare: поднятие открытого слота поиска (.cmp-slot)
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
  function init() {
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
