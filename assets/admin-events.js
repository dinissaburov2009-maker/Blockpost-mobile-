/* Blockpost mobile HLTV: помощник лимитов K / D / A по раундам. Подключается после admin-core.js */
(function () {
  var boxA = document.getElementById('mStatsABox'), boxB = document.getElementById('mStatsBBox');
  if (!boxA || !boxB || !window.BM) return;

  var bar = document.createElement('div');
  bar.className = 'adm-box';
  bar.innerHTML = '<div class="adm-row" style="flex-wrap:wrap">Формат <select class="input" id="bmSize" style="width:auto">' +
    '<option value="0">авто</option><option value="5">5v5</option><option value="4">4v4</option></select>' +
    ' Раундов (если карты не заполнены) <input class="input" type="number" min="0" id="bmRounds" style="width:90px"/></div>';
  boxA.parentNode.parentNode.insertBefore(bar, boxA.parentNode);

  function panel(box) {
    var el = document.createElement('div');
    el.style.cssText = 'font-size:11px;line-height:1.6;margin-bottom:8px';
    box.parentNode.insertBefore(el, box);
    return el;
  }
  var outA = panel(boxA), outB = panel(boxB);

  function warn(text, color) { return '<div style="color:' + color + ';font-weight:700">⚠ ' + text + '</div>'; }
  function read(box) {
    return Array.from(box.children).map(function (row) {
      function v(f) { var i = row.querySelector('.st-' + f); return i ? parseInt(i.value, 10) || 0 : 0; }
      return { row: row, k: v('k'), d: v('d'), a: v('a') };
    });
  }
  function sum(list, f) { return list.reduce(function (s, x) { return s + x[f]; }, 0); }
  function size(list) { return Number(document.getElementById('bmSize').value) || Math.max(4, list.length); }

  function side(out, mine, opp, win, lose, R) {
    var n = size(mine), no = size(opp);
    var K = sum(mine, 'k'), D = sum(mine, 'd'), A = sum(mine, 'a'), oppK = sum(opp, 'k');
    var kGame = win * no + lose * (no - 1), kMax = R * no;
    var dGame = lose * n + win * (n - 1), dMax = R * n;
    var lo = Math.round(win * no * 0.75 + lose * no * 0.45);
    var html = '<b>Бюджет карты: ' + R + ' раундов · ' + n + 'v' + no + '</b>' +
      '<div>Киллы: ориентир ' + lo + '–' + kGame + ', игровой максимум ' + kGame + ', потолок ' + kMax + '</div>' +
      '<div>Смерти: до ' + R + ' на игрока, игровой максимум ' + dGame + ', потолок ' + dMax + '</div>' +
      '<div>Ассисты: 0–' + (K || kGame) + ', обычно ' + Math.round((K || kGame) * 0.15) + '–' + Math.round((K || kGame) * 0.45) + '</div>' +
      '<div>K: введено ' + K + ' / потолок ' + kMax + ' (осталось ' + (kMax - K) + ')</div>' +
      '<div>D: введено ' + D + ' / потолок ' + dMax + ' · у соперника K = ' + oppK + ' (разница ' + (D - oppK > 0 ? '+' : '') + (D - oppK) + ')</div>' +
      '<div>A: введено ' + A + ' / лимит по киллам команды ' + K + '</div>';
    if (K > kMax) html += warn('Киллов команды больше потолка!', '#ef4444');
    if (D > dMax) html += warn('Смертей команды больше потолка!', '#ef4444');
    if (A > K) html += warn('Ассистов больше, чем киллов команды', '#eab308');
    if ((D || oppK) && Math.abs(D - oppK) > 2) html += warn('Сверься: у соперника K = ' + oppK + ', а у этой команды D = ' + D, '#eab308');
    out.innerHTML = html;

    mine.forEach(function (p) {
      var msg = '';
      if (p.d > R) msg += warn('Смертей (D) больше раундов (R)!', '#ef4444');
      if (p.k > R * no) msg += warn('Киллов больше теоретического максимума!', '#ef4444');
      if (p.a > Math.max(0, K - p.k)) msg += warn('A больше, чем киллы тиммейтов (' + Math.max(0, K - p.k) + ')', '#eab308');
      var el = p.row.querySelector('.bm-warn');
      if (!el) { el = document.createElement('div'); el.className = 'bm-warn'; el.style.fontSize = '11px'; p.row.appendChild(el); }
      if (el.innerHTML !== msg) el.innerHTML = msg;
    });
  }

  function update() {
    var score = window.BM.score(), sA = score[0], sB = score[1], R = sA + sB;
    if (!R) {
      R = parseInt(document.getElementById('bmRounds').value, 10) || 0;
      sA = Math.ceil(R / 2); sB = R - sA;
    }
    if (!R) {
      outA.innerHTML = outB.innerHTML = 'Укажите счёт карты или число раундов, чтобы увидеть лимиты.';
      return;
    }
    var a = read(boxA), b = read(boxB);
    side(outA, a, b, sA, sB, R);
    side(outB, b, a, sB, sA, R);
  }

  var timer;
  function later() { clearTimeout(timer); timer = setTimeout(update, 60); }
  document.addEventListener('input', function (e) {
    if (e.target.id === 'bmRounds') window.BM.recalc();
    later();
  });
  document.addEventListener('change', later);
  /* при открытии другого матча / новом матче сбрасываем «Раундов» от предыдущего */
  function resetRounds() {
    var r = document.getElementById('bmRounds');
    if (r && r.value !== '') {
      r.value = '';
      if (typeof window.BM.recalc === 'function') window.BM.recalc();
    }
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('.m-edit, #evAddMatchBtn')) resetRounds();
  });
  document.addEventListener('click', later);
  [boxA, boxB].forEach(function (box) { new MutationObserver(later).observe(box, { childList: true }); });
  update();
})();

