/* Yo'lchi — poyga sahifasi uchun UI mantiqi (o'yin mantiqi race.js'da, unga tegilmaydi). */
(function () {
  var Y = window.Yolchi, body = document.body;
  var $ = function (id) { return document.getElementById(id); };
  var st = Y.state();
  var MAX = { speed: 240, acc: 8, brake: 15, steer: 0.6 };

  function racer() { var r; try { r = JSON.parse(localStorage.getItem('bts-racer') || 'null'); } catch (e) {} r = r || {}; return { car: r.car || 'gentra', color: r.color || '#e5e7eb' }; }
  var cur = racer();

  /* ---------- Bosqichlar ---------- */
  function step(s) { body.dataset.step = s; Y.haptic(); }
  var want = null; try { want = sessionStorage.getItem('yolchi-step'); sessionStorage.removeItem('yolchi-step'); } catch (e) {}
  body.dataset.step = want === 'mode' ? 'mode' : 'garage';
  body.dataset.tab = 'friends';
  $('choose').onclick = function () { step('mode'); };
  $('toGarage').onclick = $('changeCar').onclick = function () { step('garage'); };
  document.querySelectorAll('.seg [data-tab]').forEach(function (b) {
    b.onclick = function () {
      if (b.dataset.tab === 'quick') { if (window.__ycQuick) { Y.toast('Tezkor xona qidirilmoqda…'); window.__ycQuick(); } else Y.toast('O‘yin hali yuklanmoqda'); return; }
      document.querySelectorAll('.seg [data-tab]').forEach(function (x) { x.classList.toggle('on', x === b); });
      body.dataset.tab = b.dataset.tab; Y.haptic();
    };
  });
  // Maxsus bo'yoqlar: do'konda olinganlari ochiladi (race.js [data-color] tugmalarini keyin ulaydi)
  var PAINTS = [['sun', 'Quyosh', '#ff7a3c'], ['ice', 'Muz', '#7f9cff'], ['emerald', 'Zumrad', '#12a37f']];
  var ownsPaint = function (id) { return !!st.vip || (st.paints || []).indexOf(id) >= 0; };
  document.querySelectorAll('.swatch.locked').forEach(function (b, i) {
    var p = PAINTS[i]; if (!p) return;
    b.removeAttribute('data-soon');
    if (ownsPaint(p[0])) {
      b.classList.remove('locked'); b.innerHTML = ''; b.dataset.color = p[2]; b.style.setProperty('--sw', p[2]); b.setAttribute('aria-label', p[1]);
    } else {
      b.setAttribute('aria-label', p[1] + ' — do‘konda'); b.addEventListener('click', function () { Y.toast(p[1] + ' bo‘yog‘i — do‘konda'); setTimeout(function () { location.href = '/#shop'; }, 500); });
    }
  });
  // Hali tayyor bo'lmagan bo'limlar (disk, stiker, 4-mashina) ko'rsatilmaydi
  document.querySelectorAll('.tabs3 [data-soon], .car-lock[data-soon]').forEach(function (b) { b.remove(); });
  document.querySelectorAll('[data-soon]').forEach(function (b) { b.addEventListener('click', function () { Y.toast('Tez kunda — do‘konda ochiladi'); }); });

  /* ---------- Yangi mashinalar: tangaga ochiladi ---------- */
  var ownsCar = function (k) { var c = Y.cars[k]; return !c || !(c.price || c.win) || (Y.state().cars || []).indexOf(k) >= 0; };
  // Sovrinli mashinalar: tangaga sotilmaydi, poygada yutib olinadi
  var WIN = {
    firsts5: { label: '5 g‘alaba', text: 'Poygada 5 marta 1-o‘rinni oling', prog: function (s) { return [Math.min(5, s.firsts || 0), 5]; } },
    tracks: { label: '5 trassa', text: 'Barcha 5 trassada 1-o‘rinni oling', prog: function (s) { return [Object.keys(s.trkWin || {}).length, 5]; } },
    firsts20: { label: '20 g‘alaba', text: 'Poygada 20 marta 1-o‘rinni oling', prog: function (s) { return [Math.min(20, s.firsts || 0), 20]; } }
  };
  function grantPrizes(s) {
    var got = [];
    Object.keys(Y.cars).forEach(function (k) { var c = Y.cars[k]; if (!c.win || (s.cars || []).indexOf(k) >= 0) return; var p = WIN[c.win].prog(s); if (p[0] >= p[1]) { s.cars = (s.cars || []).concat([k]); got.push(c.name); } });
    return got;
  }
  var armed = null;
  function lockCars() {
    document.querySelectorAll('.car-choice.kcar').forEach(function (b) {
      var k = b.dataset.car, own = ownsCar(k), pr = b.querySelector('.kprice');
      b.classList.toggle('klock', !own);
      if (!own && !pr) { pr = document.createElement('span'); pr.className = 'price kprice'; pr.innerHTML = Y.cars[k].win ? '🏆 ' + WIN[Y.cars[k].win].label : Y.icon('coin', null, 13) + Y.cars[k].price.toLocaleString('ru-RU'); b.appendChild(pr); }
      if (own && pr) pr.remove();
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.car-choice.kcar'); if (!b || ownsCar(b.dataset.car)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    var k = b.dataset.car, c = Y.cars[k], s = Y.state();
    if (c.win) { var w = WIN[c.win], pg = w.prog(s); Y.toast(c.name + ' — sovrin. ' + w.text + ' (' + pg[0] + '/' + pg[1] + ')'); return; }
    if ((s.coins || 0) < c.price) { Y.toast(c.name + ' — ' + c.price.toLocaleString('ru-RU') + ' tanga. Tanga yetmaydi — do‘konga o‘tilmoqda'); setTimeout(function () { location.href = '/#shop'; }, 900); return; }
    if (armed !== k) { armed = k; Y.toast(c.name + 'ni ' + c.price.toLocaleString('ru-RU') + ' tangaga olish uchun yana bir marta bosing'); return; }
    armed = null; s.coins -= c.price; s.cars = (s.cars || []).concat([k]); Y.save(s); st = s; Y.haptic('heavy'); Y.toast(c.name + ' garajingizga qo‘shildi!'); lockCars();
    document.dispatchEvent(new CustomEvent('yolchi:wallet')); b.click();
  }, true);
  (function () { var s0 = Y.state(), g0 = grantPrizes(s0); if (g0.length) { Y.save(s0); st = s0; } })();
  lockCars();
  // Saqlangan mashina hali ochilmagan bo'lsa — Gentraga qaytamiz
  if (!ownsCar(cur.car)) { try { var rr = JSON.parse(localStorage.getItem('bts-racer') || '{}'); rr.car = 'gentra'; localStorage.setItem('bts-racer', JSON.stringify(rr)); } catch (e) {} cur.car = 'gentra'; }

  /* ---------- Mashina ma'lumotlari va rasmlar ---------- */
  function paintCar() {
    var c = Y.cars[cur.car] || Y.cars.gentra;
    $('carName').textContent = c.name; $('carSub').textContent = c.sub; $('carClass').textContent = c.cls;
    $('stSpeed').textContent = c.speed + ' km/s'; $('brSpeed').style.width = (c.speed / MAX.speed * 100) + '%';
    $('stAcc').textContent = c.acc; $('brAcc').style.width = (c.acc / MAX.acc * 100) + '%';
    $('stBrake').textContent = c.brake; $('brBrake').style.width = (c.brake / MAX.brake * 100) + '%';
    $('stSteer').textContent = c.steer; $('brSteer').style.width = (c.steer / MAX.steer * 100) + '%';
    document.querySelectorAll('[data-thumb]').forEach(function (img) { img.src = Y.carImage(img.dataset.thumb, cur.color); });
    ['', '2'].forEach(function (k) {
      $('mySelImg' + k).src = Y.carImage(cur.car, cur.color); $('mySelName' + k).textContent = c.name; $('mySelSub' + k).textContent = c.sub;
    });
  }
  // race.js tanlangan mashina/rangni .selected klassi bilan belgilaydi — shundan o'qiymiz.
  function sync() {
    var c = document.querySelector('.car-choice.selected'), k = document.querySelector('.swatch.selected');
    var nc = c ? c.dataset.car : cur.car, nk = k ? k.dataset.color : cur.color;
    if (nc !== cur.car || nk !== cur.color || !sync.done) { cur.car = nc; cur.color = nk; sync.done = true; paintCar(); }
  }
  var mo = new MutationObserver(sync);
  document.querySelectorAll('[data-car],[data-color]').forEach(function (b) { mo.observe(b, { attributes: true, attributeFilter: ['class'] }); });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-car],[data-color]')) Y.haptic(); });
  paintCar(); setTimeout(sync, 0);

  /* ---------- Trassa soyasi, tanga, rekord ---------- */
  var tp = $('track-path');
  new MutationObserver(function () { $('track-shadow').setAttribute('d', tp.getAttribute('d') || ''); }).observe(tp, { attributes: true, attributeFilter: ['d'] });
  function coins() { document.querySelectorAll('.coins').forEach(function (el) { el.textContent = st.coins.toLocaleString('ru-RU'); }); }
  coins();
  /* ---------- Grafika sifati: Avto → Tiniq → Tejamkor ---------- */
  (function () {
    var b = $('gfx'); if (!b || !window.ycGfx) return;
    var ord = ['auto', 'high', 'low'], show = function () { var m = ycGfx.mode(); b.querySelector('b').textContent = { auto: 'HD', high: 'HD+', low: 'SD' }[m]; b.classList.toggle('on', m !== 'low'); };
    b.onclick = function () { var m = ord[(ord.indexOf(ycGfx.mode()) + 1) % 3]; ycGfx.set(m); show(); Y.haptic(); Y.toast('Grafika: ' + ycGfx.label(m) + (m === 'auto' ? ' — telefon tezligiga qarab o‘zi moslashadi' : m === 'high' ? ' — eng tiniq, kuchli telefonlar uchun' : ' — tezroq ishlaydi')); };
    show();
  })();
  /* ---------- Trassa tanlash (almashtirilganda sahifa qayta yuklanadi) ---------- */
  var TR = { id: 0, name: 'Toshkent Ring' };
  function bestOf(s) { return TR.id ? (s.bestRaceT || {})[TR.id] : s.bestRace; }
  function setBest(s, t) { if (TR.id) { s.bestRaceT = s.bestRaceT || {}; s.bestRaceT[TR.id] = t; } else s.bestRace = t; }
  (function trk() {
    var T = window.__ycTracks; if (!T) return setTimeout(trk, 60);
    var n = T.list.length; TR = { id: T.id, name: T.list[T.id].name };
    $('trkNo').textContent = '0' + (T.id + 1) + ' / 0' + n;
    $('trkName').textContent = TR.name; $('trkSub').textContent = T.list[T.id].sub; $('soloTrk').textContent = TR.name; $('miniTrk').textContent = TR.name.toUpperCase(); $('result-note').textContent = TR.name + ' · 3 aylana';
    $('best').textContent = bestOf(st) || '—';
    $('trkPrev').onclick = function () { Y.haptic(); T.set((T.id + n - 1) % n); };
    $('trkNext').onclick = function () { Y.haptic(); T.set((T.id + 1) % n); };
    var WX = ['sun', 'cloud', 'rain'], WXN = { sun: '☀ Quyoshli', cloud: '☁ Bulutli', rain: '🌧 Yomg‘ir' }, wx = 'sun';
    try { wx = localStorage.getItem('yolchi-wx') || 'sun'; } catch (e) {} if (!WXN[wx]) wx = 'sun';
    $('wxBtn').textContent = WXN[wx];
    $('wxBtn').onclick = function () { Y.haptic(); try { localStorage.setItem('yolchi-wx', WX[(WX.indexOf(wx) + 1) % 3]); sessionStorage.setItem('yolchi-step', 'mode'); } catch (e) {} location.reload(); };
  })();
  $('best').textContent = st.bestRace || '—';

  /* ---------- HUD: o'rin ---------- */
  var lb = $('leaderboard');
  new MutationObserver(function () {
    var items = lb.children, me = 0;
    for (var i = 0; i < items.length; i++) if (items[i].classList.contains('self')) me = i + 1;
    $('pos').textContent = me || 1; $('posOf').textContent = '/' + Math.max(items.length, 1);
  }).observe(lb, { childList: true });

  /* ---------- 06 · Natija va mukofot ---------- */
  var lastPhase = body.dataset.phase, awarded = false, resultText = '';
  function award() {
    var list = $('result-list').children, place = 0, finished = false, time = '';
    for (var i = 0; i < list.length; i++) {
      var b = list[i].querySelector('.player-info b');
      if (b && /· Siz$/.test(b.textContent)) {
        place = i + 1; list[i].classList.add('me');
        var t = list[i].querySelector('.result-time');
        time = t ? t.firstChild && t.firstChild.textContent : '';
        finished = !!(t && /FINISH|jarima/.test(t.textContent));
      }
    }
    if (!place && list.length === 1) { place = 1; var t1 = list[0].querySelector('.result-time'); time = t1 && t1.firstChild ? t1.firstChild.textContent : ''; finished = !!(t1 && /FINISH|jarima/.test(t1.textContent)); }
    var n = list.length;
    var net = window.__ycNet && window.__ycNet(), solo = !!net && !net.code;   // solo = botlar bilan poyga
    var coinsWon = !finished ? 10 : solo ? [50, 35, 25, 20][place - 1] || 20 : n > 1 ? [80, 50, 40, 30][place - 1] || 30 : 30;
    var xp = finished ? (n > 1 ? 60 - (place - 1) * 10 : 40) : 10;
    st = Y.state();
    var meSt = net && net.states && net.states.filter(function (x) { return x.id === net.id; })[0], driftPts = Math.round(meSt && meSt.score || 0), driftCoins = finished ? Math.min(40, Math.floor(driftPts / 400) * 5) : 0;
    coinsWon += driftCoins;
    if (st.vip) coinsWon *= 2;
    st.coins += coinsWon; st.xp += xp; if (finished) { st.racesToday = (st.racesToday || 0) + 1; st.races = (st.races || 0) + 1; if (n > 1 && place === 1 && !solo) st.wins = (st.wins || 0) + 1; if (n > 1 && place === 1) { st.firsts = (st.firsts || 0) + 1; st.trkWin = st.trkWin || {}; st.trkWin[TR.id] = 1; } }
    var prizes = finished ? grantPrizes(st) : [];
    if (finished && (solo || n === 1) && time && (!bestOf(st) || time < bestOf(st))) setBest(st, time);
    Y.save(st); coins();
    $('rwCoins').textContent = '+' + coinsWon;
    $('rwXp').lastChild.textContent = '+' + xp + ' tajriba';
    var lv = Y.level(st.xp);
    $('rwLv').textContent = lv.lv + '-daraja'; $('rwLvNum').textContent = lv.cur + ' / ' + lv.need; $('rwLvBar').style.width = Math.round(lv.cur / lv.need * 100) + '%';
    $('placeLine').textContent = n > 1 ? (place + '-o‘rin · ' + n + (solo ? ' mashina' : ' o‘yinchi') + (time ? ' · ' + time : '') + (solo && finished && bestOf(st) === time ? ' · yangi rekord!' : '')) : (finished ? 'Vaqtingiz: ' + time + (bestOf(st) === time ? ' · yangi rekord!' : '') : 'Poyga yakunlanmadi');
    resultText = n > 1 ? 'Yo‘lchi’da ' + TR.name + ' poygasida ' + place + '-o‘rinni oldim! 🏁' : 'Yo‘lchi’da ' + TR.name + ': ' + (time || '3 aylana') + ' ⏱ Meni yengib ko‘r!';
    if (prizes.length) { setTimeout(function () { Y.toast('🏆 ' + prizes.join(', ') + ' yutib olindi! Garajda ochildi'); lockCars(); }, 900); }
    if (driftPts > 50) $('placeLine').textContent += ' · drift ' + driftPts + (driftCoins ? ' (+' + driftCoins + ' tanga)' : '');
    Y.haptic('heavy');
  }
  new MutationObserver(function () {
    var p = body.dataset.phase;
    if (p === 'finished' && lastPhase !== 'finished' && !awarded) { awarded = true; setTimeout(award, 60); }
    if (p !== 'finished') awarded = false;
    if (p === 'menu' && lastPhase !== 'menu') coins();
    lastPhase = p;
  }).observe(body, { attributes: true, attributeFilter: ['data-phase'] });
  $('shareRes').onclick = function () { Y.share(resultText || 'Yo‘lchi’da poygaga chiq! 🏁', ''); };
})();
