/* Blockpost mobile HLTV: страница турнира — дорожная карта Швейцарки, превью плей-офф и PNG-инфографика (HiDPI 2x).
   Подключается build.py ко всем event-*.html. Кнопки скачивания создаются здесь, поэтому генераторы страниц менять не нужно. */
(function () {
  'use strict';
  var hero = document.querySelector('.ev-hero-title');
  var evn = document.getElementById('evn');
  if (!hero) return;

  var SANS = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  var COND = 'Oswald, "Arial Narrow", Inter, system-ui, sans-serif';
  var SCALE = 2, W = 1200, PAD = 40, CW = W - PAD * 2;

  /* ======================= чтение данных из DOM ======================= */
  function txt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function absUrl(src) { try { return new URL(src, location.href).href; } catch (e) { return src; } }

  function readEvent() {
    var meta = {};
    Array.prototype.forEach.call(document.querySelectorAll('.ev-hero-meta > div'), function (d) {
      var l = txt(d.querySelector('.ev-label')), v = txt(d.querySelector('b'));
      if (l) meta[l.toLowerCase()] = v;
    });
    var bannerEl = document.querySelector('.ev-hero img');
    var ev = {
      name: txt(hero),
      banner: bannerEl ? bannerEl.getAttribute('src') : '',
      status: txt(document.querySelector('.event-status-badge')),
      format: txt(document.querySelector('.fmt-chip')),
      prize: meta['призовой фонд'] || '', dates: meta['даты'] || '',
      matches: meta['матчей'] || '', teamsCount: meta['участников'] || '',
      table: [], rounds: [], prizes: [], podium: [], players: []
    };
    Array.prototype.forEach.call(document.querySelectorAll('.sw-row'), function (r) {
      var im = r.querySelector('.sw-team img');
      ev.table.push({
        pos: txt(r.querySelector('.sw-pos')), logo: im ? im.getAttribute('src') : '',
        name: txt(r.querySelector('.sw-team b')), rec: txt(r.querySelector('.sw-rec')),
        diff: txt(r.querySelector('.sw-diff')), games: txt(r.querySelectorAll('.sw-num')[r.querySelectorAll('.sw-num').length - 1]),
        status: txt(r.querySelector('.st-badge')),
        zone: r.classList.contains('sw-row--adv') ? 'adv' : (r.classList.contains('sw-row--elim') ? 'elim' : '')
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.sw-round'), function (rd) {
      ev.rounds.push({
        title: txt(rd.querySelector('.sw-round-title')), current: rd.classList.contains('is-current'),
        pairs: Array.prototype.map.call(rd.querySelectorAll('.sw-pair'), function (p) {
          return {
            href: p.getAttribute('href') || '',
            sides: Array.prototype.map.call(p.querySelectorAll('.sw-pair-row'), function (s) {
              var im = s.querySelector('img');
              return { logo: im ? im.getAttribute('src') : '', tag: txt(s.querySelector('b')), score: txt(s.querySelector('i')),
                win: s.classList.contains('is-win'), lose: s.classList.contains('is-lose') };
            })
          };
        })
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.podium-card'), function (c) {
      var im = c.querySelector('img');
      ev.podium.push({ cls: /gold/.test(c.className) ? 'gold' : (/silver/.test(c.className) ? 'silver' : 'bronze'),
        logo: im ? im.getAttribute('src') : '', text: txt(c) });
    });
    if (!ev.podium.length) {
      Array.prototype.forEach.call(document.querySelectorAll('#evn-overview .panel-body > div > div'), function (t) {
        var kids = t.children;
        if (kids.length >= 2) ev.prizes.push({ label: txt(kids[0]), value: txt(kids[1]) });
      });
    }
    Array.prototype.forEach.call(document.querySelectorAll('.tt-card'), function (c) {
      ev.players.push({
        head: txt(c.querySelector('.tt-head')),
        rows: Array.prototype.map.call(c.querySelectorAll('.tt-row'), function (r) {
          return { pos: txt(r.querySelector('.tt-pos')), name: txt(r.querySelector('.tt-name')), team: txt(r.querySelector('.tt-team')), val: txt(r.querySelector('.tt-val')) };
        })
      });
    });
    ev.bracket = Array.prototype.map.call(document.querySelectorAll('.po-bracket'), function (br) {
      var lab = br.previousElementSibling;
      return {
        label: lab && /po-lower-label/.test(lab.className) ? txt(lab) : '',
        rounds: Array.prototype.map.call(br.querySelectorAll('.po-round, .po-final'), function (rd) {
          return {
            title: txt(rd.querySelector('.po-head')), final: rd.classList.contains('po-final'),
            matches: Array.prototype.map.call(rd.querySelectorAll('.po-match'), function (m) {
              return { next: /po-match--next/.test(m.className), slots: Array.prototype.map.call(m.querySelectorAll('.po-slot'), function (sl) {
                var im = sl.querySelector('img');
                return { logo: im ? im.getAttribute('src') : '', tag: txt(sl.querySelector('.po-tag')), score: txt(sl.querySelector('.po-score')),
                  lose: /po-slot--lose/.test(sl.className), tbd: /po-slot--tbd/.test(sl.className) };
              }) };
            })
          };
        })
      };
    });
    ev.preview = Array.prototype.map.call(document.querySelectorAll('.po-prev-col'), function (c) {
      return { title: txt(c.querySelector('.po-prev-title')), n: c.querySelectorAll('.po-prev-match').length };
    });
    return ev;
  }

  /* ======================= дорожная карта + превью плей-офф ======================= */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var fmt = txt(document.querySelector('.fmt-chip')).toLowerCase();
  var isSwiss = fmt.indexOf('swiss') !== -1, isPlayoff = fmt.indexOf('playoff') !== -1 || fmt.indexOf('плей') !== -1;

  function boOf(href) {
    var m = href && href.match(/match-\d+\.html/);
    if (!m) return '';
    var row = Array.prototype.filter.call(document.querySelectorAll('.match-row'), function (r) { return (r.getAttribute('onclick') || '').indexOf(m[0]) !== -1; })[0];
    var mm = row && txt(row.querySelector('.match-meta')).match(/BO\d+/i);
    return mm ? mm[0].toUpperCase() : '';
  }

  function buildRoadmap(ev) {
    var pane = document.getElementById('evn-stage');
    if (!pane || !isSwiss || !ev.rounds.length || document.getElementById('swr-panel')) return;
    var cols = ev.rounds.map(function (rd) {
      var h = '<div class="swr-col' + (rd.current ? ' is-current' : '') + '"><div class="swr-head"><span>' + esc(rd.title) + '</span>' + (rd.current ? '<span>сейчас</span>' : '') + '</div>';
      rd.pairs.forEach(function (p) {
        var bo = boOf(p.href);
        h += '<a class="swr-pair" href="' + esc(p.href) + '">' + p.sides.map(function (s) {
          return '<div class="swr-side' + (s.win ? ' is-win' : '') + (s.lose ? ' is-lose' : '') + '"><img alt="" src="' + esc(s.logo) + '"/><b>' + esc(s.tag) + '</b><i>' + esc(s.score) + '</i></div>';
        }).join('') + (bo ? '<div class="swr-head" style="padding:4px 8px;border-top:1px solid rgba(255,255,255,.05)"><span class="swr-fmt">' + bo + '</span></div>' : '') + '</a>';
      });
      return h + '</div>';
    }).join('');
    function zone(cls, title, list, empty) {
      return '<div class="swr-col ' + cls + '"><div class="swr-head"><span>' + title + '</span><span>' + list.length + '</span></div>' +
        (list.length ? list.map(function (t) { return '<div class="swr-team"><img alt="" src="' + esc(t.logo) + '"/>' + esc(t.name) + ' <span style="margin-left:auto;color:var(--dim)">' + esc(t.rec) + '</span></div>'; }).join('') : '<div class="swr-empty">' + empty + '</div>') + '</div>';
    }
    var adv = ev.table.filter(function (t) { return t.zone === 'adv'; }), elim = ev.table.filter(function (t) { return t.zone === 'elim'; });
    var panel = document.createElement('div');
    panel.className = 'panel'; panel.id = 'swr-panel';
    panel.innerHTML = '<div class="panel-head">Дорожная карта Швейцарки</div><div class="swr-wrap"><div class="swr">' + cols +
      (isPlayoff ? zone('is-adv', 'Выход в плей-офф', adv, 'Пока никто') : zone('is-adv', 'Прошли дальше', adv, 'Пока никто')) + zone('is-elim', 'Выбывание', elim, 'Пока никто') + '</div></div>' +
      '<div class="swr-legend"><span><i style="background:#22c55e"></i>победа</span><span><i style="background:#dc2626"></i>поражение</span><span><i style="background:#f87171"></i>текущий раунд подсвечен рамкой</span></div>';
    var first = pane.querySelector('.panel');
    pane.insertBefore(panel, first ? first.nextSibling : pane.firstChild);
  }

  function buildPlayoffPreview(ev) {
    var pane = document.getElementById('evn-stage');
    if (!pane || !isPlayoff || document.querySelector('.po-layout') || document.getElementById('po-prev-panel')) return;
    var n = parseInt(ev.teamsCount, 10) || ev.table.length || 8;
    var size = isSwiss ? (n >= 12 ? 8 : 4) : (n >= 8 ? 8 : (n >= 4 ? 4 : 2));
    var stages = size === 8 ? [['Quarter-finals', 4], ['Semi-finals', 2], ['Grand Final', 1]] : (size === 4 ? [['Semi-finals', 2], ['Grand Final', 1]] : [['Grand Final', 1]]);
    var panel = document.createElement('div');
    panel.className = 'panel'; panel.id = 'po-prev-panel';
    panel.innerHTML = '<div class="panel-head">Сетка плей-офф · превью</div><div class="po-prev"><div class="po-prev-note">Сетка заполнится после завершения группового этапа.</div><div class="po-prev-grid">' +
      stages.map(function (s, i) {
        var ms = ''; for (var k = 0; k < s[1]; k++) ms += '<div class="po-prev-match"><span>TBD</span><span>TBD</span></div>';
        return '<div class="po-prev-col' + (i === stages.length - 1 ? ' is-final' : '') + '"><div class="po-prev-title">' + s[0] + '</div>' + ms + '</div>';
      }).join('') + '</div></div>';
    pane.appendChild(panel);
  }

  /* ======================= PNG ======================= */
  var imgCache = {};
  function loadImg(src) {
    if (!src) return Promise.resolve(null);
    var url = absUrl(src);
    if (imgCache[url]) return imgCache[url];
    imgCache[url] = new Promise(function (resolve) {
      var img = new Image(), done = false;
      function fin(ok) { if (done) return; done = true; resolve(ok && img.naturalWidth ? img : null); }
      if (!/^data:/.test(url) && url.indexOf(location.origin) !== 0) img.crossOrigin = 'anonymous';
      img.onload = function () { fin(true); };
      img.onerror = function () { fin(false); };
      img.src = url;
      setTimeout(function () { fin(!!(img.complete && img.naturalWidth)); }, 6000);
    });
    return imgCache[url];
  }
  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function cover(ctx, img, x, y, w, h, alpha) {
    if (!img) return;
    ctx.save(); ctx.globalAlpha = alpha; ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    var s = Math.max(w / img.naturalWidth, h / img.naturalHeight), dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); ctx.restore();
  }
  function logo(ctx, img, name, x, y, size) {
    ctx.save(); var rad = Math.max(4, Math.round(size * .14));
    rrect(ctx, x, y, size, size, rad); ctx.fillStyle = '#1b1f27'; ctx.fill();
    if (img) {
      rrect(ctx, x + 1, y + 1, size - 2, size - 2, rad); ctx.clip();
      var p = Math.max(2, Math.round(size * .06)), s = Math.min((size - p * 2) / img.naturalWidth, (size - p * 2) / img.naturalHeight);
      ctx.drawImage(img, x + (size - img.naturalWidth * s) / 2, y + (size - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
    } else {
      ctx.fillStyle = '#9ca3af'; ctx.font = '800 ' + Math.round(size * .36) + 'px ' + SANS; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText((name || '?').slice(0, 2).toUpperCase(), x + size / 2, y + size / 2 + 1);
    }
    ctx.restore(); ctx.save(); rrect(ctx, x, y, size, size, rad); ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.stroke(); ctx.restore();
  }
  function text(ctx, s, x, y, o) {
    o = o || {}; var size = o.size || 14, fam = o.family || SANS;
    ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = o.color || '#f1f3f5';
    ctx.font = (o.weight || 700) + ' ' + size + 'px ' + fam;
    s = String(s == null ? '' : s);
    if (o.max) { while (size > 9 && ctx.measureText(s).width > o.max) { size -= .5; ctx.font = (o.weight || 700) + ' ' + size + 'px ' + fam; }
      while (s.length > 1 && ctx.measureText(s).width > o.max) s = s.slice(0, -2) + '…'; }
    ctx.fillText(s, x, y); return ctx.measureText(s).width;
  }
  function pill(ctx, x, y, label, color, bg, border) {
    ctx.font = '800 12px ' + SANS; var w = ctx.measureText(label).width + 26;
    rrect(ctx, x, y, w, 28, 8); ctx.fillStyle = bg; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = border; ctx.stroke();
    text(ctx, label, x + 13, y + 14.5, { size: 12, weight: 800, color: color }); return w;
  }
  function panelHead(ctx, title, y) {
    rrect(ctx, PAD, y, CW, 44, 8); ctx.fillStyle = 'rgba(24,27,34,.92)'; ctx.fill();
    ctx.fillStyle = '#dc2626'; ctx.fillRect(PAD, y + 4, 4, 36);
    text(ctx, title.toUpperCase(), PAD + 20, y + 23, { size: 15, weight: 800, family: COND, color: '#fff' });
    return y + 54;
  }

  var statusColors = { adv: ['#4ade80', 'rgba(34,197,94,.14)'], elim: ['#f87171', 'rgba(239,68,68,.14)'] };

  async function render(ev, mode) {
    if (document.fonts && document.fonts.ready) { try { await Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 1200); })]); } catch (e) {} }
    var full = mode === 'full';
    var srcs = [ev.banner, 'assets/logo.png'];
    ev.table.forEach(function (t) { srcs.push(t.logo); });
    ev.rounds.forEach(function (r) { r.pairs.forEach(function (p) { p.sides.forEach(function (s) { srcs.push(s.logo); }); }); });
    ev.podium.forEach(function (p) { srcs.push(p.logo); });
    ev.bracket.forEach(function (b) { b.rounds.forEach(function (r) { r.matches.forEach(function (m) { m.slots.forEach(function (sl) { srcs.push(sl.logo); }); }); }); });
    var uniq = srcs.filter(function (s, i) { return s && srcs.indexOf(s) === i; });
    var imgs = {}; var loaded = await Promise.all(uniq.map(loadImg)); uniq.forEach(function (s, i) { imgs[s] = loaded[i]; });
    function I(s) { return s ? imgs[s] || null : null; }

    /* --- расчёт высоты --- */
    var HERO = full ? 330 : 190;
    var prizeH = 0;
    if (full) prizeH = ev.podium.length ? 190 : (ev.prizes.length ? 120 : 0);
    var teamsH = full && ev.table.length ? 54 + 38 + ev.table.length * 44 + 16 : 0;
    var rCols = Math.min(4, Math.max(2, ev.rounds.length)), rGap = 14, cardW = (CW - rGap * (rCols - 1)) / rCols;
    var roundBlocks = [], maxPairs = 0;
    var rowsOfRounds = Math.ceil(ev.rounds.length / rCols);
    var roundsH = 0;
    if (ev.rounds.length) {
      for (var rr = 0; rr < rowsOfRounds; rr++) {
        var mp = 0; ev.rounds.slice(rr * rCols, rr * rCols + rCols).forEach(function (r) { mp = Math.max(mp, r.pairs.length); });
        roundBlocks.push(mp); roundsH += 34 + mp * 82 + 12;
      }
      roundsH += 54 + 8;
    }
    var brH = 0;
    ev.bracket.forEach(function (b) { var mx = 1; b.rounds.forEach(function (r) { mx = Math.max(mx, r.matches.length); }); b._h = 30 + mx * 84; brH += b._h + (b.label ? 28 : 0) + 14; });
    if (brH) brH += 54;
    var previewH = ev.preview.length && !ev.bracket.length ? 54 + 28 + Math.max.apply(null, ev.preview.map(function (c) { return c.n; })) * 76 + 24 : 0;
    var playersH = 0;
    if (full && ev.players.length) { var pc = Math.min(4, ev.players.length); playersH = 54 + Math.ceil(pc / 2) * 190 + 8; }
    var H = HERO + 20 + prizeH + teamsH + roundsH + brH + previewH + playersH + 70;

    var canvas = document.createElement('canvas');
    canvas.width = Math.round(W * SCALE); canvas.height = Math.round(H * SCALE);
    var ctx = canvas.getContext('2d'); ctx.scale(SCALE, SCALE); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#0b0d11'; ctx.fillRect(0, 0, W, H);

    /* --- hero: баннер на всю ширину --- */
    cover(ctx, I(ev.banner), 0, 0, W, HERO + 60, .42);
    var g = ctx.createLinearGradient(0, 0, 0, HERO + 60);
    g.addColorStop(0, 'rgba(11,13,17,.35)'); g.addColorStop(.5, 'rgba(11,13,17,.45)'); g.addColorStop(1, 'rgba(11,13,17,1)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, HERO + 60);
    var gx = ctx.createLinearGradient(0, 0, W, 0);
    gx.addColorStop(0, 'rgba(11,13,17,.7)'); gx.addColorStop(.6, 'rgba(11,13,17,.1)'); gx.addColorStop(1, 'rgba(11,13,17,.5)');
    ctx.fillStyle = gx; ctx.fillRect(0, 0, W, HERO + 60);
    ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, W, 4);

    var br = I('assets/logo.png'), y = 28;
    if (br) ctx.drawImage(br, PAD, y + 4, 32, 32); else { rrect(ctx, PAD, y + 4, 32, 32, 6); ctx.fillStyle = '#dc2626'; ctx.fill(); }
    var bw = text(ctx, 'BLOCKPOST', PAD + 42, y + 20, { size: 22, weight: 800, family: COND });
    pill(ctx, PAD + 52 + bw, y + 6, 'mobile', '#c8cbd0', 'rgba(255,255,255,.08)', 'rgba(255,255,255,.18)');
    var hx = PAD + 52 + bw + 80;
    ctx.save(); ctx.translate(hx, y + 6); ctx.transform(1, 0, -.18, 1, 0, 0); ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, 64, 28); ctx.restore();
    text(ctx, 'HLTV', hx + 30, y + 21, { size: 18, weight: 800, family: COND, color: '#fff', align: 'center' });
    text(ctx, full ? 'ИТОГИ ТУРНИРА' : 'СЕТКА ТУРНИРА', W - PAD, y + 20, { size: 13, weight: 800, color: '#aab0bb', align: 'right' });

    if (full) {
      text(ctx, ev.name.toUpperCase(), PAD, 140, { size: 66, weight: 700, family: COND, max: CW, color: '#fff' });
      var cx = PAD, cy = 190;
      if (ev.format) cx += pill(ctx, cx, cy, ev.format.toUpperCase(), '#f87171', 'rgba(220,38,38,.16)', 'rgba(220,38,38,.55)') + 10;
      if (ev.status) cx += pill(ctx, cx, cy, ev.status.toUpperCase(), '#facc15', 'rgba(250,204,21,.12)', 'rgba(250,204,21,.45)') + 10;
      if (ev.dates) pill(ctx, cx, cy, ev.dates, '#e5e7eb', 'rgba(255,255,255,.07)', 'rgba(255,255,255,.2)');
      var stats = [['ПРИЗОВОЙ ФОНД', ev.prize || '—', '#fbbf24'], ['КОМАНД', ev.teamsCount || String(ev.table.length), '#fff'], ['МАТЧЕЙ', ev.matches || '0', '#fff']];
      var sw = (CW - 24) / 3;
      stats.forEach(function (s, i) {
        var sx = PAD + i * (sw + 12); rrect(ctx, sx, 240, sw, 70, 10); ctx.fillStyle = 'rgba(14,17,23,.72)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.stroke();
        text(ctx, s[0], sx + 18, 258, { size: 11, weight: 800, color: '#8b92a1' });
        text(ctx, s[1], sx + 18, 288, { size: 28, weight: 800, family: COND, color: s[2], max: sw - 36 });
      });
    } else {
      text(ctx, ev.name.toUpperCase(), PAD, 112, { size: 50, weight: 700, family: COND, max: CW, color: '#fff' });
      var c2 = PAD; if (ev.format) c2 += pill(ctx, c2, 142, ev.format.toUpperCase(), '#f87171', 'rgba(220,38,38,.16)', 'rgba(220,38,38,.55)') + 10;
      if (ev.dates) pill(ctx, c2, 142, ev.dates, '#e5e7eb', 'rgba(255,255,255,.07)', 'rgba(255,255,255,.2)');
    }
    y = HERO + 20;

    /* --- пьедестал / призовые --- */
    if (full && ev.podium.length) {
      y = panelHead(ctx, 'Пьедестал победителей', y);
      var pw = (CW - 28) / 3, order = ev.podium.slice(0, 3);
      order.forEach(function (p, i) {
        var px = PAD + i * (pw + 14), col = p.cls === 'gold' ? '#fbbf24' : (p.cls === 'silver' ? '#cbd5e1' : '#d08a4e');
        rrect(ctx, px, y, pw, 130, 10); ctx.fillStyle = 'rgba(20,23,29,.95)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = col; ctx.stroke();
        logo(ctx, I(p.logo), p.text, px + 18, y + 22, 86);
        text(ctx, String(i + 1) + ' МЕСТО', px + 120, y + 42, { size: 12, weight: 800, color: col });
        text(ctx, p.text, px + 120, y + 72, { size: 17, weight: 800, max: pw - 136 });
      });
      y += 148;
    } else if (full && ev.prizes.length) {
      y = panelHead(ctx, 'Распределение призовых', y);
      var qw = (CW - 14 * (ev.prizes.length - 1)) / ev.prizes.length;
      ev.prizes.forEach(function (p, i) {
        var qx = PAD + i * (qw + 14), col = i === 0 ? '#fbbf24' : (i === 1 ? '#cbd5e1' : (i === 2 ? '#d97706' : '#4ade80'));
        rrect(ctx, qx, y, qw, 56, 8); ctx.fillStyle = 'rgba(20,23,29,.95)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.stroke();
        text(ctx, p.label.toUpperCase(), qx + 14, y + 17, { size: 10.5, weight: 800, color: '#8b92a1', max: qw - 20 });
        text(ctx, p.value, qx + 14, y + 40, { size: 22, weight: 800, family: COND, color: col, max: qw - 20 });
      });
      y += 76;
    }

    /* --- таблица этапа --- */
    if (full && ev.table.length) {
      y = panelHead(ctx, 'Таблица этапа', y);
      rrect(ctx, PAD, y, CW, 38 + ev.table.length * 44, 8); ctx.fillStyle = 'rgba(20,23,29,.92)'; ctx.fill();
      var cols = { pos: PAD + 22, team: PAD + 64, rec: PAD + 640, diff: PAD + 780, games: PAD + 880, st: PAD + 1000 };
      [['#', cols.pos, 'center'], ['КОМАНДА', cols.team, 'left'], ['В-П', cols.rec, 'center'], ['ДИФ', cols.diff, 'center'], ['И', cols.games, 'center'], ['СТАТУС', cols.st, 'center']].forEach(function (h) {
        text(ctx, h[0], h[1], y + 19, { size: 11, weight: 800, color: '#8b92a1', align: h[2] });
      });
      y += 38;
      ev.table.forEach(function (t, i) {
        var ry = y + i * 44;
        if (i % 2) { ctx.fillStyle = 'rgba(255,255,255,.025)'; ctx.fillRect(PAD, ry, CW, 44); }
        if (t.zone) { ctx.fillStyle = t.zone === 'adv' ? '#22c55e' : '#ef4444'; ctx.fillRect(PAD, ry, 4, 44); }
        text(ctx, t.pos, cols.pos, ry + 22, { size: 15, weight: 800, color: '#9ca3af', align: 'center' });
        logo(ctx, I(t.logo), t.name, cols.team, ry + 7, 30);
        text(ctx, t.name, cols.team + 42, ry + 22, { size: 16, weight: 800, max: 480 });
        text(ctx, t.rec, cols.rec, ry + 22, { size: 17, weight: 800, family: COND, align: 'center' });
        text(ctx, t.diff, cols.diff, ry + 22, { size: 15, weight: 800, align: 'center', color: /^\+/.test(t.diff) ? '#4ade80' : (/^-/.test(t.diff) ? '#f87171' : '#9ca3af') });
        text(ctx, t.games, cols.games, ry + 22, { size: 15, weight: 700, align: 'center', color: '#cbd5e1' });
        var sc = statusColors[t.zone] || ['#cbd5e1', 'rgba(255,255,255,.07)'];
        if (t.status) { rrect(ctx, cols.st - 52, ry + 11, 104, 22, 6); ctx.fillStyle = sc[1]; ctx.fill(); text(ctx, t.status.toUpperCase(), cols.st, ry + 22.5, { size: 10.5, weight: 800, color: sc[0], align: 'center' }); }
      });
      y += ev.table.length * 44 + 16;
    }

    /* --- сетка раундов --- */
    if (ev.rounds.length) {
      y = panelHead(ctx, full ? 'Раунды' : 'Сетка раундов', y);
      ev.rounds.forEach(function (rd, i) {
        var rx = PAD + (i % rCols) * (cardW + rGap), blockIdx = Math.floor(i / rCols);
        var by = y; for (var b = 0; b < blockIdx; b++) by += 34 + roundBlocks[b] * 82 + 12;
        rrect(ctx, rx, by, cardW, 28 + roundBlocks[blockIdx] * 82 + 8, 8);
        ctx.fillStyle = rd.current ? 'rgba(220,38,38,.10)' : 'rgba(255,255,255,.025)'; ctx.fill();
        ctx.lineWidth = rd.current ? 1.8 : 1; ctx.strokeStyle = rd.current ? 'rgba(220,38,38,.75)' : 'rgba(255,255,255,.1)'; ctx.stroke();
        text(ctx, rd.title.toUpperCase(), rx + 14, by + 18, { size: 12, weight: 800, color: rd.current ? '#fca5a5' : '#8b92a1' });
        rd.pairs.forEach(function (p, k) {
          var py = by + 32 + k * 82;
          rrect(ctx, rx + 10, py, cardW - 20, 72, 8); ctx.fillStyle = '#12151b'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,.09)'; ctx.stroke();
          p.sides.slice(0, 2).forEach(function (s, si) {
            var sy = py + si * 36;
            if (s.win) { ctx.fillStyle = 'rgba(34,197,94,.10)'; ctx.fillRect(rx + 11, sy + 1, cardW - 22, 34); ctx.fillStyle = '#22c55e'; ctx.fillRect(rx + 11, sy + 1, 3, 34); }
            else if (s.lose) { ctx.fillStyle = '#dc2626'; ctx.fillRect(rx + 11, sy + 1, 3, 34); }
            logo(ctx, I(s.logo), s.tag, rx + 22, sy + 6, 24);
            text(ctx, s.tag, rx + 56, sy + 18.5, { size: 14, weight: 800, max: cardW - 130, color: s.lose ? '#9ca3af' : '#f1f3f5' });
            text(ctx, s.score, rx + cardW - 24, sy + 18.5, { size: 17, weight: 800, family: COND, align: 'right', color: s.win ? '#4ade80' : '#9ca3af' });
          });
        });
      });
      y += roundsH - 54 + 0;
    }

    /* --- заполненная сетка плей-офф --- */
    if (ev.bracket.length) {
      y = panelHead(ctx, 'Плей-офф', y);
      ev.bracket.forEach(function (b) {
        if (b.label) { text(ctx, b.label.toUpperCase(), PAD, y + 8, { size: 12, weight: 800, color: '#8b92a1' }); y += 28; }
        var nr = b.rounds.length, colW = Math.min(260, (CW - 36 * (nr - 1)) / nr), mx = 1;
        b.rounds.forEach(function (r) { mx = Math.max(mx, r.matches.length); });
        var area = mx * 84;
        b.rounds.forEach(function (r, i) {
          var rx = PAD + i * (colW + 36);
          text(ctx, r.title.toUpperCase(), rx + colW / 2, y + 8, { size: 11, weight: 800, align: 'center', color: r.final ? '#fbbf24' : '#8b92a1' });
          r.matches.forEach(function (m, k) {
            var slot = area / r.matches.length, my = y + 24 + k * slot + (slot - 68) / 2;
            rrect(ctx, rx, my, colW, 68, 8); ctx.fillStyle = r.final ? 'rgba(251,191,36,.12)' : '#161a21'; ctx.fill();
            ctx.lineWidth = r.final || m.next ? 1.8 : 1; ctx.strokeStyle = r.final ? 'rgba(251,191,36,.85)' : (m.next ? 'rgba(220,38,38,.75)' : 'rgba(255,255,255,.12)'); ctx.stroke();
            m.slots.slice(0, 2).forEach(function (sl, si) {
              var sy = my + si * 34;
              if (!sl.tbd) { ctx.fillStyle = sl.lose ? '#dc2626' : '#22c55e'; ctx.fillRect(rx + 1, sy + 3, 3, 28); }
              if (sl.tbd) text(ctx, 'TBD', rx + 14, sy + 17, { size: 12, color: '#6b7280' });
              else { logo(ctx, I(sl.logo), sl.tag, rx + 12, sy + 6, 22); text(ctx, sl.tag, rx + 42, sy + 17.5, { size: 13.5, weight: 800, max: colW - 90, color: sl.lose ? '#9ca3af' : '#f1f3f5' });
                text(ctx, sl.score, rx + colW - 14, sy + 17.5, { size: 16, weight: 800, family: COND, align: 'right', color: sl.lose ? '#9ca3af' : '#4ade80' }); }
            });
            if (i < nr - 1) { var lg = ctx.createLinearGradient(rx + colW, 0, rx + colW + 36, 0); lg.addColorStop(0, 'rgba(220,38,38,.9)'); lg.addColorStop(1, 'rgba(249,115,22,.6)'); ctx.fillStyle = lg; ctx.fillRect(rx + colW, my + 33, 36, 2); }
          });
        });
        y += 30 + area + 14;
      });
    }

    /* --- превью плей-офф --- */
    if (ev.preview.length && !ev.bracket.length) {
      y = panelHead(ctx, 'Плей-офф', y) ;
      var pcw = Math.min(250, (CW - 40) / ev.preview.length), maxN = Math.max.apply(null, ev.preview.map(function (c) { return c.n; })), areaH = maxN * 76;
      ev.preview.forEach(function (c, i) {
        var px = PAD + i * (pcw + 40), final = i === ev.preview.length - 1;
        text(ctx, c.title.toUpperCase(), px + pcw / 2, y + 8, { size: 11, weight: 800, align: 'center', color: final ? '#fbbf24' : '#8b92a1' });
        for (var k = 0; k < c.n; k++) {
          var slot = areaH / c.n, my = y + 22 + k * slot + (slot - 56) / 2;
          rrect(ctx, px, my, pcw, 56, 8); ctx.fillStyle = final ? 'rgba(251,191,36,.10)' : 'rgba(255,255,255,.03)'; ctx.fill();
          ctx.setLineDash(final ? [] : [5, 4]); ctx.lineWidth = 1.4; ctx.strokeStyle = final ? 'rgba(251,191,36,.8)' : 'rgba(255,255,255,.22)'; ctx.stroke(); ctx.setLineDash([]);
          text(ctx, 'TBD', px + 14, my + 18, { size: 12, color: '#6b7280' }); text(ctx, 'TBD', px + 14, my + 40, { size: 12, color: '#6b7280' });
          if (i < ev.preview.length - 1) { var lg = ctx.createLinearGradient(px + pcw, 0, px + pcw + 40, 0); lg.addColorStop(0, 'rgba(220,38,38,.9)'); lg.addColorStop(1, 'rgba(249,115,22,.6)'); ctx.fillStyle = lg; ctx.fillRect(px + pcw, my + 27, 40, 2); }
        }
      });
      y += 28 + areaH + 24 - 28;
    }

    /* --- топ игроков --- */
    if (full && ev.players.length) {
      y = panelHead(ctx, 'Топ игроков турнира', y);
      var cards = ev.players.slice(0, 4), tw = (CW - 14) / 2;
      cards.forEach(function (c, i) {
        var tx = PAD + (i % 2) * (tw + 14), ty = y + Math.floor(i / 2) * 190;
        rrect(ctx, tx, ty, tw, 178, 10); ctx.fillStyle = 'rgba(20,23,29,.95)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.09)'; ctx.stroke();
        text(ctx, c.head.toUpperCase(), tx + 18, ty + 20, { size: 12, weight: 800, color: '#f87171' });
        c.rows.slice(0, 5).forEach(function (r, k) {
          var ry = ty + 40 + k * 27;
          text(ctx, r.pos, tx + 18, ry + 10, { size: 13, weight: 800, color: k === 0 ? '#fbbf24' : '#8b92a1' });
          text(ctx, r.name, tx + 44, ry + 10, { size: 14, weight: 800, max: tw - 190, color: k === 0 ? '#fbbf24' : '#f1f3f5' });
          text(ctx, r.team, tx + tw - 110, ry + 10, { size: 11.5, weight: 700, color: '#8b92a1' });
          text(ctx, r.val, tx + tw - 18, ry + 10, { size: 15, weight: 800, family: COND, align: 'right', color: '#4ade80' });
        });
      });
      y += Math.ceil(cards.length / 2) * 190;
    }

    text(ctx, 'Blockpost mobile HLTV', PAD, H - 28, { size: 13, weight: 600, color: '#6b7280' });
    text(ctx, full ? 'Tournament Infographic' : 'Bracket Infographic', W - PAD, H - 28, { size: 13, weight: 600, color: '#6b7280', align: 'right' });
    return canvas;
  }

  function slug(s) { return (s || 'event').toLowerCase().replace(/[^a-z0-9а-яё]+/gi, '-').replace(/^-+|-+$/g, '') || 'event'; }
  function save(canvas, name) {
    return new Promise(function (resolve, reject) {
      try {
        canvas.toBlob(function (blob) {
          if (!blob) { try { var a0 = document.createElement('a'); a0.href = canvas.toDataURL('image/png'); a0.download = name; document.body.appendChild(a0); a0.click(); a0.remove(); resolve(); } catch (e) { reject(e); } return; }
          var url = URL.createObjectURL(blob), a = document.createElement('a');
          a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 8000); resolve();
        }, 'image/png');
      } catch (e) { reject(e); }
    });
  }

  function addButtons(ev) {
    if (!evn || document.getElementById('evcBar')) return;
    var bar = document.createElement('div');
    bar.className = 'evc-bar'; bar.id = 'evcBar';
    var icon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
    [['full', 'Скачать итоги турнира (PNG)', ''], ['bracket', 'Скачать сетку (PNG)', ' is-alt']].forEach(function (d) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'evc-btn' + d[2]; b.innerHTML = icon + '<span>' + d[1] + '</span>';
      b.addEventListener('click', async function () {
        var span = b.querySelector('span'), old = span.textContent; b.disabled = true; span.textContent = 'Готовлю…';
        try { var cv = await render(readEvent(), d[0]); await save(cv, slug(ev.name) + (d[0] === 'full' ? '-itogi' : '-setka') + '.png'); span.textContent = 'Готово'; }
        catch (e) { span.textContent = 'Не удалось'; if (window.console) console.error(e); }
        setTimeout(function () { span.textContent = old; b.disabled = false; }, 1600);
      });
      bar.appendChild(b);
    });
    evn.parentNode.insertBefore(bar, evn);
  }

  function init() {
    var ev = readEvent();
    buildRoadmap(ev);
    buildPlayoffPreview(ev);
    addButtons(ev);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
