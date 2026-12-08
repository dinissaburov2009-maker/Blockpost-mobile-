/* Blockpost mobile HLTV: авто-генератор PNG-карточек матча и отдельных карт */
(function () {
  var bar = document.querySelector('.stats-switch-bar') || document.querySelector('.stats-switch');
  if (!bar || !document.querySelector('.mh')) return;
  if (!document.querySelector('.stat-table-side table tbody tr')) return;

  var wrap = bar;
  if (!bar.classList.contains('stats-switch-bar')) {
    wrap = document.createElement('div');
    wrap.className = 'stats-switch-bar';
    bar.parentNode.insertBefore(wrap, bar);
    wrap.appendChild(bar);
  }

  var dlIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
  var albumIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="14" height="14" rx="2"/><path d="M7 21h12a2 2 0 0 0 2-2V7"/></svg>';

  var actions = document.createElement('div');
  actions.className = 'mc-actions';

  var btnOne = document.createElement('button');
  btnOne.type = 'button';
  btnOne.className = 'match-png-btn';
  btnOne.id = 'mcDownloadBtn';
  var oneDefaultHtml = dlIcon + '<span>Скачать итоги (PNG)</span>';
  btnOne.innerHTML = oneDefaultHtml;
  actions.appendChild(btnOne);

  var tabBtns = Array.from(document.querySelectorAll('.stat-tabs .tab-btn'));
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

  wrap.appendChild(actions);

  function txt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }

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
    if (!src) return Promise.resolve(null);
    if (imgCache[src]) return imgCache[src];
    imgCache[src] = new Promise(function (resolve) {
      var img = new Image();
      var done = false;
      function finish(val) { if (!done) { done = true; resolve(val); } }
      try {
        var u = new URL(src, location.href);
        if (u.origin !== location.origin) img.crossOrigin = 'anonymous';
      } catch (e) {}
      img.onload = function () { finish(img); };
      img.onerror = function () { finish(null); };
      setTimeout(function () { finish(null); }, 4000);
      img.src = src;
    });
    return imgCache[src];
  }

  function drawCover(ctx, img, x, y, w, h, alpha, radius) {
    if (!img || !img.width || !img.height) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    rrect(ctx, x, y, w, h, radius || 10);
    ctx.clip();
    var s = Math.max(w / img.width, h / img.height);
    var dw = img.width * s, dh = img.height * s;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    ctx.restore();
  }

  function drawLogo(ctx, img, name, x, y, size) {
    ctx.save();
    rrect(ctx, x, y, size, size, Math.max(6, Math.round(size * 0.14)));
    ctx.fillStyle = '#1b1f27';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.stroke();
    if (img && img.width && img.height) {
      rrect(ctx, x + 2, y + 2, size - 4, size - 4, Math.max(4, Math.round(size * 0.12)));
      ctx.clip();
      var s = Math.min((size - 8) / img.width, (size - 8) / img.height);
      var dw = img.width * s, dh = img.height * s;
      ctx.drawImage(img, x + (size - dw) / 2, y + (size - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = '#9ca3af';
      ctx.font = '800 ' + Math.round(size * 0.34) + 'px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((name || '?').slice(0, 2).toUpperCase(), x + size / 2, y + size / 2 + 1);
    }
    ctx.restore();
  }

  function fitText(ctx, text, x, y, maxW, fontSize, weight, color, align) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    var fs = fontSize;
    while (fs > 10) {
      ctx.font = weight + ' ' + fs + 'px Inter, system-ui, sans-serif';
      if (ctx.measureText(text).width <= maxW) break;
      fs -= 1;
    }
    var out = text;
    if (ctx.measureText(out).width > maxW) {
      while (out.length > 2 && ctx.measureText(out + '…').width > maxW) out = out.slice(0, -1);
      out += '…';
    }
    ctx.fillText(out, x, y);
    ctx.restore();
  }

  function readPane(paneEl) {
    var sides = Array.from(paneEl.querySelectorAll('.stat-table-side')).map(function (side) {
      var head = side.querySelector('.panel-head');
      var logo = head && head.querySelector('img') ? head.querySelector('img').getAttribute('src') : '';
      var tName = txt(head);
      var table = side.querySelector('table');
      var ths = Array.from(table ? table.querySelectorAll('thead th') : []).map(function (th) {
        return txt(th).toUpperCase();
      });
      var idx = {};
      ths.forEach(function (h, i) { idx[h] = i; });
      function col(rowCells, keys, fallbackIdx) {
        for (var i = 0; i < keys.length; i++) {
          if (idx[keys[i]] != null && rowCells[idx[keys[i]]]) return txt(rowCells[idx[keys[i]]]);
        }
        return fallbackIdx != null && rowCells[fallbackIdx] ? txt(rowCells[fallbackIdx]) : '—';
      }
      var rows = Array.from(table ? table.querySelectorAll('tbody tr') : []).map(function (tr) {
        var tds = tr.querySelectorAll('td');
        var nick = txt(tr.querySelector('td.l a') || tr.querySelector('td.l'));
        var rat = col(tds, ['RATING', 'RATING 3.0'], tds.length - 1);
        return {
          nick: nick, team: tName,
          k: col(tds, ['K'], 1),
          d: col(tds, ['D'], 2),
          diff: col(tds, ['+/-'], 3),
          a: col(tds, ['A'], 4),
          kd: col(tds, ['K/D'], 5),
          adr: col(tds, ['ADR'], null),
          imp: col(tds, ['IMPACT'], null),
          kast: col(tds, ['KAST', 'KAST%'], null),
          rat: rat,
          ratNum: parseFloat(rat) || 0
        };
      });
      return { name: tName, logo: logo, rows: rows };
    });

    var mvp = null;
    sides.forEach(function (s) {
      s.rows.forEach(function (r) {
        if (!mvp || r.ratNum > mvp.ratNum) mvp = r;
      });
    });
    return { sides: sides, mvp: mvp };
  }

  function collectBase() {
    var evLink = document.querySelector('a[href^="event-"]');
    var eventName = txt(evLink).replace(/^←\s*/, '') || 'MATCH RESULT';
    var bgImg = document.querySelector('.mh-bg img');
    var bgSrc = bgImg ? bgImg.getAttribute('src') : '';

    var mhTeams = document.querySelectorAll('.mh-team');
    var mhScores = document.querySelectorAll('.mh-score .mh-s');
    var teamA = {
      name: txt(mhTeams[0] && mhTeams[0].querySelector('.mh-name')) || 'Team A',
      logo: mhTeams[0] && mhTeams[0].querySelector('.mh-logo') ? mhTeams[0].querySelector('.mh-logo').getAttribute('src') : '',
      score: txt(mhScores[0]) || '0'
    };
    var teamB = {
      name: txt(mhTeams[1] && mhTeams[1].querySelector('.mh-name')) || 'Team B',
      logo: mhTeams[1] && mhTeams[1].querySelector('.mh-logo') ? mhTeams[1].querySelector('.mh-logo').getAttribute('src') : '',
      score: txt(mhScores[1]) || '0'
    };
    var meta = txt(document.querySelector('.mh-meta')) || 'MATCH STATS';

    var maps = Array.from(document.querySelectorAll('.map-card:not(.map-card--ban)')).map(function (c, i) {
      var ts = c.querySelectorAll('.map-t');
      var scoreText = txt(c.querySelector('.map-n'));
      var parts = scoreText.split(':');
      var imgEl = c.querySelector('.map-img-wrap img');
      return {
        index: i,
        badge: txt(c.querySelector('.map-badge')) || ('Карта ' + (i + 1)),
        name: txt(c.querySelector('.map-name')),
        imgSrc: imgEl ? imgEl.getAttribute('src') : '',
        tA: txt(ts[0]),
        score: scoreText,
        scoreA: parts[0] ? parts[0].trim() : '0',
        scoreB: parts[1] ? parts[1].trim() : '0',
        tB: txt(ts[1])
      };
    }).filter(function (m) { return m.name || m.score; });

    var veto = Array.from(document.querySelectorAll('.veto-card')).map(function (v) {
      var type = v.classList.contains('veto-card--pick') ? 'pick' : (v.classList.contains('veto-card--decider') ? 'decider' : 'ban');
      return {
        type: type,
        team: txt(v.querySelector('.veto-team')),
        badge: txt(v.querySelector('.veto-badge')),
        map: txt(v.querySelector('.veto-name'))
      };
    }).filter(function (v) { return v.map; });

    return {
      eventName: eventName, bgSrc: bgSrc, teamA: teamA, teamB: teamB,
      meta: meta, maps: maps, veto: veto
    };
  }

  function findMapForPane(paneEl, tabLabel, base) {
    if (!paneEl || paneEl.id === 'tab-overall') return null;
    var m = (paneEl.id || '').match(/map-(\d+)/);
    if (m && base.maps[Number(m[1])]) return base.maps[Number(m[1])];
    var clean = tabLabel.toLowerCase();
    return base.maps.find(function (mp) { return mp.name && clean.indexOf(mp.name.toLowerCase()) !== -1; }) || null;
  }

  async function renderPng(base, paneInfo) {
    if (document.fonts && document.fonts.ready) {
      try { await Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 800); })]); } catch (e) {}
    }

    var mapObj = paneInfo.mapObj;
    var isMapView = !!mapObj;
    var heroBgSrc = (isMapView && mapObj.imgSrc) ? mapObj.imgSrc : base.bgSrc;

    var imgPromises = [
      loadImg('assets/logo.png'),
      loadImg(heroBgSrc),
      loadImg(base.teamA.logo),
      loadImg(base.teamB.logo),
      loadImg(paneInfo.sides[0] && paneInfo.sides[0].logo),
      loadImg(paneInfo.sides[1] && paneInfo.sides[1].logo)
    ];
    base.maps.forEach(function (mp) { imgPromises.push(loadImg(mp.imgSrc)); });

    var loaded = await Promise.all(imgPromises);
    var brandImg = loaded[0], heroBgImg = loaded[1], logoA = loaded[2], logoB = loaded[3];
    var sideLogos = [loaded[4] || logoA, loaded[5] || logoB];
    var mapImgs = loaded.slice(6);

    var showMaps = !isMapView && base.maps.length > 0;
    var showVeto = !isMapView && base.veto.length > 0;

    var W = 1200, PAD = 40, CW = W - PAD * 2;
    var mapCols = Math.min(3, Math.max(1, base.maps.length));
    var mapRows = showMaps ? Math.ceil(base.maps.length / 3) : 0;
    var mapsH = showMaps ? mapRows * 74 + 10 : 0;

    var vetoPerRow = 4;
    var vetoRows = showVeto ? Math.ceil(base.veto.length / vetoPerRow) : 0;
    var vetoH = showVeto ? 28 + vetoRows * 34 + 10 : 0;

    var mvpH = paneInfo.mvp ? 92 : 0;
    var ROW_H = 42, HEAD_H = 44, TH_H = 34, TABLE_GAP = 16;
    var tablesH = paneInfo.sides.reduce(function (sum, s, i) {
      return sum + HEAD_H + TH_H + Math.max(1, s.rows.length) * ROW_H + 10 + (i ? TABLE_GAP : 0);
    }, 0);

    var H = 92 + 166 + 14 + mapsH + vetoH + (mvpH ? mvpH + 14 : 0) + tablesH + 56;

    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    /* Фон */
    ctx.fillStyle = '#0b0d11';
    ctx.fillRect(0, 0, W, H);
    var glow = ctx.createRadialGradient(W / 2, 160, 40, W / 2, 180, 580);
    glow.addColorStop(0, 'rgba(220,38,38,0.18)');
    glow.addColorStop(1, 'rgba(220,38,38,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 520);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, W, 4);

    /* Шапка бренда и турнира */
    var y = 26;
    if (brandImg) {
      ctx.drawImage(brandImg, PAD, y + 6, 32, 32);
    } else {
      rrect(ctx, PAD, y + 6, 32, 32, 6);
      ctx.fillStyle = '#dc2626';
      ctx.fill();
    }
    ctx.fillStyle = '#f1f3f5';
    ctx.font = '800 22px Oswald, Inter, system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('BLOCKPOST', PAD + 42, y + 22);
    var bpW = ctx.measureText('BLOCKPOST').width;
    rrect(ctx, PAD + 50 + bpW, y + 11, 56, 22, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.stroke();
    ctx.fillStyle = '#c8cbd0';
    ctx.font = '700 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('mobile', PAD + 50 + bpW + 28, y + 22);

    ctx.save();
    ctx.translate(PAD + 114 + bpW, y + 8);
    ctx.transform(1, 0, -0.18, 1, 0, 0);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 62, 28);
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 18px Oswald, Inter, system-ui, sans-serif';
    ctx.fillText('HLTV', PAD + 114 + bpW + 29, y + 23);

    var viewBadge = isMapView ? (mapObj.badge + ' · ' + mapObj.name).toUpperCase() : 'ИТОГИ МАТЧА · ОБЩАЯ СТАТИСТИКА';
    fitText(ctx, base.eventName.toUpperCase(), W - PAD, y + 15, 520, 17, 800, '#f1f3f5', 'right');
    fitText(ctx, base.meta.toUpperCase() + '  ·  ' + viewBadge, W - PAD, y + 35, 520, 12, 600, '#9ca3af', 'right');
    ctx.textAlign = 'left';

    /* Карточка счёта */
    y = 92;
    var HERO_H = 166;
    rrect(ctx, PAD, y, CW, HERO_H, 10);
    ctx.fillStyle = '#14171d';
    ctx.fill();
    drawCover(ctx, heroBgImg, PAD, y, CW, HERO_H, isMapView ? 0.30 : 0.16, 10);
    var heroGrad = ctx.createLinearGradient(PAD, y, PAD + CW, y);
    heroGrad.addColorStop(0, 'rgba(16,19,26,0.92)');
    heroGrad.addColorStop(0.5, 'rgba(16,19,26,0.68)');
    heroGrad.addColorStop(1, 'rgba(16,19,26,0.92)');
    rrect(ctx, PAD, y, CW, HERO_H, 10);
    ctx.fillStyle = heroGrad;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.11)';
    ctx.stroke();

    var dispA = isMapView ? mapObj.scoreA : base.teamA.score;
    var dispB = isMapView ? mapObj.scoreB : base.teamB.score;
    var sA = parseInt(dispA, 10) || 0;
    var sB = parseInt(dispB, 10) || 0;

    drawLogo(ctx, logoA, base.teamA.name, PAD + 28, y + 37, 92);
    fitText(ctx, base.teamA.name, PAD + 138, y + (sA > sB ? 72 : 83), 300, 26, 800, '#f1f3f5', 'left');
    if (sA > sB) {
      rrect(ctx, PAD + 138, y + 98, 92, 22, 4);
      ctx.fillStyle = 'rgba(34,197,94,0.16)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(34,197,94,0.45)';
      ctx.stroke();
      ctx.fillStyle = '#22c55e';
      ctx.font = '800 10.5px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isMapView ? 'MAP WINNER' : 'WINNER', PAD + 184, y + 109);
      ctx.textAlign = 'left';
    }

    drawLogo(ctx, logoB, base.teamB.name, W - PAD - 28 - 92, y + 37, 92);
    fitText(ctx, base.teamB.name, W - PAD - 138, y + (sB > sA ? 72 : 83), 300, 26, 800, '#f1f3f5', 'right');
    if (sB > sA) {
      rrect(ctx, W - PAD - 138 - 92, y + 98, 92, 22, 4);
      ctx.fillStyle = 'rgba(34,197,94,0.16)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(34,197,94,0.45)';
      ctx.stroke();
      ctx.fillStyle = '#22c55e';
      ctx.font = '800 10.5px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isMapView ? 'MAP WINNER' : 'WINNER', W - PAD - 138 - 46, y + 109);
      ctx.textAlign = 'left';
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 66px Oswald, Inter, system-ui, sans-serif';
    ctx.fillStyle = sA > sB ? '#22c55e' : (sA < sB ? '#6b7280' : '#f1f3f5');
    ctx.fillText(dispA, W / 2 - 48, y + 72);
    ctx.fillStyle = '#525866';
    ctx.fillText(':', W / 2, y + 68);
    ctx.fillStyle = sB > sA ? '#22c55e' : (sB < sA ? '#6b7280' : '#f1f3f5');
    ctx.fillText(dispB, W / 2 + 48, y + 72);

    var centerSub = isMapView
      ? (mapObj.name.toUpperCase() + '  ·  СЕРИЯ ' + base.teamA.score + ' : ' + base.teamB.score)
      : base.meta.toUpperCase();
    fitText(ctx, centerSub, W / 2, y + 124, 290, 12, 700, '#cbd5e1', 'center');
    ctx.textAlign = 'left';

    y += HERO_H + 14;

    /* Карты серии с мини-превью */
    if (showMaps) {
      var gap = 12;
      var cardW = (CW - gap * (mapCols - 1)) / mapCols;
      base.maps.forEach(function (mp, i) {
        var r = Math.floor(i / 3), c = i % 3;
        var mx = PAD + c * (cardW + gap), my = y + r * 74;
        rrect(ctx, mx, my, cardW, 64, 7);
        ctx.fillStyle = '#14171d';
        ctx.fill();
        drawCover(ctx, mapImgs[i], mx, my, cardW, 64, 0.32, 7);
        var mGrad = ctx.createLinearGradient(mx, my, mx + cardW, my);
        mGrad.addColorStop(0, 'rgba(15,18,24,0.92)');
        mGrad.addColorStop(0.55, 'rgba(15,18,24,0.68)');
        mGrad.addColorStop(1, 'rgba(15,18,24,0.90)');
        rrect(ctx, mx, my, cardW, 64, 7);
        ctx.fillStyle = mGrad;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.10)';
        ctx.stroke();

        ctx.fillStyle = '#dc2626';
        ctx.fillRect(mx, my + 12, 3, 40);

        fitText(ctx, mp.badge.toUpperCase(), mx + 14, my + 20, cardW * 0.48, 10, 800, '#9ca3af', 'left');
        fitText(ctx, mp.name || ('Карта ' + (i + 1)), mx + 14, my + 42, cardW * 0.48, 15, 800, '#ffffff', 'left');

        var mSA = parseInt(mp.scoreA, 10) || 0, mSB = parseInt(mp.scoreB, 10) || 0;
        var rightX = mx + cardW - 14;
        ctx.textAlign = 'right';
        ctx.font = '800 18px Oswald, Inter, system-ui, sans-serif';
        var tBLabel = mp.tB ? (' ' + mp.tB) : '';
        var tALabel = mp.tA ? (mp.tA + ' ') : '';
        ctx.fillStyle = mSB > mSA ? '#22c55e' : '#9ca3af';
        ctx.fillText(tBLabel, rightX, my + 34);
        var wB = ctx.measureText(tBLabel).width;
        ctx.fillStyle = '#f1f3f5';
        ctx.fillText(mp.scoreA + ' : ' + mp.scoreB, rightX - wB - 4, my + 34);
        var wSc = ctx.measureText(mp.scoreA + ' : ' + mp.scoreB).width;
        ctx.fillStyle = mSA > mSB ? '#22c55e' : '#9ca3af';
        ctx.fillText(tALabel, rightX - wB - wSc - 8, my + 34);
      });
      ctx.textAlign = 'left';
      y += mapsH;
    }

    /* Компактный блок VETO (баны и пики) */
    if (showVeto) {
      ctx.fillStyle = '#8b92a1';
      ctx.font = '800 11px Inter, system-ui, sans-serif';
      ctx.fillText('VETO', PAD, y + 10);
      var vGap = 8, vW = (CW - vGap * (vetoPerRow - 1)) / vetoPerRow;
      base.veto.forEach(function (vt, i) {
        var vr = Math.floor(i / vetoPerRow), vc = i % vetoPerRow;
        var vx = PAD + vc * (vW + vGap), vy = y + 24 + vr * 34;
        var vCol = vt.type === 'pick' ? '#22c55e' : (vt.type === 'decider' ? '#eab308' : '#ef4444');
        var vBg = vt.type === 'pick' ? 'rgba(34,197,94,0.10)' : (vt.type === 'decider' ? 'rgba(234,179,8,0.10)' : 'rgba(220,38,38,0.10)');
        rrect(ctx, vx, vy, vW, 28, 5);
        ctx.fillStyle = '#14171d';
        ctx.fill();
        ctx.fillStyle = vBg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.stroke();
        var tagTxt = (vt.badge || (vt.type === 'ban' ? 'БАН' : vt.type.toUpperCase())).toUpperCase();
        ctx.fillStyle = vCol;
        ctx.font = '800 10px Inter, system-ui, sans-serif';
        ctx.fillText(tagTxt, vx + 10, vy + 14);
        var bW = ctx.measureText(tagTxt).width;
        fitText(ctx, (vt.team ? vt.team + ' · ' : '') + vt.map, vx + 18 + bW, vy + 14, vW - 26 - bW, 11.5, 700, vt.type === 'ban' ? '#9ca3af' : '#f1f3f5', 'left');
      });
      y += vetoH;
    }

    /* Блок MVP */
    if (paneInfo.mvp) {
      rrect(ctx, PAD, y, CW, mvpH, 8);
      var mvpGrad = ctx.createLinearGradient(PAD, y, PAD + CW, y);
      mvpGrad.addColorStop(0, 'rgba(234,179,8,0.15)');
      mvpGrad.addColorStop(0.6, '#14171d');
      mvpGrad.addColorStop(1, '#14171d');
      ctx.fillStyle = mvpGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(234,179,8,0.44)';
      ctx.stroke();

      rrect(ctx, PAD + 20, y + 16, 102, 22, 4);
      ctx.fillStyle = 'rgba(234,179,8,0.20)';
      ctx.fill();
      ctx.fillStyle = '#eab308';
      ctx.font = '800 11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isMapView ? '★ MAP MVP' : '★ MATCH MVP', PAD + 71, y + 27);
      ctx.textAlign = 'left';

      fitText(ctx, paneInfo.mvp.nick, PAD + 20, y + 59, 340, 26, 800, '#ffffff', 'left');
      var nickW = Math.min(340, ctx.measureText(paneInfo.mvp.nick).width);
      fitText(ctx, paneInfo.mvp.team, PAD + 32 + nickW, y + 60, 180, 14, 600, '#9ca3af', 'left');

      var kpis = [
        ['RATING', paneInfo.mvp.rat, '#22c55e'],
        ['ADR', paneInfo.mvp.adr, '#f1f3f5'],
        ['K / D', paneInfo.mvp.k + ' / ' + paneInfo.mvp.d + ' (' + paneInfo.mvp.diff + ')', '#22d3ee'],
        ['KAST', paneInfo.mvp.kast, '#f1f3f5']
      ];
      kpis.forEach(function (kp, idx) {
        var kx = W - PAD - (4 - idx) * 144;
        rrect(ctx, kx, y + 16, 132, 60, 6);
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#8b92a1';
        ctx.font = '700 10px Inter, system-ui, sans-serif';
        ctx.fillText(kp[0], kx + 66, y + 31);
        ctx.fillStyle = kp[2];
        ctx.font = '800 17.5px Inter, system-ui, sans-serif';
        ctx.fillText(kp[1], kx + 66, y + 55);
      });
      ctx.textAlign = 'left';
      y += mvpH + 14;
    }

    /* Таблицы Scoreboard */
    var cols = [
      { key: 'nick', label: 'PLAYER', x: PAD + 20, align: 'left' },
      { key: 'k', label: 'K', x: PAD + 360, align: 'right' },
      { key: 'd', label: 'D', x: PAD + 435, align: 'right' },
      { key: 'diff', label: '+/-', x: PAD + 520, align: 'right' },
      { key: 'a', label: 'A', x: PAD + 595, align: 'right' },
      { key: 'kd', label: 'K/D', x: PAD + 680, align: 'right' },
      { key: 'adr', label: 'ADR', x: PAD + 775, align: 'right' },
      { key: 'imp', label: 'IMPACT', x: PAD + 875, align: 'right' },
      { key: 'kast', label: 'KAST', x: PAD + 975, align: 'right' },
      { key: 'rat', label: 'RATING', x: PAD + CW - 20, align: 'right' }
    ];

    paneInfo.sides.forEach(function (side, si) {
      var boxH = HEAD_H + TH_H + Math.max(1, side.rows.length) * ROW_H + 10;
      rrect(ctx, PAD, y, CW, boxH, 8);
      ctx.fillStyle = '#14171d';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.09)';
      ctx.stroke();

      ctx.fillStyle = 'rgba(220,38,38,0.88)';
      ctx.fillRect(PAD, y + 8, 4, HEAD_H - 16);
      drawLogo(ctx, sideLogos[si], side.name, PAD + 16, y + 8, 28);
      ctx.fillStyle = '#f1f3f5';
      ctx.font = '800 15px Inter, system-ui, sans-serif';
      ctx.fillText(side.name.toUpperCase(), PAD + 54, y + HEAD_H / 2 + 1);

      var ty = y + HEAD_H;
      ctx.fillStyle = '#1b1f27';
      ctx.fillRect(PAD + 1, ty, CW - 2, TH_H);
      cols.forEach(function (c) {
        ctx.textAlign = c.align;
        ctx.fillStyle = '#8b92a1';
        ctx.font = '700 11px Inter, system-ui, sans-serif';
        ctx.fillText(c.label, c.x, ty + TH_H / 2 + 1);
      });

      var ry = ty + TH_H;
      side.rows.forEach(function (r, ri) {
        if (ri % 2 === 1) {
          ctx.fillStyle = 'rgba(255,255,255,0.02)';
          ctx.fillRect(PAD + 1, ry, CW - 2, ROW_H);
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.beginPath();
        ctx.moveTo(PAD + 12, ry + ROW_H);
        ctx.lineTo(PAD + CW - 12, ry + ROW_H);
        ctx.stroke();

        var isMvp = paneInfo.mvp && paneInfo.mvp.nick === r.nick && paneInfo.mvp.team === r.team;
        fitText(ctx, (isMvp ? '★ ' : '') + r.nick, cols[0].x, ry + ROW_H / 2, 260, 15, 700, isMvp ? '#eab308' : '#f1f3f5', 'left');

        cols.slice(1, -1).forEach(function (c) {
          ctx.textAlign = 'right';
          var val = r[c.key];
          var color = '#d4d7dd';
          if (c.key === 'diff') {
            var n = parseInt(val, 10) || 0;
            color = n > 0 ? '#22c55e' : (n < 0 ? '#ef4444' : '#9ca3af');
          } else if (c.key === 'adr' || c.key === 'imp') {
            color = '#f1f3f5';
          }
          ctx.fillStyle = color;
          ctx.font = (c.key === 'k' || c.key === 'd' || c.key === 'diff' ? '700' : '600') + ' 14px Inter, system-ui, sans-serif';
          ctx.fillText(val, c.x, ry + ROW_H / 2 + 1);
        });

        var rx = PAD + CW - 78, rw = 62, rh = 26;
        rrect(ctx, rx, ry + (ROW_H - rh) / 2, rw, rh, 5);
        var rColor = r.ratNum >= 1.15 ? '#22c55e' : (r.ratNum >= 0.96 ? '#cbd5e1' : '#ef4444');
        var rBg = r.ratNum >= 1.15 ? 'rgba(34,197,94,0.16)' : (r.ratNum >= 0.96 ? 'rgba(255,255,255,0.07)' : 'rgba(239,68,68,0.16)');
        ctx.fillStyle = rBg;
        ctx.fill();
        ctx.strokeStyle = rColor;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = rColor;
        ctx.font = '800 14px Inter, system-ui, sans-serif';
        ctx.fillText(r.rat, rx + rw / 2, ry + ROW_H / 2 + 1);

        ry += ROW_H;
      });
      ctx.textAlign = 'left';
      y += boxH + TABLE_GAP;
    });

    /* Футер */
    ctx.fillStyle = '#6b7280';
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Blockpost mobile HLTV  ·  open-league.online', PAD, H - 22);
    ctx.textAlign = 'right';
    ctx.fillText(isMapView ? mapObj.name : 'Full Series Infographic', W - PAD, H - 22);

    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (blob) resolve(blob);
          else reject(new Error('Не удалось сформировать PNG'));
        }, 'image/png');
      } else {
        try {
          var url = canvas.toDataURL('image/png');
          resolve(url);
        } catch (e) { reject(e); }
      }
    });
  }

  function triggerSave(blobOrUrl, fileName) {
    var isBlob = typeof blobOrUrl !== 'string';
    var url = isBlob ? URL.createObjectURL(blobOrUrl) : blobOrUrl;
    var a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (isBlob) setTimeout(function () { URL.revokeObjectURL(url); }, 6000);
  }

  function safeSlug(s) {
    return (s || 'match').toLowerCase().replace(/[^a-zа-я0-9]+/gi, '-').replace(/^-|-$/g, '') || 'match';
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
      var activeTab = document.querySelector('.stat-tabs .tab-btn.active');
      var tabLabel = activeTab ? txt(activeTab) : 'overall';
      var paneData = readPane(activePane);
      paneData.mapObj = findMapForPane(activePane, tabLabel, base);
      var out = await renderPng(base, paneData);
      var suffix = paneData.mapObj ? safeSlug(paneData.mapObj.name) : 'overall';
      triggerSave(out, safeSlug(base.teamA.name + '-vs-' + base.teamB.name) + '-' + suffix + '.png');
      btnOne.querySelector('span').textContent = 'Фото скачано!';
      setTimeout(function () {
        btnOne.innerHTML = oneDefaultHtml;
        btnOne.disabled = false;
        if (btnAll) btnAll.disabled = false;
      }, 1800);
    } catch (e) {
      btnOne.querySelector('span').textContent = 'Ошибка: ' + e.message;
      setTimeout(function () {
        btnOne.innerHTML = oneDefaultHtml;
        btnOne.disabled = false;
        if (btnAll) btnAll.disabled = false;
      }, 2600);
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
          var suffix = paneData.mapObj ? ('map' + (i) + '-' + safeSlug(paneData.mapObj.name)) : '0-series';
          triggerSave(out, slugBase + '-' + suffix + '.png');
          if (i + 1 < panes.length) await new Promise(function (r) { setTimeout(r, 450); });
        }
        btnAll.querySelector('span').textContent = 'Альбом скачан!';
        setTimeout(function () {
          btnAll.innerHTML = allDefaultHtml;
          btnAll.disabled = false;
          btnOne.disabled = false;
        }, 2000);
      } catch (e) {
        btnAll.querySelector('span').textContent = 'Ошибка: ' + e.message;
        setTimeout(function () {
          btnAll.innerHTML = allDefaultHtml;
          btnAll.disabled = false;
          btnOne.disabled = false;
        }, 2600);
      }
    });
  }
})();