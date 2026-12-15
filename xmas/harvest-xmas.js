/*! Harvest · Різдвяний настрій v2.0 | кнопка → зірка → гірлянда, ялинка, сніг, замети → сніговик; подарунки-промокоди під ялинкою */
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
    gift: {                    // подарунки під ялинкою (промокоди)
      enabled: true,
      end: '2026-12-31', endText: '31 грудня',
      tiers: [
        { off: 100, min: 1000, code: '1UNDIQA5M5' },
        { off: 200, min: 2000, code: 'V0TUGKX7ST' },
        { off: 500, min: 3000, code: 'TFB71NKPGZ' }
      ],
      teaserDelaySec: 15,      // тизер з'являється через N секунд…
      teaserScroll: 50,        // …або після прокрутки N% сторінки
      teaserHideDays: 1,       // після закриття тизера (×) не показувати N днів
      excludeUrls: ['/cart', 'checkout'],   // де тизер не показуємо (плашка з уже відкритими кодами — показуємо)
      holdout: 0.15,           // частка контрольної групи, яка не бачить подарунків (для оцінки ефекту)
      afterStar: true,         // після зірки «різдвяного настрою» відкривати подарунки
      emailEndpoint: '',       // URL Apps Script (той самий, що для попапу кошика); порожньо — без форми email
      emailToken: '',
      emailType: 'xmas_gift'
    },
    btnBg: '#1e3b2f',
    btnBorder: 'rgba(255,214,102,.55)',
    position: 'left'           // 'left' | 'right'
  };
  var user = window.hvXmasConfig || {};
  for (var k in user) if (user.hasOwnProperty(k)) {
    if (k === 'gift' && user.gift && typeof user.gift === 'object') { for (var g in user.gift) if (user.gift.hasOwnProperty(g)) CFG.gift[g] = user.gift[g]; }
    else CFG[k] = user[k];
  }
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
  function treeSVG(withGifts) {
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

    return '<svg viewBox="0 0 120 160" aria-hidden="true"><defs>' +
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
      (withGifts === false ? '' :
      '<g class="hvx-t-pop" style="--d:.42s"><rect x="13" y="137" width="19" height="15" rx="1.5" fill="#c8102e"/>' +
        '<rect x="21" y="137" width="3" height="15" fill="#f3c74a"/><rect x="13" y="142.5" width="19" height="3" fill="#f3c74a"/>' +
        '<path d="M22.5 137 Q16 131 18.5 134.5 Q20 137 22.5 137 Q29 131 26.5 134.5 Q25 137 22.5 137" fill="none" stroke="#f3c74a" stroke-width="1.6"/></g>' +
      '<g class="hvx-t-pop" style="--d:.52s"><rect x="88" y="140" width="16" height="12" rx="1.5" fill="#2b6fd6"/>' +
        '<rect x="94.5" y="140" width="3" height="12" fill="#fff"/><rect x="88" y="144.5" width="16" height="3" fill="#fff"/>' +
        '<path d="M96 140 Q91 135 93 138 Q94 140 96 140 Q101 135 99 138 Q98 140 96 140" fill="none" stroke="#fff" stroke-width="1.4"/></g>') +
      '</svg>';
  }
  function Tree() {
    var el = document.createElement('div'); el.id = 'hvx-tree';
    el.innerHTML = treeSVG(true);
    document.body.appendChild(el);
    return {
      stop: function () { el.className = 'hvx-out'; setTimeout(function () { rm(el); }, 500); }
    };
  }

  /* =====================================================================
     ПОДАРУНКИ ПІД ЯЛИНКОЮ: тизер → сцена з 3 пакунками → коди → «Мої коди»
     ===================================================================== */
  var G = CFG.gift, GKEY = 'hvx_gift', gModal = null, gTab = null;
  function gLoad() { try { return JSON.parse(localStorage.getItem(GKEY)) || {}; } catch (e) { return {}; } }
  function gSave(st) { try { localStorage.setItem(GKEY, JSON.stringify(st)); } catch (e) {} }
  function gPush(ev, extra) {
    var o = { event: ev, gift_group: gLoad().group || 'test' };
    for (var k in extra) if (extra.hasOwnProperty(k)) o[k] = extra[k];
    window.dataLayer = window.dataLayer || []; window.dataLayer.push(o);
  }
  function gActive() { return G && G.enabled !== false && new Date() <= new Date(G.end + 'T23:59:59'); }
  function gExcluded() {
    var u = location.pathname + location.search;
    for (var i = 0; i < (G.excludeUrls || []).length; i++) if (u.indexOf(G.excludeUrls[i]) > -1) return true;
    return false;
  }
  function gIsCart() { return /\/cart\/?$|checkout/.test(location.pathname + location.search); }
  function money(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // група тесту: контрольна група подарунків не бачить (окрім переходу за посиланням ?gift=1)
  function gGroup() {
    var st = gLoad();
    if (!st.group) { st.group = Math.random() < (G.holdout || 0) ? 'control' : 'test'; gSave(st); }
    try {
      if (!sessionStorage.getItem('hvx_gift_grp')) { sessionStorage.setItem('hvx_gift_grp', '1'); gPush('gift_group', {}); }
    } catch (e) {}
    return st.group;
  }

  /* ---- контекст: сума кошика або ціна товару, що переглядають ---- */
  var ctx = { cart: null, item: null };
  function readCartLS() {
    try {
      var c = JSON.parse(localStorage.getItem('hv_cart'));
      if (!c || !c.items || !c.items.length) return null;
      if (c.ts && Date.now() - c.ts > 7 * 864e5) return null;
      var sum = 0;
      for (var i = 0; i < c.items.length; i++) sum += (parseFloat(c.items[i].price) || 0) * (parseFloat(c.items[i].qty || c.items[i].quantity) || 1);
      return sum > 0 ? sum : null;
    } catch (e) { return null; }
  }
  function readDL(o) {
    if (!o || !o.event || !o.ecommerce) return;
    var e = o.ecommerce, it = e.items && e.items[0];
    if (o.event === 'view_item' && it) ctx.item = { name: it.item_name, price: parseFloat(it.price) || 0 };
    if ((o.event === 'view_cart' || o.event === 'begin_checkout') && e.value) ctx.cart = parseFloat(e.value);
  }
  function watchDL() {
    var dl = window.dataLayer = window.dataLayer || [];
    for (var i = 0; i < dl.length; i++) readDL(dl[i]);
    var orig = dl.push;
    dl.push = function () { for (var j = 0; j < arguments.length; j++) readDL(arguments[j]); return orig.apply(dl, arguments); };
  }
  function baseValue() {
    var c = ctx.cart || readCartLS();
    if (c) return { v: c, kind: 'cart' };
    if (ctx.item && ctx.item.price) return { v: ctx.item.price, kind: 'item', name: ctx.item.name };
    return null;
  }
  function bestTier(v) { var b = -1; for (var i = 0; i < G.tiers.length; i++) if (v >= G.tiers[i].min) b = i; return b; }

  /* ---- CSS ---- */
  var LIME = '#B3FF43', DARK = '#10291f';
  css +=
    /* тизер / плашка «Мої коди» */
    '#hvx-gtab{position:fixed;right:0;bottom:100px;z-index:2147483002;display:flex;align-items:center;gap:8px;height:48px;padding:0 14px 0 10px;' +
      'border:1px solid ' + LIME + ';border-right:0;border-radius:24px 0 0 24px;background:' + DARK + ';color:#fff;font-family:inherit;font-size:14px;font-weight:600;' +
      'cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.22);transform:translateX(110%);transition:transform .45s ' + E_IN + ';-webkit-tap-highlight-color:transparent}' +
    '#hvx-gtab.hvx-show{transform:none;transition:transform .7s ' + E_POP + '}' +
    '#hvx-gtab:active{transform:scale(.96)}' +
    '#hvx-gtab svg{width:34px;height:34px;flex:none;overflow:visible}' +
    '#hvx-gtab .hvx-gt-lid{transform-box:fill-box;transform-origin:50% 100%;animation:hvxLidHop 4.5s ' + E_IO + ' 1.2s infinite}' +
    '@keyframes hvxLidHop{0%,78%,100%{transform:none}84%{transform:translateY(-5px) rotate(-8deg)}90%{transform:translateY(0)}94%{transform:translateY(-2px) rotate(4deg)}}' +
    '#hvx-gtab .hvx-gt-x{position:absolute;left:-8px;top:-8px;width:22px;height:22px;border-radius:50%;border:0;background:#fff;color:' + DARK + ';' +
      'font:700 13px/22px Arial,sans-serif;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.25);cursor:pointer;padding:0}' +
    '#hvx-gtab b{color:' + LIME + ';font-weight:800}' +
    '@media (max-width:767px){#hvx-gtab{bottom:88px;height:44px;font-size:13px}}' +

    /* модалка */
    '#hvx-gift{position:fixed;inset:0;z-index:2147483005;display:flex;align-items:center;justify-content:center;font-family:inherit}' +
    '#hvx-gift .hvx-g-bg{position:absolute;inset:0;background:rgba(6,18,13,.62);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);' +
      'opacity:0;transition:opacity .3s ' + E_OUT + '}' +
    '#hvx-gift.hvx-open .hvx-g-bg{opacity:1}' +
    '#hvx-gift .hvx-g-sheet{position:relative;width:440px;max-width:calc(100% - 24px);max-height:calc(100vh - 32px);overflow:auto;overscroll-behavior:contain;' +
      'padding:22px 20px 20px;border-radius:24px;color:#fff;box-shadow:0 30px 80px rgba(0,0,0,.45);' +
      'background:radial-gradient(120% 70% at 50% 0%,#24543f 0%,#132f24 55%,#0c2219 100%);' +
      'opacity:0;transform:translateY(28px) scale(.96);transition:opacity .3s ' + E_OUT + ',transform .5s ' + E_OUT + '}' +
    '#hvx-gift.hvx-open .hvx-g-sheet{opacity:1;transform:none}' +
    '#hvx-gift.hvx-closing .hvx-g-sheet{opacity:0;transform:translateY(20px) scale(.97);transition:opacity .22s ' + E_IN + ',transform .25s ' + E_IN + '}' +
    '#hvx-gift.hvx-closing .hvx-g-bg{opacity:0;transition-duration:.25s}' +
    '@media (min-width:768px){#hvx-gift{align-items:flex-start;padding-top:min(7vh,56px)}#hvx-gift .hvx-g-sheet{max-height:calc(100vh - min(7vh,56px) - 16px)}}' +
    '@media (max-width:767px){#hvx-gift{align-items:flex-end}#hvx-gift .hvx-g-sheet{max-width:100%;width:100%;border-radius:24px 24px 0 0;max-height:92vh;padding-bottom:calc(20px + env(safe-area-inset-bottom))}' +
      '#hvx-gift .hvx-g-sheet{transform:translateY(100%)}#hvx-gift.hvx-closing .hvx-g-sheet{transform:translateY(100%)}}' +
    '#hvx-gift .hvx-g-x{position:absolute;right:12px;top:12px;width:34px;height:34px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;' +
      'font:400 22px/34px Arial,sans-serif;cursor:pointer;z-index:3;padding:0}' +
    '#hvx-gift .hvx-g-x:hover{background:rgba(255,255,255,.2)}' +
    '#hvx-gift h2{margin:0 40px 4px 0;font-size:22px;line-height:1.2;font-weight:800;color:#fff;letter-spacing:-.2px}' +
    '#hvx-gift .hvx-g-sub{margin:0 0 6px;font-size:13.5px;line-height:1.45;color:rgba(255,255,255,.75)}' +
    '#hvx-gift .hvx-g-sheet>*:not(.hvx-g-flake):not(.hvx-g-x){position:relative;z-index:1}' +
    '#hvx-gift .hvx-g-flake{position:absolute;z-index:0;top:-10px;border-radius:50%;background:#fff;pointer-events:none;' +
      'animation:hvxGFall var(--fd) linear var(--fdl) infinite}' +
    '@keyframes hvxGFall{from{transform:translate(0,-10px)}to{transform:translate(var(--fx),760px)}}' +

    /* сцена */
    '#hvx-gift .hvx-g-stage{position:relative;height:250px;margin:4px auto 6px;max-width:330px}' +
    '#hvx-gift .hvx-g-tree{position:absolute;left:50%;bottom:44px;width:150px;height:200px;margin-left:-75px}' +
    '#hvx-gift .hvx-g-tree svg{width:100%;height:100%;overflow:visible}' +
    '#hvx-gift .hvx-g-ground{position:absolute;left:4%;right:4%;bottom:14px;height:42px;border-radius:50%;background:radial-gradient(ellipse at 50% 40%,#fff 0%,#dfeaf6 60%,rgba(223,234,246,0) 72%)}' +
    '.hvx-box{position:absolute;bottom:18px;width:86px;height:80px;margin-left:-43px;border:0;padding:0;background:none;cursor:pointer;' +
      '-webkit-tap-highlight-color:transparent;animation:hvxBoxIn .6s ' + E_POP + ' var(--d) both}' +
    '@keyframes hvxBoxIn{from{opacity:0;transform:translateY(-40px) scale(.7)}to{opacity:1;transform:none}}' +
    '.hvx-box svg{width:100%;height:100%;overflow:visible;transform-box:fill-box;transform-origin:50% 100%}' +
    '.hvx-box:focus-visible{outline:2px solid ' + LIME + ';outline-offset:4px;border-radius:10px}' +
    '.hvx-box.hvx-idle svg{animation:hvxNudge 4.8s ' + E_IO + ' var(--nd) infinite}' +
    '@keyframes hvxNudge{0%,84%,100%{transform:none}88%{transform:rotate(-5deg)}92%{transform:rotate(4deg)}96%{transform:rotate(-2deg)}}' +
    '.hvx-box:hover:not(.hvx-opened) svg{transform:translateY(-3px)}' +
    '.hvx-box .hvx-b-tag{position:absolute;left:50%;top:-12px;transform:translateX(-50%);padding:2px 8px;border-radius:10px;background:' + LIME + ';color:' + DARK + ';' +
      'font-size:11px;font-weight:800;white-space:nowrap;opacity:0;transition:opacity .3s ' + E_OUT + ' .45s,transform .45s ' + E_POP + ' .45s}' +
    '.hvx-box.hvx-opened .hvx-b-tag{opacity:1;transform:translate(-50%,-8px)}' +
    /* відкриття: присідання → тремтіння → кришка злітає */
    '.hvx-box.hvx-b-squash svg{animation:hvxSquash .16s ' + E_OUT + ' forwards}' +
    '@keyframes hvxSquash{to{transform:scale(1.08,.9)}}' +
    '.hvx-box.hvx-b-shake svg{animation:hvxShake .42s ' + E_IO + ' forwards}' +
    '@keyframes hvxShake{0%{transform:scale(1.08,.9)}20%{transform:rotate(-7deg) scale(1.02)}40%{transform:rotate(6deg)}60%{transform:rotate(-5deg)}80%{transform:rotate(3deg)}100%{transform:none}}' +
    '.hvx-box .hvx-b-lid{transform-box:fill-box;transform-origin:15% 100%}' +
    '.hvx-box.hvx-opened .hvx-b-lid{animation:hvxLidOff .7s ' + E_OUT + ' forwards}' +
    '@keyframes hvxLidOff{0%{transform:none;opacity:1}55%{opacity:1}100%{transform:translate(-14px,-48px) rotate(-38deg);opacity:0}}' +
    '.hvx-box .hvx-b-glow{opacity:0;transform-box:fill-box;transform-origin:50% 100%}' +
    '.hvx-box.hvx-opened .hvx-b-glow{animation:hvxBGlow .6s ' + E_OUT + ' .1s forwards,hvxBGlowP 1.8s ' + E_IO + ' .8s infinite alternate}' +
    '@keyframes hvxBGlow{from{opacity:0;transform:scaleY(.2)}to{opacity:1;transform:none}}' +
    '@keyframes hvxBGlowP{from{opacity:.65}to{opacity:1}}' +
    '.hvx-burst{position:absolute;left:50%;top:22px;width:0;height:0;pointer-events:none}' +
    '.hvx-burst i{position:absolute;left:-3px;top:-3px;width:6px;height:6px;border-radius:50%;background:var(--c);box-shadow:0 0 6px var(--c);' +
      'animation:hvxBurst .8s ' + E_OUT + ' var(--bd) forwards;opacity:0}' +
    '@keyframes hvxBurst{0%{opacity:1;transform:translate(0,0) scale(1.2)}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(.4)}}' +

    /* картки кодів */
    '#hvx-gift .hvx-g-cards{display:flex;flex-direction:column;gap:10px;margin-top:4px}' +
    '.hvx-card{position:relative;padding:12px 12px 12px 14px;border-radius:16px;background:rgba(255,255,255,.07);border:1px solid rgba(179,255,67,.28);' +
      'animation:hvxCardIn .55s ' + E_POP + ' both}' +
    '@keyframes hvxCardIn{from{opacity:0;transform:translateY(18px) scale(.94)}to{opacity:1;transform:none}}' +
    '.hvx-card.hvx-best{border-color:' + LIME + ';background:rgba(179,255,67,.1)}' +
    '.hvx-card .hvx-c-top{display:flex;align-items:baseline;gap:10px;margin-bottom:8px}' +
    '.hvx-card .hvx-c-off{font-size:26px;font-weight:800;color:' + LIME + ';line-height:1;white-space:nowrap}' +
    '@media (max-width:767px){.hvx-card .hvx-c-off{font-size:23px}}' +
    '.hvx-card .hvx-c-min{flex:1;min-width:0;font-size:13px;line-height:1.25;color:rgba(255,255,255,.78)}' +
    '.hvx-card .hvx-c-badge{margin-left:auto;padding:3px 8px;border-radius:9px;background:' + LIME + ';color:' + DARK + ';font-size:11px;font-weight:800;white-space:nowrap}' +
    '.hvx-card .hvx-c-row{display:flex;gap:8px}' +
    '.hvx-card .hvx-c-code{flex:1;display:flex;align-items:center;justify-content:center;height:42px;border:1.5px dashed rgba(179,255,67,.6);border-radius:11px;' +
      'font:700 16px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:1.5px;color:#fff;user-select:all;-webkit-user-select:all}' +
    '.hvx-card .hvx-c-code span{display:inline-block;opacity:0;animation:hvxChar .3s ' + E_OUT + ' var(--cd) forwards}' +
    '@keyframes hvxChar{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
    '.hvx-btn-lime{height:42px;padding:0 16px;border:0;border-radius:11px;background:' + LIME + ';color:' + DARK + ';font:800 14px/42px inherit;font-family:inherit;' +
      'cursor:pointer;white-space:nowrap;transition:transform .12s ' + E_OUT + ',filter .2s}' +
    '.hvx-btn-lime:hover{filter:brightness(1.06)}.hvx-btn-lime:active{transform:scale(.96)}' +
    '.hvx-btn-lime.hvx-done{background:#fff}' +
    '#hvx-gift .hvx-g-hint{margin:12px 0 0;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.06);font-size:13.5px;line-height:1.45;color:rgba(255,255,255,.88)}' +
    '#hvx-gift .hvx-g-hint b{color:' + LIME + '}' +
    '#hvx-gift .hvx-g-prog{height:6px;margin-top:8px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden}' +
    '#hvx-gift .hvx-g-prog i{display:block;height:100%;width:0;border-radius:3px;background:' + LIME + ';transition:width .9s ' + E_OUT + ' .3s}' +
    '#hvx-gift .hvx-g-left{margin:12px 0 0;text-align:center;font-size:13px;color:rgba(255,255,255,.7)}' +

    /* email */
    '#hvx-gift .hvx-g-mail{margin-top:14px;padding-top:14px;border-top:1px solid rgba(255,255,255,.1)}' +
    '#hvx-gift .hvx-g-mail p{margin:0 0 8px;font-size:13.5px;color:rgba(255,255,255,.85)}' +
    '#hvx-gift .hvx-g-mail form{display:flex;gap:8px}' +
    '#hvx-gift .hvx-g-mail input[type=email]{flex:1;min-width:0;height:42px;padding:0 12px;border-radius:11px;border:1px solid rgba(255,255,255,.25);' +
      'background:rgba(255,255,255,.95);color:#111;font:500 15px/1 inherit;font-family:inherit;outline:none}' +
    '#hvx-gift .hvx-g-mail input[type=email]:focus{border-color:' + LIME + ';box-shadow:0 0 0 3px rgba(179,255,67,.3)}' +
    '#hvx-gift .hvx-g-mail small{display:block;margin-top:6px;font-size:11.5px;line-height:1.4;color:rgba(255,255,255,.55)}' +
    '#hvx-gift .hvx-g-mail .hvx-g-err{color:#ffb4b4}' +
    '#hvx-gift .hvx-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}' +
    '#hvx-gift .hvx-g-shop{display:block;width:100%;margin-top:14px;height:46px;border:1px solid rgba(255,255,255,.3);border-radius:12px;background:none;color:#fff;' +
      'font:700 15px/1 inherit;font-family:inherit;cursor:pointer}' +
    '#hvx-gift .hvx-g-shop:hover{background:rgba(255,255,255,.08)}' +
    '@media (prefers-reduced-motion: reduce){#hvx-gift *,#hvx-gtab *{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}}';

  /* ---- SVG пакунка ---- */
  var BOXES = [
    { c: '#d7263d', c2: '#ef4a5c', r: '#f3c74a' },
    { c: LIME, c2: '#cbff7a', r: '#1e3b2f' },
    { c: '#2b6fd6', c2: '#4d8cf0', r: '#ffffff' }
  ];
  function boxSVG(b) {
    return '<svg viewBox="0 0 86 80" aria-hidden="true">' +
      '<ellipse cx="43" cy="77" rx="34" ry="3.5" fill="rgba(0,0,0,.25)"/>' +
      '<rect x="10" y="34" width="66" height="42" rx="3" fill="' + b.c + '"/>' +
      '<rect x="10" y="34" width="66" height="42" rx="3" fill="url(#hvxBoxSh)"/>' +
      '<rect x="38" y="34" width="10" height="42" fill="' + b.r + '"/>' +
      '<rect x="10" y="34" width="66" height="5" fill="rgba(0,0,0,.18)"/>' +
      '<ellipse class="hvx-b-glow" cx="43" cy="34" rx="30" ry="9" fill="url(#hvxBoxGl)"/>' +
      '<g class="hvx-b-lid">' +
        '<rect x="5" y="22" width="76" height="14" rx="3" fill="' + b.c2 + '"/>' +
        '<rect x="5" y="22" width="76" height="14" rx="3" fill="url(#hvxBoxSh)"/>' +
        '<rect x="38" y="22" width="10" height="14" fill="' + b.r + '"/>' +
        '<path d="M43 22 C30 4 18 14 32 20 Z" fill="' + b.r + '"/><path d="M43 22 C56 4 68 14 54 20 Z" fill="' + b.r + '"/>' +
        '<path d="M43 22 C34 10 26 15 33 19" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="1.2"/>' +
        '<circle cx="43" cy="21" r="4" fill="' + b.r + '" stroke="rgba(0,0,0,.15)" stroke-width=".8"/>' +
      '</g></svg>';
  }
  var BOX_DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    '<linearGradient id="hvxBoxSh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="rgba(255,255,255,.18)"/><stop offset=".5" stop-color="rgba(255,255,255,0)"/><stop offset="1" stop-color="rgba(0,0,0,.22)"/></linearGradient>' +
    '<radialGradient id="hvxBoxGl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6c4"/><stop offset=".5" stop-color="rgba(255,214,90,.7)"/><stop offset="1" stop-color="rgba(255,214,90,0)"/></radialGradient>' +
    '</defs></svg>';

  /* ---- копіювання ---- */
  function copyText(t, done) {
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {} rm(ta); done();
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, fallback); else fallback();
  }

  /* ---- картка коду ---- */
  function cardHTML(i, animate) {
    var t = G.tiers[i], code = '', delay = 0.35;
    for (var k = 0; k < t.code.length; k++) code += animate ? '<span style="--cd:' + (delay + k * 0.03).toFixed(2) + 's">' + t.code[k] + '</span>' : t.code[k];
    return '<div class="hvx-card" data-i="' + i + '"' + (animate ? '' : ' style="animation:none"') + '>' +
      '<div class="hvx-c-top"><span class="hvx-c-off">−' + t.off + ' грн</span><span class="hvx-c-min">на замовлення від ' + money(t.min) + ' грн</span></div>' +
      '<div class="hvx-c-row"><div class="hvx-c-code" aria-label="Промокод ' + t.code + '">' + code + '</div>' +
      '<button type="button" class="hvx-btn-lime hvx-copy" data-code="' + t.code + '" data-off="' + t.off + '">Копіювати</button></div></div>';
  }

  /* ---- підказка: який код підходить і скільки додати ---- */
  function hintHTML(opened) {
    var b = baseValue();
    var tiers = G.tiers;
    if (!b) return opened >= tiers.length ? '' :
      '<div class="hvx-g-hint">Чим більше замовлення, тим більший подарунок: <b>−' + tiers[tiers.length - 1].off + ' грн</b> від ' + money(tiers[tiers.length - 1].min) + ' грн.</div>';
    var bi = bestTier(b.v), next = tiers[bi + 1], what = b.kind === 'cart' ? 'У кошику ' + money(b.v) + ' грн' : 'Цей товар коштує ' + money(b.v) + ' грн';
    var h = '<div class="hvx-g-hint">' + what + '. ';
    if (bi >= 0 && bi < opened) h += 'Підходить код на <b>−' + tiers[bi].off + ' грн</b>. ';
    else if (bi >= 0) h += 'Тобі вже підходить <b>−' + tiers[bi].off + ' грн</b> — відкрий ще пакунок. ';
    if (next) {
      var diff = next.min - b.v, pct = Math.max(4, Math.min(100, b.v / next.min * 100));
      h += 'Додай ще ' + money(diff) + ' грн — і отримаєш <b>−' + next.off + ' грн</b>.' +
        '<div class="hvx-g-prog"><i data-w="' + pct.toFixed(0) + '%"></i></div>';
    } else h += 'Це максимальна знижка 🎉';
    return h + '</div>';
  }

  /* ---- модалка ---- */
  function openGift(source) {
    if (gModal || !gActive()) return;
    var st = gLoad(), opened = st.opened || 0, N = G.tiers.length, lastFocus = document.activeElement;
    gPush('gift_scene_open', { gift_source: source, gift_opened: opened });
    hideTab();

    var flakes = '';
    for (var f = 0; f < 18; f++) {
      var sz = rnd(2, 5);
      flakes += '<i class="hvx-g-flake" style="left:' + rnd(0, 100).toFixed(1) + '%;width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;opacity:' + rnd(0.35, 0.85).toFixed(2) +
        ';--fd:' + rnd(6, 12).toFixed(1) + 's;--fdl:-' + rnd(0, 12).toFixed(1) + 's;--fx:' + rnd(-30, 30).toFixed(0) + 'px"></i>';
    }
    var boxes = '', pos = [20, 50, 80];
    for (var i = 0; i < N; i++) {
      var isOpen = i < opened;
      boxes += '<button type="button" class="hvx-box' + (isOpen ? ' hvx-opened' : ' hvx-idle') + '" data-b="' + i + '" style="left:' + pos[i] + '%;--d:' + (0.55 + i * 0.09).toFixed(2) + 's;--nd:' + (1.4 + i * 1.5).toFixed(1) + 's"' +
        ' aria-label="' + (isOpen ? 'Відкритий подарунок' : 'Відкрити подарунок') + '">' + boxSVG(BOXES[i % BOXES.length]) +
        '<span class="hvx-b-tag">' + (isOpen ? '−' + G.tiers[i].off + ' грн' : '') + '</span></button>';
    }
    var cards = '';
    for (var c = 0; c < opened; c++) cards += cardHTML(c, false);

    var el = document.createElement('div'); el.id = 'hvx-gift';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'hvx-g-title');
    el.innerHTML = BOX_DEFS + '<div class="hvx-g-bg"></div><div class="hvx-g-sheet">' + flakes +
      '<button type="button" class="hvx-g-x" aria-label="Закрити">×</button>' +
      '<h2 id="hvx-g-title">' + titleFor(opened) + '</h2>' +
      '<p class="hvx-g-sub">Коди діють до ' + G.endText + ', також на товари зі знижкою.</p>' +
      '<div class="hvx-g-stage"><div class="hvx-g-ground"></div><div class="hvx-g-tree">' + treeSVG(false) + '</div>' + boxes + '</div>' +
      '<div class="hvx-g-cards">' + cards + '</div>' +
      '<div class="hvx-g-hintw">' + (opened ? hintHTML(opened) : '') + '</div>' +
      '<p class="hvx-g-left">' + leftText(opened) + '</p>' +
      (G.emailEndpoint ? mailHTML(st) : '') +
      '<button type="button" class="hvx-g-shop">' + (opened ? 'До покупок' : 'Пізніше') + '</button>' +
      '</div>';
    document.body.appendChild(el);
    gModal = el;
    var html = document.documentElement, prevOverflow = html.style.overflow; html.style.overflow = 'hidden';
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('hvx-open'); animateProg(); }); });
    var mail = el.querySelector('.hvx-g-mail'); if (mail && !opened) mail.style.display = 'none';
    setTimeout(function () { var x = el.querySelector('.hvx-box.hvx-idle') || el.querySelector('.hvx-g-x'); try { x.focus({ preventScroll: true }); } catch (e) {} }, 400);

    var busy = false;
    el.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('.hvx-g-x') || t.closest('.hvx-g-shop') || t.classList.contains('hvx-g-bg')) return close(t.closest('.hvx-g-shop') ? 'shop' : 'x');
      var cp = t.closest('.hvx-copy');
      if (cp) {
        copyText(cp.getAttribute('data-code'), function () {
          cp.textContent = 'Скопійовано ✓'; cp.classList.add('hvx-done');
          setTimeout(function () { cp.textContent = 'Копіювати'; cp.classList.remove('hvx-done'); }, 1800);
        });
        gPush('gift_code_copy', { gift_tier: +cp.getAttribute('data-off'), gift_source: source });
        return;
      }
      var bx = t.closest('.hvx-box');
      if (bx && !bx.classList.contains('hvx-opened') && !busy) openBox(bx);
    });
    function onKey(e) { if (e.key === 'Escape') close('esc'); }
    document.addEventListener('keydown', onKey);

    function openBox(bx) {
      busy = true;
      var s = gLoad(), n = s.opened || 0;           // коди відкриваються з наростанням: −100 → −200 → −500
      if (n >= N) { busy = false; return; }
      bx.classList.remove('hvx-idle');
      bx.classList.add('hvx-b-squash');
      setTimeout(function () { bx.classList.remove('hvx-b-squash'); bx.classList.add('hvx-b-shake'); }, 160);
      setTimeout(function () {
        bx.classList.remove('hvx-b-shake'); bx.classList.add('hvx-opened');
        bx.querySelector('.hvx-b-tag').textContent = '−' + G.tiers[n].off + ' грн';
        bx.setAttribute('aria-label', 'Відкритий подарунок');
        burst(bx);
        s.opened = n + 1; gSave(s);
        gPush('gift_box_open', { gift_tier: G.tiers[n].off, gift_box_n: n + 1, gift_source: source });
      }, 580);
      setTimeout(function () {
        var wrap = el.querySelector('.hvx-g-cards');
        wrap.insertAdjacentHTML('beforeend', cardHTML(n, true));
        var card = wrap.lastChild;
        el.querySelector('#hvx-g-title').textContent = titleFor(n + 1);
        el.querySelector('.hvx-g-hintw').innerHTML = hintHTML(n + 1);
        el.querySelector('.hvx-g-left').textContent = leftText(n + 1);
        el.querySelector('.hvx-g-shop').textContent = 'До покупок';
        if (mail) mail.style.display = '';
        markBest(); animateProg();
        try { card.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
        busy = false;
        renderTab();
      }, 820);
    }
    function close(how) {
      if (!gModal) return;
      document.removeEventListener('keydown', onKey);
      el.classList.add('hvx-closing'); el.classList.remove('hvx-open');
      gPush('gift_scene_close', { gift_how: how, gift_opened: gLoad().opened || 0 });
      setTimeout(function () { rm(el); html.style.overflow = prevOverflow; gModal = null; renderTab(); try { lastFocus && lastFocus.focus({ preventScroll: true }); } catch (e) {} }, 300);
    }
    function markBest() {
      var b = baseValue(), bi = b ? bestTier(b.v) : -1, cs = el.querySelectorAll('.hvx-card');
      for (var j = 0; j < cs.length; j++) {
        var idx = +cs[j].getAttribute('data-i'), on = idx === bi, bd = cs[j].querySelector('.hvx-c-badge');
        cs[j].classList.toggle('hvx-best', on);
        if (on && !bd) cs[j].querySelector('.hvx-c-top').insertAdjacentHTML('beforeend', '<span class="hvx-c-badge">Підходить тобі</span>');
        if (!on && bd) rm(bd);
      }
    }
    function animateProg() {
      var p = el.querySelector('.hvx-g-prog i'); if (p) setTimeout(function () { p.style.width = p.getAttribute('data-w'); }, 30);
    }
    markBest();

    // email
    if (mail) {
      var form = mail.querySelector('form'), shownAt = Date.now();
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var inp = form.querySelector('input[type=email]'), hp = form.querySelector('.hvx-hp'), msg = mail.querySelector('small'), b2 = form.querySelector('button');
        var em = (inp.value || '').trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { msg.className = 'hvx-g-err'; msg.textContent = 'Перевір, будь ласка, адресу'; inp.focus(); return; }
        if (hp.value || Date.now() - shownAt < 2000) { mailDone(); return; }
        b2.disabled = true; b2.textContent = 'Надсилаємо…';
        var payload = { token: G.emailToken, type: G.emailType, popup: 'xmas-gift', email: em,
          cid: (document.cookie.match(/(?:^|;\s*)_ga=GA\d\.\d\.(\d+\.\d+)/) || [])[1] || '',
          codes: G.tiers.slice(0, gLoad().opened || 0).map(function (t) { return { code: t.code, off: t.off, min: t.min }; }),
          page: location.pathname + location.search, consent: true, ts: Date.now() };
        fetch(G.emailEndpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) })
          .then(function (r) { return r.text().then(function (t) { return r.ok && /^ok/i.test(t.trim()); }); }, function () {
            try { return navigator.sendBeacon(G.emailEndpoint, new Blob([JSON.stringify(payload)], { type: 'text/plain;charset=utf-8' })); } catch (e) { return false; }
          })
          .then(function (ok) {
            if (ok) { mailDone(); gPush('gift_email_submit', { gift_opened: gLoad().opened || 0 }); }
            else { b2.disabled = false; b2.textContent = 'Надіслати'; msg.className = 'hvx-g-err'; msg.textContent = 'Не вдалося надіслати. Спробуй ще раз.'; }
          });
      });
      function mailDone() {
        var s = gLoad(); s.mailed = Date.now(); gSave(s);
        mail.innerHTML = '<p>✉️ <b>Готово!</b> Коди вже летять на твою пошту.</p>';
      }
    }
  }
  function titleFor(n) {
    var N = G.tiers.length;
    return n === 0 ? 'Під ялинкою — ' + N + ' подарунки для тебе' : n < N ? 'Є! Відкривай наступний 🎁' : 'Усі подарунки твої! 🎉';
  }
  function leftText(n) {
    var N = G.tiers.length, l = N - n;
    return n === 0 ? 'Натисни на пакунок, щоб відкрити' : l > 0 ? 'Під ялинкою ще ' + l + ' ' + (l === 1 ? 'пакунок' : 'пакунки') + ' — у наступному знижка більша' : 'Використай код при оформленні замовлення';
  }
  function mailHTML(st) {
    if (st.mailed) return '<div class="hvx-g-mail"><p>✉️ Коди вже надіслано на твою пошту.</p></div>';
    return '<div class="hvx-g-mail"><p>Надіслати коди на пошту, щоб не загубити?</p>' +
      '<form novalidate><input type="email" name="email" placeholder="твій@email.com" autocomplete="email" inputmode="email" aria-label="Email">' +
      '<input class="hvx-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button type="submit" class="hvx-btn-lime">Надіслати</button></form>' +
      '<small>Надсилаючи, ти погоджуєшся отримувати листи від Harvest. Відписатися можна будь-коли.</small></div>';
  }
  function burst(bx) {
    var b = document.createElement('div'); b.className = 'hvx-burst';
    var cols = ['#ffd24a', LIME, '#ff5a5f', '#7cc6ff', '#fff4c2'], h = '';
    for (var i = 0; i < 16; i++) {
      var a = -Math.PI / 2 + (i / 16 - 0.5) * Math.PI * 1.5, d = rnd(40, 80);
      h += '<i style="--c:' + cols[i % cols.length] + ';--x:' + (Math.cos(a) * d).toFixed(0) + 'px;--y:' + (Math.sin(a) * d).toFixed(0) + 'px;--bd:' + (i * 0.018).toFixed(3) + 's"></i>';
    }
    b.innerHTML = h; bx.appendChild(b);
    setTimeout(function () { rm(b); }, 1300);
  }

  /* ---- тизер на краю екрана / плашка «Мої коди» ---- */
  var GIFT_ICON = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="7" y="18" width="26" height="18" rx="2" fill="#d7263d"/>' +
    '<rect x="18" y="18" width="4" height="18" fill="#f3c74a"/>' +
    '<g class="hvx-gt-lid"><rect x="5" y="12" width="30" height="7" rx="2" fill="#ef4a5c"/><rect x="18" y="12" width="4" height="7" fill="#f3c74a"/>' +
    '<path d="M20 12 C14 3 8 8 15 11 Z M20 12 C26 3 32 8 25 11 Z" fill="#f3c74a"/></g></svg>';
  function renderTab(source) {
    if (!gActive() || gModal) return;
    var st = gLoad(), opened = st.opened || 0;
    if (!opened && (st.group === 'control' || gExcluded() || (st.tabClosed && Date.now() - st.tabClosed < (G.teaserHideDays || 1) * 864e5))) return hideTab();
    if (!gTab) {
      gTab = document.createElement('button'); gTab.type = 'button'; gTab.id = 'hvx-gtab';
      document.body.appendChild(gTab);
      gTab.addEventListener('click', function (e) {
        if (e.target.classList.contains('hvx-gt-x')) {
          e.stopPropagation(); var s = gLoad(); s.tabClosed = Date.now(); gSave(s);
          gPush('gift_teaser_close', {}); hideTab(); return;
        }
        openGift(gLoad().opened ? 'chip' : 'teaser');
      });
    }
    var label;
    if (!opened) label = 'Подарунок для тебе';
    else {
      var b = baseValue(), bi = b ? Math.min(bestTier(b.v), opened - 1) : -1;
      label = gIsCart() && bi >= 0 ? 'Твій код <b>−' + G.tiers[bi].off + '</b>: ' + G.tiers[bi].code : 'Мої коди <b>' + opened + '/' + G.tiers.length + '</b>';
    }
    gTab.innerHTML = GIFT_ICON + '<span>' + label + '</span>' + (opened ? '' : '<span class="hvx-gt-x" role="button" aria-label="Сховати">×</span>');
    gTab.setAttribute('aria-label', opened ? 'Мої промокоди' : 'Відкрити подарунок');
    if (!gTab.classList.contains('hvx-show')) {
      requestAnimationFrame(function () { requestAnimationFrame(function () { if (gTab) gTab.classList.add('hvx-show'); }); });
      if (!opened) gPush('gift_teaser_view', {});
    }
  }
  function hideTab() {
    if (!gTab) return;
    var t = gTab; gTab = null; t.classList.remove('hvx-show');
    setTimeout(function () { rm(t); }, 500);
  }

  function initGift() {
    if (!gActive()) return;
    watchDL();
    var grp = gGroup(), st = gLoad();
    var fromLink = /[?&#]gift(=1)?\b/.test(location.search + location.hash);
    if (fromLink) { setTimeout(function () { openGift('link'); }, 900); return; }
    if (st.opened) { renderTab(); return; }
    if (grp === 'control' || gExcluded()) return;
    // тизер: через N секунд або після прокрутки N% сторінки — що настане раніше
    var fired = false;
    function fire() { if (fired) return; fired = true; window.removeEventListener('scroll', onSc); renderTab(); }
    function onSc() {
      var h = document.documentElement, p = (h.scrollTop || window.pageYOffset) / Math.max(1, h.scrollHeight - h.clientHeight) * 100;
      if (p >= (G.teaserScroll || 50)) fire();
    }
    setTimeout(fire, (G.teaserDelaySec || 15) * 1000);
    window.addEventListener('scroll', onSc, { passive: true });
  }
  // після зірки «різдвяного настрою» — одразу до подарунків
  function giftAfterStar() {
    if (!gActive() || G.afterStar === false) return;
    var st = gLoad();
    if (st.group === 'control' || (st.opened || 0) >= G.tiers.length) return;
    later(function () { openGift('xmas'); }, 900);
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
    if (withIntro) showStar(function () { startEffects(true); giftAfterStar(); });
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
    initGift();
  }

  if (document.body) init();
  else document.addEventListener('DOMContentLoaded', init);
})();
