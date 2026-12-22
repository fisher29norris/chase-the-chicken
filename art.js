/* Everything you see in the yard is drawn here, from scratch, with canvas paths. */
const INK = '#3a2430';
const Art = (() => {
  const ell = (g, x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), a, 0, TAU); };
  const fillEll = (g, c, x, y, rx, ry, a) => { g.fillStyle = c; ell(g, x, y, rx, ry, a); g.fill(); };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
  const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const shadow = (g, x, y, rx, ry, a = .24) => fillEll(g, `rgba(38,52,20,${a})`, x, y, rx, ry);

  /* ---------- chicken ---------- pose: {face, squash, phase, run, panic, state, t, z, look, scale, tired} */
  function chicken(g, x, y, p) {
    const L = p.look, s = (p.scale || 1) * 1.08, t = p.t || 0;
    if (!p.noShadow) shadow(g, x, y + 1, 15 * s * (1 - Math.min(.5, p.z / 120)), 5.5 * s);
    g.save(); g.translate(x, y - (p.z || 0)); g.scale(p.face * s, s);
    if (p.dead) { g.translate(0, -3); g.rotate(Math.PI + Math.sin(t * 2) * .02); g.translate(0, 27); }
    if (p.spin) { g.translate(0, -16); g.rotate(p.spin); g.translate(0, 16); }
    const run = p.run || 0, ph = p.phase || 0;
    const bob = run ? Math.abs(Math.sin(ph * 1.6)) * 3.4 * run : Math.sin(t * 4) * .5;
    // legs
    const lift = Math.sin(ph * 1.6) * 7 * run, air = p.z > 3;
    for (const [lx, o] of [[-3.5, 1], [3.5, -1]]) {
      const fx = lx + lift * o + (p.dead ? Math.sin(t * 5 + lx) * 1.5 : 0), fy = air ? -1 + 3 * o : -Math.max(0, lift * o) * .55;
      line(g, INK, 5, lx, -9 - bob, fx, fy - 1); line(g, INK, 5, fx - 2, fy, fx + 4.5, fy);
      line(g, '#ff9d2e', 2.4, lx, -9 - bob, fx, fy - 1); line(g, '#ff9d2e', 2.4, fx - 2, fy, fx + 4.5, fy);
    }
    g.translate(0, -bob - 5);
    const q = p.squash || 0; g.scale(1 + q, 1 - q);
    g.rotate(p.lean || 0);
    const peck = p.peck || 0, hx = 11 + peck * 9, hy = -26 + peck * 21 + (p.tired ? 4 : 0);
    const flap = p.flap || 0;
    // outline pass, then fill pass, so the whole bird reads as one shape
    const tail = [[-17, -18, 8, 4.6, -.5], [-19, -12.5, 7.5, 4.2, -.1], [-15, -23, 7.5, 4.4, -1]];
    for (const o of tail) { fillEll(g, INK, o[0], o[1], o[2] + 2.4, o[3] + 2.4, o[4] + Math.sin(t * 9 + o[1]) * .08); }
    const comb = [[hx - 4, hy - 8.5, 3.4], [hx + .3, hy - 10.8, 4], [hx + 4.4, hy - 8.4, 3]];
    if (L.hat !== 'tophat' && L.hat !== 'helmet' && L.hat !== 'mohawk') for (const c of comb) fillEll(g, INK, c[0], c[1], c[2] + 2.2, c[2] + 2.2);
    const shape = () => { g.beginPath(); g.moveTo(-15, -13); g.bezierCurveTo(-16, -1, 12, 2, 14, -11); g.bezierCurveTo(16, -16, hx + 8, hy + 6, hx + 7.6, hy); g.bezierCurveTo(hx + 7, hy - 10, hx - 8, hy - 10, hx - 7.6, hy); g.bezierCurveTo(hx - 8, hy + 8, -4, -19, -15, -13); g.closePath(); };
    g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round'; shape(); g.stroke();
    for (const o of tail) fillEll(g, L.tail, o[0], o[1], o[2], o[3], o[4] + Math.sin(t * 9 + o[1]) * .08);
    if (L.hat !== 'tophat' && L.hat !== 'helmet' && L.hat !== 'mohawk') for (const c of comb) fillEll(g, '#f0383f', c[0], c[1], c[2], c[2]);
    // wattle + beak
    fillEll(g, INK, hx + 6, hy + 7, 3.6, 4.8); fillEll(g, '#f0383f', hx + 6, hy + 7, 2, 3.2);
    const open = p.open || 0;
    g.fillStyle = '#ffb02e'; g.strokeStyle = INK; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(hx + 5, hy - 3); g.lineTo(hx + 16, hy + 1 - open * 4); g.lineTo(hx + 5, hy + 2); g.closePath(); g.stroke(); g.fill();
    g.fillStyle = '#ee8a1c'; g.beginPath(); g.moveTo(hx + 5, hy + 1.5); g.lineTo(hx + 13, hy + 2.5 + open * 5); g.lineTo(hx + 5, hy + 5); g.closePath(); g.stroke(); g.fill();
    g.fillStyle = L.body; shape(); g.fill();
    // belly shade + shine
    g.save(); shape(); g.clip(); fillEll(g, 'rgba(90,40,60,.13)', -2, 1, 20, 8); fillEll(g, 'rgba(255,255,255,.35)', hx - 3, hy - 5, 4, 2.6, -.4); fillEll(g, 'rgba(255,255,255,.22)', -2, -14, 11, 3.6, -.25); g.restore();
    // wing
    g.save(); g.translate(-6, -14); g.rotate(-.15 - flap * 1.5);
    g.fillStyle = L.wing; g.strokeStyle = INK; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(5, -4); g.bezierCurveTo(2, -9, -13, -7, -15, 0); g.lineTo(-10.5, .8); g.lineTo(-11, 4.4); g.lineTo(-5.6, 3.6); g.bezierCurveTo(-1, 8, 7, 3, 5, -4); g.closePath(); g.stroke(); g.fill();
    g.restore();
    // face
    const ex = hx + 1.6, ey = hy - 1.6, panic = p.panic || 0;
    if (p.dizzy) { line(g, INK, 2, ex - 3, ey - 3, ex + 3, ey + 3); line(g, INK, 2, ex + 3, ey - 3, ex - 3, ey + 3); }
    else {
      const er = 4 + panic * 1.5;
      fillEll(g, INK, ex, ey, er + 1.2, er + 1.2); fillEll(g, '#fff', ex, ey, er, er);
      fillEll(g, INK, ex + 1.4, ey + .3, 2.3 - panic * .9, 2.3 - panic * .9);
      if (Math.sin(t * 1.3 + (L.name || '').length * 1.9) > .985 && panic < .3) { fillEll(g, L.wing, ex, ey, er + .4, er + .4); line(g, INK, 1.8, ex - er, ey, ex + er, ey + .6); }
      else if (p.smug || p.tired) { // heavy, unimpressed eyelid
        g.save(); ell(g, ex, ey, er + .4, er + .4); g.clip(); g.fillStyle = L.wing; g.fillRect(ex - 8, ey - 8, 16, p.tired ? 9.5 : 7.6); g.restore();
        line(g, INK, 1.8, ex - er - .6, ey - .8, ex + er + 1, ey + (p.smug ? .8 : .8));
      } else if (panic < .3) line(g, INK, 1.7, ex - 3.6, ey - 5.4, ex + 3.6, ey - 4);
    }
    hat(g, L.hat, hx, hy);
    if (p.tired) { fillEll(g, '#ff7b8e', hx + 9, hy + 6.5, 2, 3.4); }
    g.restore();
    if (p.tired || panic > .55) { // sweat
      for (let i = 0; i < 2; i++) { const u = (t * 2.2 + i * .5) % 1; fillEll(g, `rgba(90,190,255,${1 - u})`, x - p.face * (4 + u * 14 + i * 5), y - (p.z || 0) - 38 * s - Math.sin(u * 3) * 8, 2, 3); }
    }
  }
  function hat(g, h, x, y) {
    g.lineJoin = 'round';
    if (h === 'shades') { line(g, INK, 2.4, x - 8, y - 3, x + 2, y - 2); g.fillStyle = INK; rr(g, x - 3, y - 6, 11, 7.6, 3); g.fill(); line(g, '#8de4ff', 1.6, x, y - 3.8, x + 2.4, y - 1.6); }
    if (h === 'headband') { line(g, INK, 6, x - 7, y - 5, x + 6.6, y - 5.4); line(g, INK, 5, x - 7, y - 5, x - 15, y - 1); line(g, '#e6323c', 3, x - 7, y - 5, x + 6.6, y - 5.4); line(g, '#e6323c', 2.4, x - 7, y - 5, x - 15, y - 1); line(g, '#e6323c', 2.4, x - 7, y - 5, x - 14, y - 7); }
    if (h === 'mask') { g.save(); g.globalCompositeOperation = 'destination-over'; g.restore(); line(g, INK, 3.4, x - 8, y - 2, x - 14, y + 1); g.strokeStyle = INK; g.lineWidth = 3; ell(g, x + 1.6, y - 1.6, 5.8, 4.8); g.stroke(); line(g, INK, 4, x - 8, y - 2, x - 4, y - 2); }
    if (h === 'tophat') { g.fillStyle = '#2c2638'; g.strokeStyle = INK; g.lineWidth = 2; g.save(); g.translate(x - 1, y - 8); g.rotate(-.16); rr(g, -7, -15, 14, 15, 2); g.fill(); g.stroke(); g.fillStyle = '#e6323c'; g.fillRect(-7, -5, 14, 3.6); g.fillStyle = '#2c2638'; rr(g, -11.5, -2, 23, 4, 2); g.fill(); g.stroke(); g.restore(); }
    if (h === 'helmet') { g.fillStyle = '#b9c3cf'; g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y - 4, 9.4, Math.PI, 0); g.closePath(); g.stroke(); g.fill(); line(g, INK, 6, x, y - 14, x - 9, y - 17); line(g, '#e6323c', 3.4, x, y - 14, x - 9, y - 17); line(g, '#ffd23e', 2.4, x - 8.6, y - 4.6, x + 8.6, y - 4.6); }
    if (h === 'mohawk') for (const [w, c] of [[7, INK], [3.8, '#9d59c4']]) for (let i = -1; i < 3; i++) line(g, c, w, x - 3 + i * 3, y - 8, x - 7 + i * 3.6, y - 16 + Math.abs(i) * 1.4);
    if (h === 'scarf') { line(g, INK, 8, x - 9, y + 10, x + 7, y + 11); line(g, INK, 7, x - 8, y + 11, x - 17, y + 17); line(g, '#e6323c', 4.6, x - 9, y + 10, x + 7, y + 11); line(g, '#e6323c', 3.6, x - 8, y + 11, x - 17, y + 17); }
    if (h === 'fangs') { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 1.4; for (const o of [7.5, 11]) { g.beginPath(); g.moveTo(x + o - 1.5, y + 2); g.lineTo(x + o + 1.5, y + 2); g.lineTo(x + o, y + 8); g.closePath(); g.stroke(); g.fill(); } g.fillStyle = '#8d1f38'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - 4, y + 12); g.lineTo(x - 13, y - 9); g.quadraticCurveTo(x - 20, y + 6, x - 22, y + 22); g.closePath(); g.stroke(); g.fill(); }
    if (h === 'crown') { g.fillStyle = '#fff3a8'; g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x - 7, y - 7); g.lineTo(x - 9, y - 17); g.lineTo(x - 3.5, y - 12); g.lineTo(x, y - 19); g.lineTo(x + 3.5, y - 12); g.lineTo(x + 9, y - 17); g.lineTo(x + 7, y - 7); g.closePath(); g.stroke(); g.fill(); fillEll(g, '#e6323c', x, y - 10, 1.8, 1.8); }
  }

  /* ---------- rooster ---------- */
  function rooster(g, x, y, p) {
    const t = p.t; shadow(g, x, y + 1, 20 * (1 - Math.min(.5, p.z / 120)), 7);
    g.save(); g.translate(x, y - p.z); g.scale(p.face * 1.18, 1.18);
    const bob = Math.abs(Math.sin(p.phase * 1.4)) * 3 * p.run, st = Math.sin(p.phase * 1.4) * 8 * p.run;
    for (const o of [1, -1]) { const fx = o * 4 + st * o, fy = -Math.max(0, st * o) * .5; for (const [w, c] of [[5.6, INK], [2.8, '#ffb02e']]) { line(g, c, w, o * 4, -10 - bob, fx, fy); line(g, c, w, fx - 3, fy, fx + 5, fy); } }
    g.translate(0, -bob - 5); g.scale(1 + p.squash, 1 - p.squash);
    const feathers = [[-.2, '#1f8a70'], [-.62, '#2b5fa8'], [-1.02, '#1f8a70'], [-1.4, '#7a3fa0']];
    for (const [w, k] of [[11, 1], [6.4, 0]]) for (const [a, c] of feathers) { g.strokeStyle = k ? INK : c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(-12, -14); g.quadraticCurveTo(-12 - Math.cos(a) * 14, -14 + Math.sin(a) * 26, -14 - Math.cos(a) * 20, -8 + Math.sin(a) * 17 + Math.sin(t * 10) * 1.2); g.stroke(); }
    const body = () => { g.beginPath(); g.moveTo(-15, -14); g.bezierCurveTo(-15, 1, 14, 3, 16, -12); g.bezierCurveTo(18, -22, 20, -26, 19, -32); g.bezierCurveTo(18, -42, 3, -42, 3, -32); g.bezierCurveTo(1, -22, -6, -20, -15, -14); g.closePath(); };
    for (const [w, c] of [[8.6, INK], [5, '#ff2f3b']]) for (const a of [[4, -39, 2, -46], [9, -41, 9, -50], [15, -40, 17, -48]]) line(g, c, w, ...a);
    g.strokeStyle = INK; g.lineWidth = 5; body(); g.stroke(); g.fillStyle = '#b3322c'; body(); g.fill();
    g.save(); body(); g.clip(); g.fillStyle = '#ff9d2e'; g.beginPath(); g.moveTo(-4, -44); g.lineTo(24, -44); g.lineTo(24, -20); for (let i = 0; i < 5; i++) { g.lineTo(18 - i * 5, -13 - (i % 2) * -4); g.lineTo(15.5 - i * 5, -19); } g.closePath(); g.fill(); g.restore();
    g.save(); g.translate(-3, -13); g.rotate(-.2 - p.flap * 1.4); g.fillStyle = '#7a1f2b'; g.strokeStyle = INK; g.lineWidth = 2.2; ell(g, -5, 0, 11, 6.4); g.stroke(); g.fill(); g.restore();
    fillEll(g, INK, 17, -23, 4.4, 6.2); fillEll(g, '#ff2f3b', 17, -23, 2.8, 4.6);
    g.fillStyle = '#ffd23e'; g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(17, -36); g.lineTo(31, -30 - p.open * 5); g.lineTo(17, -28); g.closePath(); g.stroke(); g.fill();
    g.beginPath(); g.moveTo(17, -30); g.lineTo(27, -27 + p.open * 5); g.lineTo(17, -26); g.closePath(); g.stroke(); g.fill();
    fillEll(g, INK, 13, -33, 5.2, 5.2); fillEll(g, '#fff', 13, -33, 4, 4); fillEll(g, '#d10f1f', 14.4, -32.6, 2.1, 2.1); line(g, INK, 3.4, 7, -40, 18.5, -34.6);
    g.restore();
    if (p.mad) for (let i = 0; i < 3; i++) { const u = (t * 1.6 + i / 3) % 1; fillEll(g, `rgba(255,255,255,${.8 * (1 - u)})`, x + (i - 1) * 12, y - 62 - u * 16 - p.z, 3 + u * 4, 3 + u * 4); }
  }

  /* ---------- farmer ---------- pose: {face, phase, run, state, ang, st, squash, t, reach, cheer, z, back} */
  const PEOPLE = {
    earl: {},
    mae: { skin: '#ffd2ab', skin2: '#f0a98a', shirt: '#a77bd6', shirt2: '#8258b5', denim: '#ef8fb0', denim2: '#6f5a8c', boot: '#5a4a6b', hair: '#dcd8e6', style: 'bun' },
    dee: { skin: '#a86b40', skin2: '#8c5430', shirt: '#ffb52e', shirt2: '#e0912a', denim: '#2c9a92', denim2: '#1f6f74', boot: '#7a3b2b', hair: '#33201c', style: 'tails' },
    robo: { skin: '#c3d0dc', skin2: '#ff5148', shirt: '#93a7ba', shirt2: '#74889c', denim: '#5d7690', denim2: '#43586e', boot: '#39424f', hair: '#7d8fa3', style: 'robo' },
    scarecrow: { skin: '#e9cd92', skin2: '#e0662e', shirt: '#7d9a4b', shirt2: '#5f7a38', denim: '#9a6b45', denim2: '#75502f', boot: '#e3ab3c', hair: '#e3ab3c', style: 'scare' },
    yeti: { skin: '#a9d0f0', skin2: '#6fa6d6', shirt: '#f2f8ff', shirt2: '#cfe0f0', denim: '#e4eef8', denim2: '#bfd3e6', boot: '#6fa6d6', hair: '#ffffff' },
    vampire: { skin: '#e9e4f2', skin2: '#c9b9dc', shirt: '#8d1f38', shirt2: '#661428', denim: '#3a3150', denim2: '#292239', boot: '#221c30', hair: '#2c2438', style: 'vamp' },
    zombie: { skin: '#a5d184', skin2: '#7fae62', shirt: '#8b6f9c', shirt2: '#6b5480', denim: '#5b6b78', denim2: '#465360', boot: '#4a3b35', hair: '#4c5a3c', style: 'zombie' },
    alien: { skin: '#b79cf5', skin2: '#9878e0', shirt: '#4fd6c2', shirt2: '#33ab9b', denim: '#e8ecf5', denim2: '#b9c0d6', boot: '#e0609a', hair: '#9878e0', style: 'alien' },
    golden: { skin: '#ffd84f', skin2: '#f5b51f', shirt: '#ffc62b', shirt2: '#e39d10', denim: '#ffe48a', denim2: '#e8b22c', boot: '#c9820c', hair: '#c9820c' },
  };
  const EARL = { skin: '#ffc793', skin2: '#f2a56c', shirt: '#e8433f', shirt2: '#bf2c36', denim: '#3f74d6', denim2: '#2c55ab', boot: '#6b4023', hat: '#ffd76a', hat2: '#e3ab3c', hair: '#8a4b25', style: 'tache' };
  let C = EARL, HAT = 'straw';
  const dress = o => { C = Object.assign({}, EARL, PEOPLE[o && o.who]); HAT = (o && o.hat) || 'straw'; };
  function straw(g, x, y, s, fromAbove) {
    g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = INK; g.lineWidth = 2.6;
    if (fromAbove) { fillEll(g, INK, 0, 0, 20.4, 18.4); fillEll(g, C.hat, 0, 0, 18, 16); g.strokeStyle = C.hat2; g.lineWidth = 1.6; ell(g, 0, 0, 14.4, 12.6); g.stroke(); fillEll(g, '#d8344a', 0, 0, 11, 10); fillEll(g, '#ffe08a', 0, -1, 8.6, 7.8); }
    else {
      fillEll(g, INK, 0, 0, 23, 8.6); fillEll(g, C.hat, 0, 0, 20.6, 6.3); fillEll(g, C.hat2, 0, 1.6, 17, 3.6);
      g.beginPath(); g.moveTo(-11.6, 0); g.bezierCurveTo(-12, -17, -7, -18, 0, -15.5); g.bezierCurveTo(7, -18, 12, -17, 11.6, 0); g.quadraticCurveTo(0, 5, -11.6, 0); g.closePath(); g.lineWidth = 5; g.stroke(); g.fillStyle = C.hat; g.fill();
      g.save(); g.clip(); g.fillStyle = '#d8344a'; g.fillRect(-14, -5, 28, 5.4); fillEll(g, 'rgba(255,255,255,.4)', -5, -12, 4, 2.4, -.4); g.restore();
    }
    g.restore();
  }
  /* Every hat but the straw one, drawn from the front. Origin is the brim. */
  function wear(g, h, x, y, s = 1, t = 0) {
    g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 5;
    const fill = c => { g.stroke(); g.fillStyle = c; g.fill(); }, thin = c => { g.lineWidth = 2.6; fill(c); };
    if (h === 'propeller') {
      g.beginPath(); g.arc(0, 1, 12.6, Math.PI, 0); g.closePath(); fill('#3f9ae0'); g.save(); g.clip(); g.fillStyle = '#ffd23e'; g.fillRect(-4.4, -14, 8.8, 16); g.fillStyle = '#e6323c'; g.fillRect(-13, -14, 5, 16); g.fillRect(8, -14, 5, 16); g.restore(); line(g, INK, 8, 2, 2, 19, 2.5); line(g, '#e6323c', 4, 2, 2, 19, 2.5);
      line(g, INK, 3.4, 0, -12, 0, -19); const w = 4 + 13 * Math.abs(Math.cos(t * 15)); fillEll(g, INK, 0, -20, w + 2, 4.2); fillEll(g, '#ffd23e', 0, -20, w, 2.2);
    } else if (h === 'chef') { rr(g, -10.5, -12, 21, 13, 3); g.stroke(); for (const [a, b, r] of [[-9, -18, 8.6], [9, -18, 8.6], [0, -22, 10]]) fillEll(g, INK, a, b, r + 2.4, r + 2.4); for (const [a, b, r] of [[-9, -18, 8.6], [9, -18, 8.6], [0, -22, 10]]) fillEll(g, '#fff', a, b, r, r); g.fillStyle = '#fff'; rr(g, -10.5, -14, 21, 15, 3); g.fill(); line(g, '#cfc6d8', 1.8, -4, -10, -4, -3); line(g, '#cfc6d8', 1.8, 4, -10, 4, -3);
    } else if (h === 'cone') { g.beginPath(); g.moveTo(-10, 0); g.lineTo(-3, -30); g.lineTo(3, -30); g.lineTo(10, 0); g.closePath(); fill('#ff7a1f'); g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(-12, -21, 24, 5); g.fillRect(-12, -11, 24, 5); g.restore(); g.lineWidth = 5; rr(g, -16, -2, 32, 5, 2); fill('#e0611a');
    } else if (h === 'viking') { for (const o of [-1, 1]) for (const [w, c] of [[10, INK], [5.6, '#fff3d6']]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(o * 11, -4); g.quadraticCurveTo(o * 24, -4, o * 21, -20); g.stroke(); } g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 13, Math.PI, 0); g.closePath(); fill('#b9c3cf'); line(g, INK, 6.6, -12.4, 0, 12.4, 0); line(g, '#d99a2b', 3.6, -12.4, 0, 12.4, 0); line(g, '#d99a2b', 3.4, 0, -11, 0, -2);
    } else if (h === 'pirate') { g.beginPath(); g.moveTo(-21, 1); g.bezierCurveTo(-20, -14, -10, -11, 0, -23); g.bezierCurveTo(10, -11, 20, -14, 21, 1); g.quadraticCurveTo(0, -7, -21, 1); g.closePath(); fill('#3b3346'); fillEll(g, '#fff', 0, -12, 4, 3.6); g.fillStyle = '#fff'; g.fillRect(-2, -10, 4, 3.4); fillEll(g, INK, -1.5, -12, 1.1, 1.2); fillEll(g, INK, 1.5, -12, 1.1, 1.2);
    } else if (h === 'crown') { g.beginPath(); g.moveTo(-12, 1); g.lineTo(-14, -15); g.lineTo(-6, -7); g.lineTo(0, -19); g.lineTo(6, -7); g.lineTo(14, -15); g.lineTo(12, 1); g.closePath(); fill('#ffd23e'); fillEll(g, '#e6323c', 0, -4, 2.4, 2.4); fillEll(g, '#4fb4f0', -7.4, -3, 1.8, 1.8); fillEll(g, '#4fb4f0', 7.4, -3, 1.8, 1.8);
    } else if (h === 'cowboy') { g.beginPath(); g.moveTo(-11, 0); g.bezierCurveTo(-12, -20, -5, -20, 0, -15); g.bezierCurveTo(5, -20, 12, -20, 11, 0); g.closePath(); fill('#a8693a'); g.save(); g.clip(); g.fillStyle = '#5e3518'; g.fillRect(-13, -5, 26, 4); g.restore(); g.lineWidth = 5; g.beginPath(); g.moveTo(-23, -8); g.quadraticCurveTo(-14, 3, 0, 2); g.quadraticCurveTo(14, 3, 23, -8); g.quadraticCurveTo(19, 7, 0, 7); g.quadraticCurveTo(-19, 7, -23, -8); g.closePath(); fill('#bd7a45');
    } else if (h === 'pumpkin') { line(g, INK, 7, 1, -22, 4, -30); line(g, '#5bb544', 3.6, 1, -22, 4, -30); for (const [x, r] of [[-8, 9], [9, 9], [0, 10]]) fillEll(g, INK, x, -11, r + 2.4, 14.4); for (const [x, r, c] of [[-8, 9, '#ee7d1e'], [9, 9, '#ee7d1e'], [0, 10, '#ff9632']]) fillEll(g, c, x, -11, r, 12); g.fillStyle = INK; for (const o of [-1, 1]) { g.beginPath(); g.moveTo(1 + o * 9, -12); g.lineTo(1 + o * 3, -12); g.lineTo(1 + o * 6, -18); g.fill(); } g.beginPath(); g.moveTo(-8, -8); g.lineTo(-3, -5); g.lineTo(1, -8); g.lineTo(5, -5); g.lineTo(10, -8); g.quadraticCurveTo(1, 3, -8, -8); g.fill();
    } else if (h === 'party') { g.beginPath(); g.moveTo(-10, 1); g.lineTo(1, -27); g.lineTo(11, 1); g.quadraticCurveTo(0, 5, -10, 1); g.closePath(); fill('#ff7ab8'); g.save(); g.clip(); for (let i = 0; i < 4; i++) line(g, ['#ffe14d', '#7de3ff'][i % 2], 3, -14, -2 - i * 7, 14, -8 - i * 7); g.restore(); for (let i = 0; i < 7; i++) line(g, '#ffe14d', 2.6, 1, -28, 1 + Math.cos(i * .9) * 6, -28 + Math.sin(i * .9) * 6);
    } else if (h === 'tophat') { rr(g, -10.5, -24, 21, 24, 3); fill('#3b3346'); g.fillStyle = '#e6323c'; g.fillRect(-10.5, -8, 21, 5); fillEll(g, 'rgba(255,255,255,.25)', -5, -16, 2, 6); g.lineWidth = 5; rr(g, -18, -2, 36, 5, 2.5); fill('#3b3346');
    } else if (h === 'wizard') { g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(-5, -18, 6, -33); g.quadraticCurveTo(5, -22, 13, 0); g.closePath(); fill('#5b4fc4'); star(g, -3, -8, 4.2, '#ffe14d', .2); star(g, 5, -15, 3, '#ffe14d', .6); g.lineWidth = 5; ell(g, 0, 1, 20, 4.6); fill('#6f63dc');
    } else if (h === 'halo') { const b = Math.sin(t * 3) * 1.5; g.strokeStyle = INK; g.lineWidth = 8.4; ell(g, 0, -12 + b, 14, 4.6); g.stroke(); g.strokeStyle = '#ffe14d'; g.lineWidth = 4; g.stroke(); g.strokeStyle = 'rgba(255,244,170,.5)'; g.lineWidth = 11; g.stroke();
    } else if (h === 'astro') { g.beginPath(); g.arc(1, 8, 18.5, 0, TAU); g.lineWidth = 7; g.stroke(); g.lineWidth = 3.4; g.strokeStyle = '#f4f7fb'; g.stroke(); g.fillStyle = 'rgba(150,220,255,.28)'; g.fill(); fillEll(g, 'rgba(255,255,255,.75)', -7, -1, 3, 5.6, .6); rr(g, -17, 5, 6, 9, 2); g.strokeStyle = INK; g.lineWidth = 4; fill('#ff7a1f');
    } else if (h === 'chicken') chicken(g, -2, 3 + Math.sin(t * 9), { face: 1, look: { body: '#fffaf0', wing: '#f0e2cc', tail: '#e9d8bd' }, t, z: 0, smug: true, noShadow: true, scale: .78, flap: .1 });
    g.restore();
  }
  function lid(g, x, y, s, above, t) { if (HAT === 'straw') straw(g, x, y, s, above); else wear(g, HAT, x, y + (above ? 5 : 1), s * (HAT === 'chicken' && above ? .85 : 1), t); }
  /* A still portrait, for the wardrobe tiles. */
  function head(g, outfit, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); farmer(g, 0, 0, { state: 'run', st: 0, ang: 0, face: 1, phase: 0, run: 0, squash: 0, t: 0, reach: 0, outfit }); g.restore(); }
  function farmer(g, x, y, p) {
    dress(p.outfit);
    const flat = p.state === 'dive' || p.state === 'down', t = p.t;
    if (flat) return prone(g, x, y, p);
    shadow(g, x, y + 1, 20, 7.5);
    g.save(); g.translate(x, y); g.scale(p.face * (1 + p.squash), 1 - p.squash);
    if (p.state === 'bonk') { g.translate(0, -26); g.rotate(Math.sin(t * 16) * .28); g.translate(0, 26); }
    const s = Math.sin(p.phase * 1.55), run = p.run, bob = Math.abs(Math.cos(p.phase * 1.55)) * 4 * run + (run ? 0 : Math.sin(t * 3) * .7);
    // legs
    for (const o of [-1, 1]) {
      const kx = o * 5.5 * (1 - run * .5) + s * o * 9 * run, ky = -4 - Math.max(0, -s * o) * 8 * run;
      line(g, INK, 13.6, o * 5.5, -19 - bob, kx, ky - 3); line(g, C.denim2, 9, o * 5.5, -19 - bob, kx, ky - 3);
      line(g, INK, 11.5, kx, ky + .5, kx + 5, ky + .5); line(g, C.boot, 7, kx, ky + .5, kx + 5, ky + .5);
    }
    g.translate(0, -bob); g.rotate(run * .12 + (p.cheer ? -.1 : 0));
    const arm = (sx, o) => {
      let hx, hy;
      if (p.cheer) { hx = sx + o * 9; hy = -62 - Math.sin(t * 22) * 2; }
      else if (p.reach > 0) { hx = lerp(sx - s * o * 11 * run, sx + 21, p.reach); hy = lerp(-23, -34 + o * 4 + Math.sin(t * 24 + o) * 3, p.reach); }
      else { hx = sx + o * 3 * (1 - run) - s * o * 13 * run; hy = -22 - Math.abs(s) * 6 * run; }
      line(g, INK, 12, sx, -36, hx, hy); line(g, o > 0 ? C.shirt : C.shirt2, 7.6, sx, -36, hx, hy);
      fillEll(g, INK, hx, hy, 6.4, 6.4); fillEll(g, C.skin, hx, hy, 4.4, 4.4);
    };
    arm(-9, -1);
    // torso
    g.strokeStyle = INK; g.lineWidth = 5; rr(g, -13, -43, 26, 28, 10); g.stroke(); g.fillStyle = C.shirt; g.fill();
    g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.6; g.beginPath(); for (let i = -12; i < 14; i += 6) { g.moveTo(i, -44); g.lineTo(i, -14); g.moveTo(-14, -44 + (i + 12)); g.lineTo(14, -44 + (i + 12)); } g.stroke();
    g.fillStyle = C.denim; g.fillRect(-14, -27, 28, 14); if (!p.back) { g.fillRect(-7, -36, 16, 12); }
    g.restore();
    if (p.back) { line(g, C.denim, 4.4, -7, -27, 7, -42); line(g, C.denim, 4.4, 7, -27, -7, -42); }
    else { line(g, C.denim, 4, -6, -34, -8, -42); line(g, C.denim, 4, 8, -34, 8, -42); fillEll(g, '#ffd23e', -5, -34, 1.9, 1.9); fillEll(g, '#ffd23e', 7, -34, 1.9, 1.9); }
    if (!p.back) arm(10, 1);
    // head
    if (C.style === 'bun') { fillEll(g, INK, -11, -60, 7.6, 7.2); fillEll(g, C.hair, -11, -60, 5.2, 4.8); }
    if (C.style === 'tails') { const w = Math.sin(p.phase * 1.55) * 3 * run; for (const o of p.back ? [-1, 1] : [-1]) for (const [b, c] of [[10, INK], [6, C.hair]]) line(g, c, b, o * 12, -51, o * 16 - w, -42, o * 14 - w * 2, -36); }
    fillEll(g, INK, 1, -53, 14.4, 13.4); fillEll(g, p.back ? C.hair : C.skin, 1, -53, 12, 11);
    if (p.back) { g.save(); ell(g, 1, -53, 12, 11); g.clip(); g.fillStyle = C.skin; g.fillRect(-14, -48, 30, 8); g.restore(); arm(10, 1); }
    else {
      fillEll(g, 'rgba(240,90,70,.3)', -4, -49.5, 3.4, 2.4);
      const wide = p.state === 'bonk';
      if (wide) for (const ex of [1, 9]) { line(g, INK, 1.8, ex - 2.4, -57.4, ex + 2.4, -52.6); line(g, INK, 1.8, ex + 2.4, -57.4, ex - 2.4, -52.6); }
      else if (C.style === 'alien') { fillEll(g, INK, 1.5, -55, 4.6, 5.6, -.25); fillEll(g, INK, 10, -55, 3.7, 5.4, .2); fillEll(g, '#fff', 2.8, -57, 1.3, 1.6); fillEll(g, '#fff', 10.8, -57, 1.1, 1.5); }
      else { fillEll(g, '#fff', 2, -55, 2.9, 3.5); fillEll(g, '#fff', 9, -55, 2.6, 3.4); fillEll(g, INK, 3.1, -54.6, 1.6, 2); fillEll(g, INK, 9.9, -54.6, 1.5, 2); line(g, C.hair, 2.6, -1.4, -59.6 - (p.cheer ? 2 : 0), 4, p.cheer ? -61 : -58); line(g, C.hair, 2.6, 7.4, p.cheer ? -61 : -58, 12, -59.6 - (p.cheer ? 1 : 0)); }
      if (C.style === 'bun' || C.style === 'tails') { g.save(); ell(g, 1, -53, 12, 11); g.clip(); fillEll(g, C.hair, -9, -58, 8, 10); fillEll(g, C.hair, 2, -65, 14, 5.4); g.restore(); }
      if (C.style === 'bun' && !wide) for (const ex of [2, 10]) { g.strokeStyle = INK; g.lineWidth = 1.7; ell(g, ex, -55, 4.3, 4.6); g.stroke(); }
      if (C.style === 'scare') { for (let i = 0; i < 4; i++) line(g, C.hair, 2.6, -10 + i * 2, -48 + i, -15 + i * 3, -41 + i * 2); line(g, INK, 1.6, -4, -46, 13, -46); for (let i = 0; i < 5; i++) line(g, INK, 1.5, -3 + i * 3.8, -48, -3 + i * 3.8, -44); }
      if (C.style === 'vamp') { g.fillStyle = C.hair; g.beginPath(); g.moveTo(-11, -56); g.lineTo(3, -57); g.lineTo(7, -53); g.lineTo(11, -57); g.lineTo(13, -57); g.lineTo(10, -66); g.lineTo(-8, -66); g.fill(); line(g, INK, 1.8, 3, -45.6, 12, -45.6); g.fillStyle = '#fff'; for (const q of [5, 10]) { g.beginPath(); g.moveTo(q - 1.4, -45); g.lineTo(q + 1.4, -45); g.lineTo(q, -40.6); g.fill(); } }
      if (C.style === 'zombie') { line(g, INK, 1.5, -8, -55, -3, -51); line(g, INK, 1.4, -7.4, -51.6, -4.4, -54.6); fillEll(g, '#ffe96b', 2, -55, 3.4, 4); fillEll(g, INK, 2.6, -54.6, 1.2, 1.4); g.fillStyle = '#fff'; g.fillRect(6, -45, 2.6, 3); }
      if (C.style === 'robo') { g.fillStyle = INK; rr(g, -5, -60, 19, 9, 4); g.fill(); g.fillStyle = wide ? '#ffd23e' : '#5df0e0'; const bl = Math.sin(t * 1.7) > .97 ? .6 : 4.4; g.fillRect(-1, -55.5 - bl / 2, 4.6, bl); g.fillRect(7, -55.5 - bl / 2, 4.6, bl); for (let i = 0; i < 4; i++) line(g, INK, 1.5, 1 + i * 3, -46.6, 1 + i * 3, -44); }
      else if (!['tache', 'scare', 'zombie', 'vamp'].includes(C.style)) { if (p.cheer) fillEll(g, INK, 8, -44.6, 3.6, 2.4); else line(g, INK, 1.9, 3.6, -45.4, 7.6, -44, 11, -45.8); fillEll(g, 'rgba(240,90,70,.3)', 13, -48, 2.4, 2); }
      // moustache, then nose
      if (C.style === 'tache') { const mw = Math.sin(t * (run ? 20 : 3)) * .8;
      g.fillStyle = C.hair; g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(7, -50); g.bezierCurveTo(1, -52, -5, -48, -8, -44 + mw); g.bezierCurveTo(-3, -42, 3, -42, 7, -45.5); g.bezierCurveTo(11, -42, 16, -42.4, 18.5, -45 + mw); g.bezierCurveTo(16, -49, 12, -52, 7, -50); g.closePath(); g.stroke(); g.fill(); }
      const ns = C.style === 'tache' ? 1 : C.style === 'robo' ? .5 : .66; fillEll(g, INK, 8, -50.4, 3.9 * ns + 1.4, 3.1 * ns + 1.4); fillEll(g, C.skin2, 8, -50.4, 3.9 * ns, 3.1 * ns); if (ns === 1) fillEll(g, 'rgba(255,255,255,.5)', 9, -51.6, 1.2, .9);
    }
    if (C.style === 'alien') for (const o of [-1, 1]) { const w = Math.sin(t * 5 + o) * 2; line(g, INK, 4.4, o * 7, -62, o * 13 + w, -78); line(g, C.skin2, 1.8, o * 7, -62, o * 13 + w, -78); fillEll(g, INK, o * 13 + w, -79, 4.4, 4.4); fillEll(g, '#7df0dc', o * 13 + w, -79, 2.6, 2.6); }
    if (C.style === 'robo') { line(g, INK, 3.4, -6, -62, -9, -73); fillEll(g, INK, -9, -74, 4, 4); fillEll(g, Math.sin(t * 8) > 0 ? '#ff5148' : '#ffb0a8', -9, -74, 2.4, 2.4); }
    lid(g, 0, -61.5 + Math.sin(p.phase * 3.1) * 1.2 * run, 1, false, t);
    if (p.state === 'bonk') stars(g, 0, HAT === 'straw' ? -74 : -84, t);
    g.restore();
  }
  function prone(g, x, y, p) { // diving, or face down in the dirt
    const dive = p.state === 'dive', z = dive ? Math.sin(Math.min(1, p.st / CONFIG.dive.time) * Math.PI) * 15 : 0, t = p.t;
    const cx = Math.cos(p.ang), cy = Math.sin(p.ang);
    shadow(g, x - cx * 6, y + 1, 18 + Math.abs(cx) * 14, 9 + Math.abs(cy) * 12, .22);
    g.save(); g.translate(x, y - 7 - z); g.rotate(p.ang + Math.PI / 2);
    const str = dive ? 1.12 : 1 - Math.max(0, .18 - p.st) * 1.2; g.scale(2 - str, str);
    const kick = dive ? Math.sin(t * 40) * 2 : Math.sin(t * 9) * 3 * (p.st > .3 ? 1 : 0);
    for (const o of [-1, 1]) {
      line(g, INK, 13.4, o * 6, 14, o * (dive ? 7 : 12), 31 + kick * o); line(g, C.denim2, 9, o * 6, 14, o * (dive ? 7 : 12), 31 + kick * o);
      fillEll(g, INK, o * (dive ? 7 : 13), 36 + kick * o, 6.6, 7.6); fillEll(g, C.boot, o * (dive ? 7 : 13), 36 + kick * o, 4.4, 5.4);
      const ax = o * (dive ? 9 : 25), ay = dive ? -35 : -17;
      line(g, INK, 12, o * 10, -7, ax, ay); line(g, C.shirt, 7.6, o * 10, -7, ax, ay); fillEll(g, INK, ax, ay, 6.4, 6.4); fillEll(g, C.skin, ax, ay, 4.4, 4.4);
    }
    g.strokeStyle = INK; g.lineWidth = 5; rr(g, -13, -12, 26, 32, 10); g.stroke(); g.fillStyle = C.shirt; g.fill();
    g.save(); g.clip(); g.fillStyle = C.denim; g.fillRect(-14, 4, 28, 20); g.restore();
    line(g, C.denim, 4.4, -8, 5, 7, -10); line(g, C.denim, 4.4, 8, 5, -7, -10);
    fillEll(g, INK, 0, -17, 12.6, 12); fillEll(g, C.hair, 0, -17, 10.2, 9.6);
    if (dive) lid(g, 0, -16, .92, true, t);
    g.restore();
    if (!dive) { // the hat pops off and lands nearby
      const u = Math.min(1, p.st / .3); lid(g, x + cx * (18 + 18 * u), y - 8 + cy * (18 + 18 * u) - Math.sin(u * Math.PI) * 26, .9, true, t);
      if (p.st > .15) stars(g, x + cx * 8, y - 34, t);
    }
  }
  function star(g, x, y, r, c, a = 0) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .45 : r, b = a + i / 10 * TAU - Math.PI / 2; g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } g.closePath(); g.fill(); }
  function stars(g, x, y, t) { for (let i = 0; i < 4; i++) { const a = t * 6 + i * TAU / 4, py = y + Math.sin(a) * 5; star(g, x + Math.cos(a) * 18, py, 6.4, INK, a); star(g, x + Math.cos(a) * 18, py, 4.2, '#ffe14d', a); } }

  /* ---------- scenery ---------- */
  function hay(g, x, y, snowy) {
    const w = 60, h = 44; shadow(g, x + 3, y + 13, 36, 11);
    g.save(); g.translate(x - w / 2, y - h + 15);
    g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round'; rr(g, 0, 0, w, h, 8); g.stroke(); g.fillStyle = '#d99a2b'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#ffd35c'; g.fillRect(0, 0, w, 19); g.fillStyle = '#ffe694'; g.fillRect(0, 0, w, 5);
    g.lineCap = 'round'; for (let i = 0; i < 34; i++) { const sx = (i * 37 % 58) + 1, sy = (i * 23 % 42) + 1, top = sy < 19; line(g, top ? (i % 2 ? '#f0b93a' : '#fff0ae') : (i % 2 ? '#b87a1c' : '#f0b440'), 1.6, sx, sy, sx + 6 - i % 5, sy + (top ? 1.6 : 4)); }
    for (const sx of [15, 44]) { line(g, '#a8493a', 3, sx, 0, sx, 19, sx, h); }
    g.fillStyle = 'rgba(90,40,10,.25)'; g.fillRect(0, 19, w, 2); const hg = g.createLinearGradient(0, 0, w, 0); hg.addColorStop(0, 'rgba(255,250,200,.25)'); hg.addColorStop(.5, 'rgba(255,255,255,0)'); hg.addColorStop(1, 'rgba(110,40,30,.24)'); g.fillStyle = hg; g.fillRect(0, 0, w, h); if (snowy) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-2, -2); g.lineTo(-2, 9); for (let q = 0; q < w; q += 12) g.quadraticCurveTo(q + 6, 17 - (q % 5) * 2, q + 12, 9); g.lineTo(w + 2, -2); g.fill(); } g.restore();
    for (const [sx, sy, a] of [[-2, 30, -5], [w + 1, 36, 6], [10, -3, -3], [49, -3, 4]]) line(g, '#ffd35c', 2, sx, sy, sx + a, sy - 4);
    g.restore();
  }
  const post = (g, x, y, h = 30) => { g.strokeStyle = INK; g.lineWidth = 4.4; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x - 4, y - h + 4); g.lineTo(x, y - h - 1); g.lineTo(x + 4, y - h + 4); g.lineTo(x + 4, y); g.closePath(); g.stroke(); g.fillStyle = '#fffaf0'; g.fill(); g.fillStyle = 'rgba(80,60,110,.2)'; g.fillRect(x + 1, y - h + 4, 3, h - 4); };
  const rail = (g, x1, y1, x2, y2) => { line(g, INK, 8.4, x1, y1, x2, y2); line(g, '#fffaf0', 4.4, x1, y1, x2, y2); };
  function fence(g, f) {
    if (f.hor) {
      const a = f.x - f.hw, b = f.x + f.hw; g.fillStyle = 'rgba(38,52,20,.22)'; rr(g, a - 2, f.y, b - a + 8, 9, 4); g.fill();
      rail(g, a + 4, f.y - 8, b - 4, f.y - 8); rail(g, a + 4, f.y - 19, b - 4, f.y - 19);
      const n = Math.max(1, Math.round((b - a - 8) / 19)); for (let i = 0; i <= n; i++) post(g, lerp(a + 4, b - 4, i / n), f.y + 4);
    } else {
      const a = f.y - f.hh, b = f.y + f.hh; g.fillStyle = 'rgba(38,52,20,.22)'; rr(g, f.x, a, 11, b - a + 4, 4); g.fill();
      rail(g, f.x, a + 6, f.x, b - 14); const n = Math.max(1, Math.round((b - a - 25) / 21)); for (let i = 0; i <= n; i++) post(g, f.x, lerp(a + 25, b, i / n), 27);
    }
  }
  function mud(g, m) {
    const blob = (k, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, r = k * (1 + Math.sin(a * 3 + m.x) * .07 + Math.sin(a * 5 + m.y) * .05); g.lineTo(m.x + Math.cos(a) * m.rx * r, m.y + Math.sin(a) * m.ry * r); } g.closePath(); g.fill(); };
    blob(1.16, '#a9793f'); blob(1.05, '#6b4226'); blob(.86, '#7f5231');
    fillEll(g, 'rgba(255,235,210,.35)', m.x - m.rx * .35, m.y - m.ry * .38, m.rx * .28, m.ry * .13, -.1); fillEll(g, 'rgba(255,235,210,.22)', m.x + m.rx * .35, m.y + m.ry * .2, m.rx * .16, m.ry * .09);
    g.strokeStyle = '#5a351e'; g.lineWidth = 1.6; ell(g, m.x + m.rx * .1, m.y + m.ry * .35, 6, 2.6); g.stroke();
  }
  function corn(g, k, t) {
    const y = k.age < .45 ? -140 * (1 - (k.age / .45) ** 2) : 0; shadow(g, k.x, k.y + 3, 17, 6);
    for (let i = 0; i < 9; i++) if (y === 0) { const a = i * 2.4; fillEll(g, INK, k.x + Math.cos(a) * (12 + i), k.y + 2 + Math.sin(a) * (4 + i * .5), 3, 2.6); fillEll(g, '#ffd23e', k.x + Math.cos(a) * (12 + i), k.y + 1.6 + Math.sin(a) * (4 + i * .5), 1.9, 1.6); }
    g.save(); g.translate(k.x, k.y - 6 + y); g.rotate(-.5 + Math.sin(t * 5) * .07); const s = k.age < .6 && k.age > .45 ? 1.2 : 1; g.scale(s, 2 - s);
    fillEll(g, INK, 0, 0, 19, 9.6); fillEll(g, '#ffcf33', 0, 0, 16.8, 7.4);
    g.fillStyle = '#e79f16'; for (let i = -3; i <= 4; i++) for (let j = -1; j <= 1; j++) { ell(g, i * 4.1, j * 4.1, 1.1, 1.1); g.fill(); }
    g.fillStyle = '#5bb544'; g.strokeStyle = INK; g.lineWidth = 2.2; for (const o of [-1, 1]) { g.beginPath(); g.moveTo(-20, 0); g.quadraticCurveTo(-8, o * 15, 8, o * 9); g.quadraticCurveTo(-4, o * 3, -20, 0); g.closePath(); g.stroke(); g.fill(); }
    g.restore();
  }
  const THEMES = {
    barnyard: { a: '#84cc48', b: '#8ed752', patch: 'rgba(60,140,50,.13)', edge: '#b9c95a', path: '#dcc070', path2: '#e6cd82', pebble: '#c9a659', tuft: '#5fae38', tuft2: '#a6e46a', flowers: ['#fff', '#ffd9ec', '#fff27a'], eye: '#ffae2b', barn: '#c93a3a', sun: 'rgba(255,244,170,.3)', shade: 'rgba(20,70,60,.2)' },
    autumn: { a: '#c9b04a', b: '#d3bb55', patch: 'rgba(170,90,30,.15)', edge: '#bb9242', path: '#c98f55', path2: '#d6a067', pebble: '#a9713d', tuft: '#a68a2c', tuft2: '#e8d27a', flowers: ['#e8622c', '#f29a2e', '#c93a3a'], eye: '#8a3b1c', barn: '#a4452c', sun: 'rgba(255,220,130,.36)', shade: 'rgba(100,30,40,.2)' },
    snow: { a: '#dfeef8', b: '#eaf5fc', patch: 'rgba(120,160,210,.16)', edge: '#c3d6e6', path: '#c9c3bd', path2: '#d6d1cb', pebble: '#a9a29d', tuft: '#b3cbdd', tuft2: '#fff', flowers: ['#fff', '#cfe4f5', '#fff'], eye: '#fff', barn: '#b53440', sun: 'rgba(255,240,205,.4)', shade: 'rgba(70,90,160,.2)', snow: true },
    midnight: { a: '#2f6257', b: '#356b5e', patch: 'rgba(10,20,60,.2)', edge: '#4d6b5b', path: '#776f78', path2: '#878088', pebble: '#5f5964', tuft: '#24504a', tuft2: '#4f8c76', flowers: ['#c9d8ff', '#a9b8f0', '#e8e0ff'], eye: '#ffe08a', barn: '#6d2a48', sun: 'rgba(170,200,255,.26)', shade: 'rgba(10,8,50,.42)', night: true },
    haunted: { a: '#3d4a5e', b: '#43516a', patch: 'rgba(20,10,50,.22)', edge: '#544a63', path: '#6d5b74', path2: '#7c6983', pebble: '#51425c', tuft: '#2c394c', tuft2: '#6f8a83', flowers: ['#b79cf5', '#ff9d2e', '#8fe0b0'], eye: '#ffe08a', barn: '#43294f', sun: 'rgba(190,170,255,.24)', shade: 'rgba(8,4,40,.45)', night: true, spooky: true },
    beach: { a: '#f3dca0', b: '#f8e5b2', patch: 'rgba(210,150,80,.13)', edge: '#9fe0e0', path: '#6fd0dc', path2: '#8bdde6', pebble: '#c9f3f5', tuft: '#d9b56c', tuft2: '#fff3cf', flowers: ['#ff9d7a', '#fff', '#ffc4d4'], eye: '#ff7a5c', barn: '#2b8fb8', sun: 'rgba(255,250,200,.42)', shade: 'rgba(200,100,70,.16)' },
    candy: { a: '#ffc3de', b: '#ffd0e6', patch: 'rgba(190,90,200,.12)', edge: '#ffe9f4', path: '#c79be8', path2: '#d5b0f0', pebble: '#fff', tuft: '#ff8fbe', tuft2: '#fff', flowers: ['#7de3ff', '#fff27a', '#fff'], eye: '#ff5c9e', barn: '#e0508f', sun: 'rgba(255,255,220,.35)', shade: 'rgba(120,50,170,.18)' },
    mars: { a: '#c8643f', b: '#d06d46', patch: 'rgba(90,20,30,.18)', edge: '#a54a35', path: '#a04a38', path2: '#b05640', pebble: '#7d3429', tuft: '#a34a33', tuft2: '#e58d62', flowers: ['#7df0dc', '#b79cf5', '#ffd23e'], eye: '#fff', barn: '#4a3a63', sun: 'rgba(255,210,150,.3)', shade: 'rgba(50,10,60,.34)', motes: 'rgba(255,200,150,.6)' },
  };
  /* One puff of a running trail. u runs from 0 (new) to 1 (gone). */
  function puff(g, id, x, y, u, r, i = 0) {
    const k = r * (1 - u * .6);
    if (id === 'bubbles') { g.strokeStyle = INK; g.lineWidth = 1.4; ell(g, x, y, r * (.6 + u * .5), r * (.6 + u * .5)); g.fillStyle = 'rgba(190,240,255,.65)'; g.fill(); g.stroke(); fillEll(g, '#fff', x - r * .25, y - r * .3, r * .17, r * .17); }
    else if (id === 'hearts') { for (const [e, c] of [[k + 2, INK], [k, '#ff5c8a']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + e); g.bezierCurveTo(x - e * 1.7, y - e * .2, x - e * .8, y - e * 1.4, x, y - e * .45); g.bezierCurveTo(x + e * .8, y - e * 1.4, x + e * 1.7, y - e * .2, x, y + e); g.fill(); } }
    else if (id === 'stars') { star(g, x, y, k + 2.2, INK, i); star(g, x, y, k, i % 2 ? '#ffe14d' : '#fff', i); }
    else if (id === 'snow') { for (const [w, c] of [[4.6, INK], [2.2, '#eaf6ff']]) for (let q = 0; q < 3; q++) { const a = q * Math.PI / 3 + i; line(g, c, w, x - Math.cos(a) * k, y - Math.sin(a) * k, x + Math.cos(a) * k, y + Math.sin(a) * k); } }
    else if (id === 'fire') { fillEll(g, '#e6323c', x, y, k, k * 1.25); fillEll(g, '#ff9d2e', x, y + k * .2, k * .68, k * .85); fillEll(g, '#fff27a', x, y + k * .4, k * .34, k * .45); }
    else if (id === 'rainbow') { fillEll(g, ['#ff5148', '#ff9d2e', '#ffe14d', '#57c84d', '#4fb4f0', '#a77bd6'][i % 6], x, y, k, k); }
    else fillEll(g, '#ecd2a0', x, y, k, k * .85);
  }
  /* Things that drift about and make the yard feel alive. */
  function ambient(g, W, H, hud, theme, t) {
    const T = THEMES[theme];
    if (T.night) for (let i = 0; i < 12; i++) { const x = (i * 97 % W) + Math.sin(t * .6 + i * 2) * 26, y = hud + 40 + (i * 151 % (H - hud - 90)) + Math.cos(t * .5 + i) * 22, a = .5 + Math.sin(t * 2.4 + i * 1.7) * .5; fillEll(g, `rgba(240,255,130,${.2 * a})`, x, y, 8, 8); fillEll(g, `rgba(250,255,190,${.9 * a})`, x, y, 1.9, 1.9); }
    else if (T.motes) for (let i = 0; i < 20; i++) fillEll(g, T.motes, (i * 61 + t * (26 + i % 4 * 12)) % W, hud + 20 + (i * 97 % (H - hud - 40)) + Math.sin(t + i) * 10, 1.2 + i % 3 * .6, 1.2 + i % 3 * .5);
    else if (T.snow) for (let i = 0; i < 34; i++) { const s = 1.4 + i % 3, y = hud + (i * 71 + t * (18 + s * 9)) % (H - hud); fillEll(g, 'rgba(255,255,255,.95)', (i * 53 + Math.sin(t + i) * 14 + t * 6) % W, y, s, s); }
    else if (theme === 'autumn') for (let i = 0; i < 11; i++) { const y = hud + (i * 83 + t * 30) % (H - hud), x = (i * 67 + Math.sin(t * 1.3 + i) * 30 + t * 9) % W; g.save(); g.translate(x, y); g.rotate(t * 1.4 + i); g.fillStyle = ['#e8622c', '#f29a2e', '#c93a3a'][i % 3]; g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(0, -5.5, 6, 0); g.quadraticCurveTo(0, 5.5, -6, 0); g.fill(); g.restore(); }
    else for (let i = 0; i < 2; i++) { // butterflies
      const x = W * .5 + Math.sin(t * .31 + i * 3) * W * .42, y = hud + (H - hud) * (.5 + .38 * Math.sin(t * .23 + i * 2)) + Math.sin(t * 3 + i) * 6, f = Math.abs(Math.sin(t * 13 + i)), c = i ? '#fff' : '#ffd23e';
      fillEll(g, 'rgba(38,52,20,.16)', x, y + 20, 4, 1.8); for (const o of [-1, 1]) { fillEll(g, INK, x + o * 3.4 * f, y - 1, 1.2 + 3.7 * f, 5.4, o * .4); fillEll(g, c, x + o * 3.4 * f, y - 1, .6 + 2.8 * f, 4.3, o * .4); } line(g, INK, 1.8, x, y - 4, x, y + 4);
    }
  }
  /* The whole static yard, painted once per round. `hud` = height of the barn strip on top. */
  function yard(g, W, H, sim, hud, theme) {
    const b = sim.b; let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const T = THEMES[theme] || THEMES.barnyard;
    g.fillStyle = T.a; g.fillRect(0, 0, W, H);
    for (let y = 0, i = 0; y < H; y += 46, i++) if (i % 2) { g.fillStyle = T.b; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 20) g.lineTo(x, y + Math.sin(x * .035 + i) * 2.6); for (let x = W; x >= 0; x -= 20) g.lineTo(x, y + 46 + Math.sin(x * .035 + i + 2) * 2.6); g.fill(); }
    for (let i = 0; i < 9; i++) fillEll(g, T.patch, R() * W, hud + R() * (H - hud), 40 + R() * 50, 20 + R() * 22);
    const my = lerp(b.t, b.b, .5), path = (e, c) => { // a worn dirt track from the barn door to the middle of the yard
      g.fillStyle = c; g.beginPath(); g.moveTo(W / 2 - 30 - e, hud); g.lineTo(W / 2 + 30 + e, hud); g.bezierCurveTo(W / 2 + 36 + e, my - 150, W / 2 + 118 + e, my - 100, W / 2 + 122 + e, my);
      g.bezierCurveTo(W / 2 + 118 + e, my + 74 + e, W / 2 - 118 - e, my + 74 + e, W / 2 - 122 - e, my); g.bezierCurveTo(W / 2 - 118 - e, my - 100, W / 2 - 36 - e, my - 150, W / 2 - 30 - e, hud); g.fill(); };
    path(9, T.edge); path(0, T.path); fillEll(g, T.path2, W / 2, my + 4, 88, 40);
    for (let i = 0; i < 16; i++) fillEll(g, T.pebble, W / 2 + (R() - .5) * 170, my + (R() - .5) * 90, 2 + R() * 2, 1.4 + R());
    for (let i = 0; i < 70; i++) { const x = R() * W, y = hud + 20 + R() * (H - hud - 30), c = i % 2 ? T.tuft : T.tuft2; line(g, c, 1.8, x - 3, y - 5, x, y, x + 1, y - 7); line(g, c, 1.8, x, y, x + 4, y - 4); }
    for (let i = 0; i < 20; i++) { const x = 18 + R() * (W - 36), y = b.t + R() * (b.b - b.t), c = T.flowers[i % 3]; for (let k = 0; k < 5; k++) fillEll(g, c, x + Math.cos(k * 1.257) * 2.7, y + Math.sin(k * 1.257) * 2.7, 1.9, 1.9); fillEll(g, T.eye, x, y, 1.6, 1.6); }
    for (const m of sim.mud) mud(g, m);
    // side fences
    for (const x of [8, W - 8]) { rail(g, x, hud, x, H); for (let y = hud + 28; y < H + 10; y += 44) post(g, x, y, 24); }
    // barn front
    g.fillStyle = T.barn; g.fillRect(0, 0, W, hud); g.fillStyle = 'rgba(80,10,30,.22)'; for (let x = 0; x < W; x += 20) g.fillRect(x, 0, 2.4, hud);
    g.fillStyle = 'rgba(255,255,255,.07)'; for (let x = 6; x < W; x += 40) g.fillRect(x, 0, 8, hud);
    g.fillStyle = 'rgba(38,52,20,.25)'; g.fillRect(0, hud, W, 12); g.fillStyle = INK; g.fillRect(0, hud - 11, W, 14); g.fillStyle = '#fffaf0'; g.fillRect(0, hud - 8.6, W, 9);
    if (T.snow) { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-4, hud - 13); g.lineTo(-4, hud); for (let x = 0; x < W; x += 34) g.quadraticCurveTo(x + 17, hud + 4 + (x * 7 % 13), x + 34, hud - 1); g.lineTo(W + 4, hud - 13); g.closePath(); g.stroke(); g.fill(); }
    // warm light from the top left, cooler shade towards the bottom right
    const sun = g.createRadialGradient(W * .2, hud + 40, 20, W * .45, H * .5, H * .75); sun.addColorStop(0, T.sun); sun.addColorStop(.5, 'rgba(255,255,255,0)'); sun.addColorStop(1, T.shade); g.fillStyle = sun; g.fillRect(0, hud + 3, W, H);
    // front fence
    rail(g, 0, H - 9, W, H - 9); rail(g, 0, H - 20, W, H - 20); for (let x = 8; x < W + 5; x += 32) post(g, x, H + 4, 34);
  }
  function pumpkin(g, x, y) { // stands in for a hay bale after dark
    shadow(g, x + 2, y + 13, 36, 11); line(g, INK, 11, x, y - 24, x + 5, y - 34); line(g, '#4f8a3c', 6, x, y - 24, x + 5, y - 34);
    const L = [[-19, 13, '#d9651a'], [19, 13, '#d9651a'], [-9, 14, '#ee7d1e'], [9, 14, '#ee7d1e'], [0, 12, '#ff9632']];
    for (const [o, r] of L) fillEll(g, INK, x + o, y - 7, r + 2.6, 22.6); for (const [o, r, c] of L) fillEll(g, c, x + o, y - 7, r, 20);
    g.fillStyle = '#ffe46b'; g.strokeStyle = INK; g.lineWidth = 2; g.lineJoin = 'round';
    for (const o of [-1, 1]) { g.beginPath(); g.moveTo(x + o * 18, y - 8); g.lineTo(x + o * 6, y - 8); g.lineTo(x + o * 13, y - 18); g.closePath(); g.stroke(); g.fill(); }
    g.beginPath(); g.moveTo(x - 18, y - 2); g.lineTo(x - 9, y + 1); g.lineTo(x - 5, y - 2); g.lineTo(x + 1, y + 1); g.lineTo(x + 6, y - 2); g.lineTo(x + 10, y + 1); g.lineTo(x + 18, y - 2); g.quadraticCurveTo(x, y + 18, x - 18, y - 2); g.closePath(); g.stroke(); g.fill();
  }
  function ice(g, x, y, rx, ry) {
    const blob = (k, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU, r = k * (1 + Math.sin(a * 4 + x) * .035 + Math.sin(a * 7 + y) * .025); g.lineTo(x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r); } g.closePath(); g.fill(); };
    blob(1.07, '#fff'); blob(1, '#8fcdf0'); blob(.9, '#a9dcf7'); glints(g, x - rx * .5, y - ry * .4, rx * 1.1, ry);
  }
  function glints(g, x, y, w, h) { g.save(); g.globalAlpha = .75; for (let i = 0; i < 4; i++) { const a = x + (i * .37 % 1) * w, b = y + (i * .61 % 1) * h; line(g, '#fff', 3, a, b + 12, a + 14, b); line(g, '#fff', 2, a + 10, b + 13, a + 19, b + 5); } g.restore(); }
  function rink(g, b) { // a yard that is all ice
    g.save(); rr(g, b.l - 8, b.t - 8, b.r - b.l + 16, b.b - b.t + 14, 26); g.fillStyle = '#fff'; g.fill(); rr(g, b.l - 2, b.t - 2, b.r - b.l + 4, b.b - b.t + 2, 22); g.fillStyle = '#a4d9f6'; g.fill(); g.clip();
    for (let i = 0; i < 9; i++) glints(g, b.l + (i * 131 % 340), b.t + i * (b.b - b.t) / 9, 60, 50); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(b.l + (i * 97 % 330), b.t + (i * 173 % (b.b - b.t)), 60 + i * 12, 34 + i * 6, i, .3, 1.9); g.stroke(); } g.restore();
  }
  function stalks(g, w) { // one row of tall corn, origin at its left foot
    for (let x = 4; x < w; x += 11) { const h = 44 + (x * 13 % 9), l = (x * 7 % 5) - 2; line(g, INK, 6.5, x, 0, x + l, -h); line(g, '#7fa03c', 3.2, x, 0, x + l, -h);
      for (const [o, k] of [[-1, .35], [1, .55], [-1, .72]]) { g.fillStyle = o > 0 ? '#93b84a' : '#6f9136'; g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x + l * k, -h * k); g.quadraticCurveTo(x + o * 8, -h * k - 13, x + o * 13, -h * k + 1); g.quadraticCurveTo(x + o * 7, -h * k - 5, x + l * k, -h * k + 4); g.closePath(); g.stroke(); g.fill(); }
      fillEll(g, INK, x + l, -h - 4, 4.4, 7); fillEll(g, '#e9c25a', x + l, -h - 4, 2.6, 5.2); }
  }
  function snowball(g, x, y, t) { shadow(g, x, y + 3, 7, 3); fillEll(g, INK, x, y - 12, 8, 8); fillEll(g, '#fff', x, y - 12, 6, 6); fillEll(g, '#cfe4f5', x + 1.5, y - 10, 3, 2.6); }
  function iceCube(g, x, y) { g.save(); g.globalAlpha = .78; g.strokeStyle = INK; g.lineWidth = 4; rr(g, x - 25, y - 70, 50, 74, 9); g.stroke(); g.fillStyle = '#a9e0fb'; g.fill(); g.restore(); line(g, '#fff', 4, x - 15, y - 44, x - 3, y - 60); line(g, '#fff', 3, x - 14, y - 32, x + 2, y - 52); }
  /* A sprite drawn once at device resolution. */
  function sprite(w, h, ox, oy, scale, draw) {
    const c = document.createElement('canvas'); c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
    const g = c.getContext('2d'); g.scale(scale, scale); g.translate(ox, oy); draw(g);
    return { draw: (to, x, y) => to.drawImage(c, x - ox, y - oy, w, h) };
  }
  return { pumpkin, ice, rink, stalks, snowball, iceCube, THEMES, puff, ambient, head, wear, chicken, rooster, farmer, hay, fence, mud, corn, yard, sprite, star, ell: fillEll, line, rr, shadow };
})();

