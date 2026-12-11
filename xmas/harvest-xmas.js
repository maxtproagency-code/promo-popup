/*! Harvest · Різдвяний настрій v1.1 | кнопка → зірка → сніг → сніговик */
(function () {
  if (window.__hvXmas) return;
  window.__hvXmas = true;

  /* ===== НАЛАШТУВАННЯ (можна перевизначити через window.hvXmasConfig у GTM) ===== */
  var CFG = {
    endDate: '2027-01-15T00:00:00',
    textOn: 'Додати різдвяний настрій',
    titleOff: 'Вимкнути сніг',
    rememberChoice: true,
    snowman: true,
    flakesDesktop: 110,
    flakesMobile: 55,
    btnBg: '#1e3b2f',
    btnBorder: 'rgba(255,214,102,.55)',
    position: 'left'          // 'left' | 'right'
  };
  var user = window.hvXmasConfig || {};
  for (var k in user) if (user.hasOwnProperty(k)) CFG[k] = user[k];
  if (new Date() > new Date(CFG.endDate)) return;

  var KEY = 'hvx_xmas_on';
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var side = CFG.position === 'right' ? 'right' : 'left';
  var snow = null, btn;

  /* ---------- Криві руху ---------- */
  var E_OUT = 'cubic-bezier(.16,1,.3,1)';      // поява
  var E_IN = 'cubic-bezier(.7,0,.84,0)';       // зникнення
  var E_IO = 'cubic-bezier(.65,0,.35,1)';      // рух / погойдування
  var E_POP = 'cubic-bezier(.34,1.56,.64,1)';  // фірмовий «поп» з легким перельотом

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

    /* Зірка: поява з перельотом → мерехтіння → замах униз → зліт угору */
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

    /* Сніговик: виринає з перельотом, ховається з прискоренням */
    '#hvx-snowman{position:fixed;' + side + ':70px;bottom:0;width:76px;height:105px;pointer-events:none;z-index:2147482995;' +
      'transform:translateY(112%);transition:transform .4s ' + E_IN + '}' +
    '#hvx-snowman.hvx-show{transform:translateY(12%);transition:transform .75s ' + E_POP + '}' +

    '@media (prefers-reduced-motion: reduce){#hvx-star,#hvx-star *,#hvx-btn,#hvx-btn *{animation-duration:.01s!important;animation-iteration-count:1!important}}';

  function injectCSS() {
    var st = document.createElement('style');
    st.id = 'hvx-style';
    st.appendChild(document.createTextNode(css));
    (document.head || document.documentElement).appendChild(st);
  }

  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function load() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function track(state) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'xmas_mode', xmas_state: state });
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- Спрайти сніжинок (малюються один раз) ---------- */
  function sprite(size, draw) {
    var c = document.createElement('canvas'); c.width = c.height = size;
    draw(c.getContext('2d'), size); return c;
  }
  function softDot(x, s, edge) {
    var r = s / 2, g = x.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, 'rgba(236,244,253,1)');
    g.addColorStop(0.35, 'rgba(208,226,246,1)');
    g.addColorStop(edge, 'rgba(184,210,240,.6)');
    g.addColorStop(1, 'rgba(176,204,236,0)');
    x.fillStyle = g; x.fillRect(0, 0, s, s);
  }
  function crystal(x, s, kind) {
    function path() {
      x.beginPath();
      for (var i = 0; i < 6; i++) {
        x.rotate(Math.PI / 3);
        x.moveTo(0, 0); x.lineTo(0, -40);
        if (kind === 0) {           // класична: дві пари гілочок
          x.moveTo(0, -17); x.lineTo(-10, -27); x.moveTo(0, -17); x.lineTo(10, -27);
          x.moveTo(0, -29); x.lineTo(-7, -36); x.moveTo(0, -29); x.lineTo(7, -36);
        } else if (kind === 1) {    // зірчаста пластинка
          x.moveTo(-8, -14); x.lineTo(0, -10); x.lineTo(8, -14);
          x.moveTo(0, -26); x.lineTo(-6, -32); x.moveTo(0, -26); x.lineTo(6, -32);
        } else {                    // дендрит: три пари, що зменшуються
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

  /* ---------- Сніг: 3 шари глибини + вітер + перекидання кристалів ---------- */
  function Snow() {
    var cv = document.createElement('canvas'); cv.id = 'hvx-canvas';
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d'), W, H, dpr, flakes = [], raf, last = 0, t0 = 0;
    var alpha = 0, fadeFrom = 0, fadeTo = 1, fadeStart = 0, fadeDur = 1400;
    var S = {
      far: sprite(48, function (x, s) { softDot(x, s, 0.55); }),
      dot: sprite(32, function (x, s) { softDot(x, s, 0.72); }),
      cache: {}
    };
    // кристал малюється у фактичному розмірі (без сильного масштабування — без «шуму»)
    function crSprite(kind, px) {
      var key = kind + '_' + px;
      if (!S.cache[key]) S.cache[key] = sprite(px, function (x, s) { x.scale(s / 96, s / 96); crystal(x, 96, kind); });
      return S.cache[key];
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      for (var j = 0; j < flakes.length; j++) if (flakes[j].cr) flakes[j].img = null;
    }
    // layer: 0 — далекий (дрібний, розмитий, повільний), 1 — середній, 2 — близький (кристали)
    function mk(f, layer, fromTop) {
      var cr;
      f.layer = layer;
      if (layer === 0) { cr = false; f.s = rnd(5, 8); f.img = S.far; f.vy = rnd(0.25, 0.45); f.o = rnd(0.35, 0.55); f.sw = rnd(0.1, 0.25); f.k = 0.45; }
      else if (layer === 1) { cr = Math.random() < 0.3; f.s = cr ? rnd(13, 18) : rnd(6, 9); f.vy = rnd(0.5, 0.8); f.o = rnd(0.7, 0.88); f.sw = rnd(0.2, 0.45); f.k = 0.8; }
      else { cr = Math.random() < 0.75; f.s = cr ? rnd(20, 32) : rnd(9, 12); f.vy = rnd(0.85, 1.25); f.o = rnd(0.88, 1); f.sw = rnd(0.35, 0.7); f.k = 1.25; }
      f.cr = cr;
      if (cr) { f.kind = (Math.random() * 3) | 0; f.img = null; } else if (layer) f.img = S.dot;
      if (reduce) f.vy *= 0.5;
      f.x = Math.random() * W;
      f.y = fromTop ? -f.s - Math.random() * 40 : -f.s - Math.random() * H * 0.95; // поступовий «вхід» снігопаду
      f.ph = Math.random() * 6.283; f.fq = rnd(0.008, 0.02);         // хитання
      f.rot = Math.random() * 6.283; f.vr = rnd(-0.012, 0.012);      // обертання
      f.tp = Math.random() * 6.283; f.tf = rnd(0.012, 0.03);         // перекидання
      return f;
    }
    resize();
    var n = reduce ? 30 : (W < 768 ? CFG.flakesMobile : CFG.flakesDesktop);
    var nf = Math.round(n * 0.4), nm = Math.round(n * 0.4), nn = n - nf - nm, i;
    for (i = 0; i < nf; i++) flakes.push(mk({}, 0));
    for (i = 0; i < nm; i++) flakes.push(mk({}, 1));
    for (i = 0; i < nn; i++) flakes.push(mk({}, 2));   // порядок = порядок малювання (далекі позаду)

    function easeOut(p) { return 1 - Math.pow(1 - p, 3); }
    function easeIn(p) { return p * p * p; }

    function frame(t) {
      if (!t0) { t0 = t; fadeStart = t; }
      var dt = last ? Math.min((t - last) / 16.67, 3) : 1; last = t;
      var p = Math.min((t - fadeStart) / fadeDur, 1);
      alpha = fadeFrom + (fadeTo - fadeFrom) * (fadeTo > fadeFrom ? easeOut(p) : easeIn(p));

      // повільний вітер, що «дихає», + рідкі пориви
      var tt = t - t0;
      var wind = 0.22 * Math.sin(tt * 0.00019) + 0.12 * Math.sin(tt * 0.00051 + 1.3) + 0.18 * Math.pow(Math.max(0, Math.sin(tt * 0.00011 + 2)), 6);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.ph += f.fq * dt; f.tp += f.tf * dt; f.rot += f.vr * dt;
        f.y += f.vy * dt;
        f.x += (Math.sin(f.ph) * f.sw + wind * f.k) * dt;
        if (f.y > H + f.s) mk(f, f.layer, true);
        if (f.x < -f.s) f.x = W + f.s; else if (f.x > W + f.s) f.x = -f.s;

        var a = alpha * f.o, h = f.s / 2;
        if (f.cr) {
          var flip = 0.45 + 0.55 * Math.abs(Math.cos(f.tp));     // кристал «перекидається» в повітрі
          if (f.layer === 2) a *= 0.86 + 0.14 * Math.sin(f.tp * 2.3); // легке мерехтіння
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
      if (fadeTo === 0 && p >= 1) { destroy(); return; }
      raf = requestAnimationFrame(frame);
    }
    function destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      if (cv.parentNode) cv.parentNode.removeChild(cv);
    }
    window.addEventListener('resize', resize);
    raf = requestAnimationFrame(frame);

    return {
      stop: function () { fadeFrom = alpha; fadeTo = 0; fadeStart = last || performance.now(); fadeDur = 600; }
    };
  }

  /* ---------- Різдвяна зірка ---------- */
  function showStar(onLeave) {
    var w = document.createElement('div'); w.id = 'hvx-star';
    var sparks = '', N = 14;
    for (var i = 0; i < N; i++) {
      var a = (i / N) * Math.PI * 2 - Math.PI / 2, d = rnd(85, 145);
      sparks += '<span class="hvx-spark" style="--x:' + Math.round(Math.cos(a) * d) + 'px;--y:' + Math.round(Math.sin(a) * d) +
        'px;animation-delay:' + (0.32 + i * 0.025).toFixed(3) + 's"></span>';   // віяло по колу, 25 мс між іскрами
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
    setTimeout(onLeave, reduce ? 150 : 1750);    // сніг рушає, коли зірка злітає
    setTimeout(function () { if (w.parentNode) w.parentNode.removeChild(w); }, reduce ? 600 : 2700);
  }

  /* ---------- Сніговик (махає SMIL-анімацією навколо плеча) ---------- */
  function showSnowman() {
    if (!CFG.snowman || document.getElementById('hvx-snowman')) return;
    var sp = ' calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1"';
    var s = document.createElement('div'); s.id = 'hvx-snowman';
    s.innerHTML = '<svg viewBox="0 0 80 110" width="76" height="105" aria-hidden="true"><g>' +
      // ледь помітне «дихання» тіла
      (reduce ? '' : '<animateTransform attributeName="transform" type="translate" values="0 0;0 1.2;0 0" dur="3s" repeatCount="indefinite"' + sp + '/>') +
      '<line x1="18" y1="76" x2="5" y2="65" stroke="#6b4a2b" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="5" cy="65" r="3.5" fill="#c8102e"/>' +
      '<circle cx="40" cy="84" r="24" fill="#fff" stroke="#c9d8e6" stroke-width="2"/>' +
      // рука, що махає: 3 повільні змахи по 1.6 с, плавний ease-in-out
      '<g><line x1="62" y1="76" x2="76" y2="62" stroke="#6b4a2b" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="76" cy="62" r="3.5" fill="#c8102e"/>' +
      (reduce ? '' : '<animateTransform attributeName="transform" type="rotate" values="0 62 76;-24 62 76;0 62 76" dur="1.6s" begin="0.9s" repeatCount="3" fill="freeze"' + sp + '/>') +
      '</g>' +
      // голова трохи нахиляється у такт, із запізненням 150 мс (follow-through)
      '<g>' +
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
    setTimeout(function () { s.className = ''; }, 7000);
    setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 7600);
  }

  /* ---------- Кнопка ---------- */
  function setBtn(on) {
    btn.className = on ? 'hvx-mini' : 'hvx-in';
    btn.title = on ? CFG.titleOff : '';
    btn.setAttribute('aria-label', on ? CFG.titleOff : CFG.textOn);
    btn.innerHTML = on ? '<span class="hvx-ic">❄</span>'
                       : '<span class="hvx-ic">🎄</span><span class="hvx-tx">' + CFG.textOn + '</span>';
  }
  function turnOn(withIntro) {
    setBtn(true);
    var start = function () { if (!snow) snow = Snow(); };
    if (withIntro) showStar(function () { start(); setTimeout(showSnowman, 1400); });
    else start();
  }
  function turnOff() {
    if (snow) { snow.stop(); snow = null; }
    setBtn(false);
  }

  function init() {
    injectCSS();
    btn = document.createElement('button');
    btn.id = 'hvx-btn'; btn.type = 'button';
    document.body.appendChild(btn);
    btn.addEventListener('click', function () {
      if (snow) { turnOff(); if (CFG.rememberChoice) save('0'); track('off'); }
      else { turnOn(true); if (CFG.rememberChoice) save('1'); track('on'); }
    });
    if (CFG.rememberChoice && load() === '1') turnOn(false); else setBtn(false);
  }

  if (document.body) init();
  else document.addEventListener('DOMContentLoaded', init);
})();
