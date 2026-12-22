/* The rules of the yard: farmer, chickens, rooster, obstacles. No drawing here. */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

/* Same seed in, same numbers out: this is what makes the Daily Chicken the same for everyone. */
const seeded = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// The outfit gives the personality away: headband = sprinter, mask = faker, top hat = drama queen.
const CHICKENS = {
  classic: [
    { name: 'Nugget', body: '#fffaf0', wing: '#f0e2cc', tail: '#e9d8bd', hat: null },
    { name: 'Henrietta', body: '#c9743a', wing: '#a4562a', tail: '#7c3c22', hat: null },
    { name: 'Mother Clucker', body: '#ffd9e4', wing: '#f7b2c8', tail: '#e88aaa', hat: 'shades' },
    { name: 'Hen Solo', body: '#8a8fa8', wing: '#6d7290', tail: '#4a4e6b', hat: 'shades' },
    { name: 'Chick Jagger', body: '#f3e3a8', wing: '#dcc375', tail: '#9d59c4', hat: 'mohawk' },
    { name: 'Attila the Hen', body: '#b5533c', wing: '#8f3b2b', tail: '#5e241d', hat: 'helmet' },
  ],
  sprinter: [
    { name: 'Cluck Norris', body: '#fffaf0', wing: '#f0e2cc', tail: '#3b3a4a', hat: 'headband' },
    { name: 'Quick Nugget', body: '#ffb648', wing: '#e8912c', tail: '#c8501e', hat: 'headband' },
    { name: 'Eggspresso', body: '#8a5a3c', wing: '#6d432b', tail: '#fffaf0', hat: 'headband' },
  ],
  faker: [
    { name: 'Bandit', body: '#a8b8a0', wing: '#869a7e', tail: '#5b6e56', hat: 'mask' },
    { name: 'The Eggsecutioner', body: '#6c6478', wing: '#57505f', tail: '#a12b2b', hat: 'mask' },
    { name: 'Hen-dini', body: '#fffaf0', wing: '#d9cdf2', tail: '#6b4fb3', hat: 'mask' },
  ],
  possum: [
    { name: 'Yolko Ono', body: '#6b6480', wing: '#7f7896', tail: '#3c364c', hat: 'tophat' },
    { name: 'Eggs Benedict', body: '#fffaf0', wing: '#ffe08a', tail: '#f4b93c', hat: 'tophat' },
    { name: 'Romeo & Chooliet', body: '#ffd9e4', wing: '#f7b2c8', tail: '#c04f7c', hat: 'tophat' },
  ],
  thrower: [
    { name: 'Snow Peck', body: '#fffaf0', wing: '#dbe6f2', tail: '#8fb4d9', hat: 'scarf' }, { name: 'Chilly Con Carne', body: '#a9c4de', wing: '#86a7c8', tail: '#54779c', hat: 'scarf' }, { name: 'Eggs-kimo Pie', body: '#8a5a3c', wing: '#6d432b', tail: '#fffaf0', hat: 'scarf' },
  ],
  ghost: [{ name: 'Boo-k Boo-k', body: '#e6f4ff', wing: '#c4dcf5', tail: '#b3cdf0', hat: null }, { name: 'Poultrygeist', body: '#dcffe9', wing: '#b5e8cb', tail: '#9bd9b8', hat: null }],
  bertha: [{ name: 'BIG BERTHA', body: '#fffaf0', wing: '#ffd9a8', tail: '#e0483e', hat: 'helmet' }],
  yeti: [{ name: 'THE ABOMINABLE HEN', body: '#e8f4ff', wing: '#bcd8f2', tail: '#7fb0de', hat: 'scarf' }],
  count: [{ name: 'COUNT CLUCKULA', body: '#5d5470', wing: '#8d1f38', tail: '#2c2438', hat: 'fangs' }],
  boss: [
    { name: 'BIG BERTHA', body: '#fffaf0', wing: '#ffd9a8', tail: '#e0483e', hat: 'helmet' },
    { name: 'HENZILLA', body: '#8fce7a', wing: '#6bb356', tail: '#3c7a3a', hat: 'mohawk' },
    { name: 'THE GODFEATHER', body: '#7d7890', wing: '#655f7a', tail: '#2f2a3b', hat: 'tophat' },
  ],
};
const TIPS = { sprinter: 'Fast! Wait till she puffs', faker: 'Dodges dives! Run her down', possum: 'Plays dead! Stop, wait for the peek', thrower: 'Throws snowballs! Dive under them', ghost: 'Fades away! Follow the eyes' };
const TAUNTS = ['Too slow!', 'Bawk-LOL', 'Nice dirt nap!', 'Is that all?', 'Buh-BYE!', 'Egg-barrassing!', 'Missed me!', 'Cluck off!', 'Tasty mud?', 'Ha. Ha. HA.', 'My eggs run faster!'];

/* Layouts use 0..1 positions inside the yard; each is randomly mirrored. */
const LAYOUTS = [
  { hay: [[.80, .19], [.20, .70]], fences: [[.24, .44, .76, .44, [.5]]], mud: [[.24, .24, 46, 25], [.74, .68, 50, 27]] },
  { hay: [[.5, .30], [.18, .52], [.80, .74]], fences: [[.55, .53, .97, .53, [.74]]], mud: [[.30, .76, 52, 27]] },
  { hay: [[.22, .26], [.76, .58]], fences: [[.62, .10, .62, .38, [.24]], [.14, .60, .50, .60, [.32]]], mud: [[.50, .47, 48, 24]] },
  { hay: [[.5, .50], [.84, .24]], fences: [[.10, .33, .48, .33, [.29]], [.54, .70, .90, .70, [.72]]], mud: [[.22, .60, 48, 27]] },
];
const GAP = 28;

