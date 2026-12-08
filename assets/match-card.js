/* Blockpost mobile HLTV: генератор PNG-инфографики матча и отдельных карт (HiDPI 2x) */
(function () {
  var bar = document.querySelector('.stats-switch-bar') || document.querySelector('.stats-switch') || document.querySelector('.tabs-nav');
  if (!bar || !document.querySelector('.mh')) return;
  if (!document.querySelector('.stat-table-side table tbody tr')) return;

  var SANS = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  var COND = 'Oswald, "Arial Narrow", Inter, system-ui, sans-serif';
  var SCALE = 2;

  var actions = document.createElement('div');
  actions.className = 'mc-actions';
  if (bar.classList.contains('stats-switch-bar')) {
    bar.appendChild(actions);
  } else if (bar.classList.contains('stats-switch')) {
    var wrap = document.createElement('div');
    wrap.className = 'stats-switch-bar';
    bar.parentNode.insertBefore(wrap, bar);
    wrap.appendChild(bar);
    wrap.appendChild(actions);
  } else {
    bar.parentNode.insertBefore(actions, bar.nextSibling);
  }

  var dlIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
  var albumIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="14" height="14" rx="2"/><path d="M7 21h12a2 2 0 0 0 2-2V7"/></svg>';

  var btnOne = document.createElement('button');
  btnOne.type = 'button';
  btnOne.className = 'match-png-btn';
  btnOne.id = 'mcDownloadBtn';
  var oneDefaultHtml = dlIcon + '<span>Скачать итоги (PNG)</span>';
  btnOne.innerHTML = oneDefaultHtml;
  actions.appendChild(btnOne);

  var tabBtns = Array.from(document.querySelectorAll('.stat-tabs .tab-btn, .tabs-nav .tab-btn'));
  var btnAll = null;
  var allDefaultHtml = albumIcon + '<span>Скачать всё (альбом)</span>';
  if (tabBtns.length > 1) {
    btnAll = document.createElement('button');
    btnAll.type = 'button';
    btnAll.className = 'match-png-btn match-png-btn--sec';
    btnAll.id = 'mcDownloadAllBtn';
    btnAll.innerHTML = allDefaultHtml;
    actions.appendChild(btnAll);
  }

  /* ---------- утилиты ---------- */
  function txt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }

  function absUrl(src) {
    if (!src) return '';
    try { return new URL(src, location.href).href; } catch (e) { return src; }
  }

  function bgUrl(el) {
    if (!el) return '';
    var s = el.getAttribute('style') || '';
    var m = s.match(/url\(\s*(['"]?)(.*?)\1\s*\)/);
    if (m && m[2]) return m[2];
    try {
      var cs = getComputedStyle(el).backgroundImage || '';
      var m2 = cs.match(/url\(\s*(['"]?)(.*?)\1\s*\)/);
      if (m2 && m2[2]) return m2[2];
    } catch (e) {}
    return '';
  }

  function rrect(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  var imgCache = {};
  function loadImg(src) {
    var url = absUrl(src);
    if (!url) return Promise.resolve(null);
    if (imgCache[url]) return imgCache[url];
    imgCache[url] = new Promise(function (resolve) {
      var img = new Image();
      var done = false;
      function finish(ok) {
        if (done) return;
        done = true;
        resolve(ok && img.naturalWidth > 0 ? img : null);
      }
      try {
        if (new URL(url).origin !== location.origin) img.crossOrigin = 'anonymous';
      } catch (e) {}
      img.onload = function () {
        if (img.decode) img.decode().then(function () { finish(true); }, function () { finish(true); });
        else finish(true);
      };
      img.onerror = function () { finish(false); };
      setTimeout(function () { finish(!!(img.complete && img.naturalWidth)); }, 6000);
      img.src = url;
    });
    return imgCache[url];
  }

  function drawCover(ctx, img, x, y, w, h, alpha, radius) {
    if (!img || !img.naturalWidth) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    rrect(ctx, x, y, w, h, radius || 0);
    ctx.clip();
    var s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    var dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    ctx.restore();
  }

  /* Логотип: contain по пропорциям внутри скруглённой подложки; буквы только если файла нет */
  function drawLogo(ctx, img, name, x, y, size) {
    ctx.save();
    var rad = Math.max(6, Math.round(size * 0.14));
    rrect(ctx, x, y, size, size, rad);
    ctx.fillStyle = '#1b1f27';
    ctx.fill();
    if (img && img.naturalWidth) {
      var pad = Math.max(3, Math.round(size * 0.06));
      rrect(ctx, x + 1, y + 1, size - 2, size - 2, rad);
      ctx.clip();
      var s = Math.min((size - pad * 2) / img.naturalWidth, (size - pad * 2) / img.naturalHeight);
      var dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      ctx.drawImage(img, x + (size - dw) / 2, y + (size - dh) / 2, dw, dh);
      ctx.restore();
      ctx.save();
    } else {
      ctx.fillStyle = '#9ca3af';
      ctx.font = '800 ' + Math.round(size * 0.34) + 'px ' + SANS;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((name || '?').slice(0, 2).toUpperCase(), x + size / 2, y + size / 2 + 1);
    }
    rrect(ctx, x, y, size, size, rad);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.stroke();
    ctx.restore();
  }

  /* Рисует текст с авто-уменьшением/обрезкой, возвращает реальную ширину */
  function fitText(ctx, text, x, y, maxW, fontSize, weight, color, align, family) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    var fam = family || SANS;
    var fs = fontSize;
    while (fs > 10) {
      ctx.font = weight + ' ' + fs + 'px ' + fam;
      if (ctx.measureText(text).width <= maxW) break;
      fs -= 1;
    }
    var out = String(text);
    if (ctx.measureText(out).width > maxW) {
      while (out.length > 2 && ctx.measureText(out + '…').width > maxW) out = out.slice(0, -1);
      out += '…';
    }
    ctx.fillText(out, x, y);
    var w = ctx.measureText(out).width;
    ctx.restore();
    return w;
  }

  function pill(ctx, x, y, w, h, label, color, bg, border, size) {
    ctx.save();
    rrect(ctx, x, y, w, h, 5);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = border;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = '800 ' + (size || 11) + 'px ' + SANS;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
    ctx.restore();
  }

  /* ---------- чтение страницы ---------- */
  function readPane(paneEl) {
    var sides = Array.from(paneEl.querySelectorAll('.stat-table-side')).map(function (side) {
      var head = side.querySelector('.panel-head');
      var headImg = head && head.querySelector('img');
      var logo = headImg ? headImg.getAttribute('src') : '';
      var tName = txt(head);
      var table = side.querySelector('table');
      var ths = Array.from(table ? table.querySelectorAll('thead th') : []).map(function (th) {
        return txt(th).toUpperCase();
      });
      var idx = {};
      ths.forEach(function (h, i) { idx[h] = i; });
      function col(cells, keys, fb) {
        for (var i = 0; i < keys.length; i++) {
          if (idx[keys[i]] != null && cells[idx[keys[i]]]) return txt(cells[idx[keys[i]]]);
        }
        return fb != null && cells[fb] ? txt(cells[fb]) : '—';
      }
      var rows = Array.from(table ? table.querySelectorAll('tbody tr') : []).map(function (tr) {
        var tds = tr.querySelectorAll('td');
        var nick = txt(tr.querySelector('td.l a') || tr.querySelector('td.l'));
        var rat = col(tds, ['RATING', 'RATING 3.0'], tds.length - 1);
        return {
          nick: nick, team: tName,
          k: col(tds, ['K'], 1), d: col(tds, ['D'], 2), diff: col(tds, ['+/-'], 3),
          a: col(tds, ['A'], 4), kd: col(tds, ['K/D'], 5),
          adr: col(tds, ['ADR'], null), imp: col(tds, ['IMPACT'], null),
          kast: col(tds, ['KAST', 'KAST%'], null),
          rat: rat, ratNum: parseFloat(rat) || 0
        };
      });
      return { name: tName, logo: logo, rows: rows };
    });

    var mvp = null;
    sides.forEach(function (s, si) {
      s.rows.forEach(function (r) {
        if (!mvp || r.ratNum > mvp.ratNum) { mvp = r; mvp.sideIndex = si; }
      });
    });
    return { sides: sides, mvp: mvp };
  }

  function collectBase() {
    var evLink = document.querySelector('a[href^="event-"]');
    var eventName = txt(evLink).replace(/^←\s*/, '') || 'MATCH RESULT';
    var bgImg = document.querySelector('.mh-bg');
    var bgSrc = bgImg ? (bgImg.getAttribute('src') || '') : '';

    var mhTeams = document.querySelectorAll('.mh-team');
    function teamOf(el, fallback) {
      var im = el && el.querySelector('img');
      return {
        name: txt(el && el.querySelector('.mh-name')) || fallback,
        logo: im ? im.getAttribute('src') : ''
      };
    }
    var teamA = teamOf(mhTeams[0], 'Team A');
    var teamB = teamOf(mhTeams[1], 'Team B');

    /* счёт серии: надёжный regex по всему тексту .mh-result */
    var resTxt = txt(document.querySelector('.mh-result'));
    var rm = resTxt.match(/(\d+)\s*:\s*(\d+)/);
    teamA.score = rm ? rm[1] : '0';
    teamB.score = rm ? rm[2] : '0';

    var meta = txt(document.querySelector('.mh-format')) || 'MATCH STATS';

    var maps = Array.from(document.querySelectorAll('.mcard')).map(function (c, i) {
      var bs = c.querySelectorAll('.mcard-score b');
      var nums = txt(c.querySelector('.mcard-nums'));
      var nm = nums.match(/(\d+)\s*:\s*(\d+)/);
      return {
        index: i,
        badge: txt(c.querySelector('.mcard-order')) || ('Карта ' + (i + 1)),
        name: txt(c.querySelector('.mcard-name')),
        imgSrc: bgUrl(c.querySelector('.mcard-thumb')),
        tA: txt(bs[0]), tB: txt(bs[1]),
        winA: !!(bs[0] && bs[0].classList.contains('is-win')),
        winB: !!(bs[1] && bs[1].classList.contains('is-win')),
        scoreA: nm ? nm[1] : '0', scoreB: nm ? nm[2] : '0'
      };
    }).filter(function (m) { return m.name || m.scoreA !== '0' || m.scoreB !== '0'; });

    var veto = Array.from(document.querySelectorAll('.vcard')).map(function (v) {
      var type = v.classList.contains('vcard--pick') ? 'pick' : (v.classList.contains('vcard--decider') ? 'decider' : 'ban');
      var teamEl = v.querySelector('.vcard-team');
      return {
        type: type,
        team: txt(teamEl),
        badge: txt(v.querySelector('.vcard-badge')),
        map: txt(v.querySelector('.vcard-name'))
      };
    }).filter(function (v) { return v.map; });

    return { eventName: eventName, bgSrc: bgSrc, teamA: teamA, teamB: teamB, meta: meta, maps: maps, veto: veto };
  }

  function findMapForPane(paneEl, tabLabel, base) {
    if (!paneEl || paneEl.id === 'tab-overall') return null;
    var m = (paneEl.id || '').match(/map-(\d+)/);
    if (m && base.maps[Number(m[1]) - 1]) return base.maps[Number(m[1]) - 1];
    var clean = (tabLabel || '').toLowerCase();
    return base.maps.find(function (mp) { return mp.name && clean.indexOf(mp.name.toLowerCase()) !== -1; }) || null;
  }

  /* ---------- рендер ---------- */
  async function renderPng(base, paneInfo) {
    if (document.fonts && document.fonts.ready) {
      try { await Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 1000); })]); } catch (e) {}
    }

    var mapObj = paneInfo.mapObj;
    var isMapView = !!mapObj;
    var n = base.maps.length;
    /* какая карта идёт на фон: активная / единственная / десайдер (последняя при 3+) / первая */
    var bgMap = mapObj || (n === 1 ? base.maps[0] : (n >= 3 ? base.maps[n - 1] : (base.maps[0] || null)));
    var bgSrc = (bgMap && bgMap.imgSrc) || base.bgSrc;

    var loaded = await Promise.all([
      loadImg('assets/logo.png'),
      loadImg(bgSrc),
      loadImg(base.teamA.logo),
      loadImg(base.teamB.logo),
      loadImg(paneInfo.sides[0] && paneInfo.sides[0].logo),
      loadImg(paneInfo.sides[1] && paneInfo.sides[1].logo),
      Promise.all(base.maps.map(function (mp) { return loadImg(mp.imgSrc); }))
    ]);
    var brandImg = loaded[0], bgImg = loaded[1];
    var logoA = loaded[2] || loaded[4], logoB = loaded[3] || loaded[5];
    var sideLogos = [loaded[4] || logoA, loaded[5] || logoB];
    var mapImgs = loaded[6];

    var showMaps = !isMapView && n > 0;
    var vetoItems = base.veto.slice();
    if (!isMapView) {
      base.maps.forEach(function (mp) {
        var nm = (mp.name || '').toLowerCase();
        if (nm && !vetoItems.some(function (v) { return v.type !== 'ban' && (v.map || '').toLowerCase().indexOf(nm) !== -1; })) {
          vetoItems.push({ type: 'decider', team: '', badge: 'DECIDER / PLAYED', map: mp.name, extra: true });
        }
      });
    }
    var showVeto = !isMapView && vetoItems.length > 0;

    var W = 1200, PAD = 40, CW = W - PAD * 2;
    var HERO_H = 196;
    var mapCols = n >= 3 ? 3 : Math.max(1, n);
    var MAP_H = 78, MAP_GAP = 12;
    var mapRows = showMaps ? Math.ceil(n / mapCols) : 0;
    var mapsH = showMaps ? mapRows * (MAP_H + MAP_GAP) + 4 : 0;

    var vetoMain = vetoItems.filter(function (v) { return !v.extra; });
    var vetoExtra = vetoItems.filter(function (v) { return v.extra; });
    var vN = vetoMain.length;
    var vetoPerRow = vN <= 4 ? Math.max(1, vN) : (vN <= 6 ? 3 : 4);
    var vetoRows = showVeto ? Math.ceil(vN / vetoPerRow) + (vetoExtra.length ? 1 : 0) : 0;
    var vetoH = showVeto ? 30 + vetoRows * 36 + 14 : 0;

    var MVP_H = paneInfo.mvp ? 112 : 0;
    var ROW_H = 42, HEAD_H = 46, TH_H = 34, TABLE_GAP = 16;
    var tablesH = paneInfo.sides.reduce(function (sum, s) {
      return sum + HEAD_H + TH_H + Math.max(1, s.rows.length) * ROW_H + 10 + TABLE_GAP;
    }, 0);

    var H = 92 + HERO_H + 16 + mapsH + (MVP_H ? MVP_H + 16 : 0) + vetoH + tablesH + 40;

    var canvas = document.createElement('canvas');
    canvas.width = Math.round(W * SCALE);
    canvas.height = Math.round(H * SCALE);
    var ctx = canvas.getContext('2d');
    ctx.scale(SCALE, SCALE);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    /* Фон: карта на всю ширину hero-зоны (full-bleed, cover) + растворение в #0b0d11 */
    ctx.fillStyle = '#0b0d11';
    ctx.fillRect(0, 0, W, H);
    var bgH = Math.min(H, 92 + HERO_H + 70);
    drawCover(ctx, bgImg, 0, 0, W, bgH, 0.34, 0);
    var fade = ctx.createLinearGradient(0, 0, 0, bgH);
    fade.addColorStop(0, 'rgba(11,13,17,0.30)');
    fade.addColorStop(0.55, 'rgba(11,13,17,0.12)');
    fade.addColorStop(1, 'rgba(11,13,17,1)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, W, bgH);
    var vign = ctx.createLinearGradient(0, 0, W, 0);
    vign.addColorStop(0, 'rgba(11,13,17,0.55)');
    vign.addColorStop(0.5, 'rgba(11,13,17,0)');
    vign.addColorStop(1, 'rgba(11,13,17,0.55)');
    ctx.fillStyle = vign;
    ctx.fillRect(0, 0, W, bgH);
    /* тёмная радиальная подложка под логотипами и счётом */
    var heroCy = 92 + HERO_H / 2;
    ctx.save();
    ctx.translate(W / 2, heroCy);
    ctx.scale(2.1, 1);
    var under = ctx.createRadialGradient(0, 0, 10, 0, 0, 280);
    under.addColorStop(0, 'rgba(8,10,14,0.62)');
    under.addColorStop(0.6, 'rgba(8,10,14,0.32)');
    under.addColorStop(1, 'rgba(8,10,14,0)');
    ctx.fillStyle = under;
    ctx.fillRect(-300, -200, 600, 400);
    ctx.restore();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, W, 4);

    /* Шапка бренда */
    var y = 26;
    if (brandImg) {
      ctx.drawImage(brandImg, PAD, y + 6, 32, 32);
    } else {
      rrect(ctx, PAD, y + 6, 32, 32, 6);
      ctx.fillStyle = '#dc2626';
      ctx.fill();
    }
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f1f3f5';
    ctx.font = '800 22px ' + COND;
    ctx.fillText('BLOCKPOST', PAD + 42, y + 22);
    var bpW = ctx.measureText('BLOCKPOST').width;
    pill(ctx, PAD + 50 + bpW, y + 11, 56, 22, 'mobile', '#c8cbd0', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.18)', 11);
    ctx.save();
    ctx.translate(PAD + 114 + bpW, y + 8);
    ctx.transform(1, 0, -0.18, 1, 0, 0);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 62, 28);
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 18px ' + COND;
    ctx.textAlign = 'center';
    ctx.fillText('HLTV', PAD + 114 + bpW + 29, y + 23);
    ctx.textAlign = 'left';

    var viewBadge = isMapView ? (mapObj.badge + ' · ' + mapObj.name).toUpperCase() : 'ИТОГИ МАТЧА · ОБЩАЯ СТАТИСТИКА';
    fitText(ctx, base.eventName.toUpperCase(), W - PAD, y + 15, 520, 17, 800, '#f1f3f5', 'right');
    fitText(ctx, base.meta.toUpperCase() + '  ·  ' + viewBadge, W - PAD, y + 36, 520, 12, 600, '#aab0bb', 'right');

    /* Hero-зона счёта: без внутренней рамки, поверх полноширинного фона */
    y = 92;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(PAD, y + HERO_H + 8, CW, 1);

    var dispA = isMapView ? mapObj.scoreA : base.teamA.score;
    var dispB = isMapView ? mapObj.scoreB : base.teamB.score;
    var sA = parseInt(dispA, 10) || 0;
    var sB = parseInt(dispB, 10) || 0;
    var LOGO = 108, cy = y + HERO_H / 2 - 8;

    drawLogo(ctx, logoA, base.teamA.name, PAD + 32, cy - LOGO / 2, LOGO);
    fitText(ctx, base.teamA.name, PAD + 32 + LOGO + 20, cy - (sA > sB ? 14 : 0), 290, 28, 800, '#f4f5f7', 'left');
    if (sA > sB) pill(ctx, PAD + 32 + LOGO + 20, cy + 12, 100, 24, isMapView ? 'MAP WINNER' : 'WINNER', '#22c55e', 'rgba(34,197,94,0.18)', 'rgba(34,197,94,0.5)', 10.5);

    drawLogo(ctx, logoB, base.teamB.name, W - PAD - 32 - LOGO, cy - LOGO / 2, LOGO);
    fitText(ctx, base.teamB.name, W - PAD - 32 - LOGO - 20, cy - (sB > sA ? 14 : 0), 290, 28, 800, '#f4f5f7', 'right');
    if (sB > sA) pill(ctx, W - PAD - 32 - LOGO - 20 - 100, cy + 12, 100, 24, isMapView ? 'MAP WINNER' : 'WINNER', '#22c55e', 'rgba(34,197,94,0.18)', 'rgba(34,197,94,0.5)', 10.5);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 80px ' + COND;
    ctx.fillStyle = sA > sB ? '#22c55e' : (sA < sB ? '#7b8190' : '#f4f5f7');
    ctx.fillText(dispA, W / 2 - 62, cy);
    ctx.fillStyle = '#5b6170';
    ctx.fillText(':', W / 2, cy - 4);
    ctx.fillStyle = sB > sA ? '#22c55e' : (sB < sA ? '#7b8190' : '#f4f5f7');
    ctx.fillText(dispB, W / 2 + 62, cy);

    var centerSub = isMapView
      ? (mapObj.name.toUpperCase() + '  ·  СЕРИЯ ' + base.teamA.score + ' : ' + base.teamB.score)
      : base.meta.toUpperCase();
    fitText(ctx, centerSub, W / 2, y + HERO_H - 30, 300, 13, 700, '#d5dae3', 'center');
    ctx.textAlign = 'left';
    y += HERO_H + 16;

    /* Карты серии: миниатюра, название, счёт по раундам */
    if (showMaps) {
      var cardW = (CW - MAP_GAP * (mapCols - 1)) / mapCols;
      var wide = cardW > 500;
      base.maps.forEach(function (mp, i) {
        var r = Math.floor(i / mapCols), c = i % mapCols;
        var mx = PAD + c * (cardW + MAP_GAP), my = y + r * (MAP_H + MAP_GAP);
        rrect(ctx, mx, my, cardW, MAP_H, 9);
        ctx.fillStyle = '#14171d';
        ctx.fill();
        drawCover(ctx, mapImgs[i], mx, my, cardW, MAP_H, 0.30, 9);
        var mg = ctx.createLinearGradient(mx, my, mx + cardW, my);
        mg.addColorStop(0, 'rgba(14,17,23,0.55)');
        mg.addColorStop(0.5, 'rgba(14,17,23,0.82)');
        mg.addColorStop(1, 'rgba(14,17,23,0.92)');
        rrect(ctx, mx, my, cardW, MAP_H, 9);
        ctx.fillStyle = mg;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(255,255,255,0.11)';
        ctx.stroke();

        /* миниатюра */
        var tw = 104, th = MAP_H - 16;
        if (mapImgs[i]) {
          drawCover(ctx, mapImgs[i], mx + 8, my + 8, tw, th, 1, 6);
        } else {
          rrect(ctx, mx + 8, my + 8, tw, th, 6);
          ctx.fillStyle = '#1b1f27';
          ctx.fill();
        }
        rrect(ctx, mx + 8, my + 8, tw, th, 6);
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.stroke();

        var tx = mx + 8 + tw + 14;
        var mSA = parseInt(mp.scoreA, 10) || 0, mSB = parseInt(mp.scoreB, 10) || 0;
        var textMax = wide ? cardW * 0.34 : cardW - (tw + 36);
        fitText(ctx, mp.badge.toUpperCase(), tx, my + 21, textMax, 10.5, 800, '#9ca3af', 'left');
        fitText(ctx, (mp.name || ('Карта ' + (i + 1))).toUpperCase(), tx, my + 43, textMax, 19, 800, '#ffffff', 'left', COND);

        var winColA = mSA > mSB ? '#22c55e' : '#aab0bb';
        var winColB = mSB > mSA ? '#22c55e' : '#aab0bb';
        if (wide) {
          /* широкая карточка (BO1/BO2): счёт справа */
          var rx = mx + cardW - 24, cx = mx + cardW - 190;
          fitText(ctx, mp.tB, rx, my + MAP_H / 2, 150, 17, 800, winColB, 'right');
          fitText(ctx, mp.scoreA + ' : ' + mp.scoreB, cx + 20, my + MAP_H / 2, 150, 30, 800, '#f4f5f7', 'center', COND);
          fitText(ctx, mp.tA, cx - 88, my + MAP_H / 2, 150, 17, 800, winColA, 'right');
        } else {
          var sc = mp.scoreA + ' : ' + mp.scoreB;
          ctx.font = '800 17px ' + COND;
          var scW = ctx.measureText(sc).width;
          fitText(ctx, mp.tA, tx, my + 63, 70, 12.5, 800, winColA, 'left');
          var aW = Math.min(70, (function () { ctx.font = '800 12.5px ' + SANS; return ctx.measureText(mp.tA).width; })());
          fitText(ctx, sc, tx + aW + 10, my + 63, 90, 17, 800, '#f4f5f7', 'left', COND);
          fitText(ctx, mp.tB, tx + aW + 10 + scW + 10, my + 63, 70, 12.5, 800, winColB, 'left');
        }
      });
      ctx.textAlign = 'left';
      y += mapsH;
    }

    /* Блок MVP: пилюля сверху, ник ниже крупно, команда ещё ниже, KPI справа */
    if (paneInfo.mvp) {
      var mv = paneInfo.mvp;
      rrect(ctx, PAD, y, CW, MVP_H, 10);
      var mvg = ctx.createLinearGradient(PAD, y, PAD + CW, y);
      mvg.addColorStop(0, 'rgba(234,179,8,0.18)');
      mvg.addColorStop(0.55, 'rgba(20,23,29,0.96)');
      mvg.addColorStop(1, 'rgba(20,23,29,0.96)');
      ctx.fillStyle = '#14171d';
      ctx.fill();
      ctx.fillStyle = mvg;
      ctx.fill();
      ctx.save();
      ctx.shadowColor = 'rgba(234,179,8,0.35)';
      ctx.shadowBlur = 22;
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = 'rgba(234,179,8,0.75)';
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#eab308';
      ctx.fillRect(PAD, y + 12, 5, MVP_H - 24);

      pill(ctx, PAD + 22, y + 14, 112, 22, isMapView ? '★ MAP MVP' : '★ MATCH MVP', '#eab308', 'rgba(234,179,8,0.20)', 'rgba(234,179,8,0.35)', 11);
      fitText(ctx, mv.nick, PAD + 22, y + 58, 400, 36, 800, '#ffffff', 'left');
      var tl = sideLogos[mv.sideIndex || 0];
      var tagX = PAD + 22;
      if (tl) {
        drawLogo(ctx, tl, mv.team, tagX, y + 78, 22);
        tagX += 30;
      }
      fitText(ctx, mv.team, tagX, y + 90, 360, 14, 600, '#aab0bb', 'left');

      var kw = 132, kg = 12;
      var kpis = [
        ['RATING', mv.rat, '#22c55e'],
        ['ADR', mv.adr, '#f4f5f7'],
        ['K / D', mv.k + ' / ' + mv.d + ' (' + mv.diff + ')', '#22d3ee'],
        ['KAST', mv.kast, '#f4f5f7']
      ];
      var kStart = W - PAD - 22 - (kw * 4 + kg * 3);
      kpis.forEach(function (kp, idx) {
        var kx = kStart + idx * (kw + kg);
        rrect(ctx, kx, y + 26, kw, 62, 7);
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.09)';
        ctx.stroke();
        fitText(ctx, kp[0], kx + kw / 2, y + 43, kw - 16, 10.5, 700, '#8b92a1', 'center');
        fitText(ctx, kp[1], kx + kw / 2, y + 68, kw - 14, 19, 800, kp[2], 'center');
      });
      ctx.textAlign = 'left';
      y += MVP_H + 16;
    }

    /* VETO */
    if (showVeto) {
      ctx.fillStyle = '#8b92a1';
      ctx.font = '800 11px ' + SANS;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('VETO', PAD, y + 8);
      var vGap = 8, vW = (CW - vGap * (vetoPerRow - 1)) / vetoPerRow;
      var mainRows = Math.ceil(vN / vetoPerRow);
      vetoMain.concat(vetoExtra).forEach(function (vt, i) {
        var vr, vc, cw = vW;
        if (vt.extra) { vr = mainRows; vc = i - vN; cw = (CW - vGap * (vetoExtra.length - 1)) / vetoExtra.length; }
        else { vr = Math.floor(i / vetoPerRow); vc = i % vetoPerRow; }
        var vx = PAD + vc * (cw + vGap), vy = y + 24 + vr * 36, vW2 = cw;
        var vCol = vt.type === 'pick' ? '#22c55e' : (vt.type === 'decider' ? '#eab308' : '#ef4444');
        var vBg = vt.type === 'pick' ? 'rgba(34,197,94,0.10)' : (vt.type === 'decider' ? 'rgba(234,179,8,0.10)' : 'rgba(220,38,38,0.10)');
        rrect(ctx, vx, vy, vW2, 30, 6);
        ctx.fillStyle = '#14171d';
        ctx.fill();
        ctx.fillStyle = vBg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.09)';
        ctx.stroke();
        var tagTxt = (vt.badge || (vt.type === 'ban' ? 'Бан' : vt.type)).toUpperCase();
        ctx.fillStyle = vCol;
        ctx.font = '800 10px ' + SANS;
        ctx.textAlign = 'left';
        ctx.fillText(tagTxt, vx + 10, vy + 16);
        var bW = ctx.measureText(tagTxt).width;
        fitText(ctx, (vt.team ? vt.team + ' · ' : '') + vt.map, vx + 18 + bW, vy + 16, vW2 - 28 - bW, 12, 700, vt.type === 'ban' ? '#9ca3af' : '#f1f3f5', 'left');
      });
      y += vetoH;
    }

    /* Таблицы Scoreboard */
    var cols = [
      { key: 'nick', label: 'PLAYER', x: PAD + 22, align: 'left' },
      { key: 'k', label: 'K', x: PAD + 360, align: 'right' },
      { key: 'd', label: 'D', x: PAD + 435, align: 'right' },
      { key: 'diff', label: '+/-', x: PAD + 520, align: 'right' },
      { key: 'a', label: 'A', x: PAD + 595, align: 'right' },
      { key: 'kd', label: 'K/D', x: PAD + 680, align: 'right' },
      { key: 'adr', label: 'ADR', x: PAD + 775, align: 'right' },
      { key: 'imp', label: 'IMPACT', x: PAD + 875, align: 'right' },
      { key: 'kast', label: 'KAST', x: PAD + 975, align: 'right' },
      { key: 'rat', label: 'RATING', x: PAD + CW - 22, align: 'right' }
    ];

    paneInfo.sides.forEach(function (side, si) {
      var boxH = HEAD_H + TH_H + Math.max(1, side.rows.length) * ROW_H + 10;
      rrect(ctx, PAD, y, CW, boxH, 9);
      ctx.fillStyle = 'rgba(20,23,29,0.96)';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.10)';
      ctx.stroke();

      var hgr = ctx.createLinearGradient(PAD, y, PAD + CW, y);
      hgr.addColorStop(0, 'rgba(220,38,38,0.22)');
      hgr.addColorStop(0.6, 'rgba(220,38,38,0)');
      rrect(ctx, PAD + 1, y + 1, CW - 2, HEAD_H - 1, 8);
      ctx.fillStyle = hgr;
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(PAD, y + 8, 5, HEAD_H - 16);
      drawLogo(ctx, sideLogos[si], side.name, PAD + 20, y + 8, 30);
      fitText(ctx, side.name.toUpperCase(), PAD + 62, y + HEAD_H / 2, 600, 18, 800, '#ffffff', 'left', COND);

      var ty = y + HEAD_H;
      ctx.fillStyle = '#1b1f27';
      ctx.fillRect(PAD + 1, ty, CW - 2, TH_H);
      ctx.textBaseline = 'middle';
      cols.forEach(function (c) {
        ctx.textAlign = c.align;
        ctx.fillStyle = '#8b92a1';
        ctx.font = '800 11.5px ' + SANS;
        ctx.fillText(c.label, c.x, ty + TH_H / 2 + 1);
      });

      var ry = ty + TH_H;
      side.rows.forEach(function (r, ri) {
        if (ri % 2 === 1) {
          ctx.fillStyle = 'rgba(255,255,255,0.025)';
          ctx.fillRect(PAD + 1, ry, CW - 2, ROW_H);
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.beginPath();
        ctx.moveTo(PAD + 12, ry + ROW_H);
        ctx.lineTo(PAD + CW - 12, ry + ROW_H);
        ctx.stroke();

        var isMvp = paneInfo.mvp && paneInfo.mvp.nick === r.nick && paneInfo.mvp.team === r.team;
        fitText(ctx, (isMvp ? '★ ' : '') + r.nick, cols[0].x, ry + ROW_H / 2, 270, 15, 700, isMvp ? '#eab308' : '#f1f3f5', 'left');

        cols.slice(1, -1).forEach(function (c) {
          var val = r[c.key];
          var color = '#d4d7dd';
          if (c.key === 'diff') {
            var nn = parseInt(val, 10) || 0;
            color = nn > 0 ? '#22c55e' : (nn < 0 ? '#ef4444' : '#9ca3af');
          } else if (c.key === 'adr' || c.key === 'imp') {
            color = '#f1f3f5';
          }
          ctx.textAlign = 'right';
          ctx.fillStyle = color;
          ctx.font = (c.key === 'k' || c.key === 'd' || c.key === 'diff' ? '700' : '600') + ' 14px ' + SANS;
          ctx.fillText(val, c.x, ry + ROW_H / 2 + 1);
        });

        var rw = 64, rh = 26, rx = PAD + CW - 22 - rw;
        var rColor = r.ratNum >= 1.15 ? '#22c55e' : (r.ratNum >= 0.96 ? '#cbd5e1' : '#ef4444');
        var rBg = r.ratNum >= 1.15 ? 'rgba(34,197,94,0.16)' : (r.ratNum >= 0.96 ? 'rgba(255,255,255,0.07)' : 'rgba(239,68,68,0.16)');
        pill(ctx, rx, ry + (ROW_H - rh) / 2, rw, rh, r.rat, rColor, rBg, rColor, 14);
        ry += ROW_H;
      });
      ctx.textAlign = 'left';
      y += boxH + TABLE_GAP;
    });

    /* Футер */
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#6b7280';
    ctx.font = '600 12px ' + SANS;
    ctx.textAlign = 'left';
    ctx.fillText('Blockpost mobile HLTV', PAD, H - 20);
    ctx.textAlign = 'right';
    ctx.fillText(isMapView ? mapObj.name : 'Full Series Infographic', W - PAD, H - 20);

    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (blob) resolve(blob);
          else {
            try { resolve(canvas.toDataURL('image/png')); } catch (e) { reject(new Error('Не удалось сформировать PNG')); }
          }
        }, 'image/png');
      } else {
        try { resolve(canvas.toDataURL('image/png')); } catch (e) { reject(e); }
      }
    });
  }

  function triggerSave(blobOrUrl, fileName) {
    var isBlob = typeof blobOrUrl !== 'string';
    var url = isBlob ? URL.createObjectURL(blobOrUrl) : blobOrUrl;
    var a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (isBlob) setTimeout(function () { URL.revokeObjectURL(url); }, 8000);
  }

  function safeSlug(s) {
    return (s || 'match').toLowerCase().replace(/[^a-zа-я0-9]+/gi, '-').replace(/^-|-$/g, '') || 'match';
  }

  function resetBtns(ms) {
    setTimeout(function () {
      btnOne.innerHTML = oneDefaultHtml;
      btnOne.disabled = false;
      if (btnAll) { btnAll.innerHTML = allDefaultHtml; btnAll.disabled = false; }
    }, ms);
  }

  btnOne.addEventListener('click', async function () {
    if (btnOne.disabled) return;
    btnOne.disabled = true;
    if (btnAll) btnAll.disabled = true;
    btnOne.querySelector('span').textContent = 'Генерирую фото…';
    try {
      var base = collectBase();
      var panes = Array.from(document.querySelectorAll('.stat-content'));
      var activePane = panes.find(function (p) { return p.style.display !== 'none'; }) || panes[0] || document;
      var activeTab = document.querySelector('.stat-tabs .tab-btn.active, .tabs-nav .tab-btn.active');
      var tabLabel = activeTab ? txt(activeTab) : 'overall';
      var paneData = readPane(activePane);
      paneData.mapObj = findMapForPane(activePane, tabLabel, base);
      var out = await renderPng(base, paneData);
      var suffix = paneData.mapObj ? safeSlug(paneData.mapObj.name) : 'overall';
      triggerSave(out, safeSlug(base.teamA.name + '-vs-' + base.teamB.name) + '-' + suffix + '.png');
      btnOne.querySelector('span').textContent = 'Фото скачано!';
      resetBtns(1800);
    } catch (e) {
      btnOne.querySelector('span').textContent = 'Ошибка: ' + e.message;
      resetBtns(2600);
    }
  });

  if (btnAll) {
    btnAll.addEventListener('click', async function () {
      if (btnAll.disabled) return;
      btnAll.disabled = true;
      btnOne.disabled = true;
      try {
        var base = collectBase();
        var panes = Array.from(document.querySelectorAll('.stat-content'));
        var slugBase = safeSlug(base.teamA.name + '-vs-' + base.teamB.name);
        for (var i = 0; i < panes.length; i++) {
          btnAll.querySelector('span').textContent = 'Фото ' + (i + 1) + ' из ' + panes.length + '…';
          var paneEl = panes[i];
          var tabLabel = tabBtns[i] ? txt(tabBtns[i]) : (paneEl.id || ('part-' + i));
          var paneData = readPane(paneEl);
          paneData.mapObj = findMapForPane(paneEl, tabLabel, base);
          var out = await renderPng(base, paneData);
          var suffix = paneData.mapObj ? ('map' + i + '-' + safeSlug(paneData.mapObj.name)) : '0-series';
          triggerSave(out, slugBase + '-' + suffix + '.png');
          if (i + 1 < panes.length) await new Promise(function (r) { setTimeout(r, 450); });
        }
        btnAll.querySelector('span').textContent = 'Альбом скачан!';
        resetBtns(2000);
      } catch (e) {
        btnAll.querySelector('span').textContent = 'Ошибка: ' + e.message;
        resetBtns(2600);
      }
    });
  }
})();
