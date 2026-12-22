/* CHICKEN RUN: every level, in order. Positions are 0..1 across and down the yard.
   goal: what wins the level.   n: how many.   birds: who turns up, repeating.   flock: how many at once.
   pace: chicken speed (1 = Quick Play).   falls: faceplants allowed.   rooster: he never leaves.
   Times are in LEVEL_TIMES below: [time limit, two stars if done within, three stars if done within]. */
const LANDS = [
  { id: 'barnyard', name: 'The Barnyard', theme: 'barnyard', stars: 0 },
  { id: 'frozen', name: 'Frozen Farm', theme: 'snow', stars: 16 },
  { id: 'haunted', name: 'Haunted Cornfield', theme: 'haunted', stars: 36 },
];
const LEVELS = (() => {
  const c = 'classic', s = 'sprinter', f = 'faker', p = 'possum', w = 'thrower', g = 'ghost';
  return [
    /* ---- The Barnyard: one new idea at a time ---- */
    { name: 'First Flap', goal: 'any', n: 4, birds: [c], flock: 1, pace: 0.92, yard: {}, tip: 'Drag to run. Get close, let go, then tap to dive.' },
    { name: 'Double Trouble', goal: 'any', n: 6, birds: [c], flock: 2, pace: 0.96, yard: { hay: [[.5, .48]] }, tip: 'Two at once. Chase the closer one.' },
    { name: 'Mud Season', goal: 'any', n: 7, birds: [c], flock: 2, pace: 1, yard: { hay: [[.2, .24]], mud: [[.28, .52, 62, 34], [.74, .34, 54, 30], [.66, .74, 60, 30]] }, tip: 'Mud halves your speed. Chickens skip right over it.' },
    { name: 'Red Alert', goal: s, n: 4, birds: [s, c], flock: 2, pace: 1, yard: { hay: [[.24, .34], [.76, .62]] }, tip: 'Sprinters wear a red headband. Let one tire itself out, then pounce.' },
    { name: 'Mind the Gap', goal: 'any', n: 5, birds: [c, c, s], flock: 2, pace: 0.98, yard: { fences: [[.12, .3, .62, .3, [.38]], [.38, .52, .9, .52, [.64]], [.1, .74, .6, .74, [.34]]] }, tip: 'They fit through the gaps. You do not. Head them off.' },
    { name: 'Pocket Fakers', goal: f, n: 5, birds: [f, c, f], flock: 2, pace: 1.12, yard: { hay: [[.5, .3], [.2, .62], [.8, .62]] }, tip: 'Fakers wear a mask and dodge dives. Run into them instead.' },
    { name: 'Keep It Clean', goal: 'any', n: 8, falls: 6, birds: [c, s, c], flock: 2, pace: 1.0, yard: { hay: [[.28, .42]], mud: [[.7, .6, 52, 28]] }, tip: 'Every missed dive costs you. Only jump when you are sure.' },
    { name: 'Drama Club', goal: p, n: 5, birds: [p, p, c], flock: 2, pace: 1.06, yard: { hay: [[.76, .3]], fences: [[.14, .56, .6, .56, [.36]]] }, tip: 'Top hats play dead. Stop close by, wait for the peek, then dive.' },
    { name: 'Rooster Rampage', goal: 'any', n: 8, birds: [c, s, f, p], flock: 2, pace: 1.04, rooster: true, yard: { hay: [[.3, .3], [.7, .5], [.3, .7]] }, tip: 'The rooster never leaves. Put hay between you and him.' },
    { name: 'Big Bertha', goal: 'boss', n: 6, boss: 'bertha', birds: [c], flock: 1, pace: 1.34, yard: { hay: [[.2, .5], [.8, .5]] }, tip: 'Back off when she crouches, then strike as she lands.' },
    /* ---- Frozen Farm: your feet stop helping ---- */
    { name: 'Thin Ice', goal: 'any', n: 7, birds: [c, s], flock: 2, pace: 1.02, yard: { hay: [[.8, .24]], ice: [[.34, .34, 92, 60], [.62, .7, 104, 62]] }, tip: 'You slide on ice, so turn early. Dives slide further too.' },
    { name: "Slip 'n' Slide", goal: 'any', n: 9, birds: [c, c, s], flock: 2, pace: 1.08, yard: { allIce: true, hay: [[.5, .34], [.24, .66]] }, tip: 'Ice everywhere. Aim where they are going, not where they are.' },
    { name: 'Snowball Fight', goal: w, n: 5, birds: [w, c], flock: 2, pace: 1.12, yard: { hay: [[.3, .36], [.7, .56]] }, tip: 'Scarves throw snowballs. Sidestep, dive under, or hide behind hay.' },
    { name: 'Gold Rush', goal: 'gold', n: 5, birds: [c], flock: 1, golds: true, pace: 1.06, yard: { ice: [[.5, .5, 120, 84]], hay: [[.16, .3], [.84, .72]] }, tip: 'Golden chickens leave after 10 seconds. Another always follows.' },
    { name: 'Ski Sprint', goal: s, n: 6, birds: [s, s, c], flock: 2, pace: 1.06, yard: { allIce: true, hay: [[.26, .5], [.74, .3]] }, tip: 'Sprinters skid wide on corners. Cut inside.' },
    { name: 'Chain Reaction', goal: 'combo', n: 5, birds: [c, c, s, c], flock: 3, pace: 1.04, yard: { hay: [[.5, .56]], ice: [[.28, .3, 80, 50]] }, tip: 'Five catches in a row, each within 6 seconds of the last.' },
    { name: 'Frosty Fences', goal: 'any', n: 7, birds: [c, w, s, f], flock: 2, pace: 1.04, yard: { fences: [[.1, .34, .56, .34, [.34]], [.46, .64, .92, .64, [.68]]], ice: [[.72, .3, 82, 56], [.26, .72, 82, 56]] }, tip: 'Use the ice to swing round the fences.' },
    { name: 'Steady Feet', goal: 'any', n: 10, falls: 3, birds: [c, f, c, s], flock: 2, pace: 1.08, yard: { allIce: true, hay: [[.3, .3], [.7, .7]] }, tip: 'Very few faceplants, on pure ice. Run them down when you can.' },
    { name: 'Blizzard Brawl', goal: w, n: 7, birds: [w, w, c], flock: 3, pace: 1.12, rooster: true, yard: { hay: [[.24, .34], [.76, .34], [.5, .66]], ice: [[.5, .48, 96, 58]] }, tip: 'Snowballs and a rooster. Hay stops both.' },
    { name: 'The Abominable Hen', goal: 'boss', n: 8, boss: 'yeti', birds: [w], flock: 1, pace: 1.42, yard: { hay: [[.5, .3], [.5, .72]], ice: [[.24, .5, 70, 56]] }, tip: 'Her stomps freeze the ground, so do not get stuck on it.' },
    /* ---- Haunted Cornfield: you cannot trust your eyes ---- */
    { name: 'Lights Out', goal: 'any', n: 8, birds: [c, s], flock: 2, pace: 1.04, dark: true, yard: { corn: [[.26, .3, 58, 40]], hay: [[.72, .62]] }, tip: 'Your lantern only reaches so far. Look for the eyes.' },
    { name: 'Corn Maze', goal: 'any', n: 10, birds: [c, c, f], flock: 2, pace: 1.1, dark: true, yard: { corn: [[.26, .26, 62, 42], [.76, .46, 58, 46], [.3, .72, 66, 42]] }, tip: 'Rustling corn means a chicken is hiding in it.' },
    { name: 'Boo!', goal: g, n: 6, birds: [g, c], flock: 2, pace: 1.12, dark: true, yard: { hay: [[.3, .4], [.72, .3], [.6, .7]] }, tip: 'Ghosts fade and float through hay. Follow the eyes.' },
    { name: 'Undead or Alive', goal: p, n: 6, birds: [p, p, c], flock: 2, pace: 1.1, dark: true, yard: { corn: [[.76, .3, 54, 40], [.24, .62, 54, 42]] }, tip: 'Still faking it, now in the dark. Wait for the peek.' },
    { name: "Fool's Gold", goal: 'gold', n: 5, birds: [g], flock: 1, golds: true, pace: 1.1, dark: true, yard: { corn: [[.5, .5, 74, 48]], hay: [[.18, .28], [.82, .74]] }, tip: 'Gold glows in the dark. The ghost is only there to distract you.' },
    { name: 'Midnight Masks', goal: f, n: 8, birds: [f, f, g], flock: 2, pace: 1.2, dark: true, yard: { corn: [[.24, .34, 56, 42], [.76, .66, 56, 42]], hay: [[.7, .3]] }, tip: 'Chase them out of the corn, then run them down.' },
    { name: 'Unbroken', goal: 'combo', n: 6, birds: [c, s, c, g], flock: 3, pace: 1.12, dark: true, yard: { corn: [[.5, .3, 66, 40]], hay: [[.24, .66], [.76, .66]] }, tip: 'Six in a row this time. Know where the next one is before you catch this one.' },
    { name: 'Witching Hour', goal: g, n: 8, birds: [g, g, s], flock: 2, pace: 1.14, dark: true, rooster: true, yard: { corn: [[.76, .28, 54, 40], [.24, .54, 54, 40]], hay: [[.66, .7]] }, tip: 'Ghosts ahead, rooster behind.' },
    { name: 'No Mistakes', goal: 'any', n: 10, falls: 6, birds: [f, s, p, g, c], flock: 3, pace: 1.08, dark: true, yard: { corn: [[.3, .3, 60, 40]], fences: [[.36, .6, .92, .6, [.64]]], mud: [[.24, .74, 54, 28]] }, tip: 'Everything you have learned, and only a few faceplants to spare.' },
    { name: 'Count Cluckula', goal: 'boss', n: 10, boss: 'count', birds: [g, s], flock: 1, pace: 1.48, dark: true, yard: { corn: [[.22, .3, 50, 38], [.78, .7, 50, 38]], hay: [[.5, .5]] }, tip: 'He vanishes after every catch, so listen and look for red eyes.' },
  ];
})();
const LEVEL_TIMES = [
  [27,17,14], [30,17,14], [49,24,20], [60,34,24], [57,35,29], [30,23,19], [46,32,26], [38,25,20], [61,35,25], [26,20,16],
  [49,28,21], [39,30,24], [45,31,25], [48,31,25], [46,37,30], [34,15,11], [47,38,30], [48,39,32], [45,36,29], [36,28,23],
  [54,31,22], [38,26,21], [46,32,27], [35,27,22], [47,34,28], [41,33,27], [40,18,14], [50,40,33], [42,32,26], [35,28,23],
];
LEVELS.forEach((v, i) => { v.no = i + 1; v.land = Math.floor(i / 10); [v.time, v.two, v.three] = LEVEL_TIMES[i] || [60, 30, 20]; });
const goalText = v => ({ any: `Catch ${v.n} chickens`, sprinter: `Catch ${v.n} sprinters`, faker: `Catch ${v.n} fakers`, possum: `Catch ${v.n} drama queens`, thrower: `Catch ${v.n} snowball throwers`, ghost: `Catch ${v.n} ghosts`, gold: `Catch ${v.n} golden chickens`, combo: `Reach a ×${v.n} combo`, boss: `Beat ${v.name.replace('The ', 'the ')}` })[v.goal];

