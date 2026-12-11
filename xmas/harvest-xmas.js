/*! Harvest · Різдвяний настрій v1.4.1 | кнопка → зірка → гірлянда, ялинка, сніг, замети → сніговик */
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
    tree: true,                // ялинка внизу поруч зі сніговиком (з боку кнопки)
    btnBg: '#1e3b2f',
    btnBorder: 'rgba(255,214,102,.55)',
    position: 'left'           // 'left' | 'right'
  };
  var user = window.hvXmasConfig || {};
  for (var k in user) if (user.hasOwnProperty(k)) CFG[k] = user[k];
  if (new Date() > new Date(CFG.endDate)) return;

  var KEY = 'hvx_xmas_on';
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var side = CFG.position === 'right' ? 'right' : 'left', other = side === 'left' ? 'right' : 'left';
  var DENS = { light: 0.6, normal: 1, heavy: 1.7 }[CFG.density] || 1;
  var compact = false, on = false, snow = null, garland = null, tree = null, timers = [], btn, lastClick = 0;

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
      'transition:transform .18s ' + E_OUT + ',box-shadow .18s ' + E_OUT + ',padding .4s ' + E_IO + ',gap .4s ' + E_IO + '}' +
    '#hvx-btn .hvx-tx{display:inline-block;max-width:260px;overflow:hidden;white-space:nowrap;transition:max-width .4s ' + E_IO + ',opacity .25s ' + E_OUT + '}' +
    '#hvx-btn.hvx-compact{padding:0 9px;gap:0}' +
    '#hvx-btn.hvx-compact .hvx-tx{max-width:0;opacity:0}' +
    '@media (hover:hover){#hvx-btn.hvx-compact:hover{padding:0 18px;gap:8px}#hvx-btn.hvx-compact:hover .hvx-tx{max-width:260px;opacity:1}}' +
    '#hvx-btn.hvx-compact:not(.hvx-mini) .hvx-ic{animation:hvxWig 6s ' + E_IO + ' 1.2s infinite}' +
    '@keyframes hvxWig{0%,86%,100%{transform:none}90%{transform:rotate(-14deg) scale(1.1)}94%{transform:rotate(10deg) scale(1.1)}97%{transform:rotate(-4deg)}}' +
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
    '#hvx-snowman{position:fixed;' + side + ':66px;bottom:0;width:88px;height:116px;pointer-events:none;z-index:2147482995;' +
      'transform:translateY(112%);transition:transform .45s ' + E_IN + '}' +
    '#hvx-snowman.hvx-show{transform:translateY(9%);transition:transform .75s ' + E_POP + '}' +
    '#hvx-snowman svg{width:100%;height:100%;overflow:visible}' +
    '.hvx-sm-body{transform-box:view-box;transform-origin:50px 130px;animation:hvxSmLand .6s ' + E_OUT + ' .6s both}' +
    '@keyframes hvxSmLand{0%{transform:none}25%{transform:scale(1.05,.93)}65%{transform:scale(.98,1.02)}100%{transform:none}}' +
    '.hvx-sm-arm{transform-box:view-box;transform-origin:67px 70px;animation:hvxSmWave 5.6s .95s both}' +
    '@keyframes hvxSmWave{' +
      '0%{transform:rotate(46deg);animation-timing-function:' + E_OUT + '}' +
      '13%{transform:rotate(-16deg);animation-timing-function:' + E_IO + '}' +
      '25%{transform:rotate(12deg);animation-timing-function:' + E_IO + '}' +
      '37%{transform:rotate(-16deg);animation-timing-function:' + E_IO + '}' +
      '49%{transform:rotate(12deg);animation-timing-function:' + E_IO + '}' +
      '61%{transform:rotate(-16deg);animation-timing-function:' + E_IO + '}' +
      '73%{transform:rotate(6deg);animation-timing-function:' + E_IO + '}' +
      '100%{transform:rotate(46deg)}}' +
    '.hvx-sm-head{transform-box:view-box;transform-origin:50px 55px;animation:hvxSmTilt 5.6s 1.08s both}' +
    '@keyframes hvxSmTilt{' +
      '0%,100%{transform:none;animation-timing-function:' + E_IO + '}' +
      '13%,37%,61%{transform:rotate(4deg);animation-timing-function:' + E_IO + '}' +
      '25%,49%{transform:rotate(-1.5deg);animation-timing-function:' + E_IO + '}' +
      '73%{transform:rotate(1deg);animation-timing-function:' + E_IO + '}}' +
    '.hvx-sm-pom{transform-box:view-box;transform-origin:50px 15px;animation:hvxSmPom 5.6s 1.2s both}' +
    '@keyframes hvxSmPom{0%,100%{transform:none}13%,37%,61%{transform:rotate(9deg)}25%,49%{transform:rotate(-5deg)}}' +
    '.hvx-sm-larm{transform-box:view-box;transform-origin:33px 70px;animation:hvxSmL 3.2s ' + E_IO + ' infinite alternate}' +
    '@keyframes hvxSmL{from{transform:rotate(-3deg)}to{transform:rotate(5deg)}}' +
    '.hvx-sm-eyes{transform-box:fill-box;transform-origin:50% 50%;animation:hvxBlink 4.3s 2.2s infinite}' +
    '@keyframes hvxBlink{0%,91%,100%{transform:none}94.5%{transform:scaleY(.1)}}' +
    '.hvx-sm-tail{transform-box:fill-box;transform-origin:50% 0;animation:hvxTail 2.3s ' + E_IO + ' infinite alternate}' +
    '@keyframes hvxTail{from{transform:rotate(-6deg)}to{transform:rotate(8deg)}}' +

    /* Ялинка */
    '#hvx-tree{position:fixed;' + side + ':156px;bottom:0;width:116px;height:155px;pointer-events:none;z-index:2147482994;' +
      'transform-origin:50% 100%;transition:transform .45s ' + E_IN + ',opacity .45s ' + E_IN + '}' +
    '#hvx-tree.hvx-out{transform:translateY(30%) scale(.5);opacity:0}' +
    '#hvx-tree svg{width:100%;height:100%;overflow:visible}' +
    '@media (max-width:767px){#hvx-tree{width:82px;height:110px;' + side + ':150px}}' +
    '.hvx-t-pop{transform-box:fill-box;transform-origin:50% 100%;animation:hvxGrow .55s ' + E_POP + ' var(--d) both}' +
    '@keyframes hvxGrow{from{transform:scale(0);opacity:0}to{transform:none;opacity:1}}' +
    '.hvx-t-orn{transform-box:fill-box;transform-origin:50% 50%;animation:hvxGrow .42s ' + E_POP + ' var(--d) both}' +
    '.hvx-t-swag{stroke-dasharray:1;stroke-dashoffset:1;animation:hvxDraw .65s ' + E_IO + ' var(--d) forwards}' +
    '@keyframes hvxDraw{to{stroke-dashoffset:0}}' +
    '.hvx-t-lights{opacity:0;animation:hvxFade .5s ' + E_OUT + ' 1.45s forwards}' +
    '@keyframes hvxFade{to{opacity:1}}' +
    '.hvx-t-light{animation:hvxLight var(--td) ' + E_IO + ' var(--tdl) infinite alternate}' +
    '@keyframes hvxLight{from{opacity:.3}to{opacity:1}}' +
    '.hvx-t-star{transform-box:fill-box;transform-origin:50% 50%;animation:hvxTStar .75s ' + E_POP + ' 1.5s both}' +
    '@keyframes hvxTStar{from{transform:translateY(-22px) scale(.2) rotate(-120deg);opacity:0}to{transform:none;opacity:1}}' +
    '.hvx-t-glow{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:hvxTGlow 1.8s ' + E_IO + ' 2.1s infinite alternate}' +
    '@keyframes hvxTGlow{from{transform:scale(.8);opacity:.45}to{transform:scale(1.2);opacity:.95}}' +
    '.hvx-t-spk{transform-box:fill-box;transform-origin:50% 50%;transform:scale(0);animation:hvxSpk 3.2s ' + E_IO + ' var(--d) infinite}' +
    '@keyframes hvxSpk{0%{transform:scale(0) rotate(0)}10%{transform:scale(1) rotate(45deg)}22%,100%{transform:scale(0) rotate(90deg)}}' +

    '@media (prefers-reduced-motion: reduce){#hvx-star,#hvx-star *,#hvx-btn,#hvx-btn *,.hvx-bulb,.hvx-bulb *,#hvx-snowman *,#hvx-tree *{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}}';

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

  /* ---------- Сніговик (CSS-анімації стартують у момент появи) ---------- */
  var smTimer = null;
  function showSnowman() {
    if (!CFG.snowman || !on || document.getElementById('hvx-snowman')) return;
    var s = document.createElement('div'); s.id = 'hvx-snowman';
    s.innerHTML =
      '<svg viewBox="0 0 100 132" aria-hidden="true"><defs>' +
      '<radialGradient id="hvxSnow" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#f3f7fc"/><stop offset="1" stop-color="#cbdcee"/></radialGradient>' +
      '<linearGradient id="hvxHat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5a5f"/><stop offset="1" stop-color="#b30f2a"/></linearGradient>' +
      '<linearGradient id="hvxCar" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff9a3c"/><stop offset="1" stop-color="#e5631a"/></linearGradient>' +
      '</defs>' +
      '<ellipse cx="50" cy="130" rx="30" ry="3.5" fill="rgba(40,70,110,.14)"/>' +
      '<g class="hvx-sm-body">' +
        // ліва рука (ледь погойдується)
        '<g class="hvx-sm-larm"><path d="M33 70 L15 80 M21 77 L16 72 M17 79 L11 79" stroke="#6b4a2b" stroke-width="2.6" stroke-linecap="round" fill="none"/></g>' +
        // права рука, що махає (обертається навколо плеча)
        '<g class="hvx-sm-arm"><path d="M67 70 L87 57 M81 61 L84 53 M87 57 L93 55 M87 57 L90 51" stroke="#6b4a2b" stroke-width="2.6" stroke-linecap="round" fill="none"/></g>' +
        '<circle cx="50" cy="106" r="24" fill="url(#hvxSnow)" stroke="rgba(140,175,215,.55)"/>' +
        '<circle cx="50" cy="71" r="19" fill="url(#hvxSnow)" stroke="rgba(140,175,215,.55)"/>' +
        '<circle cx="50" cy="65" r="2" fill="#2b2b2b"/><circle cx="50" cy="73" r="2" fill="#2b2b2b"/><circle cx="50" cy="81" r="2" fill="#2b2b2b"/>' +
        '<g class="hvx-sm-head">' +
          '<circle cx="50" cy="40" r="15" fill="url(#hvxSnow)" stroke="rgba(140,175,215,.55)"/>' +
          '<ellipse cx="41" cy="46" rx="3.2" ry="2" fill="#ff9aa8" opacity=".55"/><ellipse cx="59" cy="46" rx="3.2" ry="2" fill="#ff9aa8" opacity=".55"/>' +
          '<g class="hvx-sm-eyes"><ellipse cx="44.5" cy="38.5" rx="1.9" ry="2.3" fill="#262626"/><ellipse cx="55.5" cy="38.5" rx="1.9" ry="2.3" fill="#262626"/>' +
            '<circle cx="45.2" cy="37.6" r=".7" fill="#fff"/><circle cx="56.2" cy="37.6" r=".7" fill="#fff"/></g>' +
          '<path d="M50 42 L63 45.2 L50 46.8 Z" fill="url(#hvxCar)"/><path d="M54 43.2 L55 45.6 M58 44.1 L58.6 45.8" stroke="#c9521a" stroke-width=".6"/>' +
          '<path d="M45 49.5 Q50 53 55 49.5" stroke="#262626" stroke-width="1.3" fill="none" stroke-linecap="round"/>' +
          // в'язана шапка з помпоном
          '<path d="M35.5 33 Q36 16 50 15 Q64 16 64.5 33 Z" fill="url(#hvxHat)"/>' +
          '<path d="M41 30 Q42 21 46 18 M50 29 L50 17 M59 30 Q58 21 54 18" stroke="rgba(255,255,255,.18)" stroke-width="1.2" fill="none"/>' +
          '<rect x="34" y="29" width="32" height="7" rx="3.5" fill="#f4f6f9" stroke="rgba(140,175,215,.6)" stroke-width=".6"/>' +
          '<path d="M38 30v5M42 30v5M46 30v5M50 30v5M54 30v5M58 30v5M62 30v5" stroke="rgba(140,175,215,.45)" stroke-width=".7"/>' +
          '<g class="hvx-sm-pom"><circle cx="50" cy="12" r="5.2" fill="#fff" stroke="rgba(140,175,215,.6)" stroke-width=".6"/><circle cx="48.5" cy="10.6" r="1.6" fill="#fff"/></g>' +
        '</g>' +
        // шарф (кінчик погойдується)
        '<path d="M35 53 Q50 61 65 53 L65.5 58.5 Q50 66.5 34.5 58.5 Z" fill="#c8102e"/>' +
        '<path d="M40 56.6 L40.6 61.6 M47 58.2 L47.2 63.4 M54 58.2 L53.8 63.4 M60.5 56.4 L60 61.4" stroke="#fff" stroke-width="1.6" opacity=".9"/>' +
        '<g class="hvx-sm-tail"><path d="M57 59 L64 59 L65 76 L58 76 Z" fill="#b30f2a"/>' +
          '<path d="M57.4 64 L64.3 64 M57.7 69 L64.6 69" stroke="#fff" stroke-width="1.6" opacity=".9"/>' +
          '<path d="M58.5 76 v3 M60.5 76 v3.4 M62.5 76 v3 M64.4 76 v2.6" stroke="#b30f2a" stroke-width="1.1" stroke-linecap="round"/></g>' +
      '</g></svg>';
    document.body.appendChild(s);
    requestAnimationFrame(function () { requestAnimationFrame(function () { s.className = 'hvx-show'; }); });
    later(hideSnowman, 8200);
    later(showSnowman, 45000);          // поки сніг увімкнено — визирає раз на ~45 с
  }
  function hideSnowman() {
    var s = document.getElementById('hvx-snowman'); if (!s) return;
    s.className = ''; setTimeout(function () { rm(s); }, 500);
  }

  /* ---------- Ялинка ---------- */
  function Tree() {
    var el = document.createElement('div'); el.id = 'hvx-tree';
    function q(p0, p1, p2, t) { var u = 1 - t; return u * u * p0 + 2 * u * t * p1 + t * t * p2; }
    var swags = [
      { d: [24, 120, 60, 133, 98, 118], t: 0.7 },
      { d: [31, 92, 60, 103, 90, 90], t: 0.85 },
      { d: [40, 63, 60, 72, 80, 62], t: 1.0 }
    ];
    var lc = ['#fff4c2', '#ffd24a', '#ff5a5f', '#7cc6ff', '#8af0a8'];
    var swagSvg = '', lights = '', li = 0;
    swags.forEach(function (s) {
      var d = s.d;
      swagSvg += '<path class="hvx-t-swag" style="--d:' + s.t + 's" pathLength="1" d="M' + d[0] + ' ' + d[1] + ' Q' + d[2] + ' ' + d[3] + ' ' + d[4] + ' ' + d[5] + '" fill="none" stroke="#f3c74a" stroke-width="1.5" stroke-linecap="round"/>';
      for (var t = 0.12; t < 0.95; t += 0.19) {
        var x = q(d[0], d[2], d[4], t), y = q(d[1], d[3], d[5], t), c = lc[li % lc.length];
        lights += '<g class="hvx-t-light" style="--td:' + rnd(0.7, 1.5).toFixed(2) + 's;--tdl:-' + rnd(0, 1.5).toFixed(2) + 's">' +
          '<circle cx="' + x.toFixed(1) + '" cy="' + (y + 1).toFixed(1) + '" r="3.4" fill="' + c + '" opacity=".35"/>' +
          '<circle cx="' + x.toFixed(1) + '" cy="' + (y + 1).toFixed(1) + '" r="1.5" fill="' + c + '"/></g>';
        li++;
      }
    });
    var orn = [[60, 50, '#f2b134'], [46, 70, '#e9edf5'], [70, 70, '#d7263d'], [38, 98, '#2b7de9'], [60, 100, '#d7263d'],
               [82, 97, '#f2b134'], [41, 112, '#f2b134'], [80, 110, '#d7263d'], [30, 124, '#d7263d'], [52, 128, '#f2b134'],
               [76, 127, '#2b7de9'], [94, 124, '#e9edf5']];
    var ornSvg = '';
    orn.forEach(function (o, i) {
      ornSvg += '<g class="hvx-t-orn" style="--d:' + (0.95 + i * 0.045).toFixed(3) + 's">' +
        '<circle cx="' + o[0] + '" cy="' + o[1] + '" r="3.6" fill="' + o[2] + '" stroke="rgba(0,0,0,.18)" stroke-width=".5"/>' +
        '<circle cx="' + (o[0] - 1.2) + '" cy="' + (o[1] - 1.3) + '" r="1.1" fill="#fff" opacity=".75"/></g>';
    });
    function tier(path, edge, blobs, delay) {
      var b = '';
      for (var i = 0; i < blobs.length; i++) b += '<circle cx="' + blobs[i][0] + '" cy="' + blobs[i][1] + '" r="' + (blobs[i][2] || 2.4) + '" fill="#fff"/>';
      return '<g class="hvx-t-pop" style="--d:' + delay + 's"><path d="' + path + '" fill="url(#hvxTG)"/>' +
        '<path d="' + path + '" fill="url(#hvxTH)"/>' +
        '<path d="' + edge + '" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' + b + '</g>';
    }
    function sparkle(x, y, d) {
      return '<g transform="translate(' + x + ' ' + y + ')"><path class="hvx-t-spk" style="--d:' + d + 's" d="M0 -4.5 L1 -1 L4.5 0 L1 1 L0 4.5 L-1 1 L-4.5 0 L-1 -1Z" fill="#fff8d6"/></g>';
    }
    // зірка на верхівці
    var sp = '', R = 8, r = 3.4;
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; sp += (60 + Math.cos(a) * rr).toFixed(2) + ',' + (17 + Math.sin(a) * rr).toFixed(2) + ' '; }

    el.innerHTML = '<svg viewBox="0 0 120 160" aria-hidden="true"><defs>' +
      '<linearGradient id="hvxTG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3fae6e"/><stop offset=".55" stop-color="#22804f"/><stop offset="1" stop-color="#155a38"/></linearGradient>' +
      '<linearGradient id="hvxTH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(255,255,255,0)"/><stop offset="1" stop-color="rgba(0,40,20,.25)"/></linearGradient>' +
      '<linearGradient id="hvxTM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d8e6f5"/></linearGradient>' +
      '<linearGradient id="hvxTS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff7cf"/><stop offset=".5" stop-color="#ffd54a"/><stop offset="1" stop-color="#eea200"/></linearGradient>' +
      '<radialGradient id="hvxTGl"><stop offset="0" stop-color="rgba(255,214,90,.9)"/><stop offset="1" stop-color="rgba(255,214,90,0)"/></radialGradient>' +
      '</defs>' +
      '<ellipse cx="60" cy="156" rx="52" ry="4" fill="rgba(40,70,110,.12)"/>' +
      '<path class="hvx-t-pop" style="--d:0s" d="M2 160 Q16 141 60 143 Q104 141 118 160 Z" fill="url(#hvxTM)" stroke="rgba(150,185,225,.7)" stroke-width="1"/>' +
      '<rect class="hvx-t-pop" style="--d:.06s" x="54" y="128" width="12" height="19" rx="2" fill="#7a5230"/>' +
      tier('M60 74 Q76 104 108 132 Q60 142 12 132 Q44 104 60 74Z', 'M13 132 Q60 142 107 132', [[22, 135], [40, 138.5, 2.8], [66, 139.5], [88, 137, 2.8], [101, 134]], 0.12) +
      tier('M60 46 Q74 74 98 102 Q60 111 22 102 Q46 74 60 46Z', 'M23 102 Q60 111 97 102', [[33, 105], [52, 108, 2.6], [72, 108], [88, 105.5]], 0.22) +
      tier('M60 20 Q70 44 86 72 Q60 80 34 72 Q50 44 60 20Z', 'M35 72 Q60 80 85 72', [[44, 75], [62, 77.5, 2.6], [77, 75]], 0.32) +
      swagSvg + ornSvg +
      '<g class="hvx-t-lights">' + lights + '</g>' +
      sparkle(28, 106, 2.4) + sparkle(88, 82, 3.3) + sparkle(50, 58, 4.1) + sparkle(96, 126, 5.0) +
      '<g class="hvx-t-star"><circle class="hvx-t-glow" cx="60" cy="17" r="15" fill="url(#hvxTGl)"/>' +
        '<polygon points="' + sp + '" fill="url(#hvxTS)" stroke="#fff1b0" stroke-width=".8" stroke-linejoin="round"/></g>' +
      // подарунки
      '<g class="hvx-t-pop" style="--d:.42s"><rect x="13" y="137" width="19" height="15" rx="1.5" fill="#c8102e"/>' +
        '<rect x="21" y="137" width="3" height="15" fill="#f3c74a"/><rect x="13" y="142.5" width="19" height="3" fill="#f3c74a"/>' +
        '<path d="M22.5 137 Q16 131 18.5 134.5 Q20 137 22.5 137 Q29 131 26.5 134.5 Q25 137 22.5 137" fill="none" stroke="#f3c74a" stroke-width="1.6"/></g>' +
      '<g class="hvx-t-pop" style="--d:.52s"><rect x="88" y="140" width="16" height="12" rx="1.5" fill="#2b6fd6"/>' +
        '<rect x="94.5" y="140" width="3" height="12" fill="#fff"/><rect x="88" y="144.5" width="16" height="3" fill="#fff"/>' +
        '<path d="M96 140 Q91 135 93 138 Q94 140 96 140 Q101 135 99 138 Q98 140 96 140" fill="none" stroke="#fff" stroke-width="1.4"/></g>' +
      '</svg>';
    document.body.appendChild(el);
    return {
      stop: function () { el.className = 'hvx-out'; setTimeout(function () { rm(el); }, 500); }
    };
  }

  /* ---------- Увімкнення / вимкнення ---------- */
  function setBtn(state) {
    btn.className = (state ? 'hvx-mini' : 'hvx-in') + (compact ? ' hvx-compact' : '');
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
    if (CFG.tree && !tree) tree = Tree();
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
    if (tree) { tree.stop(); tree = null; }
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
    // при скролі кнопка згортається до іконки, вгорі сторінки — розгортається
    var ticking = false;
    function onScroll() {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var y = window.pageYOffset || document.documentElement.scrollTop || 0;
        var c = compact ? y > 40 : y > 120;          // гістерезис, щоб не «смикалась» на межі
        if (c !== compact) { compact = c; btn.classList.toggle('hvx-compact', c); }
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  if (document.body) init();
  else document.addEventListener('DOMContentLoaded', init);
})();