/* The logo: hand-made letters, so it looks the same on every phone. */
const Logo = (() => {
  const G = {
    C: ['M42 14C24 -2 6 10 6 30C6 50 24 62 42 46', 46], H: ['M7 4L7 56M39 4L39 56M7 31L39 29', 46], A: ['M5 56L23 4L42 56M12 40L35 40', 47],
    S: ['M38 12C26 -2 6 6 9 19C12 32 38 26 38 42C38 58 14 62 5 47', 44], E: ['M37 5L8 5L8 55L38 55M8 30L32 30', 43], T: ['M4 5L42 5M23 5L23 56', 46],
    I: ['M8 4L8 56', 16], K: ['M8 4L8 56M38 4L9 32L40 56', 45], N: ['M7 56L7 5L38 55L38 4', 45],
  };
  function word(w, x, y, s, fill, i0) {
    let out = ['', '', '', ''], cx = x;
    [...w].forEach((ch, i) => {
      const [d, adv] = G[ch], rot = ((i * 37 + i0) % 9 - 4) * 1.5, dy = ((i * 53 + i0) % 7 - 3) * 1.4;
      const tr = `transform="translate(${cx} ${y + dy}) scale(${s}) rotate(${rot} 22 30)"`;
      const p = (sw, c, o = '') => `<g ${tr}><path class="lt" style="animation-delay:${(i + i0) * .07}s" d="${d}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${o}/></g>`;
      out[0] += `<g transform="translate(0 ${7 * s})">${p(31, INK)}</g>`; out[1] += p(28, INK); out[2] += p(20, '#fffaf0'); out[3] += p(13, fill);
      cx += (adv + 14) * s;
    });
    return out.join('');
  }
  const width = (w, s) => [...w].reduce((a, c) => a + (G[c][1] + 14) * s, -14 * s);
  const c = (w, s) => 200 - width(w, s) / 2;
  return {
    svg: () => `<svg width="800" height="412" viewBox="0 0 400 206" role="img" aria-label="Chase the Chicken" xmlns="http://www.w3.org/2000/svg">
      ${word('CHASE', c('CHASE', 1.02), 18, 1.02, '#ffc21a', 1)}${word('THE', c('THE', .5), 91, .5, '#4fb4f0', 3)}${word('CHICKEN', c('CHICKEN', .94), 133, .94, '#f23d44', 5)}</svg>`,
  };
})();