class Sim {
  constructor(bounds, opts = {}) {
    this.b = bounds;                 // {l,r,t,b}: where feet can go
    this.attract = !!opts.attract;
    // The set-up uses `rng`. Everything the chickens decide on the fly stays random.
    this.level = opts.level || null; this.won = false; this.goalN = 0; this.used = 0; this.balls = [];
    this.seed = opts.seed; const rng = this.rng = opts.seed ? seeded(opts.seed) : Math.random; this.spawns = 0;
    this.falls = 0; this.bonks = 0; this.types = {}; this.golds = 0; this.bosses = 0; this.log = '';
    const kindsOf = ['sprinter', 'faker', 'possum'].map(k => [rng(), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
    this.lineup = ['classic', ...kindsOf, 'classic'];
    for (let i = 0; i < 95; i++) this.lineup.push(['classic', 'sprinter', 'faker', 'possum'][Math.floor(rng() * 4)]);
    this.lookAt = Math.floor(rng() * 6);
    this.events = [];
    this.t = 0;
    this.timeLeft = CONFIG.round.seconds;
    this.score = 0; this.catches = 0; this.bestCombo = 1;
    this.combo = 0; this.comboT = 0;
    this.over = false;
    this.input = { x: 0, y: 0 };
    this.buildYard();
    this.farmer = { x: lerp(bounds.l, bounds.r, .5), y: lerp(bounds.t, bounds.b, .87), vx: 0, vy: 0, r: 16, state: 'run', st: 0, face: 1, ang: -Math.PI / 2, phase: 0, safe: 0, inMud: false };
    this.chickens = [];
    this.rooster = null; this.corn = null;
    this.spawnT = 0;
    this.spawn(false, { x: lerp(bounds.l, bounds.r, .5), y: lerp(bounds.t, bounds.b, .2) });
    if (this.level) { this.plan = []; this.startLevel(opts.extra || 0); return; }
    // Every full round gets one of each surprise, in a random order.
    const kinds = ['corn', 'gold', 'rooster'].map(k => [rng(), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
    this.plan = kinds.map((k, i) => ({ k, t: 11 + i * 16 - 2 + rng() * 5 }));
    this.plan.push({ k: rng() < .5 ? 'corn' : 'gold', t: 58 + rng() * 6 });
  }
  startLevel(extra) {
    const v = this.level; this.timeLeft = v.time + extra; this.limit = this.timeLeft; this.chickens = []; this.regular = 0; this.lineup = v.birds; this.slots = [];
    const first = v.boss ? 1 : 0;
    if (v.boss) this.spawn(false, { x: lerp(this.b.l, this.b.r, .5), y: lerp(this.b.t, this.b.b, .22) }, v.boss);
    for (let i = 0; i < v.flock; i++) { const k = v.flock + first, n = i + first, u = k === 1 ? .5 : lerp(.2, .8, n / (k - 1)); this.spawn(false, this.clear(lerp(this.b.l, this.b.r, u), lerp(this.b.t, this.b.b, .2 + (n % 2) * .16))); }
    for (const c of this.chickens) { c.x = c.from.x = c.to.x; c.y = c.from.y = c.to.y; c.state = 'peck'; c.st = Math.random() * .6; }
    if (v.golds) this.goldT = 1.2;
    if (v.rooster) this.roosterT = 3;
  }
  clear(x, y) { for (let i = 0; i < 30 && this.clearance(x, y, 18) < 0; i++) { x = clamp(x + rand(-34, 34), this.b.l + 24, this.b.r - 24); y = clamp(y + rand(-34, 34), this.b.t + 24, this.b.b - 24); } return { x, y }; }
  onIce(e) { return this.allIce || this.ice.some(m => ((e.x - m.x) / m.rx) ** 2 + ((e.y - m.y) / m.ry) ** 2 < 1); }
  inCorn(e) { return this.stalks.some(k => Math.abs(e.x - k.x) < k.hw && Math.abs(e.y - k.y) < k.hh); }
  /* Level goals. Progress is whatever the goal counts: catches, one kind of catch, boss hits or combo size. */
  progress(kind) { const v = this.level; if (!v || this.over) return; if (v.goal === 'combo') this.goalN = Math.max(this.goalN, this.combo); else if (v.goal === 'any' || v.goal === kind) this.goalN++; else return; this.emit('goal'); if (this.goalN >= v.n) this.finish(true); }
  finish(won, why) { if (this.over) return; this.over = true; this.won = won; this.why = why; this.emit('over', { won }); }
  emit(type, d) { if (this.events.length < 200) this.events.push(Object.assign({ type }, d)); }

  buildYard() {
    const b = this.b, w = b.r - b.l, h = b.b - b.t, L = this.level ? Object.assign({ hay: [], fences: [], mud: [] }, this.level.yard) : LAYOUTS[Math.floor(this.rng() * LAYOUTS.length)], mx = this.level ? false : this.rng() < .5;
    const X = u => b.l + (mx ? 1 - u : u) * w, Y = v => b.t + v * h;
    this.solids = []; this.hay = []; this.fences = []; this.gaps = []; this.mud = [];
    for (const [u, v] of L.hay) {
      const s = { kind: 'hay', x: X(u), y: Y(v), hw: 29, hh: 14 };
      this.hay.push(s); this.solids.push(s);
    }
    for (const [u1, v1, u2, v2, gaps] of L.fences) {
      const hor = v1 === v2;
      let a = hor ? Math.min(X(u1), X(u2)) : Y(v1), z = hor ? Math.max(X(u1), X(u2)) : Y(v2);
      const c = hor ? Y(v1) : X(u1);
      for (const g of gaps.map(g => hor ? X(g) : Y(g)).sort((p, q) => p - q).concat([null])) {
        const end = g === null ? z : g - GAP / 2;
        const s = hor ? { kind: 'fence', hor, x: (a + end) / 2, y: c, hw: (end - a) / 2, hh: 4 }
                      : { kind: 'fence', hor, x: c, y: (a + end) / 2, hw: 4, hh: (end - a) / 2 };
        this.fences.push(s); this.solids.push(s);
        if (g !== null) { this.gaps.push(hor ? { x: g, y: c, hor } : { x: c, y: g, hor }); a = g + GAP / 2; }
      }
    }
    this.ice = (L.ice || []).map(([u, v, rx, ry]) => ({ x: X(u), y: Y(v), rx, ry })); this.allIce = !!L.allIce;
    this.stalks = (L.corn || []).map(([u, v, hw, hh]) => ({ x: X(u), y: Y(v), hw, hh }));
    for (const [u, v, rx, ry] of L.mud) this.mud.push({ x: X(u), y: Y(v), rx, ry });
  }

  clearance(x, y, r) {
    const b = this.b;
    let d = Math.min(x - b.l, b.r - x, y - b.t, b.b - y);
    for (const s of this.solids) {
      const dx = Math.max(Math.abs(x - s.x) - s.hw, 0), dy = Math.max(Math.abs(y - s.y) - s.hh, 0);
      d = Math.min(d, Math.hypot(dx, dy));
    }
    return d - r;
  }
  collide(e) {
    const b = this.b; let hit = false;
    for (const s of this.solids) {
      const cx = clamp(e.x, s.x - s.hw, s.x + s.hw), cy = clamp(e.y, s.y - s.hh, s.y + s.hh);
      let dx = e.x - cx, dy = e.y - cy, d = Math.hypot(dx, dy);
      if (d >= e.r) continue;
      hit = true;
      if (d < 1e-4) { // centre is inside: leave by the nearest side
        const px = s.hw - Math.abs(e.x - s.x), py = s.hh - Math.abs(e.y - s.y);
        if (px < py) e.x = s.x + (e.x < s.x ? -1 : 1) * (s.hw + e.r); else e.y = s.y + (e.y < s.y ? -1 : 1) * (s.hh + e.r);
      } else { e.x = cx + dx / d * e.r; e.y = cy + dy / d * e.r; }
    }
    const x = clamp(e.x, b.l + e.r, b.r - e.r), y = clamp(e.y, b.t + e.r, b.b - e.r);
    if (x !== e.x || y !== e.y) hit = true;
    e.x = x; e.y = y;
    return hit;
  }
  muddy(e) { return this.mud.some(m => ((e.x - m.x) / m.rx) ** 2 + ((e.y - m.y) / m.ry) ** 2 < 1); }
  openSpot(minD, r = 16) {
    const b = this.b, rng = this.seed ? seeded(this.seed + ++this.spawns * 7919) : Math.random, rand = (a, z) => a + rng() * (z - a); let best = null, bs = -1e9;
    for (let i = 0; i < 40; i++) {
      const p = { x: rand(b.l + 30, b.r - 30), y: rand(b.t + 30, b.b - 30) };
      const c = this.clearance(p.x, p.y, r); if (c < 6 || this.muddy(p)) continue;
      const d = dist(p, this.farmer), s = (d > minD ? 100 : d - minD) + rand(0, 40);
      if (s > bs) { bs = s; best = p; }
    }
    return best || { x: (b.l + b.r) / 2, y: b.t + 40 };
  }

  spawn(gold, at, bossId) {
    const lv = this.catches, regular = this.regular || 0; let type = 'classic';
    if (!gold) { // a boss after every tenth catch, otherwise the next bird in the line-up
      if (bossId) type = 'boss'; else if (this.bossDue && !this.attract && !this.level) { type = 'boss'; this.bossDue = false; } else { type = this.lineup[regular % this.lineup.length]; this.regular = regular + 1;
        const v = this.level; if (v && CHICKENS[v.goal] && v.goal !== 'boss' && !this.chickens.some(c => c.type === v.goal)) type = v.goal; } // never leave a level without a bird that counts
    }
    const k = CONFIG.chicken, to = at || this.openSpot(210);
    const side = to.x < (this.b.l + this.b.r) / 2 ? this.b.l - 45 : this.b.r + 45;
    const look = gold ? { name: 'GOLDEN CHICKEN', body: '#ffd23e', wing: '#f5a800', tail: '#ff9d00', hat: 'crown' }
      : bossId ? CHICKENS[bossId][0] : this.nextLook(type, regular);
    const pace = this.level ? this.level.pace : 1;
    const T = CONFIG.types[type] || CONFIG.types.classic, boss = type === 'boss';
    const c = {
      gold, look, type, boss, kind: bossId || type, hp: bossId ? this.level.n : boss ? CONFIG.boss.hits : 1, throwCd: rand(1.4, 2.6), fade: 1, ghostT: rand(0, 2), inv: 0, stompCd: 2.4, deadCd: 0, still: 0, turn: T.turn, tiredTime: k.tiredTime * T.tired, tiredFactor: k.tiredFactor * T.tiredFactor, r: boss ? 16 : 10, vx: 0, vy: 0, face: side < 0 ? 1 : -1, ang: rand(0, TAU), want: 0, phase: 0, z: 0,
      state: 'enter', st: 0, from: { x: side, y: to.y - 20 }, to, x: side, y: to.y - 20,
      speed: k.speed * Math.min(k.maxSpeedUp, 1 + lv * k.speedPerCatch) * (gold ? CONFIG.golden.speedFactor : boss ? CONFIG.boss.speed : (CONFIG[type] || T).speed) * pace,
      stamMax: Math.min(k.maxStamina, k.stamina + lv * k.staminaPerCatch) * T.stamina,
      dodge: boss ? 0 : T.dodge !== undefined ? T.dodge : Math.min(k.maxDodge, k.dodge + lv * k.dodgePerCatch),
      fake: boss ? 0 : T.fake !== undefined ? T.fake : Math.min(k.maxFake, k.fake + lv * k.fakePerCatch),
      notice: (k.noticeRange + Math.min(34, lv * 3)) * T.notice, level: lv,
      zig: Math.random() < .5 ? 1 : -1, zigT: 0, think: 0, fakeCd: 1, burst: 0, life: gold ? CONFIG.golden.stays : 1e9,
      say: null, sayT: 0, stuck: 0, lx: 0, ly: 0, clk: 0, panic: 0,
    };
    c.stam = c.stamMax;
    if (this.catches === 0 && !gold && at) { c.x = c.from.x = to.x; c.y = c.from.y = to.y; c.state = 'peck'; }
    this.chickens.push(c);
    this.emit(boss ? 'boss' : 'spawn', { c });
    return c;
  }
  nextLook(type, n) { const a = CHICKENS[type]; return type === 'classic' && n === 0 ? a[0] : a[(this.lookAt + n) % a.length]; }
  say(c, text, t = 1.1) { c.say = text; c.sayT = t; }

  /* Look in 24 directions and take the best one. Walls, corners, hay and the
     farmer's next position all count, so a chicken never parks in a corner. */
  steer(e, o) {
    const f = this.farmer, b = this.b, N = 24;
    let best = e.want, bs = -1e9;
    const fx = f.x + f.vx * .22, fy = f.y + f.vy * .22;
    const away = Math.atan2(e.y - fy, e.x - fx), fd = Math.hypot(e.x - fx, e.y - fy);
    let gap = null, corn = null;
    if (o.flee && this.stalks.length && e.type !== 'ghost' && fd > 60 && !this.inCorn(e)) { const k = this.stalks.reduce((a, b) => dist(a, e) < dist(b, e) ? a : b), a = Math.atan2(k.y - e.y, k.x - e.x); if (Math.cos(a - away) > -.2) corn = a; }
    if (o.flee && fd < 120) for (const g of this.gaps) {
      const gd = dist(g, e); if (gd > 95 || gd < 3) continue;
      const past = gd < 20; // already in it: go straight through
      const a = past ? (g.hor ? (e.ang > -Math.PI && Math.sin(e.ang) > 0 ? Math.PI / 2 : -Math.PI / 2) : (Math.cos(e.ang) > 0 ? 0 : Math.PI)) : Math.atan2(g.y - e.y, g.x - e.x);
      if (Math.cos(a - away) > -.35) gap = a;
    }
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU, cx = Math.cos(a), cy = Math.sin(a);
      let s = 0;
      for (const [d, p] of [[16, 5], [38, 2.6], [74, 1.1]]) {
        const px = e.x + cx * d, py = e.y + cy * d, cl = e.type === 'ghost' ? Math.min(px - b.l, b.r - px, py - b.t, b.b - py) - 9 : this.clearance(px, py, e.r * .92);
        if (cl < 0) { s -= p; if (d < 40) break; }
      }
      const ex = clamp(e.x + cx * 78, b.l, b.r), ey = clamp(e.y + cy * 78, b.t, b.b);
      const wx = Math.min(ex - b.l, b.r - ex), wy = Math.min(ey - b.t, b.b - ey);
      s -= Math.max(0, 1 - wx / 62) * .75 + Math.max(0, 1 - wy / 62) * .75;
      s += Math.cos(angDiff(e.ang, a)) * .4;
      if (o.flee) {
        s += (Math.hypot(ex - fx, ey - fy) - fd) / 78 * 1.5;
        // don't run through the farmer's arms
        const t = clamp((fx - e.x) * cx + (fy - e.y) * cy, 0, 78);
        const m = Math.hypot(e.x + cx * t - fx, e.y + cy * t - fy);
        if (t > 0 && m < 46) s -= (1 - m / 46) * 2.6;
        s += Math.sin(angDiff(away, a)) * e.zig * .55;
        if (corn !== null) s += Math.cos(angDiff(corn, a)) * .6;
        if (gap !== null) s += Math.cos(angDiff(gap, a)) * 1.15;
      } else if (o.goal) {
        s += Math.cos(angDiff(Math.atan2(o.goal.y - e.y, o.goal.x - e.x), a)) * 2;
      }
      if (s > bs) { bs = s; best = a; }
    }
    return best;
  }
  move(e, speed, dt, turn) {
    e.ang += clamp(angDiff(e.ang, e.want), -turn * dt, turn * dt);
    const icy = (this.allIce || this.ice.length) && e.type && this.onIce(e), k = 1 - Math.exp(-(icy ? 4.5 : 14) * dt);
    e.vx += (Math.cos(e.ang) * speed - e.vx) * k; e.vy += (Math.sin(e.ang) * speed - e.vy) * k;
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (Math.abs(e.vx) > 12) e.face = e.vx > 0 ? 1 : -1;
    e.phase += Math.hypot(e.vx, e.vy) * dt * .11;
    if (e.type === 'ghost') { const b = this.b; e.x = clamp(e.x, b.l + e.r, b.r - e.r); e.y = clamp(e.y, b.t + e.r, b.b - e.r); return false; }
    return this.collide(e);
  }

  dive() {
    const f = this.farmer;
    if (f.state !== 'run' || this.over) return false;
    let a = f.ang, near = null, nd = 175;
    for (const c of this.chickens) { if (c.state === 'enter' || c.state === 'leave') continue; const d = dist(c, f); if (d < nd) { nd = d; near = c; } }
    if (near) { // a little aim help: lead the chicken if you're roughly facing it
      const lead = clamp(nd / CONFIG.dive.speed, 0, .25) * .7;
      const ta = Math.atan2(near.y + near.vy * lead - f.y, near.x + near.vx * lead - f.x), d = angDiff(a, ta);
      const still = Math.hypot(f.vx, f.vy) < 40;
      if (still || Math.abs(d) < 1.0) a = ta;
    }
    f.state = 'dive'; f.st = 0; f.ang = a; f.dvx = Math.cos(a); f.dvy = Math.sin(a); f.hitThisDive = false;
    if (Math.abs(f.dvx) > .1) f.face = Math.sign(f.dvx);
    this.emit('dive', { x: f.x, y: f.y });
    for (const c of this.chickens) {
      if (dist(c, f) > 190 || c.state === 'enter') continue;
      if (c.state === 'dead') { c.dodgeT = .05; c.dodgeA = a + (Math.random() < .5 ? 1 : -1) * 1.3; continue; } // not that dead after all
      const alert = c.state !== 'peek' && c.state !== 'tired' && c.state !== 'taunt' && c.state !== 'corn' && c.state !== 'peck';
      if (alert && Math.random() < c.dodge) { // sidestep the lunge
        c.dodgeT = rand(.07, .13); c.dodgeA = a + (Math.sin(Math.atan2(c.y - f.y, c.x - f.x) - a) >= 0 ? 1 : -1) * 1.45;
      }
    }
    return true;
  }

  caught(c) {
    const f = this.farmer;
    if (c.boss && c.inv > 0) return;
    if (c.boss && c.hp > 1 && this.level) this.progress('boss');
    if (c.boss && --c.hp > 0) { // big birds take a few goes
      const a = Math.atan2(c.y - f.y, c.x - f.x); this.score++; c.inv = this.level ? 1.5 : 1; c.speed *= this.level ? 1.05 : 1.12; c.stam = c.stamMax; c.burst = this.level ? 1 : .5; c.stompCd = Math.max(c.stompCd, 1.6);
      if (f.state === 'dive') f.hitThisDive = true; f.vx = -Math.cos(a) * 200; f.vy = -Math.sin(a) * 200; f.dvx = -Math.cos(a) * .5; f.dvy = -Math.sin(a) * .5;
      this.setC(c, 'flee'); c.want = c.ang = a; c.think = .12; c.clk = 0; this.emit('bosshit', { x: c.x, y: c.y, c });
      if (c.kind === 'count') { const p = this.openSpot(200); this.emit('vanish', { x: c.x, y: c.y }); c.x = p.x; c.y = p.y; c.vx = c.vy = 0; this.setC(c, 'look'); c.inv = 1.2; this.emit('vanish', p); if (this.chickens.length < 4) this.spawnT = .3; }
      return;
    }
    this.chickens.splice(this.chickens.indexOf(c), 1);
    this.combo = this.comboT > 0 ? Math.min(this.level ? 99 : CONFIG.combo.max, this.combo + 1) : 1;
    this.comboT = CONFIG.combo.window;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const pts = (c.gold ? CONFIG.golden.points : c.boss ? CONFIG.boss.points : 1) * this.combo;
    this.score += pts; this.catches++; this.log += c.gold ? 'g' : c.boss ? 'b' : 'c'; if (!c.gold) this.types[c.type] = (this.types[c.type] || 0) + 1; if (c.gold) this.golds++; if (c.boss) this.bosses++;
    if (this.catches % CONFIG.boss.every === 0) this.bossDue = true;
    if (this.level) this.progress(c.gold ? 'gold' : c.boss ? 'boss' : c.type);
    if (!this.attract && !this.level) this.timeLeft += CONFIG.round.catchBonus + (c.boss ? CONFIG.boss.extraSeconds : 0);
    if (f.state === 'dive') f.hitThisDive = true;
    f.cheer = .55;
    this.emit('catch', { x: c.x, y: c.y, c, pts, mult: this.combo, dove: f.state === 'dive' });
    if (c.gold) this.goldT = 1; else if (this.level) { if (!c.boss) this.slots.push(this.t + .55); } else this.spawnT = .55;
  }

  step(dt) {
    this.t += dt;
    const f = this.farmer;
    if (!this.attract && !this.over) {
      this.timeLeft -= dt; this.used += dt;
      if (this.timeLeft <= 0) { this.timeLeft = 0; this.finish(false, 'time'); }
    }
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    this.stepFarmer(f, dt);
    for (const c of this.chickens.slice()) this.stepChicken(c, dt);
    if (this.spawnT > 0 && (this.spawnT -= dt) <= 0) this.spawn(false);
    this.stepBalls(dt);
    if (this.over) return;
    if (this.level) {
      if (this.slots.length && this.t > this.slots[0]) { this.slots.shift(); this.spawn(false); }
      if (this.level.golds && !this.chickens.some(c => c.gold) && (this.goldT -= dt) <= 0) { this.goldT = 1.4; this.spawn(true); }
      if (this.level.rooster && !this.rooster && (this.roosterT -= dt) <= 0) this.surprise('rooster');
    }
    if (this.plan.length && this.t > this.plan[0].t && f.state === 'run') this.surprise(this.plan.shift().k);
    if (this.rooster) this.stepRooster(this.rooster, dt);
    if (this.corn) {
      const k = this.corn; k.age += dt;
      if (k.age > 12 || k.left <= 0) this.corn = null;
    }
  }
  surprise(k) {
    if (k === 'gold') this.spawn(true);
    if (k === 'corn') { const p = this.openSpot(60); this.corn = { x: p.x, y: p.y, age: 0, left: 3.2 }; this.emit('corn', this.corn); }
    if (k === 'rooster') {
      const p = this.openSpot(170), side = p.x < 200 ? this.b.l - 45 : this.b.r + 45;
      this.rooster = { x: side, y: p.y, from: { x: side, y: p.y - 20 }, to: p, r: 12, vx: 0, vy: 0, ang: 0, want: 0, face: side < 0 ? 1 : -1, phase: 0, z: 0, state: 'enter', st: 0, think: 0 };
      this.emit('rooster', this.rooster);
    }
  }

  stepFarmer(f, dt) {
    f.st += dt; f.safe -= dt; f.cheer = Math.max(0, (f.cheer || 0) - dt);
    const D = CONFIG.dive;
    f.inMud = this.muddy(f);
    if (f.state === 'run') {
      let { x, y } = this.input; const m = Math.hypot(x, y);
      if (m > 1) { x /= m; y /= m; }
      if (this.over) x = y = 0;
      f.ice = this.onIce(f); f.inCorn = this.inCorn(f);
      const sp = CONFIG.farmer.speed * (f.inMud ? CONFIG.farmer.mudFactor : f.inCorn ? .82 : 1), k = 1 - Math.exp(-(f.ice ? CONFIG.ice.grip : 13) * dt);
      f.vx += (x * sp - f.vx) * k; f.vy += (y * sp - f.vy) * k;
      if (m > .12) f.ang = Math.atan2(y, x);
      if (Math.abs(x) > .15) f.face = Math.sign(x);
    } else if (f.state === 'dive') {
      const long = f.ice ? CONFIG.ice.diveLonger : 1, u = f.st / (D.time * long), sp = D.speed * (u < .75 ? 1 : lerp(1, .45, (u - .75) / .25)) * (f.inMud ? .8 : 1);
      f.vx = f.dvx * sp; f.vy = f.dvy * sp;
      if (f.st >= D.time * long) {
        if (f.hitThisDive) { f.state = 'run'; f.st = 0; f.vx *= .3; f.vy *= .3; }
        else { f.state = 'down'; f.st = 0; this.falls++; this.log += 'x'; this.emit('miss', { x: f.x, y: f.y, mud: f.inMud }); this.tauntAll(); if (this.level && this.level.falls && this.falls > this.level.falls) this.finish(false, 'falls'); }
      }
    } else { // down or bonked
      const drag = f.ice ? 2.2 : 9; f.vx *= Math.exp(-drag * dt); f.vy *= Math.exp(-drag * dt);
      if (f.st >= (f.state === 'down' ? D.missPenalty : CONFIG.rooster.knockout)) { if (f.state === 'bonk') f.safe = 1.6; f.frozen = false; f.state = 'run'; f.st = 0; this.emit('getup', { x: f.x, y: f.y }); }
    }
    f.x += f.vx * dt; f.y += f.vy * dt;
    f.phase += Math.hypot(f.vx, f.vy) * dt * .062;
    this.collide(f);
    if (this.over) return;
    if (f.state === 'run' || f.state === 'dive') {
      const dv = f.state === 'dive', px = f.x + (dv ? f.dvx * 12 : 0), py = f.y + (dv ? f.dvy * 12 : 0);
      for (const c of this.chickens.slice()) {
        if (c.state === 'leave' || c.z > 14 || c.inv > 0) continue;
        if (Math.hypot(c.x - px, c.y - py) < (dv ? D.reach : D.runReach) + (c.boss ? 13 : 0)) this.caught(c);
      }
    }
  }
  stepBalls(dt) {
    const f = this.farmer, b = this.b;
    this.balls = this.balls.filter(o => {
      o.age += dt; o.x += o.vx * dt; o.y += o.vy * dt;
      let hit = o.age > 2.4 || o.x < b.l || o.x > b.r || o.y < b.t || o.y > b.b || this.solids.some(s => s.kind === 'hay' && Math.abs(o.x - s.x) < s.hw + 4 && Math.abs(o.y - s.y) < s.hh + 5);
      if (!hit && !this.over && f.state === 'run' && f.safe <= 0 && dist(o, f) < 19) { // diving goes under them
        hit = true; f.state = 'bonk'; f.st = 0; f.frozen = true; f.vx = o.vx * .4; f.vy = o.vy * .4; this.bonks++; this.emit('frozen', { x: f.x, y: f.y });
      }
      if (hit) this.emit('splash', { x: o.x, y: o.y }); return !hit;
    });
  }
  tauntAll() {
    for (const c of this.chickens) {
      if (c.state === 'enter' || c.state === 'leave' || dist(c, this.farmer) > 230 || c.boss || c.state === 'dead') continue;
      if (Math.random() < .85) { this.setC(c, 'taunt'); c.tauntT = rand(.8, 1.05); this.say(c, pick(TAUNTS), 1.2); this.emit('taunt', { c }); }
    }
  }
  setC(c, s) { c.state = s; c.st = 0; }

  stepChicken(c, dt) {
    const f = this.farmer, k = CONFIG.chicken;
    c.st += dt; c.sayT -= dt; c.fakeCd -= dt; c.burst -= dt; c.life -= dt; c.inv -= dt; c.stompCd -= dt; c.deadCd -= dt; c.z = 0;
    const d = dist(c, f), threat = !this.over && f.state !== 'down' && f.state !== 'bonk';
    const hid = this.stalks.length > 0 && this.inCorn(c); c.hid = hid;
    if (c.type === 'ghost') { const G = CONFIG.ghost; c.ghostT = (c.ghostT + dt) % (G.solid + G.faded); c.fade += ((c.ghostT < G.solid ? 1 : 0) - c.fade) * (1 - Math.exp(-5 * dt)); }
    c.throwCd -= dt;
    if ((c.type === 'thrower' || c.kind === 'yeti') && c.throwCd <= 0 && threat && f.state === 'run' && f.safe <= 0 && d > 125 && d < CONFIG.thrower.range && ['peck', 'look', 'wander', 'flee'].includes(c.state)) { this.setC(c, 'throw'); c.vx = c.vy = 0; c.face = f.x > c.x ? 1 : -1; this.emit('aim', { c }); }
    const range = c.notice * (hid ? .4 : 1) * (c.state === 'corn' ? .5 : 1) * (f.state === 'dive' ? 1.2 : 1);
    c.panic = clamp(1.4 - d / 110, 0, 1);

    if (c.state === 'enter') { // flutter in over the outer fence
      const u = Math.min(1, c.st / .6);
      c.x = lerp(c.from.x, c.to.x, u); c.y = lerp(c.from.y, c.to.y, u); c.z = Math.sin(u * Math.PI) * 52; c.phase += dt * 14;
      if (u >= 1) { this.setC(c, 'look'); this.emit('land', { x: c.x, y: c.y }); }
      return;
    }
    if (c.state === 'leave') {
      const u = c.st / .7; c.x = lerp(c.from.x, c.to.x, u); c.y = lerp(c.from.y, c.to.y, u); c.z = Math.sin(Math.min(1, u) * Math.PI) * 60;
      if (u >= 1) this.chickens.splice(this.chickens.indexOf(c), 1);
      return;
    }
    if (c.life <= 0 && d > 60) {
      const s = c.x < 200 ? this.b.l - 60 : this.b.r + 60;
      c.from = { x: c.x, y: c.y }; c.to = { x: s, y: c.y - 10 }; c.face = s < 0 ? -1 : 1; this.setC(c, 'leave'); this.emit('goldgone', { x: c.x, y: c.y }); return;
    }
    if (c.dodgeT > 0 && (c.dodgeT -= dt) <= 0) {
      this.setC(c, 'flee'); c.want = c.ang = c.dodgeA; c.think = .26; c.burst = .3; c.stam = Math.max(c.stam, .4); this.emit('dodge', { c });
    }

    if (c.type === 'possum' && c.deadCd <= 0 && threat && !hid && f.state !== 'dive' && d < range * .95 && d > 56 && ['peck', 'wander', 'look', 'corn', 'flee'].includes(c.state) && (c.state !== 'flee' || c.st > .8)) {
      this.setC(c, 'dead'); c.vx = c.vy = 0; c.still = 0; c.deadCd = 3.4; this.emit('dead', { c });
    }
    const calm = c.state === 'peck' || c.state === 'wander' || c.state === 'look' || c.state === 'corn';
    if (calm && threat && d < range) {
      this.setC(c, 'alert'); c.vx = c.vy = 0; c.face = f.x > c.x ? 1 : -1; this.emit('alert', { c });
    }

    switch (c.state) {
      case 'look': case 'peck':
        c.vx *= Math.exp(-10 * dt); c.vy *= Math.exp(-10 * dt); c.stam = Math.min(c.stamMax, c.stam + dt * 1.4);
        if (c.st > (c.state === 'look' ? .5 : 1.3)) { this.setC(c, Math.random() < .55 ? 'wander' : 'peck'); c.wt = rand(.6, 1.6); c.ang = c.want = rand(0, TAU); c.think = 0; }
        if (this.corn && dist(c, this.corn) < 330) { this.setC(c, 'corn'); c.think = 0; }
        break;
      case 'wander':
        c.stam = Math.min(c.stamMax, c.stam + dt);
        if ((c.think -= dt) <= 0) { c.think = .35; const k = !hid && c.type !== 'ghost' && this.stalks.length && this.stalks.reduce((a, b) => dist(a, c) < dist(b, c) ? a : b); c.want = this.steer(c, k ? { goal: k } : {}) + rand(-.5, .5); }
        this.move(c, this.stalks.length && !hid ? 85 : 46, dt, 6);
        if (c.st > c.wt) this.setC(c, 'peck');
        if (this.corn && dist(c, this.corn) < 330) { this.setC(c, 'corn'); c.think = 0; }
        break;
      case 'corn': {
        const o = this.corn; if (!o) { this.setC(c, 'peck'); break; }
        if (dist(c, o) < 13) { c.vx = c.vy = 0; c.eating = true; o.left -= dt; }
        else { c.eating = false; if ((c.think -= dt) <= 0) { c.think = .12; c.want = this.steer(c, { goal: o }); } this.move(c, 105, dt, 9); }
        break;
      }
      case 'alert': // "!" then go
        if (c.st > Math.max(.08, .18 - c.level * .01)) { this.bolt(c); }
        break;
      case 'flee': {
        c.stam -= dt * (d < 150 ? 1 : .45);
        if ((c.zigT -= dt) <= 0) { c.zig *= -1; c.zigT = rand(.28, .75); }
        if ((c.think -= dt) <= 0) { c.think = .08; c.want = this.steer(c, { flee: true }); }
        const hit = this.move(c, c.speed * (c.burst > 0 ? 1.25 : 1), dt, c.turn);
        if (c.boss && c.stompCd <= 0 && threat && d < 88 && f.state === 'run') { this.setC(c, 'stomp'); c.vx = c.vy = 0; c.landed = false; this.emit('windup', { c }); break; }
        // Wedged? Pop out with a burst in the clearest direction.
        c.clk += dt;
        if (c.clk > .4) { if (Math.hypot(c.x - c.lx, c.y - c.ly) < 14) { c.zig *= -1; c.burst = .35; c.think = 0; c.ang = this.steer(c, { flee: true }); } c.lx = c.x; c.ly = c.y; c.clk = 0; }
        if (hit && c.think > .03) c.think = .03;
        if (!threat && d > 70) { this.setC(c, 'look'); break; }
        if (d > range + 95 && c.st > .5) { this.setC(c, 'look'); c.face = f.x > c.x ? 1 : -1; if (Math.random() < .3) { this.say(c, pick(['Phew.', 'Hmph.', 'Amateur.']), .9); } break; }
        if (c.stam <= 0) { this.setC(c, 'tired'); this.emit('tired', { c }); break; }
        if (c.fakeCd <= 0 && d > 48 && d < 125) {
          c.fakeCd = c.type === 'faker' ? rand(.6, 1.1) : rand(1.0, 1.9);
          if (Math.random() < c.fake) { this.setC(c, 'fake'); c.fakeA = c.ang; this.emit('fake', { c }); }
        }
        break;
      }
      case 'fake': // slam the brakes, lean one way, then cut the other way
        c.vx *= Math.exp(-16 * dt); c.vy *= Math.exp(-16 * dt); c.x += c.vx * dt; c.y += c.vy * dt; this.collide(c);
        if (c.st > .17) {
          const away = Math.atan2(c.y - f.y, c.x - f.x), side = angDiff(away, c.fakeA) >= 0 ? -1 : 1;
          c.zig = side; c.zigT = .6; this.setC(c, 'flee'); c.ang = away + side * 1.1; c.want = c.ang; c.think = 0; c.burst = .32;
        }
        break;
      case 'tired':
        if ((c.think -= dt) <= 0) { c.think = .14; c.want = this.steer(c, { flee: true }); }
        this.move(c, d < 170 && threat ? c.speed * c.tiredFactor : 20, dt, 7);
        if (c.st > c.tiredTime) { c.stam = c.stamMax; threat && d < range ? this.bolt(c) : this.setC(c, 'look'); }
        break;
      case 'throw':
        if (c.st > .42 && !c.threw) {
          c.threw = true; const lead = d / CONFIG.thrower.ball * .5, a = Math.atan2(f.y + f.vy * lead - c.y, f.x + f.vx * lead - c.x);
          this.balls.push({ x: c.x + Math.cos(a) * 16, y: c.y + Math.sin(a) * 16, vx: Math.cos(a) * CONFIG.thrower.ball, vy: Math.sin(a) * CONFIG.thrower.ball, age: 0 }); this.emit('throw', { c });
        }
        if (c.st > .62 || (c.threw && d < 80)) { c.threw = false; c.throwCd = CONFIG.thrower.every * rand(.8, 1.3); threat && d < range ? this.bolt(c) : this.setC(c, 'look'); }
        break;
      case 'dead': { // absolutely, definitely a dead chicken
        const fs = Math.hypot(f.vx, f.vy); if (fs < 75 || !threat) c.still += dt;
        if (d < 50 && fs > 115 && c.st > .15 && !(c.dodgeT > 0)) { this.emit('alive', { c }); this.bolt(c); break; }
        if (c.still > .45 || c.st > 2.4) { this.setC(c, 'peek'); c.face = f.x > c.x ? 1 : -1; this.emit('peek', { c }); }
        break;
      }
      case 'peek':
        if (c.st > 1) { threat && d < range ? this.bolt(c) : this.setC(c, 'look'); }
        break;
      case 'stomp': // crouch, leap, and everything nearby falls over
        if (c.st > .42 && c.st < .86) c.z = Math.sin((c.st - .42) / .44 * Math.PI) * 58;
        if (c.st >= .86) {
          this.emit('stomp', { x: c.x, y: c.y, c }); c.stompCd = 3.6;
          if (c.kind === 'yeti') { this.ice.push({ x: c.x, y: c.y, rx: 74, ry: 52, born: this.t }); if (this.ice.length > 5) this.ice.splice(1, 1); this.emit('freeze', {}); }
          if (d < CONFIG.boss.stompRange && f.state === 'run' && f.safe <= 0) this.bonk(Math.atan2(f.y - c.y, f.x - c.x));
          c.tiredTime = 1.3; this.setC(c, 'tired');
        }
        break;
      case 'taunt':
        c.vx = c.vy = 0; c.face = f.x > c.x ? 1 : -1; c.stam = Math.min(c.stamMax, c.stam + dt * .8);
        if (c.st > c.tauntT || (threat && d < 92)) threat && d < range ? this.bolt(c) : this.setC(c, 'look');
        break;
    }
  }
  bolt(c) {
    this.setC(c, 'flee'); c.burst = .28; c.think = 0; c.zigT = rand(.2, .5); c.fakeCd = Math.max(c.fakeCd, .5);
    if (c.stam < .5) c.stam = .5;
    c.want = c.ang = this.steer(c, { flee: true }); c.lx = c.x; c.ly = c.y; c.clk = 0; this.emit('bolt', { c });
  }

  stepRooster(r, dt) {
    const f = this.farmer; r.st += dt; r.z = 0;
    if (r.state === 'enter' || r.state === 'leave') {
      const u = Math.min(1, r.st / .65); r.x = lerp(r.from.x, r.to.x, u); r.y = lerp(r.from.y, r.to.y, u); r.z = Math.sin(u * Math.PI) * 55; r.phase += dt * 12;
      if (u >= 1) { if (r.state === 'leave') { this.rooster = null; return; } r.state = 'warn'; r.st = 0; r.age = 0; this.emit('crow', { x: r.x, y: r.y }); }
      return;
    }
    if (r.state === 'warn') { r.face = f.x > r.x ? 1 : -1; if (r.st > .8) { r.state = 'chase'; r.st = 0; r.ang = Math.atan2(f.y - r.y, f.x - r.x); } return; }
    if (r.state === 'gloat') { r.vx = r.vy = 0; if (r.st > .9) { if (this.level && this.level.rooster) { r.state = 'warn'; r.st = -.6; } else this.roosterOut(r); } return; }
    if ((r.think -= dt) <= 0) { r.think = .1; r.want = this.steer(r, { goal: f }); }
    this.move(r, CONFIG.rooster.speed * Math.min(1, .5 + r.st), dt, 3.6);
    if (r.st > CONFIG.rooster.stays && !(this.level && this.level.rooster)) { this.roosterOut(r); return; }
    if (dist(r, f) < 25 && f.safe <= 0 && f.state !== 'bonk' && f.state !== 'down') {
      this.bonk(Math.atan2(f.y - r.y, f.x - r.x)); r.state = 'gloat'; r.st = 0;
    }
  }
  bonk(a) { const f = this.farmer; f.state = 'bonk'; f.st = 0; f.vx = Math.cos(a) * 330; f.vy = Math.sin(a) * 330; this.log += 'r'; this.bonks++; this.emit('bonk', { x: f.x, y: f.y }); }
  roosterOut(r) { const s = r.x < 200 ? this.b.l - 60 : this.b.r + 60; r.from = { x: r.x, y: r.y }; r.to = { x: s, y: r.y - 10 }; r.face = s < 0 ? -1 : 1; r.state = 'leave'; r.st = 0; }
}

/* A stand-in player: runs the title-screen demo, and was used to tune the difficulty.
   `lag` is reaction time, `sloppy` is how badly it aims. */
class Bot {
  constructor(lag = .28, sloppy = .3, diveAt = 100, wait = .55) { Object.assign(this, { lag, sloppy, diveAt, wait, mem: [], t: 0, cd: 1, wob: 0, wobT: 0 }); }
  drive(sim, dt) {
    this.t += dt; this.cd -= dt;
    if ((this.wobT -= dt) <= 0) { this.wobT = rand(.3, .8); this.wob = rand(-1, 1) * this.sloppy; }
    const v = sim.level, only = v && !['any', 'combo'].includes(v.goal), c = sim.chickens.filter(c => c.state !== 'enter' && c.state !== 'leave' && (!only || (c.gold ? 'gold' : c.type) === v.goal)).sort((a, b) => dist(a, sim.farmer) - dist(b, sim.farmer))[0];
    if (c) this.mem.push({ t: this.t, x: c.x, y: c.y, tired: c.state === 'tired', dead: c.state === 'dead', run: c.type === 'faker', stomp: c.state === 'stomp' });
    while (this.mem.length > 1 && this.mem[1].t <= this.t - this.lag) this.mem.shift();
    const m = this.mem[0], f = sim.farmer;
    if (!c || !m) { sim.input.x = sim.input.y = 0; return; }
    let a = Math.atan2(m.y - f.y, m.x - f.x) + this.wob;
    if (dist(m, f) > 45 && sim.clearance(f.x + Math.cos(a) * 34, f.y + Math.sin(a) * 34, 13) < 0) { // people do walk around hay bales
      if (!(this.det > this.t)) { this.det = this.t + .3; this.detA = sim.steer({ x: f.x, y: f.y, r: 16, ang: f.ang, want: a }, { goal: m }); }
    }
    if (this.t > (this.chk || 0)) { // walked into something? go round it
      if (this.px !== undefined && f.state === 'run' && Math.hypot(f.x - this.px, f.y - this.py) < 16) { this.det = this.t + rand(.5, 1); this.detA = a + (this.side = -(this.side || 1)) * rand(1.5, 2.1); }
      this.chk = this.t + .45; this.px = f.x; this.py = f.y;
    }
    if (this.det > this.t) a = this.detA;
    if (m.dead && this.wary === undefined) this.wary = Math.random() < .6;
    if (!m.dead) this.wary = undefined;
    const go = m.dead && this.wary && dist(m, f) < 105 ? 0 : m.stomp ? -1 : 1;
    sim.input.x = Math.cos(a) * go; sim.input.y = Math.sin(a) * go; if (!go || go < 0) return;
    if (this.cd <= 0 && dist(m, f) < (v && v.falls ? Math.min(74, this.diveAt) : this.diveAt) * (m.tired ? 1.1 : .85)) { if (sim.dive()) this.cd = this.wait + rand(.3, 1.4); }
  }
}
