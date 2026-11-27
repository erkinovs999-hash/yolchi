/* Yo'lchi: grafika sifati — ekran o'lchamiga mos (tiniq) render va FPS ga qarab o'zi moslashadigan aniqlik.
   Rejim localStorage 'yolchi-gfx': auto | high | low. */
(function () {
  var KEY = 'yolchi-gfx', DPR = window.devicePixelRatio || 1, touch = matchMedia('(pointer:coarse)').matches;
  function mode() { try { var m = localStorage.getItem(KEY); return m === 'high' || m === 'low' ? m : 'auto'; } catch (e) { return 'auto'; } }
  var MAX = { auto: Math.min(DPR, touch ? 2.25 : 2), high: Math.min(DPR, 3), low: Math.min(DPR, 1) };
  var START = { auto: Math.min(DPR, touch ? 1.75 : 2), high: MAX.high, low: MAX.low };
  var R = null, getScene = null, ratio = 1, drops = 0, aniso = 1, done = new WeakSet();

  function apply(r) { r = Math.max(1, Math.min(MAX[mode()], Math.round(r * 4) / 4)); if (r !== ratio && R) { ratio = r; R.setPixelRatio(r); } return ratio; }
  function sharpen() {
    var sc = getScene && getScene(); if (!sc || !aniso) return;
    sc.traverse(function (o) {
      var ms = o.material; if (!ms) return; ms = Array.isArray(ms) ? ms : [ms];
      ms.forEach(function (m) { ['map', 'normalMap', 'roughnessMap'].forEach(function (k) { var t = m[k]; if (t && !done.has(t) && t.anisotropy < aniso) { t.anisotropy = aniso; t.needsUpdate = true; done.add(t); } }); });
    });
  }
  // FPS kuzatuvi: sekinlashsa aniqlik pasayadi, bemalol ishlasa ko'tariladi
  var last = 0, acc = 0, n = 0, slow = 0, fast = 0;
  function tick(t) {
    requestAnimationFrame(tick);
    if (!R || document.hidden) { last = 0; return; }
    if (last) { var dt = t - last; if (dt < 250) { acc += dt; n++; } }
    last = t;
    if (acc < 1500) return;
    var fps = 1000 * n / acc; acc = 0; n = 0;
    if (mode() !== 'auto') return;
    if (fps < 40) { fast = 0; if (++slow >= 2) { slow = 0; drops++; apply(ratio - .25); } }
    else if (fps > 56 && drops < 3) { slow = 0; if (++fast >= 3) { fast = 0; apply(ratio + .25); } }
    else { slow = 0; fast = 0; }
  }
  window.ycGfx = {
    attach: function (renderer, sceneGetter) {
      R = renderer; getScene = sceneGetter; ratio = START[mode()]; R.setPixelRatio(ratio);
      try { aniso = Math.min(8, R.capabilities.getMaxAnisotropy()); } catch (e) { aniso = 1; }
      [1500, 5000, 12000].forEach(function (d) { setTimeout(sharpen, d); });
      requestAnimationFrame(tick);
    },
    sharpen: sharpen,
    mode: mode,
    ratio: function () { return ratio; },
    shadow: function () { return mode() === 'low' ? 1024 : 2048; },
    set: function (m) { try { localStorage.setItem(KEY, m); } catch (e) {} drops = 0; ratio = 0; apply(START[mode()]); return m; },
    label: function (m) { return { auto: 'Avto', high: 'Yuqori', low: 'Tejamkor' }[m || mode()]; }
  };
})();
