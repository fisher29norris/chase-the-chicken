/* Unlockables and the Daily Chicken calendar. No drawing or screens here. */
const store = {
  get(k) { try { return localStorage.getItem('chicken.' + k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem('chicken.' + k, v); } catch (e) { /* private mode */ } },
  json(k, d) { try { const v = JSON.parse(store.get(k)); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } },
};

/* `n` counts chickens caught over all rounds, unless `by` names another count. */
const Barn = (() => {
  const ITEMS = [
    { kind: 'hat', id: 'straw', name: 'Trusty Straw', n: 0 }, { kind: 'hat', id: 'propeller', name: 'Propeller Cap', n: 5 }, { kind: 'hat', id: 'chef', name: "Chef's Hat", n: 20 }, { kind: 'hat', id: 'cone', name: 'Traffic Cone', n: 45 },
    { kind: 'hat', id: 'viking', name: 'Viking Helmet', n: 80 }, { kind: 'hat', id: 'pirate', name: 'Pirate Hat', n: 130 }, { kind: 'hat', id: 'crown', name: 'Royal Crown', n: 5, by: 'gold' }, { kind: 'hat', id: 'chicken', name: 'Actual Chicken', n: 1, by: 'boss' },
    { kind: 'who', id: 'earl', name: 'Farmer Earl', n: 0 }, { kind: 'who', id: 'mae', name: 'Granny Mae', n: 12 }, { kind: 'who', id: 'dee', name: 'Cowgirl Dee', n: 60 }, { kind: 'who', id: 'robo', name: 'Farm-o-tron', n: 160 },
    { kind: 'yard', id: 'barnyard', name: 'The Barnyard', n: 0 }, { kind: 'yard', id: 'autumn', name: 'Autumn Yard', n: 30 }, { kind: 'yard', id: 'snow', name: 'Snowy Yard', n: 100 }, { kind: 'yard', id: 'midnight', name: 'Midnight Yard', n: 3, by: 'streak' },
  ];
  const d = Object.assign({ caught: 0, gold: 0, boss: 0, streak: 0 }, store.json('barn', {})), on = Object.assign({ hat: 'straw', who: 'earl', yard: 'barnyard' }, store.json('wear', {}));
  for (const k of ['caught', 'gold', 'boss', 'streak']) d[k] = Math.max(0, Math.floor(+d[k]) || 0);
  const have = i => d[i.by || 'caught'] >= i.n;
  for (const k in on) { const i = ITEMS.find(i => i.kind === k && i.id === on[k]); if (!i || !have(i)) on[k] = { hat: 'straw', who: 'earl', yard: 'barnyard' }[k]; }
  return {
    ITEMS, on, have, get caught() { return d.caught; },
    how: i => i.by === 'gold' ? `${d.gold}/${i.n} golden` : i.by === 'boss' ? 'Beat a boss' : i.by === 'streak' ? '3-day streak' : `${d.caught}/${i.n} caught`,
    next: () => ITEMS.filter(i => !i.by && !have(i)).sort((a, b) => a.n - b.n)[0],
    wear(i) { if (!have(i)) return false; on[i.kind] = i.id; store.set('wear', JSON.stringify(on)); return true; },
    add(caught, gold, boss, streak) { const old = ITEMS.filter(have); d.caught += caught; d.gold += gold; d.boss += boss; d.streak = Math.max(d.streak, streak); store.set('barn', JSON.stringify(d)); return ITEMS.filter(i => have(i) && !old.includes(i)); },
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