/* Рейтинг команд 0–1000 pts и миграция v2 */
(function () {
  var anchor = document.getElementById('rankEditorList');
  if (!anchor || !window.BM) return;

  function ts(s) { var m = String(s || '').match(/(\d+)\.(\d+)\.(\d+)/); return m ? Date.UTC(m[3], m[2] - 1, m[1]) : 0; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function num(v) { return parseInt(v, 10) || 0; }

  function calc(data) {
    var matches = [], strength = {};
    data.events.forEach(function (ev) {
      if (ev.format === 'aim_1v1') return;
      (ev.matches || []).forEach(function (m) {
        if (m.status === 'finished') matches.push({ ev: ev, m: m, t: ts(m.date || ev.dateStart) });
      });
    });
    matches.sort(function (a, b) { return b.t - a.t; });

    function one(team) {
      var id = String(team.id), w = 0, l = 0, form = 0, i = 0, mapW = 0, mapN = 0, diff = 0;
      matches.forEach(function (x) {
        var m = x.m, isA = String(m.teamA) === id;
        if (!isA && String(m.teamB) !== id) return;
        var mine = num(isA ? m.scoreA : m.scoreB), their = num(isA ? m.scoreB : m.scoreA);
        var opp = String(isA ? m.teamB : m.teamA);
        if (mine > their) w++; else if (their > mine) l++;
        if (i < 10) {
          if (mine > their) form += Math.pow(0.85, i) * (1 + 0.35 * (strength[opp] || 0) + 0.15 * (mine - their) / (mine + their));
          i++;
        }
        (m.maps || []).forEach(function (mp) {
          var a = num(isA ? mp.scoreA : mp.scoreB), b = num(isA ? mp.scoreB : mp.scoreA);
          if (a + b === 0) return;
          mapN++; if (a > b) mapW++; diff += a - b;
        });
      });
      var full = (1 - Math.pow(0.85, 10)) / 0.15;
      var fForm = Math.round(clamp(form / (full * 1.5), 0, 1) * 250);

      var evPts = 0;
      data.events.forEach(function (ev) {
        if (ev.status !== 'finished' || ev.format === 'aim_1v1') return;
        var aw = ev.awards || {}, pts = 0;
        if (String(aw.win1) === id) pts = 300; else if (String(aw.win2) === id) pts = 190; else if (String(aw.win3) === id) pts = 120;
        pts += 15 * matches.filter(function (x) {
          var m = x.m;
          if (x.ev !== ev) return false;
          return (String(m.teamA) === id && num(m.scoreA) > num(m.scoreB)) || (String(m.teamB) === id && num(m.scoreB) > num(m.scoreA));
        }).length;
        var prize = parseFloat(String(ev.prize || '').replace(/[^\d.]/g, '')) || 0;
        var weight = clamp(0.4 + 0.6 * (ev.teams || []).length / 16 + 0.4 * prize / 10000, 0.4, 1.2);
        var age = Math.max(0, (Date.now() - (ts(ev.dateEnd || ev.dateStart) || Date.now())) / 864e5);
        evPts += pts * weight * Math.pow(0.5, age / 180);
      });
      var fEvents = Math.round(clamp(evPts, 0, 500));

      var maps = Math.min(1, mapN / 20) * 60 + (mapN ? mapW / mapN * 100 + (clamp(diff / mapN / 8, -1, 1) + 1) * 25 : 0) +
        Math.min(1, (data.roster[team.id] || 0) / 5) * 40;
      var fMaps = Math.round(clamp(maps, 0, 250));
      var bonus = Number(team.bonus) || 0;
      return Object.assign({}, team, { w: w, l: l, weeks: Number(team.weeks) || 0, bonus: bonus, breakdown: { form: fForm, events: fEvents, maps: fMaps },
        pts: Math.round(clamp(fForm + fEvents + fMaps + bonus, 0, 1000)) });
    }

    data.ranking.map(one).forEach(function (t) { strength[String(t.id)] = t.pts / 1000; });
    return data.ranking.map(function (t, i) { var r = one(t); r.prev_rank = i + 1; return r; })
      .sort(function (a, b) { return b.pts - a.pts || a.prev_rank - b.prev_rank; });
  }

  var box = document.createElement('div');
  box.className = 'adm-box';
  box.innerHTML = '<div class="adm-row" style="flex-wrap:wrap">' +
    '<button type="button" class="btn-primary" id="bmCalc">Пересчитать рейтинг автоматически из турниров и матчей</button>' +
    '<button type="button" class="btn-primary" id="bmSave" disabled>Сохранить рейтинг</button>' +
    '<button type="button" class="btn-default" id="bmMigrate">Миграция v2: пересобрать все профили, команды, турниры, матчи и рейтинг</button>' +
    '</div><div id="bmMsg"></div><div id="bmPreview" class="table-scroll"></div>';
  anchor.parentNode.insertBefore(box, anchor);

  var msg = box.querySelector('#bmMsg'), preview = box.querySelector('#bmPreview'), save = box.querySelector('#bmSave');
  var data = null, result = null, busy = false;
  function report(t) { msg.textContent = t; }

  function draw() {
    result = calc(data);
    preview.innerHTML = '<table><thead><tr><th>Новое</th><th>Было</th><th class="l">Команда</th><th>Старые pts</th><th>Новые pts</th><th>Form / Events / Maps</th><th>W-L</th><th>Бонус</th></tr></thead><tbody></tbody></table>';
    var body = preview.querySelector('tbody');
    result.forEach(function (t, i) {
      var old = data.ranking[t.prev_rank - 1], tr = document.createElement('tr');
      [i + 1, t.prev_rank, t.name, Number(old.pts) || 0, t.pts, t.breakdown.form + ' / ' + t.breakdown.events + ' / ' + t.breakdown.maps, t.w + '-' + t.l]
        .forEach(function (v, ci) { var td = document.createElement('td'); if (ci === 2) td.className = 'l'; td.textContent = v; tr.appendChild(td); });
      var input = document.createElement('input');
      input.type = 'number'; input.className = 'input'; input.style.width = '80px'; input.value = t.bonus;
      input.addEventListener('change', function () { old.bonus = Number(input.value) || 0; draw(); });
      var td = document.createElement('td'); td.appendChild(input); tr.appendChild(td);
      body.appendChild(tr);
    });
    save.disabled = false;
  }

  /* после пересборки обновляем состояние админки (списки игроков/команд, теги, флаги) без перезагрузки страницы */
  async function afterRebuild() {
    var note = '';
    try {
      if (window.BM && typeof window.BM.refresh === 'function') await window.BM.refresh();
      document.dispatchEvent(new CustomEvent('bm:refreshed'));
      note = ' Интерфейс админки обновлён.';
    } catch (e) {
      note = ' Интерфейс не обновился (' + e.message + '), перезагрузите страницу.';
    }
    data = null; result = null;
    preview.innerHTML = '';
    save.disabled = true;
    report(msg.textContent + note + ' Для нового предпросмотра нажмите «Пересчитать рейтинг…».');
  }

  async function run(task) {
    if (busy) return;
    busy = true;
    try { await task(); } catch (e) { report('Ошибка: ' + e.message); }
    busy = false;
  }
  box.querySelector('#bmCalc').addEventListener('click', function () {
    run(async function () { report('Загружаю данные…'); data = await window.BM.data(); draw(); report('Предпросмотр готов, ничего ещё не сохранено.'); });
  });
  save.addEventListener('click', function () {
    run(async function () { await window.BM.rebuildAll(result, report); await afterRebuild(); });
  });
  box.querySelector('#bmMigrate').addEventListener('click', function () {
    if (!confirm('Пересобрать все страницы одним коммитом?')) return;
    run(async function () { report('Считаю рейтинг…'); data = await window.BM.data(); await window.BM.rebuildAll(calc(data), report); await afterRebuild(); });
  });
})();
