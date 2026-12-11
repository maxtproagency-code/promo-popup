/*! Harvest · Різдвяний настрій v1.2 | кнопка → зірка → гірлянда + сніг → замети → сніговик */
(function () {
  if (window.__hvXmas) return;
  window.__hvXmas = true;

  /* ===== НАЛАШТУВАННЯ (можна перевизначити через window.hvXmasConfig у GTM) ===== */
  var CFG = {
    endDate: '2027-01-15T00:00:00',
    textOn: 'Додати різдвяний настрій',
    titleOff: 'Вимкнути різдвяний настрій',
    rememberChoice: true,
    density: 'heavy',          // 'light' | 'normal' | 'heavy'
    garland: true,             // гірлянда вгорі екрана
    drift: true,               // замети, що наростають унизу екрана
    pointerWind: true,         // курсор/палець розганяє сніжинки
    snowman: true,
    btnBg: '#1e3b2f',
    btnBorder: 'rgba(255,214,102,.55)',
    position: 'left'           // 'left' | 'right'
  };
  var user = window.hvXmasConfig || {};
  for (var k in user) if (user.hasOwnProperty(k)) CFG[k] = user[k];
  if (new Date() > new Date(CFG.endDate)) return;

  var KEY = 'hvx_xmas_on';
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var side = CFG.position === 'right' ? 'right' : 'left';
  var DENS = { light: 0.6, normal: 1, heavy: 1.7 }[CFG.density] || 1;
  var on = false, snow = null, garland = null, timers = [], btn, lastClick = 0;

  /* ---------- Криві руху ---------- */
  var E_OUT = 'cubic-bezier(.16,1,.3,1)';
  var E_IN = 'cubic-bezier(.7,0,.84,0)';
  var E_IO = 'cubic-bezier(.65,0,.35,1)';
  var E_POP = 'cubic-bezier(.34,1.56,.64,1)';

  /* ---------- CSS ---------- */
  var css =
    '#hvx-btn{position:fixed;' + side + ':16px;bottom:16px;z-index:2147483000;display:flex;align-items:center;justify-content:center;gap:8px;' +
      'height:44px;padding:0 18px;border:1px solid ' + CFG.btnBorder + ';border-radius:999px;background:' + CFG.btnBg + ';color:#fff;' +
      'font-family:inherit;font-size:14px;font-weight:600;line-height:1;letter-spacing:.2px;cursor:pointer;' +
      'box-shadow:0 6px 20px rgba(0,0,0,.2);-webkit-tap-highlight-color:transparent;' +
      'transition:transform .18s ' + E_OUT + ',box-shadow .18s ' + E_OUT + '}' +
    '#hvx-btn:hover{transform:translateY(-2px);box-shadow:0 10px 26px rgba(0,0,0,.25)}' +
    '#hvx-btn:active{transform:scale(.95);transition-duration:.1s}' +
    '#hvx-btn .hvx-ic{font-size:18px;display:inline-block}' +
    '#hvx-btn.hvx-mini{width:44px;padding:0}' +
    '#hvx-btn.hvx-mini .hvx-tx{display:none}' +
    '#hvx-btn.hvx-in{animation:hvxIn .5s ' + E_OUT + ' both}' +
    '#hvx-btn.hvx-mini .hvx-ic{animation:hvxIcon .45s ' + E_POP + ' both}' +
    '@keyframes hvxIn{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:none}}' +
    '@keyframes hvxIcon{from{transform:scale(.4) rotate(-90deg);opacity:0}to{transform:none;opacity:1}}' +

    '#hvx-canvas{position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2147482990}' +

    /* Зірка */
    '#hvx-star{position:fixed;left:50%;top:38%;width:130px;height:130px;margin:-65px 0 0 -65px;pointer-events:none;z-index:2147483001;' +
      'animation:hvxStarOut .95s 1.6s forwards}' +
    '@keyframes hvxStarOut{' +
      '0%{transform:none;opacity:1;animation-timing-function:' + E_IO + '}' +
      '16%{transform:translateY(10px) scale(.93);animation-timing-function:' + E_IN + '}' +
      '100%{transform:translate(4vw,-60vh) scale(.18) rotate(35deg);opacity:0}}' +
    '#hvx-star .hvx-core{position:absolute;left:0;top:0;width:100%;height:100%;animation:hvxStarIn .7s ' + E_POP + ' both}' +
    '@keyframes hvxStarIn{from{transform:scale(0) rotate(-140deg);opacity:0}to{transform:none;opacity:1}}' +
    '#hvx-star svg{width:100%;height:100%;filter:drop-shadow(0 0 12px rgba(255,200,60,.95)) drop-shadow(0 0 34px rgba(255,170,30,.55));' +
      'animation:hvxTwinkle 1.1s ' + E_IO + ' .7s infinite alternate}' +
    '@keyframes hvxTwinkle{from{transform:scale(1)}to{transform:scale(1.05)}}' +
    '#hvx-star .hvx-rays{position:absolute;left:-90px;top:-90px;right:-90px;bottom:-90px;border-radius:50%;opacity:0;' +
      'background:repeating-conic-gradient(rgba(255,226,140,.38) 0deg 5deg,rgba(255,226,140,0) 5deg 22deg);' +
      '-webkit-mask:radial-gradient(circle,#000 20%,transparent 68%);mask:radial-gradient(circle,#000 20%,transparent 68%);' +
      'animation:hvxRaysIn .6s ' + E_OUT + ' .25s forwards,hvxSpin 14s linear infinite}' +
    '@keyframes hvxRaysIn{to{opacity:1}}' +
    '@keyframes hvxSpin{to{transform:rotate(360deg)}}' +
    '#hvx-star .hvx-halo{position:absolute;left:-60px;top:-60px;right:-60px;bottom:-60px;border-radius:50%;' +
      'background:radial-gradient(circle,rgba(255,221,120,.55),rgba(255,221,120,0) 62%);animation:hvxHalo 1.6s ' + E_OUT + ' both}' +
    '@keyframes hvxHalo{0%{opacity:0;transform:scale(.3)}35%{opacity:1;transform:scale(1.05)}100%{opacity:.75;transform:scale(1)}}' +
    '#hvx-star .hvx-spark{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;' +
      'background:#fff3c4;box-shadow:0 0 8px #ffd34d;opacity:0;animation:hvxSpark .95s ' + E_OUT + ' forwards}' +
    '@keyframes hvxSpark{0%{opacity:1;transform:translate(0,0) scale(1.3)}70%{opacity:.9}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(.3)}}' +

    /* Гірлянда */
    '#hvx-garland{position:fixed;left:0;top:0;width:100%;height:80px;pointer-events:none;z-index:2147482998;' +
      'transform:translateY(-90px);transition:transform .4s ' + E_IN + '}' +
    '#hvx-garland.hvx-show{transform:none;transition:transform .8s ' + E_POP + '}' +
    '#hvx-garland svg{position:absolute;left:0;top:0;overflow:visible}' +
    '.hvx-bulb{position:absolute;width:12px;height:22px;margin-left:-6px;transform-origin:6px 0;' +
      'animation:hvxSwing var(--sd) ' + E_IO + ' var(--sdl) infinite alternate}' +
    '@keyframes hvxSwing{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}' +
    '.hvx-bulb i{position:absolute;display:block;margin:0;padding:0;border:0;font:0/0 a}' +
    '.hvx-bulb .hvx-bc{left:3px;top:0;width:6px;height:5px;border-radius:1.5px;background:#3a463d}' +
    '.hvx-bulb .hvx-bg{left:1px;top:4px;width:10px;height:15px;border-radius:50% 50% 50% 50%/40% 40% 60% 60%;background:#d7dbe0;' +
      'box-shadow:inset -2px -2px 3px rgba(0,0,0,.18),inset 2px 2px 2px rgba(255,255,255,.55);transition:background .35s ' + E_OUT + ' var(--ld)}' +
    '.hvx-bulb .hvx-bl{left:-11px;top:-4px;width:34px;height:34px;border-radius:50%;opacity:0;' +
      'background:radial-gradient(circle,var(--c) 0%,rgba(255,255,255,0) 65%);transition:opacity .35s ' + E_OUT + ' var(--ld)}' +
    '#hvx-garland.hvx-lit .hvx-bulb .hvx-bg{background:var(--c)}' +
    '#hvx-garland.hvx-lit .hvx-bulb .hvx-bl{opacity:.55;animation:hvxGlow var(--td) ' + E_IO + ' var(--tdl) infinite alternate}' +
    '@keyframes hvxGlow{from{opacity:.2}to{opacity:.85}}' +

    /* Сніговик */
    '#hvx-snowman{position:fixed;' + side + ':70px;bottom:0;width:76px;height:105px;pointer-events:none;z-index:2147482995;' +
      'transform:translateY(112%);transition:transform .4s ' + E_IN + '}' +
    '#hvx-snowman.hvx-show{transform:translateY(12%);transition:transform .75s ' + E_POP + '}' +

    '@media (prefers-reduced-motion: reduce){#hvx-star,#hvx-star *,#hvx-btn,#hvx-btn *,.hvx-bulb,.hvx-bulb *{animation-duration:.01s!important;animation-iteration-count:1!important}}';

  function injectCSS() {
    var st = document.createElement('style');
    st.id = 'hvx-style';
    st.appendChild(document.createTextNode(css));
    (document.head || document.documentElement).appendChild(st);
  }

  function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearTimers() { for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]); timers = []; }
  function rm(el) { if (el && el.parentNode) el.parentNode.removeChild(el); }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function load() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function track(state) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'xmas_mode', xmas_state: state });
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- Спрайти сніжинок ---------- */
  function sprite(size, draw) {
    var c = document.createElement('canvas'); c.width = c.height = size;
    draw(c.getContext('2d'), size); return c;
  }
  function softDot(x, s, edge, core) {
    var r = s / 2, g = x.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, 'rgba(236,244,253,1)');
    g.addColorStop(core, 'rgba(208,226,246,1)');
    g.addColorStop(edge, 'rgba(184,210,240,.6)');
    g.addColorStop(1, 'rgba(184,210,240,0)');
    x.fillStyle = g; x.fillRect(0, 0, s, s);
  }
  function crystal(x, s, kind) {
    function path() {
      x.beginPath();
      for (var i = 0; i < 6; i++) {
        x.rotate(Math.PI / 3);
        x.moveTo(0, 0); x.lineTo(0, -40);
        if (kind === 0) {
          x.moveTo(0, -17); x.lineTo(-10, -27); x.moveTo(0, -17); x.lineTo(10, -27);
          x.moveTo(0, -29); x.lineTo(-7, -36); x.moveTo(0, -29); x.lineTo(7, -36);
        } else if (kind === 1) {
          x.moveTo(-8, -14); x.lineTo(0, -10); x.lineTo(8, -14);
          x.moveTo(0, -26); x.lineTo(-6, -32); x.moveTo(0, -26); x.lineTo(6, -32);
        } else {
          x.moveTo(0, -12); x.lineTo(-12, -21); x.moveTo(0, -12); x.lineTo(12, -21);
          x.moveTo(0, -22); x.lineTo(-9, -29); x.moveTo(0, -22); x.lineTo(9, -29);
          x.moveTo(0, -31); x.lineTo(-5, -36); x.moveTo(0, -31); x.lineTo(5, -36);
        }
      }
    }
    x.translate(s / 2, s / 2); x.lineCap = 'round'; x.lineJoin = 'round';
    path(); x.strokeStyle = 'rgba(122,162,210,.95)'; x.lineWidth = 8; x.stroke();
    path(); x.strokeStyle = '#ffffff'; x.lineWidth = 3.4; x.stroke();
    x.beginPath(); x.arc(0, 0, 6, 0, 6.283); x.fillStyle = '#fff'; x.fill();
  }

  /* ---------- Сніг + замети + вітер від курсора ---------- */
  function Snow() {
    var cv = document.createElement('canvas'); cv.id = 'hvx-canvas';
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d'), W, H, dpr, flakes = [], raf, last = 0, t0 = 0, frameNo = 0;
    var alpha = 0, fadeFrom = 0, fadeTo = 1, fadeStart = 0, fadeDur = 1400;
    var S = {
      far: sprite(48, function (x, s) { softDot(x, s, 0.55, 0.35); }),
      dot: sprite(32, function (x, s) { softDot(x, s, 0.72, 0.35); }),
      bokeh: sprite(64, function (x, s) { softDot(x, s, 0.6, 0.15); }),
      cache: {}
    };
    function crSprite(kind, px) {
      var key = kind + '_' + px;
      if (!S.cache[key]) S.cache[key] = sprite(px, function (x, s) { x.scale(s / 96, s / 96); crystal(x, 96, kind); });
      return S.cache[key];
    }

    // замет: висоти по «стовпчиках» шириною BW px
    var BW = 4, drift = null, DMAX = 0;
    function initDrift() {
      if (!CFG.drift || reduce) return;
      var n = Math.ceil(W / BW) + 2, old = drift, nd = new Float32Array(n);
      if (old) for (var i = 0; i < n; i++) nd[i] = old[Math.min(old.length - 1, Math.round(i * old.length / n))];
      drift = nd; DMAX = W < 768 ? 16 : 26;
    }
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      for (var j = 0; j < flakes.length; j++) if (flakes[j].cr) flakes[j].img = null;
      initDrift();
    }

    // 0 — далекий, 1 — середній, 2 — близький (кристали + великі розмиті «боке»)
    function mk(f, layer, fromTop) {
      var cr = false;
      f.layer = layer; f.ex = 0; f.ey = 0;
      if (layer === 0) { f.s = rnd(4, 7); f.img = S.far; f.vy = rnd(0.3, 0.55); f.o = rnd(0.35, 0.55); f.sw = rnd(0.1, 0.25); f.k = 0.45; }
      else if (layer === 1) { cr = Math.random() < 0.3; f.s = cr ? rnd(12, 17) : rnd(5, 9); f.vy = rnd(0.6, 0.95); f.o = rnd(0.72, 0.9); f.sw = rnd(0.2, 0.45); f.k = 0.8; }
      else {
        var r = Math.random();
        if (r < 0.6) { cr = true; f.s = rnd(18, 30); f.o = rnd(0.88, 1); }
        else if (r < 0.8) { f.s = rnd(9, 12); f.img = S.dot; f.o = rnd(0.85, 1); }
        else { f.s = rnd(16, 26); f.img = S.bokeh; f.o = rnd(0.35, 0.55); }     // м'які «розфокусовані» пластівці
        f.vy = rnd(1, 1.45); f.sw = rnd(0.35, 0.7); f.k = 1.25;
      }
      if (layer === 1 && !cr) f.img = S.dot;
      f.cr = cr;
      if (cr) { f.kind = (Math.random() * 3) | 0; f.img = null; }
      if (reduce) f.vy *= 0.5;
      f.x = Math.random() * W;
      f.y = fromTop ? -f.s - Math.random() * 40 : -f.s - Math.random() * H * 0.95;
      f.ph = Math.random() * 6.283; f.fq = rnd(0.008, 0.02);
      f.rot = Math.random() * 6.283; f.vr = rnd(-0.012, 0.012);
      f.tp = Math.random() * 6.283; f.tf = rnd(0.012, 0.03);
      return f;
    }
    resize();
    var base = W < 768 ? 85 : 150;
    var n = reduce ? 35 : Math.round(base * DENS);
    var nf = Math.round(n * 0.42), nm = Math.round(n * 0.38), nn = n - nf - nm, i;
    for (i = 0; i < nf; i++) flakes.push(mk({}, 0));
    for (i = 0; i < nm; i++) flakes.push(mk({}, 1));
    for (i = 0; i < nn; i++) flakes.push(mk({}, 2));

    // курсор / палець
    var P = { x: -999, y: -999, vx: 0, vy: 0, t: 0 };
    function onMove(e) {
      var now = performance.now(), dt = Math.max(8, now - P.t);
      if (now - P.t < 120) { P.vx = (e.clientX - P.x) / dt * 16; P.vy = (e.clientY - P.y) / dt * 16; }
      else { P.vx = 0; P.vy = 0; }
      P.x = e.clientX; P.y = e.clientY; P.t = now;
    }
    if (CFG.pointerWind && !reduce) window.addEventListener('pointermove', onMove, { passive: true });

    function easeOut(p) { return 1 - Math.pow(1 - p, 3); }
    function easeIn(p) { return p * p * p; }

    function deposit(x, amt) {
      var c = Math.round(x / BW);
      for (var j = -3; j <= 3; j++) {
        var b = c + j; if (b < 0 || b >= drift.length) continue;
        var h = drift[b], w = 1 - Math.abs(j) / 4;
        drift[b] = h + amt * w * (1 - h / DMAX);
      }
    }

    function frame(t) {
      if (!t0) { t0 = t; fadeStart = t; }
      var dt = last ? Math.min((t - last) / 16.67, 3) : 1; last = t; frameNo++;
      var p = Math.min((t - fadeStart) / fadeDur, 1);
      alpha = fadeFrom + (fadeTo - fadeFrom) * (fadeTo > fadeFrom ? easeOut(p) : easeIn(p));
      var tt = t - t0;
      var wind = 0.22 * Math.sin(tt * 0.00019) + 0.12 * Math.sin(tt * 0.00051 + 1.3) + 0.18 * Math.pow(Math.max(0, Math.sin(tt * 0.00011 + 2)), 6);
      var pActive = t - P.t < 140, R = 120;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);

      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.ph += f.fq * dt; f.tp += f.tf * dt; f.rot += f.vr * dt;

        if (pActive && f.layer) {                          // пориви від курсора
          var dx = f.x - P.x, dy = f.y - P.y, d2 = dx * dx + dy * dy;
          if (d2 < R * R) {
            var d = Math.sqrt(d2) || 1, fall = 1 - d / R;
            f.ex += (P.vx * 0.05 + dx / d * 0.5) * fall * f.k;
            f.ey += (P.vy * 0.04 + dy / d * 0.3) * fall * f.k;
          }
        }
        f.ex *= Math.pow(0.95, dt); f.ey *= Math.pow(0.95, dt);
        f.y += (f.vy + f.ey) * dt;
        f.x += (Math.sin(f.ph) * f.sw + wind * f.k + f.ex) * dt;
        if (f.x < -f.s) f.x = W + f.s; else if (f.x > W + f.s) f.x = -f.s;

        if (drift && f.layer && fadeTo > 0) {
          var b = Math.round(f.x / BW);
          if (b >= 0 && b < drift.length && f.y >= H - drift[b] - f.s * 0.2) { deposit(f.x, f.s * 0.9); mk(f, f.layer, true); }
        }
        if (f.y > H + f.s) mk(f, f.layer, true);

        var a = alpha * f.o, h = f.s / 2;
        if (f.cr) {
          var flip = 0.45 + 0.55 * Math.abs(Math.cos(f.tp));
          if (f.layer === 2) a *= 0.86 + 0.14 * Math.sin(f.tp * 2.3);
          var c = Math.cos(f.rot), s = Math.sin(f.rot);
          ctx.setTransform(dpr * c * flip, dpr * s * flip, -dpr * s, dpr * c, dpr * f.x, dpr * f.y);
          ctx.globalAlpha = a;
          if (!f.img) f.img = crSprite(f.kind, Math.max(8, Math.round(f.s * dpr / 2) * 2));
          ctx.drawImage(f.img, -h, -h, f.s, f.s);
        } else {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalAlpha = a;
          ctx.drawImage(f.img, f.x - h, f.y - h, f.s, f.s);
        }
      }

      if (drift) drawDrift(dt);
      if (fadeTo === 0 && p >= 1) { destroy(); return; }
      raf = requestAnimationFrame(frame);
    }

    function drawDrift(dt) {
      var n = drift.length, j;
      if (frameNo % 4 === 0) {                              // згладжування поверхні
        for (j = 1; j < n - 1; j++) drift[j] = drift[j] * 0.6 + (drift[j - 1] + drift[j + 1]) * 0.2;
      }
      if (t_now() - P.t < 140 && P.y > H - DMAX - 40) {      // «змахнути» замет курсором
        var c = Math.round(P.x / BW), sp = Math.min(1, (Math.abs(P.vx) + Math.abs(P.vy)) / 20);
        for (j = -6; j <= 6; j++) { var b = c + j; if (b >= 0 && b < n) drift[b] *= 1 - 0.12 * sp * (1 - Math.abs(j) / 7); }
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = alpha;
      ctx.beginPath(); ctx.moveTo(0, H);
      for (j = 0; j < n; j++) ctx.lineTo(j * BW, H - drift[j]);
      ctx.lineTo(W, H); ctx.closePath();
      var g = ctx.createLinearGradient(0, H - DMAX, 0, H);
      g.addColorStop(0, '#f8fbff'); g.addColorStop(1, '#d9e6f5');
      ctx.fillStyle = g; ctx.fill();
      ctx.beginPath();
      for (j = 0; j < n; j++) { var y = H - drift[j]; if (j) ctx.lineTo(j * BW, y); else ctx.moveTo(0, y); }
      ctx.strokeStyle = 'rgba(150,186,226,.85)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    function t_now() { return performance.now(); }

    function destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      rm(cv);
    }
    window.addEventListener('resize', resize);
    raf = requestAnimationFrame(frame);

    return {
      stop: function () { fadeFrom = alpha; fadeTo = 0; fadeStart = last || performance.now(); fadeDur = 700; }
    };
  }

  /* ---------- Гірлянда ---------- */
  function Garland() {
    var el = document.createElement('div'); el.id = 'hvx-garland';
    var colors = ['#ff4b4b', '#ffc93c', '#3fd47a', '#4ab3ff', '#ff7ad9', '#fff1b8'];
    function build() {
      var W = window.innerWidth, segW = W < 768 ? 130 : 210, nSeg = Math.max(2, Math.round(W / segW)), seg = W / nSeg;
      var sag = Math.min(34, seg * 0.17), per = W < 768 ? 4 : 6, top = 2;
      var d = '', html = '', idx = 0, total = nSeg * per;
      var step = Math.min(35, 700 / total);                     // хвиля вмикання ≤ 0.7 с
      for (var s = 0; s < nSeg; s++) {
        var x0 = s * seg;
        d += 'M' + x0.toFixed(1) + ' ' + top + ' Q' + (x0 + seg / 2).toFixed(1) + ' ' + (top + sag * 2).toFixed(1) + ' ' + (x0 + seg).toFixed(1) + ' ' + top + ' ';
        for (var b = 0; b < per; b++) {
          var t = (b + 0.5) / per, x = x0 + t * seg, y = top + sag * 4 * t * (1 - t);
          html += '<div class="hvx-bulb" style="left:' + x.toFixed(1) + 'px;top:' + (y - 1).toFixed(1) + 'px;' +
            '--c:' + colors[idx % colors.length] + ';--sd:' + rnd(2.4, 3.4).toFixed(2) + 's;--sdl:-' + rnd(0, 3).toFixed(2) + 's;' +
            '--td:' + rnd(0.9, 1.8).toFixed(2) + 's;--tdl:-' + rnd(0, 2).toFixed(2) + 's;--ld:' + (0.55 + idx * step / 1000).toFixed(3) + 's">' +
            '<i class="hvx-bl"></i><i class="hvx-bc"></i><i class="hvx-bg"></i></div>';
          idx++;
        }
      }
      el.innerHTML = '<svg width="' + W + '" height="60" aria-hidden="true">' +
        '<path d="' + d + '" fill="none" stroke="#2f3b33" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="' + d + '" fill="none" stroke="rgba(255,255,255,.25)" stroke-width=".8" stroke-dasharray="3 4"/></svg>' + html;
    }
    build();
    document.body.appendChild(el);
    var rt;
    function onResize() { clearTimeout(rt); rt = setTimeout(build, 200); }
    window.addEventListener('resize', onResize);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.className = 'hvx-show hvx-lit'; }); });
    return {
      stop: function () {
        window.removeEventListener('resize', onResize);
        el.className = '';
        setTimeout(function () { rm(el); }, 450);
      }
    };
  }

  /* ---------- Різдвяна зірка ---------- */
  function showStar(onLeave) {
    var w = document.createElement('div'); w.id = 'hvx-star';
    var sparks = '', N = 14;
    for (var i = 0; i < N; i++) {
      var a = (i / N) * Math.PI * 2 - Math.PI / 2, d = rnd(85, 145);
      sparks += '<span class="hvx-spark" style="--x:' + Math.round(Math.cos(a) * d) + 'px;--y:' + Math.round(Math.sin(a) * d) +
        'px;animation-delay:' + (0.32 + i * 0.025).toFixed(3) + 's"></span>';
    }
    w.innerHTML = '<div class="hvx-rays"></div><div class="hvx-halo"></div>' + sparks +
      '<div class="hvx-core"><svg viewBox="0 0 100 100" aria-hidden="true"><defs>' +
      '<linearGradient id="hvxG" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#fff7cf"/><stop offset=".45" stop-color="#ffd54a"/><stop offset="1" stop-color="#eea200"/>' +
      '</linearGradient></defs>' +
      '<polygon points="50,4 61,37 96,37 68,58 78,92 50,72 22,92 32,58 4,37 39,37" fill="url(#hvxG)" stroke="#fff3b0" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<polygon points="50,18 56,39 50,60 44,39" fill="rgba(255,255,255,.45)"/>' +
      '</svg></div>';
    document.body.appendChild(w);
    later(onLeave, reduce ? 150 : 1750);
    later(function () { rm(w); }, reduce ? 600 : 2700);
  }

  /* ---------- Сніговик ---------- */
  function showSnowman() {
    if (!CFG.snowman || document.getElementById('hvx-snowman')) return;
    var sp = ' calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1"';
    var s = document.createElement('div'); s.id = 'hvx-snowman';
    s.innerHTML = '<svg viewBox="0 0 80 110" width="76" height="105" aria-hidden="true"><g>' +
      (reduce ? '' : '<animateTransform attributeName="transform" type="translate" values="0 0;0 1.2;0 0" dur="3s" repeatCount="indefinite"' + sp + '/>') +
      '<line x1="18" y1="76" x2="5" y2="65" stroke="#6b4a2b" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="5" cy="65" r="3.5" fill="#c8102e"/>' +
      '<circle cx="40" cy="84" r="24" fill="#fff" stroke="#c9d8e6" stroke-width="2"/>' +
      '<g><line x1="62" y1="76" x2="76" y2="62" stroke="#6b4a2b" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="76" cy="62" r="3.5" fill="#c8102e"/>' +
      (reduce ? '' : '<animateTransform attributeName="transform" type="rotate" values="0 62 76;-24 62 76;0 62 76" dur="1.6s" begin="0.9s" repeatCount="3" fill="freeze"' + sp + '/>') +
      '</g><g>' +
      (reduce ? '' : '<animateTransform attributeName="transform" type="rotate" values="0 40 60;-3 40 60;0 40 60" dur="1.6s" begin="1.05s" repeatCount="3" fill="freeze"' + sp + '/>') +
      '<circle cx="40" cy="44" r="17" fill="#fff" stroke="#c9d8e6" stroke-width="2"/>' +
      '<rect x="24" y="24" width="32" height="4" rx="2" fill="#222"/><rect x="30" y="8" width="20" height="17" rx="2" fill="#222"/>' +
      '<rect x="30" y="19" width="20" height="3" fill="#c8102e"/>' +
      '<circle cx="34" cy="41" r="2" fill="#222"/><circle cx="46" cy="41" r="2" fill="#222"/>' +
      '<path d="M35 50 Q40 53 45 50" stroke="#222" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
      '<polygon points="40,44 54,46.5 40,48" fill="#f07a1a"/>' +
      '</g>' +
      '<rect x="25" y="57" width="30" height="6" rx="3" fill="#c8102e"/><rect x="44" y="60" width="6" height="14" rx="2" fill="#c8102e"/>' +
      '<circle cx="40" cy="80" r="2" fill="#222"/><circle cx="40" cy="90" r="2" fill="#222"/>' +
      '</g></svg>';
    document.body.appendChild(s);
    requestAnimationFrame(function () { requestAnimationFrame(function () { s.className = 'hvx-show'; }); });
    later(hideSnowman, 7000);
  }
  function hideSnowman() {
    var s = document.getElementById('hvx-snowman'); if (!s) return;
    s.className = ''; setTimeout(function () { rm(s); }, 450);
  }

  /* ---------- Увімкнення / вимкнення ---------- */
  function setBtn(state) {
    btn.className = state ? 'hvx-mini' : 'hvx-in';
    btn.title = state ? CFG.titleOff : '';
    btn.setAttribute('aria-label', state ? CFG.titleOff : CFG.textOn);
    btn.setAttribute('aria-pressed', state ? 'true' : 'false');
    btn.innerHTML = state ? '<span class="hvx-ic">❄</span>'
                          : '<span class="hvx-ic">🎄</span><span class="hvx-tx">' + CFG.textOn + '</span>';
  }
  function startEffects(withSnowman) {
    if (!on) return;
    if (!snow) snow = Snow();
    if (CFG.garland && !garland) garland = Garland();
    if (withSnowman) later(showSnowman, 1400);
  }
  function turnOn(withIntro) {
    on = true; setBtn(true);
    if (withIntro) showStar(function () { startEffects(true); });
    else startEffects(false);
  }
  function turnOff() {
    on = false; clearTimers();
    rm(document.getElementById('hvx-star'));
    hideSnowman();
    if (snow) { snow.stop(); snow = null; }
    if (garland) { garland.stop(); garland = null; }
    setBtn(false);
  }

  function init() {
    injectCSS();
    btn = document.createElement('button');
    btn.id = 'hvx-btn'; btn.type = 'button';
    document.body.appendChild(btn);
    btn.addEventListener('click', function () {
      var now = Date.now(); if (now - lastClick < 350) return; lastClick = now;   // захист від подвійного тапу
      if (on) { turnOff(); if (CFG.rememberChoice) save('0'); track('off'); }
      else { turnOn(true); if (CFG.rememberChoice) save('1'); track('on'); }
    });
    if (CFG.rememberChoice && load() === '1') turnOn(false); else setBtn(false);
  }

  if (document.body) init();
  else document.addEventListener('DOMContentLoaded', init);
})();
