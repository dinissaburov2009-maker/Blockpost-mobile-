(function () {
  var FLAGS = [
    ['ru', 'Россия'], ['ua', 'Украина'], ['by', 'Беларусь'], ['kz', 'Казахстан'],
    ['tr', 'Турция'], ['de', 'Германия'], ['eu', 'Европа'], ['us', 'США'],
    ['pl', 'Польша'], ['uz', 'Узбекистан'], ['az', 'Азербайджан'], ['am', 'Армения'],
    ['ge', 'Грузия'], ['md', 'Молдова'], ['tj', 'Таджикистан'], ['kg', 'Кыргызстан'],
    ['fi', 'Финляндия'], ['se', 'Швеция'], ['fr', 'Франция'], ['gb', 'Великобритания'],
    ['lv', 'Латвия'], ['lt', 'Литва'], ['ee', 'Эстония'], ['cz', 'Чехия']
  ];
  var FLAG_ALIAS = {
    'россия':'ru','рф':'ru','russia':'ru','украина':'ua','ukraine':'ua','беларусь':'by','белоруссия':'by','belarus':'by',
    'казахстан':'kz','kazakhstan':'kz','турция':'tr','turkey':'tr','германия':'de','germany':'de','европа':'eu','europe':'eu',
    'сша':'us','usa':'us','польша':'pl','poland':'pl','узбекистан':'uz','азербайджан':'az','армения':'am','грузия':'ge',
    'молдова':'md','таджикистан':'tj','кыргызстан':'kg','финляндия':'fi','швеция':'se','франция':'fr','великобритания':'gb',
    'латвия':'lv','литва':'lt','эстония':'ee','чехия':'cz'
  };
  var ROLE_INFO = {
    'Entry Fragger': ['entry', 'Первый номер атаки: открывает точку и делает первый фраг', 'M4 12h13M12 6l6 6-6 6'],
    'AWPer': ['awp', 'Основной снайпер команды', 'M12 5a7 7 0 100 14 7 7 0 000-14zM12 2v6M12 16v6M2 12h6M16 12h6'],
    'Lurker': ['lurker', 'Обход: контролирует фланги, режет ротации, заходит в спину', 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 10v4'],
    'Support': ['support', 'Поддержка: размен, гранаты, закрытие слабых зон', 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'],
    'IGL': ['igl', 'Капитан: тактика и коллы', 'M4 18h16M4 15L3 7l5 4 4-6 4 6 5-4-1 8z'],
    'Hybrid': ['hybrid', 'Универсал: второй снайпер и стрелок', 'M4 8h14l-3-3M20 16H6l3 3'],
    'Rifler': ['rifler', 'Универсальный стрелок', 'M3 9h18v3h-8l-2 6H7l2-6H3z']
  };
  var ROLES = Object.keys(ROLE_INFO);
  var SUBROLES = {
    'Опорник': 'Держит плент в защите до конца', 'Ротатор': 'Мид и быстрые перетяжки на помощь плентам',
    'Клатчер': 'Доигрывает ситуации 1vX', 'Плеймейкер': 'Агрессивные поджимы и инициатива',
    'Спейс-криэйтор': 'Отвлекает и создаёт пространство команде', 'Второй AWP': 'Вторая снайперка на двойных сетапах'
  };
  function normSubroles(v) {
    var list = Array.isArray(v) ? v : String(v || '').split(/[,;+\/]/);
    var out = [];
    list.forEach(function (x) {
      Object.keys(SUBROLES).forEach(function (s) {
        if (String(x).trim().toLowerCase() === s.toLowerCase() && out.indexOf(s) < 0) out.push(s);
      });
    });
    return out.slice(0, 2);
  }
  function subrolesHtml(p) {
    var l = normSubroles(p.subroles);
    return l.length ? '<span class="subroles">' + l.map(function (s) { return '<span class="subrole-chip" title="' + SUBROLES[s] + '">' + s + '</span>'; }).join('') + '</span>' : '';
  }
  function mountSubroles(box, selected) {
    var sel = normSubroles(selected);
    box.innerHTML = '<span style="font-size:11px;color:var(--dim)">Подроли (до 2):</span> ' + Object.keys(SUBROLES).map(function (s) {
      return '<label class="adm-check" title="' + SUBROLES[s] + '"><input type="checkbox" class="p-sub" value="' + s + '"' + (sel.indexOf(s) >= 0 ? ' checked' : '') + '/> ' + s + '</label>';
    }).join(' ');
    box.addEventListener('change', function (e) {
      if (box.querySelectorAll('.p-sub:checked').length > 2) e.target.checked = false;
    });
  }
  function readSubroles(box) {
    return Array.from(box.querySelectorAll('.p-sub:checked')).map(function (x) { return x.value; });
  }
  var MAPS = [
    { key: 'Bloxbomb', file: 'assets/maps/Bloxbomb.png' },
    { key: 'House', file: 'assets/maps/House.png' },
    { key: 'Bloxbase', file: 'assets/maps/Bloxbase.png' },
    { key: 'Old factory', file: 'assets/maps/Old_factory.png' },
    { key: 'Old city 2', file: 'assets/maps/Old_city_2.png' },
    { key: 'Sandstorm', file: 'assets/maps/sandshtorm.png' },
    { key: 'Bloxbomb 2', file: 'assets/maps/Bloxbomb_2.png' }
  ];
  var MAP_IMG = {};
  MAPS.forEach(function (m) { MAP_IMG[m.key.toLowerCase()] = m.file; });
  MAP_IMG['sandshtorm'] = 'assets/maps/sandshtorm.png';

  var H = function (u) { return 'hr' + 'ef="' + u + '"'; };
  var S = function (u) { return 'sr' + 'c="' + u + '"'; };
  var flagUrl = function (code) { return 'https://' + 'flagcdn.com/16x12/' + code + '.png'; };
  var esc = function (s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  var todayStr = function () {
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear();
  };
  var nowTimeStr = function () {
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getHours()) + ':' + p(d.getMinutes());
  };
  function parseRuDate(str) {
    var m = String(str || '').trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (!m) return 0;
    return new Date(parseInt(m[3], 10), parseInt(m[2], 10) - 1, parseInt(m[1], 10)).getTime();
  }
  function ruWeekday(str) {
    var ts = parseRuDate(str);
    if (!ts) return '';
    return ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][new Date(ts).getDay()];
  }
  function ruDayLabel(str) {
    var m = String(str || '').trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (!m) return str || 'Без даты';
    var months = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
    return parseInt(m[1], 10) + ' ' + (months[parseInt(m[2], 10) - 1] || m[2]);
  }

  function cleanRepo(v) {
    return String(v || '').trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/^\/+|\/+$/g, '');
  }
  function cleanToken(v) { return String(v || '').replace(/[\s\r\n]+/g, ''); }
  // Telegram: '@nick', 'nick', 't.me/nick', 'https://t.me/t.me/nick' -> 'https://t.me/nick'
  function normTgUrl(v) {
    var s = String(v || '').trim();
    if (!s) return '';
    var low = s.toLowerCase();
    if (/^https?:\/\//.test(low) && !/^https?:\/\/(www\.)?(t\.me|telegram\.me)\//.test(low)) return s;
    s = s.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
    while (/^(t\.me|telegram\.me)\//i.test(s)) s = s.replace(/^(t\.me|telegram\.me)\//i, '').replace(/^https?:\/\//i, '').replace(/^www\./i, '');
    s = s.replace(/^@+/, '').replace(/^\/+/, '');
    return s ? 'https://' + 't.me/' + s : '';
  }
  function normFlag(v, fallback) {
    var s = String(v || '').trim().toLowerCase();
    if (!s) return fallback || 'ru';
    if (FLAG_ALIAS[s]) return FLAG_ALIAS[s];
    if (/^[a-z]{2}$/.test(s)) return s;
    return fallback || 'ru';
  }
  function normRole(v) {
    var s = String(v || '').toLowerCase();
    if (s.includes('entry') || s.includes('энтри')) return 'Entry Fragger';
    if (s.includes('lurk') || s.includes('люрк')) return 'Lurker';
    if (s.includes('igl') || s.includes('капитан') || s.includes('cap')) return 'IGL';
    if (s.includes('awp') || s.includes('снайп') || s.includes('snip')) return 'AWPer';
    if (s.includes('sup') || s.includes('сап')) return 'Support';
    if (s.includes('hyb') || s.includes('гиб')) return 'Hybrid';
    return 'Rifler';
  }
  function fillFlags(sel, val) {
    sel.innerHTML = FLAGS.map(function (f) {
      return '<option value="' + f[0] + '"' + (f[0] === val ? ' selected' : '') + '>' + f[1] + ' (' + f[0].toUpperCase() + ')</option>';
    }).join('');
  }
  function setSelectFlag(sel, img, code) {
    code = normFlag(code, 'ru');
    if (!Array.from(sel.options).some(function (o) { return o.value === code; })) {
      var opt = document.createElement('option');
      opt.value = code; opt.textContent = code.toUpperCase();
      sel.appendChild(opt);
    }
    sel.value = code;
    img.src = flagUrl(code);
  }
  function flagFromSrc(src) {
    var m = String(src || '').match(/([a-z]{2})\.png/i);
    return m ? m[1].toLowerCase() : 'ru';
  }

  // --- Навигация по вкладкам ---
  document.querySelectorAll('#mainNav .tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('#mainNav .tab-btn').forEach(function (b) { b.classList.remove('active'); });
      document.querySelectorAll('.adm-pane').forEach(function (p) { p.classList.remove('active'); });
      btn.classList.add('active');
      document.getElementById('pane-' + btn.getAttribute('data-tab')).classList.add('active');
    });
  });
  document.querySelectorAll('[data-sub]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-sub]').forEach(function (b) { b.classList.remove('active'); });
      document.querySelectorAll('.adm-subpane').forEach(function (p) { p.classList.remove('active'); });
      btn.classList.add('active');
      document.getElementById('sub-' + btn.getAttribute('data-sub')).classList.add('active');
    });
  });
  document.querySelectorAll('[data-evtab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-evtab]').forEach(function (b) { b.classList.remove('active'); });
      document.querySelectorAll('.adm-evpane').forEach(function (p) { p.classList.remove('active'); });
      btn.classList.add('active');
      document.getElementById('evpane-' + btn.getAttribute('data-evtab')).classList.add('active');
    });
  });

  // --- Подключение GitHub ---
  var repoEl = document.getElementById('ghRepo');
  var branchEl = document.getElementById('ghBranch');
  var tokenEl = document.getElementById('ghToken');
  var badgeEl = document.getElementById('ghBadge');
  var ghSummaryEl = document.getElementById('ghSummary');
  var ghBoxEl = document.getElementById('ghSettingsBox');
  var testEl = document.getElementById('testStatus');
  var stEl = document.getElementById('pubStatus');
  var editLoadEl = document.getElementById('editLoadStatus');
  var editSaveEl = document.getElementById('editSaveStatus');
  var rankStEl = document.getElementById('rankStatus');

  document.getElementById('toggleGhBtn').addEventListener('click', function () {
    ghBoxEl.style.display = ghBoxEl.style.display === 'none' ? 'block' : 'none';
  });

  function setMsg(el, cls, html) { el.className = 'adm-status ' + cls; el.innerHTML = html; }

  function detectRepo() {
    if (location.hostname.endsWith('.github.io')) {
      var user = location.hostname.split('.')[0];
      var seg = location.pathname.split('/').filter(Boolean)[0] || '';
      if (seg && !seg.endsWith('.html')) return user + '/' + seg;
    }
    return '';
  }
  function getGhCreds() {
    var repo = cleanRepo(repoEl.value);
    var branch = branchEl.value.trim() || 'main';
    var token = cleanToken(tokenEl.value);
    repoEl.value = repo; tokenEl.value = token;
    return { repo: repo, branch: branch, token: token };
  }
  function updateBadge() {
    var r = cleanRepo(repoEl.value), t = cleanToken(tokenEl.value), b = branchEl.value.trim() || 'main';
    var ok = Boolean(r && t);
    badgeEl.textContent = ok ? 'Готово' : 'Не настроено';
    badgeEl.className = 'adm-badge' + (ok ? ' ok' : '');
    if (ok) {
      ghSummaryEl.innerHTML = 'Репозиторий: <b style="color:#fff">' + esc(r) + '</b> (' + esc(b) + ')';
      ghBoxEl.style.display = 'none';
    } else {
      ghSummaryEl.textContent = 'Укажите репозиторий и токен GitHub для работы с сайтом.';
      ghBoxEl.style.display = 'block';
    }
  }
  function loadGh() {
    var savedRepo = cleanRepo(localStorage.getItem('bp_gh_repo'));
    if (!savedRepo) savedRepo = detectRepo();
    repoEl.value = savedRepo;
    branchEl.value = localStorage.getItem('bp_gh_branch') || 'main';
    tokenEl.value = cleanToken(localStorage.getItem('bp_gh_token'));
    updateBadge();
  }
  document.getElementById('saveGhBtn').addEventListener('click', function () {
    var c = getGhCreds();
    localStorage.setItem('bp_gh_repo', c.repo);
    localStorage.setItem('bp_gh_branch', c.branch);
    localStorage.setItem('bp_gh_token', c.token);
    updateBadge();
    setMsg(testEl, 'ok', 'Настройки сохранены в браузере.');
  });

  // --- Base64, Image compression, GitHub API ---
  function b64ToUtf8(b64) {
    var bin = atob(b64.replace(/\s/g, ''));
    var bytes = Uint8Array.from(bin, function (c) { return c.charCodeAt(0); });
    return new TextDecoder().decode(bytes);
  }
  function fileToB64(file) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(r.result.split(',')[1]); };
      r.onerror = rej;
      r.readAsDataURL(file);
    });
  }
  function extOf(file) {
    var m = (file.name || '').match(/\.([a-zA-Z0-9]+)$/);
    return m ? m[1].toLowerCase() : 'jpg';
  }
  function compressImage(file, maxSide) {
    maxSide = maxSide || 512;
    return new Promise(function (resolve0) {
      var settled = false;
      var resolve = function (v) { if (settled) return; settled = true; resolve0(v); };
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(url);
        var w = img.width, h = img.height;
        if (w > maxSide || h > maxSide) {
          var k = maxSide / Math.max(w, h);
          w = Math.round(w * k); h = Math.round(h * k);
        }
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        var isPng = /png|webp/i.test(file.type || file.name);
        var mime = isPng ? 'image/png' : 'image/jpeg';
        var dataUrl = c.toDataURL(mime, 0.88);
        resolve({ b64: dataUrl.split(',')[1], ext: isPng ? 'png' : 'jpg' });
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        fileToB64(file).then(function (b64) { resolve({ b64: b64, ext: extOf(file) }); });
      };
      img.src = url;
      setTimeout(function () {
        if (!settled) fileToB64(file).then(function (b64) { resolve({ b64: b64, ext: extOf(file) }); });
      }, 20000);
    });
  }
  var ghBannerEl = document.getElementById('ghNetBanner'), ghBannerTimer = 0;
  function ghBanner(text, kind, autoHideMs) {
    if (!ghBannerEl) return;
    clearTimeout(ghBannerTimer);
    ghBannerEl.className = kind;
    ghBannerEl.textContent = text;
    if (autoHideMs) ghBannerTimer = setTimeout(function () { ghBannerEl.className = ''; }, autoHideMs);
  }
  function ghBannerHide() { if (ghBannerEl && ghBannerEl.className === 'wait') { clearTimeout(ghBannerTimer); ghBannerEl.className = ''; } }
  window.addEventListener('offline', function () {
    ghBanner('Связь потеряна: нет подключения к интернету. Пока она не вернётся, сохранение не пройдёт.', 'err');
  });
  window.addEventListener('online', function () { ghBanner('Связь восстановлена — можно повторить действие.', 'ok', 4000); });
  function ghSleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function ghApiError(msg) { var e = new Error(msg); e.ghApi = true; return e; }

  async function gh(repo, token, path, opt) {
    opt = opt || {};
    var method = opt.method || 'GET';
    var headers = { 'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json' };
    if (opt.body) headers['Content-Type'] = 'application/json';
    var timeoutMs = method === 'GET' ? 45000 : 90000, tries = 3, timedOut = false;
    for (var attempt = 1; attempt <= tries; attempt++) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        ghBanner('Связь потеряна: нет подключения к интернету. Пока она не вернётся, сохранение не пройдёт.', 'err');
        throw new Error('Связь потеряна: нет подключения к интернету. Проверьте Wi‑Fi или мобильную сеть и повторите. Данные в форме не потеряны, повторное сохранение безопасно.');
      }
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { timedOut = true; ctrl.abort(); }, timeoutMs) : 0;
      try {
        timedOut = false;
        var res = await fetch('https://' + 'api.github.com/repos/' + repo + path, {
          method: method, headers: headers, body: opt.body ? JSON.stringify(opt.body) : undefined, signal: ctrl ? ctrl.signal : undefined
        });
        if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < tries) {
          clearTimeout(timer);
          ghBanner('GitHub временно не отвечает, повторяю запрос (' + (attempt + 1) + ' из ' + tries + ')…', 'wait');
          await ghSleep(1500 * attempt);
          continue;
        }
        var data = {};
        try { data = await res.json(); } catch (e0) { data = {}; }
        clearTimeout(timer);
        if (!res.ok) throw ghApiError(data.message || ('GitHub API ' + res.status));
        ghBannerHide();
        return data;
      } catch (e) {
        clearTimeout(timer);
        if (e && e.ghApi) { ghBannerHide(); throw e; }
        if (attempt < tries) {
          ghBanner('Связь нестабильна, повторяю запрос (' + (attempt + 1) + ' из ' + tries + ')…', 'wait');
          await ghSleep(1500 * attempt);
          continue;
        }
      }
    }
    ghBanner(timedOut ? 'GitHub не отвечает — связь потеряна или слишком медленная.' : 'Не удалось связаться с GitHub — связь потеряна.', 'err', 8000);
    throw new Error((timedOut
      ? 'Нет ответа от GitHub за ' + Math.round(timeoutMs / 1000) + ' с (3 попытки). '
      : 'Не удалось связаться с GitHub (3 попытки). ') +
      'Связь потеряна или очень медленная — проверьте интернет и нажмите кнопку ещё раз. Данные в форме не потеряны, повторное сохранение безопасно.');
  }
  async function loadSnapshot(c) {
    var ref = await gh(c.repo, c.token, '/git/ref/heads/' + encodeURIComponent(c.branch));
    var headSha = ref.object.sha;
    var commit = await gh(c.repo, c.token, '/git/commits/' + headSha);
    var treeData = await gh(c.repo, c.token, '/git/trees/' + commit.tree.sha + '?recursive=1');
    var blobMap = {}, maxTid = 0, maxPid = 0, maxNid = 0, maxEid = 0, maxMid = 0;
    treeData.tree.forEach(function (item) {
      blobMap[item.path] = item.sha;
      var tm = item.path.match(/^src\/pages\/teams\/team-(\d+)\.html$/);
      if (tm) maxTid = Math.max(maxTid, parseInt(tm[1], 10));
      var pm = item.path.match(/^src\/pages\/players\/player-(\d+)\.html$/);
      if (pm) maxPid = Math.max(maxPid, parseInt(pm[1], 10));
      var nm = item.path.match(/^src\/pages\/news\/news_item-(\d+)\.html$/);
      if (nm) maxNid = Math.max(maxNid, parseInt(nm[1], 10));
      var em = item.path.match(/^src\/pages\/events\/event-(\d+)\.html$/);
      if (em) maxEid = Math.max(maxEid, parseInt(em[1], 10));
      var mm = item.path.match(/^src\/pages\/matches\/match-(\d+)\.html$/);
      if (mm) maxMid = Math.max(maxMid, parseInt(mm[1], 10));
    });
    return {
      headSha: headSha, baseTreeSha: commit.tree.sha, blobMap: blobMap,
      maxTid: maxTid, maxPid: maxPid, maxNid: maxNid, maxEid: maxEid, maxMid: maxMid
    };
  }
  async function readBlobText(c, snap, path) {
    var sha = snap.blobMap[path];
    if (!sha) return '';
    var b = await gh(c.repo, c.token, '/git/blobs/' + sha);
    return b64ToUtf8(b.content);
  }
  async function syncPlayersJson(c, snap, items) {
    var re = /^src\/pages\/players\/player-(\d+)\.html$/;
    var changed = items.filter(function (it) { return re.test(it.path) && (it.content || it.sha === null); });
    if (!changed.length) return;
    var path = 'data/players.json';
    var list = snap.blobMap[path] ? JSON.parse(await readBlobText(c, snap, path)) : [];
    var map = {};
    list.forEach(function (x) { map[x.id] = x; });
    var status = {};
    items.forEach(function (it) {
      var m = it.path.match(/team-(\d+)\.html$/);
      if (!m || !it.content) return;
      var t = parseTeamHtml(it.content, m[1]);
      t.mainIds.forEach(function (id) { status[id] = 'main'; });
      t.resIds.forEach(function (id) { status[id] = 'reserve'; });
    });
    changed.forEach(function (it) {
      var id = Number(it.path.match(re)[1]);
      if (it.sha === null) { delete map[id]; return; }
      var p = parsePlayerHtml(it.content, id), old = map[id] || {};
      var team = p.teamId ? teamById(p.teamId) : null;
      var tag = '';
      if (p.teamId) {
        tag = state.teamTags[String(p.teamId)] || (team ? teamTag(team) : '') ||
          (String(old.teamId) === String(p.teamId) ? (old.tag || '') : '');
      }
      map[id] = { id: id, nick: p.nick, flag: p.flag, role: p.role, cap: p.cap, subroles: p.subroles,
        teamId: p.teamId, tag: tag, avatar: p.avatarPath,
        status: p.teamId ? (status[id] || old.status || 'main') : 'free' };
    });
    items.push({ path: path, mode: '100644', type: 'blob',
      content: JSON.stringify(Object.keys(map).map(function (k) { return map[k]; }), null, 1) + '\n' });
  }

  // opts.teamTags — точные теги команд {teamId: tag}, введённые в админке (попадают в data/players.json)
  async function commitTree(c, snap, treeItems, message, opts) {
    if (opts && opts.teamTags) {
      Object.keys(opts.teamTags).forEach(function (tid) { if (opts.teamTags[tid]) state.teamTags[String(tid)] = String(opts.teamTags[tid]); });
    }
    await syncPlayersJson(c, snap, treeItems);
    var filtered = treeItems.filter(function (it) {
      return it.sha !== null || Boolean(snap.blobMap[it.path]);
    });
    var newTree = await gh(c.repo, c.token, '/git/trees', {
      method: 'POST', body: { base_tree: snap.baseTreeSha, tree: filtered }
    });
    var newCommit = await gh(c.repo, c.token, '/git/commits', {
      method: 'POST', body: { message: message, tree: newTree.sha, parents: [snap.headSha] }
    });
    await gh(c.repo, c.token, '/git/refs/heads/' + encodeURIComponent(c.branch), {
      method: 'PATCH', body: { sha: newCommit.sha }
    });
  }

  document.getElementById('testGhBtn').addEventListener('click', async function () {
    var c = getGhCreds();
    if (!c.repo || !c.token) return setMsg(testEl, 'err', 'Сначала впиши репозиторий и токен.');
    try {
      setMsg(testEl, 'wait', 'Проверяю доступ к репозиторию и ветке…');
      var rInfo = await gh(c.repo, c.token, '');
      await gh(c.repo, c.token, '/git/ref/heads/' + encodeURIComponent(c.branch));
      setMsg(testEl, 'ok', 'Связь отличная! Основная ветка: <b>' + esc(rInfo.default_branch || 'main') + '</b>.');
    } catch (e) {
      setMsg(testEl, 'err', 'Ошибка при проверке: <b>' + esc(e.message) + '</b>');
    }
  });

  // --- SVG и шаблоны игроков/команд ---
  var SVG_CROWN = '<svg aria-hidden="true" viewbox="0 0 24 24"><path d="M4 18h16l-1.4-8.2-4.1 2.8L12 6l-2.5 6.6-4.1-2.8L4 18Zm0 2h16v1.5H4V20Z" fill="currentColor"></path></svg>';
  var SVG_AWP = '<svg aria-hidden="true" viewbox="0 0 24 24"><circle cx="12" cy="12" fill="none" r="7.2" stroke="currentColor" stroke-width="1.8"></circle><path d="M12 1.6v4.2M12 18.2v4.2M1.6 12h4.2M18.2 12h4.2" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"></path><circle cx="12" cy="12" fill="currentColor" r="1.9"></circle></svg>';
  var SVG_SUP = '<svg aria-hidden="true" viewbox="0 0 24 24"><path d="M12 3 4.5 6v5.8c0 4.6 3.2 8.4 7.5 9.6 4.3-1.2 7.5-5 7.5-9.6V6L12 3Z" fill="none" stroke="currentColor" stroke-width="1.8"></path></svg>';
  var SVG_USER = '<svg fill="none" height="32" stroke="rgba(255,255,255,0.1)" stroke-width="2" viewbox="0 0 24 24" width="32"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>';
  var SVG_EYE = '<svg fill="none" height="13" stroke="currentColor" stroke-width="1.8" viewbox="0 0 24 24" width="13"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
  var SVG_TROPHY = '<svg fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewbox="0 0 24 24"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"></path></svg>';

  function roleBadge(p) {
    var name = normRole(p.role), r = ROLE_INFO[name];
    var cap = p.cap || p.captain;
    return '<span class="role-badge role-' + r[0] + '" title="' + r[1] + '"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="' + r[2] + '"/></svg>' + name + '</span>' +
      (cap ? '<span class="cap-crown" title="Капитан (IGL)">' + SVG_CROWN + '</span>' : '');
  }
  function flagImg(code) {
    return '<img class="flag" ' + S(flagUrl(code)) + ' style="width:16px;height:12px;vertical-align:middle;border-radius:2px;"/>';
  }
  function splitFront(txt) {
    var m = txt.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
    return m ? { front: '---\n' + m[1] + '\n---\n', body: m[2] } : { front: '', body: txt };
  }

  function parsePlayerHtml(rawText, pid) {
    var sp = splitFront(rawText);
    var doc = new DOMParser().parseFromString(sp.body, 'text/html');
    var first = doc.body.firstElementChild;
    var banHtml = (first && !first.classList.contains('pp-hero') && /забанен/i.test(first.textContent)) ? first.outerHTML + '\n' : '';
    var nameEl = doc.querySelector('.pp-name');
    var flagEl = doc.querySelector('.pp-name img.flag');
    var teamA = doc.querySelector('.pp-team');
    var avaImg = doc.querySelector('.pp-ava img.player-avatar');
    var chips = Array.from(doc.querySelectorAll('.pp-meta .pp-chip')).map(function (c) { return c.textContent.trim(); });
    var age = '', real = '', role = 'Rifler';
    chips = chips.filter(Boolean);
    chips.forEach(function (ch) {
      var am = ch.match(/^(\d+)\s*лет$/);
      if (am) age = am[1];
      else if (ROLES.some(function (r) { return r.toLowerCase() === ch.toLowerCase(); })) role = normRole(ch);
      else real = ch;
    });
    var tgA = doc.querySelector('.pp-socials a.is-tg');
    var ytA = doc.querySelector('.pp-socials a.is-yt');
    var fcA = doc.querySelector('.pp-socials a.is-faceit');
    var statsEl = doc.querySelector('.pp-stats');
    var viewsEl = doc.querySelector('.views-badge');
    var tailParts = [];
    Array.from(doc.body.children).forEach(function (el) {
      if (el === first && banHtml) return;
      if (el.classList.contains('pp-hero')) return;
      tailParts.push(el.outerHTML);
    });
    var tid = 0;
    if (teamA) {
      var tm = (teamA.getAttribute('hr' + 'ef') || '').match(/team-(\d+)\.html/);
      if (tm) tid = parseInt(tm[1], 10);
    }
    return {
      id: parseInt(pid, 10),
      nick: nameEl ? nameEl.textContent.trim() : ('Player' + pid),
      flag: flagEl ? flagFromSrc(flagEl.getAttribute('sr' + 'c')) : 'ru',
      role: role,
      captain: Boolean(doc.querySelector('.pp-hero .cap-crown, .pp-ava .is-captain')),
      cap: Boolean(doc.querySelector('.pp-hero .cap-crown, .pp-ava .is-captain')),
      subroles: normSubroles(Array.from(doc.querySelectorAll('.pp-hero .subrole-chip')).map(function (x) { return x.textContent; })),
      real: real,
      age: age,
      real_name: real,
      tg: tgA ? (tgA.getAttribute('hr' + 'ef') || '') : '',
      ytHtml: ytA ? ytA.outerHTML + '\n' : '',
      faceit: fcA ? (fcA.getAttribute('hr' + 'ef') || '') : '',
      avatarPath: avaImg ? (avaImg.getAttribute('sr' + 'c') || '') : '',
      views: viewsEl ? viewsEl.textContent.trim() : '0',
      statsHtml: statsEl ? statsEl.outerHTML : '',
      banHtml: banHtml,
      tailHtml: tailParts.join('\n'),
      teamId: tid
    };
  }

  function buildPlayerPage(p, teamOrNull) {
    var socials = '';
    var tgUrl = normTgUrl(p.tg);
    if (tgUrl) {
      socials += '<a class="sico is-tg" ' + H(tgUrl) + ' rel="noopener" target="_blank" title="Telegram"><img alt="Telegram" ' + S('assets/brand/telegram.svg') + '/></a>\n';
    }
    if (p.ytHtml) socials += p.ytHtml;
    if (p.faceit) socials += '<a class="sico is-faceit" ' + H(p.faceit) + ' rel="noopener" target="_blank" title="Профиль FACEIT"><img alt="FACEIT" ' + S('assets/brand/faceit.svg') + '/></a>\n';

    var ava = p.avatarPath
      ? '<img class="player-avatar" ' + S(p.avatarPath) + ' style="width:100px;height:100px"/>'
      : '<div class="player-avatar-empty" style="width:100px;height:100px;font-size:28px">' + esc(p.nick.slice(0, 2).toUpperCase()) + '</div>';
    var teamHtml = teamOrNull
      ? '<a class="pp-team" ' + H('team-' + teamOrNull.id + '.html') + '><img ' + S(teamOrNull.logo) + ' style="width:28px;height:28px;object-fit:contain;vertical-align:middle;border-radius:3px"/><span>' + esc(teamOrNull.name) + '</span></a>\n'
      : '<span class="pp-fa">Свободный агент</span>\n';

    var chips = '<span class="pp-chip" hidden>' + esc(p.role) + '</span>\n' + roleBadge(p) + subrolesHtml(p) + '\n';
    if (p.age) chips += '<span class="pp-chip">' + esc(p.age) + ' лет</span> ';
    if (p.real) chips += '<span class="pp-chip">' + esc(p.real) + '</span> ';

    var pst = null;
    try { pst = evAggPlayerStats(state.events || [])[String(p.id)] || null; } catch (e0) { pst = null; }
    var stats = p.statsHtml || '<div class="pp-stats">' + evPlayerStatsHtml(pst) + '</div>';
    var tail = String(p.tailHtml || '');
    var detail = tail.indexOf('pp-detail') >= 0 ? '' : playerDetailHtml(pst);
    // Блок .hl-stats «Показатели за всё время»: всегда после .pp-detail и перед формой/наградами
    if (tail.indexOf('hl-stats') < 0) {
      var hlHtml = playerHlHtml(pst);
      if (detail) detail += hlHtml;
      else {
        var dEnd = tail.indexOf('</details>');
        tail = dEnd >= 0 ? tail.slice(0, dEnd + 10) + '\n' + hlHtml + tail.slice(dEnd + 10) : hlHtml + tail;
      }
    }
    var views = '<span class="views-badge" title="Просмотры профиля">' + SVG_EYE + esc(p.views || '0') + '</span> ';
    var copyBtn = '<button class="share-btn is-copy" data-url="player-' + p.id + '.html" onclick="olCopyShare(this)" type="button"><span>Копировать ссылку</span></button>';

    return '---\n' +
      'og_url: https://' + 'open-league.online/?page=player&amp;id=' + p.id + '\n' +
      'active: \n---\n' + (p.banHtml || '') +
      '<div class="panel pp-hero">\n<span class="pp-socials">\n' + socials + '</span>\n' +
      '<div class="pp-ava">\n' + ava + '\n</div>\n' +
      '<div class="pp-main">\n' +
      '<div class="pp-name">\n' + flagImg(p.flag) + ' ' + esc(p.nick) + '</div>\n' +
      '<div class="pp-meta">\n' + teamHtml + chips + '</div>\n' + stats + '\n</div>\n' +
      '<div class="pp-share">\n' + views + '<div class="share-bar"><span class="share-cap">Поделиться</span>' + copyBtn + '</div>\n</div>\n' +
      '</div>\n' + detail + (tail ? tail + '\n' : '');
  }

  function parseTeamHtml(rawText, tid) {
    var sp = splitFront(rawText);
    var doc = new DOMParser().parseFromString(sp.body, 'text/html');
    var nameEl = doc.querySelector('.prof-name');
    var flagEl = doc.querySelector('.prof-name img.flag');
    var logoEl = doc.querySelector('.prof-logo img');
    var tgA = doc.querySelector('.tt-socials a.is-tg');
    var subEl = doc.querySelector('.prof-sub');
    var formEl = doc.querySelector('.team-form');
    var awardsEl = doc.querySelector('.team-awards');
    var viewsEl = doc.querySelector('.views-badge');

    var mainIds = [], resIds = [];
    doc.querySelectorAll('.roster-grid a.pcard').forEach(function (a) {
      var m = (a.getAttribute('hr' + 'ef') || '').match(/player-(\d+)\.html/);
      if (m) mainIds.push(m[1]);
    });
    doc.querySelectorAll('.bgrid a.bcard').forEach(function (a) {
      var m = (a.getAttribute('hr' + 'ef') || '').match(/player-(\d+)\.html/);
      if (m) resIds.push(m[1]);
    });
    var tailParts = [];
    Array.from(doc.body.children).forEach(function (el) {
      if (el.classList.contains('prof-hero')) return;
      if (el.querySelector('.roster-grid') || el.querySelector('.bgrid')) return;
      tailParts.push(el.outerHTML);
    });
    return {
      id: parseInt(tid, 10),
      name: nameEl ? nameEl.textContent.trim() : ('Team ' + tid),
      flag: flagEl ? flagFromSrc(flagEl.getAttribute('sr' + 'c')) : 'ru',
      logo: logoEl ? (logoEl.getAttribute('sr' + 'c') || '') : '',
      tg: tgA ? (tgA.getAttribute('hr' + 'ef') || '') : '',
      subHtml: subEl ? subEl.outerHTML : '',
      formHtml: formEl ? formEl.outerHTML : '<div class="team-form"><span class="team-form-cap">Форма</span></div>',
      awardsHtml: awardsEl ? awardsEl.outerHTML : '',
      views: viewsEl ? viewsEl.textContent.trim() : '0',
      tailHtml: tailParts.join('\n'),
      mainIds: mainIds,
      resIds: resIds
    };
  }

  function teamRankSub(tid) {
    var list = state.ranking || [];
    var i = list.findIndex(function (t) { return String(t.id) === String(tid); });
    if (i < 0) return '';
    var t = list[i], place = i + 1, prev = t.prev_rank, b = t.breakdown || {};
    var delta = prev === undefined ? '—' : !prev ? 'NEW' : prev > place ? '▲ +' + (prev - place) : prev < place ? '▼ -' + (place - prev) : '—';
    var w = Number(t.w) || 0, l = Number(t.l) || 0;
    var dot = '<span class="prof-dot">·</span>';
    return '<div class="prof-sub">\n<span>Ранг <b>#' + place + '</b> ' + delta + '</span>\n' + dot +
      '<span>Points <b>' + (Number(t.pts) || 0) + '</b></span>\n' + dot + '<span>Weeks ' + (Number(t.weeks) || 0) + '</span>\n' + dot +
      '<span style="color:var(--green)">' + w + 'W</span> – <span style="color:var(--red-hi)">' + l + 'L</span>\n' + dot +
      '<span>Winrate ' + (w + l ? Math.round(100 * w / (w + l)) : 0) + '%</span>\n' + dot +
      '<span>Form ' + (Number(b.form) || 0) + ' / Events ' + (Number(b.events) || 0) + ' / Maps ' + (Number(b.maps) || 0) + '</span>\n</div>';
  }

  function buildTeamPage(team, players) {
    var pAgg = {};
    try { pAgg = evAggPlayerStats(state.events || []); } catch (e) { pAgg = {}; }
    var main = players.filter(function (p) { return p.status === 'main'; });
    var res = players.filter(function (p) { return p.status === 'reserve'; });
    var tgHtml = '';
    var tgU = normTgUrl(team.tg);
    if (tgU) {
      tgHtml = '<a class="sico is-tg" ' + H(tgU) + ' rel="noopener" target="_blank" title="Telegram"><img alt="Telegram" ' + S('assets/brand/telegram.svg') + '/></a>\n';
    }

    var pcards = main.map(function (p) {
      var ava = p.avatarPath
        ? '<img class="pcard-avatar" ' + S(p.avatarPath) + '/>'
        : '<span class="pcard-avatar pcard-avatar--empty">' + esc(p.nick.slice(0, 2).toUpperCase()) + '</span>';
      return '<a class="pcard" ' + H('player-' + p.id + '.html') + '>\n<span class="pcard-line"></span>\n' +
        '<div class="pcard-top">\n<span class="pcard-avwrap">\n' + ava + '\n</span>\n</div>\n' +
        '<div class="pcard-name">' + flagImg(p.flag) + ' ' + esc(p.nick) + '</div>\n' +
        '<div class="pcard-role">' + roleBadge(p) + subrolesHtml(p) + '</div>\n' +
        '<div class="pcard-stats">\n<div class="pcard-stat"><b class="' + evRatingCls(pAgg[p.id] ? pAgg[p.id].rating : 0) + '">' + (pAgg[p.id] ? pAgg[p.id].rating : 0).toFixed(2) + '</b><span>Rating</span></div>\n' +
        '<div class="pcard-stat"><b>' + (pAgg[p.id] ? pAgg[p.id].kd : 0).toFixed(2) + '</b><span>K/D</span></div>\n<div class="pcard-stat"><b>' + (pAgg[p.id] ? pAgg[p.id].kast : 0).toFixed(1) + '%</b><span>KAST</span></div>\n</div>\n</a>\n';
    }).join('');

    var resHtml = '';
    if (res.length) {
      var bcards = res.map(function (p) {
        var bava = p.avatarPath ? '<img alt="" ' + S(p.avatarPath) + '/>' : esc(p.nick.slice(0, 2).toUpperCase());
        return '<a class="bcard" ' + H('player-' + p.id + '.html') + '>\n<span class="bcard-line"></span>\n' +
          '<span class="bavatar">' + bava + '</span>\n' +
          '<span class="binfo">\n<span class="bname">' + flagImg(p.flag) + ' ' + esc(p.nick) + '</span>\n' +
          '<span class="bmeta">' + roleBadge(p) + subrolesHtml(p) + (p.age ? ' ' + esc(p.age) + ' лет' : '') + '</span>\n</span>\n' +
          '<span class="bstats">\n<b class="' + evRatingCls(pAgg[p.id] ? pAgg[p.id].rating : 0) + '">' + (pAgg[p.id] ? pAgg[p.id].rating : 0).toFixed(2) + '</b>\n<span>Rating</span>\n</span>\n' +
          '<span class="bstats">\n<b>' + (pAgg[p.id] ? pAgg[p.id].kd : 0).toFixed(2) + '</b>\n<span>K/D</span>\n</span>\n' +
          '<span class="btag">Запас</span>\n</a>\n';
      }).join('');
      resHtml = '<div class="panel">\n<div class="panel-head panel-head--gold">\nЗапас\n' +
        '<span style="font-size:11px;font-weight:600;text-transform:none;color:var(--dim)">' + res.length + '</span>\n</div>\n' +
        '<div class="bgrid">\n' + bcards + '</div>\n</div>\n';
    }

    var sub = teamRankSub(team.id) || team.subHtml || '<div class="prof-sub">\n<span>Points <b style="color:#fff">0</b></span>\n<span class="prof-dot">·</span><span>Weeks 0</span>\n<span class="prof-dot">·</span><span style="color:var(--green)">0W</span>\n<span style="color:var(--dim)">–</span>\n<span style="color:var(--red-hi)">0L</span>\n</div>';
    var views = '<span class="views-badge" title="Просмотры профиля">' + SVG_EYE + esc(team.views || '0') + '</span>';

    return '---\n' +
      'og_url: https://' + 'open-league.online/?page=team&amp;id=' + team.id + '\n' +
      'active: \n---\n' +
      '<div class="panel prof-hero">\n<span class="tt-socials">\n' + tgHtml + '</span>\n' +
      '<div class="prof-logo"><img ' + S(team.logo) + ' style="width:100px;height:100px;object-fit:contain;vertical-align:middle;border-radius:3px"/></div>\n' +
      '<div class="prof-info">\n' +
      '<div class="prof-name">' + esc(team.name) + ' ' + flagImg(team.flag) + '</div>\n' + sub + '\n' +
      (team.formHtml || '<div class="team-form"><span class="team-form-cap">Форма</span></div>') + '\n' +
      (team.awardsHtml || '') +
      '<div style="margin-top:12px;padding:0">' + views + '<div class="share-bar"><span class="share-cap">Поделиться</span>' +
      '<button class="share-btn is-copy" data-url="team-' + team.id + '.html" onclick="olCopyShare(this)" type="button"><span>Копировать ссылку</span></button></div></div>\n' +
      '</div>\n</div>\n' +
      '<div class="panel">\n<div class="panel-head">Main Roster</div>\n<div class="roster-grid">\n' + pcards + '</div>\n</div>\n' +
      resHtml + (team.tailHtml ? team.tailHtml + '\n' : '');
  }

  // ---- Склонение и компонент пустого состояния (шаг 7b) ----
  function ruN(n, one, few, many) {
    var a = Math.abs(Number(n) || 0) % 100, b = a % 10;
    return (a > 10 && a < 20) ? many : (b > 1 && b < 5) ? few : (b === 1) ? one : many;
  }
  var ES_SVG = function (d) { return '<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" viewBox="0 0 24 24">' + d + '</svg>'; };
  var ES_ICO = {
    news: ES_SVG('<path d="M4 5h13v14H6a2 2 0 0 1-2-2V5Z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M8 9h5M8 12h5M8 15h3"/>'),
    events: ES_SVG('<path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4.5a2.5 2.5 0 0 0 2.5 4M17 6h2.5a2.5 2.5 0 0 1-2.5 4M12 14v4M8.5 20h7"/>'),
    matches: ES_SVG('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
    calendar: ES_SVG('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    teams: ES_SVG('<circle cx="9" cy="8" r="3.2"/><path d="M3 20v-1.5A4.5 4.5 0 0 1 7.5 14h3A4.5 4.5 0 0 1 15 18.5V20"/><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M18.5 14.4A4.5 4.5 0 0 1 21 18.5V20"/>'),
    live: ES_SVG('<circle cx="12" cy="12" r="2.4"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>')
  };
  function emptyState(icon, title, hint, cta) {
    return '<div class="empty-state">\n<div class="empty-state-ico">' + icon + '</div>\n<div class="empty-state-title">' + esc(title) + '</div>\n' +
      (hint ? '<div class="empty-state-sub">' + esc(hint) + '</div>\n' : '') +
      (cta ? '<a class="btn-primary empty-state-cta" ' + H(cta[0]) + '>' + esc(cta[1]) + '</a>\n' : '') + '</div>\n';
  }

  // ==================== СТРАНИЦА teams.html (Team Ranking, HLTV-style) ====================
  // Строки .rk-row (место, дельта, команда, pts, W-L, бары) + раскрывающийся ростер .team-roster.
  // Запасные стили лежат в @layer rk-fallback: любые правила из site.css сильнее них.
  var RK_MAX = { form: 250, events: 500, maps: 250 };
  var TEAMS_RK_CSS = '@layer rk-fallback{' +
    '.rk-cap{margin-left:8px;font-size:10px;font-weight:600;letter-spacing:.5px;color:var(--dim);text-transform:none}' +
    '.rk-head{display:grid;grid-template-columns:44px 44px 1fr 90px 70px 150px;align-items:center;gap:10px;padding:10px 14px;background:var(--surface);border-bottom:1px solid var(--border);font-size:11px;font-weight:700;color:var(--dim);text-transform:uppercase}' +
    '.rk-row{cursor:pointer;background:var(--surface-2);font-variant-numeric:tabular-nums;transition:background .15s}' +
    '.rk-row:hover,.rk-row[aria-expanded="true"]{background:var(--surface-3)}' +
    '.rk-pos{text-align:center}' +
    '.rk-delta{font-size:12px;font-weight:700;color:var(--dim)}.rk-delta.up{color:var(--green)}.rk-delta.down{color:var(--red-hi)}.rk-delta.new{color:var(--cyan)}' +
    '.rk-team{display:flex;align-items:center;gap:10px;min-width:0}' +
    '.rk-logo{width:36px;height:36px;object-fit:contain;border-radius:3px;flex-shrink:0}' +
    '.rk-logo--empty{display:inline-flex;align-items:center;justify-content:center;background:var(--surface-3);color:var(--dim);font-size:12px;font-weight:800}' +
    '.rk-name{min-width:0;font-size:16px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.rk-pts b{display:block;font-size:16px;color:var(--red-hi)}.rk-pts span,.rk-wl span{display:block;font-size:10px;font-weight:600;color:var(--dim)}' +
    '.rk-wl{font-size:13px;font-weight:700;color:var(--dim)}.rk-wl .w{color:var(--green)}.rk-wl .l{color:var(--red-hi)}' +
    '.hltv-player-role{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px;padding:6px 6px 0}' +
    '.hltv-player-rating{display:flex;flex-direction:column;align-items:center;padding:6px 0 8px}' +
    '.hltv-player-rating b{font-size:15px;font-weight:800;color:#fff}.hltv-player-rating b.is-good{color:var(--green)}.hltv-player-rating b.is-mid{color:var(--gold)}.hltv-player-rating b.is-low{color:var(--red-hi)}' +
    '.hltv-player-rating span{font-size:10px;color:var(--dim);text-transform:uppercase}' +
    '.rk-team-link{grid-column:1/-1;justify-self:end;font-size:12px;font-weight:700;color:var(--red-hi);text-decoration:none}' +
    '@media(max-width:860px){.rk-head{display:none}}' +
    '}';
  var TEAMS_TOGGLE_JS = 'function toggleRoster(id){var row=document.getElementById(\'roster-\'+id);if(!row)return;var open=row.classList.contains(\'active\');' +
    'document.querySelectorAll(\'.team-roster\').forEach(function(el){el.classList.remove(\'active\')});' +
    'document.querySelectorAll(\'.rk-row\').forEach(function(el){el.setAttribute(\'aria-expanded\',\'false\')});' +
    'if(!open){row.classList.add(\'active\');var hd=row.previousElementSibling;if(hd)hd.setAttribute(\'aria-expanded\',\'true\')}}';

  function rkNum(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function rkDelta(place, prev) {
    if (prev === undefined || prev === null || prev === '') return { cls: 'same', txt: '—' };
    var p = Number(prev);
    if (isNaN(p)) return { cls: 'same', txt: '—' };
    if (!p) return { cls: 'new', txt: 'NEW' };
    if (p > place) return { cls: 'up', txt: '▲ +' + (p - place) };
    if (p < place) return { cls: 'down', txt: '▼ -' + (place - p) };
    return { cls: 'same', txt: '—' };
  }
  function rkBlockId(bl) {
    var id = bl.getAttribute('data-team-id');
    if (id) return id;
    var hd = bl.querySelector('.team-header, .rk-row');
    var m = hd && (hd.getAttribute('onclick') || '').match(/toggleRoster\((\d+)\)/);
    return m ? m[1] : '';
  }
  function parseTeamPointsMap(teamsHtml) {
    var map = {};
    var doc = new DOMParser().parseFromString(teamsHtml || '', 'text/html');
    doc.querySelectorAll('.team-list .team-block').forEach(function (bl) {
      var id = rkBlockId(bl);
      if (!id) return;
      var dp = bl.getAttribute('data-pts');
      if (dp !== null && dp !== '') { map[id] = String(parseInt(dp, 10) || 0); return; }
      var hd = bl.querySelector('.team-header');
      var ptsDiv = hd && hd.children[2];
      var pm = ptsDiv && ptsDiv.textContent.trim().match(/^(\d+)/);
      map[id] = pm ? pm[1] : '0';
    });
    return map;
  }

  // Карточка игрока в раскрытом ростере: флаг, ник, роль + подроли, Rating
  function rkPlayerCard(p, agg) {
    var photo = p.avatarPath
      ? '<div class="hltv-player-photo" style="background-image: url(\'' + p.avatarPath + '\');"></div>'
      : '<div class="hltv-player-photo">' + SVG_USER + '</div>';
    var a = agg && agg[p.id];
    var rt = a && a.matches ? '<b class="' + evRatingCls(a.rating) + '">' + a.rating.toFixed(2) + '</b>' : '<b>—</b>';
    return '<a class="hltv-player-card" ' + H('player-' + p.id + '.html') + '>\n' + photo + '\n' +
      '<div class="hltv-player-info">\n' + flagImg(p.flag) + ' <span>' + esc(p.nick) + '</span>\n</div>\n' +
      (p.role ? '<div class="hltv-player-role">' + roleBadge(p) + subrolesHtml(p) + '</div>\n' : '') +
      '<div class="hltv-player-rating">' + rt + '<span>Rating</span></div>\n</a>\n';
  }

  // team — запись рейтинга ({id, name, flag, logo, pts, prev_rank, w, l, breakdown}); недостающие поля = 0
  function buildTeamsListBlock(team, rank, mainPlayers, pts, cardsHtml, agg) {
    var nm = String(team.name || '').trim() || ('Команда ' + team.id);
    var b = team.breakdown || {}, w = rkNum(team.w), l = rkNum(team.l), d = rkDelta(rank, team.prev_rank);
    var wr = w + l ? Math.round(100 * w / (w + l)) : 0;
    var shown = Math.round(rkNum(pts));
    function bar(cls, v, max, cap) {
      var pc = Math.max(0, Math.min(100, Math.round(100 * rkNum(v) / max)));
      return '<span class="rk-bar' + (cls ? ' ' + cls : '') + '" data-s="' + cap + ' ' + Math.round(rkNum(v)) + '" title="' + cap + ' ' + Math.round(rkNum(v)) + ' / ' + max + '"><i style="width:' + pc + '%"></i></span>';
    }
    var logo = team.logo
      ? '<img class="rk-logo" ' + S(team.logo) + ' alt=""/>'
      : '<span class="rk-logo rk-logo--empty">' + esc(nm.slice(0, 2).toUpperCase()) + '</span>';
    var cards = cardsHtml !== undefined && cardsHtml !== null
      ? cardsHtml
      : (mainPlayers || []).map(function (p) { return rkPlayerCard(p, agg); }).join('');
    return '<div class="team-block" data-team-id="' + team.id + '" data-pts="' + shown + '">\n' +
      '<div class="rk-row' + (rank <= 3 ? ' top-' + rank : '') + '" onclick="toggleRoster(' + team.id + ')" ' +
      'onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();toggleRoster(' + team.id + ')}" role="button" tabindex="0" aria-expanded="false">\n' +
      '<div class="rk-pos">#' + rank + '</div>\n' +
      '<div class="rk-delta ' + d.cls + '">' + d.txt + '</div>\n' +
      '<div class="rk-team">' + flagImg(team.flag) + ' ' + logo + ' <span class="rk-name">' + esc(nm) + '</span></div>\n' +
      '<div class="rk-pts"><b>' + shown + '</b><span>pts / 1000</span></div>\n' +
      '<div class="rk-wl"><b class="w">' + w + '</b>–<b class="l">' + l + '</b><span>' + wr + '%</span></div>\n' +
      '<div class="rk-bars">' + bar('', b.form, RK_MAX.form, 'Form') + bar('events', b.events, RK_MAX.events, 'Events') + bar('maps', b.maps, RK_MAX.maps, 'Maps') + '</div>\n' +
      '</div>\n' +
      '<div class="team-roster" id="roster-' + team.id + '">\n' + cards +
      '<a class="rk-team-link" ' + H('team-' + team.id + '.html') + '>Профиль команды →</a>\n</div>\n</div>\n';
  }

  function rebuildTeamsHtml(oldTeamsHtml, ranking, overrideMap, ptsOverrideMap) {
    var doc = new DOMParser().parseFromString(oldTeamsHtml || '', 'text/html');
    var oldCards = {};
    doc.querySelectorAll('.team-list .team-block').forEach(function (bl) {
      var id = rkBlockId(bl);
      if (!id) return;
      oldCards[id] = Array.from(bl.querySelectorAll('.team-roster .hltv-player-card')).map(function (a) { return a.outerHTML + '\n'; }).join('');
    });
    var curPts = parseTeamPointsMap(oldTeamsHtml || '');
    var agg = {};
    if (overrideMap) { try { agg = evAggPlayerStats(state.events || []); } catch (e) { agg = {}; } }
    var listHtml = (ranking || []).map(function (t, i) {
      var rank = i + 1, pts;
      if (ptsOverrideMap && ptsOverrideMap[t.id] !== undefined) pts = ptsOverrideMap[t.id];
      else if (overrideMap && overrideMap[t.id] && overrideMap[t.id].pts !== undefined) pts = overrideMap[t.id].pts;
      else if (t.pts !== undefined && t.pts !== null && t.pts !== '') pts = t.pts;
      else pts = curPts[t.id] !== undefined ? curPts[t.id] : '0';
      if (overrideMap && overrideMap[t.id]) return buildTeamsListBlock(t, rank, overrideMap[t.id].main, pts, null, agg);
      return buildTeamsListBlock(t, rank, [], pts, oldCards[t.id] !== undefined ? oldCards[t.id] : '', agg);
    }).join('');
    var sp = splitFront(oldTeamsHtml || '');
    var front = sp.front || ('---\nog_url: https://' + 'open-league.online/?page=teams\nactive: teams.html\n---\n');
    var head = '<div class="rk-head"><span>#</span><span></span><span>Team</span><span>Points</span><span>W-L</span><span>Form · Events · Maps</span></div>\n';
    return front +
      '<style>' + TEAMS_RK_CSS + '</style>\n' +
      '<div class="panel rk-panel">\n<div class="panel-head">Team Ranking<span class="rk-cap">0–1000 pts · форма, турниры, карты</span></div>\n' +
      (listHtml ? head + '<div class="team-list rk-list">\n' + listHtml + '</div>\n' : emptyState(ES_ICO.teams, 'Команд пока нет', 'Рейтинг появится после добавления команд в админке.')) +
      '</div>\n<script>\n' + TEAMS_TOGGLE_JS + '\n</' + 'script>\n';
  }

  // compare.html больше не содержит <select>: список игроков для сравнения берётся из data/players.json
  // (обновляется в syncPlayersJson) и подставляется в {{players_json}} при сборке tools/build.py.
  // Функция оставлена для совместимости и возвращает файл без изменений.
  function updateCompareHtml(oldCmpHtml) {
    return oldCmpHtml;
  }

  function guessTagByTeamId(tid, teamName, allPlayers) {
    var prefix = '';
    for (var pid in allPlayers) {
      var m = (allPlayers[pid] || '').match(/\(([^)]+)\)$/);
      if (m) prefix = m[1];
    }
    return teamName.replace(/[^A-Za-zА-Яа-я0-9]/g, '').slice(0, 4).toUpperCase() || ('T' + tid);
  }

  // ==================== ГЛОБАЛЬНОЕ СОСТОЯНИЕ ====================
  var state = {
    snap: null, ranking: [], transfers: [], news: [], events: [],
    teamsHtml: '', cmpHtml: '', allPlayers: {}, playerFlags: {}, playerTeam: {}, teamTags: {}, teamPts: {}, currentTeam: null
  };

  // ==================== БАЗА ИГРОКОВ (data/players.json) ====================
  // Заполняет state.allPlayers ("Ник (TAG)"), state.playerFlags, state.playerTeam и state.teamTags.
  function applyPlayersIndex(list, reset) {
    if (reset) { state.allPlayers = {}; state.playerFlags = {}; state.playerTeam = {}; }
    (Array.isArray(list) ? list : []).forEach(function (p) {
      if (!p || p.id === undefined || p.id === null || p.id === '') return;
      var pid = String(p.id), nick = String(p.nick || '').trim() || ('Player' + pid);
      var tid = p.teamId ? String(p.teamId) : '';
      var tag = String(p.tag || '').trim();
      if (tid && tag) state.teamTags[tid] = tag;
      state.allPlayers[pid] = nick + (tag && tid ? ' (' + tag + ')' : '');
      if (p.flag) state.playerFlags[pid] = String(p.flag).toLowerCase();
      if (tid) state.playerTeam[pid] = tid; else delete state.playerTeam[pid];
    });
  }
  // Фоллбэк: игроки из разобранных player-*.html ({pid: parsePlayerHtml(...)}); тег — по команде
  function applyParsedPlayers(parsed, onlyMissing) {
    Object.keys(parsed || {}).forEach(function (pid) {
      var p = parsed[pid];
      if (!p || (onlyMissing && state.allPlayers[String(pid)])) return;
      var tid = p.teamId ? String(p.teamId) : '';
      var team = tid ? teamById(tid) : null;
      var tag = tid ? (state.teamTags[tid] || (team ? teamTag(team) : '')) : '';
      state.allPlayers[String(pid)] = p.nick + (tag ? ' (' + tag + ')' : '');
      state.playerFlags[String(pid)] = p.flag || 'ru';
      if (tid) state.playerTeam[String(pid)] = tid; else delete state.playerTeam[String(pid)];
    });
  }
  function parsePlayersJsonText(txt) {
    try { var v = JSON.parse(txt || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  var removedPlayers = [];
  var deletedPlayers = [];

  function refreshQueueBar() {
    var bar = document.getElementById('eQueueBar');
    var txt = document.getElementById('eQueueText');
    var parts = [];
    if (removedPlayers.length) parts.push('В свободные агенты: <b>' + removedPlayers.length + '</b>');
    if (deletedPlayers.length) parts.push('На полное удаление: <b>' + deletedPlayers.length + '</b>');
    if (parts.length) {
      txt.innerHTML = 'Подготовлено к сохранению — ' + parts.join(' · ') + '. Нажмите «Сохранить изменения команды».';
      bar.style.display = 'flex';
    } else {
      bar.style.display = 'none';
    }
  }

  function createPlayerCard(container, d, isEditMode) {
    d = d || {};
    var div = document.createElement('div');
    div.className = 'adm-player' + (d.status === 'reserve' ? ' is-res' : '');
    if (d.id) div.setAttribute('data-pid', d.id);

    var avaHtml = d.avatarPath ? '<img class="adm-ava-mini" alt="" ' + S(d.avatarPath) + '/>' : '';
    var btnsHtml = (isEditMode && d.id)
      ? '<button type="button" class="btn-default p-rem-fa" style="padding:4px 10px;font-size:11px">В FA</button>' +
        '<button type="button" class="btn-danger p-rem-del" style="padding:4px 10px;font-size:11px">Удалить с сайта</button>'
      : '<button type="button" class="btn-danger p-rem-fa" style="padding:4px 10px;font-size:11px">Убрать</button>';

    div.innerHTML =
      '<div class="adm-player-top">' +
        '<div class="adm-row"><span class="adm-player-title">Игрок</span>' +
        (d.id ? '<span style="font-size:10px;color:var(--dim)">ID: ' + d.id + '</span>' : '<span style="font-size:10px;color:#4ade80">Новый</span>') +
        '</div>' +
        '<div class="adm-row">' + btnsHtml + '</div>' +
      '</div>' +
      '<div class="adm-grid">' +
        '<div class="adm-field"><label>Ник *</label><input type="text" class="input p-nick" placeholder="Ник игрока"/></div>' +
        '<div class="adm-field"><label>Флаг</label><div class="adm-flag-wrap"><img class="p-fimg" alt="" ' + S(flagUrl('ru')) + '/><select class="input p-flag"></select></div></div>' +
        '<div class="adm-field"><label>Роль</label><select class="input p-role">' + ROLES.map(function (r) { return '<option value="' + r + '">' + r + '</option>'; }).join('') + '</select></div>' +
        '<div class="adm-field"><label>Состав</label><select class="input p-status"><option value="main">Основа (Main)</option><option value="reserve">Запас (Bench)</option></select></div>' +
        '<div class="adm-field"><label>Возраст</label><input type="number" class="input p-age" placeholder="18"/></div>' +
        '<div class="adm-field"><label>Настоящее имя</label><input type="text" class="input p-real" placeholder="Максим"/></div>' +
        '<div class="adm-field"><label>Telegram</label><input type="text" class="input p-tg" placeholder="@username"/></div>' +
        '<div class="adm-field"><label>FACEIT</label><input type="text" class="input p-faceit" placeholder="Ссылка FACEIT"/></div>' +
      '</div>' +
      '<div class="adm-row p-subs" style="margin-top:10px;flex-wrap:wrap"></div>' +
      '<div class="adm-row" style="margin-top:10px;justify-content:space-between">' +
        '<label class="adm-check"><input type="checkbox" class="p-cap"/> Капитан (корона IGL)</label>' +
        '<div class="adm-row">' + avaHtml + '<span style="font-size:11px;color:var(--dim)">Аватарка:</span><input type="file" accept="image/*" class="p-ava" style="margin:0;border:0;padding:0;background:transparent;width:auto"/></div>' +
      '</div>';

    var fSel = div.querySelector('.p-flag'), fImg = div.querySelector('.p-fimg');
    fillFlags(fSel, 'ru'); setSelectFlag(fSel, fImg, d.flag || 'ru');
    fSel.addEventListener('change', function () { fImg.src = flagUrl(fSel.value); });

    var roleSel = div.querySelector('.p-role'), capChk = div.querySelector('.p-cap');
    var role = d.role ? normRole(d.role) : 'Rifler';
    roleSel.value = role;
    capChk.checked = Boolean(d.captain || d.igl || role === 'IGL' || String(d.role || '').toLowerCase().includes('igl'));
    roleSel.addEventListener('change', function () { if (roleSel.value === 'IGL') capChk.checked = true; });

    mountSubroles(div.querySelector('.p-subs'), d.subroles);

    var stSel = div.querySelector('.p-status');
    stSel.value = (String(d.status || '').toLowerCase().match(/res|bench|запас/) ? 'reserve' : 'main');
    stSel.addEventListener('change', function () { div.classList.toggle('is-res', stSel.value === 'reserve'); });

    div.querySelector('.p-nick').value = d.nick || '';
    div.querySelector('.p-age').value = d.age || '';
    div.querySelector('.p-real').value = d.real_name || d.real || '';
    div.querySelector('.p-tg').value = d.tg || d.telegram || '';
    div.querySelector('.p-faceit').value = d.faceit || '';
    div._meta = d;

    div.querySelector('.p-rem-fa').addEventListener('click', function () {
      if (isEditMode && d.id && d.origStatus) {
        removedPlayers.push({ id: d.id, nick: div.querySelector('.p-nick').value.trim() || d.nick, meta: d });
        refreshQueueBar();
      }
      div.remove(); renumberBox(container);
    });
    var delBtn = div.querySelector('.p-rem-del');
    if (delBtn) {
      delBtn.addEventListener('click', function () {
        if (!confirm('Полностью удалить игрока «' + (div.querySelector('.p-nick').value || d.nick) + '» с сайта?')) return;
        deletedPlayers.push({ id: d.id, nick: div.querySelector('.p-nick').value.trim() || d.nick, meta: d });
        refreshQueueBar();
        div.remove(); renumberBox(container);
      });
    }
    container.appendChild(div);
    renumberBox(container);
  }
  function renumberBox(container) {
    container.querySelectorAll('.adm-player-title').forEach(function (el, i) { el.textContent = 'Игрок #' + (i + 1); });
  }

  // --- Парсер текстового списка игроков ---
  function parseSimpleTxt(txt) {
    var out = { players: [] };
    txt.split(/\r?\n/).forEach(function (line) {
      line = line.trim(); if (!line) return;
      var m;
      if ((m = line.match(/^(?:команда|название|team)\s*:\s*(.+)$/i))) out.name = m[1].trim();
      else if ((m = line.match(/^(?:тег|tag)\s*:\s*(.+)$/i))) out.tag = m[1].trim();
      else if ((m = line.match(/^(?:флаг|страна|flag)\s*:\s*(.+)$/i))) out.flag = m[1].trim();
      else if ((m = line.match(/^(?:tg|telegram|тг)\s*:\s*(.+)$/i))) out.tg = m[1].trim();
      else if (/^[-*•]/.test(line) || line.includes('|') || line.length < 40) {
        var cleanLine = line.replace(/^[-*•\d.)]+\s*/, '');
        if (!cleanLine || /:/.test(cleanLine) && !cleanLine.includes('t.me/') && !cleanLine.includes('http') && !cleanLine.includes('|')) return;
        var parts = cleanLine.split('|').map(function (x) { return x.trim(); });
        if (!parts[0]) return;
        var p = { nick: parts[0], flag: '', role: 'Rifler', status: 'main', captain: false };
        parts.slice(1).forEach(function (tok) {
          var low = tok.toLowerCase(); if (!tok) return;
          if (/^\d{2}$/.test(tok)) p.age = tok;
          else if (tok.startsWith('@') || low.includes('t.me/')) p.tg = tok;
          else if (low.includes('faceit')) p.faceit = tok;
          else if (/запас|bench|reserve/.test(low)) p.status = 'reserve';
          else if (/основа|main/.test(low)) p.status = 'main';
          else if (/igl|капитан|cap/.test(low)) { p.captain = true; if (p.role === 'Rifler') p.role = 'IGL'; }
          else if (normSubroles(tok).length) p.subroles = normSubroles((p.subroles || []).concat(normSubroles(tok)));
          else if (/entry|энтри|lurk|люрк|awp|снайп|sup|сап|hyb|гиб|rifl|рифл/.test(low)) p.role = normRole(tok);
          else if (FLAG_ALIAS[low] || /^[a-z]{2}$/i.test(tok)) p.flag = normFlag(tok);
          else p.real_name = tok;
        });
        out.players.push(p);
      }
    });
    return out;
  }
  function parseRosterInput(raw) {
    var clean = raw.trim().replace(/^```(?:json|txt)?\s*/i, '').replace(/\s*```$/, '').trim();
    var data;
    try { data = JSON.parse(clean); } catch (e) { data = parseSimpleTxt(clean); }
    if (Array.isArray(data)) data = { players: data };
    return data;
  }

  // ==================== СИНХРОНИЗАЦИЯ ДАННЫХ САЙТА ====================
  var editSel = document.getElementById('editTeamSelect');
  var inviteSel = document.getElementById('eInviteSelect');

  function populateGlobalSelects() {
    var teamOpts = '<option value="">— выберите команду —</option>' + state.ranking.map(function (t, i) {
      return '<option value="' + t.id + '">#' + (i + 1) + ' ' + esc(t.name) + '</option>';
    }).join('');
    var curEdit = editSel.value;
    editSel.innerHTML = teamOpts;
    if (curEdit) editSel.value = curEdit;

    var playerOpts = '<option value="">— выберите игрока —</option>' + Object.keys(state.allPlayers).sort(function (a, b) {
      return state.allPlayers[a].toLowerCase().localeCompare(state.allPlayers[b].toLowerCase());
    }).map(function (id) {
      return '<option value="' + id + '">' + esc(state.allPlayers[id]) + ' (#' + id + ')</option>';
    }).join('');
    inviteSel.innerHTML = playerOpts;
    document.getElementById('trPlayerSelect').innerHTML = playerOpts;
    document.getElementById('evMvp').innerHTML = '<option value="">— нет —</option>' + playerOpts.replace('<option value="">— выберите игрока —</option>', '');

    var trFrom = document.getElementById('trFrom');
    var trTo = document.getElementById('trTo');
    var teamsListOpts = state.ranking.map(function (t) {
      return '<option value="team:' + t.id + '">' + esc(t.name) + '</option>';
    }).join('');
    trFrom.innerHTML = '<option value="icon:free_agent">Свободный агент (Free Agent)</option><option value="icon:bench">Запас (Bench)</option>' + teamsListOpts;
    trTo.innerHTML = teamsListOpts + '<option value="icon:bench">В запас (текущая команда)</option><option value="icon:free_agent">Свободный агент (Free Agent)</option>';
    updateTrDestVis();

    var winOpts = '<option value="">— не выбрано —</option>' + state.ranking.map(function (t) {
      return '<option value="' + t.id + '">' + esc(t.name) + '</option>';
    }).join('');
    document.getElementById('evWin1').innerHTML = winOpts;
    document.getElementById('evWin2').innerHTML = winOpts;
    document.getElementById('evWin3').innerHTML = winOpts;
    document.getElementById('mTeamA').innerHTML = winOpts.replace('— не выбрано —', '— выберите —');
    document.getElementById('mTeamB').innerHTML = winOpts.replace('— не выбрано —', '— выберите —');
  }

  async function syncSiteData() {
    var c = getGhCreds();
    if (!c.repo || !c.token) return setMsg(testEl, 'err', 'Сначала впиши репозиторий и токен.');
    try {
      setMsg(testEl, 'wait', 'Загружаю команды, трансферы, новости и турниры…');
      var snap = await loadSnapshot(c);
      var rTxt = await readBlobText(c, snap, 'data/ranking.json');
      var trTxt = await readBlobText(c, snap, 'data/transfers.json');
      var nTxt = await readBlobText(c, snap, 'data/news.json');
      var eTxt = await readBlobText(c, snap, 'data/events.json');
      var tTxt = await readBlobText(c, snap, 'src/pages/main/teams.html');
      var pjTxt = await readBlobText(c, snap, 'data/players.json');

      state.snap = snap;
      state.ranking = JSON.parse(rTxt || '[]');
      state.transfers = JSON.parse(trTxt || '[]');
      state.news = JSON.parse(nTxt || '[]');
      state.events = JSON.parse(eTxt || '[]');
      state.teamsHtml = tTxt;
      state.teamPts = parseTeamPointsMap(tTxt);

      // Игроки: data/players.json -> (фоллбэк) старые <select> в compare.html -> (фоллбэк) player-*.html
      state.allPlayers = {}; state.playerFlags = {}; state.playerTeam = {}; state.teamTags = {};
      applyPlayersIndex(parsePlayersJsonText(pjTxt), true);
      if (!Object.keys(state.allPlayers).length) {
        var cTxt = await readBlobText(c, snap, 'src/pages/main/compare.html');
        state.cmpHtml = cTxt;
        var cdoc = new DOMParser().parseFromString(cTxt || '', 'text/html');
        cdoc.querySelectorAll('select[name="a"] option').forEach(function (o) {
          if (o.value) state.allPlayers[o.value] = o.textContent.trim();
        });
      }
      var pPaths = Object.keys(snap.blobMap).filter(function (x) { return /^src\/pages\/players\/player-\d+\.html$/.test(x); });
      var missing = pPaths.filter(function (x) { return !state.allPlayers[x.match(/player-(\d+)\.html$/)[1]]; });
      if (missing.length && (!Object.keys(state.allPlayers).length || missing.length <= 40)) {
        setMsg(testEl, 'wait', 'База игроков неполная — читаю профили игроков (' + missing.length + ')…');
        var rawP = await evReadMany(c, snap, missing), parsedP = {};
        missing.forEach(function (path) {
          var pid = path.match(/player-(\d+)\.html$/)[1];
          if (rawP[path]) parsedP[pid] = parsePlayerHtml(rawP[path], pid);
        });
        applyParsedPlayers(parsedP, true);
      }

      populateGlobalSelects();
      renderRankEditor();
      renderTransEditor();
      renderNewsList();
      renderEventsList();

      setMsg(testEl, 'ok',
        'Загружено: команд — <b>' + state.ranking.length + '</b>, игроков — <b>' + Object.keys(state.allPlayers).length +
        '</b>, новостей — <b>' + state.news.length + '</b>, турниров — <b>' + state.events.length + '</b>.');
      return true;
    } catch (e) {
      setMsg(testEl, 'err', 'Ошибка загрузки: ' + esc(e.message));
      return false;
    }
  }
  document.getElementById('syncBtn').addEventListener('click', syncSiteData);

  // ==================== ВКЛАДКА 1: РЕДАКТИРОВАНИЕ И СОЗДАНИЕ КОМАНД ====================
  var eFlag = document.getElementById('eFlag'), eFlagImg = document.getElementById('eFlagImg');
  fillFlags(eFlag, 'ru');
  eFlag.addEventListener('change', function () { eFlagImg.src = flagUrl(eFlag.value); });

  var eLogoInput = document.getElementById('eLogoFile'), eLogoPrev = document.getElementById('eLogoPrev');
  eLogoInput.addEventListener('change', function () {
    var f = eLogoInput.files[0]; if (!f) return;
    var r = new FileReader(); r.onload = function () { eLogoPrev.innerHTML = '<img alt="" ' + S(r.result) + '/>'; };
    r.readAsDataURL(f);
  });

  async function loadTeamForEdit(tid) {
    if (!tid || !state.snap) { document.getElementById('editArea').style.display = 'none'; return; }
    var c = getGhCreds();
    try {
      setMsg(editLoadEl, 'wait', 'Загружаю состав команды…');
      var rawTeam = await readBlobText(c, state.snap, 'src/pages/teams/team-' + tid + '.html');
      var team = parseTeamHtml(rawTeam, tid);
      var allIds = team.mainIds.concat(team.resIds);
      var loadedPlayers = await Promise.all(allIds.map(async function (pid) {
        var rawP = await readBlobText(c, state.snap, 'src/pages/players/player-' + pid + '.html');
        var p = parsePlayerHtml(rawP, pid);
        var st = team.resIds.indexOf(pid) >= 0 ? 'reserve' : 'main';
        p.status = st; p.origStatus = st;
        return p;
      }));

      var guessedTag = state.teamTags[String(tid)] || '';
      for (var i = 0; !guessedTag && i < loadedPlayers.length; i++) {
        var lbl = state.allPlayers[loadedPlayers[i].id] || '';
        var m = lbl.match(/\(([^)]+)\)$/);
        if (m) { guessedTag = m[1]; break; }
      }
      if (!guessedTag) guessedTag = team.name.replace(/[^A-Za-zА-Яа-я0-9]/g, '').slice(0, 4).toUpperCase();

      state.currentTeam = team;
      removedPlayers = []; deletedPlayers = [];
      refreshQueueBar();

      document.getElementById('editTeamIdLbl').textContent = 'team-' + team.id + '.html';
      document.getElementById('eName').value = team.name;
      document.getElementById('eTag').value = guessedTag;
      setSelectFlag(eFlag, eFlagImg, team.flag);
      document.getElementById('eTg').value = team.tg;
      eLogoInput.value = '';
      eLogoPrev.innerHTML = team.logo ? '<img alt="" ' + S(team.logo) + '/>' : 'Лого';

      var eList = document.getElementById('ePlayersList');
      eList.innerHTML = '';
      loadedPlayers.forEach(function (p) { createPlayerCard(eList, p, true); });

      document.getElementById('editArea').style.display = 'block';
      editLoadEl.className = 'adm-status';
    } catch (e) {
      setMsg(editLoadEl, 'err', 'Ошибка загрузки команды: ' + esc(e.message));
    }
  }
  editSel.addEventListener('change', function () { loadTeamForEdit(editSel.value); });
  document.getElementById('reloadTeamBtn').addEventListener('click', async function () {
    await syncSiteData();
    if (state.currentTeam) { editSel.value = String(state.currentTeam.id); await loadTeamForEdit(state.currentTeam.id); }
  });

  document.getElementById('eAddNewBtn').addEventListener('click', function () {
    createPlayerCard(document.getElementById('ePlayersList'), { flag: eFlag.value }, true);
  });

  // Массовые кнопки состава
  function queueAllCurrent(mode) {
    var eList = document.getElementById('ePlayersList');
    var cards = Array.from(eList.querySelectorAll('.adm-player'));
    if (!cards.length) return;
    cards.forEach(function (el) {
      var d = el._meta || {};
      if (d.id && d.origStatus) {
        var entry = { id: d.id, nick: el.querySelector('.p-nick').value.trim() || d.nick, meta: d };
        if (mode === 'del') deletedPlayers.push(entry);
        else removedPlayers.push(entry);
      }
      el.remove();
    });
    refreshQueueBar();
  }
  document.getElementById('eClearFaBtn').addEventListener('click', function () {
    if (!document.getElementById('ePlayersList').children.length) return;
    if (!confirm('Убрать весь текущий состав в свободные агенты? (Вы ещё сможете построить новый состав до нажатия «Сохранить»)')) return;
    queueAllCurrent('fa');
  });
  document.getElementById('eClearDelBtn').addEventListener('click', function () {
    if (!document.getElementById('ePlayersList').children.length) return;
    if (!confirm('ВНИМАНИЕ: удалить всех текущих игроков команды с сайта навсегда?')) return;
    if (!confirm('Точно удалить их профили (player-*.html) и убрать из Compare?')) return;
    queueAllCurrent('del');
  });
  document.getElementById('eUndoQueueBtn').addEventListener('click', function () {
    var eList = document.getElementById('ePlayersList');
    removedPlayers.concat(deletedPlayers).forEach(function (item) {
      if (!eList.querySelector('[data-pid="' + item.id + '"]')) createPlayerCard(eList, item.meta, true);
    });
    removedPlayers = []; deletedPlayers = [];
    refreshQueueBar();
  });

  // Построение состава с нуля из текста/файла
  var eImportBox = document.getElementById('eImportBox');
  document.getElementById('eToggleImportBtn').addEventListener('click', function () {
    eImportBox.style.display = eImportBox.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('eImportFile').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    var r = new FileReader(); r.onload = function () { document.getElementById('eImportText').value = r.result; };
    r.readAsText(f, 'utf-8');
  });
  document.getElementById('eCopyPromptBtn').addEventListener('click', function () {
    var p = 'Сформируй состав в формате (каждый игрок с новой строки):\n'
      + '- Ник | Роль | Капитан | Подроли | флаг | возраст | имя | @tg\n'
      + 'Роль (одна из): Entry Fragger, AWPer, Lurker, Support, IGL, Hybrid, Rifler.\n'
      + 'Капитан: слово "Капитан" только у капитана (IGL тоже считается капитаном).\n'
      + 'Подроли (необязательно, не больше двух): Опорник, Ротатор, Клатчер, Плеймейкер, Спейс-криэйтор, Второй AWP.\n'
      + 'Флаг: ru/kz/ua/by/tr. Запас: слово "запас". Поля после ника можно ставить в любом порядке.\n'
      + 'Пример: - Span1x | AWPer | Капитан | Клатчер | Второй AWP | ru | 19 | Иван | @ivan\n'
      + 'Вот данные:\n';
    navigator.clipboard.writeText(p).then(function () {
      var msg = document.getElementById('eImportMsg');
      msg.textContent = 'Промпт скопирован!'; msg.style.color = '#4ade80';
    });
  });
  function applyRosterFromImport(mode) {
    var raw = document.getElementById('eImportText').value;
    var msg = document.getElementById('eImportMsg');
    var data = parseRosterInput(raw);
    if (!data || !Array.isArray(data.players) || !data.players.length) {
      msg.textContent = 'Не найдено ни одного игрока в тексте.'; msg.style.color = '#f87171'; return;
    }
    if (mode === 'fa') queueAllCurrent('fa');
    else if (mode === 'del') {
      if (!confirm('Прежние игроки будут полностью удалены с сайта при сохранении. Продолжить?')) return;
      queueAllCurrent('del');
    }
    var eList = document.getElementById('ePlayersList');
    var defFlag = eFlag.value || 'ru';
    data.players.forEach(function (p) { if (!p.flag) p.flag = defFlag; createPlayerCard(eList, p, true); });
    msg.textContent = 'Загружено игроков: ' + data.players.length + '. Не забудьте нажать «Сохранить изменения команды».';
    msg.style.color = '#4ade80';
  }
  document.getElementById('eImportReplaceFaBtn').addEventListener('click', function () { applyRosterFromImport('fa'); });
  document.getElementById('eImportReplaceDelBtn').addEventListener('click', function () { applyRosterFromImport('del'); });
  document.getElementById('eImportAppendBtn').addEventListener('click', function () { applyRosterFromImport('append'); });

  document.getElementById('eInviteBtn').addEventListener('click', async function () {
    var pid = inviteSel.value;
    if (!pid || !state.currentTeam) return;
    var eList = document.getElementById('ePlayersList');
    if (eList.querySelector('[data-pid="' + pid + '"]')) return setMsg(editSaveEl, 'err', 'Этот игрок уже есть в составе.');
    var c = getGhCreds();
    try {
      setMsg(editSaveEl, 'wait', 'Загружаю профиль игрока #' + pid + '…');
      var rawP = await readBlobText(c, state.snap, 'src/pages/players/player-' + pid + '.html');
      var p = parsePlayerHtml(rawP, pid);
      p.status = document.getElementById('eInviteStatus').value;
      if (p.teamId && p.teamId !== state.currentTeam.id) {
        var oldT = state.ranking.find(function (x) { return x.id === p.teamId; });
        p.fromTeamId = p.teamId; p.fromTeamName = oldT ? oldT.name : ('team-' + p.teamId); p.fromTeamLogo = oldT ? oldT.logo : '';
      }
      createPlayerCard(eList, p, true);
      editSaveEl.className = 'adm-status';
    } catch (e) { setMsg(editSaveEl, 'err', 'Ошибка загрузки игрока: ' + esc(e.message)); }
  });

  document.getElementById('saveTeamBtn').addEventListener('click', async function () {
    if (!state.currentTeam) return;
    var c = getGhCreds();
    var name = document.getElementById('eName').value.trim();
    var tag = document.getElementById('eTag').value.trim();
    if (!name || !tag) return setMsg(editSaveEl, 'err', 'Укажите название и тег команды.');

    var logTr = document.getElementById('eLogTransfers').checked;
    var cards = Array.from(document.getElementById('ePlayersList').querySelectorAll('.adm-player'));
    if (!cards.length && !confirm('В списке 0 игроков. Сохранить команду с пустым составом?')) return;

    try {
      setMsg(editSaveEl, 'wait', 'Синхронизирую с GitHub…');
      var snap = await loadSnapshot(c);
      var ranking = JSON.parse((await readBlobText(c, snap, 'data/ranking.json')) || '[]');
      var transfers = JSON.parse((await readBlobText(c, snap, 'data/transfers.json')) || '[]');
      var teamsHtml = await readBlobText(c, snap, 'src/pages/main/teams.html');
      var ptsMap = parseTeamPointsMap(teamsHtml);

      var tid = state.currentTeam.id, ts = Date.now(), treeItems = [];
      state.teamTags[String(tid)] = tag;
      var logoPath = state.currentTeam.logo, newLogo = eLogoInput.files[0];
      if (newLogo) {
        var compLogo = await compressImage(newLogo, 512);
        logoPath = 'uploads/teams/team-' + tid + '-' + ts + '.' + compLogo.ext;
        var lb = await gh(c.repo, c.token, '/git/blobs', { method: 'POST', body: { content: compLogo.b64, encoding: 'base64' } });
        treeItems.push({ path: logoPath, mode: '100644', type: 'blob', sha: lb.sha });
      }
      var team = Object.assign({}, state.currentTeam, { name: name, tag: tag, flag: eFlag.value, logo: logoPath, tg: document.getElementById('eTg').value.trim() });

      var nextPid = snap.maxPid, finalPlayers = [], touchedOtherTeams = {}, today = todayStr();

      setMsg(editSaveEl, 'wait', 'Обрабатываю игроков…');
      for (var i = 0; i < cards.length; i++) {
        var el = cards[i], meta = el._meta || {}, nick = el.querySelector('.p-nick').value.trim();
        if (!nick) continue;
        var pid = meta.id ? meta.id : ++nextPid, avaPath = meta.avatarPath || '';
        var avaFile = el.querySelector('.p-ava').files[0];
        if (avaFile) {
          var ca = await compressImage(avaFile, 512);
          avaPath = 'uploads/players/p-' + pid + '-' + ts + '.' + ca.ext;
          var ab = await gh(c.repo, c.token, '/git/blobs', { method: 'POST', body: { content: ca.b64, encoding: 'base64' } });
          treeItems.push({ path: avaPath, mode: '100644', type: 'blob', sha: ab.sha });
        }
        var p = {
          id: pid, nick: nick, flag: el.querySelector('.p-flag').value, role: el.querySelector('.p-role').value,
          status: el.querySelector('.p-status').value, age: el.querySelector('.p-age').value.trim(),
          real: el.querySelector('.p-real').value.trim(), tg: el.querySelector('.p-tg').value.trim(),
          faceit: el.querySelector('.p-faceit').value.trim(), cap: el.querySelector('.p-cap').checked, subroles: readSubroles(el),
          avatarPath: avaPath, ytHtml: meta.ytHtml || '', views: meta.views || '0',
          statsHtml: meta.statsHtml || '', banHtml: meta.banHtml || '', tailHtml: meta.tailHtml || ''
        };
        finalPlayers.push(p);
        treeItems.push({ path: 'src/pages/players/player-' + pid + '.html', mode: '100644', type: 'blob', content: buildPlayerPage(p, team) });

        if (meta.fromTeamId) {
          touchedOtherTeams[meta.fromTeamId] = touchedOtherTeams[meta.fromTeamId] || [];
          touchedOtherTeams[meta.fromTeamId].push(String(pid));
        }
        if (logTr) {
          if (!meta.id) transfers.unshift({ player_id: pid, nick: nick, date: today, from: { icon: 'free_agent' }, to: { team: team.name, logo: team.logo } });
          else if (meta.fromTeamId) transfers.unshift({ player_id: pid, nick: nick, date: today, from: { team: meta.fromTeamName, logo: meta.fromTeamLogo }, to: { team: team.name, logo: team.logo } });
          else if (!meta.origStatus) transfers.unshift({ player_id: pid, nick: nick, date: today, from: { icon: 'free_agent' }, to: { team: team.name, logo: team.logo } });
          else if (meta.origStatus === 'main' && p.status === 'reserve') transfers.unshift({ player_id: pid, nick: nick, date: today, from: { team: team.name, logo: team.logo }, to: { icon: 'bench' } });
          else if (meta.origStatus === 'reserve' && p.status === 'main') transfers.unshift({ player_id: pid, nick: nick, date: today, from: { icon: 'bench' }, to: { team: team.name, logo: team.logo } });
        }
      }

      for (var r = 0; r < removedPlayers.length; r++) {
        var rp = removedPlayers[r];
        var pm = Object.assign({}, rp.meta, { id: rp.id, nick: rp.nick, real: rp.meta.real_name || rp.meta.real || '' });
        treeItems.push({ path: 'src/pages/players/player-' + rp.id + '.html', mode: '100644', type: 'blob', content: buildPlayerPage(pm, null) });
        if (logTr) transfers.unshift({ player_id: parseInt(rp.id, 10), nick: rp.nick, date: today, from: { team: team.name, logo: team.logo }, to: { icon: 'free_agent' } });
      }
      for (var d = 0; d < deletedPlayers.length; d++) {
        var dp = deletedPlayers[d];
        treeItems.push({ path: 'src/pages/players/player-' + dp.id + '.html', mode: '100644', type: 'blob', sha: null });
      }

      var overrideMap = {};
      overrideMap[tid] = { main: finalPlayers.filter(function (p) { return p.status === 'main'; }), pts: ptsMap[tid] || '0' };

      for (var otherTid in touchedOtherTeams) {
        var remSet = touchedOtherTeams[otherTid];
        var rawOT = await readBlobText(c, snap, 'src/pages/teams/team-' + otherTid + '.html');
        var ot = parseTeamHtml(rawOT, otherTid);
        var otIds = ot.mainIds.concat(ot.resIds).filter(function (id) { return remSet.indexOf(String(id)) < 0; });
        var otPlayers = await Promise.all(otIds.map(async function (pid) {
          var rawP = await readBlobText(c, snap, 'src/pages/players/player-' + pid + '.html');
          var pp = parsePlayerHtml(rawP, pid);
          pp.status = ot.resIds.indexOf(pid) >= 0 ? 'reserve' : 'main';
          return pp;
        }));
        treeItems.push({ path: 'src/pages/teams/team-' + otherTid + '.html', mode: '100644', type: 'blob', content: buildTeamPage(ot, otPlayers) });
        overrideMap[otherTid] = { main: otPlayers.filter(function (p) { return p.status === 'main'; }), pts: ptsMap[otherTid] || '0' };
      }

      ranking = ranking.map(function (rt) { return rt.id === tid ? Object.assign({}, rt, { id: tid, name: team.name, flag: team.flag, logo: team.logo }) : rt; });
      treeItems.push(
        { path: 'src/pages/teams/team-' + tid + '.html', mode: '100644', type: 'blob', content: buildTeamPage(team, finalPlayers) },
        { path: 'data/ranking.json', mode: '100644', type: 'blob', content: '[\n' + ranking.map(function (x) { return ' ' + JSON.stringify(x); }).join(',\n') + '\n]\n' },
        { path: 'data/transfers.json', mode: '100644', type: 'blob', content: JSON.stringify(transfers, null, 1) + '\n' },
        { path: 'src/pages/main/teams.html', mode: '100644', type: 'blob', content: rebuildTeamsHtml(teamsHtml, ranking, overrideMap, null) }
      );

      setMsg(editSaveEl, 'wait', 'Сохраняю коммит в GitHub…');
      var saveTags = {}; saveTags[tid] = tag;
      await commitTree(c, snap, treeItems, 'Update team: ' + team.name, { teamTags: saveTags });
      removedPlayers = []; deletedPlayers = []; refreshQueueBar();
      setMsg(editSaveEl, 'ok', 'Команда <b>' + esc(team.name) + '</b> сохранена! Сайт обновится через 1–2 минуты.');
      await syncSiteData();
      editSel.value = String(tid);
      await loadTeamForEdit(tid);
    } catch (e) {
      setMsg(editSaveEl, 'err', 'Ошибка сохранения: ' + esc(e.message));
    }
  });

  document.getElementById('deleteTeamBtn').addEventListener('click', async function () {
    if (!state.currentTeam) return;
    if (!confirm('Удалить команду "' + state.currentTeam.name + '"? Все её игроки станут свободными агентами.')) return;
    var c = getGhCreds(), tid = state.currentTeam.id;
    try {
      setMsg(editSaveEl, 'wait', 'Удаляю команду…');
      var snap = await loadSnapshot(c);
      var ranking = JSON.parse((await readBlobText(c, snap, 'data/ranking.json')) || '[]').filter(function (x) { return x.id !== tid; });
      var teamsHtml = await readBlobText(c, snap, 'src/pages/main/teams.html');
      var allIds = state.currentTeam.mainIds.concat(state.currentTeam.resIds);
      var treeItems = [{ path: 'src/pages/teams/team-' + tid + '.html', mode: '100644', type: 'blob', sha: null }];
      for (var i = 0; i < allIds.length; i++) {
        var pid = allIds[i];
        var rawP = await readBlobText(c, snap, 'src/pages/players/player-' + pid + '.html');
        if (!rawP) continue;
        var p = parsePlayerHtml(rawP, pid); p.real = p.real_name;
        treeItems.push({ path: 'src/pages/players/player-' + pid + '.html', mode: '100644', type: 'blob', content: buildPlayerPage(p, null) });
      }
      treeItems.push(
        { path: 'data/ranking.json', mode: '100644', type: 'blob', content: '[\n' + ranking.map(function (x) { return ' ' + JSON.stringify(x); }).join(',\n') + '\n]\n' },
        { path: 'src/pages/main/teams.html', mode: '100644', type: 'blob', content: rebuildTeamsHtml(teamsHtml, ranking, null, null) }
      );
      await commitTree(c, snap, treeItems, 'Delete team: ' + state.currentTeam.name);
      delete state.teamTags[String(tid)];
      document.getElementById('editArea').style.display = 'none';
      state.currentTeam = null;
      setMsg(editSaveEl, 'ok', 'Команда удалена, игроки переведены в свободные агенты.');
      await syncSiteData();
    } catch (e) { setMsg(editSaveEl, 'err', 'Ошибка удаления: ' + esc(e.message)); }
  });

  // --- Создание команды ---
  var tFlag = document.getElementById('tFlag'), tFlagImg = document.getElementById('tFlagImg');
  fillFlags(tFlag, 'ru');
  tFlag.addEventListener('change', function () { tFlagImg.src = flagUrl(tFlag.value); });
  var logoInput = document.getElementById('tLogoFile'), logoPrev = document.getElementById('tLogoPrev');
  logoInput.addEventListener('change', function () {
    var f = logoInput.files[0]; if (!f) return;
    var r = new FileReader(); r.onload = function () { logoPrev.innerHTML = '<img alt="" ' + S(r.result) + '/>'; };
    r.readAsDataURL(f);
  });

  var playersBox = document.getElementById('playersList');
  document.getElementById('addPlayerBtn').addEventListener('click', function () { createPlayerCard(playersBox, {}, false); });
  ['IGL', 'AWPer', 'Rifler', 'Rifler', 'Rifler'].forEach(function (rl) { createPlayerCard(playersBox, { role: rl }, false); });

  var importMsg = document.getElementById('importMsg'), importTa = document.getElementById('importText');
  function applyImported(raw) {
    var data = parseRosterInput(raw);
    if (!data || (!data.name && !(data.players && data.players.length))) {
      importMsg.textContent = 'Не удалось распознать данные.'; importMsg.style.color = '#f87171'; return;
    }
    var teamFlag = normFlag(data.flag, 'ru');
    if (data.name) document.getElementById('tName').value = data.name;
    if (data.tag) document.getElementById('tTag').value = data.tag;
    setSelectFlag(tFlag, tFlagImg, teamFlag);
    document.getElementById('tTg').value = data.tg || data.telegram || '';
    if (Array.isArray(data.players) && data.players.length) {
      playersBox.innerHTML = '';
      data.players.forEach(function (p) { if (!p.flag) p.flag = teamFlag; createPlayerCard(playersBox, p, false); });
    }
    importMsg.textContent = 'Форма заполнена! Прикрепи логотип и нажми «Создать команду».'; importMsg.style.color = '#4ade80';
  }
  document.getElementById('importFile').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    var r = new FileReader(); r.onload = function () { importTa.value = r.result; applyImported(r.result); };
    r.readAsText(f, 'utf-8');
  });
  document.getElementById('parseTextBtn').addEventListener('click', function () { applyImported(importTa.value); });

  var SAMPLE_JSON = {
    name: 'Example Team', tag: 'EXT', flag: 'ru', tg: 'https://t.me/example',
    players: [
      { nick: 'Player1', flag: 'ru', role: 'IGL', captain: true, subroles: ['Плеймейкер'], status: 'main', age: '19', real_name: 'Иван', tg: '@p1', faceit: '' },
      { nick: 'Player2', flag: 'ru', role: 'AWPer', captain: false, subroles: ['Клатчер'], status: 'main', age: '18', real_name: '', tg: '', faceit: '' },
      { nick: 'Player3', flag: 'kz', role: 'Entry Fragger', captain: false, subroles: ['Спейс-криэйтор'], status: 'main', age: '20', real_name: '', tg: '', faceit: '' },
      { nick: 'Player4', flag: 'ru', role: 'Lurker', captain: false, subroles: ['Ротатор'], status: 'main', age: '', real_name: '', tg: '', faceit: '' },
      { nick: 'Player5', flag: 'ua', role: 'Support', captain: false, subroles: ['Опорник'], status: 'main', age: '', real_name: '', tg: '', faceit: '' },
      { nick: 'Player6', flag: 'by', role: 'Hybrid', captain: false, subroles: ['Второй AWP'], status: 'reserve', age: '', real_name: '', tg: '', faceit: '' },
      { nick: 'Player7', flag: 'ru', role: 'Rifler', captain: false, subroles: [], status: 'reserve', age: '', real_name: '', tg: '', faceit: '' }
    ]
  };
  document.getElementById('dlSampleBtn').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify(SAMPLE_JSON, null, 2)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'team-template.json'; a.click();
  });
  document.getElementById('copyPromptBtn').addEventListener('click', function () {
    var prompt = 'Преобразуй информацию о команде в чистый JSON без лишнего текста и без ```-блоков, строго по образцу:\n' +
      JSON.stringify(SAMPLE_JSON, null, 2) + '\n' +
      'Правила:\n' +
      '- name — название команды, tag — короткий тег (2–5 символов, как его пишет команда), flag — код страны (ru, ua, by, kz, tr и т.д.), tg — ссылка https://t.me/...\n' +
      '- role — ровно одна из 7 ролей: ' + ROLES.join(', ') + '.\n' +
      '- captain — true только у капитана (у IGL обычно true); капитаном может быть игрок любой роли (например AWPer + captain: true).\n' +
      '- subroles — массив из 0–2 подролей, только из списка: ' + Object.keys(SUBROLES).join(', ') + '. Если не указано — [].\n' +
      '- status — "main" для основы, "reserve" для запаса.\n' +
      '- age — возраст числом в строке, real_name — настоящее имя, tg игрока — @username, faceit — ссылка; неизвестные поля оставь пустой строкой.\n' +
      'Вот данные:\n';
    navigator.clipboard.writeText(prompt).then(function () { importMsg.textContent = 'Промпт скопирован!'; importMsg.style.color = '#4ade80'; });
  });

  document.getElementById('publishBtn').addEventListener('click', async function () {
    var c = getGhCreds();
    var tName = document.getElementById('tName').value.trim(), tTag = document.getElementById('tTag').value.trim(), logoFile = logoInput.files[0];
    if (!c.repo || !c.token) return setMsg(stEl, 'err', 'Заполните репозиторий и токен.');
    if (!tName || !tTag) return setMsg(stEl, 'err', 'Укажите название и тег команды.');
    if (!logoFile) return setMsg(stEl, 'err', 'Выберите логотип команды.');

    var rawPlayers = [];
    playersBox.querySelectorAll('.adm-player').forEach(function (el) {
      var nick = el.querySelector('.p-nick').value.trim(); if (!nick) return;
      rawPlayers.push({
        nick: nick, flag: el.querySelector('.p-flag').value, role: el.querySelector('.p-role').value,
        status: el.querySelector('.p-status').value, age: el.querySelector('.p-age').value.trim(),
        real: el.querySelector('.p-real').value.trim(), tg: el.querySelector('.p-tg').value.trim(),
        faceit: el.querySelector('.p-faceit').value.trim(), cap: el.querySelector('.p-cap').checked, subroles: readSubroles(el),
        avatarFile: el.querySelector('.p-ava').files[0] || null
      });
    });
    if (!rawPlayers.length) return setMsg(stEl, 'err', 'Добавьте хотя бы одного игрока.');

    try {
      setMsg(stEl, 'wait', 'Читаю репозиторий…');
      var snap = await loadSnapshot(c);
      var tid = snap.maxTid + 1, nextPid = snap.maxPid, ts = Date.now();
      var compLogo = await compressImage(logoFile, 512);
      var logoPath = 'uploads/teams/team-' + tid + '-' + ts + '.' + compLogo.ext;
      var team = { id: tid, name: tName, tag: tTag, flag: tFlag.value, logo: logoPath, tg: document.getElementById('tTg').value.trim() };
      var treeItems = [];
      var lb = await gh(c.repo, c.token, '/git/blobs', { method: 'POST', body: { content: compLogo.b64, encoding: 'base64' } });
      treeItems.push({ path: logoPath, mode: '100644', type: 'blob', sha: lb.sha });

      var players = [];
      state.teamTags[String(tid)] = tTag;
      for (var i = 0; i < rawPlayers.length; i++) {
        var p = Object.assign({ id: ++nextPid, avatarPath: '' }, rawPlayers[i]);
        if (p.avatarFile) {
          var ca = await compressImage(p.avatarFile, 512);
          var ap = 'uploads/players/p-' + p.id + '-' + ts + '.' + ca.ext;
          var ab = await gh(c.repo, c.token, '/git/blobs', { method: 'POST', body: { content: ca.b64, encoding: 'base64' } });
          treeItems.push({ path: ap, mode: '100644', type: 'blob', sha: ab.sha });
          p.avatarPath = ap;
        }
        players.push(p);
        treeItems.push({ path: 'src/pages/players/player-' + p.id + '.html', mode: '100644', type: 'blob', content: buildPlayerPage(p, team) });
      }

      var ranking = JSON.parse((await readBlobText(c, snap, 'data/ranking.json')) || '[]');
      ranking.push({ id: team.id, name: team.name, flag: team.flag, logo: team.logo, pts: 0, prev_rank: 0, bonus: 0, w: 0, l: 0, weeks: 0, breakdown: { form: 0, events: 0, maps: 0 } });
      var teamsHtml = await readBlobText(c, snap, 'src/pages/main/teams.html');
      var ov = {}; ov[tid] = { main: players.filter(function (p) { return p.status === 'main'; }), pts: '0' };

      treeItems.push(
        { path: 'src/pages/teams/team-' + tid + '.html', mode: '100644', type: 'blob', content: buildTeamPage(team, players) },
        { path: 'data/ranking.json', mode: '100644', type: 'blob', content: '[\n' + ranking.map(function (r) { return ' ' + JSON.stringify(r); }).join(',\n') + '\n]\n' },
        { path: 'src/pages/main/teams.html', mode: '100644', type: 'blob', content: rebuildTeamsHtml(teamsHtml, ranking, ov, null) }
      );
      var newTags = {}; newTags[tid] = tTag;
      await commitTree(c, snap, treeItems, 'Add team: ' + team.name, { teamTags: newTags });
      setMsg(stEl, 'ok', 'Готово! Команда <b>' + esc(team.name) + '</b> добавлена.');
      await syncSiteData();
    } catch (e) { setMsg(stEl, 'err', 'Ошибка: ' + esc(e.message)); }
  });

  // ==================== ВКЛАДКА 2: ТРАНСФЕРЫ ====================
  var trMode = 'existing';
  var trNewFlag = document.getElementById('trNewFlag'), trNewFlagImg = document.getElementById('trNewFlagImg');
  fillFlags(trNewFlag, 'ru');
  trNewFlag.addEventListener('change', function () { trNewFlagImg.src = flagUrl(trNewFlag.value); });
  document.getElementById('trDate').value = todayStr();

  document.querySelectorAll('[data-trmode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      trMode = btn.getAttribute('data-trmode');
      document.querySelectorAll('[data-trmode]').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      document.getElementById('trExistingBox').style.display = trMode === 'existing' ? 'block' : 'none';
      document.getElementById('trNewBox').style.display = trMode === 'new' ? 'block' : 'none';
    });
  });

  function updateTrDestVis() {
    var v = document.getElementById('trTo').value;
    document.getElementById('trDestStatusWrap').style.display = v.indexOf('team:') === 0 ? 'flex' : 'none';
  }
  document.getElementById('trTo').addEventListener('change', updateTrDestVis);

  document.getElementById('trPlayerSelect').addEventListener('change', async function () {
    var pid = this.value, info = document.getElementById('trPlayerCurInfo');
    if (!pid || !state.snap) { info.textContent = ''; return; }
    try {
      var rawP = await readBlobText(getGhCreds(), state.snap, 'src/pages/players/player-' + pid + '.html');
      if (!rawP) return;
      var p = parsePlayerHtml(rawP, pid);
      if (p.teamId) {
        var t = state.ranking.find(function (x) { return x.id === p.teamId; });
        info.innerHTML = 'Текущая команда: <b style="color:#fff">' + esc(t ? t.name : ('team-' + p.teamId)) + '</b>';
        document.getElementById('trFrom').value = 'team:' + p.teamId;
      } else {
        info.textContent = 'Сейчас: Свободный агент';
        document.getElementById('trFrom').value = 'icon:free_agent';
      }
    } catch (e) { info.textContent = ''; }
  });

  function renderTransEditor() {
    var box = document.getElementById('transEditorList');
    if (!state.transfers.length) { box.innerHTML = '<div style="color:var(--dim);font-size:13px">Трансферов пока нет.</div>'; return; }
    box.innerHTML = '';
    state.transfers.forEach(function (tr, i) {
      var fromLbl = tr.from.team || (tr.from.icon === 'bench' ? 'Запас' : 'Свободный агент');
      var toLbl = tr.to.team || (tr.to.icon === 'bench' ? 'Запас' : 'Свободный агент');
      var row = document.createElement('div');
      row.className = 'adm-rank-item';
      row.innerHTML =
        '<span class="adm-rank-name">' + esc(tr.nick) + ' <span style="color:var(--dim);font-weight:400">(' + esc(fromLbl) + ' → ' + esc(toLbl) + ')</span></span>' +
        '<span style="font-size:11px;color:var(--dim)">' + esc(tr.date) + '</span>' +
        '<button type="button" class="btn-danger" style="padding:4px 10px;font-size:11px">Удалить</button>';
      row.querySelector('.btn-danger').addEventListener('click', function () { state.transfers.splice(i, 1); renderTransEditor(); });
      box.appendChild(row);
    });
  }

  document.getElementById('trPublishBtn').addEventListener('click', async function () {
    var c = getGhCreds(), trSt = document.getElementById('trStatus');
    if (!c.repo || !c.token) return setMsg(trSt, 'err', 'Сначала настройте GitHub.');
    var fromVal = document.getElementById('trFrom').value;
    var toVal = document.getElementById('trTo').value;
    var date = document.getElementById('trDate').value.trim() || todayStr();
    var syncRosters = document.getElementById('trSyncRosters').checked;
    var destStatus = document.getElementById('trDestStatus').value;

    try {
      setMsg(trSt, 'wait', 'Загружаю актуальные данные…');
      var snap = await loadSnapshot(c);
      var ranking = JSON.parse((await readBlobText(c, snap, 'data/ranking.json')) || '[]');
      var transfers = JSON.parse((await readBlobText(c, snap, 'data/transfers.json')) || '[]');
      var teamsHtml = await readBlobText(c, snap, 'src/pages/main/teams.html');
      var ptsMap = parseTeamPointsMap(teamsHtml);
      var treeItems = [], ts = Date.now(), trTags = {};

      function slotObj(val) {
        if (val.indexOf('icon:') === 0) return { icon: val.slice(5) };
        var id = parseInt(val.slice(5), 10);
        var tm = ranking.find(function (x) { return x.id === id; });
        return { team: tm ? tm.name : ('Team ' + id), logo: tm ? tm.logo : '' };
      }

      var pid, pObj, oldTeamId = 0;
      if (trMode === 'new') {
        var nNick = document.getElementById('trNewNick').value.trim();
        if (!nNick) return setMsg(trSt, 'err', 'Укажите ник нового игрока.');
        pid = snap.maxPid + 1;
        var avaPath = '', avaFile = document.getElementById('trNewAva').files[0];
        if (avaFile) {
          var ca = await compressImage(avaFile, 512);
          avaPath = 'uploads/players/p-' + pid + '-' + ts + '.' + ca.ext;
          var ab = await gh(c.repo, c.token, '/git/blobs', { method: 'POST', body: { content: ca.b64, encoding: 'base64' } });
          treeItems.push({ path: avaPath, mode: '100644', type: 'blob', sha: ab.sha });
        }
        pObj = {
          id: pid, nick: nNick, flag: trNewFlag.value, role: document.getElementById('trNewRole').value,
          age: document.getElementById('trNewAge').value.trim(), real: document.getElementById('trNewReal').value.trim(),
          tg: document.getElementById('trNewTg').value.trim(), faceit: '', cap: document.getElementById('trNewCap').checked, subroles: readSubroles(document.getElementById('trNewSubs')),
          avatarPath: avaPath, status: destStatus
        };
      } else {
        pid = parseInt(document.getElementById('trPlayerSelect').value, 10);
        if (!pid) return setMsg(trSt, 'err', 'Выберите существующего игрока.');
        var rawP = await readBlobText(c, snap, 'src/pages/players/player-' + pid + '.html');
        pObj = parsePlayerHtml(rawP, pid);
        pObj.real = pObj.real_name;
        pObj.cap = pObj.captain;
        oldTeamId = pObj.teamId;
      }

      transfers.unshift({ player_id: pid, nick: pObj.nick, date: date, from: slotObj(fromVal), to: slotObj(toVal) });
      treeItems.push({ path: 'data/transfers.json', mode: '100644', type: 'blob', content: JSON.stringify(transfers, null, 1) + '\n' });

      if (syncRosters) {
        var targetTeamId = toVal.indexOf('team:') === 0 ? parseInt(toVal.slice(5), 10) : (toVal === 'icon:bench' ? (oldTeamId || (fromVal.indexOf('team:') === 0 ? parseInt(fromVal.slice(5), 10) : 0)) : 0);
        var targetTeam = targetTeamId ? ranking.find(function (x) { return x.id === targetTeamId; }) : null;
        var overrideMap = {};

        // Обновить страницу игрока (тег целевой команды — точный, из state.teamTags)
        if (targetTeam) {
          var tTagTr = teamTag(targetTeam);
          state.teamTags[String(targetTeamId)] = tTagTr;
          trTags[targetTeamId] = tTagTr;
        }
        treeItems.push({ path: 'src/pages/players/player-' + pid + '.html', mode: '100644', type: 'blob', content: buildPlayerPage(pObj, targetTeam) });

        // Убрать из старой команды (если она не совпадает с новой)
        if (oldTeamId && oldTeamId !== targetTeamId) {
          var rawOT = await readBlobText(c, snap, 'src/pages/teams/team-' + oldTeamId + '.html');
          if (rawOT) {
            var ot = parseTeamHtml(rawOT, oldTeamId);
            var otIds = ot.mainIds.concat(ot.resIds).filter(function (id) { return String(id) !== String(pid); });
            var otPlayers = await Promise.all(otIds.map(async function (xid) {
              var rp = await readBlobText(c, snap, 'src/pages/players/player-' + xid + '.html');
              var pp = parsePlayerHtml(rp, xid); pp.real = pp.real_name; pp.cap = pp.captain;
              pp.status = ot.resIds.indexOf(xid) >= 0 ? 'reserve' : 'main';
              return pp;
            }));
            treeItems.push({ path: 'src/pages/teams/team-' + oldTeamId + '.html', mode: '100644', type: 'blob', content: buildTeamPage(ot, otPlayers) });
            overrideMap[oldTeamId] = { main: otPlayers.filter(function (x) { return x.status === 'main'; }), pts: ptsMap[oldTeamId] || '0' };
          }
        }

        // Добавить/обновить в целевой команде
        if (targetTeamId) {
          var rawNT = await readBlobText(c, snap, 'src/pages/teams/team-' + targetTeamId + '.html');
          if (rawNT) {
            var nt = parseTeamHtml(rawNT, targetTeamId);
            var ntIds = nt.mainIds.concat(nt.resIds).filter(function (id) { return String(id) !== String(pid); });
            var ntPlayers = await Promise.all(ntIds.map(async function (xid) {
              var rp = await readBlobText(c, snap, 'src/pages/players/player-' + xid + '.html');
              var pp = parsePlayerHtml(rp, xid); pp.real = pp.real_name; pp.cap = pp.captain;
              pp.status = nt.resIds.indexOf(xid) >= 0 ? 'reserve' : 'main';
              return pp;
            }));
            pObj.status = (toVal === 'icon:bench') ? 'reserve' : destStatus;
            ntPlayers.push(pObj);
            treeItems.push({ path: 'src/pages/teams/team-' + targetTeamId + '.html', mode: '100644', type: 'blob', content: buildTeamPage(nt, ntPlayers) });
            overrideMap[targetTeamId] = { main: ntPlayers.filter(function (x) { return x.status === 'main'; }), pts: ptsMap[targetTeamId] || '0' };
          }
        }
        treeItems.push(
          { path: 'src/pages/main/teams.html', mode: '100644', type: 'blob', content: rebuildTeamsHtml(teamsHtml, ranking, overrideMap, null) }
        );
      } else if (trMode === 'new') {
        treeItems.push(
          { path: 'src/pages/players/player-' + pid + '.html', mode: '100644', type: 'blob', content: buildPlayerPage(pObj, null) }
        );
      }

      await commitTree(c, snap, treeItems, 'Transfer: ' + pObj.nick, { teamTags: trTags });
      setMsg(trSt, 'ok', 'Трансфер <b>' + esc(pObj.nick) + '</b> опубликован!');
      await syncSiteData();
    } catch (e) { setMsg(trSt, 'err', 'Ошибка трансфера: ' + esc(e.message)); }
  });

  document.getElementById('saveTransBtn').addEventListener('click', async function () {
    var c = getGhCreds(), tlSt = document.getElementById('transListStatus');
    try {
      setMsg(tlSt, 'wait', 'Сохраняю ленту Transfers…');
      var snap = await loadSnapshot(c);
      await commitTree(c, snap, [
        { path: 'data/transfers.json', mode: '100644', type: 'blob', content: JSON.stringify(state.transfers, null, 1) + '\n' }
      ], 'Update transfers');
      setMsg(tlSt, 'ok', 'Список трансферов сохранён!');
      await syncSiteData();
    } catch (e) { setMsg(tlSt, 'err', 'Ошибка: ' + esc(e.message)); }
  });

  // ==================== ВКЛАДКА 3: НОВОСТИ ====================
  var editingNewsId = null, editingNewsImg = '', removeNewsImg = false;
  var nImgFile = document.getElementById('nImgFile'), nImgPrev = document.getElementById('nImgPrev'), nImgClearBtn = document.getElementById('nImgClearBtn');

  function resetNewsForm() {
    editingNewsId = null; editingNewsImg = ''; removeNewsImg = false;
    document.getElementById('newsFormTitle').textContent = 'Создать новость';
    document.getElementById('newsResetBtn').style.display = 'none';
    document.getElementById('nSaveBtn').textContent = 'Опубликовать новость';
    document.getElementById('nTitle').value = '';
    document.getElementById('nDate').value = todayStr();
    document.getElementById('nTime').value = nowTimeStr();
    document.getElementById('nAuthor').value = 'admin';
    document.getElementById('nBody').value = '';
    nImgFile.value = ''; nImgPrev.innerHTML = 'Нет фото'; nImgClearBtn.style.display = 'none';
  }
  resetNewsForm();

  nImgFile.addEventListener('change', function () {
    var f = nImgFile.files[0]; if (!f) return;
    removeNewsImg = false;
    var r = new FileReader(); r.onload = function () { nImgPrev.innerHTML = '<img alt="" ' + S(r.result) + '/>'; nImgClearBtn.style.display = 'inline-block'; };
    r.readAsDataURL(f);
  });
  nImgClearBtn.addEventListener('click', function () {
    nImgFile.value = ''; editingNewsImg = ''; removeNewsImg = true;
    nImgPrev.innerHTML = 'Нет фото'; nImgClearBtn.style.display = 'none';
  });
  document.getElementById('newsResetBtn').addEventListener('click', resetNewsForm);

  function buildNewsListPage(newsArr, ogUrl) {
    var itemsHtml = '';
    if (!newsArr.length) {
      itemsHtml = emptyState(ES_ICO.news, 'Новостей пока нет', 'Следи за обновлениями Blockpost mobile HLTV: новости появятся здесь.');
    } else {
      itemsHtml = newsArr.map(function (n) {
        var preview = String(n.text || '').replace(/\s+/g, ' ').trim();
        if (preview.length > 240) preview = preview.slice(0, 240) + '…';
        var thumb = n.image ? '<div class="news-thumb"><img alt="" ' + S(n.image) + '/></div>\n' : '';
        return '<a class="news-item" ' + H('news_item-' + n.id + '.html') + '>\n' + thumb +
          '<div class="news-item-body">\n' +
          '<div class="news-item-title">' + esc(n.title) + '</div>\n' +
          '<div class="news-item-date">' + esc(n.date) + (n.time ? ', ' + esc(n.time) : '') + '</div>\n' +
          '<div class="news-item-text">' + esc(preview) + '</div>\n' +
          '<span class="news-item-more">Читать полностью →</span>\n' +
          '<span class="news-share" data-url="news_item-' + n.id + '.html" onclick="event.preventDefault();event.stopPropagation();olCopyUrl(this)" title="Скопировать ссылку на новость">🔗</span>\n' +
          '</div>\n</a>\n';
      }).join('');
    }
    return '---\nog_url: ' + ogUrl + '\nactive: news.html\n---\n' +
      '<div class="panel">\n<div class="panel-head">Latest News</div>\n' + itemsHtml + '</div>\n' +
      (newsArr.length ?
      '<script>\nfunction olCopyUrl(el){\n  var url = el.getAttribute("data-url");\n' +
      '  var done = function(ok){ el.textContent = ok ? "✓" : "✗"; el.classList.add("copied"); setTimeout(function(){ el.textContent = "🔗"; el.classList.remove("copied"); }, 1500); };\n' +
      '  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function(){done(true);}).catch(function(){done(false);});\n' +
      '  else { var t=document.createElement("textarea"); t.value=url; document.body.appendChild(t); t.select(); try{document.execCommand("copy");done(true);}catch(e){done(false);} document.body.removeChild(t); }\n}\n</' + 'script>\n'
      : '');
  }

  function buildNewsItemPage(n, allNews) {
    var hero = n.image ? '<div class="news-hero"><img alt="" ' + S(n.image) + '/></div>\n' : '';
    var bodyHtml = esc(n.text || '').replace(/\r?\n/g, '<br/>\n');
    var others = allNews.filter(function (x) { return x.id !== n.id; }).slice(0, 4).map(function (x) {
      return '<a class="news-nav-row" ' + H('news_item-' + x.id + '.html') + '>\n<span class="news-nav-date">' + esc(x.date) + '</span>\n<span class="news-nav-title">' + esc(x.title) + '</span>\n</a>\n';
    }).join('');
    var othersPanel = others ? '<div class="panel">\n<div class="panel-head">Другие новости</div>\n' + others + '</div>\n' : '';
    var copyBtn = '<button class="share-btn is-copy" data-url="news_item-' + n.id + '.html" onclick="olCopyShare(this)" type="button"><span>Копировать ссылку</span></button>';

    return '---\nog_url: https://' + 'open-league.online/?page=news_item&amp;id=' + n.id + '\nactive: news.html\n---\n' +
      '<div class="panel">\n<div class="panel-head">' + esc(n.title) + '</div>\n' + hero +
      '<div class="panel-body">\n<div class="news-item-date">' + esc(n.date) + (n.time ? ', ' + esc(n.time) : '') +
      (n.author ? ' · ' + esc(n.author) : '') + '</div>\n' +
      '<div class="news-body">' + bodyHtml + '</div>\n' + copyBtn + '\n</div>\n</div>\n' + othersPanel;
  }

  function renderNewsList() {
    var box = document.getElementById('newsListBox');
    if (!state.news.length) { box.innerHTML = '<div style="color:var(--dim);font-size:13px">Новостей пока нет.</div>'; return; }
    box.innerHTML = '';
    state.news.forEach(function (n) {
      var row = document.createElement('div');
      row.className = 'adm-rank-item';
      row.innerHTML =
        '<span class="adm-rank-name">' + esc(n.title) + '</span>' +
        '<span style="font-size:11px;color:var(--dim)">' + esc(n.date) + (n.time ? ' ' + esc(n.time) : '') + '</span>' +
        '<button type="button" class="btn-default n-edit" style="padding:4px 10px;font-size:11px">Изменить</button>' +
        '<button type="button" class="btn-danger n-del" style="padding:4px 10px;font-size:11px">Удалить</button>';
      row.querySelector('.n-edit').addEventListener('click', function () {
        editingNewsId = n.id; editingNewsImg = n.image || ''; removeNewsImg = false;
        document.getElementById('newsFormTitle').textContent = 'Редактировать новость #' + n.id;
        document.getElementById('newsResetBtn').style.display = 'inline-block';
        document.getElementById('nSaveBtn').textContent = 'Сохранить изменения';
        document.getElementById('nTitle').value = n.title || '';
        document.getElementById('nDate').value = n.date || '';
        document.getElementById('nTime').value = n.time || '';
        document.getElementById('nAuthor').value = n.author || 'admin';
        document.getElementById('nBody').value = n.text || '';
        nImgFile.value = '';
        if (n.image) { nImgPrev.innerHTML = '<img alt="" ' + S(n.image) + '/>'; nImgClearBtn.style.display = 'inline-block'; }
        else { nImgPrev.innerHTML = 'Нет фото'; nImgClearBtn.style.display = 'none'; }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      row.querySelector('.n-del').addEventListener('click', function () { deleteNews(n.id); });
      box.appendChild(row);
    });
  }

  function newsPagesItems(newsArr) {
    var items = [
      { path: 'data/news.json', mode: '100644', type: 'blob', content: JSON.stringify(newsArr, null, 1) + '\n' },
      { path: 'src/pages/main/news.html', mode: '100644', type: 'blob', content: buildNewsListPage(newsArr, 'https://' + 'open-league.online/index.php?page=news') },
      { path: 'src/pages/main/index.html', mode: '100644', type: 'blob', content: buildNewsListPage(newsArr, 'https://' + 'open-league.online/') }
    ];
    newsArr.forEach(function (n) {
      items.push({ path: 'src/pages/news/news_item-' + n.id + '.html', mode: '100644', type: 'blob', content: buildNewsItemPage(n, newsArr) });
    });
    return items;
  }

  document.getElementById('nSaveBtn').addEventListener('click', async function () {
    var c = getGhCreds(), st = document.getElementById('newsStatus');
    var title = document.getElementById('nTitle').value.trim();
    var text = document.getElementById('nBody').value.trim();
    if (!c.repo || !c.token) return setMsg(st, 'err', 'Сначала настройте GitHub.');
    if (!title || !text) return setMsg(st, 'err', 'Заполните заголовок и текст новости.');
    try {
      setMsg(st, 'wait', 'Публикую новость…');
      var snap = await loadSnapshot(c);
      var news = JSON.parse((await readBlobText(c, snap, 'data/news.json')) || '[]');
      var maxId = news.reduce(function (m, x) { return Math.max(m, x.id || 0); }, snap.maxNid);
      var id = editingNewsId || (maxId + 1), treeItems = [], ts = Date.now();
      var image = removeNewsImg ? '' : editingNewsImg;
      var f = nImgFile.files[0];
      if (f) {
        var ci = await compressImage(f, 1280);
        image = 'uploads/news/n-' + id + '-' + ts + '.' + ci.ext;
        var ib = await gh(c.repo, c.token, '/git/blobs', { method: 'POST', body: { content: ci.b64, encoding: 'base64' } });
        treeItems.push({ path: image, mode: '100644', type: 'blob', sha: ib.sha });
      }
      var item = {
        id: id, title: title, text: text, image: image,
        date: document.getElementById('nDate').value.trim() || todayStr(),
        time: document.getElementById('nTime').value.trim() || nowTimeStr(),
        author: document.getElementById('nAuthor').value.trim() || 'admin'
      };
      var idx = news.findIndex(function (x) { return x.id === id; });
      if (idx >= 0) news[idx] = item; else news.unshift(item);
      treeItems = treeItems.concat(newsPagesItems(news));
      await commitTree(c, snap, treeItems, (editingNewsId ? 'Edit news: ' : 'Add news: ') + title);
      setMsg(st, 'ok', 'Новость опубликована! Сайт обновится через 1–2 минуты.');
      resetNewsForm();
      await syncSiteData();
    } catch (e) { setMsg(st, 'err', 'Ошибка: ' + esc(e.message)); }
  });

  async function deleteNews(id) {
    if (!confirm('Удалить новость #' + id + '?')) return;
    var c = getGhCreds(), st = document.getElementById('newsStatus');
    try {
      setMsg(st, 'wait', 'Удаляю новость…');
      var snap = await loadSnapshot(c);
      var news = JSON.parse((await readBlobText(c, snap, 'data/news.json')) || '[]').filter(function (x) { return x.id !== id; });
      var treeItems = newsPagesItems(news);
      treeItems.push({ path: 'src/pages/news/news_item-' + id + '.html', mode: '100644', type: 'blob', sha: null });
      await commitTree(c, snap, treeItems, 'Delete news #' + id);
      if (editingNewsId === id) resetNewsForm();
      setMsg(st, 'ok', 'Новость удалена.');
      await syncSiteData();
    } catch (e) { setMsg(st, 'err', 'Ошибка: ' + esc(e.message)); }
  }

  // ==================== ВКЛАДКА 5: РЕЙТИНГ ====================
  var rankWork = [];
  function renderRankEditor() {
    var box = document.getElementById('rankEditorList');
    rankWork = state.ranking.map(function (t) {
      return { id: t.id, name: t.name, flag: t.flag, logo: t.logo, pts: state.teamPts[t.id] || '0' };
    });
    drawRank();
  }
  function drawRank() {
    var box = document.getElementById('rankEditorList');
    if (!rankWork.length) { box.innerHTML = '<div style="color:var(--dim);font-size:13px">Нажмите «Обновить данные с сайта» вверху.</div>'; return; }
    box.innerHTML = '';
    rankWork.forEach(function (t, i) {
      var row = document.createElement('div');
      row.className = 'adm-rank-item';
      row.innerHTML =
        '<span class="adm-rank-num">#' + (i + 1) + '</span>' +
        '<span class="adm-rank-name">' + esc(t.name) + '</span>' +
        '<input type="number" class="input r-pts" style="width:90px;margin:0;height:34px" value="' + esc(t.pts) + '"/>' +
        '<span style="font-size:11px;color:var(--dim)">pts</span>' +
        '<button type="button" class="btn-default r-up" style="padding:4px 10px">↑</button>' +
        '<button type="button" class="btn-default r-dn" style="padding:4px 10px">↓</button>';
      row.querySelector('.r-pts').addEventListener('input', function (e) { t.pts = e.target.value; });
      row.querySelector('.r-up').addEventListener('click', function () { if (i > 0) { var x = rankWork[i - 1]; rankWork[i - 1] = rankWork[i]; rankWork[i] = x; drawRank(); } });
      row.querySelector('.r-dn').addEventListener('click', function () { if (i < rankWork.length - 1) { var x = rankWork[i + 1]; rankWork[i + 1] = rankWork[i]; rankWork[i] = x; drawRank(); } });
      box.appendChild(row);
    });
  }
  document.getElementById('saveRankBtn').addEventListener('click', async function () {
    var c = getGhCreds();
    if (!rankWork.length) return setMsg(rankStEl, 'err', 'Сначала нажмите «Обновить данные с сайта».');
    try {
      setMsg(rankStEl, 'wait', 'Сохраняю рейтинг…');
      var snap = await loadSnapshot(c);
      var teamsHtml = await readBlobText(c, snap, 'src/pages/main/teams.html');
      var ranking = rankWork.map(function (t) {
        var prevRec = state.ranking.filter(function (x) { return String(x.id) === String(t.id); })[0] || {};
        return Object.assign({}, prevRec, { id: t.id, name: t.name, flag: t.flag, logo: t.logo, pts: parseInt(t.pts, 10) || 0 });
      });
      var ptsMap = {}; rankWork.forEach(function (t) { ptsMap[t.id] = String(parseInt(t.pts, 10) || 0); });
      var treeItems = [
        { path: 'data/ranking.json', mode: '100644', type: 'blob', content: '[\n' + ranking.map(function (x) { return ' ' + JSON.stringify(x); }).join(',\n') + '\n]\n' },
        { path: 'src/pages/main/teams.html', mode: '100644', type: 'blob', content: rebuildTeamsHtml(teamsHtml, ranking, null, ptsMap) }
      ];
      for (var i = 0; i < rankWork.length; i++) {
        var tid = rankWork[i].id;
        var raw = await readBlobText(c, snap, 'src/pages/teams/team-' + tid + '.html');
        if (!raw) continue;
        var upd = raw.replace(/(<span>Points <b[^>]*>)[^<]*(<\/b>)/, '$1' + ptsMap[tid] + '$2');
        if (upd !== raw) treeItems.push({ path: 'src/pages/teams/team-' + tid + '.html', mode: '100644', type: 'blob', content: upd });
      }
      await commitTree(c, snap, treeItems, 'Update ranking');
      setMsg(rankStEl, 'ok', 'Рейтинг сохранён!');
      await syncSiteData();
    } catch (e) { setMsg(rankStEl, 'err', 'Ошибка: ' + esc(e.message)); }
  });

  // ==================== ВКЛАДКА 4: ТУРНИРЫ И МАТЧИ ====================
  var evStAll = document.querySelectorAll('#evStatus');
  var evStatusSel = evStAll[0];
  var evMsgEl = document.getElementById('evSaveStatus') || evStAll[evStAll.length - 1];
  var evBannerFile = document.getElementById('evBannerFile');
  var evBannerPrev = document.getElementById('evBannerPrev');

  var curEv = null;
  var editingMatchIdx = -1;
  var deletedMatchIds = [];
  var mDraftMaps = [];
  var mDraftBans = [];
  var mDraftPicks = [];
  var mDraftStatsA = [];
  var mDraftStatsB = [];

  function teamById(id) {
    return state.ranking.find(function (t) { return String(t.id) === String(id); }) || null;
  }
  // Тег команды: точный тег (state.teamTags / t.tag) -> игроки этой команды в базе -> известные команды -> сокращение
  function teamTag(t) {
    if (!t) return 'TBD';
    var tid = String(t.id);
    if (state.teamTags && state.teamTags[tid]) return state.teamTags[tid];
    if (t.tag) return String(t.tag);
    var pid, lbl, mm;
    for (pid in state.allPlayers) {
      if (state.playerTeam && state.playerTeam[pid] === tid) {
        lbl = state.allPlayers[pid] || '';
        mm = lbl.match(/\(([^)]+)\)$/);
        if (mm) return mm[1];
      }
    }
    var words = String(t.name || '').toUpperCase().split(/\s+/);
    var initials = words.map(function (w) { return w[0] || ''; }).join('');
    for (pid in state.allPlayers) {
      lbl = state.allPlayers[pid] || '';
      mm = lbl.match(/\(([^)]+)\)$/);
      if (mm && initials && mm[1].toUpperCase() === initials) return mm[1];
    }
    var known = { 1: 'HN', 2: 'AFK', 3: 'OPLT', 4: 'AVCN', 5: 'L96', 6: 'LS', 15: 'RFLS', 16: 'EG', 17: 'ENQ', 18: 'HCLN', 19: '9DK' };
    if (known[t.id]) return known[t.id];
    var clean = String(t.name || '').replace(/[^A-Za-zА-Яа-я0-9]/g, '').toUpperCase();
    return clean.slice(0, 4) || ('T' + t.id);
  }
  function playerNick(pid) {
    return String(state.allPlayers[String(pid)] || ('Player #' + pid)).replace(/\s*\([^)]*\)$/, '').trim();
  }
  function playerTeamTag(pid) {
    var m = String(state.allPlayers[String(pid)] || '').match(/\(([^)]+)\)$/);
    return m ? m[1] : '';
  }
  function evStatusLabel(st) {
    if (st === 'ongoing') return 'Идёт';
    if (st === 'finished') return 'Завершён';
    return 'Скоро';
  }
  function mapImgOf(name) {
    return MAP_IMG[String(name || '').trim().toLowerCase()] || 'assets/maps/Bloxbomb.png';
  }
  function teamOptionsHtml(selectedId, allowTbd, onlyParticipants) {
    if (curEv && curEv.format === 'aim_1v1') return cabPlayerOptions(selectedId, allowTbd);
    var opts = '<option value="">' + (allowTbd ? 'TBD' : '— выберите —') + '</option>';
    function one(t) {
      return '<option value="' + t.id + '"' + (String(t.id) === String(selectedId) ? ' selected' : '') + '>' + esc(t.name) + ' (' + esc(teamTag(t)) + ')</option>';
    }
    var part = [], rest = state.ranking;
    if (onlyParticipants === true && curEv && curEv.teams && curEv.teams.length) {
      var ids = curEv.teams.map(String);
      part = state.ranking.filter(function (t) { return ids.indexOf(String(t.id)) >= 0; });
      rest = state.ranking.filter(function (t) { return ids.indexOf(String(t.id)) < 0; });
    }
    if (!part.length) {
      state.ranking.forEach(function (t) { opts += one(t); });
      return opts;
    }
    part.forEach(function (t) { opts += one(t); });
    if (rest.length) opts += '<optgroup label="Другие команды">' + rest.map(one).join('') + '</optgroup>';
    return opts;
  }
  function refreshAwardSelects() {
    ['evWin1', 'evWin2', 'evWin3'].forEach(function (id) {
      var el = document.getElementById(id); if (!el) return;
      var cur = el.value;
      el.innerHTML = teamOptionsHtml(cur, true, true).replace('<option value="">TBD</option>', '<option value="">— не выбрано —</option>');
      el.value = cur;
    });
  }
  function refreshTeamDependentSelects() {
    refreshAwardSelects();
    if (curEv) { renderGroupsEditor(); renderBracketEditor(); }
  }
  function playerOptionsHtml(selectedPid) {
    var opts = '<option value="">— игрок —</option>';
    Object.keys(state.allPlayers).sort(function (a, b) {
      return state.allPlayers[a].toLowerCase().localeCompare(state.allPlayers[b].toLowerCase());
    }).forEach(function (pid) {
      opts += '<option value="' + pid + '"' + (String(pid) === String(selectedPid) ? ' selected' : '') + '>' + esc(state.allPlayers[pid]) + '</option>';
    });
    return opts;
  }

  evBannerFile.addEventListener('change', function () {
    var f = evBannerFile.files[0]; if (!f) return;
    var r = new FileReader(); r.onload = function () { evBannerPrev.innerHTML = '<img alt="" ' + S(r.result) + '/>'; };
    r.readAsDataURL(f);
  });

  function renderEventsList() {
    var box = document.getElementById('evListBox');
    if (!state.events.length) {
      box.innerHTML = '<div style="color:var(--dim);font-size:13px">Турниров пока нет. Нажмите «+ Создать новый турнир».</div>';
      return;
    }
    box.innerHTML = '';
    state.events.forEach(function (ev) {
      var row = document.createElement('div');
      row.className = 'adm-rank-item';
      var imgHtml = ev.banner ? '<img ' + S(ev.banner) + ' style="width:52px;height:30px;object-fit:cover;border-radius:3px;border:1px solid var(--border)"/>' : '';
      var dates = [ev.dateStart, ev.dateEnd].filter(Boolean).join(' — ');
      row.innerHTML =
        imgHtml +
        '<span class="adm-rank-name">' + esc(ev.name) +
        ' <span style="font-size:11px;color:var(--dim);font-weight:400">(' + esc(evStatusLabel(ev.status)) +
        (ev.prize ? ' · ' + esc(ev.prize) : '') +
        (dates ? ' · ' + esc(dates) : '') + ' · матчей: ' + ((ev.matches || []).length) + ')</span></span>' +
        '<button type="button" class="btn-default ev-open" style="padding:4px 10px;font-size:11px">Вести / Изменить</button>' +
        '<button type="button" class="btn-danger ev-del" style="padding:4px 10px;font-size:11px">Удалить</button>';
      row.querySelector('.ev-open').addEventListener('click', function () { openEventEditor(ev); });
      row.querySelector('.ev-del').addEventListener('click', function () { deleteEvent(ev.id); });
      box.appendChild(row);
    });
  }

  function renderTeamsChecklist() {
    var box = document.getElementById('evTeamsChecklist');
    if (!state.ranking.length) { box.innerHTML = '<div style="color:var(--dim);font-size:12px">Сначала обновите данные с сайта.</div>'; return; }
    box.innerHTML = '';
    state.ranking.forEach(function (t) {
      var lbl = document.createElement('label');
      lbl.className = 'adm-team-chk';
      var chk = curEv.teams.indexOf(t.id) >= 0 || curEv.teams.indexOf(String(t.id)) >= 0;
      lbl.innerHTML = '<input type="checkbox"' + (chk ? ' checked' : '') + '/><img alt="" ' + S(t.logo) + '/><span>' + esc(t.name) + '</span>';
      lbl.querySelector('input').addEventListener('change', function (e) {
        var idx = curEv.teams.findIndex(function (x) { return String(x) === String(t.id); });
        if (e.target.checked && idx < 0) curEv.teams.push(t.id);
        if (!e.target.checked && idx >= 0) curEv.teams.splice(idx, 1);
        refreshTeamDependentSelects();
      });
      box.appendChild(lbl);
    });
  }

  // --- Группы ---
  function renderGroupsEditor() {
    var box = document.getElementById('evGroupsBox');
    if (!curEv.groups.length) {
      box.innerHTML = '<div style="color:var(--dim);font-size:12px">Группы не добавлены — на странице турнира отобразится общая таблица участников (если есть матчи или команды).</div>';
      return;
    }
    box.innerHTML = '';
    curEv.groups.forEach(function (grp, gi) {
      var gDiv = document.createElement('div');
      gDiv.className = 'adm-box';
      gDiv.innerHTML =
        '<div class="adm-row" style="justify-content:space-between;margin-bottom:10px">' +
          '<input type="text" class="input g-name" style="max-width:220px;margin:0;height:34px" value="' + esc(grp.name) + '" placeholder="Group A"/>' +
          '<div class="adm-row">' +
            '<button type="button" class="btn-default g-add-row" style="padding:4px 10px;font-size:10px">+ Команда</button>' +
            '<button type="button" class="btn-danger g-del" style="padding:4px 10px;font-size:10px">Удалить группу</button>' +
          '</div>' +
        '</div>' +
        '<div class="g-rows"></div>';
      gDiv.querySelector('.g-name').addEventListener('input', function (e) { grp.name = e.target.value; });
      gDiv.querySelector('.g-del').addEventListener('click', function () { curEv.groups.splice(gi, 1); renderGroupsEditor(); });
      gDiv.querySelector('.g-add-row').addEventListener('click', function () {
        grp.rows.push({ teamId: state.ranking[0] ? state.ranking[0].id : '', rec: '0-0', state: 'norm' });
        renderGroupsEditor();
      });
      var rowsBox = gDiv.querySelector('.g-rows');
      grp.rows.forEach(function (rw, ri) {
        var rDiv = document.createElement('div');
        rDiv.className = 'adm-row';
        rDiv.style.marginBottom = '6px';
        rDiv.innerHTML =
          '<select class="input gr-team" style="flex:1;min-width:160px;margin:0;height:34px">' + teamOptionsHtml(rw.teamId, false, true) + '</select>' +
          '<input type="text" class="input gr-rec" style="width:90px;margin:0;height:34px" value="' + esc(rw.rec) + '" placeholder="3-0"/>' +
          '<select class="input gr-st" style="width:140px;margin:0;height:34px">' +
            '<option value="win"' + (rw.state === 'win' ? ' selected' : '') + '>Плей-офф (зел.)</option>' +
            '<option value="norm"' + (rw.state === 'norm' ? ' selected' : '') + '>Обычный</option>' +
            '<option value="loss"' + (rw.state === 'loss' ? ' selected' : '') + '>Вылет (красн.)</option>' +
          '</select>' +
          '<button type="button" class="btn-danger gr-del" style="padding:4px 10px;font-size:11px">×</button>';
        rDiv.querySelector('.gr-team').addEventListener('change', function (e) { rw.teamId = e.target.value ? parseInt(e.target.value, 10) : ''; });
        rDiv.querySelector('.gr-rec').addEventListener('input', function (e) { rw.rec = e.target.value; });
        rDiv.querySelector('.gr-st').addEventListener('change', function (e) { rw.state = e.target.value; });
        rDiv.querySelector('.gr-del').addEventListener('click', function () { grp.rows.splice(ri, 1); renderGroupsEditor(); });
        rowsBox.appendChild(rDiv);
      });
      box.appendChild(gDiv);
    });
  }
  document.getElementById('evAddGroupBtn').addEventListener('click', function () {
    var letter = String.fromCharCode(65 + curEv.groups.length);
    curEv.groups.push({ name: 'Group ' + letter, rows: [] });
    renderGroupsEditor();
  });
  // --- Группы: автораспределение, матчи, подсчёт W-L ---
  function cabMkGrMatch(a, b, stage) {
    return {
      id: 0, teamA: parseInt(a, 10), teamB: parseInt(b, 10), scoreA: 0, scoreB: 0, status: 'upcoming',
      format: cabRule('grBo', 'BO1'), stage: stage, date: todayStr(), time: '19:00', autoloss: '', maps: [],
      veto: { bans: [], picks: [] }, stats: { teamA: [], teamB: [] }, round: '', slot: ''
    };
  }
  function cabGrOf(g, label) {
    var st = g.name + ' · ' + label;
    return (curEv.matches || []).filter(function (m) { return m.stage === st; });
  }
  function cabGrDone(list) {
    return list.length > 0 && list.every(function (m) {
      return m.status === 'finished' && (parseInt(m.scoreA, 10) || 0) !== (parseInt(m.scoreB, 10) || 0);
    });
  }
  function cabGrWin(m) { return (parseInt(m.scoreA, 10) || 0) > (parseInt(m.scoreB, 10) || 0) ? m.teamA : m.teamB; }
  function cabGrLose(m) { return (parseInt(m.scoreA, 10) || 0) > (parseInt(m.scoreB, 10) || 0) ? m.teamB : m.teamA; }
  function cabGrDistribute() {
    if (!curEv) return;
    cabSyncRules();
    var n = Math.max(1, Math.min(8, parseInt(cabRule('grCount', '2'), 10) || 1));
    var ids = (curEv.teams || []).slice();
    if (ids.length < 2) return setMsg(evMsgEl, 'err', 'Сначала выберите минимум 2 команды на шаге «Участники».');
    if (curEv.groups.some(function (g) { return g.rows.length; }) && !confirm('Текущие группы будут пересозданы (матчи не удаляются). Продолжить?')) return;
    ids.sort(function (a, b) { return cabSeed(a) - cabSeed(b); });
    var gs = [];
    for (var i = 0; i < n; i++) gs.push({ name: 'Group ' + String.fromCharCode(65 + i), rows: [] });
    ids.forEach(function (id, i) {
      var r = Math.floor(i / n), k = i % n;
      if (r % 2) k = n - 1 - k;
      gs[k].rows.push({ teamId: parseInt(id, 10), rec: '0-0', state: 'norm' });
    });
    curEv.groups = gs;
    renderGroupsEditor();
    setMsg(evMsgEl, 'ok', 'Команды распределены по группам (змейкой по рейтингу): ' + n + ' гр. Не забудьте сохранить турнир.');
  }
  function cabGrGenerate() {
    if (!curEv) return;
    cabSyncRules();
    if (!curEv.groups.length) return setMsg(evMsgEl, 'err', 'Сначала создайте группы.');
    var mode = cabRule('grMode', 'gsl'), added = 0, notes = [];
    curEv.groups.forEach(function (g) {
      var ids = g.rows.map(function (r) { return r.teamId; }).filter(Boolean);
      if (ids.length < 2) { notes.push(g.name + ': мало команд'); return; }
      ids.forEach(function (id) {
        if (!curEv.teams.some(function (x) { return String(x) === String(id); })) curEv.teams.push(id);
      });
      function add(a, b, label) { curEv.matches.push(cabMkGrMatch(a, b, g.name + ' · ' + label)); added++; }
      if (mode === 'round_robin') {
        var have = {};
        cabGrOf(g, 'Круг').forEach(function (m) { have[[m.teamA, m.teamB].sort().join('-')] = true; });
        for (var i = 0; i < ids.length; i++) {
          for (var j = i + 1; j < ids.length; j++) {
            if (!have[[ids[i], ids[j]].sort().join('-')]) add(ids[i], ids[j], 'Круг');
          }
        }
        return;
      }
      if (ids.length !== 4) { notes.push(g.name + ': для GSL нужно ровно 4 команды'); return; }
      var op = cabGrOf(g, 'Opening'), wm = cabGrOf(g, 'Winners'), em = cabGrOf(g, 'Elimination'), dm = cabGrOf(g, 'Decider');
      if (!op.length) { add(ids[0], ids[3], 'Opening'); add(ids[1], ids[2], 'Opening'); return; }
      if (!wm.length && !em.length) {
        if (op.length === 2 && cabGrDone(op)) {
          add(cabGrWin(op[0]), cabGrWin(op[1]), 'Winners');
          add(cabGrLose(op[0]), cabGrLose(op[1]), 'Elimination');
        } else notes.push(g.name + ': завершите стартовые матчи');
        return;
      }
      if (!dm.length) {
        if (wm.length === 1 && em.length === 1 && cabGrDone(wm) && cabGrDone(em)) add(cabGrLose(wm[0]), cabGrWin(em[0]), 'Decider');
        else notes.push(g.name + ': завершите матчи Winners и Elimination');
      }
    });
    renderTeamsChecklist();
    renderMatchesList();
    setMsg(evMsgEl, added ? 'ok' : 'err', (added ? 'Создано матчей групп: ' + added + '.' : 'Новых матчей нет.') + (notes.length ? ' ' + notes.join('; ') + '.' : '') + (mode === 'gsl' && added ? ' Следующие матчи GSL создаются этой же кнопкой после результатов.' : ''));
  }
  document.getElementById('evGrDistBtn').addEventListener('click', cabGrDistribute);
  document.getElementById('evGrGenBtn').addEventListener('click', cabGrGenerate);
  document.getElementById('evCalcGroupsBtn').addEventListener('click', function () {
    if (!curEv) return;
    if (!curEv.groups.length) return setMsg(evMsgEl, 'err', 'Сначала добавьте хотя бы одну группу.');
    cabSyncRules();
    var adv = parseInt(cabRule('grAdvance', '2'), 10) || 1;
    var fin = (curEv.matches || []).filter(function (m) { return m.status === 'finished'; });
    var grp = fin.filter(function (m) { return /group|групп/i.test(String(m.stage || '')); });
    var srcM = grp.length ? grp : fin;
    var recs = {};
    srcM.forEach(function (m) {
      var a = parseInt(m.scoreA, 10) || 0, b = parseInt(m.scoreB, 10) || 0, d = cabMatchDiff(m);
      if (!recs[m.teamA]) recs[m.teamA] = { w: 0, l: 0, diff: 0 };
      if (!recs[m.teamB]) recs[m.teamB] = { w: 0, l: 0, diff: 0 };
      recs[m.teamA].diff += d; recs[m.teamB].diff -= d;
      if (a > b) { recs[m.teamA].w++; recs[m.teamB].l++; }
      else if (b > a) { recs[m.teamB].w++; recs[m.teamA].l++; }
    });
    var marked = 0;
    curEv.groups.forEach(function (g) {
      function R(rw) { return recs[rw.teamId] || { w: 0, l: 0, diff: 0 }; }
      var played = g.rows.some(function (rw) { var r = R(rw); return (r.w + r.l) > 0; });
      g.rows.forEach(function (rw) { var r = R(rw); rw.rec = r.w + '-' + r.l; });
      g.rows.sort(function (x, y) {
        var a = R(x), b = R(y);
        return (b.w - a.w) || (a.l - b.l) || (b.diff - a.diff) || (cabSeed(x.teamId) - cabSeed(y.teamId));
      });
      if (played) { g.rows.forEach(function (rw, i) { rw.state = i < adv ? 'win' : 'loss'; }); marked++; }
    });
    renderGroupsEditor();
    setMsg(evMsgEl, 'ok', 'W-L пересчитан по матчам: ' + srcM.length + (grp.length ? ' (групповая стадия)' : ' (все завершённые)') + '. Статусы выставлены в группах: ' + marked + ' (проходят первые ' + adv + '). Не забудьте сохранить турнир.');
  });

  // --- Сетка плей-офф ---
  function emptyBrMatch() { return { a: '', sa: '', b: '', sb: '' }; }
  function renderBracketSide(container, rounds, label, arrKey) {
    var wrap = document.createElement('div');
    wrap.style.marginBottom = '14px';
    wrap.innerHTML =
      '<div class="adm-row" style="justify-content:space-between;margin-bottom:8px">' +
        '<strong style="color:#fff;font-size:12px;text-transform:uppercase">' + label + '</strong>' +
        '<button type="button" class="btn-default br-add-round" style="padding:4px 10px;font-size:10px">+ Раунд</button>' +
      '</div><div class="br-rounds"></div>';
    wrap.querySelector('.br-add-round').addEventListener('click', function () {
      rounds.push({ title: 'Round ' + (rounds.length + 1), matches: [emptyBrMatch()] });
      renderBracketEditor();
    });
    var rBox = wrap.querySelector('.br-rounds');
    rounds.forEach(function (rnd, ri) {
      var rEl = document.createElement('div');
      rEl.className = 'adm-box';
      rEl.innerHTML =
        '<div class="adm-row" style="justify-content:space-between;margin-bottom:8px">' +
          '<input type="text" class="input br-rtitle" style="max-width:220px;margin:0;height:34px" value="' + esc(rnd.title) + '"/>' +
          '<div class="adm-row">' +
            '<button type="button" class="btn-default br-add-m" style="padding:4px 10px;font-size:10px">+ Матч</button>' +
            '<button type="button" class="btn-danger br-del-r" style="padding:4px 10px;font-size:10px">Удалить раунд</button>' +
          '</div>' +
        '</div><div class="br-mlist"></div>';
      rEl.querySelector('.br-rtitle').addEventListener('input', function (e) { rnd.title = e.target.value; });
      rEl.querySelector('.br-add-m').addEventListener('click', function () { rnd.matches.push(emptyBrMatch()); renderBracketEditor(); });
      rEl.querySelector('.br-del-r').addEventListener('click', function () { rounds.splice(ri, 1); renderBracketEditor(); });
      var mList = rEl.querySelector('.br-mlist');
      rnd.matches.forEach(function (bm, mi) {
        var row = document.createElement('div');
        row.className = 'adm-bmatch';
        row.innerHTML =
          '<select class="input bm-a" style="margin:0;height:34px">' + teamOptionsHtml(bm.a, true, true) + '</select>' +
          '<input type="text" class="input bm-sa" style="margin:0;height:34px;text-align:center" value="' + esc(bm.sa) + '" placeholder="-"/>' +
          '<div class="adm-row" style="justify-content:center"><span style="color:var(--dim)">:</span><button type="button" class="btn-danger bm-del" style="padding:2px 7px;font-size:10px">×</button></div>' +
          '<input type="text" class="input bm-sb" style="margin:0;height:34px;text-align:center" value="' + esc(bm.sb) + '" placeholder="-"/>' +
          '<select class="input bm-b" style="margin:0;height:34px">' + teamOptionsHtml(bm.b, true, true) + '</select>';
        row.querySelector('.bm-a').addEventListener('change', function (e) { bm.a = e.target.value ? parseInt(e.target.value, 10) : ''; });
        row.querySelector('.bm-b').addEventListener('change', function (e) { bm.b = e.target.value ? parseInt(e.target.value, 10) : ''; });
        row.querySelector('.bm-sa').addEventListener('input', function (e) { bm.sa = e.target.value; });
        row.querySelector('.bm-sb').addEventListener('input', function (e) { bm.sb = e.target.value; });
        row.querySelector('.bm-del').addEventListener('click', function () { rnd.matches.splice(mi, 1); renderBracketEditor(); });
        mList.appendChild(row);
      });
      rBox.appendChild(rEl);
    });
    container.appendChild(wrap);
  }

  function renderBracketEditor() {
    var box = document.getElementById('evBracketEditor');
    box.innerHTML = '';
    if (!curEv.bracket) curEv.bracket = { upper: [], lower: [], final: null };
    renderBracketSide(box, curEv.bracket.upper, 'Верхняя сетка (Upper Bracket)', 'upper');
    renderBracketSide(box, curEv.bracket.lower, 'Нижняя сетка (Lower Bracket)', 'lower');

    var gfDiv = document.createElement('div');
    gfDiv.className = 'adm-box';
    var gf = curEv.bracket.final;
    if (!gf) {
      gfDiv.innerHTML = '<div class="adm-row" style="justify-content:space-between"><strong style="color:#fff;font-size:12px">GRAND FINAL</strong><button type="button" class="btn-default gf-add" style="padding:4px 10px;font-size:10px">+ Добавить Grand Final</button></div>';
      gfDiv.querySelector('.gf-add').addEventListener('click', function () {
        curEv.bracket.final = { title: 'Grand Final', a: '', sa: '', b: '', sb: '' };
        renderBracketEditor();
      });
    } else {
      gfDiv.innerHTML =
        '<div class="adm-row" style="justify-content:space-between;margin-bottom:8px"><strong style="color:var(--gold);font-size:12px">GRAND FINAL</strong><button type="button" class="btn-danger gf-del" style="padding:4px 10px;font-size:10px">Убрать финал</button></div>' +
        '<div class="adm-bmatch">' +
          '<select class="input gf-a" style="margin:0;height:34px">' + teamOptionsHtml(gf.a, true, true) + '</select>' +
          '<input type="text" class="input gf-sa" style="margin:0;height:34px;text-align:center" value="' + esc(gf.sa) + '" placeholder="-"/>' +
          '<span style="color:var(--dim);text-align:center">:</span>' +
          '<input type="text" class="input gf-sb" style="margin:0;height:34px;text-align:center" value="' + esc(gf.sb) + '" placeholder="-"/>' +
          '<select class="input gf-b" style="margin:0;height:34px">' + teamOptionsHtml(gf.b, true, true) + '</select>' +
        '</div>';
      gfDiv.querySelector('.gf-del').addEventListener('click', function () { curEv.bracket.final = null; renderBracketEditor(); });
      gfDiv.querySelector('.gf-a').addEventListener('change', function (e) { gf.a = e.target.value ? parseInt(e.target.value, 10) : ''; });
      gfDiv.querySelector('.gf-b').addEventListener('change', function (e) { gf.b = e.target.value ? parseInt(e.target.value, 10) : ''; });
      gfDiv.querySelector('.gf-sa').addEventListener('input', function (e) { gf.sa = e.target.value; });
      gfDiv.querySelector('.gf-sb').addEventListener('input', function (e) { gf.sb = e.target.value; });
    }
    box.appendChild(gfDiv);
    var th = curEv.bracket.third;
    if (th) {
      var thDiv = document.createElement('div');
      thDiv.className = 'adm-box';
      thDiv.innerHTML =
        '<div class="adm-row" style="justify-content:space-between;margin-bottom:8px"><strong style="color:#f0a25c;font-size:12px">МАТЧ ЗА 3-Е МЕСТО</strong><button type="button" class="btn-danger th-del" style="padding:4px 10px;font-size:10px">Убрать матч</button></div>' +
        '<div class="adm-bmatch">' +
          '<select class="input th-a" style="margin:0;height:34px">' + teamOptionsHtml(th.a, true, true) + '</select>' +
          '<input type="text" class="input th-sa" style="margin:0;height:34px;text-align:center" value="' + esc(th.sa) + '" placeholder="-"/>' +
          '<span style="color:var(--dim);text-align:center">:</span>' +
          '<input type="text" class="input th-sb" style="margin:0;height:34px;text-align:center" value="' + esc(th.sb) + '" placeholder="-"/>' +
          '<select class="input th-b" style="margin:0;height:34px">' + teamOptionsHtml(th.b, true, true) + '</select>' +
        '</div>';
      thDiv.querySelector('.th-a').addEventListener('change', function (e) { th.a = e.target.value ? parseInt(e.target.value, 10) : ''; });
      thDiv.querySelector('.th-b').addEventListener('change', function (e) { th.b = e.target.value ? parseInt(e.target.value, 10) : ''; });
      thDiv.querySelector('.th-sa').addEventListener('input', function (e) { th.sa = e.target.value; });
      thDiv.querySelector('.th-sb').addEventListener('input', function (e) { th.sb = e.target.value; });
      thDiv.querySelector('.th-del').addEventListener('click', function () {
        delete curEv.bracket.third;
        cabEl('evBr3rd').checked = false; cabSyncRules();
        renderBracketEditor();
      });
      box.appendChild(thDiv);
    }
  }

  document.getElementById('brPresetDE4').addEventListener('click', function () {
    curEv.bracket = {
      upper: [
        { title: 'Semi-finals', matches: [emptyBrMatch(), emptyBrMatch()] },
        { title: 'Upper Final', matches: [emptyBrMatch()] }
      ],
      lower: [
        { title: 'Round 1', matches: [emptyBrMatch()] },
        { title: 'Lower Final', matches: [emptyBrMatch()] }
      ],
      final: { title: 'Grand Final', a: '', sa: '', b: '', sb: '' }
    };
    renderBracketEditor();
  });
  document.getElementById('brPresetDE6').addEventListener('click', function () {
    curEv.bracket = {
      upper: [
        { title: 'Quarter-finals', matches: [emptyBrMatch(), emptyBrMatch()] },
        { title: 'Semi-finals', matches: [emptyBrMatch(), emptyBrMatch()] },
        { title: 'Upper Final', matches: [emptyBrMatch()] }
      ],
      lower: [
        { title: 'Round 1', matches: [emptyBrMatch(), emptyBrMatch()] },
        { title: 'Round 2', matches: [emptyBrMatch()] },
        { title: 'Lower Final', matches: [emptyBrMatch()] }
      ],
      final: { title: 'Grand Final', a: '', sa: '', b: '', sb: '' }
    };
    renderBracketEditor();
  });
  document.getElementById('brPresetSE4').addEventListener('click', function () {
    curEv.bracket = {
      upper: [{ title: 'Semi-finals', matches: [emptyBrMatch(), emptyBrMatch()] }],
      lower: [],
      final: { title: 'Grand Final', a: '', sa: '', b: '', sb: '' }
    };
    if (cabEl('evBr3rd').checked) curEv.bracket.third = cabNew3rd();
    renderBracketEditor();
  });
  document.getElementById('brClearBtn').addEventListener('click', function () {
    curEv.bracket = { upper: [], lower: [], final: null };
    renderBracketEditor();
  });

  // --- Редактор матчей турнира ---
  function calcMatchRounds() {
    if (mStatTab !== 'all' && mDraftMaps[mStatTab]) {
      return Math.max(1, (parseInt(mDraftMaps[mStatTab].scoreA, 10) || 0) + (parseInt(mDraftMaps[mStatTab].scoreB, 10) || 0));
    }
    if (mDraftMaps && mDraftMaps.length) {
      var sum = mDraftMaps.reduce(function (acc, mp) {
        return acc + (parseInt(mp.scoreA, 10) || 0) + (parseInt(mp.scoreB, 10) || 0);
      }, 0);
      if (sum > 0) return sum;
    }
    var sA = parseInt(document.getElementById('mScoreA').value, 10) || 0;
    var sB = parseInt(document.getElementById('mScoreB').value, 10) || 0;
    var manual = document.getElementById('bmRounds');
    return (manual && parseInt(manual.value, 10)) || Math.max(1, (sA + sB) * 24 || 24);
  }

  function calcPlayerStat(k, d, a, rounds) {
    k = parseFloat(k) || 0;
    d = parseFloat(d) || 0;
    a = parseFloat(a) || 0;
    var R = Math.max(1, parseFloat(rounds) || 24);
    var kpr = k / R, dpr = d / R, apr = a / R;
    var adr = k + a === 0 ? 0 : Math.min(200, (k * 95 + a * 42) / R);
    var kast = Math.max(0, Math.min(100, 100 * (1 - Math.min(1, 0.82 * dpr) * Math.exp(-0.78 * kpr - 0.85 * apr))));
    var impact = Math.max(0, 2.13 * kpr + 0.42 * apr - 0.41);
    var rating = (!k && !d && !a) ? 0 : Math.max(0.05, Math.min(2.5,
      0.0073 * kast + 0.3591 * kpr - 0.5329 * dpr + 0.2372 * impact + 0.0032 * adr + 0.1587));
    return {
      diff: Math.round(k - d), kd: (d > 0 ? k / d : k).toFixed(2),
      kpr: kpr.toFixed(2), dpr: dpr.toFixed(2), apr: apr.toFixed(2), adr: adr.toFixed(1),
      impact: impact.toFixed(2), kast: kast.toFixed(1), rating: rating.toFixed(2)
    };
  }

  function statBadge(res, kast, rating) {
    var parts = [['K/D', res.kd], ['ADR', res.adr], ['DPR', res.dpr], ['KPR', res.kpr], ['APR', res.apr],
      ['Impact', res.impact], ['KAST', (parseFloat(kast) || 0).toFixed(1) + '%'], ['Rating', (parseFloat(rating) || 0).toFixed(2)]];
    return '<span style="color:' + (res.diff >= 0 ? '#22c55e' : '#dc2626') + ';font-weight:700">' + (res.diff > 0 ? '+' : '') + res.diff + '</span>' +
      parts.map(function (x) { return ' · ' + x[0] + ' <b style="color:#fff">' + x[1] + '</b>'; }).join('');
  }
  async function rebuildAll(newRanking, report) {
    var c = getGhCreds();
    if (!c.repo || !c.token) throw new Error('Сначала впиши репозиторий и токен.');
    report('Читаю репозиторий…');
    var snap = await loadSnapshot(c);
    async function json(path) { return snap.blobMap[path] ? JSON.parse(await readBlobText(c, snap, path)) : []; }
    var events = await json('data/events.json');
    var ranking = newRanking || await json('data/ranking.json');
    var pIndex = parsePlayersJsonText(snap.blobMap['data/players.json'] ? await readBlobText(c, snap, 'data/players.json') : '[]');
    state.events = events; state.ranking = ranking;
    var paths = Object.keys(snap.blobMap).filter(function (x) { return /^src\/pages\/(teams\/team|players\/player)-\d+\.html$/.test(x); });
    report('Читаю профили (' + paths.length + ')…');
    var raw = await evReadMany(c, snap, paths);
    var agg = evAggPlayerStats(events), pLog = evPlayerMatchLog(events), tLog = evTeamMatchLog(events), tAw = evAwardsByTeam(events);
    var teams = {}, players = {}, items = [], status = {}, rosters = {}, override = {};
    function put(path, content) { items.push({ path: path, mode: '100644', type: 'blob', content: content }); }
    paths.forEach(function (path) {
      var m = path.match(/(team|player)-(\d+)\.html$/);
      if (m[1] === 'team') teams[m[2]] = parseTeamHtml(raw[path], m[2]);
      else players[m[2]] = parsePlayerHtml(raw[path], m[2]);
    });
    Object.keys(teams).forEach(function (tid) {
      var t = teams[tid];
      rosters[tid] = t.mainIds;
      t.resIds.forEach(function (id) { status[id] = 'reserve'; });
    });
    // База игроков ДО сборки страниц: точные теги из data/players.json, ники и флаги — из профилей
    state.allPlayers = {}; state.playerFlags = {}; state.playerTeam = {};
    applyPlayersIndex(pIndex.filter(function (x) { return x && players[String(x.id)]; }), true);
    applyParsedPlayers(players, false);
    report('База игроков: ' + Object.keys(state.allPlayers).length + ', тегов команд: ' + Object.keys(state.teamTags).length + '…');
    var pAw = evAwardsByPlayer(events, evEventTeamPlayers(events), function (t) { return rosters[String(t)] || []; });
    Object.keys(players).forEach(function (id) {
      var pl = players[id];
      var page = buildPlayerPage(pl, pl.teamId ? teamById(pl.teamId) : null);
      put('src/pages/players/player-' + id + '.html', evPatchPlayerPage(page, agg[id] || null, pLog[id] || [], pAw[id] || []));
    });
    Object.keys(teams).forEach(function (tid) {
      var t = teams[tid];
      var list = t.mainIds.concat(t.resIds).filter(function (id) { return players[id]; }).map(function (id) {
        players[id].status = status[id] || 'main';
        return players[id];
      });
      var page = evPatchTeamPage(buildTeamPage(t, list), tLog[tid] || [], tAw[tid] || [], agg);
      put('src/pages/teams/team-' + tid + '.html', page);
      var entry = ranking.filter(function (r) { return String(r.id) === tid; })[0];
      override[tid] = { main: list.filter(function (x) { return x.status === 'main'; }), pts: String((entry && entry.pts) || 0) };
    });
    events.forEach(function (ev) {
      put('src/pages/events/event-' + ev.id + '.html', buildEventPage(ev));
      (ev.matches || []).forEach(function (m) { put('src/pages/matches/match-' + m.id + '.html', buildMatchPage(m, ev, events)); });
    });
    buildEventSharedPages(events, items);
    put('data/ranking.json', JSON.stringify(ranking, null, 1) + '\n');
    if (snap.blobMap['src/pages/main/teams.html']) {
      put('src/pages/main/teams.html', rebuildTeamsHtml(await readBlobText(c, snap, 'src/pages/main/teams.html'), ranking, override));
    }
    report('Сохраняю ' + items.length + ' файлов…');
    await commitTree(c, snap, items, newRanking ? 'Пересчёт рейтинга команд' : 'Миграция v2');
    report('Обновляю данные админки…');
    try { await syncSiteData(); } catch (e) { /* интерфейс обновится по кнопке «Обновить данные с сайта» */ }
    report('Готово. Сайт обновится через 1-2 минуты.');
  }

  window.BM = {
    rebuildAll: rebuildAll,
    refresh: function () { return syncSiteData(); },
    data: async function () {
      var c = getGhCreds();
      var snap = await loadSnapshot(c);
      var out = { events: JSON.parse(await readBlobText(c, snap, 'data/events.json')), ranking: JSON.parse(await readBlobText(c, snap, 'data/ranking.json')), roster: {} };
      for (var i = 0; i < out.ranking.length; i++) {
        var path = 'src/pages/teams/team-' + out.ranking[i].id + '.html';
        if (snap.blobMap[path]) out.roster[out.ranking[i].id] = parseTeamHtml(await readBlobText(c, snap, path), out.ranking[i].id).mainIds.length;
      }
      return out;
    },
    score: function () {
      var maps = mStatTab !== 'all' && mDraftMaps[mStatTab] ? [mDraftMaps[mStatTab]] : (mDraftMaps || []);
      return maps.reduce(function (s, m) { return [s[0] + (parseInt(m.scoreA, 10) || 0), s[1] + (parseInt(m.scoreB, 10) || 0)]; }, [0, 0]);
    },
    recalc: function () { recalcAllDraftStats(); }
  };

  function hasStatInput(st) {
    return ['k', 'd', 'a'].some(function (x) { return String(st[x] == null ? '' : st[x]).trim() !== ''; });
  }
  function updateStatRow(row, st, rounds) {
    var badge = row.querySelector('.st-badge');
    if (!hasStatInput(st)) {
      st.kast = ''; st.rating = '';
      row.querySelector('.st-kast').value = '';
      row.querySelector('.st-rat').value = '';
      badge.innerHTML = 'введите K / D / A — остальное посчитается само';
      return;
    }
    var res = calcPlayerStat(st.k, st.d, st.a, rounds);
    st.kast = res.kast; st.rating = res.rating;
    row.querySelector('.st-kast').value = res.kast;
    row.querySelector('.st-rat').value = res.rating;
    badge.innerHTML = statBadge(res, res.kast, res.rating);
  }
  function recalcAllDraftStats() {
    var rounds = calcMatchRounds();
    [['mStatsABox', mDraftStatsA], ['mStatsBBox', mDraftStatsB]].forEach(function (p) {
      var rows = document.getElementById(p[0]).children;
      for (var i = 0; i < rows.length && i < p[1].length; i++) updateStatRow(rows[i], p[1][i], rounds);
    });
  }
  function syncSeriesScore() {
    if (document.getElementById('mStatus').value !== 'finished' || !mDraftMaps.length) return;
    var wa = 0, wb = 0;
    mDraftMaps.forEach(function (mp) {
      var a = parseInt(mp.scoreA, 10) || 0, b = parseInt(mp.scoreB, 10) || 0;
      if (a > b) wa++; else if (b > a) wb++;
    });
    document.getElementById('mScoreA').value = wa;
    document.getElementById('mScoreB').value = wb;
  }
  function onMapsChanged() { syncSeriesScore(); recalcAllDraftStats(); cabRenderStatTabs(); }

  function renderDraftMaps() {
    var box = document.getElementById('mMapsBox');
    if (!mDraftMaps.length) { box.innerHTML = '<div style="color:var(--dim);font-size:12px">Карты не добавлены.</div>'; return; }
    box.innerHTML = '';
    mDraftMaps.forEach(function (mp, i) {
      var row = document.createElement('div');
      row.className = 'adm-row';
      row.style.marginBottom = '6px';
      var mOpts = MAPS.map(function (m) { return '<option value="' + m.key + '"' + (m.key === mp.map ? ' selected' : '') + '>' + m.key + '</option>'; }).join('');
      row.innerHTML =
        '<select class="input mp-name" style="flex:1;min-width:140px;margin:0;height:34px">' + mOpts + '</select>' +
        '<input type="number" class="input mp-sa" style="width:70px;margin:0;height:34px" value="' + esc(mp.scoreA) + '" placeholder="16"/>' +
        '<span style="color:var(--dim)">:</span>' +
        '<input type="number" class="input mp-sb" style="width:70px;margin:0;height:34px" value="' + esc(mp.scoreB) + '" placeholder="9"/>' +
        '<button type="button" class="btn-danger mp-del" style="padding:4px 10px;font-size:11px">×</button>';
      row.querySelector('.mp-name').addEventListener('change', function (e) { mp.map = e.target.value; cabRenderStatTabs(); });
      row.querySelector('.mp-sa').addEventListener('input', function (e) { mp.scoreA = parseInt(e.target.value, 10) || 0; onMapsChanged(); });
      row.querySelector('.mp-sb').addEventListener('input', function (e) { mp.scoreB = parseInt(e.target.value, 10) || 0; onMapsChanged(); });
      row.querySelector('.mp-del').addEventListener('click', function () { mDraftMaps.splice(i, 1); renderDraftMaps(); onMapsChanged(); });
      box.appendChild(row);
    });
  }
  function vetoTeamOpts(selVal) {
    var aId = document.getElementById('mTeamA').value, bId = document.getElementById('mTeamB').value;
    var tA = teamById(aId), tB = teamById(bId);
    return '<option value="A"' + (selVal === 'A' ? ' selected' : '') + '>' + esc(tA ? teamTag(tA) : 'Команда 1') + '</option>' +
           '<option value="B"' + (selVal === 'B' ? ' selected' : '') + '>' + esc(tB ? teamTag(tB) : 'Команда 2') + '</option>' +
           '<option value="AUTO"' + (selVal === 'AUTO' ? ' selected' : '') + '>Авто (Десайдер)</option>';
  }
  function renderDraftVeto() {
    var bBox = document.getElementById('mVetoBans'), pBox = document.getElementById('mVetoPicks');
    bBox.innerHTML = ''; pBox.innerHTML = '';
    mDraftBans.forEach(function (v, i) {
      var row = document.createElement('div'); row.className = 'adm-row'; row.style.marginBottom = '6px';
      var mOpts = MAPS.map(function (m) { return '<option value="' + m.key + '"' + (m.key === v.map ? ' selected' : '') + '>' + m.key + '</option>'; }).join('');
      row.innerHTML = '<select class="input vt-t" style="width:140px;margin:0;height:34px">' + vetoTeamOpts(v.side) + '</select>' +
        '<select class="input vt-m" style="flex:1;min-width:140px;margin:0;height:34px">' + mOpts + '</select>' +
        '<button type="button" class="btn-danger vt-d" style="padding:4px 10px;font-size:11px">×</button>';
      row.querySelector('.vt-t').addEventListener('change', function (e) { v.side = e.target.value; });
      row.querySelector('.vt-m').addEventListener('change', function (e) { v.map = e.target.value; });
      row.querySelector('.vt-d').addEventListener('click', function () { mDraftBans.splice(i, 1); renderDraftVeto(); });
      bBox.appendChild(row);
    });
    mDraftPicks.forEach(function (v, i) {
      var row = document.createElement('div'); row.className = 'adm-row'; row.style.marginBottom = '6px';
      var mOpts = MAPS.map(function (m) { return '<option value="' + m.key + '"' + (m.key === v.map ? ' selected' : '') + '>' + m.key + '</option>'; }).join('');
      row.innerHTML = '<select class="input vt-t" style="width:140px;margin:0;height:34px">' + vetoTeamOpts(v.side) + '</select>' +
        '<select class="input vt-m" style="flex:1;min-width:140px;margin:0;height:34px">' + mOpts + '</select>' +
        '<select class="input vt-tp" style="width:120px;margin:0;height:34px"><option value="pick"' + (v.type === 'pick' ? ' selected' : '') + '>Пик</option><option value="decider"' + (v.type === 'decider' ? ' selected' : '') + '>Десайдер</option></select>' +
        '<button type="button" class="btn-danger vt-d" style="padding:4px 10px;font-size:11px">×</button>';
      row.querySelector('.vt-t').addEventListener('change', function (e) { v.side = e.target.value; });
      row.querySelector('.vt-m').addEventListener('change', function (e) { v.map = e.target.value; });
      row.querySelector('.vt-tp').addEventListener('change', function (e) { v.type = e.target.value; });
      row.querySelector('.vt-d').addEventListener('click', function () { mDraftPicks.splice(i, 1); renderDraftVeto(); });
      pBox.appendChild(row);
    });
  }
  function renderDraftStatsSide(box, arr) {
    box.innerHTML = '';
    arr.forEach(function (st, i) {
      var row = document.createElement('div');
      row.className = 'adm-box'; row.style.padding = '8px'; row.style.marginBottom = '6px';
      row.innerHTML =
        '<div class="adm-row" style="margin-bottom:6px">' +
          '<select class="input st-pid" style="flex:1;margin:0;height:32px">' + playerOptionsHtml(st.pid) + '</select>' +
          '<button type="button" class="btn-default st-recalc" title="Пересчитать KAST и Rating" style="padding:3px 8px;font-size:10px">↻</button>' +
          '<button type="button" class="btn-danger st-del" style="padding:3px 8px;font-size:10px">×</button>' +
        '</div>' +
        '<div class="adm-row">' +
          '<input type="number" class="input st-k" style="width:62px;margin:0;height:32px" placeholder="K" value="' + esc(st.k) + '"/>' +
          '<input type="number" class="input st-d" style="width:62px;margin:0;height:32px" placeholder="D" value="' + esc(st.d) + '"/>' +
          '<input type="number" class="input st-a" style="width:62px;margin:0;height:32px" placeholder="A" value="' + esc(st.a) + '"/>' +
          '<input type="text" class="input st-kast" readonly tabindex="-1" title="Считается автоматически" style="width:74px;margin:0;height:32px;opacity:.7;cursor:default" placeholder="KAST%" value="' + esc(st.kast) + '"/>' +
          '<input type="text" class="input st-rat" readonly tabindex="-1" title="Считается автоматически" style="width:74px;margin:0;height:32px;opacity:.7;cursor:default" placeholder="Rating" value="' + esc(st.rating) + '"/>' +
        '</div>' +
        '<div class="st-badge" style="font-size:11px;color:var(--dim);margin-top:6px"></div>';
      var badge = row.querySelector('.st-badge');
      if (hasStatInput(st)) {
        var res = calcPlayerStat(st.k, st.d, st.a, calcMatchRounds());
        badge.innerHTML = statBadge(res, st.kast, st.rating);
      } else {
        badge.innerHTML = 'введите K / D / A — остальное посчитается само';
      }
      row.querySelector('.st-pid').addEventListener('change', function (e) { st.pid = e.target.value; });
      ['k', 'd', 'a'].forEach(function (f) {
        row.querySelector('.st-' + f).addEventListener('input', function (e) {
          st[f] = e.target.value;
          updateStatRow(row, st, calcMatchRounds());
        });
      });
      row.querySelector('.st-recalc').addEventListener('click', function () { updateStatRow(row, st, calcMatchRounds()); });
      row.querySelector('.st-del').addEventListener('click', function () { arr.splice(i, 1); renderDraftStatsSide(box, arr); });
      box.appendChild(row);
    });
  }

  document.getElementById('mAddMapBtn').addEventListener('click', function () {
    mDraftMaps.push({ map: MAPS[0].key, scoreA: 16, scoreB: 0 }); renderDraftMaps(); onMapsChanged();
  });
  document.getElementById('mToggleVetoBtn').addEventListener('click', function () {
    var b = document.getElementById('mVetoBox'); b.style.display = b.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('mAddBanBtn').addEventListener('click', function () {
    mDraftBans.push({ side: mDraftBans.length % 2 === 0 ? 'A' : 'B', map: MAPS[0].key }); renderDraftVeto();
  });
  document.getElementById('mAddPickBtn').addEventListener('click', function () {
    mDraftPicks.push({ side: mDraftPicks.length === 0 ? 'A' : (mDraftPicks.length === 1 ? 'B' : 'AUTO'), map: MAPS[0].key, type: mDraftPicks.length >= 2 ? 'decider' : 'pick' }); renderDraftVeto();
  });
  document.getElementById('mToggleStatsBtn').addEventListener('click', function () {
    var b = document.getElementById('mStatsBox'); b.style.display = b.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('mAddStatABtn').addEventListener('click', function () {
    mDraftStatsA.push({ pid: '', k: '', d: '', a: '', kast: '', rating: '' });
    renderDraftStatsSide(document.getElementById('mStatsABox'), mDraftStatsA);
  });
  document.getElementById('mAddStatBBtn').addEventListener('click', function () {
    mDraftStatsB.push({ pid: '', k: '', d: '', a: '', kast: '', rating: '' });
    renderDraftStatsSide(document.getElementById('mStatsBBox'), mDraftStatsB);
  });
  document.getElementById('mTeamA').addEventListener('change', renderDraftVeto);
  document.getElementById('mTeamB').addEventListener('change', renderDraftVeto);
  document.getElementById('mScoreA').addEventListener('input', recalcAllDraftStats);
  document.getElementById('mScoreB').addEventListener('input', recalcAllDraftStats);
  document.getElementById('mStatus').addEventListener('change', onMapsChanged);

  function statSideArr(side) { return side === 'A' ? mDraftStatsA : mDraftStatsB; }
  function statSideBox(side) { return document.getElementById(side === 'A' ? 'mStatsABox' : 'mStatsBBox'); }
  function newStatRow(pid) { return { pid: String(pid), k: '', d: '', a: '', kast: '', rating: '' }; }
  function dropBlankStatRows(arr) {
    for (var i = arr.length - 1; i >= 0; i--) {
      if (!arr[i].pid && !hasStatInput(arr[i])) arr.splice(i, 1);
    }
  }

  async function loadRosterToStats(side) {
    var tid = document.getElementById(side === 'A' ? 'mTeamA' : 'mTeamB').value;
    if (!tid) return setMsg(evMsgEl, 'err', 'Сначала выберите ' + (side === 'A' ? 'Команду 1' : 'Команду 2') + ' в форме матча.');
    var c = getGhCreds();
    if (!c.repo || !c.token) return setMsg(evMsgEl, 'err', 'Сначала настройте GitHub.');
    try {
      setMsg(evMsgEl, 'wait', 'Загружаю основной состав…');
      var raw = await readBlobText(c, state.snap, 'src/pages/teams/team-' + tid + '.html');
      if (!raw) throw new Error('страница команды #' + tid + ' не найдена');
      var team = parseTeamHtml(raw, tid);
      var arr = statSideArr(side);
      var old = arr.slice();
      arr.length = 0;
      team.mainIds.forEach(function (pid) {
        var ex = old.filter(function (s) { return String(s.pid) === String(pid); })[0];
        arr.push(ex || newStatRow(pid));
      });
      old.forEach(function (s) {
        if (s.pid && team.mainIds.indexOf(String(s.pid)) < 0) arr.push(s);
      });
      renderDraftStatsSide(statSideBox(side), arr);
      setMsg(evMsgEl, 'ok', 'Основа загружена: ' + team.mainIds.length + ' игроков. Введите K / D / A.');
    } catch (e) {
      setMsg(evMsgEl, 'err', 'Не удалось загрузить состав: ' + esc(e.message));
    }
  }

  function findPidByNick(nick, side) {
    var low = nick.toLowerCase();
    var t = teamById(document.getElementById(side === 'A' ? 'mTeamA' : 'mTeamB').value);
    var tag = t ? teamTag(t).toUpperCase() : '';
    var cands = Object.keys(state.allPlayers).filter(function (pid) {
      return playerNick(pid).toLowerCase() === low || String(state.allPlayers[pid]).toLowerCase() === low;
    });
    if (cands.length > 1 && tag) {
      var f = cands.filter(function (pid) { return playerTeamTag(pid).toUpperCase() === tag; });
      if (f.length) return f[0];
    }
    return cands[0] || '';
  }

  function openStatPasteBox(side) {
    var id = 'mPasteBox' + side;
    var ex = document.getElementById(id);
    if (ex) { ex.parentNode.removeChild(ex); return; }
    var box = statSideBox(side);
    var wrap = document.createElement('div');
    wrap.id = id; wrap.className = 'adm-box'; wrap.style.padding = '8px'; wrap.style.marginBottom = '8px';
    wrap.innerHTML =
      '<div style="font-size:11px;color:var(--dim);margin-bottom:6px">По строке на игрока: <b>ник K D A</b> (через пробел или Tab). KAST и Rating посчитаются сами.</div>' +
      '<textarea class="input pst-text" rows="6" style="width:100%;margin:0 0 6px;font-family:monospace;font-size:12px" placeholder="Player1 21 14 3&#10;Player2 18 15 5"></textarea>' +
      '<div class="adm-row"><button type="button" class="btn-primary pst-ok" style="padding:4px 12px;font-size:11px">Добавить в таблицу</button>' +
      '<button type="button" class="btn-default pst-cancel" style="padding:4px 12px;font-size:11px">Закрыть</button></div>' +
      '<div class="pst-msg" style="font-size:11px;margin-top:6px;color:var(--dim)"></div>';
    box.parentNode.insertBefore(wrap, box);
    wrap.querySelector('.pst-cancel').addEventListener('click', function () { wrap.parentNode.removeChild(wrap); });
    wrap.querySelector('.pst-ok').addEventListener('click', function () {
      var arr = statSideArr(side), rounds = calcMatchRounds(), added = 0, bad = [], badRaw = [];
      dropBlankStatRows(arr);
      wrap.querySelector('.pst-text').value.split(/\r?\n/).forEach(function (line) {
        line = line.trim(); if (!line) return;
        var m = line.match(/^(.+?)\s+(-?\d+)\s+(-?\d+)\s+(-?\d+)$/);
        if (!m) { bad.push(line + ' — не распознана'); badRaw.push(line); return; }
        var pid = findPidByNick(m[1].trim(), side);
        if (!pid) { bad.push(m[1].trim() + ' — игрок не найден'); badRaw.push(line); return; }
        var res = calcPlayerStat(m[2], m[3], m[4], rounds);
        var row = arr.filter(function (s) { return String(s.pid) === String(pid); })[0];
        if (!row) { row = newStatRow(pid); arr.push(row); }
        row.k = m[2]; row.d = m[3]; row.a = m[4]; row.kast = res.kast; row.rating = res.rating;
        added++;
      });
      renderDraftStatsSide(box, arr);
      var msg = wrap.querySelector('.pst-msg');
      if (bad.length) {
        wrap.querySelector('.pst-text').value = badRaw.join('\n');
        msg.style.color = '#dc2626';
        msg.innerHTML = 'Добавлено: ' + added + '. Не удалось:<br>' + bad.map(esc).join('<br>');
      } else {
        wrap.parentNode.removeChild(wrap);
        setMsg(evMsgEl, 'ok', 'Добавлено игроков: ' + added + '.');
      }
    });
  }
  document.getElementById('mLoadRosterABtn').addEventListener('click', function () { loadRosterToStats('A'); });
  document.getElementById('mLoadRosterBBtn').addEventListener('click', function () { loadRosterToStats('B'); });
  document.getElementById('mPasteStatABtn').addEventListener('click', function () { openStatPasteBox('A'); });
  document.getElementById('mPasteStatBBtn').addEventListener('click', function () { openStatPasteBox('B'); });

  function openMatchForm(idx) {
    editingMatchIdx = idx;
    var box = document.getElementById('evMatchFormBox');
    var m = idx >= 0 ? curEv.matches[idx] : null;
    document.getElementById('evMatchFormTitle').textContent = m ? ('Редактировать матч' + (m.id ? ' #' + m.id : '')) : 'Новый матч';
    document.getElementById('mTeamA').value = m ? String(m.teamA || '') : '';
    document.getElementById('mTeamB').value = m ? String(m.teamB || '') : '';
    document.getElementById('mScoreA').value = m ? (m.scoreA || 0) : 0;
    document.getElementById('mScoreB').value = m ? (m.scoreB || 0) : 0;
    document.getElementById('mStatus').value = m ? (m.status || 'finished') : 'finished';
    document.getElementById('mFormat').value = m ? (m.format || 'BO3') : 'BO3';
    document.getElementById('mStage').value = m ? (m.stage || 'Group') : 'Group';
    document.getElementById('mDate').value = m ? (m.date || todayStr()) : todayStr();
    document.getElementById('mTime').value = m ? (m.time || '19:00') : '19:00';
    document.getElementById('mAutoloss').value = m ? (m.autoloss || '') : '';
    mDraftMaps = m && m.maps ? JSON.parse(JSON.stringify(m.maps)) : [];
    mDraftBans = m && m.veto && m.veto.bans ? JSON.parse(JSON.stringify(m.veto.bans)) : [];
    mDraftPicks = m && m.veto && m.veto.picks ? JSON.parse(JSON.stringify(m.veto.picks)) : [];
    mDraftStatsA = m && m.stats && m.stats.teamA ? JSON.parse(JSON.stringify(m.stats.teamA)) : [];
    mDraftStatsB = m && m.stats && m.stats.teamB ? JSON.parse(JSON.stringify(m.stats.teamB)) : [];
    renderDraftMaps(); renderDraftVeto();
    renderDraftStatsSide(document.getElementById('mStatsABox'), mDraftStatsA);
    renderDraftStatsSide(document.getElementById('mStatsBBox'), mDraftStatsB);
    cabMatchOpened(m);
    box.style.display = 'block';
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  document.getElementById('evAddMatchBtn').addEventListener('click', function () { openMatchForm(-1); });
  document.getElementById('evMatchCancelBtn').addEventListener('click', function () {
    document.getElementById('evMatchFormBox').style.display = 'none';
  });

  document.getElementById('evMatchSaveBtn').addEventListener('click', function () {
    var tA = parseInt(document.getElementById('mTeamA').value, 10);
    var tB = parseInt(document.getElementById('mTeamB').value, 10);
    if (!tA || !tB) return setMsg(evMsgEl, 'err', 'Выберите обе команды для матча.');
    if (tA === tB) return setMsg(evMsgEl, 'err', 'Выберите две разные команды.');

    var oldM = editingMatchIdx >= 0 ? curEv.matches[editingMatchIdx] : null;
    var mObj = {
      id: oldM && oldM.id ? oldM.id : 0,
      teamA: tA, teamB: tB,
      scoreA: parseInt(document.getElementById('mScoreA').value, 10) || 0,
      scoreB: parseInt(document.getElementById('mScoreB').value, 10) || 0,
      status: document.getElementById('mStatus').value,
      format: document.getElementById('mFormat').value,
      stage: document.getElementById('mStage').value.trim() || 'Group',
      date: document.getElementById('mDate').value.trim() || todayStr(),
      time: document.getElementById('mTime').value.trim() || '19:00',
      autoloss: document.getElementById('mAutoloss').value.trim(),
      maps: JSON.parse(JSON.stringify(mDraftMaps)),
      veto: { bans: JSON.parse(JSON.stringify(mDraftBans)), picks: JSON.parse(JSON.stringify(mDraftPicks)) },
      stats: {
        teamA: mDraftStatsA.filter(function (s) { return Boolean(s.pid); }),
        teamB: mDraftStatsB.filter(function (s) { return Boolean(s.pid); })
      }
    };
    cabFinalizeMatch(mObj);
    if (editingMatchIdx >= 0) curEv.matches[editingMatchIdx] = mObj;
    else curEv.matches.unshift(mObj);

    if (cabFmt() !== 'aim_1v1') {
    if (!curEv.teams.some(function (x) { return String(x) === String(tA); })) curEv.teams.push(tA);
    if (!curEv.teams.some(function (x) { return String(x) === String(tB); })) curEv.teams.push(tB);
    }
    renderTeamsChecklist();
    renderMatchesList();
    document.getElementById('evMatchFormBox').style.display = 'none';
    evMsgEl.className = 'adm-status';
  });

  function renderMatchesList() {
    var box = document.getElementById('evMatchesList');
    setTimeout(function () { cabFillStageFilter(); cabRefreshStages(); }, 0);
    if (!curEv.matches.length) { box.innerHTML = '<div style="color:var(--dim);font-size:12px">Матчей пока нет.</div>'; return; }
    box.innerHTML = '';
    curEv.matches.forEach(function (m, idx) {
      if (!cabMatchPass(m)) return;
      var tA = teamById(m.teamA), tB = teamById(m.teamB);
      var tagA = tA ? teamTag(tA) : ('T' + m.teamA), tagB = tB ? teamTag(tB) : ('T' + m.teamB);
      var sc = m.status === 'upcoming' ? 'vs' : (m.scoreA + ' : ' + m.scoreB);
      var row = document.createElement('div');
      row.className = 'adm-rank-item';
      row.innerHTML =
        '<span class="adm-rank-name">' + esc(tagA + ' ' + sc + ' ' + tagB) +
        ' <span style="font-size:11px;color:var(--dim);font-weight:400">(' + esc(m.stage) + ' · ' + esc(m.format) + ' · ' + esc(m.date) + ' ' + esc(m.time) +
        (m.status === 'upcoming' ? ' · Предстоит' : '') + ')</span></span>' +
        '<button type="button" class="btn-default m-edit" style="padding:4px 10px;font-size:11px">Изменить</button>' +
        '<button type="button" class="btn-danger m-del" style="padding:4px 10px;font-size:11px">Удалить</button>';
      row.querySelector('.m-edit').addEventListener('click', function () { openMatchForm(idx); });
      row.querySelector('.m-del').addEventListener('click', function () {
        if (m.id) deletedMatchIds.push(m.id);
        curEv.matches.splice(idx, 1);
        renderMatchesList();
      });
      box.appendChild(row);
    });
  }

  function openEventEditor(ev) {
    curEv = ev ? JSON.parse(JSON.stringify(ev)) : {
      id: 0, name: '', status: 'upcoming', prize: '', dateStart: '', dateEnd: '', banner: '',
      prizes: { p1: '', p2: '', p3: '', mvp: '' },
      teams: [], groups: [], bracket: { upper: [], lower: [], final: null }, matches: [],
      awards: { win1: '', win2: '', win3: '', mvp: '' },
      format: 'swiss_playoff', rules: {}, players: []
    };
    if (!curEv.prizes) curEv.prizes = { p1: '', p2: '', p3: '', mvp: '' };
    if (!curEv.awards) curEv.awards = { win1: '', win2: '', win3: '', mvp: '' };
    if (!curEv.teams) curEv.teams = [];
    if (!curEv.groups) curEv.groups = [];
    if (!curEv.matches) curEv.matches = [];
    deletedMatchIds = [];
    refreshAwardSelects();

    document.getElementById('evEditorTitle').textContent = curEv.id ? ('Турнир #' + curEv.id + ': ' + curEv.name) : 'Новый турнир';
    document.getElementById('evName').value = curEv.name || '';
    evStatusSel.value = curEv.status || 'upcoming';
    document.getElementById('evPrize').value = curEv.prize || '';
    document.getElementById('evDateStart').value = curEv.dateStart || '';
    document.getElementById('evDateEnd').value = curEv.dateEnd || '';
    evBannerFile.value = '';
    evBannerPrev.innerHTML = curEv.banner ? '<img alt="" ' + S(curEv.banner) + '/>' : 'Нет фото';
    document.getElementById('evP1').value = curEv.prizes.p1 || '';
    document.getElementById('evP2').value = curEv.prizes.p2 || '';
    document.getElementById('evP3').value = curEv.prizes.p3 || '';
    document.getElementById('evPMvp').value = curEv.prizes.mvp || '';
    document.getElementById('evWin1').value = curEv.awards.win1 ? String(curEv.awards.win1) : '';
    document.getElementById('evWin2').value = curEv.awards.win2 ? String(curEv.awards.win2) : '';
    document.getElementById('evWin3').value = curEv.awards.win3 ? String(curEv.awards.win3) : '';
    document.getElementById('evMvp').value = curEv.awards.mvp ? String(curEv.awards.mvp) : '';

    document.getElementById('evMatchFormBox').style.display = 'none';
    renderTeamsChecklist(); renderGroupsEditor(); renderBracketEditor(); renderMatchesList();
    cabLoadEvent();
    document.getElementById('evEditorWrap').style.display = 'block';
    document.body.classList.add('cab-open');
    evMsgEl.className = 'adm-status';
    document.querySelector('[data-evtab="info"]').click();
    window.scrollTo(0, 0);
  }
  document.getElementById('evNewBtn').addEventListener('click', function () { openEventEditor(null); });

  // ==================== ГЕНЕРАТОРЫ СТРАНИЦ ТУРНИРОВ, МАТЧЕЙ, КАЛЕНДАРЯ, КАРТ ====================
  var SHARE_STYLE_EV = '<style>\n.ev-awards .panel-body { display: flex; flex-direction: column; gap: 16px; }\n' +
    '.podium--teams { display: grid; grid-template-columns: 1fr 1.15fr 1fr; gap: 12px; align-items: end; }\n' +
    '.podium-card { display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 16px 12px; border-radius: 6px; background: var(--surface-2); border: 1px solid var(--border); text-decoration: none; transition: transform .15s ease, border-color .15s ease; }\n' +
    '.podium-card:hover { transform: translateY(-2px); border-color: rgba(255,255,255,.3); }\n' +
    '.podium-card.gold { border-color: rgba(251,191,36,.55); background: linear-gradient(180deg, rgba(251,191,36,.13), transparent 70%); padding-top: 26px; box-shadow: 0 10px 26px rgba(251,191,36,.10); }\n' +
    '.podium-card.silver { border-color: rgba(203,213,225,.45); }\n' +
    '.podium-card.bronze { border-color: rgba(217,119,6,.45); }\n' +
    '.podium-medal { display: inline-flex; }\n.podium-medal svg { width: 38px; height: 38px; }\n' +
    '.podium-place { font-size: 10px; letter-spacing: 1.6px; text-transform: uppercase; color: var(--dim); }\n' +
    '.podium-nick { font-size: 15px; font-weight: 800; color: #fff; text-align: center; }\n' +
    '.podium-team { font-size: 10px; letter-spacing: .8px; color: var(--dim); }\n.podium-card img { border-radius: 4px; }\n' +
    '.mvp-strip { display: flex; align-items: center; gap: 13px; padding: 14px 16px; border-radius: 6px; text-decoration: none; background: linear-gradient(100deg, rgba(120,12,20,.35), rgba(20,14,16,.9)); border: 1px solid rgba(190,30,40,.4); transition: border-color .15s ease, transform .15s ease; }\n' +
    '.mvp-strip:hover { border-color: rgba(251,191,36,.55); transform: translateY(-1px); }\n' +
    '.mvp-strip-badge svg { width: 30px; height: 30px; display: block; }\n' +
    '.mvp-strip-ava { width: 44px; height: 44px; border-radius: 4px; object-fit: cover; background: #1a1f29; }\n' +
    '.mvp-strip-ava--txt { display: flex; align-items: center; justify-content: center; font-weight: 800; color: #fff; }\n' +
    '.mvp-strip-info { display: flex; flex-direction: column; gap: 2px; }\n' +
    '.mvp-strip-cap { font-size: 10px; letter-spacing: 2.2px; text-transform: uppercase; color: #fbbf24; }\n' +
    '.mvp-strip-nick { font-size: 18px; font-weight: 800; color: #fff; }\n.mvp-strip-nick b { color: var(--dim); font-size: 12px; font-weight: 600; }\n' +
    '.mvp-strip-prize { margin-left: auto; font-size: 14px; font-weight: 800; color: #4ade80; }\n.mvp-strip-arrow { color: rgba(255,255,255,.35); font-size: 18px; }\n' +
    '@media (max-width: 760px) { .podium--teams { grid-template-columns: 1fr; } .mvp-strip-prize { display: none; } }\n</style>\n';

  function shareBlockHtml(relUrl, ogUrl, title) {
    var eu = encodeURIComponent(ogUrl), et = encodeURIComponent(title);
    return '<div class="ol-share-block"><div class="share-bar"><span class="share-cap">Поделиться</span>' +
      '<a class="share-btn is-tg" ' + H('https://' + 't.me/share/url?url=' + eu + '&amp;text=' + et) + ' rel="noopener" target="_blank" title="В Telegram">Telegram</a>' +
      '<a class="share-btn is-vk" ' + H('https://' + 'vk.com/share.php?url=' + eu + '&amp;title=' + et) + ' rel="noopener" target="_blank" title="ВКонтакте">ВКонтакте</a>' +
      '<button class="share-btn is-copy" data-url="' + esc(relUrl) + '" onclick="olCopyShare(this)" type="button"><span>Копировать ссылку</span></button>' +
      '</div></div>\n';
  }

  function shieldSvg(place, c1, c2, c3, strokeCol) {
    var gid = 'mz' + place + '999';
    return '<svg aria-hidden="true" height="40" viewbox="0 0 48 48" width="40"><defs><lineargradient id="' + gid + '" x1="0" x2=".7" y1="0" y2="1">' +
      '<stop offset="0" stop-color="' + c1 + '"></stop><stop offset=".55" stop-color="' + c2 + '"></stop><stop offset="1" stop-color="' + c3 + '"></stop>' +
      '</lineargradient></defs><path d="M24 5 38 10v12c0 8-6.2 13.6-14 16.5C16.2 35.6 10 30 10 22V10L24 5Z" fill="url(#' + gid + ')" stroke="rgba(0,0,0,.35)" stroke-width="1.2"></path>' +
      '<text fill="rgba(0,0,0,.55)" font-family="Oswald, sans-serif" font-size="15" font-weight="700" text-anchor="middle" x="24" y="27">' + place + '</text>' +
      '<path d="M14 40h20" stroke="' + strokeCol + '" stroke-linecap="round" stroke-width="2.4"></path></svg>';
  }


  // ==================== ГЕНЕРАТОРЫ СТРАНИЦ: ФОРМАТЫ, ВКЛАДКИ, ПО-КАРТНАЯ СТАТА (Шаг 4) ====================
  var AIM_STYLE = "<style>\n.ev-hero { padding: 22px; }\n.ev-hero h1 { font-size: 28px; margin: 0 0 10px; color: #fff; letter-spacing: -.3px; }\n.ev-hero-meta { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; font-size: 12px; color: var(--dim); }\n.ev-badge { padding: 3px 9px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface-2); font-size: 10px; text-transform: uppercase; letter-spacing: 1px; }\n.ev-badge.is-done { color: #4ade80; border-color: rgba(74,222,128,.35); }\n.aim-champ { display: flex; align-items: center; gap: 12px; margin-top: 16px; padding: 12px 16px; border-radius: 6px;\n  background: linear-gradient(135deg, rgba(251,191,36,.14), rgba(251,191,36,.03)); border: 1px solid rgba(251,191,36,.35); width: fit-content; }\n.aim-champ-cup { font-size: 26px; }\n.aim-champ-cap { font-size: 10px; letter-spacing: 2px; text-transform: uppercase; color: #fbbf24; }\n.aim-champ-name { font-size: 20px; font-weight: 800; color: #fff; text-decoration: none; }\n.aim-champ-name:hover { color: #fbbf24; }\n\n.podium { display: grid; grid-template-columns: 1fr 1.2fr 1fr; gap: 12px; align-items: end; }\n.podium-card { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 16px 12px; border-radius: 6px;\n  background: var(--surface-2); border: 1px solid var(--border); text-decoration: none; }\n.podium-card.gold { border-color: rgba(251,191,36,.5); background: linear-gradient(180deg, rgba(251,191,36,.12), transparent); padding-top: 24px; }\n.podium-card.silver { border-color: rgba(203,213,225,.4); }\n.podium-card.bronze { border-color: rgba(217,119,6,.4); }\n.podium-medal { font-size: 24px; }\n.podium-place { font-size: 10px; letter-spacing: 1.6px; text-transform: uppercase; color: var(--dim); }\n.podium-nick { font-size: 16px; font-weight: 800; color: #fff; }\n.podium-team { font-size: 10px; letter-spacing: 1px; color: var(--dim); }\n\n.bracket-scroll { overflow-x: auto; padding: 6px 2px 14px; }\n.bracket { display: flex; gap: 34px; min-width: max-content; }\n.bracket-col { display: flex; flex-direction: column; gap: 10px; }\n.bracket-round { font-size: 10px; letter-spacing: 2px; text-transform: uppercase; color: #ef4444; font-weight: 700; }\n.bracket-matches { display: flex; flex-direction: column; justify-content: space-around; gap: 18px; flex: 1; }\n.bracket-match { display: flex; flex-direction: column; gap: 4px; position: relative; }\n.bracket-match::after { content: ''; position: absolute; left: 100%; top: 50%; width: 34px; height: 1px; background: rgba(255,255,255,.14); }\n.bracket-col:last-child .bracket-match::after { display: none; }\n.bb-row { display: flex; align-items: center; gap: 8px; padding: 7px 10px; border-radius: 3px; min-width: 210px;\n  background: var(--surface-2); border: 1px solid var(--border); border-left: 3px solid rgba(239,68,68,.55);\n  text-decoration: none; color: var(--dim); font-size: 12px; }\n.bb-row.is-win { color: #fff; border-left-color: #4ade80; background: rgba(74,222,128,.07); }\n.bb-ava { width: 20px; height: 20px; border-radius: 3px; object-fit: cover; background: #1a1f29; flex: 0 0 auto; }\n.bb-ava--txt { display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 700; color: #fff; }\n.bb-nick { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.bb-team { font-size: 9px; letter-spacing: .6px; color: var(--dim); }\n@media (max-width: 700px) {\n  .podium { grid-template-columns: 1fr; }\n  .ev-hero h1 { font-size: 22px; }\n}\n\n.aim-theme .panel { background: linear-gradient(180deg, #17090b, #0c0607); border: 1px solid rgba(190,30,40,.34); box-shadow: 0 10px 26px rgba(0,0,0,.45); }\n.aim-theme .panel-head { background: linear-gradient(90deg, rgba(120,12,20,.95), rgba(40,6,9,.92)); border-bottom: 1px solid rgba(190,30,40,.4); color: #ffd6d9; }\n.aim-theme .ev-badge { border-color: rgba(190,30,40,.45); background: rgba(120,12,20,.25); color: #ffc2c7; }\n.aim-theme .ev-badge--prize { color: #ffd97a; border-color: rgba(251,191,36,.5); background: rgba(251,191,36,.10); }\n.aim-theme .ev-hero { background: radial-gradient(900px 220px at 12% 0%, rgba(190,20,35,.20), transparent 70%); }\n.aim-theme .ev-hero h1 { color: #fff; text-shadow: 0 6px 24px rgba(190,20,35,.45); }\n.aim-theme .aim-champ { background: linear-gradient(135deg, rgba(190,20,35,.20), rgba(120,8,16,.06)); border-color: rgba(220,40,55,.45); }\n.aim-theme .aim-champ-cap { color: #ff8f98; }\n.aim-theme .aim-champ-name { color: #fff; }\n.aim-theme .podium-card { background: linear-gradient(180deg, rgba(120,12,20,.22), rgba(20,8,10,.85)); border-color: rgba(190,30,40,.35); }\n.aim-theme .podium-card.gold { border-color: rgba(251,191,36,.55); background: linear-gradient(180deg, rgba(251,191,36,.14), rgba(120,12,20,.20)); }\n.aim-theme .podium-card.silver { border-color: rgba(203,213,225,.45); }\n.aim-theme .podium-card.bronze { border-color: rgba(217,119,6,.45); }\n.aim-theme .bracket-round { color: #ff5563; text-shadow: 0 0 14px rgba(239,68,68,.35); }\n.aim-theme .bb-row { background: rgba(120,12,20,.16); border-color: rgba(190,30,40,.28); border-left-color: rgba(255,70,85,.7); }\n.aim-theme .bb-row.is-win { background: rgba(34,197,94,.10); border-left-color: #4ade80; color: #fff; }\n.aim-theme .bracket-match::after { background: rgba(190,30,40,.4); }\n.aim-champ-medal { display: inline-flex; }\n.aim-champ-medal svg { width: 42px; height: 42px; }\n.podium-medal { display: inline-flex; }\n.podium-medal svg { width: 38px; height: 38px; }\n</style>";
  function evFormatLabel(ev) {
    var f = ev.format, r = ev.rules || {}, br = ev.bracket || {};
    var hasLower = br.lower && br.lower.length;
    if (f === 'swiss_playoff') return 'Swiss + Playoff';
    if (f === 'swiss_only') return 'Swiss';
    if (f === 'groups_playoff') return 'Groups + Playoff';
    if (f === 'round_robin') return 'League';
    if (f === 'aim_1v1') return '1v1 Aim Cup';
    if (f === 'playoff_only') return (r.brType === 'single' || (!r.brType && !hasLower)) ? 'Single Elim' : 'Double Elim';
    if (ev.groups && ev.groups.length) return 'Groups + Playoff';
    if (hasLower) return 'Double Elim';
    if (br.upper && br.upper.length) return 'Single Elim';
    return '';
  }
  function evFormatChipHtml(ev) {
    var l = evFormatLabel(ev); if (!l) return '';
    var cls = (ev.format === 'swiss_playoff' || ev.format === 'swiss_only') ? ' fmt-chip--swiss' : (ev.format === 'round_robin' ? ' fmt-chip--league' : '');
    return '<span class="fmt-chip' + cls + '">' + esc(l) + '</span>';
  }
  function evIsSwiss(ev) { return ev.format === 'swiss_playoff' || ev.format === 'swiss_only'; }
  function evStandingsOf(ev, pw, pl, pd) {
    var withDraw = pd !== undefined;
    var tab = {};
    (ev.teams || []).forEach(function (id) { tab[String(id)] = { id: String(id), w: 0, l: 0, d: 0, diff: 0, played: 0, form: [] }; });
    (ev.matches || []).filter(function (m) { return m.round; }).slice().reverse().forEach(function (m) {
      var a = tab[String(m.teamA)], b = tab[String(m.teamB)];
      if (m.status === 'upcoming' || !a || !b) return;
      var sa = parseInt(m.scoreA, 10) || 0, sb = parseInt(m.scoreB, 10) || 0; if (sa === sb && !withDraw) return;
      var d = 0;
      if (m.maps && m.maps.length) m.maps.forEach(function (mp) { d += (parseInt(mp.scoreA, 10) || 0) - (parseInt(mp.scoreB, 10) || 0); }); else d = sa - sb;
      a.played++; b.played++; a.diff += d; b.diff -= d;
      if (sa === sb) { a.d++; b.d++; a.form.push('d'); b.form.push('d'); } else if (sa > sb) { a.w++; b.l++; a.form.push('w'); b.form.push('l'); } else { b.w++; a.l++; a.form.push('l'); b.form.push('w'); }
    });
    return Object.keys(tab).map(function (k) {
      var t = tab[k]; t.pts = t.w * (pw || 0) + t.l * (pl || 0) + t.d * (pd || 0);
      var i = state.ranking.findIndex(function (x) { return String(x.id) === t.id; }); t.seed = i < 0 ? 999 : i; return t;
    });
  }
  function evTeamRowHtml(t) {
    var tm = teamById(t.id);
    return '<span class="sw-team">' + (tm && tm.logo ? '<img alt="" ' + S(tm.logo) + '/>' : '') + '<b>' + esc(tm ? tm.name : ('Команда #' + t.id)) + '</b></span>';
  }
  function evRoundsHtml(ev, prefix) {
    var by = {}, mx = 0;
    (ev.matches || []).forEach(function (m) { var r = parseInt(m.round, 10); if (!r) return; (by[r] = by[r] || []).push(m); if (r > mx) mx = r; });
    if (!mx) return '';
    var h = '<div class="sw-rounds">';
    for (var r = 1; r <= mx; r++) {
      h += '<div class="sw-round' + (r === mx ? ' is-current' : '') + '"><div class="sw-round-title">' + prefix + ' ' + r + '</div>';
      (by[r] || []).slice().reverse().forEach(function (m) {
        var tA = teamById(m.teamA), tB = teamById(m.teamB), fin = m.status !== 'upcoming';
        var sa = parseInt(m.scoreA, 10) || 0, sb = parseInt(m.scoreB, 10) || 0;
        var ca = fin && sa > sb ? ' is-win' : (fin && sb > sa ? ' is-lose' : ''), cb = fin && sb > sa ? ' is-win' : (fin && sa > sb ? ' is-lose' : '');
        function row(t, cls, sc) { return '<div class="sw-pair-row' + cls + '">' + (t && t.logo ? '<img alt="" ' + S(t.logo) + '/>' : '') + '<b>' + esc(t ? teamTag(t) : 'TBD') + '</b><i>' + (fin ? sc : '–') + '</i></div>'; }
        h += '<a class="sw-pair" ' + H('match-' + m.id + '.html') + '>' + row(tA, ca, sa) + row(tB, cb, sb) + '</a>';
      });
      h += '</div>';
    }
    return h + '</div>';
  }
  function evSwissPanel(ev) {
    if (!evIsSwiss(ev) || !(ev.teams || []).length) return '';
    var r = ev.rules || {}, winsTo = parseInt(r.swWins, 10) || 3;
    var t = evStandingsOf(ev, 0, 0).map(function (x) { x.status = x.w >= winsTo ? 'adv' : (x.l >= winsTo ? 'elim' : 'live'); return x; });
    t.sort(function (x, y) { return (y.w - x.w) || (x.l - y.l) || (y.diff - x.diff) || (x.seed - y.seed); });
    var h = '<div class="sw-table"><div class="sw-head"><span>#</span><span>Команда</span><span>В-П</span><span>Диф</span><span>И</span><span>Статус</span></div>';
    var adv = parseInt(r.swAdvance, 10) || 8;
    t.forEach(function (x, i) {
      if (ev.format === 'swiss_playoff' && t.length > adv && i === adv) h += '<div class="sw-cut" data-label="Плей-офф (топ-' + adv + ')"></div>';
      var cls = x.status === 'adv' ? ' sw-row--adv' : (x.status === 'elim' ? ' sw-row--elim' : '');
      var rc = x.status === 'adv' ? ' is-win' : (x.status === 'elim' ? ' is-loss' : '');
      var badge = x.status === 'adv' ? '<span class="st-badge st-badge--adv">Выход</span>' : (x.status === 'elim' ? '<span class="st-badge st-badge--elim">Выбыла</span>' : '<span class="st-badge st-badge--live">В игре</span>');
      h += '<a class="sw-row' + cls + '" ' + H('team-' + x.id + '.html') + '><span class="sw-pos">' + (i + 1) + '</span>' + evTeamRowHtml(x) +
        '<span class="sw-num"><span class="sw-rec' + rc + '">' + x.w + '-' + x.l + '</span></span>' +
        '<span class="sw-num sw-diff' + (x.diff > 0 ? ' is-pos' : (x.diff < 0 ? ' is-neg' : '')) + '">' + (x.diff > 0 ? '+' : '') + x.diff + '</span>' +
        '<span class="sw-num">' + x.played + '</span><span class="sw-st">' + badge + '</span></a>';
    });
    h += '</div>';
    var out = '<div class="panel">\n<div class="panel-head">Швейцарская система</div>\n' + h + '\n</div>\n';
    var rounds = evRoundsHtml(ev, 'Round');
    if (rounds) out += '<div class="panel">\n<div class="panel-head">Раунды</div>\n' + rounds + '\n</div>\n';
    var buckets = {};
    t.forEach(function (x) { var k = x.status === 'elim' ? 'out' : (x.w + '-' + x.l); (buckets[k] = buckets[k] || { st: x.status, list: [] }).list.push(x); });
    var keys = Object.keys(buckets).sort(function (a, b) {
      if (a === 'out') return 1; if (b === 'out') return -1;
      var as = a.split('-'), bs = b.split('-'); return (parseInt(bs[0], 10) - parseInt(as[0], 10)) || (parseInt(as[1], 10) - parseInt(bs[1], 10));
    });
    if (t.some(function (x) { return x.played; })) {
      out += '<div class="panel">\n<div class="panel-head">Группы по рекордам</div>\n<div class="sw-buckets">' + keys.map(function (k) {
        var b = buckets[k], cls = b.st === 'adv' ? ' sw-bucket--adv' : (k === 'out' ? ' sw-bucket--elim' : ' sw-bucket--mid');
        return '<div class="sw-bucket' + cls + '"><div class="sw-bucket-head">' + (k === 'out' ? 'Выбыли' : k) + '<span>' + b.list.length + '</span></div>' +
          b.list.map(function (x) { var tm = teamById(x.id); return '<a class="sw-bucket-team" ' + H('team-' + x.id + '.html') + '>' + (tm && tm.logo ? '<img alt="" ' + S(tm.logo) + '/>' : '') + esc(tm ? teamTag(tm) : x.id) + '</a>'; }).join('') + '</div>';
      }).join('') + '</div>\n</div>\n';
    }
    return out;
  }
  function evLeaguePanel(ev) {
    if (ev.format !== 'round_robin' || !(ev.teams || []).length) return '';
    var r = ev.rules || {}, pw = r.lgPtsWin === undefined ? 3 : parseInt(r.lgPtsWin, 10) || 0, pl = parseInt(r.lgPtsLoss, 10) || 0, pd = r.lgPtsDraw === undefined ? 1 : parseInt(r.lgPtsDraw, 10) || 0;
    var prize = r.lgPrizeZone === undefined ? 3 : parseInt(r.lgPrizeZone, 10) || 0, rel = parseInt(r.lgRelZone, 10) || 0;
    var t = evStandingsOf(ev, pw, pl, pd);
    t.sort(function (x, y) { return (y.pts - x.pts) || (y.diff - x.diff) || (x.seed - y.seed); });
    var h = '<div class="sw-table"><div class="sw-head"><span>#</span><span>Команда</span><span>В-П</span><span>Раунды ±</span><span>Очки</span><span>Форма</span></div>';
    t.forEach(function (x, i) {
      var zone = i < prize ? ' sw-row--zone-top' : ((rel && i >= t.length - rel) ? ' sw-row--elim' : '');
      var form = x.form.slice(-5).map(function (f) { return '<i class="' + f + '"></i>'; }).join('');
      h += '<a class="sw-row' + zone + '" ' + H('team-' + x.id + '.html') + '><span class="sw-pos">' + (i + 1) + '</span>' + evTeamRowHtml(x) +
        '<span class="sw-num"><span class="sw-rec">' + (x.d ? x.w + '-' + x.d + '-' + x.l : x.w + '-' + x.l) + '</span></span>' +
        '<span class="sw-num sw-diff' + (x.diff > 0 ? ' is-pos' : (x.diff < 0 ? ' is-neg' : '')) + '">' + (x.diff > 0 ? '+' : '') + x.diff + '</span>' +
        '<span class="sw-num"><b>' + x.pts + '</b></span><span class="sw-st"><span class="lg-form">' + form + '</span></span></a>';
    });
    h += '</div>';
    var out = '<div class="panel">\n<div class="panel-head">Турнирная таблица</div>\n' + h + '\n</div>\n';
    var sched = evRoundsHtml(ev, 'Тур');
    if (sched) out += '<div class="panel">\n<div class="panel-head">Расписание туров</div>\n' + sched + '\n</div>\n';
    return out;
  }
  // Топ игроков турнира: та же модель, что в players.html и профилях (collectStatEntries -> calcPlayerStat,
  // средневзвешенно по раундам карт), поэтому Rating/KAST/ADR/Impact совпадают везде.
  function evTopPlayersPanel(ev) {
    var agg = evAggPlayerStats([ev]);
    var list = Object.keys(agg).map(function (k) { return agg[k]; }).filter(function (p) { return p.matches > 0 && (p.k + p.d + p.a > 0 || p.rating > 0); });
    if (!list.length) return '';
    var defs = [
      ['Rating 3.0', function (p) { return p.rating; }, function (v) { return v.toFixed(2); }, function () { return 'is-green'; }],
      ['ADR', function (p) { return p.adr; }, function (v) { return v.toFixed(1); }, function () { return 'is-green'; }],
      ['K-D Diff', function (p) { return p.k - p.d; }, function (v) { return (v > 0 ? '+' : '') + Math.round(v); }, function () { return 'is-cyan'; }],
      ['Total kills', function (p) { return p.k; }, function (v) { return String(Math.round(v)); }, function () { return 'is-cyan'; }],
      ['K/D', function (p) { return p.kd; }, function (v) { return v.toFixed(2); }, function () { return 'is-cyan'; }],
      ['KAST', function (p) { return p.kast; }, function (v) { return v.toFixed(1) + '%'; }, function () { return 'is-cyan'; }],
      ['Impact', function (p) { return p.impact; }, function (v) { return v.toFixed(2); }, function () { return 'is-green'; }]
    ];
    var cards = defs.map(function (df) {
      var top = list.slice().sort(function (x, y) { return df[1](y) - df[1](x); }).slice(0, 5);
      return '<div class="tt-card">\n<div class="tt-head">' + df[0] + '</div>\n' + top.map(function (p, i) {
        var v = df[1](p);
        return '<a class="tt-row" ' + H('player-' + p.pid + '.html') + '>\n<span class="tt-pos">' + (i + 1) + '</span>\n<span class="tt-name">' + esc(playerNick(p.pid)) + '</span>\n<span class="tt-team">' + esc(playerTeamTag(p.pid)) + '</span>\n<span class="tt-val ' + df[3](v) + '">' + df[2](v) + '</span>\n</a>\n';
      }).join('') + '</div>\n';
    }).join('');
    return '<div class="panel">\n<div class="panel-head">Топ игроков турнира</div>\n<div class="panel-body">\n<div class="tt-grid">\n' + cards + '</div>\n</div>\n</div>\n';
  }
  // Страховка разметки: убирает лишние </div> (которые закрыли бы .main-content раньше времени)
  // и дописывает недостающие. Содержимое <script>, <style> и комментариев не трогается.
  function balanceDivs(page) {
    var sp = splitFront(page), body = sp.body;
    var re = /<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->|<div\b[^>]*>|<\/div\s*>/gi;
    var depth = 0, out = '', last = 0, m;
    while ((m = re.exec(body))) {
      var tok = m[0];
      if (/^<\/div/i.test(tok)) {
        if (depth === 0) { out += body.slice(last, m.index); last = m.index + tok.length; continue; }
        depth--;
      } else if (/^<div/i.test(tok)) depth++;
    }
    out += body.slice(last);
    while (depth-- > 0) out += '</div>\n';
    return sp.front + out;
  }
  function evAssembleTabs(ev, awards, prizes, stage, matchesHtml, hasMatches, stats) {
    var stLabel = ev.format === 'round_robin' ? 'Лига' : (ev.format === 'swiss_only' ? 'Швейцарка' : (ev.format === 'swiss_playoff' ? 'Швейцарка и сетка' : 'Сетка и группы'));
    var tabs = [];
    if (awards || prizes) tabs.push(['overview', 'Обзор', awards + prizes]);
    if (stage) tabs.push(['stage', stLabel, stage]);
    if (hasMatches) tabs.push(['matches', 'Матчи', matchesHtml]);
    if (stats) tabs.push(['stats', 'Статистика игроков', stats]);
    if (tabs.length < 2) return awards + prizes + stage + matchesHtml + stats;
    return '<div class="evn" id="evn">\n' + tabs.map(function (t, i) { return '<button class="evn-tab' + (i === 0 ? ' active' : '') + '" data-t="' + t[0] + '" type="button">' + t[1] + '</button>\n'; }).join('') + '</div>\n' +
      tabs.map(function (t, i) { return '<div class="evn-pane' + (i === 0 ? ' active' : '') + '" id="evn-' + t[0] + '">\n' + t[2] + '</div>\n'; }).join('') +
      '<script>\n(function () {\n  var tabs = document.querySelectorAll("#evn .evn-tab"), panes = document.querySelectorAll(".evn-pane");\n' +
      '  function show(id) {\n    tabs.forEach(function (t) { t.classList.toggle("active", t.getAttribute("data-t") === id); });\n    panes.forEach(function (p) { p.classList.toggle("active", p.id === "evn-" + id); });\n  }\n' +
      '  tabs.forEach(function (t) { t.addEventListener("click", function () { show(t.getAttribute("data-t")); }); });\n' +
      '  var h = (location.hash || "").slice(1);\n  if (h && document.getElementById("evn-" + h)) show(h);\n})();\n<' + '/script>\n';
  }
  function renderBracketMatchHtml(aId, sa, bId, sb, ev, key, bare) {
    var html = renderBracketMatchHtmlBase(aId, sa, bId, sb);
    if (bare) html = html.replace('<div class="po-item">', '<div style="position:relative;max-width:220px">');
    var lm = null;
    if (ev && key) (ev.matches || []).forEach(function (m) { if (m.slot === key && m.id) lm = m; });
    if (!lm) return html;
    var when = lm.status === 'upcoming' ? (String(lm.date || '').slice(0, 5) + ' ' + (lm.time || '')).trim() : (String(lm.date || '').slice(0, 5) + ' · ' + (lm.format || '')).replace(/^ · /, '');
    html = html.replace(/<a class="po-slot/g, '<span class="po-slot').replace(/<\/a>/g, '</span>').replace(new RegExp(' ?hr' + 'ef="team-[0-9]+\\.html"', 'g'), '');
    return html.replace('<div class="po-match">', '<div class="po-match' + (lm.status === 'upcoming' ? ' po-match--next' : '') + '" onclick="location=\'match-' + lm.id + '.html\'">')
      .replace(/<\/div><\/div>$/, '</div><a class="po-when' + (lm.status === 'upcoming' ? ' po-when--next' : '') + '" ' + H('match-' + lm.id + '.html') + '>' + esc(when) + '</a></div>');
  }
  function evPrizesPanelHtml(ev) {
    var pr = ev.prizes || {};
    if (!(pr.p1 || pr.p2 || pr.p3)) return '';
    function box(label, val, color) {
      return '<div style="background:var(--surface-2);border:1px solid var(--border);border-radius:4px;padding:16px;text-align:center"><div style="font-size:10px;color:var(--dim);text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">' + label + '</div><div style="font-size:20px;font-weight:800;color:' + color + '">' + esc(val) + '</div></div>\n';
    }
    var b = '';
    if (pr.p1) b += box('1-е место', pr.p1, 'var(--gold)');
    if (pr.p2) b += box('2-е место', pr.p2, '#cbd5e1');
    if (pr.p3) b += box('3-е место', pr.p3, '#d97706');
    return '<div class="panel">\n<div class="panel-head">Распределение призовых</div>\n<div class="panel-body">\n<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px">\n' + b + '</div>\n</div>\n</div>\n';
  }
  function buildAimEventPage(ev) {
    var dates = [ev.dateStart, ev.dateEnd].filter(Boolean).join(' — ');
    var aw = ev.awards || {}, st = ev.status;
    function pTag(pid) { return playerTeamTag(pid); }
    var champ = aw.win1 ? '<div class="aim-champ">\n<span class="aim-champ-medal">' + shieldSvg(1, '#ffe89a', '#f5b301', '#a87400', '#f5b301') + '</span>\n<div>\n<div class="aim-champ-cap">Чемпион</div>\n<a class="aim-champ-name" ' + H('player-' + aw.win1 + '.html') + '>' + esc(playerNick(aw.win1)) + '</a>\n</div>\n</div>\n' : '';
    var pod = '';
    [[2, 'silver', aw.win2, ['#f1f5f9', '#cbd5e1', '#7c8794', '#cbd5e1']], [1, 'gold', aw.win1, ['#ffe89a', '#f5b301', '#a87400', '#f5b301']], [3, 'bronze', aw.win3, ['#f6c99a', '#c97a3a', '#7a4418', '#c97a3a']]].forEach(function (p) {
      if (!p[2]) return;
      pod += '<a class="podium-card ' + p[1] + '" ' + H('player-' + p[2] + '.html') + '>\n<span class="podium-medal">' + shieldSvg(p[0], p[3][0], p[3][1], p[3][2], p[3][3]) + '</span>\n<span class="podium-place">' + p[0] + ' место</span>\n<span class="podium-nick">' + esc(playerNick(p[2])) + '</span>\n<span class="podium-team">' + esc(pTag(p[2])) + (ev.prizes && ev.prizes['p' + p[0]] ? ' · ' + esc(ev.prizes['p' + p[0]]) : '') + '</span> </a>\n';
    });
    var podHtml = pod ? '<div class="panel">\n<div class="panel-head">Призовые места</div>\n<div class="panel-body">\n<div class="podium">\n' + pod + '</div>\n</div>\n</div>\n' : '';
    var br = ev.bracket || { upper: [], lower: [], final: null };
    var upCols = (br.upper || []).map(function (r) { return { title: r.title, matches: r.matches || [] }; });
    if (br.final) upCols.push({ title: br.final.title || 'Гранд-финал', matches: [br.final] });
    var loCols = (br.lower || []).map(function (r) { return { title: r.title, matches: r.matches || [] }; });
    function bbRow(pid, win, sc) {
      var scHtml = (sc === '' || sc === undefined || sc === null) ? '' : '<span style="font-weight:800;font-variant-numeric:tabular-nums;color:' + (win ? '#fff' : 'var(--dim)') + '">' + esc(String(sc)) + '</span>';
      if (!pid) return '<span class="bb-row"><span class="bb-nick">TBD</span>' + scHtml + '</span>\n';
      var n = playerNick(pid);
      return '<a class="bb-row' + (win ? ' is-win' : '') + '" ' + H('player-' + pid + '.html') + '>\n<span class="bb-ava bb-ava--txt">' + esc(n.slice(0, 1).toUpperCase()) + '</span> <span class="bb-nick">' + esc(n) + '</span>\n' + (pTag(pid) ? '<span class="bb-team">' + esc(pTag(pid)) + '</span> ' : '') + scHtml + '</a>\n';
    }
    function bbCols(cols) {
      return '<div class="bracket" style="--rounds:' + cols.length + '">\n' + cols.map(function (c) {
        return '<div class="bracket-col">\n<div class="bracket-round">' + esc(c.title) + '</div>\n<div class="bracket-matches">\n' + c.matches.map(function (bm) {
          var na = parseInt(bm.sa, 10), nb = parseInt(bm.sb, 10), has = !isNaN(na) && !isNaN(nb);
          return '<div class="bracket-match">\n' + bbRow(bm.a, has && na > nb, has ? na : '') + bbRow(bm.b, has && nb > na, has ? nb : '') + '</div>\n';
        }).join('') + '</div>\n</div>\n';
      }).join('') + '</div>\n';
    }
    var bracket = '';
    if (upCols.length || loCols.length) {
      bracket = '<div class="panel">\n<div class="panel-head">Сетка турнира</div>\n<div class="panel-body">\n<div class="bracket-scroll">\n' +
        (upCols.length ? bbCols(upCols) : '') +
        (loCols.length ? '<div class="po-lower-label" style="margin:22px 0 12px">Нижняя сетка (Lower Bracket)</div>\n' + bbCols(loCols) : '') +
        '</div>\n</div>\n</div>\n';
    }
    var bannerHtml = ev.banner ? '<img alt="' + esc(ev.name) + '" ' + S(ev.banner) + ' style="display:block;width:100%;max-height:260px;object-fit:cover"/>\n' : '';
    return '---\nog_url: https://' + 'open-league.online/index.php?page=event&amp;id=' + ev.id + '\nactive: events.html\n---\n' +
      '<div class="aim-theme">\n<div class="panel">\n<div class="panel-head">' + esc(ev.name) + '</div>\n' + bannerHtml + '<div class="ev-hero">\n<div class="ev-hero-info">\n<h1>' + esc(ev.name) + '</h1>\n<div class="ev-hero-meta">\n' +
      (dates ? '<span>' + esc(dates) + '</span> ' : '') + '<span class="ev-badge' + (st === 'finished' ? ' is-done' : '') + '">' + esc(evStatusLabel(st)) + '</span>\n' +
      '<span class="ev-badge">Индивидуальный турнир · 1 vs 1</span>\n' + (ev.prize ? '<span class="ev-badge ev-badge--prize">Призовой фонд ' + esc(ev.prize) + '</span> ' : '') + '</div>\n' + champ + '</div>\n</div>\n</div>\n' +
      podHtml + evPrizesPanelHtml(ev) + bracket + AIM_STYLE + '</div>\n' +
      shareBlockHtml('event-' + ev.id + '.html', 'https://' + 'open-league.online/index.php?page=event&id=' + ev.id, ev.name);
  }
  function cabMapHasStats(m) {
    return (m.maps || []).some(function (mp) { return mp.stats && ((mp.stats.teamA || []).length || (mp.stats.teamB || []).length); });
  }
  function cabMatchTabsHtml(m, logoA, nameA, logoB, nameB, tableFn, stA, stB) {
    var maps = m.maps || [];
    var names = maps.map(function (mp) { return String(mp.map || '').trim().toLowerCase(); });
    var tabs = '<button class="tab-btn active" onclick="showStatTab(\'tab-overall\', this)">Общая</button>\n';
    var panes = '<!-- Вкладка ОБЩАЯ -->\n<div class="stat-content" id="tab-overall" style="display:block; padding: 20px;">\n<div class="match-stats-cols">\n' + tableFn(logoA, nameA, stA) + tableFn(logoB, nameB, stB) + '</div>\n</div>\n<!-- Вкладки ПО КАРТАМ -->\n';
    function mapSide(logo, name, rows, rounds) { return tableFn(logo, name, rows, rounds).split('background:var(--surface-2)').join('background:rgba(31, 34, 41, 0.9)'); }
    maps.forEach(function (mp, i) {
      var id = 'tab-map-' + (i + 1);
      var sa = (mp.stats && mp.stats.teamA) || [], sb = (mp.stats && mp.stats.teamB) || [];
      var dup = names.indexOf(names[i]) !== names.lastIndexOf(names[i]);
      tabs += '<button class="tab-btn" onclick="showStatTab(\'' + id + '\', this)">' + esc(mp.map) + (dup ? ' ' + (i + 1) : '') + '</button>\n';
      panes += '<div class="stat-content" id="' + id + '" style="display:none; padding: 20px; position: relative; background-image: url(\'' + mapImgOf(mp.map) + '\'); background-size: cover; background-position: center; border-radius: 0 0 4px 4px;">\n' +
        '<div style="position: absolute; top:0; left:0; width:100%; height:100%; background: rgba(15,17,21,0.75); z-index:1;"></div>\n' +
        '<div class="match-stats-cols" style="position: relative; z-index:2;">\n' + mapSide(logoA, nameA, sa, (parseInt(mp.scoreA, 10) || 0) + (parseInt(mp.scoreB, 10) || 0)) + mapSide(logoB, nameB, sb, (parseInt(mp.scoreA, 10) || 0) + (parseInt(mp.scoreB, 10) || 0)) + '</div>\n</div>\n';
    });
    return '<div class="panel-head">Scoreboard</div>\n<div class="tabs-nav">\n' + tabs + '</div>\n' + panes +
      '<script>\nfunction showStatTab(id, btn) {\n  document.querySelectorAll(".stat-content").forEach(function (el) { el.style.display = "none"; });\n  document.getElementById(id).style.display = "block";\n  document.querySelectorAll(".tab-btn").forEach(function (b) { b.classList.remove("active"); });\n  btn.classList.add("active");\n}\n<' + '/script>\n';
  }
  function collectStatEntries(allEvents, opts) {
    opts = opts || {};
    var out = [];
    allEvents.forEach(function (ev) {
      if (opts.tourId && ev.id !== opts.tourId) return;
      (ev.matches || []).forEach(function (m) {
        if (m.status !== 'finished') return;
        var tA = teamById(m.teamA), tB = teamById(m.teamB);
        var label = (tA ? teamTag(tA) : 'TBD') + ' vs ' + (tB ? teamTag(tB) : 'TBD');
        function push(rows, rounds, lbl, mapName) {
          (rows || []).forEach(function (s) {
            if (!s.pid) return;
            var e = {
              pid: String(s.pid), mid: m.id, label: lbl, map: mapName || '', rounds: rounds,
              k: parseFloat(s.k) || 0, d: parseFloat(s.d) || 0, a: parseFloat(s.a) || 0,
              kast: parseFloat(String(s.kast == null ? '' : s.kast).replace('%', '')) || 0,
              rating: parseFloat(s.rating) || 0
            };
            if (e.k + e.d + e.a === 0 && !e.rating) return;
            var parts = !mapName && cabMapHasStats(m) ? m.maps : null;
            var sum = { rating: 0, kast: 0, adr: 0, impact: 0 }, weight = 0;
            function add(k, d, a, r) {
              var x = calcPlayerStat(k, d, a, r);
              Object.keys(sum).forEach(function (key) { sum[key] += parseFloat(x[key]) * r; });
              weight += r;
            }
            (parts || []).forEach(function (mp) {
              var r = (parseInt(mp.scoreA, 10) || 0) + (parseInt(mp.scoreB, 10) || 0);
              var row = mp.stats && (mp.stats.teamA || []).concat(mp.stats.teamB || []).filter(function (z) { return String(z.pid) === e.pid; })[0];
              if (row && r && (+row.k || +row.d || +row.a)) add(row.k, row.d, row.a, r);
            });
            if (!weight && e.k + e.d + e.a > 0) add(e.k, e.d, e.a, rounds);
            if (weight) Object.keys(sum).forEach(function (key) { e[key] = sum[key] / weight; });
            out.push(e);
          });
        }
        if (opts.perMap && cabMapHasStats(m)) {
          m.maps.forEach(function (mp) {
            var r = Math.max(1, (parseInt(mp.scoreA, 10) || 0) + (parseInt(mp.scoreB, 10) || 0));
            if (mp.stats) { push(mp.stats.teamA, r, label + ' · ' + mp.map, mp.map); push(mp.stats.teamB, r, label + ' · ' + mp.map, mp.map); }
          });
        } else if (m.stats) {
          var rounds = matchRoundsOf(m);
          var oneMap = '';
          if (opts.perMap) {
            var nMaps = (m.maps || []).length, bo = parseInt(String(m.format || '').replace(/\D/g, ''), 10) || 1;
            if (nMaps > 1 || (nMaps === 0 && bo > 1)) return;
            if (nMaps === 1) oneMap = String(m.maps[0].map || '');
          }
          push(m.stats.teamA, rounds, label, oneMap); push(m.stats.teamB, rounds, label, oneMap);
        }
      });
    });
    return out;
  }
  function evTourTabs(allEvents, prefix, curId, inHead) {
    return '<div class="metric-tabs"' + (inHead ? ' style="margin:0"' : '') + '>' + '<a class="metric-tab' + (!curId ? ' is-active' : '') + '" ' + H(prefix + '.html') + '>Все турниры</a>' +
      allEvents.map(function (ev) { return '<a class="metric-tab' + (curId === ev.id ? ' is-active' : '') + '" ' + H(prefix + '-tour-' + ev.id + '.html') + '>' + esc(ev.name) + '</a>'; }).join('') + '</div>';
  }
  function buildRecordsPage(allEvents, tourId) {
    var ents = collectStatEntries(allEvents, { perMap: true, tourId: tourId });
    var defs = [
      { title: 'Лучший рейтинг за карту', val: function (e) { return e.rating; }, fmt: function (v) { return v.toFixed(2); }, cls: 'is-green' },
      { title: 'Лучший ADR за карту', val: function (e) { return e.adr || 0; }, fmt: function (v) { return v.toFixed(1); }, cls: 'is-green' },
      { title: 'Больше всех фрагов за карту', val: function (e) { return e.k; }, fmt: function (v) { return String(v); }, cls: 'is-red' },
      { title: 'Лучший K/D за карту', val: function (e) { return e.d > 0 ? e.k / e.d : e.k; }, fmt: function (v) { return v.toFixed(2); }, cls: 'is-cyan' },
      { title: 'Больше всех ассистов за карту', val: function (e) { return e.a; }, fmt: function (v) { return String(v); }, cls: 'is-gold' }
    ];
    var cards = defs.map(function (df) {
      var top = ents.filter(function (e) { return df.val(e) > 0; }).sort(function (x, y) { return df.val(y) - df.val(x); }).slice(0, 10);
      var body = top.length ? top.map(function (e, i) {
        return '<div class="record-row">\n<span class="record-pos">' + (i + 1) + '</span>\n' +
          '<a class="record-player" ' + H('player-' + e.pid + '.html') + '>' + esc(playerNick(e.pid)) + ' <span>' + esc(playerTeamTag(e.pid)) + '</span></a>\n' +
          '<a class="record-meta" ' + H('match-' + e.mid + '.html') + '>' + esc(e.map || e.label) + ' · ' + e.k + '/' + e.d + '/' + e.a + '</a>\n' +
          '<span class="record-val ' + df.cls + '">' + df.fmt(df.val(e)) + '</span>\n</div>\n';
      }).join('') : '<div class="ev-empty">Нет данных</div>\n';
      return '<div class="panel record-panel">\n<div class="panel-head">' + esc(df.title) + '</div>\n<div class="record-list">\n' + body + '</div>\n</div>\n';
    }).join('');
    return '---\nog_url: https://' + 'open-league.online/index.php?page=records\nactive: records.html\n---\n' +
      '<div class="panel">\n<div class="panel-head">Records\n' + evTourTabs(allEvents, 'records', tourId, true) + '\n</div>\n</div>\n' +
      '<div class="records-grid">\n' + cards + '</div>\n';
  }
  function buildMapsPage(allEvents, tourId) {
    var stat = {}, wr = {};
    MAPS.forEach(function (mp) { stat[mp.key] = { games: 0, bans: 0, rounds: 0, winsA: 0, winsB: 0 }; });
    allEvents.forEach(function (ev) {
      if (tourId && ev.id !== tourId) return;
      (ev.matches || []).forEach(function (m) {
        if (m.status !== 'finished') return;
        ((m.veto && m.veto.bans) || []).forEach(function (b) { if (stat[b.map]) stat[b.map].bans++; });
        (m.maps || []).forEach(function (mp) {
          var s = stat[mp.map]; if (!s) return;
          s.games++; s.rounds += (mp.scoreA || 0) + (mp.scoreB || 0);
          if (mp.scoreA > mp.scoreB) s.winsA++; else if (mp.scoreB > mp.scoreA) s.winsB++;
          [m.teamA, m.teamB].forEach(function (tid, idx) {
            if (!wr[tid]) wr[tid] = {};
            if (!wr[tid][mp.map]) wr[tid][mp.map] = { w: 0, t: 0 };
            wr[tid][mp.map].t++;
            if ((idx === 0 && mp.scoreA > mp.scoreB) || (idx === 1 && mp.scoreB > mp.scoreA)) wr[tid][mp.map].w++;
          });
        });
      });
    });
    var ents = collectStatEntries(allEvents, { perMap: true, tourId: tourId });
    var cards = MAPS.map(function (mp) {
      var s = stat[mp.key], avg = s.games ? (s.rounds / s.games).toFixed(1) : '0.0';
      var best = null, byPl = {};
      ents.forEach(function (e) {
        if (String(e.map).toLowerCase() !== String(mp.key).toLowerCase()) return;
        var a = byPl[e.pid] || (byPl[e.pid] = { pid: e.pid, k: 0, d: 0, rounds: 0, ratW: 0 });
        a.k += e.k; a.d += e.d; a.rounds += e.rounds; a.ratW += e.rating * e.rounds;
      });
      Object.keys(byPl).forEach(function (pid) {
        var a = byPl[pid];
        if (a.rounds <= 0) return;
        a.rating = a.ratW / a.rounds;
        if (!best || a.rating > best.rating) best = a;
      });
      var bestTag = best ? playerTeamTag(best.pid) : '';
      var bestHtml = best ? '<a class="map-best" ' + H('player-' + best.pid + '.html') + '>\n<span class="map-best-cap">Лучший игрок</span>\n<span class="map-best-name">' + esc(playerNick(best.pid)) + (bestTag ? ' · ' + esc(bestTag) : '') + '</span>\n<span class="map-best-meta">' + best.k + '/' + best.d + ' · рейтинг <b>' + best.rating.toFixed(2) + '</b></span>\n</a>\n' : '';
      return '<div class="map-card">\n<div class="map-card-img" style="background-image:url(\'' + mp.file + '\')">\n<span class="map-card-name">' + esc(mp.key) + '</span>\n</div>\n' +
        '<div class="map-card-body">\n<div class="map-stats-row"><span>Игр</span><b>' + s.games + '</b></div>\n' +
        '<div class="map-stats-row"><span>Банов</span><b class="is-red">' + s.bans + '</b></div>\n' +
        '<div class="map-stats-row"><span>Раундов в среднем</span><b>' + avg + '</b></div>\n' +
        '<div class="map-stats-row"><span>Побед A / B</span><b>' + s.winsA + ' / ' + s.winsB + '</b></div>\n</div>\n' + bestHtml + '</div>\n';
    }).join('');
    var ths = MAPS.map(function (mp) { return '<th style="background-image:url(\'' + mp.file + '\')"><span>' + esc(mp.key) + '</span></th>\n'; }).join('');
    var rows = state.ranking.map(function (t) {
      var tds = MAPS.map(function (mp) {
        var d = wr[t.id] && wr[t.id][mp.key];
        if (!d || !d.t) return '<td class="map-wr-empty">—</td>';
        var pct = Math.round((d.w / d.t) * 100), cls = pct >= 60 ? ' is-good' : (pct < 40 ? ' is-bad' : '');
        return '<td class="map-wr-cell' + cls + '">' + pct + '%<span>' + d.w + '/' + d.t + '</span></td>';
      }).join('');
      return '<tr>\n<td class="map-wr-team">' + esc(teamTag(t)) + '</td>\n' + tds + '\n</tr>\n';
    }).join('');
    return '---\nog_url: https://' + 'open-league.online/index.php?page=maps\nactive: maps.html\n---\n' +
      '<div class="panel">\n<div class="panel-head">Карты\n' + evTourTabs(allEvents, 'maps', tourId, true) + '\n</div>\n<div class="maps-grid">\n' + cards + '</div>\n</div>\n' +
      '<div class="panel">\n<div class="panel-head">Винрейт команд по картам</div>\n<div class="map-table-wrap">\n' +
      '<table class="map-wr-table"><thead><tr><th>Команда</th>\n' + ths + '</tr></thead><tbody>\n' + rows + '</tbody></table>\n</div>\n</div>\n';
  }
  function buildEventSharedPages(allEvents, treeItems) {
    treeItems.push(
      { path: 'data/events.json', mode: '100644', type: 'blob', content: JSON.stringify(allEvents, null, 1) + '\n' },
      { path: 'src/pages/main/events.html', mode: '100644', type: 'blob', content: buildEventsListPage(allEvents) },
      { path: 'src/pages/main/matches.html', mode: '100644', type: 'blob', content: buildMatchesListPage(allEvents) },
      { path: 'src/pages/main/calendar.html', mode: '100644', type: 'blob', content: buildCalendarPage(allEvents, null) },
      { path: 'src/pages/main/maps.html', mode: '100644', type: 'blob', content: buildMapsPage(allEvents, null) },
      { path: 'src/pages/main/records.html', mode: '100644', type: 'blob', content: buildRecordsPage(allEvents, null) },
      { path: 'src/pages/main/players.html', mode: '100644', type: 'blob', content: buildPlayersPage(allEvents) }
    );
    allEvents.forEach(function (ev) {
      treeItems.push(
        { path: 'src/pages/calendar/calendar-tour-' + ev.id + '.html', mode: '100644', type: 'blob', content: buildCalendarPage(allEvents, ev.id) },
        { path: 'src/pages/maps/maps-tour-' + ev.id + '.html', mode: '100644', type: 'blob', content: buildMapsPage(allEvents, ev.id) },
        { path: 'src/pages/records/records-tour-' + ev.id + '.html', mode: '100644', type: 'blob', content: buildRecordsPage(allEvents, ev.id) }
      );
    });
  }

  function buildEventsListPage(eventsArr) {
    var cntAll = eventsArr.length;
    var cntOn = eventsArr.filter(function (e) { return e.status === 'ongoing'; }).length;
    var cntUp = eventsArr.filter(function (e) { return e.status === 'upcoming'; }).length;
    var cntFin = eventsArr.filter(function (e) { return e.status === 'finished'; }).length;

    if (!cntAll) {
      return '---\nog_url: https://' + 'open-league.online/index.php?page=events\nactive: events.html\n---\n' +
        '<div class="panel">\n<div class="panel-head">Events</div>\n' + emptyState(ES_ICO.events, 'Турниров пока нет', 'Анонсы и результаты турниров появятся здесь.', ['calendar.html', 'Календарь матчей']) + '</div>\n';
    }

    var cards = eventsArr.map(function (ev) {
      var dates = [ev.dateStart, ev.dateEnd].filter(Boolean).join(' — ');
      var mCount = (ev.matches || []).length;
      var isAim = ev.format === 'aim_1v1';
      var tCount = isAim ? (ev.players || []).length : (ev.teams || []).length;
      var facts = [];
      if (mCount) facts.push('<span>' + mCount + ' ' + ruN(mCount, 'матч', 'матча', 'матчей') + '</span>');
      if (tCount) {
        var pl10 = tCount % 10, pl100 = tCount % 100;
        var plWord = (pl10 === 1 && pl100 !== 11) ? 'игрок' : ((pl10 >= 2 && pl10 <= 4 && (pl100 < 12 || pl100 > 14)) ? 'игрока' : 'игроков');
        facts.push('<span>' + tCount + ' ' + (isAim ? plWord : ruN(tCount, 'команда', 'команды', 'команд')) + '</span>');
      }
      if (dates) facts.push('<span>' + esc(dates) + '</span>');
      if (!mCount && !tCount) facts.push('<span>Матчи ещё не начались</span>');

      facts.unshift(evFormatChipHtml(ev));
      var thumb = ev.banner
        ? '<img alt="' + esc(ev.name) + '" loading="lazy" ' + S(ev.banner) + '/>\n'
        : SVG_TROPHY + '\n';

      var winTeam = (!isAim && ev.awards && ev.awards.win1) ? teamById(ev.awards.win1) : null;
      var winPlayer = (isAim && ev.awards && ev.awards.win1) ? playerNick(ev.awards.win1) : '';
      var rightHtml = (ev.status === 'finished' && isAim && winPlayer)
        ? '<div class="ev-winner">\n' + SVG_TROPHY + '\n<b style="color:#fff">' + esc(winPlayer) + '</b>\n</div>'
        : (ev.status === 'finished' && winTeam)
        ? '<div class="ev-winner">\n' + SVG_TROPHY + '\n<img alt="" ' + S(winTeam.logo) + ' style="width:16px;height:16px;object-fit:contain;border-radius:2px"/>\n<b style="color:#fff">' + esc(teamTag(winTeam)) + '</b>\n</div>'
        : '<div class="ev-cta">Смотреть →</div>';

      return '<a class="ev-card" data-status="' + esc(ev.status) + '" ' + H('event-' + ev.id + '.html') + '>\n' +
        '<div class="ev-thumb">\n' + thumb + '<span class="ev-chip ev-chip--' + esc(ev.status) + '">' + esc(evStatusLabel(ev.status)) + '</span>\n</div>\n' +
        '<div class="ev-body">\n<div class="ev-name">' + esc(ev.name) + '</div>\n' +
        '<div class="ev-facts">\n' + facts.join(' ') + ' </div>\n' +
        '<div class="ev-bottom">\n<div>\n<div class="ev-label">Призовой фонд</div>\n<div class="ev-prize">' + esc(ev.prize || '—') + '</div>\n</div>\n' +
        rightHtml + '\n</div>\n</div>\n</a>\n';
    }).join('');

    return '---\nog_url: https://' + 'open-league.online/index.php?page=events\nactive: events.html\n---\n' +
      '<div class="panel">\n<div class="panel-head">\nEvents\n<span style="font-size:11px;font-weight:600;text-transform:none;color:var(--dim)">' + cntAll + ' ' + ruN(cntAll, 'турнир', 'турнира', 'турниров') + '</span>\n</div>\n' +
      '<div class="panel-body">\n<div class="ev-tabs">\n' +
      '<button class="ev-tab active" data-filter="all">Все <span>' + cntAll + '</span></button>\n' +
      (cntOn ? '<button class="ev-tab" data-filter="ongoing">Идут <span>' + cntOn + '</span></button>\n' : '') +
      '<button class="ev-tab" data-filter="upcoming">Скоро <span>' + cntUp + '</span></button>\n' +
      '<button class="ev-tab" data-filter="finished">Завершены <span>' + cntFin + '</span></button>\n' +
      '</div>\n<div class="ev-grid" id="evGrid">\n' + cards + '</div>\n' +
      '<div class="ev-empty" id="evEmpty" style="display:none">В этой категории турниров нет</div>\n</div>\n</div>\n' +
      '<script>\n(function () {\n  var tabs = document.querySelectorAll(".ev-tab");\n  var cards = document.querySelectorAll("#evGrid .ev-card");\n  var empty = document.getElementById("evEmpty");\n' +
      '  tabs.forEach(function (tab) {\n    tab.addEventListener("click", function () {\n      var filter = tab.getAttribute("data-filter");\n' +
      '      tabs.forEach(function (t) { t.classList.remove("active"); });\n      tab.classList.add("active");\n      var visible = 0;\n' +
      '      cards.forEach(function (card) {\n        var show = filter === "all" || card.getAttribute("data-status") === filter;\n        card.style.display = show ? "" : "none";\n        if (show) visible++;\n      });\n      if (empty) empty.style.display = visible ? "none" : "block";\n    });\n  });\n})();\n<' + '/script>\n';
  }

  function renderBracketMatchHtmlBase(aId, sa, bId, sb) {
    var tA = aId ? teamById(aId) : null, tB = bId ? teamById(bId) : null;
    var nA = parseInt(sa, 10), nB = parseInt(sb, 10);
    var hasScore = !isNaN(nA) && !isNaN(nB);
    var loseA = hasScore && nA < nB ? ' po-slot--lose' : '';
    var loseB = hasScore && nB < nA ? ' po-slot--lose' : '';
    function slot(t, s, loseCls) {
      if (!t) return '<span class="po-slot po-slot--tbd"><span class="po-team"><span class="po-tag">TBD</span></span><span class="po-score">' + esc(s !== '' && s !== undefined ? s : '-') + '</span></span>';
      return '<a class="po-slot' + loseCls + '" ' + H('team-' + t.id + '.html') + ' title="' + esc(t.name) + '"><span class="po-team"><img ' + S(t.logo) + ' style="width:18px;height:18px;object-fit:contain;vertical-align:middle;border-radius:3px"/><span class="po-tag">' + esc(teamTag(t)) + '</span></span><span class="po-score">' + esc(s !== '' && s !== undefined ? s : '-') + '</span></a>';
    }
    return '<div class="po-item"><div class="po-match">' + slot(tA, sa, loseA) + slot(tB, sb, loseB) + '</div></div>';
  }

  function buildEventPage(ev) {
    if (ev.format === 'aim_1v1') return balanceDivs(buildAimEventPage(ev));
    var dates = [ev.dateStart, ev.dateEnd].filter(Boolean).join(' — ');
    var mCount = (ev.matches || []).length;
    var tCount = (ev.teams || []).length;
    var heroImg = ev.banner ? '<div class="ev-hero"><img alt="' + esc(ev.name) + '" ' + S(ev.banner) + '/></div>\n' : '';
    var win1 = ev.awards && ev.awards.win1 ? teamById(ev.awards.win1) : null;
    var win2 = ev.awards && ev.awards.win2 ? teamById(ev.awards.win2) : null;
    var win3 = ev.awards && ev.awards.win3 ? teamById(ev.awards.win3) : null;
    var mvpPid = ev.awards && ev.awards.mvp ? ev.awards.mvp : '';

    var winnerBox = (ev.status === 'finished' && win1)
      ? '<div class="event-winner-box" style="margin-top:20px;max-width:380px">\n' + SVG_TROPHY + '\n<div class="event-winner-text">Победитель: <b>' + esc(win1.name) + '</b></div>\n</div>\n'
      : '';

    var awardsHtml = '';
    if (win1 || win2 || win3 || mvpPid) {
      var pCards = '';
      if (win2) pCards += '<a class="podium-card silver" ' + H('team-' + win2.id + '.html') + '><span class="podium-medal">' + shieldSvg(2, '#f1f5f9', '#cbd5e1', '#7c8794', '#cbd5e1') + '</span><span class="podium-place">2 место</span><img ' + S(win2.logo) + ' style="width:46px;height:46px;object-fit:contain;vertical-align:middle;border-radius:3px"/><span class="podium-nick">' + esc(win2.name) + '</span><span class="podium-team">' + esc(teamTag(win2)) + (ev.prizes && ev.prizes.p2 ? ' · ' + esc(ev.prizes.p2) : '') + '</span></a>\n';
      if (win1) pCards += '<a class="podium-card gold" ' + H('team-' + win1.id + '.html') + '><span class="podium-medal">' + shieldSvg(1, '#ffe89a', '#f5b301', '#a87400', '#f5b301') + '</span><span class="podium-place">1 место</span><img ' + S(win1.logo) + ' style="width:46px;height:46px;object-fit:contain;vertical-align:middle;border-radius:3px"/><span class="podium-nick">' + esc(win1.name) + '</span><span class="podium-team">' + esc(teamTag(win1)) + (ev.prizes && ev.prizes.p1 ? ' · ' + esc(ev.prizes.p1) : '') + '</span></a>\n';
      if (win3) pCards += '<a class="podium-card bronze" ' + H('team-' + win3.id + '.html') + '><span class="podium-medal">' + shieldSvg(3, '#f6c99a', '#c97a3a', '#7a4418', '#c97a3a') + '</span><span class="podium-place">3 место</span><img ' + S(win3.logo) + ' style="width:46px;height:46px;object-fit:contain;vertical-align:middle;border-radius:3px"/><span class="podium-nick">' + esc(win3.name) + '</span><span class="podium-team">' + esc(teamTag(win3)) + (ev.prizes && ev.prizes.p3 ? ' · ' + esc(ev.prizes.p3) : '') + '</span></a>\n';
      var podiumBlock = pCards ? '<div class="podium podium--teams">\n' + pCards + '</div>\n' : '';
      var mvpBlock = '';
      if (mvpPid) {
        var mn = playerNick(mvpPid), mt = playerTeamTag(mvpPid);
        mvpBlock = '<a class="mvp-strip" ' + H('player-' + mvpPid + '.html') + '>\n' +
          '<span class="mvp-strip-badge"><svg aria-hidden="true" viewbox="0 0 32 32"><path d="M16 3 27 7v9.5c0 6-4.7 10.2-11 12.5C9.7 26.7 5 22.5 5 16.5V7l11-4Z" fill="#f5b301"></path><path d="m16 9.2 2.1 4.3 4.7.7-3.4 3.3.8 4.7-4.2-2.2-4.2 2.2.8-4.7-3.4-3.3 4.7-.7Z" fill="#3a2600"></path></svg></span>\n' +
          '<span class="mvp-strip-ava mvp-strip-ava--txt">' + esc(mn.slice(0, 1).toUpperCase()) + '</span>\n' +
          '<span class="mvp-strip-info"><span class="mvp-strip-cap">MVP турнира</span><span class="mvp-strip-nick">' + esc(mn) + (mt ? ' <b>· ' + esc(mt) + '</b>' : '') + '</span></span>\n' +
          (ev.prizes && ev.prizes.mvp ? '<span class="mvp-strip-prize">' + esc(ev.prizes.mvp) + '</span>\n' : '') +
          '<span class="mvp-strip-arrow">→</span>\n</a>\n';
      }
      awardsHtml = '<div class="panel ev-awards">\n<div class="panel-head">Победители турнира</div>\n<div class="panel-body">\n' + podiumBlock + mvpBlock + '</div>\n</div>\n';
    }

    var groupsHtml = '';
    if (ev.groups && ev.groups.length) {
      var gCards = ev.groups.map(function (grp) {
        var rows = (grp.rows || []).map(function (rw, idx) {
          var t = teamById(rw.teamId); if (!t) return '';
          var cls = rw.state === 'win' ? ' is-win' : (rw.state === 'loss' ? ' is-loss' : '');
          return '<a class="gs-row" ' + H('team-' + t.id + '.html') + '>\n<span class="gs-pos">' + (idx + 1) + '</span>\n' +
            flagImg(t.flag) + ' <img ' + S(t.logo) + ' style="width:20px;height:20px;object-fit:contain;vertical-align:middle;border-radius:3px"/> <span class="gs-name">' + esc(t.name) + '</span>\n' +
            '<span class="gs-rec' + cls + '">' + esc(rw.rec) + '</span>\n</a>\n';
        }).join('');
        return '<div style="background:var(--surface-2);border:1px solid var(--border);border-radius:4px;overflow:hidden">\n' +
          '<div style="padding:9px 14px;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:#fff;background:var(--surface-3);border-bottom:1px solid var(--border)">' + esc(grp.name) + '</div>\n' + rows + '</div>\n';
      }).join('');
      groupsHtml = '<div class="panel">\n<div class="panel-head">Групповой этап</div>\n<div class="panel-body">\n<div class="gs-grid">\n' + gCards + '</div>\n</div>\n</div>\n';
    }

    var bracketHtml = '';
    var br = ev.bracket || { upper: [], lower: [], final: null };
    if ((br.upper && br.upper.length) || (br.lower && br.lower.length) || br.final || br.third) {
      var hasLower = Boolean(br.lower && br.lower.length);
      var brRoundCls = function (rnds, ri, isUpper) {
        var n = (rnds[ri].matches || []).length;
        var nextN = rnds[ri + 1] ? (rnds[ri + 1].matches || []).length : (br.final ? 1 : 0);
        var cls = 'po-round';
        if (n === 2 && nextN === 1) cls += ' po-round--merge';
        if (isUpper && !hasLower && !br.final && ri === rnds.length - 1 && n === 1) cls += ' po-round--final';
        if (hasLower && br.final && ri === rnds.length - 1) cls += ' po-round--feed';
        return cls;
      };
      function rndsHtml(rnds, side) {
        if (!rnds || !rnds.length) return '';
        return '<div class="po-bracket">\n' + rnds.map(function (r, ri) {
          return '<div class="' + brRoundCls(rnds, ri, side === 'U') + '">\n<div class="po-head">' + esc(r.title) + '</div>\n<div class="po-body">\n' +
            (r.matches || []).map(function (bm, mi) { return renderBracketMatchHtml(bm.a, bm.sa, bm.b, bm.sb, ev, side + (ri + 1) + '-' + (mi + 1)); }).join('') +
            '\n</div>\n</div>\n';
        }).join('') + '</div>\n';
      }
      var finHtml = br.final
        ? '<div class="po-final po-round--final">\n<div class="po-head">' + esc(br.final.title || 'Grand Final') + '</div>\n<div class="po-body">\n' + renderBracketMatchHtml(br.final.a, br.final.sa, br.final.b, br.final.sb, ev, 'GF') + '\n</div>\n</div>\n'
        : '';
      var thirdHtml = br.third
        ? '<div class="po-lower-label" style="margin:22px 0 12px">' + esc(br.third.title || '3rd Place Match') + '</div>\n' + renderBracketMatchHtml(br.third.a, br.third.sa, br.third.b, br.third.sb, ev, '3RD', true) + '\n'
        : '';
      bracketHtml = '<div class="panel">\n<div class="panel-head">Плей-офф</div>\n<div class="panel-body">\n<div class="po-scroll">\n<div class="po-layout">\n' +
        '<div class="po-rows">\n' + rndsHtml(br.upper, 'U') + (hasLower ? '<div class="po-lower-label">Нижняя сетка (Lower Bracket)</div>\n' : '') + rndsHtml(br.lower, 'L') + '</div>\n' + finHtml +
        '</div>\n' + thirdHtml + '</div>\n<div class="po-legend">TBD — участник определится по ходу плей-офф. Нажмите на команду, чтобы открыть её профиль.</div>\n</div>\n</div>\n';
    }

    var prizesHtml = evPrizesPanelHtml(ev);

    var standingsHtml = '';
    if ((!ev.groups || !ev.groups.length) && tCount && !evIsSwiss(ev) && ev.format !== 'round_robin') {
      var stMap = {};
      ev.teams.forEach(function (tid) { stMap[tid] = { tid: tid, p: 0, w: 0, l: 0, mw: 0, ml: 0 }; });
      (ev.matches || []).forEach(function (m) {
        if (m.status !== 'finished') return;
        if (!stMap[m.teamA]) stMap[m.teamA] = { tid: m.teamA, p: 0, w: 0, l: 0, mw: 0, ml: 0 };
        if (!stMap[m.teamB]) stMap[m.teamB] = { tid: m.teamB, p: 0, w: 0, l: 0, mw: 0, ml: 0 };
        stMap[m.teamA].p++; stMap[m.teamB].p++;
        stMap[m.teamA].mw += m.scoreA; stMap[m.teamA].ml += m.scoreB;
        stMap[m.teamB].mw += m.scoreB; stMap[m.teamB].ml += m.scoreA;
        if (m.scoreA > m.scoreB) { stMap[m.teamA].w++; stMap[m.teamB].l++; }
        else if (m.scoreB > m.scoreA) { stMap[m.teamB].w++; stMap[m.teamA].l++; }
      });
      var stRows = Object.keys(stMap).map(function (k) { return stMap[k]; }).sort(function (a, b) {
        return (b.w - a.w) || ((b.mw - b.ml) - (a.mw - a.ml)) || (a.l - b.l);
      }).map(function (r, idx) {
        var t = teamById(r.tid); if (!t) return '';
        return '<tr onclick="location=\'team-' + t.id + '.html\'" style="cursor:pointer">\n' +
          '<td class="l" style="padding-left:20px;color:var(--dim);font-weight:700">' + (idx + 1) + '</td>\n' +
          '<td class="l"><div style="display:flex;align-items:center;gap:8px"><img ' + S(t.logo) + ' style="width:22px;height:22px;object-fit:contain;vertical-align:middle;border-radius:3px"/> <b style="color:#fff">' + esc(teamTag(t)) + '</b> <span style="color:var(--dim);font-size:11px">' + esc(t.name) + '</span></div></td>\n' +
          '<td>' + r.p + '</td><td style="color:var(--green);font-weight:700">' + r.w + '</td><td style="color:var(--red-hi);font-weight:700">' + r.l + '</td><td>' + r.mw + ' : ' + r.ml + '</td>\n</tr>\n';
      }).join('');
      standingsHtml = '<div class="panel">\n<div class="panel-head">Таблица участников</div>\n<table><thead><tr><th class="l" style="padding-left:20px">#</th><th class="l">Команда</th><th>И</th><th>В</th><th>П</th><th>Карты</th></tr></thead><tbody>\n' + stRows + '</tbody></table>\n</div>\n';
    }

    var matchesHtml = '';
    if (!mCount) {
      matchesHtml = '<div class="panel">\n<div class="panel-body" style="color:var(--dim);text-align:center;padding:24px">Матчей в этом турнире пока нет</div>\n</div>\n';
    } else {
      var mRows = ev.matches.map(function (m) {
        var tA = teamById(m.teamA), tB = teamById(m.teamB);
        var sc = m.status === 'upcoming' ? 'vs' : (m.scoreA + ' : ' + m.scoreB);
        return '<div class="match-row" onclick="location=\'match-' + m.id + '.html\'">\n' +
          '<div class="match-team">' + (tA ? '<img ' + S(tA.logo) + ' style="width:24px;height:24px;object-fit:contain;vertical-align:middle;border-radius:3px"/> ' + esc(teamTag(tA)) : 'TBD') + '</div>\n' +
          '<div><div class="match-score">' + esc(sc) + '</div><div class="match-meta">' + esc(m.format) + (m.stage ? ' · ' + esc(m.stage) : '') + '</div></div>\n' +
          '<div class="match-team right">' + (tB ? esc(teamTag(tB)) + ' <img ' + S(tB.logo) + ' style="width:24px;height:24px;object-fit:contain;vertical-align:middle;border-radius:3px"/>' : 'TBD') + '</div>\n</div>\n';
      }).join('');
      matchesHtml = '<div class="panel">\n<div class="panel-head">Матчи турнира</div>\n' + mRows + '</div>\n';
    }

    return balanceDivs('---\nog_url: https://' + 'open-league.online/index.php?page=event&amp;id=' + ev.id + '\nactive: events.html\n---\n' +
      '<div style="margin-bottom:16px"><a ' + H('events.html') + ' style="color:var(--red-hi);font-size:13px;text-decoration:none">← К списку турниров</a></div>\n' +
      '<div class="panel" style="border-radius:4px;margin-bottom:20px;overflow:hidden">\n' + heroImg +
      '<div class="ev-hero-info">\n<div class="status-' + esc(ev.status) + '" style="margin-bottom:12px"><span class="event-status-badge">' + esc(evStatusLabel(ev.status)) + '</span> ' + evFormatChipHtml(ev) + '</div>\n' +
      '<h1 class="ev-hero-title">' + esc(ev.name) + '</h1>\n' +
      '<div class="ev-hero-meta">\n<div><div class="ev-label">Призовой фонд</div><b style="color:var(--gold);font-size:17px">' + esc(ev.prize || '—') + '</b></div>\n' +
      (dates ? '<div><div class="ev-label">Даты</div><b style="color:#fff">' + esc(dates) + '</b></div>\n' : '') +
      '<div><div class="ev-label">Матчей</div><b style="color:#fff">' + mCount + '</b></div>\n' +
      '<div><div class="ev-label">Участников</div><b style="color:#fff">' + tCount + '</b></div>\n</div>\n' + winnerBox +
      '</div>\n</div>\n' + evAssembleTabs(ev, awardsHtml, prizesHtml, evSwissPanel(ev) + evLeaguePanel(ev) + groupsHtml + bracketHtml + standingsHtml, matchesHtml, mCount > 0, evTopPlayersPanel(ev)) + SHARE_STYLE_EV +
      shareBlockHtml('event-' + ev.id + '.html', 'https://' + 'open-league.online/index.php?page=event&id=' + ev.id, ev.name));
  }

  function buildMatchPage(m, ev, allEvents) {
    var tA = teamById(m.teamA), tB = teamById(m.teamB);
    var nameA = tA ? tA.name : ('Team ' + m.teamA), nameB = tB ? tB.name : ('Team ' + m.teamB);
    var tagA = tA ? teamTag(tA) : 'T1', tagB = tB ? teamTag(tB) : 'T2';
    var logoA = tA ? tA.logo : '', logoB = tB ? tB.logo : '';
    var bgHtml = ev.banner ? '<img alt="" class="mh-bg" ' + S(ev.banner) + '/>\n' : '';
    var resHtml = m.status === 'upcoming' ? 'vs' : (m.scoreA + ' <span class="mh-colon">:</span> ' + m.scoreB);
    var autoHtml = m.autoloss ? '<div class="mh-autoloss">⚠️ <b>АВТОПОРАЖЕНИЕ:</b> ' + esc(m.autoloss) + '</div>\n' : '';

    var mapsHtml = '';
    if (m.maps && m.maps.length) {
      var mCards = m.maps.map(function (mp, i) {
        var wA = mp.scoreA > mp.scoreB ? 'is-win' : '', wB = mp.scoreB > mp.scoreA ? 'is-win' : '';
        return '<div class="mcard">\n<span class="mcard-thumb" style="background-image:url(\'' + mapImgOf(mp.map) + '\')">\n' +
          '<span class="mcard-order">Карта ' + (i + 1) + '</span>\n</span>\n<span class="mcard-body">\n' +
          '<span class="mcard-name">' + esc(mp.map) + '</span>\n<span class="mcard-score">\n' +
          '<b class="' + wA + '">' + esc(tagA) + '</b>\n<span class="mcard-nums">' + mp.scoreA + ' : ' + mp.scoreB + '</span>\n<b class="' + wB + '">' + esc(tagB) + '</b>\n' +
          '</span>\n</span>\n</div>\n';
      }).join('');
      mapsHtml = '<div class="panel">\n<div class="panel-head">Карты матча <span style="font-size:11px;font-weight:600;text-transform:none;color:var(--dim)">' + m.maps.length + ' из ' + esc(m.format) + '</span></div>\n<div class="mgrid">\n' + mCards + '</div>\n</div>\n';
    }

    var vetoHtml = '';
    var bans = (m.veto && m.veto.bans) || [], picks = (m.veto && m.veto.picks) || [];
    if (bans.length || picks.length) {
      function ruPlural(n, one, few, many) {
        var a = Math.abs(n) % 100, b = a % 10;
        if (a > 10 && a < 20) return many;
        if (b === 1) return one;
        if (b >= 2 && b <= 4) return few;
        return many;
      }
      /* карты после вето: пики/десайдер, а если их нет в вето (BO1 с авто-картой) — реально сыгранные */
      var vetoMaps = Math.max(picks.length, (m.maps || []).length);
      function vCard(v, kind) {
        var isAuto = v.side === 'AUTO';
        var vt = v.side === 'A' ? tA : (v.side === 'B' ? tB : null);
        var vtag = v.side === 'A' ? tagA : (v.side === 'B' ? tagB : 'Авто');
        var badgeCls = kind === 'ban' ? 'vcard-badge--ban' : (kind === 'decider' ? 'vcard-badge--decider' : 'vcard-badge--pick');
        var badgeTxt = kind === 'ban' ? 'Бан' : (kind === 'decider' ? 'Десайдер' : 'Пик');
        var cardCls = kind === 'ban' ? 'vcard--ban' : (kind === 'decider' ? 'vcard--decider' : 'vcard--pick');
        var teamEl = isAuto ? '<span class="vcard-team vcard-auto">Авто</span>' : '<span class="vcard-team">' + (vt ? '<img ' + S(vt.logo) + ' style="width:18px;height:18px;object-fit:contain;vertical-align:middle;border-radius:3px"/> ' : '') + '<span>' + esc(vtag) + '</span></span>';
        return '<div class="vcard ' + cardCls + '">\n<div class="vcard-top">' + teamEl + '<span class="vcard-badge ' + badgeCls + '">' + badgeTxt + '</span></div>\n' +
          '<div class="vcard-thumb"><img alt="" loading="lazy" ' + S(mapImgOf(v.map)) + '/></div>\n' +
          '<div class="vcard-name">' + esc(v.map) + '</div>\n</div>\n';
      }
      vetoHtml = '<div class="panel">\n<div class="panel-head">Veto <span style="font-size:11px;font-weight:600;text-transform:none;color:var(--dim)">' + bans.length + ' ' + ruPlural(bans.length, 'бан', 'бана', 'банов') + ' · ' + vetoMaps + ' ' + ruPlural(vetoMaps, 'карта', 'карты', 'карт') + '</span></div>\n<div class="veto">\n' +
        (bans.length ? '<div class="veto-label">Баны</div>\n<div class="veto-bans">\n' + bans.map(function (b) { return vCard(b, 'ban'); }).join('') + '</div>\n' : '') +
        (picks.length ? '<div class="veto-label veto-label--plays">Пики и десайдер</div>\n<div class="veto-plays">\n' + picks.map(function (p) { return vCard(p, p.type === 'decider' ? 'decider' : 'pick'); }).join('') + '</div>\n' : '') +
        '</div>\n</div>\n';
    }

    var h2hList = [];
    allEvents.forEach(function (ae) {
      (ae.matches || []).forEach(function (am) {
        if (am.status !== 'finished') return;
        if ((am.teamA === m.teamA && am.teamB === m.teamB) || (am.teamA === m.teamB && am.teamB === m.teamA)) h2hList.push(am);
      });
    });
    h2hList.sort(function (x, y) { return parseRuDate(y.date) - parseRuDate(x.date) || (y.id - x.id); });
    var h2hHtml = '';
    if (h2hList.length) {
      h2hHtml = '<div class="panel">\n<div class="panel-head">Личные встречи <span style="font-weight:600;font-size:10px;color:var(--dim);letter-spacing:.5px">всего ' + h2hList.length + '</span></div>\n<div class="h2h-list">\n' +
        h2hList.map(function (hm) {
          var ha = teamById(hm.teamA), hb = teamById(hm.teamB);
          return '<a class="h2h-row" ' + H('match-' + hm.id + '.html') + '><span class="h2h-date">' + esc(hm.date) + '</span>' +
            '<span class="h2h-teams">' + esc(ha ? teamTag(ha) : 'T1') + ' <b>' + hm.scoreA + ' : ' + hm.scoreB + '</b> ' + esc(hb ? teamTag(hb) : 'T2') + '</span>' +
            '<span class="h2h-stage">' + esc(hm.stage) + '</span></a>\n';
        }).join('') + '</div>\n</div>\n';
    }

    var stA = (m.stats && m.stats.teamA) || [], stB = (m.stats && m.stats.teamB) || [];
    var hasMapStats = cabMapHasStats(m), hasStats = Boolean(stA.length || stB.length || hasMapStats);
    // Строка игрока: KPR/DPR/APR/ADR/Impact/KAST/Rating всегда по calcPlayerStat (а не устаревшие s.kast / s.rating);
    // s._x — готовые агрегированные показатели (вкладка «Общая» при по-картной статистике).
    function statsTableHtml(tLogo, tName, rows, rounds) {
      var R = rounds || matchRoundsOf(m);
      var trs = rows.map(function (s) {
        var k = parseInt(s.k, 10) || 0, d = parseInt(s.d, 10) || 0, a = parseInt(s.a, 10) || 0;
        var x = s._x || calcPlayerStat(k, d, a, R);
        var diff = k - d, kd = d > 0 ? (k / d).toFixed(2) : k.toFixed(2);
        var rat = parseFloat(x.rating) || 0, rCls = rat >= 1.15 ? 'r-high' : (rat >= 0.96 ? 'r-mid' : 'r-low');
        return '<tr><td class="l"><a ' + H('player-' + s.pid + '.html') + ' style="color:#fff;font-weight:600;">' + esc(playerNick(s.pid)) + '</a></td>' +
          '<td>' + k + '</td><td>' + d + '</td><td style="color:' + (diff >= 0 ? '#22c55e' : '#dc2626') + '">' + (diff > 0 ? '+' : '') + diff + '</td>' +
          '<td>' + a + '</td><td>' + kd + '</td><td class="col-full">' + x.kpr + '</td><td class="col-full">' + x.dpr + '</td><td class="col-full">' + x.apr + '</td><td>' + x.adr + '</td><td class="col-full">' + x.impact + '</td><td>' + x.kast + '%</td>' +
          '<td><span class="rating-badge ' + rCls + '">' + rat.toFixed(2) + '</span></td></tr>\n';
      }).join('');
      return '<div class="stat-table-side">\n<div class="panel-head" style="background:var(--surface-2);border-bottom:none;font-size:14px;">' +
        (tLogo ? '<img ' + S(tLogo) + ' style="width:24px;height:24px;object-fit:contain;vertical-align:middle;border-radius:3px"/> ' : '') + esc(tName) + '</div>\n' +
        '<div class="table-scroll"><table><thead><tr><th class="l">Player</th><th>K</th><th>D</th><th>+/-</th><th>A</th><th>K/D</th><th class="col-full">KPR</th><th class="col-full">DPR</th><th class="col-full">APR</th><th>ADR</th><th class="col-full">Impact</th><th>KAST</th><th>Rating</th></tr></thead><tbody>\n' + trs + '</tbody></table></div>\n</div>\n';
    }
    // Вкладка «Общая» при по-картной статистике: K/D/A/R суммируются по картам, KPR/DPR/APR — по сумме,
    // ADR/KAST/Impact/Rating — средневзвешенные по раундам карт (как в collectStatEntries / evAggPlayerStats).
    function overallRows(side) {
      var order = [], acc = {};
      function slot(pid) {
        pid = String(pid);
        if (!acc[pid]) { acc[pid] = { pid: pid, k: 0, d: 0, a: 0, r: 0, w: 0, adr: 0, kast: 0, impact: 0, rating: 0, base: null }; order.push(pid); }
        return acc[pid];
      }
      ((m.stats && m.stats[side]) || []).forEach(function (s) { if (s.pid) slot(s.pid).base = s; });
      (m.maps || []).forEach(function (mp) {
        var r = (parseInt(mp.scoreA, 10) || 0) + (parseInt(mp.scoreB, 10) || 0);
        ((mp.stats && mp.stats[side]) || []).forEach(function (s) {
          if (!s.pid) return;
          var e = slot(s.pid), k = parseInt(s.k, 10) || 0, d = parseInt(s.d, 10) || 0, a = parseInt(s.a, 10) || 0;
          if (!r || !(k || d || a)) return;
          var x = calcPlayerStat(k, d, a, r);
          e.k += k; e.d += d; e.a += a; e.r += r; e.w += r;
          ['adr', 'kast', 'impact', 'rating'].forEach(function (key) { e[key] += parseFloat(x[key]) * r; });
        });
      });
      return order.map(function (pid) {
        var e = acc[pid];
        if (!e.w) return e.base || { pid: pid, k: 0, d: 0, a: 0 };
        var R = Math.max(1, e.r);
        return { pid: pid, k: e.k, d: e.d, a: e.a, _x: {
          kpr: (e.k / R).toFixed(2), dpr: (e.d / R).toFixed(2), apr: (e.a / R).toFixed(2),
          adr: (e.adr / e.w).toFixed(1), kast: (e.kast / e.w).toFixed(1), impact: (e.impact / e.w).toFixed(2), rating: (e.rating / e.w).toFixed(2)
        } };
      });
    }
    var SB_HEAD = '<div class="panel-head">Scoreboard</div>\n';
    var sbHtml = (stA.length || stB.length)
      ? SB_HEAD + '<div class="stat-content" id="tab-overall" style="display:block;padding:20px;"><div class="match-stats-cols">\n' +
        statsTableHtml(logoA, nameA, stA) + statsTableHtml(logoB, nameB, stB) + '</div>\n</div>\n'
      : SB_HEAD + '<div class="panel-body" style="color:var(--dim);padding:24px;text-align:center">Подробная статистика игроков не добавлена</div>\n';

    if (hasMapStats) sbHtml = cabMatchTabsHtml(m, logoA, nameA, logoB, nameB, statsTableHtml, overallRows('teamA'), overallRows('teamB'));
    if (hasStats) {
      var sw = function (mode, label, cls) {
        return '<button type="button" class="' + cls + '" onclick="var me=this,w=this.closest(\'[data-stats]\');if(w)w.setAttribute(\'data-stats\',\'' + mode + '\');this.parentNode.querySelectorAll(\'button\').forEach(function(b){b.classList.toggle(\'active\',b===me)})">' + label + '</button>';
      };
      var swBar = '<div class="stats-switch-bar"><div class="stats-switch">' + sw('simple', 'Поверхностная', 'active') + sw('full', 'Подробная', '') + '</div></div>\n';
      sbHtml = sbHtml.indexOf(SB_HEAD) === 0 ? SB_HEAD + swBar + sbHtml.slice(SB_HEAD.length) : swBar + sbHtml;
    }
    return balanceDivs('---\nog_url: https://' + 'open-league.online/index.php?page=match&amp;id=' + m.id + '\nactive: \n---\n' +
      '<div style="margin-bottom:16px"><a ' + H('event-' + ev.id + '.html') + ' style="color:var(--red-hi);font-size:13px;text-decoration:none">← ' + esc(ev.name) + '</a></div>\n' +
      '<div class="panel mh">\n' + bgHtml + '<div class="mh-shade"></div>\n<div class="mh-grid">\n' +
      '<div class="mh-team">' + (logoA ? '<img ' + S(logoA) + ' style="width:80px;height:80px;object-fit:contain;vertical-align:middle;border-radius:3px"/> ' : '') + '<h2 class="mh-name">' + esc(nameA) + '</h2></div>\n' +
      '<div class="mh-center"><div class="mh-result">' + resHtml + '</div><div class="mh-format">' + esc(m.format) + ' · ' + esc(m.stage) + '</div>\n' + autoHtml + '</div>\n' +
      '<div class="mh-team">' + (logoB ? '<img ' + S(logoB) + ' style="width:80px;height:80px;object-fit:contain;vertical-align:middle;border-radius:3px"/> ' : '') + '<h2 class="mh-name">' + esc(nameB) + '</h2></div>\n' +
      '</div>\n</div>\n' + mapsHtml + vetoHtml + h2hHtml +
      '<div class="panel"' + (hasStats ? ' data-stats="simple"' : '') + '>\n' + sbHtml + '</div>\n' +
      shareBlockHtml('match-' + m.id + '.html', 'https://' + 'open-league.online/index.php?page=match&id=' + m.id, tagA + ' vs ' + tagB));
  }

  function buildMatchesListPage(allEvents) {
    var list = [];
    allEvents.forEach(function (ev) {
      (ev.matches || []).forEach(function (m) {
        if (m.status === 'finished') list.push({ m: m, ev: ev });
      });
    });
    list.sort(function (x, y) { return parseRuDate(y.m.date) - parseRuDate(x.m.date) || (y.m.id - x.m.id); });
    if (!list.length) {
      return '---\nog_url: https://' + 'open-league.online/index.php?page=matches\nactive: matches.html\n---\n' +
        '<div class="panel">\n<div class="panel-head">Matches</div>\n' + emptyState(ES_ICO.matches, 'Сыгранных матчей пока нет', 'Результаты появятся здесь после первых игр.', ['calendar.html', 'Календарь матчей']) + '</div>\n';
    }
    var cards = list.map(function (item) {
      var m = item.m, ev = item.ev, tA = teamById(m.teamA), tB = teamById(m.teamB);
      var mapsStr = (m.maps || []).map(function (mp) { return mp.map.toLowerCase() + ' (' + mp.scoreA + ':' + mp.scoreB + ')'; }).join(' • ');
      return '<div class="match-card-new" onclick="location=\'match-' + m.id + '.html\'">\n' +
        '<div class="match-header"><span>' + esc(ev.name) + '</span><span>' + esc(m.format) + '</span></div>\n' +
        '<div class="match-teams-row">\n' +
        '<div class="m-team">' + (tA ? '<img ' + S(tA.logo) + ' style="width:24px;height:24px;object-fit:contain;vertical-align:middle;border-radius:3px"/> ' + esc(teamTag(tA)) : 'TBD') + '</div>\n' +
        '<div class="m-score">' + m.scoreA + ' : ' + m.scoreB + '</div>\n' +
        '<div class="m-team right">' + (tB ? esc(teamTag(tB)) + ' <img ' + S(tB.logo) + ' style="width:24px;height:24px;object-fit:contain;vertical-align:middle;border-radius:3px"/>' : 'TBD') + '</div>\n' +
        '</div>\n<div class="m-maps">' + esc(mapsStr) + '</div>\n</div>\n';
    }).join('');
    return '---\nog_url: https://' + 'open-league.online/index.php?page=matches\nactive: matches.html\n---\n' +
      '<div class="panel">\n<div class="panel-head">Matches</div>\n<div class="panel-body">\n<div class="matches-grid">\n' + cards + '</div>\n</div>\n</div>\n';
  }

  function buildCalendarPage(allEvents, tourId) {
    var og = tourId ? ('https://' + 'open-league.online/index.php?page=calendar&amp;tour=' + tourId) : ('https://' + 'open-league.online/index.php?page=calendar');
    var tabs = '<div class="metric-tabs" style="margin:0">\n<a class="metric-tab' + (!tourId ? ' is-active' : '') + '" ' + H('calendar.html') + '>Все</a>\n' +
      allEvents.map(function (ev) {
        return '<a class="metric-tab' + (String(ev.id) === String(tourId) ? ' is-active' : '') + '" ' + H('calendar-tour-' + ev.id + '.html') + '>' + esc(ev.name) + '</a>\n';
      }).join('') + '</div>\n';

    var items = [];
    allEvents.forEach(function (ev) {
      if (tourId && String(ev.id) !== String(tourId)) return;
      (ev.matches || []).forEach(function (m) { items.push({ m: m, ev: ev }); });
    });
    if (!items.length) {
      return '---\nog_url: ' + og + '\nactive: calendar.html\n---\n' +
        '<div class="panel">\n<div class="panel-head">Календарь матчей\n' + tabs + '</div>\n' + emptyState(ES_ICO.calendar, 'Матчей в календаре пока нет', 'Расписание появится, когда матчи будут добавлены в турнир.', ['events.html', 'Турниры']) + '</div>\n';
    }
    function calMin(t) {
      var mm = String(t || '').match(/(\d{1,2})\s*[:.]\s*(\d{2})/);
      return mm ? (parseInt(mm[1], 10) * 60 + parseInt(mm[2], 10)) : -1;
    }
    items.sort(function (x, y) {
      return parseRuDate(y.m.date) - parseRuDate(x.m.date) || (calMin(y.m.time) - calMin(x.m.time)) || (y.m.id - x.m.id);
    });
    var byDay = {}, dayOrder = [];
    items.forEach(function (it) {
      var d = it.m.date || 'Без даты';
      if (!byDay[d]) { byDay[d] = []; dayOrder.push(d); }
      byDay[d].push(it);
    });
    var daysHtml = dayOrder.map(function (d) {
      var rows = byDay[d].map(function (it) {
        var m = it.m, isAim = it.ev.format === 'aim_1v1';
        var tA = isAim ? null : teamById(m.teamA), tB = isAim ? null : teamById(m.teamB);
        var tagA = isAim ? (m.teamA ? playerNick(m.teamA) : 'TBD') : (tA ? teamTag(tA) : 'TBD');
        var tagB = isAim ? (m.teamB ? playerNick(m.teamB) : 'TBD') : (tB ? teamTag(tB) : 'TBD');
        var sc = m.status === 'upcoming' ? '<b>vs</b>' : ('<b>' + m.scoreA + ' : ' + m.scoreB + '</b>');
        return '<a class="cal-row" ' + H('match-' + m.id + '.html') + '>\n<span class="cal-time">' + esc(m.time || '—') + '</span>\n' +
          '<span class="cal-teams">' + esc(tagA) + ' ' + sc + ' ' + esc(tagB) + '</span>\n' +
          '<span class="cal-stage">' + esc(m.stage) + '</span>\n<span class="cal-tour">' + esc(it.ev.name) + '</span>\n</a>\n';
      }).join('');
      return '<div class="cal-day">\n<div class="cal-day-head"><span class="cal-day-date">' + esc(ruDayLabel(d)) + '</span><span class="cal-day-weekday">' + esc(ruWeekday(d)) + '</span></div>\n' +
        '<div class="cal-list">\n' + rows + '</div>\n</div>\n';
    }).join('');
    return '---\nog_url: ' + og + '\nactive: calendar.html\n---\n' +
      '<div class="panel">\n<div class="panel-head">Календарь матчей\n' + tabs + '</div>\n<div class="cal-days">\n' + daysHtml + '</div>\n</div>\n';
  }

  function matchRoundsOf(m) {
    var sum = (m.maps || []).reduce(function (acc, mp) {
      return acc + (parseInt(mp.scoreA, 10) || 0) + (parseInt(mp.scoreB, 10) || 0);
    }, 0);
    if (sum > 0) return sum;
    return Math.max(1, ((parseInt(m.scoreA, 10) || 0) + (parseInt(m.scoreB, 10) || 0)) * 24 || 24);
  }
  function buildPlayersPage(allEvents) {
    var ents = collectStatEntries(allEvents), agg = {};
    ents.forEach(function (e) {
      var p = agg[e.pid] || (agg[e.pid] = { pid: e.pid, k: 0, d: 0, a: 0, rounds: 0, matches: 0, kastW: 0, ratW: 0, impW: 0, adrW: 0 });
      p.k += e.k; p.d += e.d; p.a += e.a; p.rounds += e.rounds; p.matches++;
      p.kastW += e.kast * e.rounds; p.ratW += e.rating * e.rounds;
      p.impW += (e.impact || 0) * e.rounds; p.adrW += (e.adr || 0) * e.rounds;
    });
    var list = Object.keys(agg).map(function (pid) {
      var p = agg[pid], r = Math.max(1, p.rounds);
      p.kpr = p.k / r; p.dpr = p.d / r; p.apr = p.a / r;
      p.kast = p.kastW / r; p.rating = p.ratW / r;
      p.impact = p.impW / r; p.adr = p.adrW / r;
      p.diff = p.k - p.d;
      return p;
    });
    var defs = [
      { title: 'Rating 3.0', val: function (p) { return p.rating; }, fmt: function (v) { return v.toFixed(2); }, cls: 'lb-right-green' },
      { title: 'ADR', val: function (p) { return p.adr; }, fmt: function (v) { return v.toFixed(1); }, cls: 'lb-right-green' },
      { title: 'K-D Diff', val: function (p) { return p.diff; }, fmt: function (v) { return (v > 0 ? '+' : '') + v; }, cls: 'lb-right-green' },
      { title: 'Total kills', val: function (p) { return p.k; }, fmt: function (v) { return String(v); }, cls: 'lb-right-cyan' },
      { title: 'Kills per round', val: function (p) { return p.kpr; }, fmt: function (v) { return v.toFixed(2); }, cls: 'lb-right-cyan' },
      { title: 'Deaths per round (Best)', val: function (p) { return p.dpr; }, fmt: function (v) { return v.toFixed(2); }, cls: 'lb-right-green', asc: true },
      { title: 'Total assists', val: function (p) { return p.a; }, fmt: function (v) { return String(v); }, cls: 'lb-right-cyan' },
      { title: 'Assists per round', val: function (p) { return p.apr; }, fmt: function (v) { return v.toFixed(2); }, cls: 'lb-right-cyan' },
      { title: 'KAST%', val: function (p) { return p.kast; }, fmt: function (v) { return v.toFixed(1) + '%'; }, cls: 'lb-right-cyan' },
      { title: 'Impact', val: function (p) { return p.impact; }, fmt: function (v) { return v.toFixed(2); }, cls: 'lb-right-green' }
    ];
    var teamCache = {};
    function lbTeamOf(pid) {
      var tag = playerTeamTag(pid);
      if (!tag) return null;
      if (!(tag in teamCache)) {
        teamCache[tag] = (state.ranking || []).filter(function (t) { return teamTag(t).toUpperCase() === tag.toUpperCase(); })[0] || null;
      }
      return teamCache[tag];
    }
    function lbFlag(pid) {
      var f = state.playerFlags && state.playerFlags[String(pid)];
      var t = lbTeamOf(pid);
      var code = f || (t && t.flag) || '';
      return code ? flagImg(code) + ' ' : '';
    }
    function lbGo(pid) { return 'onclick="location=\'player-' + pid + '.html\'"'; }
    var cards = defs.map(function (df) {
      var top = list.filter(function (p) { return p.rounds > 0; }).sort(function (x, y) {
        return df.asc ? df.val(x) - df.val(y) : df.val(y) - df.val(x);
      }).slice(0, 5);
      var body;
      if (!top.length) {
        body = '<div class="ev-empty">Нет данных</div>\n';
      } else {
        body = top.map(function (p, i) {
          var tag = playerTeamTag(p.pid), nick = playerNick(p.pid), t = lbTeamOf(p.pid);
          if (i === 0) {
            return '<div class="lb-top1" ' + lbGo(p.pid) + ' style="cursor:pointer">\n' +
              (t && t.logo ? '<img class="lb-top1-logo" ' + S(t.logo) + '/>\n' : '') +
              '<div class="lb-avatar-empty">' + esc(nick.slice(0, 2).toUpperCase()) + '</div>\n' +
              '<div class="lb-info">\n<div class="lb-name">' + lbFlag(p.pid) + esc(nick) + '</div>\n' +
              '<div class="lb-team">' + esc(tag) + '</div>\n</div>\n' +
              '<div class="lb-stat ' + df.cls + '">' + df.fmt(df.val(p)) + '</div>\n</div>\n';
          }
          return '<div class="lb-row" ' + lbGo(p.pid) + '>\n<div class="lb-row-left">\n' + lbFlag(p.pid) +
            '<span style="color:#fff">' + esc(nick) + '</span>\n' +
            (tag ? '<span class="lb-row-team">(' + esc(tag) + ')</span>\n' : '') + '</div>\n' +
            '<div class="lb-row-right ' + df.cls + '">' + df.fmt(df.val(p)) + '</div>\n</div>\n';
        }).join('');
      }
      return '<div class="lb-card">\n<div class="lb-header">' + esc(df.title) + '</div>\n' + body + '</div>\n';
    }).join('');
    return '---\nog_url: https://' + 'open-league.online/index.php?page=players\nactive: players.html\n---\n' +
      '<div class="lb-grid">\n' + cards + '</div>\n';
  }

  document.getElementById('evSaveAllBtn').addEventListener('click', async function () {
    if (!curEv) return;
    var c = getGhCreds();
    if (!c.repo || !c.token) return setMsg(evMsgEl, 'err', 'Сначала настройте GitHub.');
    var name = document.getElementById('evName').value.trim();
    if (!name) return setMsg(evMsgEl, 'err', 'Укажите название турнира.');
    var bannerFile = evBannerFile.files[0];
    if (!curEv.id && !curEv.banner && !bannerFile) {
      return setMsg(evMsgEl, 'err', 'Для нового турнира обязательно загрузите баннер / фотку!');
    }

    var saveBtn = document.getElementById('evSaveAllBtn');
    saveBtn.disabled = true;
    try {
      setMsg(evMsgEl, 'wait', 'Сохраняю турнир, матчи и календарь…');
      var snap = await loadSnapshot(c);
      var allEvents = JSON.parse((await readBlobText(c, snap, 'data/events.json')) || '[]');
      var maxEid = allEvents.reduce(function (m, x) { return Math.max(m, x.id || 0); }, snap.maxEid);
      var maxMid = snap.maxMid;
      allEvents.forEach(function (ae) {
        (ae.matches || []).forEach(function (am) { maxMid = Math.max(maxMid, am.id || 0); });
      });

      var eid = curEv.id || (maxEid + 1), ts = Date.now(), treeItems = [];
      var bannerPath = curEv.banner || '';
      if (bannerFile) {
        setMsg(evMsgEl, 'wait', 'Сжимаю и загружаю баннер турнира…');
        var cb = await compressImage(bannerFile, 1280);
        bannerPath = 'uploads/tournaments/event-' + eid + '-' + ts + '.' + cb.ext;
        var bb = await gh(c.repo, c.token, '/git/blobs', { method: 'POST', body: { content: cb.b64, encoding: 'base64' } });
        treeItems.push({ path: bannerPath, mode: '100644', type: 'blob', sha: bb.sha });
      }

      curEv.id = eid;
      curEv.name = name;
      curEv.status = evStatusSel.value;
      cabReadEvent();
      curEv.prize = document.getElementById('evPrize').value.trim();
      curEv.dateStart = document.getElementById('evDateStart').value.trim();
      curEv.dateEnd = document.getElementById('evDateEnd').value.trim();
      curEv.banner = bannerPath;
      curEv.prizes = {
        p1: document.getElementById('evP1').value.trim(),
        p2: document.getElementById('evP2').value.trim(),
        p3: document.getElementById('evP3').value.trim(),
        mvp: document.getElementById('evPMvp').value.trim()
      };
      curEv.awards = {
        win1: document.getElementById('evWin1').value ? parseInt(document.getElementById('evWin1').value, 10) : '',
        win2: document.getElementById('evWin2').value ? parseInt(document.getElementById('evWin2').value, 10) : '',
        win3: document.getElementById('evWin3').value ? parseInt(document.getElementById('evWin3').value, 10) : '',
        mvp: document.getElementById('evMvp').value ? parseInt(document.getElementById('evMvp').value, 10) : ''
      };

      (curEv.matches || []).forEach(function (m) {
        if (!m.id) m.id = ++maxMid;
      });

      var oldEvents = JSON.parse(JSON.stringify(allEvents));
      var idx = allEvents.findIndex(function (x) { return x.id === eid; });
      if (idx >= 0) allEvents[idx] = curEv; else allEvents.unshift(curEv);

      deletedMatchIds.forEach(function (mid) {
        treeItems.push({ path: 'src/pages/matches/match-' + mid + '.html', mode: '100644', type: 'blob', sha: null });
      });

      treeItems.push({ path: 'src/pages/events/event-' + eid + '.html', mode: '100644', type: 'blob', content: buildEventPage(curEv) });
      (curEv.matches || []).forEach(function (m) {
        treeItems.push({ path: 'src/pages/matches/match-' + m.id + '.html', mode: '100644', type: 'blob', content: buildMatchPage(m, curEv, allEvents) });
      });
      buildEventSharedPages(allEvents, treeItems);

      if (document.getElementById('evUpdateProfiles').checked) {
        await evUpdateProfilePages(c, snap, allEvents, oldEvents, treeItems, function (t) { setMsg(evMsgEl, 'wait', esc(t)); });
      }

      setMsg(evMsgEl, 'wait', 'Отправляю коммит на GitHub…');
      await commitTree(c, snap, treeItems, 'Save event: ' + curEv.name);
      deletedMatchIds = [];
      setMsg(evMsgEl, 'ok', 'Турнир <b>' + esc(curEv.name) + '</b> сохранён! Сайт обновится через 1–2 минуты.');
      await syncSiteData();
      var saved = state.events.find(function (x) { return x.id === eid; });
      if (saved) openEventEditor(saved);
    } catch (e) {
      setMsg(evMsgEl, 'err', 'Ошибка сохранения турнира: ' + esc(e.message));
    } finally {
      saveBtn.disabled = false;
    }
  });

  // ==================== ШАГ 4: ПРОФИЛИ ИГРОКОВ И КОМАНД ====================
  var EV_AWARD_ORDER = { p1: 0, p2: 1, p3: 2, mvp: 3 };
  var EV_AWARD_CLS = { p1: 'is-gold', p2: 'is-silver', p3: 'is-bronze', mvp: 'is-mvp' };
  var EV_AWARD_CLR = { p1: '#fbbf24', p2: '#cbd5e1', p3: '#f0a25c', mvp: '#fbbf24' };
  var EV_AWARD_TXT = { p1: '1 место', p2: '2 место', p3: '3 место', mvp: 'MVP' };
  var SVG_STAR = '<svg fill="currentColor" viewbox="0 0 24 24"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21.1 7 14.2 2 9.3l6.9-1L12 2z"></path></svg>';

  function evTimeMin(t) {
    var mm = String(t || '').match(/(\d{1,2})\s*[:.]\s*(\d{2})/);
    return mm ? (parseInt(mm[1], 10) * 60 + parseInt(mm[2], 10)) : 0;
  }
  function evMatchTs(m) { return (parseRuDate(m.date) || 0) + evTimeMin(m.time) * 60000 + (parseInt(m.id, 10) || 0); }

  // ---- Журналы матчей, награды и помощники пересборки профилей (Шаг 6b) ----
  var EV_ACH_CSS = '@layer ach-fallback{.ach-strip { display: flex; align-items: stretch; gap: 12px; padding: 18px; overflow-x: auto; } .achb-card { position: relative; flex: 0 0 auto; width: 146px; min-height: 168px; padding: 16px 10px 13px; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 6px; border-radius: 8px; text-decoration: none; overflow: hidden; background: linear-gradient(170deg, #171b23, #0c0f14); border: 1px solid rgba(255,255,255,.08); transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease; } .achb-card:hover { transform: translateY(-4px); border-color: rgba(255,255,255,.22); box-shadow: 0 16px 32px rgba(0,0,0,.5); } .achb-card.is-gold { border-color: rgba(251,191,36,.42); background: radial-gradient(120% 90% at 50% 0%, rgba(251,191,36,.16), #14100a 60%); } .achb-card.is-silver { border-color: rgba(203,213,225,.32); background: radial-gradient(120% 90% at 50% 0%, rgba(203,213,225,.12), #0f1218 60%); } .achb-card.is-bronze { border-color: rgba(217,119,6,.35); background: radial-gradient(120% 90% at 50% 0%, rgba(217,119,6,.13), #14100c 60%); } .achb-card.is-mvp { border-color: rgba(251,191,36,.35); background: radial-gradient(120% 90% at 50% 0%, rgba(251,191,36,.12), #121016 60%); } .achb-icon { display: flex; align-items: center; justify-content: center; width: 84px; height: 84px; flex: 0 0 auto; filter: drop-shadow(0 6px 12px rgba(0,0,0,.45)); } .achb-card.is-gold .achb-icon { filter: drop-shadow(0 0 16px rgba(251,191,36,.35)); } .achb-icon svg { width: 78px; height: 78px; display: block; } .achb-name { font-size: 10.5px; font-weight: 700; color: #e5e9f2; text-align: center; line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; word-break: break-word; width: 100%; } .achb-place { font-size: 9px; letter-spacing: 1px; text-transform: uppercase; color: #8b93a3; text-align: center; } .achb-card.is-gold .achb-place { color: #fbbf24; } .achb-card.is-silver .achb-place { color: #cbd5e1; } .achb-card.is-bronze .achb-place { color: #f0a25c; } .achb-card.is-mvp .achb-place { color: #fbbf24; } .achb-shine { position: absolute; top: -60%; left: -80%; width: 60%; height: 220%; transform: rotate(18deg); background: linear-gradient(90deg, transparent, rgba(255,255,255,.18), transparent); pointer-events: none; transition: left .55s ease; } .achb-card:hover .achb-shine { left: 120%; } @media (max-width: 640px) { .achb-card { width: 112px; min-height: 136px; } }}';
  var EV_FORM_CSS = '@layer pform-fallback{.pform{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.pform .form-pill{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:4px;font-size:12px;font-weight:800;text-decoration:none}.pform .form-pill.is-win{background:rgba(34,197,94,.18);border:1px solid rgba(34,197,94,.5);color:#4ade80}.pform .form-pill.is-loss{background:rgba(239,68,68,.16);border:1px solid rgba(239,68,68,.5);color:#f87171}}';

  function evIsTeamEvent(ev) { return Boolean(ev) && ev.format !== 'aim_1v1'; }
  function evFinishedMatches(events) {
    var list = [];
    (events || []).forEach(function (ev) {
      if (!evIsTeamEvent(ev)) return;
      (ev.matches || []).forEach(function (m) {
        if (m.status === 'finished' && m.teamA != null && m.teamA !== '' && m.teamB != null && m.teamB !== '') {
          list.push({ ev: ev, m: m, ts: evMatchTs(m) });
        }
      });
    });
    list.sort(function (x, y) { return x.ts - y.ts; });
    return list;
  }
  function evLogEntry(m, ts, side) {
    var a = parseInt(m.scoreA, 10) || 0, b = parseInt(m.scoreB, 10) || 0;
    var my = side === 'A' ? a : b, their = side === 'A' ? b : a;
    return { mid: m.id, win: my > their, loss: my < their, opp: side === 'A' ? m.teamB : m.teamA, my: my, their: their, ts: ts };
  }
  // { teamId: [ {mid, win, loss, opp, my, their, ts} ] } по возрастанию времени
  function evTeamMatchLog(events) {
    var log = {};
    evFinishedMatches(events).forEach(function (x) {
      [['A', x.m.teamA], ['B', x.m.teamB]].forEach(function (s) {
        var key = String(s[1]);
        (log[key] || (log[key] = [])).push(evLogEntry(x.m, x.ts, s[0]));
      });
    });
    return log;
  }
  // Игроки, у которых в матче есть статистика, и сторона A/B, за которую они играли
  function evMatchRows(m) {
    var seen = {}, rows = [];
    function take(list, side) {
      (list || []).forEach(function (s) {
        if (!s || !s.pid || !(+s.k || +s.d || +s.a || +s.rating)) return;
        var key = side + ':' + s.pid;
        if (seen[key]) return;
        seen[key] = true;
        rows.push({ pid: String(s.pid), side: side });
      });
    }
    if (m.stats) { take(m.stats.teamA, 'A'); take(m.stats.teamB, 'B'); }
    (m.maps || []).forEach(function (mp) { if (mp && mp.stats) { take(mp.stats.teamA, 'A'); take(mp.stats.teamB, 'B'); } });
    return rows;
  }
  // { playerId: [ {mid, win, loss, opp, my, their, ts} ] }
  function evPlayerMatchLog(events) {
    var log = {};
    evFinishedMatches(events).forEach(function (x) {
      var done = {};
      evMatchRows(x.m).forEach(function (r) {
        if (done[r.pid]) return;
        done[r.pid] = true;
        (log[r.pid] || (log[r.pid] = [])).push(evLogEntry(x.m, x.ts, r.side));
      });
    });
    return log;
  }
  // { eventId: { teamId: [playerId] } } кто реально играл за команду на турнире
  function evEventTeamPlayers(events) {
    var res = {};
    (events || []).forEach(function (ev) {
      if (!evIsTeamEvent(ev)) return;
      var byTeam = {};
      (ev.matches || []).forEach(function (m) {
        if (m.status !== 'finished') return;
        evMatchRows(m).forEach(function (r) {
          var t = String(r.side === 'A' ? m.teamA : m.teamB);
          (byTeam[t] || (byTeam[t] = {}))[r.pid] = true;
        });
      });
      res[ev.id] = {};
      Object.keys(byTeam).forEach(function (t) { res[ev.id][t] = Object.keys(byTeam[t]); });
    });
    return res;
  }
  function evAwardList(ev) {
    var aw = ev.awards || {}, list = [];
    [['win1', 'p1'], ['win2', 'p2'], ['win3', 'p3']].forEach(function (k) {
      if (aw[k[0]]) list.push({ kind: k[1], id: String(aw[k[0]]) });
    });
    return list;
  }
  function evSortAwards(list) {
    function ts(ev) { return parseRuDate(ev.dateEnd || ev.dateStart) || 0; }
    return list.sort(function (x, y) { return EV_AWARD_ORDER[x.kind] - EV_AWARD_ORDER[y.kind] || ts(y.ev) - ts(x.ev); });
  }
  // { teamId: [ {kind: p1|p2|p3, ev} ] }
  function evAwardsByTeam(events) {
    var res = {};
    (events || []).forEach(function (ev) {
      if (!evIsTeamEvent(ev)) return;
      evAwardList(ev).forEach(function (a) { (res[a.id] || (res[a.id] = [])).push({ kind: a.kind, ev: ev }); });
    });
    Object.keys(res).forEach(function (t) { evSortAwards(res[t]); });
    return res;
  }
  // { playerId: [ {kind: p1|p2|p3|mvp, ev} ] }
  function evAwardsByPlayer(events, tp, rosterOf) {
    var res = {};
    function give(pid, kind, ev) {
      pid = String(pid);
      var list = res[pid] || (res[pid] = []);
      if (!list.some(function (x) { return x.ev === ev && x.kind === kind; })) list.push({ kind: kind, ev: ev });
    }
    (events || []).forEach(function (ev) {
      if (!evIsTeamEvent(ev)) {
        evAwardList(ev).forEach(function (a) { give(a.id, a.kind, ev); });
      } else {
        evAwardList(ev).forEach(function (a) {
          var played = tp && tp[ev.id] && tp[ev.id][a.id];
          (played && played.length ? played : (rosterOf ? rosterOf(a.id) : [])).forEach(function (pid) { give(pid, a.kind, ev); });
        });
      }
      if (ev.awards && ev.awards.mvp) give(ev.awards.mvp, 'mvp', ev);
    });
    Object.keys(res).forEach(function (p) { evSortAwards(res[p]); });
    return res;
  }
  function evRatingCls(r) {
    r = Number(r) || 0;
    if (!r) return '';
    return r >= 1.1 ? 'is-good' : (r >= 0.9 ? 'is-mid' : 'is-low');
  }
  // Строка .hl-row: ширина полосы (в процентах от max, минимум 2%), цвет и подпись
  function evHlBar(row, value, max, color, text) {
    if (!row) return;
    var bar = row.querySelector('.hl-bar i'), val = row.querySelector('.hl-val');
    var v = Number(value) || 0;
    var pct = max > 0 ? Math.max(2, Math.min(100, Math.round(v / max * 100))) : 2;
    if (bar) bar.setAttribute('style', 'width:' + pct + '%;background:' + color);
    if (val) val.textContent = text;
  }
  // Удаляет элемент вместе с пустым текстовым узлом перед ним, чтобы не копились пустые строки
  function evRemoveWithGap(el) {
    if (!el || !el.parentNode) return;
    var prev = el.previousSibling;
    if (prev && prev.nodeType === 3 && !prev.textContent.trim()) prev.parentNode.removeChild(prev);
    el.parentNode.removeChild(el);
  }
  function evPlayerFormHtml(log) {
    var last = (log || []).filter(function (x) { return x.win || x.loss; }).slice(-5);
    if (!last.length) return '';
    var pills = last.map(function (x) {
      var oppT = teamById(x.opp), oppTag = oppT ? teamTag(oppT) : 'TBD';
      return '<a class="form-pill ' + (x.win ? 'is-win' : 'is-loss') + '" ' + H('match-' + x.mid + '.html') + ' title="vs ' + esc(oppTag) + ' ' + x.my + ':' + x.their + '">' + (x.win ? 'W' : 'L') + '</a>';
    }).join('\n');
    return '\n<div class="panel">\n<div class="panel-head">Форма <span style="font-weight:600;font-size:10px;color:var(--dim);letter-spacing:.5px">последние 5 матчей</span></div>\n<div class="panel-body">\n<style>' + EV_FORM_CSS + '</style>\n<div class="pform">\n' + pills + '\n</div>\n</div>\n</div>\n';
  }
  function evPlayerAwardsHtml(list) {
    if (!list || !list.length) return '';
    return '\n<div class="panel">\n<div class="panel-head">Награды</div>\n<style>' + EV_ACH_CSS + '</style>\n<div class="ach-strip">\n' + list.map(function (a) {
      var icon = a.kind === 'mvp' ? SVG_STAR : SVG_TROPHY;
      return '<a class="achb-card ' + EV_AWARD_CLS[a.kind] + '" ' + H('event-' + a.ev.id + '.html') + '>\n<span class="achb-shine"></span>\n' +
        '<span class="achb-icon" style="color:' + EV_AWARD_CLR[a.kind] + '">' + icon + '</span>\n' +
        '<span class="achb-name">' + esc(a.ev.name) + '</span>\n<span class="achb-place">' + EV_AWARD_TXT[a.kind] + '</span>\n</a>';
    }).join('\n') + '\n</div>\n</div>\n';
  }

  function evAggPlayerStats(events) {
    var agg = {};
    collectStatEntries(events || []).forEach(function (e) {
      var p = agg[e.pid] || (agg[e.pid] = { pid: e.pid, k: 0, d: 0, a: 0, matches: 0, rounds: 0, w: 0, rating: 0, kast: 0, adr: 0, impact: 0 });
      p.k += e.k; p.d += e.d; p.a += e.a; p.matches++; p.rounds += e.rounds;
      if (e.k + e.d + e.a > 0) {
        p.w += e.rounds;
        ['rating', 'kast', 'adr', 'impact'].forEach(function (key) { p[key] += (e[key] || 0) * e.rounds; });
      }
    });
    Object.keys(agg).forEach(function (pid) {
      var p = agg[pid];
      ['rating', 'kast', 'adr', 'impact'].forEach(function (key) { p[key] = p.w ? p[key] / p.w : 0; });
      p.kpr = p.rounds ? p.k / p.rounds : 0;
      p.dpr = p.rounds ? p.d / p.rounds : 0;
      p.apr = p.rounds ? p.a / p.rounds : 0;
      p.kd = p.d > 0 ? p.k / p.d : p.k;
      p.kpm = p.matches ? p.k / p.matches : 0;
      p.dpm = p.matches ? p.d / p.matches : 0;
    });
    return agg;
  }
  function statCells(list) {
    return '\n' + list.map(function (x, i) {
      return '<div class="pp-stat"><b' + (i === 0 && /rating/i.test(x[0]) && parseFloat(x[1]) >= 1.10 ? ' class="is-green"' : '') + '>' + x[1] + '</b><span>' + x[0] + '</span></div>\n';
    }).join('');
  }
  function evPlayerStatsHtml(st) {
    st = st || {};
    function n(key, digits) { return (st[key] || 0).toFixed(digits); }
    return statCells([['Rating', n('rating', 2)], ['K/D', n('kd', 2)], ['ADR', n('adr', 1)], ['DPR', n('dpr', 2)], ['KAST', n('kast', 1) + '%']]);
  }
  function playerDetailHtml(st) {
    st = st || {};
    function n(key, digits) { return (st[key] || 0).toFixed(digits); }
    var diff = (st.k || 0) - (st.d || 0);
    return '<details class="panel pp-detail">\n<summary class="panel-head">Подробная статистика</summary>\n' +
      '<div class="panel-body" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:14px;text-align:center">' +
      statCells([['Rating', n('rating', 2)], ['K/D', n('kd', 2)], ['ADR', n('adr', 1)], ['KPR', n('kpr', 2)], ['DPR', n('dpr', 2)],
        ['APR', n('apr', 2)], ['Impact', n('impact', 2)], ['KAST', n('kast', 1) + '%'], ['Kills', n('k', 0)], ['Deaths', n('d', 0)],
        ['Assists', n('a', 0)], ['K-D Diff', (diff > 0 ? '+' : '') + diff], ['Убийств/матч', n('kpm', 1)], ['Смертей/матч', n('dpm', 1)],
        ['Матчи', n('matches', 0)], ['Раунды', n('rounds', 0)]]) +
      '</div>\n</details>\n';
  }
  // Блок «Показатели за всё время» (.hl-stats, 5 цветных полос). Скрыт, пока у игрока 0 матчей.
  var HL_DEFS = [
    ['Rating 3.0', 'rating', 2, 2, function (v) { return v >= 1.1 ? 'g' : (v >= 0.9 ? 'm' : 'l'); }],
    ['K/D', 'kd', 2, 2, function (v) { return v >= 1.1 ? 'g' : (v >= 0.9 ? 'm' : 'l'); }],
    ['KAST%', 'kast', 100, 1, function (v) { return v >= 70 ? 'g' : (v >= 60 ? 'm' : 'l'); }],
    ['Убийств/матч', 'kpm', 30, 1, function (v) { return v >= 18 ? 'g' : (v >= 14 ? 'm' : 'l'); }],
    ['Смертей/матч', 'dpm', 30, 1, function (v) { return v <= 14 ? 'g' : (v <= 18 ? 'm' : 'l'); }]
  ];
  var HL_CLR = { g: '#4ade80', m: '#fbbf24', l: '#dc2626' };
  function playerHlHtml(st) {
    var has = Boolean(st && st.matches > 0);
    var rows = HL_DEFS.map(function (df) {
      var v = has ? (Number(st[df[1]]) || 0) : 0;
      var pct = has && df[2] > 0 ? Math.max(2, Math.min(100, Math.round(v / df[2] * 100))) : 2;
      var clr = has ? HL_CLR[df[4](v)] : '#3a4150';
      return '<div class="hl-row"><span class="hl-label">' + df[0] + '</span><div class="hl-bar"><i style="width:' + pct + '%;background:' + clr + '"></i></div><span class="hl-val">' + v.toFixed(df[3]) + '</span></div>\n';
    }).join('');
    return '<div class="panel"' + (has ? '' : ' style="display:none"') + '>\n<div class="panel-head">Показатели за всё время</div>\n<div class="hl-stats">\n' + rows + '</div>\n</div>\n';
  }
  function evPatchPlayerPage(raw, st, log, awards) {
    var sp = splitFront(raw);
    var doc = new DOMParser().parseFromString(sp.body, 'text/html');
    var statsEl = doc.querySelector('.pp-stats');
    if (!statsEl) return raw;
    statsEl.innerHTML = evPlayerStatsHtml(st);

    var hl = doc.querySelector('.hl-stats'), hlPanel = hl ? hl.closest('.panel') : null;
    var has = Boolean(st && st.matches);
    if (hl && hlPanel && hl.querySelectorAll('.hl-row').length < 5) {
      // битый/неполный блок — заменяем свежим
      hlPanel.insertAdjacentHTML('beforebegin', playerHlHtml(st));
      var fresh = hlPanel.previousElementSibling;
      evRemoveWithGap(hlPanel);
      hlPanel = fresh; hl = fresh ? fresh.querySelector('.hl-stats') : null;
    }
    if (!hl || !hlPanel) {
      // у профиля (новые player-290+ или старые без блока) нет .hl-stats — добавляем после героя
      // (.pp-detail ниже вставляется сразу после героя, поэтому итоговый порядок: герой → pp-detail → hl-stats → форма/награды)
      var heroEl = doc.querySelector('.pp-hero');
      if (heroEl) {
        heroEl.insertAdjacentHTML('afterend', '\n' + playerHlHtml(st));
        hl = doc.querySelector('.hl-stats');
        hlPanel = hl ? hl.closest('.panel') : null;
      }
    }
    if (hl && hlPanel) {
      var rows = hl.querySelectorAll('.hl-row');
      if (has && rows.length >= 5) {
        var good = '#4ade80', mid = '#fbbf24', low = '#dc2626';
        evHlBar(rows[0], st.rating, 2, st.rating >= 1.1 ? good : (st.rating >= 0.9 ? mid : low), st.rating.toFixed(2));
        evHlBar(rows[1], st.kd, 2, st.kd >= 1.1 ? good : (st.kd >= 0.9 ? mid : low), st.kd.toFixed(2));
        evHlBar(rows[2], st.kast, 100, st.kast >= 70 ? good : (st.kast >= 60 ? mid : low), st.kast.toFixed(1));
        evHlBar(rows[3], st.kpm, 30, st.kpm >= 18 ? good : (st.kpm >= 14 ? mid : low), st.kpm.toFixed(1));
        evHlBar(rows[4], st.dpm, 30, st.dpm <= 14 ? good : (st.dpm <= 18 ? mid : low), st.dpm.toFixed(1));
        hlPanel.removeAttribute('style');
      } else if (!has) {
        hlPanel.setAttribute('style', 'display:none');
      }
    }
    Array.from(doc.querySelectorAll('.pform, .ach-strip')).forEach(function (el) {
      evRemoveWithGap(el.closest('.panel'));
    });
    Array.from(doc.querySelectorAll('.pp-detail')).forEach(function (el) { el.remove(); });
    var anchor = hlPanel || doc.querySelector('.pp-hero');
    var extra = evPlayerFormHtml(log) + evPlayerAwardsHtml(awards);
    if (anchor && extra) anchor.insertAdjacentHTML('afterend', extra);
    var hero = doc.querySelector('.pp-hero');
    if (hero) hero.insertAdjacentHTML('afterend', playerDetailHtml(st));
    return sp.front + doc.body.innerHTML;
  }

  function evTeamFormHtml(log) {
    var pills = (log || []).filter(function (x) { return x.win || x.loss; }).slice(-5).map(function (x) {
      var oppT = teamById(x.opp), oppTag = oppT ? teamTag(oppT) : 'TBD';
      return '<a class="form-pill ' + (x.win ? 'is-win' : 'is-loss') + '" ' + H('match-' + x.mid + '.html') + ' title="vs ' + esc(oppTag) + ' ' + x.my + ':' + x.their + '">' + (x.win ? 'W' : 'L') + '</a>';
    }).join('\n');
    return '\n<span class="team-form-cap">Форма</span>\n' + pills + (pills ? '\n' : '');
  }
  function evTeamAwardsHtml(list) {
    if (!list || !list.length) return '';
    return '<div class="team-awards">\n' + list.map(function (a) {
      return '<a class="team-award ' + EV_AWARD_CLS[a.kind] + '" ' + H('event-' + a.ev.id + '.html') + '>\n<span class="team-award-shine"></span>\n' +
        '<span class="team-award-ico" style="color:' + EV_AWARD_CLR[a.kind] + '">' + SVG_TROPHY + '</span>\n' +
        '<span class="team-award-txt"><b>' + esc(a.ev.name) + '</b><i>' + EV_AWARD_TXT[a.kind] + '</i></span>\n</a>';
    }).join('\n') + '\n</div>\n';
  }
  function evSetStatCell(b, text, cls) {
    if (!b) return;
    b.textContent = text;
    b.classList.remove('is-good', 'is-mid', 'is-low');
    if (cls) b.classList.add(cls);
  }
  function evPatchTeamPage(raw, log, awards, agg) {
    var sp = splitFront(raw);
    var doc = new DOMParser().parseFromString(sp.body, 'text/html');
    var hero = doc.querySelector('.prof-hero');
    if (!hero) return raw;
    var w = 0, l = 0;
    (log || []).forEach(function (x) { if (x.win) w++; else if (x.loss) l++; });
    Array.from(doc.querySelectorAll('.prof-sub span')).forEach(function (sp2) {
      var t = sp2.textContent.trim();
      if (/^\d+W$/.test(t)) sp2.textContent = w + 'W';
      else if (/^\d+L$/.test(t)) sp2.textContent = l + 'L';
    });
    var formEl = doc.querySelector('.team-form');
    if (!formEl) {
      var subEl = doc.querySelector('.prof-sub');
      if (subEl) { subEl.insertAdjacentHTML('afterend', '\n<div class="team-form"></div>'); formEl = doc.querySelector('.team-form'); }
    }
    if (formEl) {
      formEl.innerHTML = evTeamFormHtml(log);
      Array.from(doc.querySelectorAll('.team-awards')).forEach(evRemoveWithGap);
      var aw = evTeamAwardsHtml(awards);
      if (aw) formEl.insertAdjacentHTML('afterend', aw);
    }
    doc.querySelectorAll('a.pcard').forEach(function (a) {
      var m = (a.getAttribute('hr' + 'ef') || '').match(/player-(\d+)\.html/);
      if (!m) return;
      var st = agg[m[1]], bs = a.querySelectorAll('.pcard-stat b');
      evSetStatCell(bs[0], (st ? st.rating : 0).toFixed(2), evRatingCls(st ? st.rating : 0));
      evSetStatCell(bs[1], (st ? st.kd : 0).toFixed(2), '');
      evSetStatCell(bs[2], (st ? st.kast : 0).toFixed(1) + '%', '');
    });
    doc.querySelectorAll('a.bcard').forEach(function (a) {
      var m = (a.getAttribute('hr' + 'ef') || '').match(/player-(\d+)\.html/);
      if (!m) return;
      var st = agg[m[1]], bs = a.querySelectorAll('.bstats b');
      evSetStatCell(bs[0], (st ? st.rating : 0).toFixed(2), evRatingCls(st ? st.rating : 0));
      evSetStatCell(bs[1], (st ? st.kd : 0).toFixed(2), '');
    });
    return sp.front + doc.body.innerHTML;
  }

  async function evReadMany(c, snap, paths) {
    var out = {}, i = 0;
    async function worker() {
      while (i < paths.length) { var p = paths[i++]; out[p] = await readBlobText(c, snap, p); }
    }
    await Promise.all([worker(), worker(), worker(), worker()]);
    return out;
  }

  // Пересобирает статистику, форму и награды в player-*.html и team-*.html по ВСЕМ турнирам.
  // newEvents — данные после изменения; oldEvents — до изменения (чтобы обнулить тех, кто выпал из статистики).
  async function evUpdateProfilePages(c, snap, newEvents, oldEvents, treeItems, report) {
    var both = oldEvents ? newEvents.concat(oldEvents) : newEvents;
    var agg = evAggPlayerStats(newEvents);
    var pLog = evPlayerMatchLog(newEvents), tLog = evTeamMatchLog(newEvents);
    var tAwards = evAwardsByTeam(newEvents);
    var tp = evEventTeamPlayers(newEvents);

    var tset = {};
    Object.keys(evTeamMatchLog(both)).forEach(function (t) { tset[t] = true; });
    Object.keys(evAwardsByTeam(both)).forEach(function (t) { tset[t] = true; });
    var tids = Object.keys(tset).filter(function (t) { return snap.blobMap['src/pages/teams/team-' + t + '.html']; });

    report('Профили: читаю страницы команд (' + tids.length + ')…');
    var tRaw = await evReadMany(c, snap, tids.map(function (t) { return 'src/pages/teams/team-' + t + '.html'; }));
    var rosters = {};
    tids.forEach(function (t) {
      var raw = tRaw['src/pages/teams/team-' + t + '.html'];
      if (raw) rosters[t] = parseTeamHtml(raw, t).mainIds;
    });
    function rosterOf(t) { return rosters[String(t)] || []; }

    var pAwards = evAwardsByPlayer(newEvents, tp, rosterOf);
    var oldAwards = oldEvents ? evAwardsByPlayer(oldEvents, evEventTeamPlayers(oldEvents), rosterOf) : {};
    var pset = {};
    [agg, evAggPlayerStats(oldEvents || []), pAwards, oldAwards].forEach(function (o) {
      Object.keys(o).forEach(function (pid) { pset[pid] = true; });
    });
    var pids = Object.keys(pset).filter(function (p) { return snap.blobMap['src/pages/players/player-' + p + '.html']; });

    report('Профили: читаю страницы игроков (' + pids.length + ')…');
    var pRaw = await evReadMany(c, snap, pids.map(function (p) { return 'src/pages/players/player-' + p + '.html'; }));
    var changed = 0;
    pids.forEach(function (p) {
      var path = 'src/pages/players/player-' + p + '.html', raw = pRaw[path];
      if (!raw) return;
      var upd = evPatchPlayerPage(raw, agg[p] || null, pLog[p] || [], pAwards[p] || []);
      if (upd !== raw) { treeItems.push({ path: path, mode: '100644', type: 'blob', content: upd }); changed++; }
    });
    tids.forEach(function (t) {
      var path = 'src/pages/teams/team-' + t + '.html', raw = tRaw[path];
      if (!raw) return;
      var upd = evPatchTeamPage(raw, tLog[t] || [], tAwards[t] || [], agg);
      if (upd !== raw) { treeItems.push({ path: path, mode: '100644', type: 'blob', content: upd }); changed++; }
    });
    return changed;
  }

  async function deleteEvent(eid) {
    if (!confirm('Удалить турнир #' + eid + ' и все его матчи с сайта?')) return;
    var c = getGhCreds();
    try {
      setMsg(testEl, 'wait', 'Удаляю турнир #' + eid + '…');
      var snap = await loadSnapshot(c);
      var allEvents = JSON.parse((await readBlobText(c, snap, 'data/events.json')) || '[]');
      var target = allEvents.find(function (x) { return x.id === eid; });
      var rest = allEvents.filter(function (x) { return x.id !== eid; });
      var treeItems = [
        { path: 'src/pages/events/event-' + eid + '.html', mode: '100644', type: 'blob', sha: null },
        { path: 'src/pages/calendar/calendar-tour-' + eid + '.html', mode: '100644', type: 'blob', sha: null },
        { path: 'src/pages/maps/maps-tour-' + eid + '.html', mode: '100644', type: 'blob', sha: null },
        { path: 'src/pages/records/records-tour-' + eid + '.html', mode: '100644', type: 'blob', sha: null }
      ];
      if (target && target.matches) {
        target.matches.forEach(function (m) {
          treeItems.push({ path: 'src/pages/matches/match-' + m.id + '.html', mode: '100644', type: 'blob', sha: null });
        });
      }
      buildEventSharedPages(rest, treeItems);
      var updCb = document.getElementById('evUpdateProfiles');
      if (updCb && updCb.checked) {
        await evUpdateProfilePages(c, snap, rest, allEvents, treeItems, function (t) { setMsg(testEl, 'wait', esc(t)); });
      }
      await commitTree(c, snap, treeItems, 'Delete event #' + eid);
      if (curEv && curEv.id === eid) {
        document.getElementById('evEditorWrap').style.display = 'none';
        curEv = null;
      }
      setMsg(testEl, 'ok', 'Турнир удалён.');
      await syncSiteData();
    } catch (e) {
      setMsg(testEl, 'err', 'Ошибка удаления турнира: ' + esc(e.message));
    }
  }

  // ==================== КАБИНЕТ ТУРНИРА (Шаг 3) ====================
  var mStatTab = 'all';
  var mFlat = { A: [], B: [] };
  var cabMF = { st: 'all', stage: '' };
  var CAB_FMT = {
    swiss_playoff: 'Swiss + Плей-офф', swiss_only: 'Только Swiss', groups_playoff: 'Группы + Плей-офф',
    playoff_only: 'Только Плей-офф', round_robin: 'Круговая лига', aim_1v1: '1v1 Aim Cup'
  };
  var CAB_FMTSET = {
    swiss: ['swiss_playoff', 'swiss_only'], groups: ['groups_playoff'],
    playoff: ['swiss_playoff', 'groups_playoff', 'playoff_only'], league: ['round_robin'], aim: ['aim_1v1']
  };
  var CAB_STAGE = { swiss: ['swiss_playoff', 'swiss_only'], groups: ['groups_playoff'], league: ['round_robin'] };
  var CAB_RULES = [
    ['evSwWins', 'swWins', '3'], ['evSwRounds', 'swRounds', '5'], ['evSwBo', 'swBo', 'BO1'], ['evSwBoDecider', 'swBoDecider', 'BO3'],
    ['evSwSeeding', 'swSeeding', 'random'], ['evSwAdvance', 'swAdvance', '8'],
    ['evGrCount', 'grCount', '2'], ['evGrMode', 'grMode', 'gsl'], ['evGrAdvance', 'grAdvance', '2'], ['evGrBo', 'grBo', 'BO1'],
    ['evBrType', 'brType', 'double'], ['evBrSize', 'brSize', '4'], ['evBrBoFinal', 'brBoFinal', 'BO5'],
    ['evLgRounds', 'lgRounds', '1'], ['evLgPtsWin', 'lgPtsWin', '3'], ['evLgPtsLoss', 'lgPtsLoss', '0'],
    ['evLgPrizeZone', 'lgPrizeZone', '3'], ['evLgRelZone', 'lgRelZone', '0'],
    ['evLgBo', 'lgBo', 'BO1'], ['evLgPtsDraw', 'lgPtsDraw', '1'],
    ['evAimBracket', 'aimBracket', 'single'], ['evAimSize', 'aimSize', '8'], ['evAimBo', 'aimBo', 'BO1']
  ];
  function cabEl(id) { return document.getElementById(id); }
  function cabFmt() { return (curEv && curEv.format) || 'swiss_playoff'; }
  function cabRule(key, def) {
    var v = curEv && curEv.rules ? curEv.rules[key] : undefined;
    return (v === undefined || v === '') ? def : v;
  }
  function cabIn(list, v) { return list.indexOf(v) >= 0; }
  function cabTeamLabel(id) {
    if (!id) return 'TBD';
    if (cabFmt() === 'aim_1v1') return playerNick(id);
    var t = teamById(id); return t ? teamTag(t) : ('T' + id);
  }
  function cabTeamLogo(id) {
    var t = teamById(id);
    return t && t.logo ? '<img alt="" ' + S(t.logo) + '/>' : '';
  }
  function cabTeamName(id) { var t = teamById(id); return t ? t.name : ('Команда #' + id); }

  // ---- Формат: показать/скрыть шаги и поля ----
  function cabApplyFormat() {
    var f = cabEl('evFormat').value || 'swiss_playoff';
    document.querySelectorAll('#evFmtPicker .fmt-card').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-fmt') === f); });
    document.querySelectorAll('[data-fmtset]').forEach(function (el) { el.hidden = !cabIn(CAB_FMTSET[el.getAttribute('data-fmtset')] || [], f); });
    document.querySelectorAll('.cab-stage').forEach(function (el) { el.hidden = !cabIn(CAB_STAGE[el.getAttribute('data-stage')] || [], f); });
    cabEl('evTeamsWrap').hidden = (f === 'aim_1v1');
    cabEl('evPlayersWrap').hidden = (f !== 'aim_1v1');
    var steps = document.querySelectorAll('#evSubTabs .cab-step');
    steps.forEach(function (b) {
      var fo = b.getAttribute('data-for');
      b.hidden = fo ? fo.split(' ').indexOf(f) < 0 : false;
    });
    var stBtn = document.querySelector('[data-evtab="stage"]');
    if (stBtn) stBtn.textContent = f === 'round_robin' ? 'Лига' : (f === 'groups_playoff' ? 'Группы' : 'Швейцарка');
    var act = document.querySelector('#evSubTabs .cab-step.active');
    if (act && act.hidden) document.querySelector('[data-evtab="info"]').click();
    cabEl('evBarFormat').textContent = CAB_FMT[f] || f;
    cabEl('evBarFormat').className = 'fmt-chip' + (cabIn(['swiss_playoff', 'swiss_only'], f) ? ' fmt-chip--swiss' : (f === 'round_robin' ? ' fmt-chip--league' : ''));
    if (curEv) { curEv.format = f; cabRefreshStages(); }
  }
  function cabSyncBar() {
    var s = evStatusSel.value;
    var el = cabEl('evBarStatus');
    el.textContent = evStatusLabel(s);
    el.className = 'cab-status' + (s === 'ongoing' ? ' is-ongoing' : (s === 'finished' ? ' is-finished' : ''));
  }
  document.querySelectorAll('#evFmtPicker .fmt-card').forEach(function (b) {
    b.addEventListener('click', function () { cabEl('evFormat').value = b.getAttribute('data-fmt'); cabApplyFormat(); });
  });
  evStatusSel.addEventListener('change', cabSyncBar);

  function cabLoadEvent() {
    if (!curEv.format) {
      var hasBr = curEv.bracket && ((curEv.bracket.upper || []).length || (curEv.bracket.lower || []).length || curEv.bracket.final);
      curEv.format = (curEv.groups && curEv.groups.length) ? 'groups_playoff' : (hasBr || curEv.id ? 'playoff_only' : 'swiss_playoff');
    }
    if (!curEv.rules) curEv.rules = {};
    if (!curEv.players) curEv.players = [];
    CAB_RULES.forEach(function (r) {
      var el = cabEl(r[0]); var v = curEv.rules[r[1]];
      if (el) el.value = (v === undefined || v === '') ? r[2] : String(v);
    });
    cabEl('evBr3rd').checked = Boolean(curEv.rules.br3rd);
    cabEl('evFormat').value = curEv.format;
    cabEl('evTeamSearch').value = ''; cabEl('evPlayerSearch').value = '';
    cabApplyFormat(); cabSyncBar();
    cabRenderPlayers(); cabTeamsUi(); cabFillStageFilter();
    cabEl('evMvpHint').innerHTML = '';
    cabRefreshStages();
  }
  function cabReadEvent() {
    curEv.format = cabEl('evFormat').value || 'swiss_playoff';
    curEv.rules = {};
    CAB_RULES.forEach(function (r) {
      var el = cabEl(r[0]); if (!el) return;
      curEv.rules[r[1]] = el.value;
    });
    curEv.rules.br3rd = cabEl('evBr3rd').checked;
    if (!curEv.players) curEv.players = [];
  }

  // ---- Синхронизация правил формата с полями (чтобы кнопки видели актуальные значения) ----
  function cabSyncRules() {
    if (!curEv) return;
    if (!curEv.rules) curEv.rules = {};
    CAB_RULES.forEach(function (r) { var el = cabEl(r[0]); if (el) curEv.rules[r[1]] = el.value; });
    curEv.rules.br3rd = cabEl('evBr3rd').checked;
  }
  function cabIsRuleId(id) { return CAB_RULES.some(function (r) { return r[0] === id; }); }
  document.addEventListener('input', function (e) { if (e.target && cabIsRuleId(e.target.id)) cabSyncRules(); });
  document.addEventListener('change', function (e) {
    if (e.target && cabIsRuleId(e.target.id) && curEv) { cabSyncRules(); cabRefreshStages(); }
  });
  cabEl('evBr3rd').addEventListener('change', function () { cabSyncRules(); cabApply3rd(); });

  // ---- Выход из кабинета ----
  cabEl('evBackBtn').addEventListener('click', function () {
    if (!confirm('Выйти к списку турниров? Несохранённые изменения пропадут.')) return;
    cabEl('evEditorWrap').style.display = 'none';
    document.body.classList.remove('cab-open');
    renderEventsList();
    window.scrollTo(0, 0);
  });

  // ---- Участники: поиск, счётчик, выбрать всех ----
  function cabTeamsUi() {
    cabEl('evTeamCount').textContent = '(' + (curEv && curEv.teams ? curEv.teams.length : 0) + ')';
    var q = cabEl('evTeamSearch').value.trim().toLowerCase();
    document.querySelectorAll('#evTeamsChecklist .adm-team-chk').forEach(function (l) {
      l.style.display = (!q || l.textContent.toLowerCase().indexOf(q) >= 0) ? '' : 'none';
    });
  }
  cabEl('evTeamSearch').addEventListener('input', cabTeamsUi);
  cabEl('evTeamsChecklist').addEventListener('change', function () { cabTeamsUi(); cabRefreshStages(); });
  cabEl('evTeamAllBtn').addEventListener('click', function () {
    curEv.teams = state.ranking.map(function (t) { return t.id; });
    renderTeamsChecklist(); refreshTeamDependentSelects(); cabTeamsUi(); cabRefreshStages();
  });
  cabEl('evTeamNoneBtn').addEventListener('click', function () {
    curEv.teams = []; renderTeamsChecklist(); refreshTeamDependentSelects(); cabTeamsUi(); cabRefreshStages();
  });
  function cabRenderPlayers() {
    var box = cabEl('evPlayersChecklist'); box.innerHTML = '';
    var pids = Object.keys(state.allPlayers || {}).sort(function (a, b) {
      return String(state.allPlayers[a]).toLowerCase().localeCompare(String(state.allPlayers[b]).toLowerCase());
    });
    if (!pids.length) { box.innerHTML = '<div style="color:var(--dim);font-size:12px">Сначала обновите данные с сайта.</div>'; return; }
    var q = cabEl('evPlayerSearch').value.trim().toLowerCase();
    pids.forEach(function (pid) {
      var label = state.allPlayers[pid];
      if (q && String(label).toLowerCase().indexOf(q) < 0) return;
      var lbl = document.createElement('label'); lbl.className = 'adm-team-chk';
      var chk = (curEv.players || []).map(String).indexOf(String(pid)) >= 0;
      lbl.innerHTML = '<input type="checkbox"' + (chk ? ' checked' : '') + '/><span>' + esc(label) + '</span>';
      lbl.querySelector('input').addEventListener('change', function (e) {
        var i = curEv.players.map(String).indexOf(String(pid));
        if (e.target.checked && i < 0) curEv.players.push(String(pid));
        if (!e.target.checked && i >= 0) curEv.players.splice(i, 1);
        cabEl('evPlayerCount').textContent = '(' + curEv.players.length + ')';
        refreshAwardSelects(); renderBracketEditor();
      });
      box.appendChild(lbl);
    });
    cabEl('evPlayerCount').textContent = '(' + curEv.players.length + ')';
  }
  cabEl('evPlayerSearch').addEventListener('input', cabRenderPlayers);
  cabEl('evPlayerNoneBtn').addEventListener('click', function () { curEv.players = []; cabRenderPlayers(); refreshAwardSelects(); renderBracketEditor(); });
  function cabPlayerOptions(selectedId, allowTbd) {
    var opts = '<option value="">' + (allowTbd ? 'TBD' : '— выберите —') + '</option>';
    var ids = (curEv.players || []).map(String);
    var rest = Object.keys(state.allPlayers || {}).filter(function (p) { return ids.indexOf(p) < 0; });
    function one(pid) { return '<option value="' + pid + '"' + (String(pid) === String(selectedId) ? ' selected' : '') + '>' + esc(state.allPlayers[pid]) + '</option>'; }
    ids.forEach(function (p) { if (state.allPlayers[p]) opts += one(p); });
    if (rest.length) opts += '<optgroup label="Другие игроки">' + rest.map(one).join('') + '</optgroup>';
    return opts;
  }

  // ---- Фильтры списка матчей ----
  function cabMatchPass(m) {
    if (cabMF.st !== 'all' && (m.status || 'finished') !== cabMF.st) return false;
    if (cabMF.stage && String(m.stage || '') !== cabMF.stage) return false;
    return true;
  }
  function cabFillStageFilter() {
    var sel = cabEl('evMatchStageFilter'); if (!sel || !curEv) return;
    var stages = []; (curEv.matches || []).forEach(function (m) { if (m.stage && stages.indexOf(m.stage) < 0) stages.push(m.stage); });
    sel.innerHTML = '<option value="">Все стадии</option>' + stages.map(function (s) { return '<option value="' + esc(s) + '">' + esc(s) + '</option>'; }).join('');
    sel.value = stages.indexOf(cabMF.stage) >= 0 ? cabMF.stage : '';
    cabMF.stage = sel.value;
  }
  cabEl('evMatchFilter').addEventListener('click', function (e) {
    var b = e.target.closest('[data-mf]'); if (!b) return;
    cabMF.st = b.getAttribute('data-mf');
    document.querySelectorAll('#evMatchFilter .cab-chip').forEach(function (x) { x.classList.toggle('active', x === b); });
    renderMatchesList();
  });
  cabEl('evMatchStageFilter').addEventListener('change', function (e) { cabMF.stage = e.target.value; renderMatchesList(); });

  // ---- Привязка матча к раунду / слоту сетки ----
  function cabRoundsMax() {
    var mx = parseInt(cabRule('swRounds', 5), 10) || 5;
    if (cabFmt() === 'round_robin') mx = Math.max(mx, cabLeagueTours());
    (curEv.matches || []).forEach(function (m) { if (parseInt(m.round, 10) > mx) mx = parseInt(m.round, 10); });
    return mx;
  }
  function cabFillMatchLinks(m) {
    var rs = '<option value="">— не привязан —</option>';
    for (var i = 1; i <= cabRoundsMax(); i++) rs += '<option value="' + i + '">' + (cabFmt() === 'round_robin' ? 'Тур ' : 'Раунд ') + i + '</option>';
    cabEl('mRound').innerHTML = rs;
    cabEl('mRound').value = m && m.round ? String(m.round) : '';
    var ss = '<option value="">— не привязан —</option>';
    var b = curEv.bracket || {};
    ['upper', 'lower'].forEach(function (side) {
      (b[side] || []).forEach(function (r, ri) {
        (r.matches || []).forEach(function (bm, mi) {
          ss += '<option value="' + (side === 'upper' ? 'U' : 'L') + (ri + 1) + '-' + (mi + 1) + '">' + (side === 'upper' ? 'Upper' : 'Lower') + ' · ' + esc(r.title) + ' #' + (mi + 1) + ': ' + esc(cabTeamLabel(bm.a)) + ' vs ' + esc(cabTeamLabel(bm.b)) + '</option>';
        });
      });
    });
    if (b.final) ss += '<option value="GF">' + esc(b.final.title || 'Grand Final') + ': ' + esc(cabTeamLabel(b.final.a)) + ' vs ' + esc(cabTeamLabel(b.final.b)) + '</option>';
    if (b.third) ss += '<option value="3RD">' + esc(b.third.title || '3rd Place Match') + ': ' + esc(cabTeamLabel(b.third.a)) + ' vs ' + esc(cabTeamLabel(b.third.b)) + '</option>';
    cabEl('mSlot').innerHTML = ss;
    cabEl('mSlot').value = m && m.slot ? m.slot : '';
  }

  // ---- Статистика по картам ----
  function cabMapStats(mp) {
    if (!mp.stats) mp.stats = { teamA: [], teamB: [] };
    if (!mp.stats.teamA) mp.stats.teamA = [];
    if (!mp.stats.teamB) mp.stats.teamB = [];
    return mp.stats;
  }
  function cabHasMapStats() {
    return mDraftMaps.some(function (mp) { return mp.stats && ((mp.stats.teamA || []).length || (mp.stats.teamB || []).length); });
  }
  function cabMapRounds(mp) { return Math.max(1, (parseInt(mp.scoreA, 10) || 0) + (parseInt(mp.scoreB, 10) || 0)); }
  function cabRecalcMaps() {
    mDraftMaps.forEach(function (mp) {
      var st = cabMapStats(mp), r = cabMapRounds(mp);
      ['teamA', 'teamB'].forEach(function (side) {
        st[side].forEach(function (row) {
          if (!hasStatInput(row)) { row.kast = ''; row.rating = ''; return; }
          var res = calcPlayerStat(row.k, row.d, row.a, r);
          row.kast = res.kast; row.rating = res.rating;
        });
      });
    });
  }
  function cabAggregate() {
    var out = { teamA: [], teamB: [] };
    ['teamA', 'teamB'].forEach(function (side) {
      var acc = {}, order = [];
      mDraftMaps.forEach(function (mp) {
        var r = cabMapRounds(mp);
        ((mp.stats && mp.stats[side]) || []).forEach(function (st) {
          if (!st.pid || !hasStatInput(st)) return;
          var res = calcPlayerStat(st.k, st.d, st.a, r);
          var a = acc[st.pid];
          if (!a) { a = acc[st.pid] = { k: 0, d: 0, a: 0, rw: 0, kast: 0, rat: 0 }; order.push(st.pid); }
          a.k += parseFloat(st.k) || 0; a.d += parseFloat(st.d) || 0; a.a += parseFloat(st.a) || 0;
          a.rw += r; a.kast += parseFloat(res.kast) * r; a.rat += parseFloat(res.rating) * r;
        });
      });
      out[side] = order.map(function (pid) {
        var a = acc[pid];
        return { pid: String(pid), k: String(a.k), d: String(a.d), a: String(a.a), kast: (a.kast / a.rw).toFixed(1), rating: (a.rat / a.rw).toFixed(2) };
      });
    });
    return out;
  }
  function cabLockStats(on) {
    ['mStatsABox', 'mStatsBBox'].forEach(function (id) {
      cabEl(id).querySelectorAll('input,select,button').forEach(function (el) { el.disabled = on; });
    });
    ['mLoadRosterABtn', 'mLoadRosterBBtn', 'mPasteStatABtn', 'mPasteStatBBtn', 'mAddStatABtn', 'mAddStatBBtn', 'mCopyMapBtn'].forEach(function (id) {
      var el = cabEl(id); if (el) el.disabled = on;
    });
  }
  function cabSelectStatTab(t) {
    mStatTab = t;
    var locked = false;
    if (t === 'all') {
      if (cabHasMapStats()) { var ag = cabAggregate(); mDraftStatsA = ag.teamA; mDraftStatsB = ag.teamB; locked = true; }
      else { mDraftStatsA = mFlat.A; mDraftStatsB = mFlat.B; }
    } else {
      var st = cabMapStats(mDraftMaps[t]); mDraftStatsA = st.teamA; mDraftStatsB = st.teamB;
    }
    renderDraftStatsSide(cabEl('mStatsABox'), mDraftStatsA);
    renderDraftStatsSide(cabEl('mStatsBBox'), mDraftStatsB);
    cabLockStats(locked);
    document.querySelectorAll('#mStatTabs .cab-maptab').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-t') === String(t));
    });
  }
  function cabRenderStatTabs() {
    var box = cabEl('mStatTabs');
    if (typeof mStatTab === 'number' && !mDraftMaps[mStatTab]) mStatTab = 'all';
    var h = '<button class="cab-maptab" data-t="all" type="button">Общая</button>';
    mDraftMaps.forEach(function (mp, i) { h += '<button class="cab-maptab" data-t="' + i + '" type="button">Карта ' + (i + 1) + ': ' + esc(mp.map || '') + '</button>'; });
    box.innerHTML = h;
    cabSelectStatTab(mStatTab);
  }
  cabEl('mStatTabs').addEventListener('click', function (e) {
    var b = e.target.closest('.cab-maptab'); if (!b) return;
    var t = b.getAttribute('data-t');
    cabSelectStatTab(t === 'all' ? 'all' : parseInt(t, 10));
  });
  cabEl('mCopyMapBtn').addEventListener('click', function () {
    if (typeof mStatTab !== 'number' || mStatTab < 1 || !mDraftMaps[0]) { setMsg(evMsgEl, 'err', 'Откройте вкладку Карты 2, 3… — состав копируется с Карты 1.'); return; }
    var src = cabMapStats(mDraftMaps[0]), dst = cabMapStats(mDraftMaps[mStatTab]);
    ['teamA', 'teamB'].forEach(function (side) {
      for (var q = dst[side].length - 1; q >= 0; q--) { if (!dst[side][q].pid) dst[side].splice(q, 1); }
      if (dst[side].length) return;
      src[side].forEach(function (r) { if (r.pid) dst[side].push(newStatRow(r.pid)); });
    });
    cabSelectStatTab(mStatTab);
  });
  function cabMatchOpened(m) {
    mFlat = { A: mDraftStatsA, B: mDraftStatsB };
    mStatTab = 'all';
    cabFillMatchLinks(m);
    cabRenderStatTabs();
  }
  function cabFinalizeMatch(mObj) {
    cabRecalcMaps();
    mObj.maps = JSON.parse(JSON.stringify(mDraftMaps));
    if (cabHasMapStats()) {
      var ag = cabAggregate(); mObj.stats = { teamA: ag.teamA, teamB: ag.teamB };
    } else {
      mObj.stats = {
        teamA: mFlat.A.filter(function (s) { return Boolean(s.pid); }),
        teamB: mFlat.B.filter(function (s) { return Boolean(s.pid); })
      };
    }
    var rv = cabEl('mRound').value; mObj.round = rv ? parseInt(rv, 10) : '';
    mObj.slot = cabEl('mSlot').value || '';
  }

  // ---- Таблицы: Швейцарка / Лига ----
  function cabMatchDiff(m) {
    if (m.maps && m.maps.length) {
      var d = 0; m.maps.forEach(function (mp) { d += (parseInt(mp.scoreA, 10) || 0) - (parseInt(mp.scoreB, 10) || 0); }); return d;
    }
    return (parseInt(m.scoreA, 10) || 0) - (parseInt(m.scoreB, 10) || 0);
  }
  function cabSeed(id) {
    for (var i = 0; i < state.ranking.length; i++) if (String(state.ranking[i].id) === String(id)) return i;
    return 999;
  }
  function cabRoundMatches() {
    return (curEv.matches || []).filter(function (m) { return m.round; });
  }
  function cabStandings(ptsWin, ptsLoss, ptsDraw) {
    var withDraw = ptsDraw !== undefined;
    var tab = {};
    (curEv.teams || []).forEach(function (id) { tab[String(id)] = { id: String(id), w: 0, l: 0, d: 0, diff: 0, mw: 0, ml: 0, played: 0, form: [], opp: {} }; });
    var list = cabRoundMatches().slice().reverse();
    list.forEach(function (m) {
      var a = tab[String(m.teamA)], b = tab[String(m.teamB)];
      if (a && b) { a.opp[String(m.teamB)] = true; b.opp[String(m.teamA)] = true; }
      if (m.status === 'upcoming' || !a || !b) return;
      var sa = parseInt(m.scoreA, 10) || 0, sb = parseInt(m.scoreB, 10) || 0;
      if (sa === sb && !withDraw) return;
      var d = cabMatchDiff(m);
      a.played++; b.played++; a.diff += d; b.diff -= d;
      a.mw += sa; a.ml += sb; b.mw += sb; b.ml += sa;
      if (sa === sb) { a.d++; b.d++; a.form.push('d'); b.form.push('d'); }
      else if (sa > sb) { a.w++; b.l++; a.form.push('w'); b.form.push('l'); } else { b.w++; a.l++; a.form.push('l'); b.form.push('w'); }
    });
    var arr = Object.keys(tab).map(function (k) {
      var t = tab[k]; t.pts = t.w * (ptsWin || 0) + t.l * (ptsLoss || 0) + t.d * (ptsDraw || 0); t.seed = cabSeed(t.id); return t;
    });
    return arr;
  }
  function cabSwissCfg() {
    var winsTo = parseInt(cabRule('swWins', 3), 10) || 3;
    return { winsTo: winsTo, lossesTo: winsTo, maxRounds: parseInt(cabRule('swRounds', 5), 10) || 5 };
  }
  function cabSwissTable() {
    var cfg = cabSwissCfg();
    var arr = cabStandings(0, 0).map(function (t) {
      t.status = t.w >= cfg.winsTo ? 'adv' : (t.l >= cfg.lossesTo ? 'elim' : 'live');
      return t;
    });
    arr.sort(function (x, y) { return (y.w - x.w) || (x.l - y.l) || (y.diff - x.diff) || (x.seed - y.seed); });
    return arr;
  }
  function cabTeamCell(id) {
    return '<span class="sw-team">' + cabTeamLogo(id) + '<b>' + esc(cabTeamName(id)) + '</b></span>';
  }
  function cabRenderSwissStandings() {
    var box = cabEl('evSwStandings');
    var t = cabSwissTable();
    if (!t.length) { box.innerHTML = '<div style="color:var(--dim);font-size:12px">Выберите команды на шаге «Участники».</div>'; return; }
    var h = '<div class="sw-table"><div class="sw-head"><span>#</span><span>Команда</span><span>В-П</span><span>Диф</span><span>И</span><span>Статус</span></div>';
    t.forEach(function (r, i) {
      var cls = r.status === 'adv' ? ' sw-row--adv' : (r.status === 'elim' ? ' sw-row--elim' : '');
      var rec = r.w + '-' + r.l;
      var recCls = r.status === 'adv' ? ' is-win' : (r.status === 'elim' ? ' is-loss' : '');
      var dCls = r.diff > 0 ? ' is-pos' : (r.diff < 0 ? ' is-neg' : '');
      var badge = r.status === 'adv' ? '<span class="st-badge st-badge--adv">Выход</span>' : (r.status === 'elim' ? '<span class="st-badge st-badge--elim">Выбыла</span>' : '<span class="st-badge st-badge--live">В игре</span>');
      h += '<div class="sw-row' + cls + '"><span class="sw-pos">' + (i + 1) + '</span>' + cabTeamCell(r.id) +
        '<span class="sw-num"><span class="sw-rec' + recCls + '">' + rec + '</span></span>' +
        '<span class="sw-num sw-diff' + dCls + '">' + (r.diff > 0 ? '+' : '') + r.diff + '</span>' +
        '<span class="sw-num">' + r.played + '</span><span class="sw-st">' + badge + '</span></div>';
    });
    box.innerHTML = h + '</div>';
  }
  function cabRoundsBoard(box, titlePrefix, onlyRounds) {
    var byRound = {}, mx = 0;
    (curEv.matches || []).forEach(function (m, idx) {
      var r = parseInt(m.round, 10); if (!r) return;
      (byRound[r] = byRound[r] || []).push({ m: m, idx: idx }); if (r > mx) mx = r;
    });
    if (!mx) { box.innerHTML = '<div style="color:var(--dim);font-size:12px">Раундов пока нет — нажмите «Сгенерировать».</div>'; return; }
    var h = '<div class="sw-rounds">';
    for (var r = 1; r <= mx; r++) {
      var cur = r === mx ? ' is-current' : '';
      h += '<div class="sw-round' + cur + '"><div class="sw-round-title">' + titlePrefix + ' ' + r + '</div>';
      (byRound[r] || []).slice().reverse().forEach(function (p) {
        var m = p.m, fin = m.status !== 'upcoming';
        var sa = parseInt(m.scoreA, 10) || 0, sb = parseInt(m.scoreB, 10) || 0;
        var wa = fin && sa > sb ? ' is-win' : (fin && sb > sa ? ' is-lose' : '');
        var wb = fin && sb > sa ? ' is-win' : (fin && sa > sb ? ' is-lose' : '');
        h += '<div class="sw-pair" data-midx="' + p.idx + '" style="cursor:pointer">' +
          '<div class="sw-pair-row' + wa + '">' + cabTeamLogo(m.teamA) + '<b>' + esc(cabTeamName(m.teamA)) + '</b><i>' + (fin ? sa : '–') + '</i></div>' +
          '<div class="sw-pair-row' + wb + '">' + cabTeamLogo(m.teamB) + '<b>' + esc(cabTeamName(m.teamB)) + '</b><i>' + (fin ? sb : '–') + '</i></div></div>';
      });
      h += '</div>';
    }
    box.innerHTML = h + '</div>';
    box.querySelectorAll('.sw-pair').forEach(function (el) {
      el.addEventListener('click', function () {
        document.querySelector('[data-evtab="matches"]').click();
        openMatchForm(parseInt(el.getAttribute('data-midx'), 10));
      });
    });
  }
  function cabRefreshStages() {
    if (!curEv) return;
    var f = cabFmt();
    if (cabIn(CAB_STAGE.swiss, f)) { cabRenderSwissStandings(); cabRoundsBoard(cabEl('evSwRoundsBox'), 'Round'); cabSwissInfo(); }
    if (f === 'round_robin') { cabRenderLeague(); }
  }
  function cabSwissInfo() {
    var cfg = cabSwissCfg();
    var mx = 0; cabRoundMatches().forEach(function (m) { if (parseInt(m.round, 10) > mx) mx = parseInt(m.round, 10); });
    cabEl('evSwInfo').textContent = 'До ' + cfg.winsTo + ' побед / ' + cfg.lossesTo + ' поражений, максимум раундов: ' + cfg.maxRounds + '. Сгенерировано раундов: ' + mx + '. Пары подбираются среди команд с одинаковым счётом, без повторных встреч.';
  }
  function cabShuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function cabPairSolve(list, opp, allowRematch) {
    if (!list.length) return [];
    var a = list[0];
    for (var i = list.length - 1; i >= 1; i--) {
      var b = list[i];
      if (!allowRematch && opp[a][b]) continue;
      var rest = list.filter(function (x, k) { return k !== 0 && k !== i; });
      var r = cabPairSolve(rest, opp, allowRematch);
      if (r) return [[a, b]].concat(r);
    }
    return null;
  }
  function cabSwissGenerate() {
    if (!curEv.teams || curEv.teams.length < 2) { setMsg(evMsgEl, 'err', 'Сначала выберите минимум 2 команды на шаге «Участники».'); return; }
    var cfg = cabSwissCfg();
    var cur = 0, pending = false;
    cabRoundMatches().forEach(function (m) { var r = parseInt(m.round, 10); if (r > cur) cur = r; });
    cabRoundMatches().forEach(function (m) { if (parseInt(m.round, 10) === cur && m.status === 'upcoming') pending = true; });
    if (pending) { setMsg(evMsgEl, 'err', 'В раунде ' + cur + ' есть незавершённые матчи — сначала внесите их результаты.'); return; }
    var n = cur + 1;
    if (n > cfg.maxRounds) { setMsg(evMsgEl, 'err', 'Достигнут максимум раундов (' + cfg.maxRounds + '). Увеличьте его на шаге «Паспорт».'); return; }
    var table = cabStandings(0, 0);
    var opp = {}; table.forEach(function (t) { opp[t.id] = t.opp; });
    var active = table.filter(function (t) { return t.w < cfg.winsTo && t.l < cfg.lossesTo; });
    if (active.length < 2) { setMsg(evMsgEl, 'err', 'Не осталось команд для нового раунда — Швейцарка завершена.'); return; }
    var pairs = [], warn = '';
    if (n === 1) {
      var ids = active.map(function (t) { return t.id; });
      var seeding = cabRule('swSeeding', 'random');
      if (seeding === 'random') ids = cabShuffle(ids);
      else if (seeding === 'rating') ids.sort(function (x, y) { return cabSeed(x) - cabSeed(y); });
      else ids = (curEv.teams || []).map(String);
      if (ids.length % 2) { setMsg(evMsgEl, 'err', 'Нечётное число команд (' + ids.length + ') — добавьте или уберите одну.'); return; }
      if (seeding === 'manual') { for (var i = 0; i < ids.length; i += 2) pairs.push([ids[i], ids[i + 1]]); }
      else { var h = ids.length / 2; for (var j = 0; j < h; j++) pairs.push([ids[j], ids[j + h]]); }
    } else {
      var buckets = {};
      active.forEach(function (t) { var k = t.w + '-' + t.l; (buckets[k] = buckets[k] || []).push(t); });
      var keys = Object.keys(buckets).sort(function (x, y) {
        var xs = x.split('-'), ys = y.split('-'); return (parseInt(ys[0], 10) - parseInt(xs[0], 10)) || (parseInt(xs[1], 10) - parseInt(ys[1], 10));
      });
      var carry = [];
      for (var ki = 0; ki < keys.length; ki++) {
        var grp = carry.concat(buckets[keys[ki]]); carry = [];
        grp.sort(function (x, y) { return x.seed - y.seed; });
        var res = null, ids2;
        if (grp.length % 2) {
          for (var fi = grp.length - 1; fi >= 0 && !res; fi--) {
            var restIds = grp.filter(function (x, q) { return q !== fi; }).map(function (x) { return x.id; });
            var tryRes = cabPairSolve(restIds, opp, false);
            if (tryRes) { res = tryRes; carry.push(grp[fi]); }
          }
          if (!res) {
            carry.push(grp.pop());
            ids2 = grp.map(function (x) { return x.id; });
            res = cabPairSolve(ids2, opp, true);
            if (res && res.length) warn = ' (в одной из групп пришлось допустить повторную встречу)';
          }
        } else {
          ids2 = grp.map(function (x) { return x.id; });
          res = cabPairSolve(ids2, opp, false);
          if (!res) { res = cabPairSolve(ids2, opp, true); if (res && res.length) warn = ' (в одной из групп пришлось допустить повторную встречу)'; }
        }
        pairs = pairs.concat(res || []);
      }
      if (carry.length) { setMsg(evMsgEl, 'err', 'Не удалось подобрать пару для всех команд (нечётное число в последней группе).'); return; }
    }
    var wByTeam = {}; table.forEach(function (t) { wByTeam[t.id] = t; });
    pairs.forEach(function (p) {
      var ta = wByTeam[p[0]], tb = wByTeam[p[1]];
      var decider = (ta && (ta.w === cfg.winsTo - 1 || ta.l === cfg.lossesTo - 1)) || (tb && (tb.w === cfg.winsTo - 1 || tb.l === cfg.lossesTo - 1));
      curEv.matches.unshift({
        id: 0, teamA: parseInt(p[0], 10), teamB: parseInt(p[1], 10), scoreA: 0, scoreB: 0, status: 'upcoming',
        format: (n > 1 && decider) ? cabRule('swBoDecider', 'BO3') : cabRule('swBo', 'BO1'),
        stage: 'Swiss R' + n, date: todayStr(), time: '19:00', autoloss: '', maps: [],
        veto: { bans: [], picks: [] }, stats: { teamA: [], teamB: [] }, round: n, slot: ''
      });
    });
    renderMatchesList(); cabFillStageFilter(); cabRefreshStages();
    setMsg(evMsgEl, 'ok', 'Раунд ' + n + ' создан: ' + pairs.length + ' пар' + warn + '. Матчи добавлены как предстоящие (попадут в Календарь).');
  }
  cabEl('evSwGenBtn').addEventListener('click', cabSwissGenerate);
  cabEl('evSwRecalcBtn').addEventListener('click', function () { cabRefreshStages(); setMsg(evMsgEl, 'ok', 'Таблица Швейцарки пересчитана из матчей.'); });

  // ---- Круговая лига ----
  function cabLeagueTours() {
    var n = (curEv.teams || []).length; if (n < 2) return 0;
    var per = (n % 2 ? n : n - 1);
    return per * (parseInt(cabRule('lgRounds', 1), 10) || 1);
  }
  function cabLeagueSchedule() {
    var ids = (curEv.teams || []).map(String);
    if (ids.length < 2) { setMsg(evMsgEl, 'err', 'Выберите минимум 2 команды.'); return; }
    var arr = ids.slice(); if (arr.length % 2) arr.push(null);
    var n = arr.length, per = n - 1, circles = parseInt(cabRule('lgRounds', 1), 10) || 1, added = 0;
    var have = {}; (curEv.matches || []).forEach(function (m) { if (m.round) have[m.round + ':' + [m.teamA, m.teamB].sort().join('-')] = true; });
    for (var c = 0; c < circles; c++) {
      var rot = arr.slice();
      for (var r = 0; r < per; r++) {
        var tour = c * per + r + 1;
        for (var i = 0; i < n / 2; i++) {
          var a = rot[i], b = rot[n - 1 - i]; if (!a || !b) continue;
          if (c % 2 === 1) { var tmp = a; a = b; b = tmp; }
          var key = tour + ':' + [parseInt(a, 10), parseInt(b, 10)].sort().join('-');
          if (have[key]) continue; have[key] = true;
          curEv.matches.push({
            id: 0, teamA: parseInt(a, 10), teamB: parseInt(b, 10), scoreA: 0, scoreB: 0, status: 'upcoming',
            format: cabRule('lgBo', 'BO1'), stage: 'Тур ' + tour, date: todayStr(), time: '19:00', autoloss: '', maps: [],
            veto: { bans: [], picks: [] }, stats: { teamA: [], teamB: [] }, round: tour, slot: ''
          }); added++;
        }
        rot.splice(1, 0, rot.pop());
      }
    }
    renderMatchesList(); cabFillStageFilter(); cabRefreshStages();
    setMsg(evMsgEl, 'ok', 'Расписание лиги: добавлено матчей — ' + added + ' (туров: ' + (per * circles) + ').');
  }
  function cabRenderLeague() {
    var box = cabEl('evLgStandings');
    var pw = parseInt(cabRule('lgPtsWin', 3), 10) || 0, pl = parseInt(cabRule('lgPtsLoss', 0), 10) || 0, pd = parseInt(cabRule('lgPtsDraw', 1), 10) || 0;
    var prize = parseInt(cabRule('lgPrizeZone', 3), 10) || 0, rel = parseInt(cabRule('lgRelZone', 0), 10) || 0;
    var t = cabStandings(pw, pl, pd);
    t.sort(function (x, y) { return (y.pts - x.pts) || (y.diff - x.diff) || (x.seed - y.seed); });
    if (!t.length) { box.innerHTML = '<div style="color:var(--dim);font-size:12px">Выберите команды на шаге «Участники».</div>'; }
    else {
      var h = '<div class="sw-table"><div class="sw-head"><span>#</span><span>Команда</span><span>В-П</span><span>Раунды ±</span><span>Очки</span><span>Форма</span></div>';
      t.forEach(function (r, i) {
        var zone = (i < prize) ? ' sw-row--zone-top' : ((rel && i >= t.length - rel) ? ' sw-row--elim' : '');
        var form = r.form.slice(-5).map(function (x) { return '<i class="' + x + '"></i>'; }).join('');
        h += '<div class="sw-row' + zone + '"><span class="sw-pos">' + (i + 1) + '</span>' + cabTeamCell(r.id) +
          '<span class="sw-num"><span class="sw-rec">' + (r.d ? r.w + '-' + r.d + '-' + r.l : r.w + '-' + r.l) + '</span></span>' +
          '<span class="sw-num sw-diff' + (r.diff > 0 ? ' is-pos' : (r.diff < 0 ? ' is-neg' : '')) + '">' + (r.diff > 0 ? '+' : '') + r.diff + '</span>' +
          '<span class="sw-num"><b>' + r.pts + '</b></span><span class="sw-st"><span class="lg-form">' + form + '</span></span></div>';
      });
      box.innerHTML = h + '</div>';
    }
    cabRoundsBoard(cabEl('evLgSchedule'), 'Тур');
  }
  cabEl('evLgScheduleBtn').addEventListener('click', cabLeagueSchedule);
  cabEl('evLgCalcBtn').addEventListener('click', function () { cabRefreshStages(); setMsg(evMsgEl, 'ok', 'Таблица лиги пересчитана из матчей.'); });

  // ---- Сетка: пресеты 8/16 и подтягивание счетов ----
  function cabMk(titles, sizes) {
    return titles.map(function (t, i) {
      var ms = []; for (var k = 0; k < sizes[i]; k++) ms.push(emptyBrMatch());
      return { title: t, matches: ms };
    });
  }
  function cabGF() { return { title: 'Grand Final', a: '', sa: '', b: '', sb: '' }; }
  function cabNew3rd() { return { title: '3rd Place Match', a: '', sa: '', b: '', sb: '' }; }
  function cabHasLower() {
    var b = curEv && curEv.bracket ? curEv.bracket : {};
    return (b.lower || []).some(function (r) { return (r.matches || []).length > 0; });
  }
  function cabApply3rd() {
    if (!curEv) return;
    if (!curEv.bracket) curEv.bracket = { upper: [], lower: [], final: null };
    var chk = cabEl('evBr3rd'), b = curEv.bracket;
    if (chk.checked) {
      if (cabHasLower() || cabFmt() === 'aim_1v1') {
        chk.checked = false; cabSyncRules();
        setMsg(evMsgEl, 'err', 'Матч за 3-е место доступен только для Single Elimination (без нижней сетки).');
      } else if (!b.third) b.third = cabNew3rd();
    } else if (b.third) {
      var t = b.third;
      if ((t.a || t.b || t.sa || t.sb) && !confirm('Удалить заполненный матч за 3-е место?')) { chk.checked = true; cabSyncRules(); return; }
      delete b.third;
    }
    renderBracketEditor();
  }
  function cabPreset(upT, upS, loT, loS) {
    curEv.bracket = { upper: cabMk(upT, upS), lower: loT ? cabMk(loT, loS) : [], final: cabGF() };
    if (!loT && cabEl('evBr3rd').checked) curEv.bracket.third = cabNew3rd();
    renderBracketEditor();
  }
  cabEl('brPresetSE8').addEventListener('click', function () { cabPreset(['Quarter-finals', 'Semi-finals'], [4, 2]); });
  cabEl('brPresetSE16').addEventListener('click', function () { cabPreset(['Round of 16', 'Quarter-finals', 'Semi-finals'], [8, 4, 2]); });
  cabEl('brPresetSE32').addEventListener('click', function () { cabPreset(['Round of 32', 'Round of 16', 'Quarter-finals', 'Semi-finals'], [16, 8, 4, 2]); });
  cabEl('brPresetDE8').addEventListener('click', function () {
    cabPreset(['Quarter-finals', 'Semi-finals', 'Upper Final'], [4, 2, 1], ['Lower R1', 'Lower R2', 'Lower R3', 'Lower Final'], [2, 2, 1, 1]);
  });
  cabEl('brPresetDE16').addEventListener('click', function () {
    cabPreset(['Round of 16', 'Quarter-finals', 'Semi-finals', 'Upper Final'], [8, 4, 2, 1],
      ['Lower R1', 'Lower R2', 'Lower R3', 'Lower R4', 'Lower R5', 'Lower Final'], [4, 4, 2, 2, 1, 1]);
  });
  function cabFindBracketMatch(bm, key) {
    var bound = null, best = null;
    (curEv.matches || []).forEach(function (m) {
      if (m.slot === key) { if (!bound) bound = m; return; }
      if (m.status === 'upcoming' || !bm.a || !bm.b) return;
      var same = (String(m.teamA) === String(bm.a) && String(m.teamB) === String(bm.b)) || (String(m.teamA) === String(bm.b) && String(m.teamB) === String(bm.a));
      if (!same) return;
      if (!best && !m.slot && !m.round && !/^(group|swiss|тур)/i.test(String(m.stage || ''))) best = m;
    });
    return bound || best;
  }
  cabEl('evBrPullBtn').addEventListener('click', function () {
    var b = curEv.bracket || {}, n = 0;
    function fill(bm, key) {
      var m = cabFindBracketMatch(bm, key); if (!m) return;
      var straight = true;
      if (m.slot === key) { bm.a = m.teamA; bm.b = m.teamB; }
      else straight = String(m.teamA) === String(bm.a);
      if (m.status !== 'upcoming') { bm.sa = String(straight ? m.scoreA : m.scoreB); bm.sb = String(straight ? m.scoreB : m.scoreA); }
      if (!m.slot) m.slot = key; n++;
    }
    ['upper', 'lower'].forEach(function (side) {
      (b[side] || []).forEach(function (r, ri) { (r.matches || []).forEach(function (bm, mi) { fill(bm, (side === 'upper' ? 'U' : 'L') + (ri + 1) + '-' + (mi + 1)); }); });
    });
    if (b.final) fill(b.final, 'GF');
    if (b.third) fill(b.third, '3RD');
    renderBracketEditor();
    setMsg(evMsgEl, n ? 'ok' : 'err', n ? 'Подтянуто счетов из матчей: ' + n + '.' : 'Подходящих сыгранных матчей не найдено (команды в слоте должны совпадать с матчем).');
  });

  // ---- Итоги: подсказка MVP ----
  cabEl('evSuggestMvpBtn').addEventListener('click', function () {
    var acc = {};
    (curEv.matches || []).forEach(function (m) {
      if (m.status === 'upcoming' || !m.stats) return;
      var rounds = 0;
      if (m.maps && m.maps.length) m.maps.forEach(function (mp) { rounds += (parseInt(mp.scoreA, 10) || 0) + (parseInt(mp.scoreB, 10) || 0); });
      if (!rounds) rounds = 24;
      ['teamA', 'teamB'].forEach(function (side) {
        (m.stats[side] || []).forEach(function (st) {
          if (!st.pid || !hasStatInput(st)) return;
          var r = parseFloat(st.rating); if (!isFinite(r)) r = parseFloat(calcPlayerStat(st.k, st.d, st.a, rounds).rating);
          var a = acc[st.pid] || (acc[st.pid] = { rw: 0, rat: 0, k: 0, d: 0, n: 0 });
          a.rw += rounds; a.rat += r * rounds; a.k += parseFloat(st.k) || 0; a.d += parseFloat(st.d) || 0; a.n++;
        });
      });
    });
    var top = Object.keys(acc).map(function (pid) { var a = acc[pid]; return { pid: pid, rating: a.rat / a.rw, kd: a.d > 0 ? a.k / a.d : a.k, n: a.n }; })
      .sort(function (x, y) { return y.rating - x.rating; }).slice(0, 3);
    var box = cabEl('evMvpHint');
    if (!top.length) { box.innerHTML = 'Нет статистики игроков в сыгранных матчах — внесите K / D / A.'; return; }
    box.innerHTML = '<div style="margin-top:6px">Топ-3 по Rating 3.0:</div>' + top.map(function (p, i) {
      return '<div class="adm-row" style="margin-top:6px"><span style="color:#fff;font-weight:700">' + (i + 1) + '. ' + esc(String(state.allPlayers[p.pid] || ('Player #' + p.pid))) + '</span>' +
        '<span>Rating ' + p.rating.toFixed(2) + ' · K/D ' + p.kd.toFixed(2) + ' · матчей: ' + p.n + '</span>' +
        '<button type="button" class="btn-default cab-mvp-pick" data-pid="' + esc(p.pid) + '" style="padding:3px 9px;font-size:10px">Выбрать</button></div>';
    }).join('');
    box.querySelectorAll('.cab-mvp-pick').forEach(function (bt) {
      bt.addEventListener('click', function () { cabEl('evMvp').value = bt.getAttribute('data-pid'); });
    });
  });


  var trRole = document.getElementById('trNewRole');
  trRole.innerHTML = ROLES.map(function (r) { return '<option value="' + r + '">' + r + '</option>'; }).join('');
  trRole.value = 'Rifler';
  trRole.addEventListener('change', function () { if (trRole.value === 'IGL') document.getElementById('trNewCap').checked = true; });
  var trSubs = document.createElement('div');
  trSubs.id = 'trNewSubs';
  trRole.parentNode.appendChild(trSubs);
  mountSubroles(trSubs, []);

  loadGh();
  if (cleanRepo(repoEl.value) && cleanToken(tokenEl.value)) syncSiteData();
})();