/* Stars and progress for the map. */
const Run = (() => {
  const raw = store.json('run', {}), best = raw.best && typeof raw.best === 'object' ? raw.best : {}, fails = {};
  const save = () => store.set('run', JSON.stringify({ best }));
  const ok = r => Array.isArray(r) && r[0] >= 1 && r[0] <= 3 && r[1] > 0; for (const k in best) if (!LEVELS[k - 1] || !ok(best[k])) delete best[k];
  const R = {
    get: n => best[n] || null, stars: n => best[n] ? best[n][0] : 0, fails,
    get total() { return Object.values(best).reduce((a, b) => a + b[0], 0); },
    landOpen: i => i === 0 || (!!best[i * 10] && R.total >= LANDS[i].stars),
    open: n => n === 1 || (!!best[n - 1] && R.landOpen(LEVELS[n - 1].land)),
    landDone: i => !!best[i * 10 + 10],
    get current() { for (let n = 1; n <= LEVELS.length; n++) if (!best[n]) return R.open(n) ? n : n - 1; return LEVELS.length; },
    rate: (v, used, helped) => helped ? 1 : used <= v.three ? 3 : used <= v.two ? 2 : 1,
    /* used = seconds taken. Keeps the better of the two results. */
    win(n, stars, used) { const o = best[n], t = Math.max(1, Math.round(used * 10)); if (!o || stars > o[0] || (stars === o[0] && t < o[1])) best[n] = [stars, t]; fails[n] = 0; save(); return !o; },
    lose(n) { fails[n] = (fails[n] || 0) + 1; },
  };
  return R;
})();
