/* The Chicken Run map: one long winding path, first level at the bottom. */
const RunMap = (() => {
  const SEC = 830, HEAD = 250;
  const nodeAt = i => ({ x: 200 + Math.sin(i * 1.02 + .3) * 112, y: 152 + (i % 10) * 70 }); // y counts up from the bottom of the land
  function paint(c, L, k, open) {
    c.width = 400 * k; c.height = SEC * k; const g = c.getContext('2d'), T = Art.THEMES[LANDS[L].theme]; g.scale(k, k);
    let seed = 5 + L * 31; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.fillStyle = T.a; g.fillRect(0, 0, 400, SEC); for (let y = 0, i = 0; y < SEC; y += 46, i++) if (i % 2) { g.fillStyle = T.b; g.fillRect(0, y, 400, 46); }
    for (let i = 0; i < 12; i++) Art.ell(g, T.patch, R() * 400, R() * SEC, 40 + R() * 60, 20 + R() * 26);
    for (let i = 0; i < 90; i++) { const x = R() * 400, y = R() * SEC; Art.line(g, i % 2 ? T.tuft : T.tuft2, 1.8, x - 3, y - 5, x, y, x + 1, y - 7); }
    for (let i = 0; i < 26; i++) { const x = R() * 400, y = R() * SEC; for (let q = 0; q < 5; q++) Art.ell(g, T.flowers[i % 3], x + Math.cos(q * 1.257) * 2.7, y + Math.sin(q * 1.257) * 2.7, 1.9, 1.9); }
    if (L === 1) for (const [x, y, a, b] of [[70, 150, 58, 34], [330, 420, 62, 38], [66, 610, 54, 32]]) Art.ice(g, x, y, a, b);
    // the path, joining on to the lands above and below
    const P = [{ x: L ? nodeAt(L * 10 - 1).x : 200, y: -40 }]; for (let i = 0; i < 10; i++) P.push(nodeAt(L * 10 + i)); P.push({ x: nodeAt(L * 10 + 10).x, y: SEC + 120 });
    const trace = () => { g.beginPath(); P.forEach((p, i) => { const y = SEC - p.y; if (!i) g.moveTo(p.x, y); else { const o = P[i - 1], oy = SEC - o.y; g.bezierCurveTo(o.x, oy - (oy - y) * .5, p.x, y + (oy - y) * .5, p.x, y); } }); };
    g.lineCap = 'round'; for (const [w, c2] of [[44, T.edge], [34, T.path]]) { g.strokeStyle = c2; g.lineWidth = w; trace(); g.stroke(); } g.setLineDash([3, 15]); g.strokeStyle = T.path2; g.lineWidth = 7; trace(); g.stroke(); g.setLineDash([]);
    // scenery on the empty side of the path, far things first
    const things = []; for (let i = 0; i < 10; i++) { const p = nodeAt(L * 10 + i), s = p.x > 200 ? -1 : 1; if (Math.abs(p.x - 200) > 24) things.push([p.x + s * (170 + R() * 46), SEC - p.y + R() * 24, i]); }
    for (const [x0, y, i] of things.sort((a, b) => a[1] - b[1])) { const x = clamp(x0, 44, 356), bird = CHICKENS[[['classic', 'sprinter', 'faker', 'possum'], ['thrower', 'classic', 'thrower', 'sprinter'], ['ghost', 'possum', 'ghost', 'faker']][L][i % 4]]; if (i % 3 === 0) { if (L === 2) Art.pumpkin(g, x, y); else Art.hay(g, x, y, L === 1); } else if (i % 3 === 1) Art.chicken(g, x, y, { face: x > 200 ? -1 : 1, look: bird[i % bird.length], t: i, z: 0, smug: true }); else if (L === 2) { g.save(); g.translate(x - 36, y + 8); Art.stalks(g, 72); g.translate(-6, 14); Art.stalks(g, 72); g.restore(); } else Art.fence(g, { hor: true, x, y, hw: 36, hh: 4 }); }
    const sun = g.createLinearGradient(0, 0, 0, SEC); sun.addColorStop(0, T.shade); sun.addColorStop(.25, 'rgba(255,255,255,0)'); g.fillStyle = sun; g.fillRect(0, 0, 400, SEC);
    if (!open) { g.fillStyle = 'rgba(40,24,50,.5)'; g.fillRect(0, 0, 400, SEC); }
  }
  function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  const starRow = n => { const s = el('span', 'stars3'); for (let i = 0; i < 3; i++) s.append(el('i', i < n ? 'lit' : '', '★')); return s; };
  /* Rebuilds the map inside `box` and scrolls to where the player is. */
  function build(box, k, u, onPick, onLocked) {
    box.textContent = ''; const all = el('div', 'mapAll'), cur = Run.current; all.style.height = `calc(var(--u) * ${SEC * LANDS.length + HEAD})`;
    const more = el('div', 'mapSoon'); more.append(el('b', '', 'More lands on the way'), el('span', '', 'Rumour says there is a beach.')); all.append(more);
    LANDS.forEach((land, L) => {
      const open = Run.landOpen(L), base = L * SEC, c = el('canvas', 'mapLand'); c.style.bottom = `calc(var(--u) * ${base})`; paint(c, L, k, open); all.append(c);
      const got = LEVELS.filter(v => v.land === L).reduce((a, v) => a + Run.stars(v.no), 0), sign = el('div', 'mapSign' + (open ? '' : ' shut')); sign.style.bottom = `calc(var(--u) * ${base + 22})`;
      sign.append(el('b', '', land.name), el('span', '', open ? `★ ${got} / 30` : `Beat ${LEVELS[L * 10 - 1].name} and earn ${land.stars} stars (you have ${Run.total})`)); all.append(sign);
      for (const v of LEVELS.filter(v => v.land === L)) {
        const p = nodeAt(v.no - 1), ok = Run.open(v.no), st = Run.stars(v.no), b = el('button', 'node' + (v.boss ? ' boss' : '') + (ok ? '' : ' shut') + (v.no === cur && !st ? ' now' : '') + (st ? ' done' : '')); b.style.left = `calc(var(--u) * ${p.x})`; b.style.bottom = `calc(var(--u) * ${base + p.y})`;
        b.setAttribute('aria-label', `Level ${v.no}, ${v.name}${ok ? `, ${st} of 3 stars` : ', locked'}`);
        if (v.boss) { const h = el('canvas'); h.width = 76 * k; h.height = 76 * k; const q = h.getContext('2d'); q.scale(k, k); Art.chicken(q, 34, 66, { face: 1, look: CHICKENS[v.boss][0], t: 1, z: 0, smug: true, noShadow: true, scale: 1.2 }); if (!ok) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(50,36,60,.85)'; q.fillRect(0, 0, 76, 76); } b.append(h); }
        else b.append(el('b', '', v.no)); if (st) b.append(starRow(st)); b.dataset.no = v.no; b.onclick = () => ok ? onPick(v) : onLocked(v); all.append(b);
      }
    });
    const p = nodeAt(cur - 1), me = el('canvas', 'mapMe'); me.width = 60 * k; me.height = 90 * k; const q = me.getContext('2d'); q.scale(k, k); Art.head(q, Barn.on, 28, 86, .82); me.style.left = `calc(var(--u) * ${p.x + (p.x > 200 ? -58 : 58)})`; me.style.bottom = `calc(var(--u) * ${LEVELS[cur - 1].land * SEC + p.y - 22})`; all.append(me);
    box.append(all); box.scrollTop = (SEC * LANDS.length + HEAD - (LEVELS[cur - 1].land * SEC + p.y)) * u - box.clientHeight * .55;
  }
  return { build, starRow };
})();
