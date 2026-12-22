/* Ties it together: screen sizing, input, the loop, effects, screens and sharing. */
(() => {
  const $ = id => document.getElementById(id), stage = $('stage'), cv = $('game'), screen2d = cv.getContext('2d', { alpha: false });
  let g = screen2d; // swapped for a moment when a picture is being drawn
  const FONT = '"Arial Rounded MT Bold", ui-rounded, "SF Pro Rounded", "Trebuchet MS", system-ui, sans-serif';
  const W = 400, calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches, desktop = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // A challenge link is ?beat=23, or ?daily=12&beat=14 for the Daily Chicken.
  const query = new URLSearchParams(location.search), num = k => /^\d{1,4}$/.test(query.get(k) || '') && +query.get(k) > 0 ? +query.get(k) : null;
  const linkBeat = num('beat'), linkDay = num('daily') && num('daily') <= Daily.today() + 1 ? num('daily') : null;
  const linkLv = num('level') && num('level') <= LEVELS.length ? num('level') : null, linkT = linkLv && num('t') ? num('t') : null; // ?level=14&t=184 is level 14 in 18.4 seconds
  let lv = null, extra = 0, retry = false, beat = null, day = null, theme = 'barnyard', R = null, snap = null, shot = null, tipT = 0, tip = '', heroKey = '', pic = null;
  const seen = store.json('seen', {});
  let best = parseInt(store.get('best'), 10) || 0, muted = store.get('muted') === '1', learned = store.get('learned') === '1';

  let H = 800, scale = 1, dpr = 1, dprCap = 3, topIn = 0, botIn = 0, hud = 78, bg = null, sprites = new Map();
  let mode = 'title', modeT = 0, sim, bot, fx = [], shake = 0, zoom = 0, zx = 0, zy = 0, slow = 0, flash = 0, t = 0, sq = 0, clkT = 1, lastSec = 0, beaten = false, moved = 0, dived = false, dustT = 0;

  /* ---------- sizing ---------- */
  function resize() {
    const vw = innerWidth, vh = innerHeight; if (!vw || !vh) return;
    let w = vw, h = vh; const full = h / w >= 1.6;
    if (!full) { h = Math.max(300, vh - 28); w = h / 1.72; } else if (h / w > 2.4) h = w * 2.4;
    const cs = getComputedStyle($('safe')), px = v => parseFloat(v) || 0;
    scale = w / W; H = h / scale;
    topIn = full ? px(cs.paddingTop) / scale : 0; botIn = full ? px(cs.paddingBottom) / scale : 0;
    stage.style.width = w + 'px'; stage.style.height = h + 'px'; stage.classList.toggle('framed', !full); stage.classList.toggle('short', H - topIn - botIn < 735);
    document.documentElement.style.setProperty('--u', scale + 'px');
    stage.style.setProperty('--top', topIn * scale + 'px'); stage.style.setProperty('--bot', botIn * scale + 'px');
    dpr = Math.min(devicePixelRatio || 1, dprCap);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    hud = 82 + topIn;
    if (sim) { sim.rebound(bounds(sim.attract)); paintYard(); }
  }
  const bounds = attract => attract ? { l: 24, r: 376, t: Math.min(topIn + (linkBeat ? 400 : 330), H - botIn - 330), b: H - botIn - 215 } : { l: 18, r: 382, t: hud + 12, b: H - 27 - botIn * .55 };
  Sim.prototype.rebound = function (n) { // the browser bar slid in or out: keep everything in proportion
    const o = this.b, k = (n.b - n.t) / (o.b - o.t), m = y => n.t + (y - o.t) * k; if (o.b === n.b && o.t === n.t) return;
    for (const e of [this.farmer, ...this.chickens, this.rooster, this.corn, ...this.solids, ...this.gaps, ...this.mud, ...this.ice, ...this.stalks, ...this.balls]) if (e) { e.y = m(e.y); for (const q of [e.from, e.to]) if (q && 'y' in q && q !== this.farmer) q.y = m(q.y); if (e.kind === 'fence' && !e.hor) e.hh *= k; }
    this.b = n;
  };
  function paintYard() {
    const k = scale * dpr; bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
    const q = bg.getContext('2d', { alpha: false }); q.scale(k, k); Art.yard(q, W, H + 1, sim, hud, theme); if (sim.allIce) Art.rink(q, sim.b); for (const i of sim.ice) if (!i.born) Art.ice(q, i.x, i.y, i.rx, i.ry);
    sprites = new Map(); for (const s of sim.stalks) sprites.set(s, Art.sprite(s.hw * 2 + 40, 84, 20, 66, k, c => Art.stalks(c, s.hw * 2)));
    for (const s of sim.hay) sprites.set(s, Art.sprite(90, 76, 42, 44, k, c => Art.THEMES[theme].spooky ? Art.pumpkin(c, 0, 0) : Art.hay(c, 0, 0, Art.THEMES[theme].snow)));
    for (const f of sim.fences) { const o = { ...f, x: 0, y: 0 }; sprites.set(f, Art.sprite(f.hw * 2 + 40, f.hh * 2 + 80, f.hw + 14, f.hh + 48, k, c => Art.fence(c, o))); }
  }

  /* ---------- effects ---------- */
  const add = p => { if (fx.length > 230) fx.shift(); fx.push(Object.assign({ age: 0, vx: 0, vy: 0, grav: 0, drag: 0, rot: rand(0, TAU), vr: 0 }, p)); };
  const dust = (x, y, n, v = 60, c = '#ecd2a0') => { for (let i = 0; i < n; i++) { const a = rand(0, TAU); add({ k: 'dust', x: x + rand(-5, 5), y: y + rand(-3, 3), vx: Math.cos(a) * rand(.2, 1) * v, vy: Math.sin(a) * rand(.1, .5) * v - 14, drag: 4, life: rand(.3, .6), r: rand(4, 9), c }); } };
  const blobs = (x, y, n, c) => { for (let i = 0; i < n; i++) add({ k: 'blob', x, y: y - 6, vx: rand(-130, 130), vy: rand(-190, -50), grav: 520, life: rand(.35, .6), r: rand(2, 4.6), c }); };
  const feathers = (x, y, n, cs, v = 210) => { for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = rand(.25, 1) * v; add({ k: 'feather', x, y: y - 16, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, grav: 55, drag: 2.6, vr: rand(-7, 7), life: rand(.8, 1.7), r: rand(5, 10), c: pick(cs), w: rand(0, 6) }); } };
  const stars = (x, y, n, c) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(-.2, .2), s = rand(120, 240); add({ k: 'star', x, y: y - 16, vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 3.4, vr: rand(-6, 6), life: rand(.4, .8), r: rand(5, 10), c }); } };
  const text = (s, x, y, size, c, life = .95) => add({ k: 'text', s, x: clamp(x, 60, W - 60), y, vy: -46, drag: 1.2, life, size, c, rot: rand(-.09, .09) });
  const confetti = () => { for (let i = 0; i < 70; i++) add({ k: 'conf', x: rand(0, W), y: rand(-160, -10), vx: rand(-30, 30), vy: rand(90, 200), grav: 40, vr: rand(-9, 9), life: rand(2.2, 3.6), r: rand(4, 7), c: pick(['#ffc21a', '#f23d44', '#4fb4f0', '#57c84d', '#fff']) }); };
  const buzz = p => { if (!sim.attract && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* no buzz */ } };
  const rumble = v => { if (!calmMotion && !sim.attract) shake = Math.max(shake, v); };
  const snd = (n, ...a) => { if (!sim.attract) Sound.play(n, ...a); };

  function handle(e) {
    switch (e.type) {
      case 'boss': e.c.tag = 2.4; snd('bagawk', .55); rumble(5); text(e.c.look.name + '!', W / 2, hud + 96, e.c.look.name.length > 14 ? 31 : 40, '#ff6257', 2); if (!sim.level) showTip('Boss! Catch her ' + CONFIG.boss.hits + ' times. Back off when she jumps!', 3.4); break;
      case 'bosshit': sq = .2; zx = e.x; zy = e.y; snd('squawk'); snd('catch', 1); feathers(e.x, e.y, 20, [e.c.look.body, e.c.look.wing, e.c.look.tail]); stars(e.x, e.y, 8, '#fff'); rumble(9); buzz(40); if (!sim.attract) { slow = .26; zoom = .8; } text(e.c.hp > 1 ? `${e.c.hp} TO GO!` : 'ONE MORE!', e.x, e.y - 96, 25, '#ffd23e', 1.1); break;
      case 'aim': snd('cluck', 0, 1.6); text('Take aim...', e.c.x, e.c.y - 44, 14, '#cfe8ff', .5); break;
      case 'throw': snd('dive'); break;
      case 'splash': blobs(e.x, e.y, 7, '#fff'); break;
      case 'frozen': snd('ice'); rumble(8); buzz([40, 30, 40]); text('FROZEN!', e.x, e.y - 78, 28, '#a9e0fb'); break;
      case 'freeze': snd('ice'); break;
      case 'vanish': dust(e.x, e.y, 18, 170, '#b79cf5'); snd('pop'); break;
      case 'goal': pulse($('score'), 'plus'); break;
      case 'windup': snd('bagawk', .7); break;
      case 'stomp': snd('thud'); rumble(10); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; add({ k: 'dust', x: e.x + Math.cos(a) * 20, y: e.y + Math.sin(a) * 12, vx: Math.cos(a) * 190, vy: Math.sin(a) * 120, drag: 3.5, life: .5, r: 9, c: '#ecd2a0' }); } break;
      case 'dead': snd('squawk'); dust(e.c.x, e.c.y, 6); text(pick(['*dies dramatically*', '*farewell, cruel barn*', '*very dead*']), e.c.x, e.c.y - 40, 15, '#fff', 1.2); break;
      case 'peek': snd('cluck', 0, 1.5); break;
      case 'alive': text('SIKE!', e.c.x, e.c.y - 44, 24, '#8de4ff', .8); break;
      case 'dive': snd('dive'); dust(e.x, e.y, 7, 90); sq = -.12; break;
      case 'miss': rumble(5); buzz(35); sq = .2; if (e.mud) { snd('splat'); blobs(e.x, e.y, 16, '#6b4226'); } else { snd('thud'); dust(e.x, e.y, 16, 150); } { let v = e.mud ? 34 : 14; for (const c of sim.chickens) if (dist(c, e) < 130) v += 9; aim(v, .24, e.mud ? pick(['Free mud bath.', 'Spa day.']) : pick(['A dignified landing.', 'Nature. Beautiful.', 'Eating dirt, professionally.', 'So close. So dirty.'])); } keepDaily();
        if (Math.random() < .4) text(pick(['OOF!', 'SPLAT!', 'FACEPLANT!']), e.x, e.y - 44, 21, '#fff'); break;
      case 'getup': dust(e.x, e.y, 5); break;
      case 'taunt': setTimeout(() => mode === 'play' && snd('laugh'), 170); break;
      case 'bolt': snd(Math.random() < .5 ? 'bagawk' : 'squawk'); dust(e.c.x, e.c.y, 6, 80); feathers(e.c.x, e.c.y, 2, [e.c.look.body], 90); break;
      case 'alert': snd('cluck', 0, 1.4); break;
      case 'fake': dust(e.c.x, e.c.y, 5, 90); break;
      case 'dodge': dust(e.c.x, e.c.y, 6, 110); snd('squawk'); text('DODGED!', e.c.x, e.c.y - 40, 17, '#8de4ff', .7); break;
      case 'tired': text('*wheeze*', e.c.x, e.c.y - 42, 15, '#fff', .8); break;
      case 'spawn': e.c.pop = 0; if (e.c.gold) { snd('gold'); text('GOLDEN CHICKEN!', W / 2, hud + 96, 27, '#ffd23e', 1.5); } else if (sim.catches) { snd('pop'); e.c.tag = 1.7; const k = e.c.type; if (!sim.attract && !sim.level && TIPS[k] && (seen[k] || 0) < 2) { seen[k] = (seen[k] || 0) + 1; store.set('seen', JSON.stringify(seen)); showTip(TIPS[k], 3.2); } } break;
      case 'land': dust(e.x, e.y, 8); snd('cluck'); break;
      case 'goldgone': text('It got away!', e.x, e.y - 40, 17, '#ffd23e'); break;
      case 'corn': snd('corn'); text('SNACK TIME!', e.x, e.y - 34, 19, '#ffd23e', 1.2); break;
      case 'rooster': text('UH-OH...', W / 2, hud + 96, 27, '#ff8a7a', 1.1); break;
      case 'crow': snd('crow'); rumble(3); text('ANGRY ROOSTER! RUN!', W / 2, hud + 96, 25, '#ff6257', 1.5); break;
      case 'bonk': snd('bonk'); rumble(11); buzz([50, 40, 60]); stars(e.x, e.y, 8, '#fff'); feathers(e.x, e.y, 6, ['#b3322c', '#ff9d2e', '#1f8a70']); text('BONK!', e.x, e.y - 60, 30, '#ff6257'); aim(36, .1, 'Lost a fight with a bird.'); break;
      case 'catch': {
        aim(e.c.boss ? 95 : e.c.gold ? 62 : (e.dove ? 22 : 10) + e.mult * 8, .045, e.c.boss ? 'Took down ' + e.c.look.name + '.' : e.c.gold ? 'Struck gold.' : pick(['Got you, ' + e.c.look.name + '!', 'Textbook. Mostly.', e.c.look.name + ' did not see it coming.'])); keepDaily();
        const L = e.c.look; sq = .25; zx = e.x; zy = e.y;
        feathers(e.x, e.y, e.c.gold || e.c.boss ? 34 : 24, [L.body, L.wing, L.tail, '#fff']); stars(e.x, e.y, e.c.gold ? 14 : 8, '#ffe14d'); dust(e.x, e.y, 8, 120);
        add({ k: 'flyer', big: e.c.boss ? 1.75 : 1, x: e.x, y: e.y, x0: e.x, y0: e.y, life: .75, look: L, face: e.c.face, vr: 0 });
        text(sim.level ? pick(['GOTCHA!', 'NICE!', 'YOINK!', 'SNAG!']) : '+' + e.pts, e.x, e.y - 78, sim.level ? 30 : e.pts > 4 ? 46 : 38, e.c.gold ? '#ffd23e' : '#fff', 1.1);
        if (e.mult > 1) text(['', '', 'DOUBLE!', 'TRIPLE!', 'HEN-SANE!', 'UN-BEAK-ABLE!'][Math.min(5, e.mult)], e.x, e.y - 116, 25, '#ff9de0', 1.15);
        if (!sim.attract) { snd('squawk'); snd('catch', Math.min(6, e.mult)); if (e.c.gold) snd('gold'); buzz([20, 30, 45]); rumble(8); slow = .42; zoom = 1; flash = .5; pulse($('time').parentNode, 'plus'); }
        break;
      }
      case 'over': Sound.stopMusic(); if (sim.level) { snd(e.won ? 'win' : 'lose'); if (e.won) confetti(); } else snd('end'); buzz(120); setMode('ending'); setHint(''); break;
    }
  }
  function showTip(s, secs) { if (sim.attract) return; tip = s; tipT = secs; }
  function keepDaily() { if (day && R && R.official) Daily.keep(day, sim); }

  /* The camera: every dive and faceplant gets rated, and the best one is kept. It stores where
     everything was, not pixels, so the picture can be redrawn sharp at any size. */
  function aim(value, wait, caption) { value += rand(0, 10); if (sim.attract || (shot && shot.value > value) || (snap && snap.value > value)) return; shot = { value, at: sim.t + wait, caption }; }
  function takeSnap() {
    const s = Object.assign(Object.create(Sim.prototype), sim), f = s.farmer = { ...sim.farmer }; s.chickens = sim.chickens.map(c => ({ ...c, tag: 0 })); s.rooster = sim.rooster && { ...sim.rooster }; s.corn = sim.corn && { ...sim.corn };
    const near = fx.filter(p => p.k === 'flyer').pop() || s.chickens.filter(c => dist(c, f) < 140).sort((a, b) => dist(a, f) - dist(b, f))[0] || f;
    snap = { sim: s, fx: fx.filter(p => p.k !== 'text' && p.k !== 'conf').map(p => ({ ...p })), t, sq, bg, sprites, W, H, x: (f.x + near.x) / 2, y: (f.y + near.y) / 2 - 24, value: shot.value, caption: shot.caption }; shot = null;
  }
  function drawSnap(q, x, y, w, h, span = 290) {
    const k = w / span, vh = h / k, cx = clamp(snap.x, span / 2, W - span / 2), cy = clamp(snap.y, hud - 14 + vh / 2, snap.H - vh / 2), old = [g, sim, fx, t, sq, sprites];
    [g, sim, fx, t, sq, sprites] = [q, snap.sim, snap.fx, snap.t, snap.sq, snap.sprites];
    q.save(); q.beginPath(); q.rect(x, y, w, h); q.clip(); q.translate(x + w / 2, y + h / 2); q.scale(k, k); q.translate(-cx, -cy); q.drawImage(snap.bg, 0, 0, W, snap.H); world(true); q.restore();
    [g, sim, fx, t, sq, sprites] = old;
  }
  function pulse(el, c) { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); setTimeout(() => el.classList.remove(c), 320); }

  /* ---------- input ---------- */
  const keys = {}, touches = new Map(); let stick = null, coast = 0;
  const uiTap = e => e.target.closest && e.target.closest('button, input, a, #picImg');
  const local = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale }; };
  function tryDive() { if (mode === 'play' && sim.dive()) { dived = true; coast = 0; } }
  addEventListener('pointerdown', e => {
    Sound.unlock(); if (uiTap(e)) return; if (e.pointerType === 'mouse' && e.button) return;
    const p = local(e), q = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y, at: performance.now(), far: 0 };
    if (stick) { q.second = true; tryDive(); } else stick = q;
    touches.set(e.pointerId, q);
  });
  addEventListener('pointermove', e => {
    const q = touches.get(e.pointerId); if (!q) return; const p = local(e); q.x = p.x; q.y = p.y;
    const dx = q.x - q.ox, dy = q.y - q.oy, d = Math.hypot(dx, dy); q.far = Math.max(q.far, d);
    if (d > 44) { q.ox = q.x - dx / d * 44; q.oy = q.y - dy / d * 44; } // the stick follows your thumb
  });
  const lift = e => {
    const q = touches.get(e.pointerId); if (!q) return; touches.delete(e.pointerId);
    if (e.type === 'pointerup') { Sound.unlock(); if (!q.second && q.far < 15 && performance.now() - q.at < 270) tryDive(); else if (q === stick && q.far > 8) coast = .24; }
    if (stick === q) stick = null;
  };
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  function dropInput() { touches.clear(); stick = null; coast = 0; for (const k in keys) keys[k] = false; }
  const KEY = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; Sound.unlock();
    if (KEY[e.code]) { keys[KEY[e.code]] = true; e.preventDefault(); }
    const onButton = document.activeElement && document.activeElement.tagName === 'BUTTON';
    if (e.code === 'Space' && (mode === 'play' || mode === 'ready' || mode === 'ending')) { e.preventDefault(); if (!e.repeat) tryDive(); }
    else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !onButton && !modal()) { if (mode === 'title') linkLv ? openMap(LEVELS[linkLv - 1]) : linkDay ? openDaily() : linkBeat ? start() : openMap(); else if (mode === 'lvDone' && modeT > .8) $('doneMain').click(); else if (mode === 'paused') resume(); else if (mode === 'results' && modeT > .8) start(); else return; e.preventDefault(); }
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) { if (mode === 'paused') resume(); else pause(); }
    if (e.code === 'KeyM' && !e.repeat) toggleMute();
  });
  addEventListener('keyup', e => { if (KEY[e.code]) keys[KEY[e.code]] = false; });
  function readInput(dt) {
    let x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), y = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
    if (stick && stick.far > 7) { const dx = stick.x - stick.ox, dy = stick.y - stick.oy, d = Math.hypot(dx, dy), m = clamp((d - 4) / 22, 0, 1); x = d ? dx / d * m : 0; y = d ? dy / d * m : 0; }
    else if (!x && !y && coast > 0) { coast -= dt; moved += dt; return; } // keep rolling so release-then-tap dives forwards
    sim.input.x = x; sim.input.y = y; if (x || y) moved += dt;
  }
  // No scrolling, pinching, double-tap zooming, selecting or long-press menus.
  for (const n of ['touchmove', 'gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart', 'dragstart']) document.addEventListener(n, e => { if (['linkText', 'picImg'].includes(e.target.id) || (n === 'touchmove' && e.touches.length === 1 && e.target.closest && e.target.closest('.scroll'))) return; e.preventDefault(); }, { passive: false });
  document.addEventListener('touchend', e => { if (!uiTap(e) && !(e.target.closest && e.target.closest('.scroll'))) e.preventDefault(); }, { passive: false });

  /* ---------- modes ---------- */
  const BOXES = ['lvCard', 'intro', 'wardrobe', 'unlock', 'picBox', 'linkBox'], modal = () => BOXES.some(id => !$(id).hidden);
  function setMode(m) {
    mode = m; modeT = 0;
    $('title').hidden = m !== 'title'; $('results').hidden = m !== 'results'; $('paused').hidden = m !== 'paused'; $('hud').hidden = ['title', 'results', 'map', 'lvDone'].includes(m); $('map').hidden = m !== 'map'; $('lvDone').hidden = m !== 'lvDone';
    $('barnBtn').hidden = m !== 'title'; $('home').hidden = m !== 'results' && m !== 'map'; for (const id of BOXES) $(id).hidden = true;
  }
  function setHint(s) { const h = $('hint'); if (h.textContent !== s) h.textContent = s; h.hidden = !s; }
  function title() {
    lv = null; extra = 0; day = null; beat = linkBeat; theme = Barn.on.yard; R = null;
    Sound.stopMusic(); fx = []; setHint(''); sim = new Sim(bounds(true), { attract: true });
    sim.solids = []; sim.hay = []; sim.fences = []; sim.gaps = []; sim.mud = []; bot = new Bot(.34, .5, 105, 1.2); paintYard(); setMode('title');
    $('barnNum').textContent = `${Barn.earned} of ${Barn.total}`; $('playSub').textContent = best ? 'Your best: ' + best : 'Beat the clock';
    $('runSub').textContent = linkLv ? `Play level ${linkLv}: ${LEVELS[linkLv - 1].name}` : Run.total ? `Level ${Run.current} · ★ ${Run.total}` : '30 levels, 3 lands';
    for (const id of ['run', 'play', 'daily']) $(id).classList.toggle('main', id === (linkLv ? 'run' : linkDay ? 'daily' : linkBeat ? 'play' : 'run')); $('how').hidden = learned;
    const n = linkDay || Daily.today(), rec = Daily.rec(n), old = !Daily.official(n);
    $('dailyName').textContent = 'Daily #' + n;
    $('dailySub').textContent = rec ? `You got ${rec.score}` : old ? 'A past day, for fun' : Daily.streak ? `${Daily.streak}-day streak!` : 'One try a day';
    $('challenge').hidden = !linkBeat && !linkT;
    if (linkT) { const r = Run.get(linkLv); $('chalTop').textContent = `Level ${linkLv}: ${LEVELS[linkLv - 1].name}`; $('chalMain').textContent = r && r[1] < linkT ? `You won, ${secs(r[1])} to ${secs(linkT)}!` : `Can you beat ${secs(linkT)}?`; }
    if (linkBeat && !linkT) {
      $('chalTop').textContent = linkDay ? 'Daily Chicken #' + linkDay : 'A friend challenged you!';
      if (linkDay && rec) $('chalMain').textContent = rec.score > linkBeat ? `You won, ${rec.score} to ${linkBeat}!` : rec.score === linkBeat ? `Tied at ${linkBeat}!` : `They won, ${linkBeat} to ${rec.score}.`;
      else $('beatNum').textContent = linkBeat;
    }
  }
  function openDaily() {
    const n = linkDay || Daily.today(), rec = Daily.rec(n); Sound.unlock();
    if (rec) { day = n; beat = linkDay ? linkBeat : null; snap = null; showResults({ score: rec.score, catches: rec.catches, falls: rec.falls, combo: rec.combo, log: rec.log, day: n, official: true, old: true }); return; }
    const old = !Daily.official(n); $('introName').textContent = 'Daily Chicken #' + n;
    $('introText').textContent = old ? "This day has passed, so it won't count towards your streak. Play it as often as you like." : 'Everyone gets the same yard, the same chickens and the same surprises today. You get one try, and it counts as soon as you start.';
    $('introBeat').hidden = !(linkDay && linkBeat); $('introBeat').textContent = 'Score to beat: ' + linkBeat; $('introGo').textContent = old ? 'Play it' : 'Start my one try'; $('introWarm').hidden = old; $('intro').hidden = false;
  }
  function start(n, v) {
    lv = v || null; if (!lv) extra = 0;
    day = typeof n === 'number' ? n : null; beat = day ? (linkDay === day ? linkBeat : null) : linkDay || lv ? null : linkBeat; theme = lv ? LANDS[lv.land].theme : day ? Daily.theme(day) : Barn.on.yard;
    $('scoreLabel').textContent = lv ? { boss: 'HITS', combo: 'COMBO' }[lv.goal] || 'CAUGHT' : 'SCORE'; $('score').parentNode.classList.toggle('tight', !!lv && lv.n > 9); $('starBar').hidden = !lv; if (lv) for (const [id, s] of [['tick3', lv.three], ['tick2', lv.two]]) $(id).style.left = 4 + 92 * (1 - s / lv.time) + '%';
    R = { day, official: !!day && Daily.official(day) && !Daily.rec(day) }; if (R.official) Daily.begin(day);
    snap = shot = pic = null; tipT = 0;
    Sound.unlock(); dropInput(); fx = []; shake = zoom = slow = flash = 0; beaten = false; moved = 0; dived = false; lastSec = 99;
    if (document.activeElement) document.activeElement.blur();
    sim = new Sim(bounds(false), lv ? { seed: 1000 + lv.no, level: lv, extra } : day ? { seed: Daily.seed(day) } : {}); paintYard(); setMode('ready'); updateHud(true); Sound.play('cluck'); Sound.stopMusic();
  }
  let resumeTo = 'play';
  function pause() { if (mode !== 'play' && mode !== 'ready') return; resumeTo = mode; dropInput(); sim.input.x = sim.input.y = 0; setMode('paused'); $('quit').textContent = R && R.official ? 'Stop here (this score counts)' : lv ? 'Back to the map' : 'Quit to title'; Sound.sleep(); }
  function resume() { if (mode !== 'paused') return; Sound.unlock(); dropInput(); setMode(resumeTo); if (resumeTo === 'play') modeT = 1; last = 0; }
  function away() { pause(); dropInput(); Sound.sleep(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else { last = 0; if (mode !== 'paused') Sound.wake(); } });
  addEventListener('pagehide', away); addEventListener('blur', () => { if (mode === 'play' || mode === 'ready') pause(); });
  addEventListener('pageshow', () => { last = 0; });

  const RANKS = [
    [0, 'Certified Egg on Face', 'The chicken has filed for ownership of the farm.'],
    [1, "The Chicken's Cardio Coach", 'You gave them a lovely workout.'],
    [6, 'Fence-Leaning Intern', "You've seen a chicken. That's a start."],
    [12, 'Deputy of Feathers', 'The hens have started locking the coop.'],
    [20, 'Assistant to the Regional Rooster', 'Real authority. Tiny hat.'],
    [30, 'Certified Chicken Whisperer', 'They hear you coming. They cluck in fear.'],
    [42, 'Poultry in Motion', 'Bards will sing of this. Badly.'],
    [58, 'Supreme Coop Commander', 'Eggs salute when you walk by.'],
    [80, 'The Reason It Crossed the Road', 'Please. They have families.'],
  ];
  /* ---------- Chicken Run ---------- */
  const secs = t => (t / 10).toFixed(1) + 's';
  function openMap(card) {
    lv = null; extra = 0; retry = false; fx = []; setHint(''); Sound.stopMusic(); setMode('map'); $('mapStars').textContent = `★ ${Run.total} of ${LEVELS.length * 3}`;
    RunMap.build($('mapScroll'), Math.min(2, scale * dpr), scale, openLevel, v => { Sound.play('cluck'); const L = LANDS[v.land]; toast(Run.landOpen(v.land) ? `Clear level ${v.no - 1} first.` : !Run.landDone(v.land - 1) ? `Beat ${LEVELS[v.land * 10 - 1].name} to get here.` : `You need ${L.stars} stars. Replay levels to earn ${L.stars - Run.total} more.`); });
    if (card) openLevel(card);
  }
  function openLevel(v) {
    const b = Run.get(v.no); Sound.play('pop'); $('lvTop').textContent = `${LANDS[v.land].name} · Level ${v.no}` + (b ? ` · Best ${secs(b[1])}` : ''); $('lvName').textContent = v.name; $('lvGoal').textContent = goalText(v) + (v.falls ? `, ${v.falls} faceplants at most` : ''); $('lvTip').textContent = v.tip;
    $('lv1').textContent = `in ${v.time}s`; $('lv2').textContent = `in ${v.two}s`; $('lv3').textContent = `in ${v.three}s`; const mine = linkLv === v.no && linkT; $('lvBeat').hidden = !mine; if (mine) $('lvBeat').textContent = `Your friend's time: ${secs(linkT)}`;
    $('lvGo').onclick = () => { retry = false; extra = 0; start(null, v); }; $('lvCard').hidden = false; drawLevel(v);
  }
  function drawLevel(v) { // who you're after, in their own land
    const c = $('lvArt'), w = c.clientWidth, h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; const q = c.getContext('2d'), k = w * dpr / 330, HH = h / w * 330, T = Art.THEMES[LANDS[v.land].theme]; q.scale(k, k);
    q.fillStyle = T.a; q.fillRect(0, 0, 330, HH); q.fillStyle = T.b; for (let y = 0; y < HH; y += 44) q.fillRect(0, y, 330, 22); if (v.yard.allIce || v.yard.ice) Art.ice(q, 165, HH - 28, 150, 26); else Art.ell(q, T.path, 165, HH - 22, 150, 24);
    const y = HH - 20, look = (id, i) => CHICKENS[id][i % CHICKENS[id].length], bird = (l, x, s = 1.25, o = {}) => Art.chicken(q, x, y, Object.assign({ face: -1, look: l, t: 1, z: 0, smug: true, scale: s }, o)), gold = { name: '', body: '#ffd23e', wing: '#f5a800', tail: '#ff9d00', hat: 'crown' };
    if (v.dark) { const m = q.createRadialGradient(165, y - 30, 40, 165, y - 30, 190); m.addColorStop(0, 'rgba(12,6,36,0)'); m.addColorStop(1, 'rgba(12,6,36,.85)'); q.fillStyle = m; q.fillRect(0, 0, 330, HH); }
    if (v.rooster) Art.rooster(q, 46, y, { face: 1, phase: 0, run: 0, z: 0, t: 1, squash: 0, flap: .4, open: 1, mad: true });
    if (v.boss) bird(look(v.boss, 0), 190, 1.9); else { const l = CHICKENS[v.goal] ? [v.goal, v.goal, v.goal] : v.birds.concat(v.birds, v.birds); [150, 212, 274].forEach((x, i) => bird(v.goal === 'gold' ? gold : look(l[i], i), x)); }
    if (!v.rooster) Art.farmer(q, 62, y, { outfit: Barn.on, state: 'run', st: 0, ang: 0, face: 1, phase: 1, run: .8, squash: 0, t: 1, reach: 1 });
  }
  function levelDone() {
    const v = lv, won = sim.won, helped = extra > 0, counts = Run.open(v.no), left = v.n - sim.goalN, stars = won ? Run.rate(v, sim.used, helped) : 0, t10 = Math.max(1, Math.round(sim.used * 10)), before = Run.get(v.no), opened = won && counts && v.no < LEVELS.length && !Run.open(v.no + 1);
    learned = true; store.set('learned', '1'); setHint(''); if (won && counts) Run.win(v.no, stars, sim.used); else if (!won) Run.lose(v.no); countRound(); fx = []; setMode('lvDone');
    $('doneTop').textContent = `Level ${v.no}: ${v.name}`; const box = $('doneStars'); box.textContent = ''; box.hidden = !won; for (let i = 0; i < 3; i++) { const s = document.createElement('i'); s.textContent = '★'; box.append(s); if (i < stars) setTimeout(() => { s.className = 'lit'; Sound.play('star', i); }, 350 + i * 330); }
    if (won) {
      $('doneHead').textContent = v.boss ? pick(['Boss beaten!', 'Down she goes!']) : ['Level clear!', 'Nicely done!', 'Flawless!'][stars - 1];
      const next = stars === 1 ? v.two : v.three; $('doneText').textContent = `Done in ${secs(t10)}.` + (helped ? ' Clear it without the extra time for more stars.' : stars < 3 ? ` ${secs(Math.max(1, t10 - next * 10))} faster gets you ${stars + 1} stars.` : before && before[1] > t10 ? ' A new best time!' : '');
    } else {
      const unit = { boss: ['catch', 'catches'], gold: ['golden chicken', 'golden chickens'] }[v.goal] || ['chicken', 'chickens'];
      $('doneHead').textContent = sim.why === 'falls' ? 'Too much dirt!' : left <= 1 && v.goal !== 'combo' ? 'So close!' : pick(['They got away!', 'Outclucked!', 'Not this time!']);
      $('doneText').textContent = sim.why === 'falls' ? `You only get ${v.falls} faceplants here.` : v.goal === 'combo' ? `Your best was ×${Math.max(1, sim.goalN)}. You need ×${v.n}.` : `${left} ${unit[left === 1 ? 0 : 1]} short!`;
    }
    const mine = linkLv === v.no && linkT; $('doneBeat').hidden = !(mine && won); if (mine) $('doneBeat').textContent = t10 < linkT ? `You beat your friend's ${secs(linkT)}!` : t10 === linkT ? 'A dead heat with your friend!' : `Your friend still leads with ${secs(linkT)}.`;
    const again = () => { retry = true; extra = 0; start(null, v); }, nextOpen = won && v.no < LEVELS.length && Run.open(v.no + 1), endOfLand = won && v.no % 10 === 0;
    $('doneMain').textContent = !won ? 'Try again' : endOfLand && nextOpen && !before ? `On to ${LANDS[v.land + 1].name}!` : nextOpen && !endOfLand ? 'Next level' : 'Back to the map'; $('doneMain').onclick = guard(!won ? again : nextOpen && !endOfLand ? () => openMap(LEVELS[v.no]) : () => openMap());
    $('doneAlt').textContent = won ? 'Replay' : 'Map'; $('doneAlt').onclick = guard(won ? again : () => openMap()); $('doneShare').hidden = !won;
    $('doneShare').onclick = guard(() => { const n = '★'.repeat(stars), url = shareUrl(0) + `?level=${v.no}&t=${t10}`; send(`${n} on level ${v.no} of Chicken Run, in ${secs(t10)}. Beat my stars!`, url); });
    $('doneHelp').hidden = won || Run.fails[v.no] < 3; $('doneHelp').onclick = guard(() => { retry = true; extra = 8; start(null, v); });
  }

  let freshQ = [];
  function countRound() { freshQ.push(...Barn.add(sim, !!R && R.official, lv ? null : beat && sim.score > beat ? (day || 0) + ':' + beat : null)); }
  function results() {
    const s = sim.score, isBest = !day && s > best; if (isBest) { best = s; store.set('best', best); }
    keepDaily(); countRound();
    showResults(Object.assign(R, { score: s, catches: sim.catches, falls: sim.falls, combo: sim.bestCombo, log: sim.log, isBest }));
  }
  function showResults(r0) {
    R = r0; const s = R.score, isBest = R.isBest;
    learned = true; store.set('learned', '1'); setHint(''); fx = [];
    const r = RANKS.filter(r => s >= r[0]).pop(); $('rank').textContent = r[1]; $('quip').textContent = r[2];
    $('finalUnit').textContent = s === 1 ? 'point' : 'points'; $('sCatch').textContent = R.catches; $('sCombo').textContent = R.day ? R.falls : '×' + R.combo; $('comboLabel').textContent = R.day ? (R.falls === 1 ? 'faceplant' : 'faceplants') : 'best combo';
    $('rankTop').textContent = R.day ? 'DAILY CHICKEN #' + R.day : 'YOUR OFFICIAL RANK'; $('quip').classList.toggle('emoji', !!R.day); if (R.day) $('quip').textContent = Daily.emoji(R.log);
    $('share').textContent = R.day ? 'Text my result' : 'Challenge a friend'; $('again').textContent = R.day ? 'Regular round' : 'Play again'; $('pic').hidden = !snap; $('caption').textContent = snap ? snap.caption : ''; heroKey = ''; pic = null;
    $('sBest').textContent = best; $('bestLabel').textContent = isBest ? 'new best!' : 'your best'; $('bestBox').classList.toggle('new', !!isBest);
    if (R.day) { $('sBest').textContent = R.official ? Daily.streak : '-'; $('bestLabel').textContent = R.official ? 'day streak' : 'just for fun'; }
    const v = $('verdict'); v.hidden = !beat; v.className = '';
    if (beat) { if (s > beat) v.textContent = `You beat ${beat}! Rub it in.`; else if (s === beat) { v.textContent = `Tied at ${beat}! So close.`; v.className = 'tie'; } else { v.textContent = `${beat} still stands. ${beat - s + 1} short!`; v.className = 'lost'; } }
    const nx = Barn.next(); $('nextUp').hidden = !nx; if (nx) { $('nextText').textContent = `Closest unlock: ${nx.name}. ${Barn.how(nx)}`; $('nextNum').textContent = `${fmt(Barn.at(nx))} / ${fmt(nx.n)}`; $('nextBar').style.width = Barn.part(nx) * 100 + '%'; }
    $('finalScore').textContent = 0; setMode('results');
    if ((beat && s > beat) || isBest) { confetti(); Sound.play('win'); } else if (!R.old) Sound.play(s < 6 ? 'laugh' : 'clucks');
  }

  /* ---------- sharing ---------- */
  const shareUrl = (s, n) => { const base = location.origin === 'null' || location.protocol === 'file:' ? location.href.split(/[?#]/)[0] : location.origin + location.pathname.replace(/index\.html$/, ''); const q = [n ? 'daily=' + n : '', s > 0 ? 'beat=' + s : ''].filter(Boolean).join('&'); return q ? base + '?' + q : base; };
  function toast(s) { const o = $('toast'); o.textContent = s; o.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => o.classList.remove('show'), 2400); }
  async function copy(url, words) {
    try { await navigator.clipboard.writeText(words ? words + '\n' + url : url); toast(words ? 'Result copied! Paste it to a friend.' : 'Link copied! Paste it to a friend.'); return; } catch (e) { /* try the old way */ }
    const i = $('linkText'); $('linkBox').hidden = false; i.value = url; i.focus(); i.setSelectionRange(0, 9999); let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { /* they can copy it by hand */ }
    if (ok) { $('linkBox').hidden = true; toast('Link copied! Paste it to a friend.'); }
  }
  async function share() {
    const s = R.score, url = shareUrl(s, R.day), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    const msg = R.day ? `🐔 Daily Chicken #${R.day}\n${many(s, 'point')}, ${R.catches} caught, ${many(R.falls, 'faceplant')}\n${Daily.emoji(R.log)}\nCan you beat me?`.replace('\n\n', '\n') : s > 0 ? `I scored ${s} in Chase the Chicken. Can you beat me?` : 'This chicken destroyed me. Can you catch it?';
    send(msg, url, R.day ? msg : '');
  }
  async function send(msg, url, words = '') {
    if (navigator.share) { try { await navigator.share({ title: 'Chase the Chicken', text: msg, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    copy(url, words);
  }

  /* The picture: 1080 x 1350, drawn from the saved moment. */
  const logoImg = new Image(); logoImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(Logo.svg());
  function makePicture() {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const q = c.getContext('2d'), old = g;
    q.fillStyle = '#ffc21a'; q.fillRect(0, 0, 1080, 1350); q.fillStyle = '#ffcf45'; for (let i = 0; i < 16; i += 2) { q.beginPath(); q.moveTo(540, 640); q.arc(540, 640, 1100, i / 16 * TAU, (i + 1) / 16 * TAU); q.fill(); }
    if (logoImg.complete && logoImg.naturalWidth) q.drawImage(logoImg, 290, 22, 500, 257);
    q.save(); q.translate(540, 610); q.rotate(-.025); q.fillStyle = 'rgba(58,36,48,.3)'; Art.rr(q, -462, -302, 948, 720, 26); q.fill(); q.fillStyle = '#fff'; q.strokeStyle = INK; q.lineWidth = 9; Art.rr(q, -474, -320, 948, 720, 26); q.fill(); q.stroke();
    drawSnap(q, -444, -290, 888, 595); q.strokeRect(-444, -290, 888, 595); q.fillStyle = INK; q.textAlign = 'center'; q.textBaseline = 'middle';
    const fit = (s, x, y, size, max, weight = 900) => { q.font = `${weight} ${size}px ${FONT}`; const w = q.measureText(s).width; if (w > max) q.font = `${weight} ${Math.floor(size * max / w)}px ${FONT}`; q.fillText(s, x, y); };
    fit(snap.caption, 0, 355, 46, 860); q.restore();
    q.textAlign = 'center'; q.textBaseline = 'middle'; g = q; outlined2(q, String(R.score), 540, 1082, 160); g = old; q.fillStyle = INK;
    fit((R.score === 1 ? 'point' : 'points') + (R.day ? ` in Daily Chicken #${R.day}` : '') + '. Can you beat me?', 540, 1186, 42, 980);
    q.fillStyle = '#c4202c'; fit($('rank').textContent, 540, 1246, 54, 980); q.fillStyle = INK; fit(shareUrl(0).replace(/^https?:\/\//, '').replace(/\/$/, ''), 540, 1308, 34, 1000, 700);
    return new Promise(ok => c.toBlob(ok, 'image/png'));
  }
  function outlined2(q, s, x, y, size) { q.font = `900 ${size}px ${FONT}`; q.lineJoin = 'round'; q.strokeStyle = INK; q.lineWidth = size * .2; q.strokeText(s, x, y + 8); q.strokeText(s, x, y); q.fillStyle = '#fff'; q.fillText(s, x, y); }
  async function sendPicture() {
    if (!snap) return; const blob = await (pic = pic || makePicture()); if (!blob) return; const url = shareUrl(R.score, R.day);
    const file = typeof File === 'function' ? new File([blob], 'chase-the-chicken.png', { type: 'image/png' }) : null, data = { files: [file], text: `Can you beat me? ${url}` };
    if (file && navigator.canShare && navigator.canShare(data)) { try { await navigator.share(data); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const src = URL.createObjectURL(blob); $('picImg').src = src; $('picSave').href = src; $('picHelp').textContent = desktop ? 'Right-click to copy it, or save it.' : 'Press and hold to save or share it.'; $('picBox').hidden = false;
  }

  /* ---------- the dressing barn ---------- */
  function drawItem(c, i, w, h) {
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); const q = c.getContext('2d'); q.scale(dpr, dpr); const k = h / 58;
    if (i.kind === 'yard') { q.save(); q.scale(w / 230, w / 230); q.translate(-85, 0); const v = 58 * k / (w / 230), s = { b: { t: 60, b: v + 40, l: 20, r: 380 }, mud: [] }; Art.yard(q, 400, v, s, 34, i.id); Art.hay(q, 270, v * .62, Art.THEMES[i.id].snow); Art.ambient(q, 400, v, 34, i.id, 4); q.restore(); }
    else if (i.kind === 'trail') { q.fillStyle = '#a6e07a'; q.fillRect(0, 0, w, h); for (let n = 0; n < 6; n++) Art.puff(q, i.id, w * (.12 + n * .15), h * (.62 - Math.sin(n * 1.1) * .16), .75 - n * .15, 7.5 * k, n); }
    else Art.head(q, i.kind === 'hat' ? { who: Barn.on.who, hat: i.id } : { who: i.id, hat: 'none' }, w / 2 - 1, (['chicken', 'wizard'].includes(i.id) ? 76 : i.kind === 'who' ? 83 : 78) * k, (['chicken', 'wizard'].includes(i.id) ? .72 : i.id === 'alien' ? .92 : i.kind === 'who' ? 1.08 : .88) * k);
  }
  const TABS = [['hat', 'Hats'], ['who', 'Farmers'], ['yard', 'Yards'], ['trail', 'Trails'], ['stats', 'Record']]; let tab = 'hat';
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const fmt = n => n.toLocaleString('en-US');
  function openBarn(go) {
    if (typeof go === 'string') tab = go; const list = $('shedList'), keep = $('wardrobe').hidden || typeof go === 'string' ? 0 : list.scrollTop; $('wardrobe').hidden = false;
    $('shedCount').textContent = `${Barn.earned} of ${Barn.total} unlocked`; $('shedBar').style.width = Barn.earned / Barn.total * 100 + '%';
    const tabs = $('shedTabs'); tabs.textContent = ''; for (const [k, name] of TABS) { const b = el('button', '', name), mine = Barn.ITEMS.filter(i => i.kind === k && i.by); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === tab); b.append(el('small', '', mine.length ? `${mine.filter(Barn.have).length}/${mine.length}` : 'so far')); b.onclick = () => { Sound.play('pop'); openBarn(k); }; tabs.append(b); }
    list.textContent = '';
    if (tab === 'stats') { const s = Barn.stats; for (const [n, v] of [['Best score', Math.max(s.score, best)], ['Most caught in one round', s.most], ['Chickens caught', s.caught], ['Golden chickens', s.gold], ['Bosses beaten', s.boss], ['Sprinters caught', s.sprinter], ['Fakers caught', s.faker], ['Drama queens caught', s.possum], ['Rounds with a ×5 combo', s.combo5], ['Friends beaten', s.wins], ['Dailies played', s.days], ['Longest Daily streak', s.streak], ['Faceplants', s.falls], ['Times flattened', s.bonks], ['Rounds finished', s.rounds]]) { const r = el('div', 'stat', n); r.append(el('b', '', fmt(v))); list.append(r); } }
    for (const i of Barn.ITEMS.filter(i => i.kind === tab)) {
      const ok = Barn.have(i), on = Barn.on[tab] === i.id, r = el('button', 'item' + (ok ? '' : ' locked') + (on ? ' on' : '')), c = el('canvas'), d = el('div'); d.append(el('b', '', i.name), el('p', '', Barn.how(i))); r.append(c, d);
      if (ok) r.append(el('em', '', on ? 'In use' : 'Use')); else { const bar = el('div', 'bar'), fill = el('i'); fill.style.width = Barn.part(i) * 100 + '%'; bar.append(fill, el('span', '', `${fmt(Barn.at(i))} / ${fmt(i.n)}`)); d.append(bar); }
      list.append(r); drawItem(c, i, 72 * scale, 62 * scale);
      r.onclick = () => { if (Barn.wear(i)) { Sound.play('pop'); if (tab === 'yard' && mode === 'title') { theme = i.id; paintYard(); } openBarn(); } else Sound.play('cluck'); };
    }
    list.scrollTop = keep;
  }
  function showUnlock() {
    const i = freshQ.shift(); $('unlock').hidden = !i; if (!i) return;
    $('unlockName').textContent = i.name; $('unlockWear').textContent = i.kind === 'yard' ? 'Play there' : i.kind === 'who' ? 'Be them' : i.kind === 'trail' ? 'Use it' : 'Put it on'; drawItem($('unlockArt'), i, 180 * scale, 150 * scale); Sound.play('gold');
    const at = performance.now(); $('unlockWear').onclick = () => { if (performance.now() - at < 400) return; Barn.wear(i); Sound.play('pop'); showUnlock(); }; $('unlockLater').onclick = () => { if (performance.now() - at > 400) showUnlock(); };
  }
  function toggleMute() { muted = !muted; store.set('muted', muted ? '1' : '0'); showMute(); Sound.unlock(); Sound.mute(muted); }
  function showMute() { const m = $('mute'); m.classList.toggle('muted', muted); m.setAttribute('aria-pressed', muted); m.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound'); }
  const guard = f => () => { if (modeT > .5) f(); }; // ignore a thumb still tapping when the round ends
  $('play').onclick = () => start(); $('again').onclick = guard(() => start()); $('share').onclick = guard(share); $('mute').onclick = e => { toggleMute(); e.currentTarget.blur(); };
  $('pause').onclick = pause; $('resume').onclick = resume; $('quit').onclick = () => { if (R && R.official) { Sound.wake(); Sound.stopMusic(); results(); } else { if (sim.catches || sim.falls) countRound(); if (lv) openMap(); else title(); } };
  $('run').onclick = () => { Sound.unlock(); linkLv ? openMap(LEVELS[linkLv - 1]) : openMap(Run.total ? null : LEVELS[0]); }; $('lvBack').onclick = () => { $('lvCard').hidden = true; }; $('home').onclick = title;
  $('pic').onclick = guard(sendPicture); $('picDone').onclick = () => { $('picBox').hidden = true; }; $('daily').onclick = openDaily; $('introGo').onclick = () => start(linkDay || Daily.today()); $('introWarm').onclick = () => start(); $('introBack').onclick = () => { $('intro').hidden = true; };
  $('barnBtn').onclick = () => openBarn(); $('nextUp').onclick = guard(() => { const i = Barn.next(); openBarn(i ? i.kind : 'hat'); }); $('shedDone').onclick = () => { $('wardrobe').hidden = true; }; $('linkDone').onclick = () => { $('linkBox').hidden = true; };

  /* ---------- heads-up display ---------- */
  const shown = {};
  const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; return true; } return false; };
  function updateHud(reset) {
    if (put('score', lv ? (lv.goal === 'combo' ? `×${Math.max(1, sim.goalN)}/${lv.n}` : `${sim.goalN}/${lv.n}`) : sim.score) && !reset) pulse($('score'), 'plus');
    if (lv) { $('starFill').style.transform = `scaleX(${clamp(sim.timeLeft / sim.limit, 0, 1).toFixed(3)})`; for (const [id, s] of [['has3', lv.three], ['has2', lv.two]]) { const on = !extra && sim.used <= s; if ($(id).classList.contains('lit') !== on) $(id).classList.toggle('lit', on); } }
    const sec = Math.ceil(sim.timeLeft); put('time', sec);
    if (mode === 'play' && sec !== lastSec) { if (sec <= 10 && sec > 0 && sec < lastSec) Sound.play('tick', sec <= 3); lastSec = sec; Sound.setTempo(sec <= 10 ? 1.22 : 1); }
    $('time').parentNode.classList.toggle('low', sec <= 10 && !sim.over);
    const on = (!lv || lv.goal === 'combo') && sim.comboT > 0; $('combo').classList.toggle('show', on);
    if (on) { put('comboText', sim.combo > 1 ? `COMBO ×${sim.combo}` : 'Next is ×2!'); $('comboBar').style.transform = `scaleX(${clamp(sim.comboT / CONFIG.combo.window, 0, 1).toFixed(3)})`; }
    const tg = $('target'); tg.hidden = !beat && !(lv && lv.falls); if (lv && lv.falls) { const n = lv.falls - sim.falls; tg.className = ''; put('target', n > 0 ? `💥 ${n} left` : n === 0 ? '💥 Last chance!' : '💥 Oof'); }
    if (beat) { if (sim.score > beat && !beaten) { beaten = true; tg.className = 'won'; Sound.play('win'); confetti(); text('YOU BEAT ' + beat + '!', W / 2, hud + 90, 32, '#9bea5a', 1.8); } if (reset) tg.className = ''; put('target', beaten ? 'Beaten! Keep going!' : 'Beat ' + beat); }
  }

  /* ---------- loop ---------- */
  let puffN = 0, last = 0, slowFrames = 0, frames = 0;
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) return;
    const real = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; const gap = last ? now - last : 0; last = now;
    if (mode === 'play' && dprCap > 1.75 && gap > 0) { // slow phone: trade a little sharpness for smoothness
      frames++; if (gap > 24) slowFrames++;
      if (frames >= 120) { if (slowFrames > 60) { dprCap = Math.max(1.75, Math.min(dprCap, dpr) - .5); resize(); } frames = slowFrames = 0; }
    }
    modeT += real; t += real;
    if (mode !== 'paused') update(real);
    if (mode !== 'map') render(); if (mode === 'results') hero();
  }
  function update(real) {
    let ts = 1; if (slow > 0) { slow -= real; ts = slow > .2 ? .16 : lerp(1, .16, Math.max(0, slow) / .2); }
    const dt = real * ts;
    if (mode === 'ready') { if (modeT > (retry ? .65 : lv ? 1.5 : 1)) { setMode('play'); Sound.play('go'); Sound.startMusic(lv ? lv.land : Art.THEMES[theme].spooky ? 2 : 0); } }
    if (mode === 'play') readInput(dt);
    if (mode === 'title') bot.drive(sim, dt);
    if (!['ready', 'results', 'map', 'lvDone'].includes(mode)) {
      const n = Math.max(1, Math.ceil(dt * 120)); for (let i = 0; i < n; i++) sim.step(dt / n);
      const ev = sim.events.splice(0); for (const e of ev) handle(e);
    }
    if (mode === 'play') {
      updateHud();
      if (tipT > 0 && (tipT -= real) > 0) setHint(tip); else if (learned) setHint(''); else setHint(desktop ? (moved < 1 ? 'Arrow keys or WASD to run' : !dived ? 'Get close, then SPACE to dive!' : '') : (moved < 1 ? 'Drag anywhere to run' : !dived ? 'Get close, let go, then tap to dive!' : ''));
      if ((clkT -= dt) <= 0) { clkT = rand(1.4, 3); const c = sim.chickens[0]; if (c && c.state !== 'flee') snd(Math.random() < .6 ? 'cluck' : 'clucks'); }
    }
    if (shot && sim.t >= shot.at) takeSnap();
    if (mode === 'ending' && modeT > (lv ? 1.2 : 1.5)) lv ? levelDone() : results();
    if ((mode === 'results' && modeT > 1.5 || mode === 'title' && modeT > .3 || mode === 'lvDone' && modeT > 1.7) && freshQ.length && !modal()) showUnlock();
    if (mode === 'results' && modeT > 1.1 && snap && !pic) pic = makePicture(); // ready before they tap, or the share menu may refuse
    for (const c of sim.chickens) if (c.tag > 0) c.tag -= dt;
    const f = sim.farmer; sq += (0 - sq) * (1 - Math.exp(-11 * dt));
    if ((dustT -= dt) <= 0) {
      dustT = .085; if (f.state === 'run' && Math.hypot(f.vx, f.vy) > 70) f.inMud ? blobs(f.x, f.y, 2, '#6b4226') : Barn.on.trail === 'dust' || sim.attract ? dust(f.x - f.vx * .04, f.y, 1, 26) : add({ k: 'puff', id: Barn.on.trail, i: puffN++, x: f.x - f.vx * .06 + rand(-4, 4), y: f.y - 2 + rand(-3, 3), vy: ['bubbles', 'fire', 'hearts', 'snow'].includes(Barn.on.trail) ? -26 : 0, life: .75, r: rand(5.5, 8) });
      for (const c of sim.chickens) if (c.state === 'flee') { dust(c.x - c.vx * .05, c.y, 1, 20); if (Math.random() < .12) feathers(c.x, c.y, 1, [c.look.body], 50); if (c.gold) add({ k: 'star', x: c.x, y: c.y - 14, vy: -20, life: .5, r: 5, c: '#fff3a8' }); }
    }
    for (const p of fx) {
      p.age += dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d + p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.k === 'flyer') { const u = Math.min(1, p.age / p.life), e = u * u; p.x = lerp(p.x0, 60, e); p.y = lerp(p.y0, topIn + 50, e) - Math.sin(u * Math.PI) * 60; }
    }
    fx = fx.filter(p => p.age < p.life);
    shake *= Math.exp(-8 * real); zoom *= Math.exp(-6 * real); flash = Math.max(0, flash - real * 3);
  }

  /* ---------- drawing ---------- */
  function outlined(s, x, y, size, c, rot = 0, sc = 1) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc); g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const w = g.measureText(s).width; if (w > W - 24) g.scale((W - 24) / w, (W - 24) / w);
    g.strokeStyle = INK; g.lineWidth = size * .3; g.strokeText(s, 0, size * .06); g.strokeText(s, 0, 0); g.fillStyle = c; g.fillText(s, 0, 0); g.restore();
  }
  function drawChicken(c) {
    const f = sim.farmer, sp = Math.hypot(c.vx, c.vy), flee = c.state === 'flee', ta = c.state === 'taunt', al = c.state === 'alert', dead = c.state === 'dead', peep = c.state === 'peek', big = c.boss ? 1.75 : 1, eat = c.state === 'corn' && sp < 5 || c.state === 'peck';
    let squash = 0, z = c.z, lean = 0, peck = 0;
    if (ta) { squash = Math.sin(c.st * 22) * .14; lean = Math.sin(c.st * 11) * .3; z = Math.abs(Math.sin(c.st * 11)) * 7; }
    if (al) { z = Math.sin(Math.min(1, c.st / .18) * Math.PI) * 14; squash = -.14; }
    if (flee) { lean = .16; squash = Math.sin(c.phase * 3.2) * .07; }
    if (c.state === 'stomp') { const u = c.st; squash = u < .42 ? .28 * Math.min(1, u / .3) : -.16; g.save(); g.globalAlpha = .35 + .3 * Math.sin(u * 30); g.strokeStyle = '#ff5148'; g.lineWidth = 4; g.beginPath(); g.ellipse(c.x, c.y, CONFIG.boss.stompRange, CONFIG.boss.stompRange * .72, 0, 0, TAU); g.stroke(); g.restore(); }
    if (peep) squash = .3 - Math.min(.25, c.st * .5);
    if (c.state === 'fake') { lean = -.3; squash = .2; }
    if (c.state === 'look' && c.st < .2) squash = .22 * (1 - c.st / .2);
    if (eat) { const k = Math.sin(c.st * 7 + c.level); peck = k > .1 ? Math.min(1, (k - .1) * 2) : 0; }
    // breathe in to fit through a fence gap
    let narrow = 1; for (const q of sim.gaps) if (dist(q, c) < 16) narrow = q.hor ? .72 : 1;
    g.save(); if (c.inv > 0 && Math.sin(t * 45) > .3) g.globalAlpha = .55; if (c.type === 'ghost') g.globalAlpha = .1 + .75 * c.fade; if (narrow !== 1) { g.translate(c.x, 0); g.scale(narrow, 1); g.translate(-c.x, 0); }
    Art.chicken(g, c.x, c.y, { face: c.face, look: c.look, phase: c.phase, run: clamp(sp / 90, 0, 1), t: t + c.level, z, squash, lean, peck, scale: c.gold ? 1.08 : big, dead, dizzy: dead, panic: peep ? .5 : flee || al ? Math.max(.35, c.panic) : 0, smug: !flee && !al && !peep && c.state !== 'tired', tired: c.state === 'tired', flap: c.z > 2 ? Math.abs(Math.sin(t * 34)) : flee ? Math.abs(Math.sin(t * 30)) * (.35 + c.panic * .6) : ta ? .5 + Math.sin(c.st * 22) * .5 : al ? 1 : 0, open: ta ? .5 + Math.sin(c.st * 30) * .5 : flee ? .8 * c.panic : al ? 1 : 0 });
    g.restore();
    if (al) outlined('!', c.x, c.y - 62 * big, 30, '#ff5148'); if (peep) outlined('?', c.x, c.y - 58, 30, '#9bea5a');
    if (c.boss && c.state !== 'enter') for (let i = 0, n = sim.level ? sim.level.n : CONFIG.boss.hits, gap = Math.min(17, 110 / n); i < n; i++) { const x = c.x + (i - (n - 1) / 2) * gap, y = c.y - 90 - z; Art.star(g, x, y, 10.5, INK); Art.star(g, x, y, 7, i < c.hp ? '#ff5148' : '#8b7a80'); }
    if (c.tag > 0) { if (mode === 'play') outlined(c.look.name, clamp(c.x, 76, W - 76), Math.max(hud + 46, c.y - 54 * big - c.z - (c.boss ? 20 : 0)), 15, '#fff'); }
  }
  function bubble(c) {
    if (!(c.sayT > 0) || !c.say) return; g.save(); g.font = `900 16px ${FONT}`; const w = g.measureText(c.say).width + 22, x = clamp(c.x, w / 2 + 8, W - w / 2 - 8), below = c.y - 86 < hud, y = below ? c.y + 32 : c.y - 70;
    const k = Math.min(1, (1.3 - Math.min(1.2, c.sayT)) * 9); g.translate(x, y); g.scale(k, k); g.translate(-x, -y);
    g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round';
    const tail = () => { const d = below ? -1 : 1; g.beginPath(); g.moveTo(clamp(c.x, x - w / 2 + 12, x + w / 2 - 12) - 6, y + d * 10); g.lineTo(c.x + 2, y + d * 23); g.lineTo(clamp(c.x, x - w / 2 + 12, x + w / 2 - 12) + 7, y + d * 10); };
    tail(); g.stroke(); Art.rr(g, x - w / 2, y - 14, w, 28, 13); g.stroke(); g.fill(); tail(); g.fill();
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.say, x, y + 1); g.restore();
  }
  function drawFarmer() {
    const f = sim.farmer, sp = Math.hypot(f.vx, f.vy); let near = 0; for (const c of sim.chickens) if (c.state !== 'enter') near = Math.max(near, clamp(1.35 - dist(c, f) / 80, 0, 1));
    if (f.safe > 0 && Math.sin(t * 40) > .4) g.globalAlpha = .5; if (f.frozen) { Art.farmer(g, f.x, f.y, { state: 'run', st: 0, ang: 0, face: f.face, phase: 0, outfit: Barn.on, run: .7, squash: 0, t: 0, reach: 1 }); Art.iceCube(g, f.x, f.y); g.globalAlpha = 1; return; }
    Art.farmer(g, f.x, f.y, { state: f.state, st: f.st, ang: f.ang, face: f.face, phase: f.phase, outfit: Barn.on, run: clamp(sp / 130, 0, 1), squash: sq, t, reach: near, cheer: f.cheer > 0 || (mode === 'ending' && sim.score > 5 && f.state === 'run'), back: f.vy < -60 && Math.abs(f.vx) < Math.abs(f.vy) * 1.3 && !f.cheer });
    g.globalAlpha = 1;
  }
  function drawFx(p) {
    const u = p.age / p.life;
    if (p.k === 'puff') { g.globalAlpha = Math.min(1, (1 - u) * 2.5); Art.puff(g, p.id, p.x, p.y, u, p.r, p.i); }
    else if (p.k === 'dust') { g.globalAlpha = (1 - u) * .75; Art.ell(g, p.c, p.x, p.y, p.r * (.6 + u), p.r * (.6 + u) * .85); }
    else if (p.k === 'blob') { Art.ell(g, p.c, p.x, p.y, p.r, p.r); }
    else if (p.k === 'feather') {
      g.save(); g.globalAlpha = u > .7 ? (1 - u) / .3 : 1; g.translate(p.x + Math.sin(p.age * 5 + p.w) * 7, p.y); g.rotate(p.rot); g.fillStyle = p.c; g.strokeStyle = INK; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(-p.r, 0); g.quadraticCurveTo(-p.r * .2, -p.r * .75, p.r, 0); g.quadraticCurveTo(-p.r * .2, p.r * .75, -p.r, 0); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-p.r * 1.35, 0); g.lineTo(p.r * .4, 0); g.stroke(); g.restore();
    } else if (p.k === 'star') { g.globalAlpha = 1; Art.star(g, p.x, p.y, p.r * (1 - u) + 2.4, INK, p.rot); Art.star(g, p.x, p.y, p.r * (1 - u), p.c, p.rot); }
    else if (p.k === 'conf') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.c; g.fillRect(-p.r, -p.r * .5 * Math.cos(p.age * 9), p.r * 2, p.r * Math.cos(p.age * 9)); g.restore(); }
    else if (p.k === 'text') { g.globalAlpha = u > .75 ? (1 - u) * 4 : 1; const k = p.age < .12 ? lerp(.3, 1.25, p.age / .12) : p.age < .2 ? lerp(1.25, 1, (p.age - .12) / .08) : 1; outlined(p.s, p.x, p.y, p.size, p.c, p.rot, k); }
    else if (p.k === 'flyer') Art.chicken(g, p.x, p.y, { face: p.face, look: p.look, t, z: 0, spin: p.age * 13, scale: (1 - u * .45) * p.big, dizzy: true, flap: Math.abs(Math.sin(t * 30)), open: 1, noShadow: true });
    g.globalAlpha = 1;
  }
  let cloud = null;
  function clouds() { // soft shadows sliding over the grass
    if (!cloud) { cloud = document.createElement('canvas'); cloud.width = 130; cloud.height = 80; const q = cloud.getContext('2d'); for (const [x, y, r] of [[40, 44, 34], [72, 36, 34], [96, 48, 28]]) { const a = q.createRadialGradient(x, y, 2, x, y, r); a.addColorStop(0, 'rgba(25,50,60,.13)'); a.addColorStop(1, 'rgba(25,50,60,0)'); q.fillStyle = a; q.fillRect(0, 0, 130, 80); } }
    for (let i = 0; i < 2; i++) { const x = (t * 9 + i * 380) % (W + 340) - 320, y = hud + 60 + i * H * .42; g.save(); g.beginPath(); g.rect(0, hud + 3, W, H); g.clip(); g.drawImage(cloud, x, y, 320, 190); g.restore(); }
  }
  function world(still) { // everything that moves, back to front
    if (!Art.THEMES[theme].night) clouds(); for (const i of sim.ice) if (i.born) Art.ice(g, i.x, i.y, i.rx * Math.min(1, (sim.t - i.born) * 5), i.ry * Math.min(1, (sim.t - i.born) * 5));
    const list = []; for (const s of sim.solids) list.push([s.y, s]); for (const c of sim.chickens) list.push([c.y, c]);
    if (sim.corn) list.push([sim.corn.y - 6, sim.corn]); if (sim.rooster) list.push([sim.rooster.y, sim.rooster]); list.push([sim.farmer.y, sim.farmer]);
    for (const s of sim.stalks) for (let y = s.y - s.hh + 8; y <= s.y + s.hh + 2; y += 15) list.push([y, { row: s, y }]);
    for (const o of sim.balls) list.push([o.y, { ball: o }]);
    list.sort((a, b) => a[0] - b[0]);
    for (const [, e] of list) {
      if (e.row) { const s = e.row; let sway = Math.sin(t * 1.6 + e.y) * .6; for (const c of [sim.farmer, ...sim.chickens]) if (Math.abs(c.y - e.y) < 17 && Math.abs(c.x - s.x) < s.hw + 8 && Math.hypot(c.vx, c.vy) > 25) sway = Math.sin(t * 38) * 2; sprites.get(s).draw(g, s.x - s.hw + sway, e.y); }
      else if (e.ball) Art.snowball(g, e.ball.x, e.ball.y, t);
      else if (e.hw) sprites.get(e).draw(g, e.x, e.y); else if (e === sim.farmer) drawFarmer(); else if (e === sim.corn) Art.corn(g, e, t);
      else if (e === sim.rooster) { const ch = e.state === 'chase', w = e.state === 'warn'; Art.rooster(g, e.x, e.y, { face: e.face, phase: e.phase, run: ch ? 1 : 0, z: e.z + (e.state === 'gloat' ? Math.abs(Math.sin(t * 12)) * 8 : 0), t, squash: w ? Math.sin(t * 40) * .06 : Math.sin(e.phase * 2.8) * .05, flap: e.z > 2 ? Math.abs(Math.sin(t * 32)) : w || ch ? .5 + Math.sin(t * 26) * .4 : 0, open: w ? 1 : ch ? .5 + Math.sin(t * 20) * .5 : 0, mad: ch || w }); }
      else drawChicken(e);
    }
    for (const p of fx) if (p.k !== 'text') drawFx(p);
    if (sim.level && sim.level.dark) darkness();
    for (const c of sim.chickens) if (!c.hid) bubble(c);
    for (const p of fx) if (p.k === 'text') drawFx(p);
    if (!still) Art.ambient(g, W, H, hud, theme, t);
  }
  function darkness() { // a lantern round the farmer, eyes everywhere else, and the odd flash of lightning
    const f = sim.farmer, r = CONFIG.lantern + Math.sin(t * 7) * 2, z = t % 9, bolt = z < .12 || (z > .22 && z < .42) ? .3 : 1, m = g.createRadialGradient(f.x, f.y - 22, r * .5, f.x, f.y - 22, r * 1.25), done = sim.over ? .4 : 1;
    m.addColorStop(0, 'rgba(12,6,36,0)'); m.addColorStop(1, `rgba(12,6,36,${.88 * bolt * done})`); g.fillStyle = m; g.fillRect(-20, hud + 3, W + 40, H);
    const eye = (e, h, c, s) => { if (Math.sin(t * 1.9 + h) > .97) return; const x = e.x + e.face * 9, y = e.y - h - (e.z || 0); for (const o of [-3.4, 3.4]) { Art.ell(g, c, x + o * s, y, 2.7 * s, 3.3 * s); Art.ell(g, INK, x + o * s + e.face, y, 1.1 * s, 1.5 * s); } };
    for (const c of sim.chickens) { const far = clamp((dist(c, f) - r * .62) / 40, 0, 1); if (c.gold) { const q = g.createRadialGradient(c.x, c.y - 18, 2, c.x, c.y - 18, 46); q.addColorStop(0, 'rgba(255,225,90,.65)'); q.addColorStop(1, 'rgba(255,225,90,0)'); g.fillStyle = q; g.fillRect(c.x - 46, c.y - 64, 92, 92); } const a = Math.max(far, c.type === 'ghost' ? 1 - c.fade : 0, c.hid ? .9 : 0); if (a > .05 && c.state !== 'dead') { g.globalAlpha = a; eye(c, c.boss ? 52 : 30, c.boss ? '#ff5148' : c.type === 'ghost' ? '#9fffe0' : '#fff3a8', c.boss ? 1.6 : 1); g.globalAlpha = 1; } }
    if (sim.rooster && dist(sim.rooster, f) > r * .6) eye(sim.rooster, 42, '#ff5148', 1.3);
  }
  function render() {
    const k = scale * dpr; g.setTransform(1, 0, 0, 1, 0, 0);
    let ox = 0, oy = 0; if (shake > .2 && mode !== 'paused') { ox = Math.sin(t * 91) * shake * k; oy = Math.cos(t * 77) * shake * k; }
    const z = 1 + zoom * .075 + (shake > .2 ? shake * .0022 : 0);
    g.fillStyle = '#7cc142'; if (ox || oy) g.fillRect(0, 0, cv.width, cv.height);
    // zoom towards the catch, but never show past the edge of the yard
    const px = zx * k, py = zy * k; g.setTransform(z, 0, 0, z, px * (1 - z) + ox, py * (1 - z) + oy); g.drawImage(bg, 0, 0); g.transform(k, 0, 0, k, 0, 0); world(false);
    g.setTransform(k, 0, 0, k, 0, 0);
    if (flash > 0) { g.fillStyle = `rgba(255,255,230,${flash * .55})`; g.fillRect(0, 0, W, H); }
    if (stick && stick.far > 7 && mode === 'play') { g.globalAlpha = .34; Art.ell(g, '#fff', stick.ox, stick.oy, 44, 44); g.globalAlpha = .75; Art.ell(g, '#fff', stick.x, stick.y, 19, 19); g.globalAlpha = 1; }
    if (mode === 'ready') { const go = modeT > .62, u = go ? (modeT - .62) / .15 : modeT / .15, s = u < 1 ? lerp(1.9, 1, u) : 1; outlined(go ? 'GO!' : 'READY?', W / 2, H * .46, go ? 88 : 62, go ? '#9bea5a' : '#fff', -.05, s); if (lv && !go) outlined(goalText(lv) + '!', W / 2, H * .46 + 58, 25, '#ffd23e'); if (beat && !go) outlined('Score to beat: ' + beat, W / 2, H * .46 + 58, 24, '#ffd23e'); }
    if (mode === 'ending') outlined(!lv ? "TIME'S UP!" : sim.won ? 'LEVEL CLEAR!' : sim.why === 'falls' ? 'TOO MUCH DIRT!' : "TIME'S UP!", W / 2, H * .44, 58, lv && sim.won ? '#9bea5a' : '#ffd23e', -.05, modeT < .15 ? lerp(2, 1, modeT / .15) : 1);
  }
  function hero() { // the little scene on the results card
    const h = $('hero'), r = h.clientWidth, k = r / 400 * dpr, w = Math.round(r * dpr), hh = Math.round(h.clientHeight * dpr); if (!w) return; if (h.width !== w || h.height !== hh) { h.width = w; h.height = hh; }
    const q = h.getContext('2d'), HH = hh / k; if (snap) { const key = w + 'x' + hh; if (heroKey !== key) { heroKey = key; q.setTransform(1, 0, 0, 1, 0, 0); drawSnap(q, 0, 0, w, hh, stage.classList.contains('short') ? 398 : 380); } tally(); return; }
    q.setTransform(k, 0, 0, k, 0, 0); q.fillStyle = '#8fdcff'; q.fillRect(0, 0, 400, HH);
    q.save(); q.translate(200, HH * .95); q.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 12; i++) { q.rotate(TAU / 12); q.beginPath(); q.moveTo(0, 0); const a = t * .25; q.lineTo(Math.cos(a) * 300, Math.sin(a) * 300); q.lineTo(Math.cos(a + .26) * 300, Math.sin(a + .26) * 300); q.fill(); } q.restore();
    q.fillStyle = '#86cf4a'; q.fillRect(0, HH - 32, 400, 40); const y = HH - 15, L = CHICKENS.classic[2], good = R.score >= 6 && (!beat || R.score >= beat);
    if (good) { Art.farmer(q, 200, y, { outfit: Barn.on, state: 'run', st: 0, ang: 0, face: 1, phase: t * 3, run: 0, squash: Math.sin(t * 9) * .04, t, reach: 0, cheer: 1 }); Art.chicken(q, 200, y - 58 - Math.sin(t * 22) * 2, { face: 1, look: L, t, z: 0, noShadow: true, tired: true, flap: .2, run: .4, phase: t * 6 }); Art.chicken(q, 96, y + 2, { face: 1, look: CHICKENS.classic[1], t: t + 1, z: 0, panic: 1, flap: Math.abs(Math.sin(t * 20)) * .6, open: 1 }); Art.chicken(q, 306, y + 2, { face: -1, look: CHICKENS.classic[0], t: t + 2, z: 0, panic: .9, open: .4 }); }
    else { Art.farmer(q, 180, y - 4, { outfit: Barn.on, state: 'down', st: 1, ang: .1, face: 1, phase: 0, run: 0, squash: 0, t, reach: 0 }); Art.chicken(q, 174, y - 20 - Math.abs(Math.sin(t * 8)) * 7, { face: 1, look: L, t, z: 0, noShadow: true, smug: true, squash: Math.sin(t * 16) * .1, lean: Math.sin(t * 8) * .2, flap: .5 + Math.sin(t * 16) * .5, open: .5 + Math.sin(t * 22) * .5 }); }
    tally();
  }
  function tally() {
    const n = $('finalScore'), v = Math.round(R.score * clamp((modeT - .25) / .7, 0, 1)); if (n.textContent !== String(v)) n.textContent = v;
  }

  /* ---------- go ---------- */
  $('logo').innerHTML = Logo.svg(); $('how').textContent = desktop ? 'Arrows or WASD to run. Space to dive.' : 'Drag to run. Let go and tap to dive.';
  if (linkBeat) document.title = `Can you beat ${linkBeat}? Chase the Chicken`;
  showMute(); Sound.mute(muted); addEventListener('resize', resize); freshQ = Barn.settle(); resize(); title(); requestAnimationFrame(frame);
})();
