/* FIGHT OR FRIGHT - generated audio (no audio files needed).
   window.NBAudio.sfx(name) | .music(stageIndex, boss) | .stopMusic() | .toggleMute() | .resume() */
(function () {
  let ac = null, master, sfxG, musG, noiseBuf, delay, sfxOn = true, musicOn = true, theme = null, step = 0, nextT = 0, timer = null, boss = false, stageI = 0, chordI = 0;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];

  function init() {
    if (ac) return true;
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
    ac = new A(); master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
    sfxG = ac.createGain(); sfxG.gain.value = 0.55; sfxG.connect(master);
    musG = ac.createGain(); musG.gain.value = musicOn ? 0.32 : 0; musG.connect(master);
    delay = ac.createDelay(1); delay.delayTime.value = 0.38; const fb = ac.createGain(); fb.gain.value = 0.38; const wet = ac.createGain(); wet.gain.value = 0.35;
    delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(musG);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  function tone(f, dur, o) {
    o = o || {}; const t = (o.t || ac.currentTime), g = ac.createGain(), os = ac.createOscillator(); os.type = o.type || 'sine'; os.frequency.setValueAtTime(f, t);
    if (o.slide) os.frequency.exponentialRampToValueAtTime(Math.max(20, f + o.slide), t + dur);
    if (o.detune) os.detune.value = o.detune;
    const a = o.attack || 0.005, v = o.vol == null ? 0.3 : o.vol;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let n = os; if (o.lp) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; os.connect(fl); n = fl; }
    if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vib; lg.gain.value = f * 0.012; l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + dur + .1); }
    n.connect(g); g.connect(o.dest || sfxG); if (o.send) { const s = ac.createGain(); s.gain.value = o.send; g.connect(s); s.connect(delay); }
    os.start(t); os.stop(t + dur + 0.05);
  }
  function noise(dur, o) {
    o = o || {}; const t = o.t || ac.currentTime, s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = o.type || 'lowpass'; f.frequency.setValueAtTime(o.f || 2000, t); if (o.slide) f.frequency.exponentialRampToValueAtTime(Math.max(40, o.slide), t + dur);
    f.Q.value = o.q || 0.7; const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol == null ? .3 : o.vol, t + (o.attack || .004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(o.dest || sfxG); if (o.send) { const q = ac.createGain(); q.gain.value = o.send; g.connect(q); q.connect(delay); } s.start(t, Math.random()); s.stop(t + dur + .05);
  }

  const SFX = {
    swing: () => noise(.18, { type: 'bandpass', f: 600, slide: 2400, q: 1.2, vol: .22 }),
    hit: () => { noise(.12, { f: 1800, slide: 300, vol: .35 }); tone(130, .14, { type: 'square', slide: -70, vol: .22, lp: 600 }); },
    bow: () => { tone(220, .22, { type: 'triangle', slide: 380, vol: .25 }); noise(.1, { type: 'highpass', f: 3000, vol: .12 }); },
    gun: () => { noise(.2, { f: 3500, slide: 300, vol: .5 }); tone(90, .16, { type: 'sawtooth', slide: -50, vol: .3, lp: 500 }); },
    jump: () => tone(260, .16, { type: 'square', slide: 220, vol: .1, lp: 1500 }),
    hurt: () => { tone(200, .25, { type: 'sawtooth', slide: -120, vol: .3, lp: 900 }); noise(.15, { f: 900, vol: .2 }); },
    fall: () => { noise(.3, { f: 500, slide: 80, vol: .4 }); tone(70, .3, { slide: -30, vol: .4 }); },
    die: () => { tone(160, .4, { type: 'sawtooth', slide: -110, vol: .22, lp: 700 }); noise(.25, { f: 700, slide: 120, vol: .25 }); },
    bossdie: () => { for (let i = 0; i < 5; i++) { const t = ac.currentTime + i * .12; tone(120 - i * 14, .5, { t, type: 'sawtooth', slide: -60, vol: .25, lp: 600 }); noise(.4, { t, f: 900, slide: 80, vol: .3 }); } },
    zap: () => tone(700, .3, { type: 'sine', slide: -450, vol: .22, vib: 30 }),
    summon: () => { tone(110, .9, { type: 'sawtooth', slide: 90, vol: .2, lp: 700, attack: .3 }); tone(165, .9, { type: 'sine', slide: 120, vol: .2, attack: .3 }); noise(.8, { type: 'bandpass', f: 400, slide: 1800, vol: .12, attack: .4 }); },
    howl: () => { tone(300, 1.3, { type: 'sawtooth', slide: 330, vol: .22, lp: 1600, attack: .35, vib: 6 }); tone(450, 1.3, { type: 'sine', slide: 220, vol: .15, attack: .4, vib: 6 }); },
    leap: () => noise(.25, { type: 'bandpass', f: 400, slide: 1600, vol: .22 }),
    suck: () => { noise(.3, { type: 'bandpass', f: 900, slide: 400, q: 3, vol: .22 }); tone(80, .3, { slide: 30, vol: .2 }); },
    bat: () => { tone(2400, .12, { type: 'sine', slide: 900, vol: .1 }); tone(2000, .12, { t: ac.currentTime + .1, slide: 1100, vol: .1 }); },
    special: () => { [0, 4, 7, 12].forEach((s, i) => tone(mtof(57 + s), .6, { t: ac.currentTime + i * .07, type: 'sawtooth', vol: .15, lp: 2000, slide: 20 })); noise(.5, { type: 'bandpass', f: 300, slide: 3000, vol: .2 }); },
    ready: () => { tone(880, .12, { type: 'triangle', vol: .18 }); tone(1320, .2, { t: ac.currentTime + .1, type: 'triangle', vol: .18 }); },
    reward: () => [0, 4, 7, 12].forEach((s, i) => tone(mtof(64 + s), .35, { t: ac.currentTime + i * .09, type: 'triangle', vol: .2, send: .2 })),
    pick: () => { tone(520, .1, { type: 'square', vol: .12, lp: 2500 }); tone(780, .15, { t: ac.currentTime + .08, type: 'square', vol: .12, lp: 2500 }); },
    heal: () => { tone(660, .2, { type: 'sine', vol: .12 }); tone(990, .3, { t: ac.currentTime + .1, type: 'sine', vol: .1 }); },
    stage: () => { tone(55, 2, { type: 'sawtooth', vol: .25, lp: 300, attack: .5, send: .3 }); tone(58, 2, { type: 'sawtooth', vol: .2, lp: 300, attack: .5 }); noise(1.5, { type: 'lowpass', f: 300, vol: .2, attack: .6 }); },
    wave: () => { tone(98, .5, { type: 'sawtooth', slide: 30, vol: .25, lp: 500 }); noise(.4, { f: 400, vol: .2 }); },
    boss: () => { for (let i = 0; i < 3; i++) tone(65 - i * 5, 1.4, { t: ac.currentTime + i * .35, type: 'sawtooth', slide: -10, vol: .25, lp: 400, attack: .1 }); noise(1.2, { f: 250, vol: .3, attack: .3 }); },
    over: () => { [0, -3, -7, -12].forEach((s, i) => tone(mtof(60 + s), .9, { t: ac.currentTime + i * .35, type: 'triangle', vol: .22, send: .3 })); },
    empty: () => { tone(180, .05, { type: 'square', vol: .12, lp: 900 }); noise(.03, { type: 'highpass', f: 4000, vol: .08 }); },
    pickup: () => { tone(740, .08, { type: 'triangle', vol: .16 }); tone(1110, .14, { t: ac.currentTime + .06, type: 'triangle', vol: .16 }); },
    fire: () => { noise(.4, { type: 'bandpass', f: 500, slide: 1800, q: 1.4, vol: .25 }); tone(140, .3, { type: 'sawtooth', slide: 120, vol: .12, lp: 800 }); },
    grab: () => { tone(900, .25, { type: 'sine', slide: -600, vol: .14, vib: 18 }); noise(.2, { type: 'bandpass', f: 1500, vol: .12 }); },
    bolt: () => { tone(980, .18, { type: 'sine', slide: -520, vol: .16, vib: 40 }); tone(1500, .1, { type: 'triangle', slide: -700, vol: .08 }); },
    ice: () => { [0, 7, 12, 19].forEach((n, i) => tone(mtof(84 + n), .7, { t: ac.currentTime + i * .06, type: 'sine', vol: .1, send: .3 })); noise(.9, { type: 'highpass', f: 2500, slide: 6000, vol: .16 }); },
    blade: () => { [0, 7, 12].forEach((n, i) => tone(mtof(72 + n), .5, { t: ac.currentTime + i * .05, type: 'sawtooth', vol: .1, lp: 3200, slide: 40 })); noise(.35, { type: 'bandpass', f: 1500, slide: 6000, vol: .14 }); },
    boom: () => { tone(90, .5, { slide: -55, vol: .5, lp: 700 }); noise(.5, { f: 1600, slide: 90, vol: .5 }); },
    slam: () => { tone(60, .6, { slide: -35, vol: .6 }); noise(.5, { f: 600, slide: 60, vol: .5 }); },
    win: () => { [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(mtof(60 + s), .5, { t: ac.currentTime + i * .12, type: 'triangle', vol: .2, send: .25 })); }
  };

  // ------------------------------------------------------------------ music
  const SC = { min: [0, 2, 3, 5, 7, 8, 10], phr: [0, 1, 4, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], dim: [0, 1, 3, 4, 6, 7, 9, 10], chrom: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] };
  const THEMES = [
    { tempo: 66, root: 45, scale: SC.min, bass: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], bassEvery: 8, prog: [0, 5, 3, 4], lead: 'bell', density: .22, perc: 'heart' },
    { tempo: 88, root: 40, scale: SC.phr, bass: [0, 0, 0, 0, 0, 0, 1, 0], bassEvery: 4, prog: [0, 1, 0, 4], lead: 'reed', density: .28, perc: 'drum' },
    { tempo: 78, root: 38, scale: SC.dor, bass: [0, 0, 0, 0], bassEvery: 8, prog: [0, 3, 6, 4], lead: 'pizz', density: .24, perc: 'tom' },
    { tempo: 58, root: 36, scale: SC.dim, bass: [0, 0], bassEvery: 16, prog: [0, 1, 0, 3], lead: 'drip', density: .3, perc: 'heart' },
    { tempo: 104, root: 34, scale: SC.chrom, bass: [0, 0, 6, 0, 0, 0, 6, 1], bassEvery: 2, prog: [0, 6, 1, 7], lead: 'glitch', density: .4, perc: 'pulse' }
  ];

  function stepTime() { return 60 / (theme.tempo * (boss ? 1.18 : 1)) / 4; }
  function note(deg, oct) { const sc = theme.scale; const o = Math.floor(deg / sc.length); return theme.root + 12 * (oct + o) + sc[((deg % sc.length) + sc.length) % sc.length]; }

  function playStep(s, t) {
    const T = theme, st = stepTime(), bar = s % 32;
    // bass
    if (s % T.bassEvery === 0) {
      const off = T.bass[(s / T.bassEvery) % T.bass.length] || 0, d = T.prog[Math.floor(s / 32) % T.prog.length] + off, f = mtof(note(d, 0));
      tone(f, st * T.bassEvery * .95, { t, type: stageI === 4 ? 'square' : 'sawtooth', vol: .26, lp: stageI === 4 ? 420 : 300, attack: .02 });
    }
    // pad on bar start
    if (bar === 0) {
      const d = T.prog[Math.floor(s / 32) % T.prog.length];
      [0, 2, 4].forEach((k, i) => tone(mtof(note(d + k, 1)), st * 32, { t, type: 'sawtooth', vol: .07, lp: stageI === 3 ? 500 : 800, attack: st * 8, detune: (i - 1) * 9, send: .25 }));
      if (stageI === 3 || stageI === 4) tone(mtof(note(d + 1, 1)), st * 32, { t, type: 'sine', vol: .06, attack: st * 10 });   // dissonant minor 2nd
    }
    // lead
    if (s % 2 === 0 && Math.random() < T.density * (boss ? 1.3 : 1)) {
      const d = pick([0, 1, 2, 3, 4, 5, 6, 7, 9]) + T.prog[Math.floor(s / 32) % T.prog.length];
      if (T.lead === 'bell') tone(mtof(note(d, 2)), 2.2, { t, type: 'sine', vol: .12, send: .6 }), tone(mtof(note(d, 2)) * 2.76, .8, { t, type: 'sine', vol: .03, send: .5 });
      else if (T.lead === 'reed') tone(mtof(note(d, 2)), st * 3, { t, type: 'sawtooth', vol: .07, lp: 1800, vib: 5.5, attack: .03, send: .35 });
      else if (T.lead === 'pizz') tone(mtof(note(d, 2)), .25, { t, type: 'triangle', vol: .16, send: .4 });
      else if (T.lead === 'drip') { tone(mtof(note(d, 3)), .5, { t, type: 'sine', vol: .12, slide: -40, send: .8 }); }
      else tone(mtof(note(d, 2) + pick([0, 1, 6])), st * 1.5, { t, type: 'square', vol: .06, lp: 2400, send: .3 });
    }
    // extra stage texture
    if (stageI === 2 && s % 64 === 40 && Math.random() < .6) { tone(mtof(note(2, 2)), .5, { t, type: 'sine', slide: -60, vol: .14, send: .6 }); tone(mtof(note(2, 2)) * .9, .5, { t: t + .6, type: 'sine', slide: -40, vol: .12, send: .6 }); } // owl
    if (stageI === 4 && s % 4 === 0 && Math.random() < .35) noise(.06, { t, type: 'highpass', f: 5000, vol: .1 });   // glitchy static
    // percussion
    const p = T.perc;
    if (p === 'heart' && (s % 16 === 0 || s % 16 === 3)) tone(60, .25, { t, slide: -30, vol: .45 });
    if (p === 'drum') { if (s % 8 === 0) tone(90, .22, { t, slide: -40, vol: .4 }); if (s % 8 === 4 || s % 16 === 6) noise(.08, { t, type: 'bandpass', f: 1200, vol: .25 }); }
    if (p === 'tom') { if (s % 16 === 0) tone(80, .3, { t, slide: -30, vol: .35 }); if (s % 16 === 10) tone(110, .2, { t, slide: -40, vol: .25 }); }
    if (p === 'pulse') { if (s % 4 === 0) tone(55, .15, { t, slide: -20, vol: .4 }); if (s % 4 === 2) noise(.04, { t, type: 'highpass', f: 6000, vol: .1 }); }
    if (boss) {
      if (s % 8 === 0) tone(70, .25, { t, slide: -35, vol: .42 });
      if (s % 8 === 4) noise(.1, { t, type: 'bandpass', f: 900, vol: .25 });
      if (s % 2 === 1) noise(.03, { t, type: 'highpass', f: 7000, vol: .06 });
    }
  }
  function sched() {
    if (!ac || !theme) return;
    while (nextT < ac.currentTime + 0.35) { playStep(step, Math.max(nextT, ac.currentTime)); nextT += stepTime(); step++; }
  }

  window.NBAudio = {
    resume() { if (!init()) return; if (ac.state === 'suspended') ac.resume(); },
    sfx(n) { if (!ac || !sfxOn) return; try { SFX[n] && SFX[n](); } catch (e) {} },
    music(i, isBoss) {
      if (!init()) { stageI = i; return; }
      if (theme === THEMES[i] && boss === !!isBoss) return;
      theme = THEMES[i]; stageI = i; boss = !!isBoss; if (isBoss) step = Math.ceil(step / 32) * 32; else step = 0;
      nextT = ac.currentTime + .1; if (!timer) timer = setInterval(sched, 80);
    },
    stopMusic() { theme = null; if (timer) { clearInterval(timer); timer = null; } },
    setSfx(on) { sfxOn = !!on; },
    setMusic(on) { musicOn = !!on; if (musG) musG.gain.value = musicOn ? 0.32 : 0; },
    toggleMute() { const mute = sfxOn || musicOn; sfxOn = !mute; this.setMusic(!mute); return mute; },
    get sfxOn() { return sfxOn; }, get musicOn() { return musicOn; },
    get muted() { return !sfxOn && !musicOn; }
  };
})();
