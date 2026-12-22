/* Unlockables and the Daily Chicken calendar. No drawing or screens here. */
const store = {
  get(k) { try { return localStorage.getItem('chicken.' + k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem('chicken.' + k, v); } catch (e) { /* private mode */ } },
  json(k, d) { try { const v = JSON.parse(store.get(k)); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } },
};

/* UNLOCKS. `by` is what gets counted and `n` is how many it takes. To make one easier or harder,
   change its number. Things a player has already earned always stay earned. */
const Barn = (() => {
  const GOALS = {
    caught: n => `Catch ${n.toLocaleString('en-US')} chickens`, score: n => `Score ${n} in one full round`, most: n => `Catch ${n} chickens in one full round`, gold: n => `Catch ${n} golden chickens`, boss: n => `Beat ${n} bosses`,
    streak: n => `Play the Daily ${n} days in a row`, days: n => `Play ${n} Daily Chickens`, falls: n => `Faceplant ${n} times`, bonks: n => `Get flattened ${n} times`, clean: () => 'Catch 8 in a round without a faceplant',
    combo5: n => `Hit a ×5 combo in ${n} rounds`, sprinter: n => `Catch ${n} sprinters (red headband)`, faker: n => `Catch ${n} fakers (mask)`, possum: n => `Catch ${n} drama queens (top hat)`, wins: n => `Beat ${n} friends' challenges`,
    land1: () => 'Chicken Run: beat Big Bertha', land2: () => 'Chicken Run: beat the Abominable Hen', land3: () => 'Chicken Run: beat Count Cluckula', stars: n => `Chicken Run: earn ${n} stars`,
  };
  const ITEMS = [
    ['hat', 'straw', 'Trusty Straw'], ['hat', 'propeller', 'Propeller Cap', 'caught', 50], ['hat', 'chef', "Chef's Hat", 'caught', 250], ['hat', 'cone', 'Traffic Cone', 'falls', 250], ['hat', 'party', 'Party Hat', 'days', 5],
    ['hat', 'cowboy', 'Cowboy Hat', 'land1', 1], ['hat', 'pumpkin', 'Pumpkin Head', 'land3', 1],
    ['hat', 'pirate', 'Pirate Hat', 'gold', 25], ['hat', 'viking', 'Viking Helmet', 'score', 50], ['hat', 'tophat', 'Stolen Top Hat', 'possum', 60], ['hat', 'chicken', 'Actual Chicken', 'boss', 10], ['hat', 'wizard', 'Wizard Hat', 'combo5', 15],
    ['hat', 'halo', 'Halo', 'clean', 1], ['hat', 'astro', 'Space Helmet', 'caught', 2500], ['hat', 'crown', 'Royal Crown', 'score', 100],
    ['who', 'earl', 'Farmer Earl'], ['who', 'mae', 'Granny Mae', 'caught', 150], ['who', 'yeti', 'Yeti Earl', 'land2', 1], ['who', 'vampire', 'Count Earl', 'stars', 90], ['who', 'scarecrow', 'Scarecrow', 'bonks', 40], ['who', 'dee', 'Cowgirl Dee', 'most', 15], ['who', 'zombie', 'Zombie Earl', 'falls', 750],
    ['who', 'robo', 'Farm-o-tron', 'caught', 1000], ['who', 'alien', 'Visitor Zorp', 'score', 75], ['who', 'golden', 'Solid Gold Earl', 'caught', 5000],
    ['yard', 'barnyard', 'The Barnyard'], ['yard', 'autumn', 'Autumn Yard', 'caught', 100], ['yard', 'midnight', 'Midnight Yard', 'streak', 7], ['yard', 'beach', 'Beach Yard', 'caught', 500], ['yard', 'snow', 'Snowy Yard', 'days', 20], ['yard', 'haunted', 'Haunted Yard', 'stars', 45], ['yard', 'candy', 'Candy Yard', 'caught', 1500], ['yard', 'mars', 'Mars Yard', 'boss', 30],
    ['trail', 'dust', 'Plain Old Dust'], ['trail', 'bubbles', 'Bubbles', 'caught', 350], ['trail', 'hearts', 'Hearts', 'wins', 5], ['trail', 'stars', 'Stardust', 'sprinter', 75], ['trail', 'snow', 'Snowflakes', 'stars', 65], ['trail', 'fire', 'Hot Boots', 'faker', 75], ['trail', 'rainbow', 'Rainbow', 'most', 20],
  ].map(([kind, id, name, by, n]) => ({ kind, id, name, by, n: n || 0 }));
  const PLAIN = { hat: 'straw', who: 'earl', yard: 'barnyard', trail: 'dust' }, raw = store.json('barn', {}), d = {}, won = Array.isArray(raw.won) ? raw.won : [];
  for (const k of ['rounds', ...Object.keys(GOALS)]) d[k] = Math.max(0, Math.floor(+raw[k]) || 0);
  const got = new Set(Array.isArray(raw.got) ? raw.got : []), key = i => i.kind + ':' + i.id;
  if (!raw.got) { // saves from before the goals got harder: keep whatever had been earned, and count the old best score
    const c = d.caught, was = { 'hat:propeller': c >= 5, 'hat:chef': c >= 20, 'hat:cone': c >= 45, 'hat:viking': c >= 80, 'hat:pirate': c >= 130, 'hat:crown': d.gold >= 5, 'hat:chicken': d.boss >= 1, 'who:mae': c >= 12, 'who:dee': c >= 60, 'who:robo': c >= 160, 'yard:autumn': c >= 30, 'yard:snow': c >= 100, 'yard:midnight': d.streak >= 3 };
    for (const k in was) if (was[k]) got.add(k);
  }
  d.score = Math.max(d.score, parseInt(store.get('best'), 10) || 0);
  const have = i => !i.by || got.has(key(i)), on = Object.assign({}, PLAIN, store.json('wear', {}));
  for (const k in PLAIN) { const i = ITEMS.find(i => i.kind === k && i.id === on[k]); if (!i || !have(i)) on[k] = PLAIN[k]; }
  const save = () => store.set('barn', JSON.stringify(Object.assign({}, d, { got: [...got], won: won.slice(-60) })));
  return {
    ITEMS, on, have, stats: d, how: i => i.by ? GOALS[i.by](i.n) : 'Yours from the start', part: i => i.by ? Math.min(1, d[i.by] / i.n) : 1, at: i => Math.min(d[i.by], i.n),
    get total() { return ITEMS.filter(i => i.by).length; }, get earned() { return ITEMS.filter(i => i.by && have(i)).length; },
    next() { return ITEMS.filter(i => !have(i)).sort((a, b) => this.part(b) - this.part(a))[0]; }, // the one you are closest to
    wear(i) { if (!have(i)) return false; on[i.kind] = i.id; store.set('wear', JSON.stringify(on)); return true; },
    /* Counts one round and returns whatever it unlocked. `beaten` names a challenge link, so each only counts once. */
    add(sim, daily, beaten) {
      const T = sim.types; if (!sim.level) d.rounds++; d.caught += sim.catches; d.gold += sim.golds; d.boss += sim.bosses; d.falls += sim.falls; d.bonks += sim.bonks; for (const k of ['sprinter', 'faker', 'possum']) d[k] += T[k] || 0;
      if (sim.level) { for (let i = 0; i < 3; i++) d['land' + (i + 1)] = Run.landDone(i) ? 1 : 0; d.stars = Run.total; return this.settle(); } // single-round goals are for Quick Play and the Daily
      d.score = Math.max(d.score, sim.score); d.most = Math.max(d.most, sim.catches); if (sim.bestCombo >= 5) d.combo5++; if (sim.catches >= 8 && !sim.falls) d.clean++;
      if (daily) d.days++; d.streak = Math.max(d.streak, Daily.streak); if (beaten && !won.includes(beaten)) { won.push(beaten); d.wins++; }
      return this.settle();
    },
    settle() { const fresh = ITEMS.filter(i => !have(i) && d[i.by] >= i.n); for (const i of fresh) got.add(key(i)); save(); return fresh; },
  };
})();

/* Day 1 is 22 December 2026. A new day starts at midnight on the player's own clock. */
const Daily = (() => {
  const d = Object.assign({ recs: {}, streak: 0, last: 0 }, store.json('daily', {})); if (!d.recs || typeof d.recs !== 'object') d.recs = {};
  const save = () => { for (const k of Object.keys(d.recs).map(Number).sort((a, b) => b - a).slice(14)) delete d.recs[k]; store.set('daily', JSON.stringify(d)); };
  const today = () => { const n = new Date(); return Math.max(1, Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(2026, 11, 22)) / 864e5) + 1); };
  return {
    today, rec: n => d.recs[n] || null,
    // A friend across a time zone can already be on tomorrow's yard, so that one counts too.
    official: n => n === today() || n === today() + 1,
    seed: n => (n * 2654435761 + 1013) >>> 0 || 1,
    theme: n => ['barnyard', 'autumn', 'barnyard', 'midnight', 'snow'][n % 5],
    get streak() { return d.last >= today() - 1 ? d.streak : 0; },
    begin(n) { if (d.last !== n) d.streak = d.last === n - 1 ? d.streak + 1 : 1; d.last = n; d.recs[n] = { score: 0, catches: 0, falls: 0, combo: 1, log: '' }; save(); }, // the try is used up from here, even if the page closes
    keep(n, sim) { d.recs[n] = { score: sim.score, catches: sim.catches, falls: sim.falls, combo: sim.bestCombo, log: sim.log }; save(); },
    // the round in emoji, three rows at most
    emoji(log) { const a = [...log].map(c => ({ c: '🐔', g: '🌟', b: '👑', x: '💥', r: '🐓' })[c]).filter(Boolean), cut = a.length > 30 ? a.slice(0, 29) : a, rows = []; for (let i = 0; i < cut.length; i += 10) rows.push(cut.slice(i, i + 10).join('')); return rows.join('\n') + (cut !== a ? '…' : ''); },
  };
})();
