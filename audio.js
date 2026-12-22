/* All sound is synthesised here with Web Audio. Nothing is downloaded. */
const Sound = (() => {
  let ac = null, master, music, sfx, noiseBuf, muted = false, playing = false, next = 0, stepN = 0, timer = 0, tempo = 1, mood = 0;
  const AC = window.AudioContext || window.webkitAudioContext;

  function unlock() { // must be called from a tap or key press
    if (!AC) return;
    if (!ac) {
      try { ac = new AC({ latencyHint: 'interactive' }); } catch (e) { return; }
      master = ac.createGain(); master.gain.value = muted ? 0 : 1;
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
      master.connect(comp); comp.connect(ac.destination);
      music = ac.createGain(); music.gain.value = .32; music.connect(master);
      sfx = ac.createGain(); sfx.gain.value = .8; sfx.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }
  const ready = () => ac && ac.state === 'running' && !muted;
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  function tone(o) { // {f, f2, t, d, type, v, out, a}
    const t = o.t || ac.currentTime, n = ac.createOscillator(), g = ac.createGain();
    n.type = o.type || 'square'; n.frequency.setValueAtTime(o.f, t); if (o.f2) n.frequency.exponentialRampToValueAtTime(o.f2, t + o.d);
    env(g, t, o.a || .005, o.v || .2, o.d); n.connect(g); g.connect(o.out || sfx); n.start(t); n.stop(t + o.d + .06);
  }
  function noise(o) { // {t, d, f, f2, q, v, type}
    const t = o.t || ac.currentTime, n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    n.buffer = noiseBuf; n.loop = true; b.type = o.type || 'bandpass'; b.frequency.setValueAtTime(o.f, t); if (o.f2) b.frequency.exponentialRampToValueAtTime(o.f2, t + o.d); b.Q.value = o.q || 1;
    env(g, t, o.a || .004, o.v || .2, o.d); n.connect(b); b.connect(g); g.connect(o.out || sfx); n.start(t, Math.random() * .5); n.stop(t + o.d + .06);
  }
  // A chicken "voice": a buzzy sawtooth through two throat-like filters.
  function voice(t, pts, d, v, f1 = 1100, f2 = 2300) {
    const n = ac.createOscillator(), g = ac.createGain(); n.type = 'sawtooth'; n.frequency.setValueAtTime(pts[0], t);
    pts.slice(1).forEach((p, i) => n.frequency.linearRampToValueAtTime(p, t + d * (i + 1) / (pts.length - 1)));
    env(g, t, .012, v, d); for (const f of [f1, f2]) { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 4; n.connect(b); b.connect(g); }
    g.connect(sfx); n.start(t); n.stop(t + d + .08);
  }
  const fx = {
    cluck(t = 0, k = 1) { t = ac.currentTime + t; const p = rand(.92, 1.12) * k; voice(t, [420 * p, 560 * p, 330 * p], .075, .5); },
    clucks() { for (let i = 0; i < 3; i++) fx.cluck(i * .12, 1 + i * .04); },
    bagawk(k = 1) { const t = ac.currentTime; voice(t, [430 * k, 520 * k, 380 * k], .08, .5); voice(t + .11, [440 * k, 560 * k, 400 * k], .08, .5); voice(t + .23, [560 * k, 980 * k, 880 * k, 520 * k], .34, .85, 1300, 2700); },
    squawk() { const t = ac.currentTime, k = rand(.95, 1.15); voice(t, [700 * k, 1300 * k, 1150 * k, 620 * k], .24, .8, 1500, 3000); },
    laugh() { const t = ac.currentTime; for (let i = 0; i < 5; i++) voice(t + i * .1, [(760 - i * 45), (900 - i * 50), (560 - i * 40)], .07, .55); },
    dive() { noise({ d: .24, f: 500, f2: 2400, q: 1.2, v: .35 }); tone({ f: 260, f2: 620, d: .2, type: 'triangle', v: .22 }); },
    thud() { tone({ f: 150, f2: 45, d: .2, type: 'sine', v: .8 }); noise({ d: .16, f: 420, f2: 120, q: .8, v: .5 }); },
    ice() { [1568, 2093, 2637].forEach((f, i) => tone({ f, d: .12, t: ac.currentTime + i * .035, type: 'triangle', v: .25 })); noise({ d: .15, f: 5000, v: .25 }); },
    star(i = 0) { tone({ f: [659, 784, 1047][i], d: .3, type: 'triangle', v: .45 }); tone({ f: [1319, 1568, 2093][i], d: .22, type: 'square', v: .08 }); },
    lose() { [440, 415, 392, 330].forEach((f, i) => tone({ f, d: i > 2 ? .5 : .16, t: ac.currentTime + i * .17, type: 'triangle', v: .4 })); },
    splat() { noise({ d: .22, f: 900, f2: 220, q: 3, v: .7 }); tone({ f: 190, f2: 60, d: .2, type: 'sine', v: .5 }); },
    catch(m = 1) { const t = ac.currentTime, k = 2 ** ((m - 1) * 2 / 12); noise({ d: .18, f: 2400, f2: 700, v: .4 }); [523, 659, 784, 1047].forEach((f, i) => tone({ f: f * k, d: .16, t: t + .03 + i * .06, type: 'square', v: .13 })); },
    gold() { const t = ac.currentTime; [784, 988, 1175, 1568, 1976].forEach((f, i) => tone({ f, d: .3, t: t + i * .07, type: 'triangle', v: .3 })); },
    crow() { const t = ac.currentTime; voice(t, [500, 620, 600], .14, .8); voice(t + .17, [620, 760, 740], .14, .8); voice(t + .34, [760, 1050, 1020], .2, .9); voice(t + .58, [900, 1240, 1180, 1100, 620], .7, 1, 1400, 2800); },
    bonk() { tone({ f: 620, f2: 180, d: .22, type: 'triangle', v: .6 }); fx.thud(); },
    pop() { tone({ f: 330, f2: 880, d: .1, type: 'sine', v: .4 }); },
    corn() { [660, 880].forEach((f, i) => tone({ f, d: .1, t: ac.currentTime + i * .08, type: 'triangle', v: .35 })); },
    tick(hi) { tone({ f: hi ? 1320 : 990, d: .06, type: 'square', v: .14 }); },
    go() { [523, 784].forEach((f, i) => tone({ f, d: .22, t: ac.currentTime + i * .1, type: 'square', v: .16 })); },
    end() { const t = ac.currentTime; tone({ f: 1500, f2: 1400, d: .5, type: 'square', v: .12 }); tone({ f: 1540, f2: 1440, d: .5, type: 'square', v: .12 }); [392, 330, 262].forEach((f, i) => tone({ f, d: .25, t: t + .55 + i * .16, type: 'triangle', v: .4 })); },
    win() { const t = ac.currentTime; [523, 523, 523, 698, 880, 784, 1047].forEach((f, i) => tone({ f, d: i > 5 ? .5 : .13, t: t + [0, .1, .2, .32, .46, .6, .74][i], type: 'square', v: .15 })); },
  };

  /* A two-chord-per-bar hoedown: tuba, washboard and a plucky banjo. */
  const CH = [[196, 247, 294, 392], [196, 247, 294, 392], [262, 330, 392, 523], [294, 370, 440, 587], [196, 247, 294, 392], [165, 247, 330, 392], [262, 330, 392, 523], [294, 370, 440, 587]];
  const ROLL = [3, 1, 2, 3, 1, 3, 2, 1], TUNE = [784, 0, 659, 587, 494, 0, 587, 0, 0, 494, 587, 659, 784, 0, 0, 0, 659, 0, 784, 880, 784, 659, 523, 0, 587, 0, 740, 0, 880, 740, 587, 0];
  function pump() {
    if (!playing || !ac || ac.state !== 'running') return;
    if (next < ac.currentTime - .2) next = ac.currentTime + .05;
    while (next < ac.currentTime + .22) {
      const s = stepN, chord = mood === 2 ? CH[(s >> 3) % 8].map((f, i) => f * (i === 1 ? .944 : 1) * .841) : CH[(s >> 3) % 8], i = s % 8, sec = (s >> 6) % 2, d = .118 / tempo * (mood === 2 ? 1.14 : 1);
      if (i % 4 === 0) tone({ f: chord[0] / (i ? 2.67 : 2), t: next, d: .2, type: 'triangle', v: .75, out: music });
      if (i % 4 === 2) { for (const f of chord.slice(1)) tone({ f, t: next, d: .07, type: 'square', v: .06, out: music }); noise({ t: next, d: .05, f: 3200, v: .3, out: music }); }
      if (i % 2) noise({ t: next, d: .025, f: 7500, type: 'highpass', v: .14, out: music });
      tone({ f: chord[ROLL[i]] * 2, t: next, d: .11, type: 'sawtooth', v: .1, a: .002, out: music });
      const m = TUNE[s % 32]; if (mood === 1 && i % 2 === 0) tone({ f: chord[ROLL[i]] * 4, t: next, d: .16, type: 'sine', v: .12, out: music });
      if (sec && m && mood < 2) tone({ f: m, t: next, d: .17, type: 'square', v: .11, out: music });
      stepN++; next += d * (i % 2 ? .92 : 1.08);
    }
  }
  function startMusic(m = 0) { mood = m; if (!ac) return; playing = true; tempo = 1; stepN = 0; next = ac.currentTime + .06; clearInterval(timer); timer = setInterval(pump, 60); }
  return {
    unlock, startMusic,
    stopMusic() { playing = false; clearInterval(timer); },
    setTempo(t) { tempo = t; },
    mute(m) { muted = m; if (ac) master.gain.setTargetAtTime(m ? 0 : 1, ac.currentTime, .015); },
    sleep() { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); },
    wake() { if (ac && ac.state !== 'running') ac.resume().catch(() => {}); },
    play(n, ...a) { if (ready()) try { fx[n](...a); } catch (e) { /* a missed cluck is not worth a crash */ } },
    get state() { return ac ? ac.state : 'none'; },
  };
})();
