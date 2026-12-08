/* Blockpost mobile HLTV: мелкие UI-улучшения (шапка, Compare). Подключается build.py ко всем страницам. */
(function () {
  'use strict';

  /* Шапка: активный пункт меню подскролливается в центр видимой области */
  function centerActiveNav() {
    var nav = document.querySelector('.site-nav');
    var act = nav && nav.querySelector('a.active');
    if (!nav || !act || nav.scrollWidth <= nav.clientWidth) return;
    var left = act.offsetLeft - (nav.clientWidth - act.offsetWidth) / 2;
    nav.scrollLeft = Math.max(0, left);
  }

  /* Compare: открытый слот поднимается над панелью результата; на телефоне прокручиваем его к верху */
  function initCompare() {
    var root = document.getElementById('cmpRoot');
    if (!root) return;
    function slotOf(el) { return el && el.closest ? el.closest('.cmp-slot') : null; }
    root.addEventListener('focusin', function (e) {
      if (!e.target.classList || !e.target.classList.contains('cmp-search')) return;
      var slot = slotOf(e.target);
      if (!slot) return;
      Array.prototype.forEach.call(root.querySelectorAll('.cmp-slot.is-open'), function (s) { s.classList.remove('is-open'); });
      slot.classList.add('is-open');
      if (window.matchMedia('(max-width: 768px)').matches) {
        setTimeout(function () {
          var header = document.querySelector('.site-header');
          var top = slot.getBoundingClientRect().top + window.pageYOffset - (header ? header.offsetHeight : 0) - 8;
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        }, 120);
      }
    });
    document.addEventListener('click', function (e) {
      Array.prototype.forEach.call(root.querySelectorAll('.cmp-slot.is-open'), function (s) {
        if (!s.contains(e.target)) s.classList.remove('is-open');
      });
    });
  }

  function init() { centerActiveNav(); initCompare(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.addEventListener('load', centerActiveNav);
})();
