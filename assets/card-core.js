/* Blockpost mobile HLTV: общий модуль Canvas-инфографики (window.BP_CARD).
 * Подключается ПЕРЕД match-card.js и event-card.js (их добавляет tools/build.py).
 * Здесь лежит всё, что раньше дублировалось в обоих файлах: шрифты, предзагрузка картинок,
 * скруглённые блоки, cover/логотип, подгонка текста с «…», ожидание шрифтов, экспорт PNG. */
(function () {
  'use strict';
  if (window.BP_CARD) return;

  var SANS = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  var COND = 'Oswald, "Arial Narrow", Inter, system-ui, sans-serif';
  var BRAND = 'Blockpost mobile HLTV';
  var DL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';

  function txt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }

  function absUrl(src) {
    if (!src) return '';
    try { return new URL(src, location.href).href; } catch (e) { return src; }
  }

  /* Скруглённый прямоугольник (path, без заливки) */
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

  /* Предзагрузка картинки: Promise<Image|null>, кэш по абсолютному URL, таймаут 6 с */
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
        if (!/^data:/.test(url) && new URL(url).origin !== location.origin) img.crossOrigin = 'anonymous';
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

  /* Картинка «cover» в прямоугольнике (radius — необязательное скругление) */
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

  /* Логотип: contain в скруглённой подложке; буквы только если файла нет.
     opts (необязательно): minRad, minPad, font (доля size), lw — чтобы страницы сохранили свой вид. */
  function drawLogo(ctx, img, name, x, y, size, opts) {
    opts = opts || {};
    var minRad = opts.minRad != null ? opts.minRad : 6;
    var minPad = opts.minPad != null ? opts.minPad : 3;
    var fontK = opts.font != null ? opts.font : 0.34;
    var lw = opts.lw != null ? opts.lw : 1.5;
    ctx.save();
    var rad = Math.max(minRad, Math.round(size * 0.14));
    rrect(ctx, x, y, size, size, rad);
    ctx.fillStyle = '#1b1f27';
    ctx.fill();
    if (img && img.naturalWidth) {
      var pad = Math.max(minPad, Math.round(size * 0.06));
      rrect(ctx, x + 1, y + 1, size - 2, size - 2, rad);
      ctx.clip();
      var s = Math.min((size - pad * 2) / img.naturalWidth, (size - pad * 2) / img.naturalHeight);
      var dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      ctx.drawImage(img, x + (size - dw) / 2, y + (size - dh) / 2, dw, dh);
      ctx.restore();
      ctx.save();
    } else {
      ctx.fillStyle = '#9ca3af';
      ctx.font = '800 ' + Math.round(size * fontK) + 'px ' + SANS;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((name || '?').slice(0, 2).toUpperCase(), x + size / 2, y + size / 2 + 1);
    }
    rrect(ctx, x, y, size, size, rad);
    ctx.lineWidth = lw;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.stroke();
    ctx.restore();
  }

  /* Текст с авто-уменьшением шрифта и обрезкой «…»; возвращает реальную ширину */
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

  /* Ждём веб-шрифты, но не дольше ms */
  async function fontsReady(ms) {
    if (document.fonts && document.fonts.ready) {
      try { await Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, ms || 1000); })]); } catch (e) {}
    }
  }

  /* canvas -> Promise<Blob | dataURL> */
  function toBlob(canvas) {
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

  /* Скачивание Blob или dataURL */
  function download(blobOrUrl, fileName) {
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

  function savePng(canvas, fileName) {
    return toBlob(canvas).then(function (b) { download(b, fileName); });
  }

  function slug(s, fallback) {
    return (s || fallback || 'card').toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-').replace(/^-+|-+$/g, '') || fallback || 'card';
  }

  window.BP_CARD = {
    SANS: SANS, COND: COND, BRAND: BRAND, DL_ICON: DL_ICON,
    txt: txt, absUrl: absUrl, rrect: rrect, loadImg: loadImg, drawCover: drawCover, drawLogo: drawLogo,
    fitText: fitText, fontsReady: fontsReady, toBlob: toBlob, download: download, savePng: savePng, slug: slug
  };
})();
