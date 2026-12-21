/* FIGHT OR FRIGHT - game engine. All numbers come from balance.js, all art from sprites/. */
(function () {
'use strict';
const B = window.BALANCE, SP = window.SPRITES, AU = window.NBAudio, G0 = B.global;
const W = 960, H = 540, ZMIN = 352, ZMAX = 508, PX = 1.5, LOCK = 820;
const $ = id => document.getElementById(id);
const cv = $('game'), ctx = cv.getContext('2d'); cv.width = W; cv.height = H; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';   // sprites are 2x resolution and drawn scaled down
const rnd = (a, b) => a + Math.random() * (b - a), rr = a => Array.isArray(a) ? rnd(a[0], a[1]) : a;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, pick = a => a[Math.floor(Math.random() * a.length)], sgn = v => v < 0 ? -1 : 1;

// ------------------------------------------------------------ assets
const img = {}; let loadedN = 0;
function loadAssets(cb) {
  const keys = Object.keys(SP);
  keys.forEach(k => { const im = new Image(); im.onload = im.onerror = () => { if (im.width && SP[k].ox != null) img[k] = cleanSheet(k, im); if (++loadedN >= keys.length) cb(); }; im.src = SP[k].src; img[k] = im; });
}
// Character / enemy sheets carry editing guides (label column, a box around each frame). Copy only the INSIDE of every box into a clean
// atlas with a 1 px transparent gutter, so the guides can never show, whatever the scale, flip or rotation. The PNG itself is not touched.
function cleanSheet(k, im) {
  const s = SP[k], pw = s.pw, ph = s.ph, cols = Math.floor((im.width - s.ox) / s.cw), rows = Math.floor(im.height / s.ch);
  const c = document.createElement('canvas'); c.width = cols * (pw + 2); c.height = rows * (ph + 2); const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) x.drawImage(im, s.ox + q * s.cw + s.pad, r * s.ch + s.pad, pw, ph, q * (pw + 2) + 1, r * (ph + 2) + 1, pw, ph);
  s.ox = 0; s.cw = pw + 2; s.ch = ph + 2; s.pad = 1; return c;
}
const tmp = document.createElement('canvas'), tctx = tmp.getContext('2d');
function frameAt(name, anim, t) { const a = SP[name].anims[anim]; return a.loop ? Math.floor(t * a.fps) % a.frames : Math.min(a.frames - 1, Math.floor(t * a.fps)); }
function drawSpr(name, anim, f, x, y, flip, o) {
  const s = SP[name], a = s.anims[anim] || s.anims.stand || s.anims.fly, im = img[name]; o = o || {};
  const sc = o.scale || PX; ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  if (o.rot) ctx.rotate(o.rot); if (flip) ctx.scale(-1, 1); if (o.flipY) ctx.scale(1, -1); if (o.alpha != null) ctx.globalAlpha = o.alpha;
  const dx = -s.ax * sc, dy = -s.ay * sc, rs = s.res || 1, pw = s.pw || s.fw * rs, ph = s.ph || s.fh * rs;   // sheets store `res` pixels per design pixel
  const sx = (s.ox || 0) + f * (s.cw || pw) + (s.pad || 0), sy = a.row * (s.ch || ph) + (s.pad || 0);   // character sheets carry a label column + a box around every frame; the frame is cropped from inside its box
  if (o.flash || o.tint) {
    tmp.width = pw; tmp.height = ph;
    tctx.drawImage(im, sx, sy, pw, ph, 0, 0, pw, ph);
    tctx.globalCompositeOperation = 'source-atop'; tctx.fillStyle = o.flash ? 'rgba(255,255,255,.8)' : o.tint; tctx.fillRect(0, 0, pw, ph); tctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(tmp, 0, 0, pw, ph, dx, dy, s.fw * sc, s.fh * sc);
  } else ctx.drawImage(im, sx, sy, pw, ph, dx, dy, s.fw * sc, s.fh * sc);
  ctx.restore();
}

// ------------------------------------------------------------ input
const keys = {}, tch = { ax: 0, az: 0, melee: false, range: false }; let jumpQ = false, specQ = false;
const GAMEKEYS = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') { if (e.code === 'Escape') escKey(); return; }   // typing the dev password
  if (GAMEKEYS.includes(e.code)) e.preventDefault();
  AU.resume(); if (e.repeat) return; keys[e.code] = true;
  if (e.code === 'KeyJ' || e.code === 'KeyZ') notePress('M'); if (e.code === 'KeyK' || e.code === 'KeyX') notePress('R');
  if (e.code === 'Space') jumpQ = true;
  if (e.code === 'KeyL' || e.code === 'KeyC') specQ = true;
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'Escape') escKey();
  if (e.code === 'KeyT' && G.test && !G.paused && G.state === 'fight') setTestMenu(!G.tmenu);   // test room: T opens / closes the test menu
  if (e.code === 'KeyP' && G.tmenu) return;
  if (e.code === 'KeyP') { if (G.dev && !G.paused) devSkip(); else togglePause(); }   // dev mode: P skips the wave, Esc pauses
  if (G.state === 'reward' && /^Digit[1-9]$/.test(e.code)) pickReward(+e.code[5] - 1);
  if (G.state === 'title' && G.screen === 'select') { const id = { Digit1: 'john', Digit2: 'jane', Digit3: 'jones', Digit4: 'jaggy', Digit5: 'jragon' }[e.code]; if (id) startRun(id); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
// Jones: every attack-button press is logged so two quick presses + Cast can form a spell combo
function notePress(type) { if (!P || P.id !== 'jones' || G.state === 'title') return; P.combo.push({ type, t: G.clock }); if (P.combo.length > 4) P.combo.shift(); }
function readInput() {
  let ax = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0) + tch.ax;
  let az = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0) + tch.az;
  return { ax: clamp(ax, -1, 1), az: clamp(az, -1, 1), melee: !!(keys.KeyJ || keys.KeyZ || tch.melee), range: !!(keys.KeyK || keys.KeyX || tch.range) };
}
function bindBtn(id, down, up) {
  const el = $(id);
  el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) {} el.classList.add('on'); AU.resume(); down(); });
  const end = () => { el.classList.remove('on'); if (up) up(); };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => el.addEventListener(n, end));
}
function bindTouch() {
  bindBtn('btnJump', () => { jumpQ = true; tch.jump = true; }, () => { tch.jump = false; }); bindBtn('btnSpec', () => { specQ = true; });
  const hold = (k) => { let tm = 0; return { down: () => { clearTimeout(tm); tch[k] = true; }, up: () => { clearTimeout(tm); tm = setTimeout(() => { tch[k] = false; }, 70); } }; };   // a very quick tap still lasts a few frames
  const hM = hold('melee'), hR = hold('range');
  bindBtn('btnMelee', () => { hM.down(); notePress('M'); }, hM.up); bindBtn('btnRange', () => { hR.down(); notePress('R'); }, hR.up);
  const z = $('joyZone'), base = $('joyBase'), knob = $('joyKnob'); let pid = null, cx = 0, cy = 0;
  z.addEventListener('pointerdown', e => {
    e.preventDefault(); AU.resume(); pid = e.pointerId; try { z.setPointerCapture(pid); } catch (x) {}
    const r = z.getBoundingClientRect(); cx = e.clientX; cy = e.clientY; base.style.display = 'block'; base.style.left = (cx - r.left) + 'px'; base.style.top = (cy - r.top) + 'px'; knob.style.transform = '';
  });
  z.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return; const R = base.offsetWidth / 2; let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy) || 1, k = Math.min(1, l / R);
    knob.style.transform = `translate(${dx / l * k * R}px,${dy / l * k * R}px)`; const m = k < 0.18 ? 0 : k; tch.ax = dx / l * m; tch.az = dy / l * m;
  });
  const end = e => { if (e.pointerId !== pid) return; pid = null; tch.ax = tch.az = 0; base.style.display = 'none'; };
  ['pointerup', 'pointercancel'].forEach(n => z.addEventListener(n, end));
}
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { document.body.classList.add('touch'); updateLayout(); } }, { passive: true });
// Block browser zoom (iOS Safari ignores user-scalable=no): pinch gestures, multi-finger moves and double-tap zoom.
['gesturestart', 'gesturechange', 'gestureend'].forEach(n => document.addEventListener(n, e => e.preventDefault()));
document.addEventListener('touchmove', e => { if (!e.target || e.target.tagName !== 'INPUT' && !(PT && e.target.closest && e.target.closest('.ov'))) e.preventDefault(); }, { passive: false });
let lastTouchEnd = 0;
document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastTouchEnd < 350 && !(e.target && e.target.tagName === 'INPUT')) e.preventDefault(); lastTouchEnd = n; }, { passive: false });
document.addEventListener('dblclick', e => e.preventDefault());
document.addEventListener('contextmenu', e => e.preventDefault());
if ('ontouchstart' in window || navigator.maxTouchPoints > 0) document.body.classList.add('touch');
// Portrait phones: the 16:9 game sits at the top, the controls go in a panel below it (CSS: body.pt). Needs a touch device.
let PT = false;
function updateLayout() { const pt = document.body.classList.contains('touch') && window.innerHeight > window.innerWidth; PT = pt; document.body.classList.toggle('pt', pt); }
addEventListener('resize', updateLayout); addEventListener('orientationchange', () => setTimeout(updateLayout, 120)); updateLayout();

// ------------------------------------------------------------ state
function loadDev() { try { localStorage.removeItem('fof_dev'); } catch (e) {} return false; }   // developer mode needs the password every session
let G = { state: 'title', screen: 'title', t: 0, clock: 0, paused: false, banner: null, flash: 0, rewardKind: null, offers: [], dev: loadDev(), test: null, tmenu: false, testPick: false };
let P = null, embers = [], enemies = [], shots = [], eshots = [], fx = [], zones = [], dogs = [], drops = [], aoes = [];
let cam = { x: 0, shake: 0 }, stageIdx = 0, round = 0, R = null, stats = { kills: 0, stages: 0, time: 0 };
const S = () => B.stages[stageIdx];
function setBanner(a, b, dur) { G.banner = { a, b: b || '', t: 0, dur: dur || 2 }; }
function addFx(kind, x, z, y, o) { fx.push(Object.assign({ kind, x, z, y, t: 0, delay: 0, dur: .3 }, o || {})); }
function addText(x, z, y, txt, col) { if (!G0.showDamageNumbers && col !== '#6f6') return; fx.push({ kind: 'text', x: x + rnd(-8, 8), z, y, txt, col: col || '#fff', t: 0, delay: 0, dur: .8 }); }

// ------------------------------------------------------------ player
function makePlayer(id) {
  const c = B.players[id];
  return { id, c, x: 140, z: 430, y: 0, vy: 0, face: 1, hp: c.maxHp, maxHp: c.maxHp, power: 0, powerMax: 100, ready: false, buff: 0, buffMax: 1, inv: 0, flash: 0, state: 'idle', t: 0, act: null, log: [],
    latch: null, up: { melee: 0, rs: 0, hp: 0, power: 0, specDur: 0, dogs: c.startDogs || 0, ammo: 0, dogDmg: 0, cmd: 0 }, perks: new Set(), minors: {}, dashCd: 0, djUsed: false, jh: -1, healAcc: 0, healT: 0, ammo: c.ammo, ammoMax: c.ammo, chainT: 0, nextHit: 0, mBuf: 0, mPrev: false, emptyT: 0, pull: null, auraT: 0, at: 0, moving: false, orbit: 0, combo: [], spell: null, chillT: 0, chillMax: 1, castBuf: 0, chillTicks: 0, chillAcc: 0, cmdCd: 0, comboCd: 0 };
}
const meleeMult = () => 1 + P.up.melee, rangeMult = () => 1 + P.up.rs, specialMult = () => 1 + P.up.rs;   // Range and Special share one perk
const hasPerk = id => !!P && !!P.perks && P.perks.has(id), PN = () => B.perkNums;
const isWW = () => !!P && P.id === 'jaggy' && P.buff > 0;   // Jaggy's werewolf form
function heal(v) { const a = Math.min(P.maxHp - P.hp, v); if (a > 0.4) { P.hp += a; addText(P.x, P.z, 70, '+' + Math.round(a), '#6f6'); } }
function recalc() {
  const old = P.maxHp; P.maxHp = P.c.maxHp * (1 + P.up.hp) * (isWW() ? 1 + P.c.special.hpBonus : 1);
  if (P.maxHp > old) P.hp += P.maxHp - old; else P.hp = Math.min(P.hp, P.maxHp);   // werewolf bonus HP is added on transforming and simply capped when it wears off
  const oa = P.ammoMax; P.ammoMax = Math.round(P.c.ammo * (1 + P.up.ammo)); P.ammo += P.ammoMax - oa;   // Jones: ammo is 0 and unused
  P.powerMax = 100 * Math.max(B.powerReqFloor, 1 - P.up.power); P.power = Math.min(P.power, P.powerMax);
}
function syncDogs() { while (dogs.length < P.up.dogs) dogs.push({ x: P.x, z: P.z, face: 1, cd: new WeakMap(), t: Math.random() }); }

function updPlayer(dt, canAct) {
  const c = P.c; P.at += dt; P.inv -= dt; P.flash -= dt; P.emptyT -= dt;
  if (P.cmdCd > 0) P.cmdCd -= dt; if (P.comboCd > 0) P.comboCd -= dt; if (P.chainT > 0) P.chainT -= dt; if (P.mBuf > 0) P.mBuf -= dt;
  if (P.buff > 0) { P.buff -= dt; if (P.buff <= 0) { P.spell = null; addFx('poof', P.x, P.z, 0, { dur: .5 }); if (P.id === 'jaggy') recalc(); } }
  if (P.chillT > 0) P.chillT -= dt;
  if (isWW() && P.hp > 0 && G.state !== 'dying') P.hp = Math.min(P.maxHp, P.hp + P.maxHp * P.c.special.regenPct * dt);   // werewolf: passive regeneration
  if (P.chillTicks > 0) { P.chillAcc += dt; if (P.chillAcc >= 1) { P.chillAcc -= 1; P.chillTicks--; if (G.state === 'fight' || G.state === 'advance' || G.state === 'intro') chillTick(); } }
  if (P.dashCd > 0) P.dashCd -= dt; if (P.y === 0) P.djUsed = false;
  const rdy = G.dev || P.power >= P.powerMax - 0.001; if (rdy && !P.ready) AU.sfx('ready'); P.ready = rdy;
  if (P.y > 0 || P.vy !== 0) { P.vy -= G0.gravity * dt; P.y += P.vy * dt; if (P.y <= 0) { P.y = 0; P.vy = 0; } }
  if (P.state === 'down') {
    P.t += dt; if (G.state === 'dying') { P.t = Math.min(P.t, 0.5); return; }
    if (P.t >= G0.knockdownTime) { P.state = 'idle'; P.t = 0; P.inv = 0.3; } return;
  }
  const I = readInput(), minX = cam.x + 26, maxX = cam.x + W - 26, sp = c.moveSpeed * (P.act ? G0.attackMoveFactor : 1) * (isWW() ? c.special.moveMult : 1) * (hasPerk('boots') ? 1 + PN().boots.speedBonus : 1);
  P.moving = !!(I.ax || I.az);
  if (I.melee && !P.mPrev && P.act && P.act.type === 'melee' && !P.act.air) P.mBuf = P.act.dur - P.act.t + G0.chain.buffer;   // a tap during a swing is remembered, so the next hit of the chain follows on without a gap
  P.mPrev = I.melee;
  P.x = clamp(P.x + I.ax * sp * dt, minX, maxX); P.z = clamp(P.z + I.az * sp * 0.75 * dt, ZMIN, ZMAX);
  if (P.pull) {
    const pl = P.pull, o = pl.e; pl.t += dt;
    if (!o || o.dead || pl.t > pl.dur || Math.abs(o.x - P.x) < 46) P.pull = null;
    else { P.x = clamp(P.x + sgn(o.x - P.x) * pl.speed * dt, minX, maxX); P.z = clamp(P.z + clamp(o.z - P.z, -1, 1) * 160 * dt, ZMIN, ZMAX); if (!P.act) P.face = sgn(o.x - P.x); }
  }
  if (!P.act && Math.abs(I.ax) > 0.15) P.face = sgn(I.ax);
  const jHeld = !!(keys.Space || tch.jump), doJump = () => { P.vy = c.jumpVelocity * (isWW() ? c.special.jumpMult : 1); AU.sfx('jump'); };
  if (jumpQ) {
    jumpQ = false;
    if (canAct && !P.act) {
      if (P.y === 0) { if (hasPerk('thunder') && (G.dev || P.dashCd <= 0) && jHeld) P.jh = 0; else doJump(); }   // Thunder dashers: a quick tap still jumps, holding dashes
      else if (hasPerk('bounce') && !P.djUsed) doubleJump();
    }
  }
  if (P.jh >= 0) { if (!canAct || P.act || P.y > 0) P.jh = -1; else if (!jHeld) { P.jh = -1; doJump(); } else { P.jh += dt; if (P.jh >= PN().thunder.hold) { P.jh = -1; thunderDash(minX, maxX); } } }
  if (specQ) { if (P.id === 'jones') P.castBuf = .7; else if (canAct && !P.act && P.ready && P.buff <= 0) startSpecial(); specQ = false; }
  if (P.castBuf > 0) { P.castBuf -= dt; if (canAct && !P.act) { P.castBuf = 0; tryCast(); } }   // Cast pressed during an attack swing waits for it to finish
  if (!canAct) return;
  // COMBINATION attack: melee + ranged pressed together on the ground. If one button landed a few frames earlier its wind-up is swallowed (and any ammo refunded).
  if (I.melee && I.range && P.y === 0 && (G.dev || P.comboCd <= 0)) {
    const a0 = P.act, cc = P.c.combo.ammoCost || 0;
    if (cc && !comboFree() && P.ammo + (a0 && !a0.fired && a0.spent || 0) < cc) { /* not enough ammo for the grenade: falls back to a normal melee / ranged attack */ }
    else if (!a0 || (!a0.fired && !a0.air && a0.t < G0.combo.window && (a0.type === 'melee' || a0.type === 'range'))) { if (a0 && a0.spent) P.ammo += a0.spent; startCombo(); }
  }
  if (P.act) {
    const a = P.act; a.t += dt;
    if (a.type === 'combo' && P.id === 'jragon' && a.t > P.c.combo.cancelAfter && (I.ax || I.az)) { P.act = null; return; }   // moving stops the flamethrower early
    if (a.type === 'combo') updCombo(a, dt);
    else if (a.type === 'dive') updDive(a, dt);
    else if (a.type === 'dash') updDash(a, dt);
    else {
      if (a.type === 'melee' && !a.air && a.lunge) { const q = a.t / a.dur; if (q > .15 && q < .55) P.x = clamp(P.x + P.face * a.lunge / (.4 * a.dur) * dt, minX, maxX); }   // surge forward into his bite
      if (!a.fired && a.t >= a.dur * a.at) { a.fired = true; if (a.type === 'melee') doMelee(); else if (a.type === 'range') doRange(); else if (a.type === 'cast' || a.type === 'slam') doSpell(a.spell); else if (a.type === 'special') jragonSlam(); }
      if (a.t >= a.dur) { if (a.type === 'melee' && !a.air) P.chainT = a.hit >= 2 ? 0 : G0.chain.window; P.act = null; }
    }
  } else if (I.melee || P.mBuf > 0) { P.mBuf = 0; startAct('melee'); } else if (I.range) startAct('range');
}
function startAct(type) {
  const c = P.c, air = P.y > 0, d = (air && c[type === 'melee' ? 'jumpMelee' : 'jumpRange']) || c[type]; let dur = d.duration, spent = 0;   // pressed in mid-air = jump attack
  if (type === 'range') {
    if (P.id === 'jaggy') {   // his ranged button is COMMAND: short cooldown, needs an enemy to send the dogs at
      if (!G.dev && P.cmdCd > 0) { if (P.emptyT <= 0) { P.emptyT = .5; AU.sfx('empty'); addText(P.x, P.z, 84, 'Command ' + P.cmdCd.toFixed(1) + 's', '#ffd24a'); } return; }
      if (!nearestFoe(P.x, P.z)) { if (P.emptyT <= 0) { P.emptyT = .5; AU.sfx('empty'); addText(P.x, P.z, 84, 'No target', '#ffd24a'); } return; }
    }
    const inf = G.dev || P.c.ammo === 0 || (P.id === 'jane' && P.buff > 0);   // Machine gun (or dev mode) = unlimited ammo; fighters with no ammo never run out
    const cost = air && d.ammoCost ? d.ammoCost : 1;   // Jane's air grenade costs 10
    if (!inf && P.ammo < cost) { if (P.emptyT <= 0) { P.emptyT = .5; AU.sfx('empty'); addText(P.x, P.z, 84, cost > 1 ? 'Need ' + cost + ' ammo' : 'No ammo', '#ffd24a'); } return; }
    if (!inf) { P.ammo -= cost; spent = cost; }
  }
  if (type === 'range' && P.id === 'jane' && P.buff > 0) dur /= (1 + c.special.attackSpeedBonus);
  if (type === 'melee' && jonesSword()) dur /= P.c.spells.spellSword.attackSpeedMult;
  if (type === 'melee' && isWW()) dur /= P.c.special.attackSpeedMult;
  if (type === 'melee' && air && d.dive) {   // John: drops straight down like a falling sword, hitting everything beneath him
    P.vy = -d.dive; P.act = { type: 'dive', t: 0, dur: 9, fired: true, air: true, spent: 0, hit: new Set(), landed: 0 }; AU.sfx('leap'); return;
  }
  let hit = 0, at = type === 'melee' ? d.hitAt : d.fireAt, lunge = 0;
  if (type === 'melee' && !air) {   // 3-hit chain: tap melee again soon after a swing to follow it up; hit 3 is the heavy finisher
    const ch = G0.chain, h = ch.hits; hit = P.chainT > 0 ? P.nextHit : 0; P.nextHit = (hit + 1) % 3; P.chainT = 0;
    dur *= h[hit].dur; if (h[hit].hitAt) at = h[hit].hitAt; lunge = (c.melee.lunge || 0) + (h[hit].lunge || 0);
  }
  P.act = { type, t: 0, dur, at, fired: false, air, spent, hit, lunge };
  if (type === 'melee') AU.sfx('swing');
}
function startSpecial() {
  const c = P.c; if (!G.dev) { P.power = 0; P.ready = false; }
  if (P.id === 'jragon') { P.act = { type: 'special', t: 0, dur: 1.05, at: .52, fired: false }; P.inv = Math.max(P.inv, 1.05); AU.sfx('special'); return; }   // instant Special: the slam itself is in jragonSlam()
  P.buff = P.buffMax = c.special.duration + P.up.specDur; if (P.id === 'jaggy') recalc();   // werewolf: bonus max HP
  P.act = { type: 'special', t: 0, dur: 0.6, at: 2, fired: true }; P.inv = Math.max(P.inv, 0.6); AU.sfx(P.id === 'jaggy' ? 'howl' : 'special');
  addFx('ring', P.x, P.z, 20, { dur: .7, col: P.id === 'john' ? '255,207,58' : P.id === 'jaggy' ? '255,50,40' : '255,106,42', r: 150 }); cam.shake = Math.max(cam.shake, 5);
}
// Jragon's Special: the axe slams down and a flaming pillar rises under EVERY living enemy on the map (one hit each; bosses lose at most bossMaxPct of their max health)
function jragonSlam() {
  const sp = P.c.special; AU.sfx('slam'); AU.sfx('fire'); cam.shake = Math.max(cam.shake, 16);
  addFx('ring', P.x + P.face * 46, P.z, 4, { dur: .6, col: '255,110,40', r: 230 }); addFx('ring', P.x + P.face * 46, P.z, 4, { dur: .9, col: '255,190,90', r: 380, delay: .1 });
  for (let k = 0; k < 10; k++) fx.push({ kind: 'debris', x: P.x + P.face * 46 + rnd(-60, 60), z: P.z + rnd(-16, 16), y: 0, vy: rnd(200, 420), t: 0, delay: rnd(0, .1), dur: .8, rot: rnd(0, 6), sc: rnd(1, 1.8) });
  const list = enemies.filter(e => !e.dead && e.spawnT <= 0).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x));
  list.forEach((e, i) => aoes.push({ kind: 'pillar', t: 0, e, delay: sp.windup + Math.min(i * sp.stagger, .5), dur: sp.windup + Math.min(i * sp.stagger, .5) + sp.rise, fired: false, ox: e.x, oz: e.z, dmg: sp.damage * specialMult() }));
}
function updPillar(a, dt) {
  const e = a.e, sp = P.c.special; a.t += dt;
  if (e && !e.dead && !a.fired) { a.ox = e.x; a.oz = e.z; }   // the pillar follows its target while it winds up
  if (!a.fired && a.t >= a.delay) {
    a.fired = true; AU.sfx('boom');
    if (e && !e.dead) {
      const d = e.boss ? Math.min(a.dmg, e.maxHp * sp.bossMaxPct) : a.dmg;
      hurtEnemy(e, d, { srcX: e.x, noKb: true, col: '#ffa040' }); if (!e.dead && !e.boss && !e.isBat) e.stun = Math.max(e.stun, sp.stun);
    }
    for (let k = 0; k < 4; k++) addFx('spark', a.ox + rnd(-16, 16), a.oz, rnd(4, 60), { dur: .3, scale: rnd(.8, 1.5), delay: rnd(0, .1) });
  }
}
function drawPillar(a) {
  const x = a.ox - cam.x, z = a.oz; if (x < -60 || x > W + 60) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (!a.fired) {   // telegraph: a glowing crack on the ground that grows until the pillar bursts out
    const q = clamp(a.t / a.delay, 0, 1); ctx.fillStyle = `rgba(255,${90 + q * 80 | 0},30,${.25 + q * .45})`; ctx.beginPath(); ctx.ellipse(x, z, 10 + q * 24, 3 + q * 8, 0, 0, 7); ctx.fill();
  } else {
    const u = (a.t - a.delay) / (a.dur - a.delay), rise = Math.min(1, u * 5), fade = u > .6 ? 1 - (u - .6) / .4 : 1, hgt = 150 * rise, wd = 30 + 7 * Math.sin(a.t * 30);
    glow(x, z - hgt * .4, 70, '255,120,30', .55 * fade);
    for (let k = 0; k < 9; k++) {
      const ph = (a.t * 3.1 + k * .37) % 1, y0 = z - ph * hgt, w = wd * (1 - ph * .55) * (.8 + .2 * Math.sin(a.t * 40 + k)), ox = Math.sin(a.t * 14 + k * 2.1) * 5 * ph;
      tongue(x + ox, y0 + 26 * (1 - ph * .4), 46 * rise, w, k % 3 === 0 ? '255,240,170' : '255,140,40', .55 * fade);
    }
    ctx.fillStyle = `rgba(255,210,120,${.4 * fade})`; ctx.fillRect(x - wd * .4, z - hgt, wd * .8, hgt);
  }
  ctx.restore();
}
// the living, grounded enemy closest to a point (used by Jaggy's Command)
function nearestFoe(x, z) {
  let b = null, bd = 1e9;
  for (const e of enemies) { if (e.dead || e.spawnT > 0 || e.isBat || e.flyer || e.air) continue; const d = Math.abs(e.x - x) + Math.abs(e.z - z) * 1.5; if (d < bd) { bd = d; b = e; } }
  return b;
}
// Jaggy's Command: every dog leaps to the enemy closest to Jaggy, bites it once, then goes back to orbiting. Werewolf mode halves the cooldown.
function doCommand() {
  const tg = nearestFoe(P.x, P.z), c = P.c.command; if (!tg) return;
  if (!G.dev) P.cmdCd = c.cooldown * Math.max(B.dogs.cmdCooldownFloor, 1 - P.up.cmd) * (isWW() ? c.wwCooldownMult : 1);
  dogs.forEach((d, i) => { d.cmd = { e: tg, t: 0, d0: Math.hypot(tg.x - d.x, tg.z - d.z) || 1 }; d.y = 0; d.ret = false; });
  AU.sfx('leap'); addText(P.x, P.z, 100, 'COMMAND', '#ffd24a');
}
const jonesSword = () => P && P.id === 'jones' && P.spell === 'sword' && P.buff > 0;
const SPELL_NAMES = { fireball: 'FIREBALL', sword: 'SPELL SWORD', earthquake: 'EARTHQUAKE', blizzard: 'BLIZZARD' }, SPELL_COLS = { fireball: '#ff9a3a', sword: '#8fd0ff', earthquake: '#d8a868', blizzard: '#a8e0ff' };
// the buffered two-press combo (R = ranged button, M = melee button) -> spell name, or null when stale / unknown
function comboSpell() {
  const k = P.combo, W = P.c.spells.comboWindow; if (k.length < 2) return null; const a = k[k.length - 2], b = k[k.length - 1];
  if (b.t - a.t > W || G.clock - b.t > W) return null;
  return { RR: 'fireball', MM: 'sword', RM: 'earthquake', MR: 'blizzard' }[a.type + b.type] || null;
}
function tryCast() {
  if (!P.ready) { if (P.emptyT <= 0) { P.emptyT = .6; AU.sfx('empty'); addText(P.x, P.z, 84, 'Special bar not full', '#ffd24a'); } return; }
  const sp = comboSpell();
  if (!sp) { if (P.emptyT <= 0) { P.emptyT = .6; AU.sfx('empty'); addText(P.x, P.z, 84, 'Two attacks, then Cast', '#ffd24a'); } return; }
  P.combo = []; if (!G.dev) { P.power = 0; P.ready = false; }
  const slam = sp === 'earthquake' || sp === 'blizzard';
  P.act = { type: slam ? 'slam' : 'cast', spell: sp, t: 0, dur: slam ? .8 : .62, at: slam ? .72 : .55, fired: false }; P.inv = Math.max(P.inv, .8); AU.sfx('special');
  addFx('ring', P.x, P.z, 20, { dur: .6, col: slam ? (sp === 'blizzard' ? '150,215,255' : '210,150,80') : (sp === 'fireball' ? '255,140,40' : '120,190,255'), r: 110 });
}
function doSpell(sp) {
  const S_ = P.c.spells; addText(P.x, P.z, 100, SPELL_NAMES[sp], SPELL_COLS[sp]);
  if (sp === 'fireball') {
    const f = S_.fireball; AU.sfx('fire'); cam.shake = Math.max(cam.shake, 6);
    shots.push({ x: P.x + P.face * 34, z: P.z, y: 40, vx: P.face * f.speed, vy: 0, g: 0, dmg: f.damage * specialMult(), type: 'fireball_big', pierce: true, hit: new Set(), hw: f.hitWidth, hd: f.hitDepth, life: 4, t: 0 });
  } else if (sp === 'sword') {
    P.buff = P.buffMax = S_.spellSword.duration + P.up.specDur; P.spell = 'sword'; AU.sfx('blade'); addFx('ring', P.x, P.z, 20, { dur: .8, col: '140,200,255', r: 180 }); addFx('poof', P.x, P.z, 0, { dur: .5 });
  } else if (sp === 'earthquake') quake();
  else if (sp === 'blizzard') { P.chillT = P.chillMax = S_.blizzard.duration + P.up.specDur; P.chillTicks = Math.round(S_.blizzard.duration + P.up.specDur); P.chillAcc = 0; AU.sfx('ice'); addFx('ring', P.x, P.z, 10, { dur: 1.0, col: '170,225,255', r: 520 }); addFx('ring', P.x, P.z, 10, { dur: 1.4, col: '210,240,255', r: 760, delay: .15 }); cam.shake = Math.max(cam.shake, 5); }
}
function chillTick() {   // Blizzard: every second each enemy loses a % of its max health
  const b = P.c.spells.blizzard;
  for (const e of enemies) { if (e.dead || e.spawnT > 0 || e.air) continue; hurtEnemy(e, e.maxHp * (e.boss ? b.bossTickPct : b.tickPct), { quiet: true, noKb: true, col: '#8fd8ff' }); }
}
function quake(q) {
  q = q || P.c.spells.earthquake; AU.sfx('slam'); cam.shake = 22;
  addFx('ring', P.x, P.z, 6, { dur: .6, col: '210,160,90', r: 460 }); addFx('ring', P.x, P.z, 6, { dur: .95, col: '150,105,64', r: 780, delay: .08 });
  const segs = []; for (let k = 0; k < 11; k++) { const ang = k / 11 * Math.PI * 2 + rnd(-.2, .2), pts = [[0, 0]]; let L = 0, a = ang; for (let j = 0; j < 6; j++) { L += rnd(70, 130); a += rnd(-.35, .35); pts.push([Math.cos(a) * L, Math.sin(a) * L * .38]); } segs.push(pts); }
  addFx('cracks', P.x, P.z, 0, { dur: 1.6, segs });
  for (let k = 0; k < 16; k++) fx.push({ kind: 'debris', x: P.x + rnd(-300, 300), z: P.z + rnd(-50, 50), y: 0, vy: rnd(260, 520), t: 0, delay: rnd(0, .25), dur: 1.0, rot: rnd(0, 6), sc: rnd(1.1, 2.2) });
  for (const e of enemies) {
    if (e.dead || e.spawnT > 0 || e.air || e.x < cam.x - 10 || e.x > cam.x + W + 10) continue;
    const dir = sgn(e.x - P.x) || P.face; hurtEnemy(e, e.maxHp * (e.boss ? q.bossDamagePct : q.damagePct), { srcX: P.x - dir, kb: q.knockback });
    if (!e.dead && !e.isBat) { if (e.boss) e.kx = dir * q.knockback * q.bossKnockbackFactor; else e.stun = Math.max(e.stun, .5); }
  }
}

// ------------------------------------------------------------------ v9: jump attacks, explosions and combination attacks
// hit every enemy inside an ellipse (rx wide, rz deep, plus half the enemy's width); o.hit = Set so one enemy is only hit once, o.stun, o.bossKb
function aoeHit(cx, cz, rx, rz, dmg, o) {
  o = o || {}; let n = 0;
  for (const e of enemies) {
    if (e.dead || e.spawnT > 0 || e.air) continue;
    const dx = (e.x - cx) / (rx + e.w / 2), dz = (e.z - cz) / rz; if (dx * dx + dz * dz > 1) continue;
    if (o.hit) { if (o.hit.has(e)) continue; o.hit.add(e); }
    const ch = o.once ? !o.once.has(e) : !!o.charge; if (o.once) o.once.add(e);
    hurtEnemy(e, dmg, { srcX: cx, kb: o.kb == null ? 200 : o.kb, charge: ch }); n++;
    if (!e.dead && o.stun && !e.boss && !e.isBat) e.stun = Math.max(e.stun, o.stun);
    if (!e.dead && o.bossKb && e.boss) e.kx = (sgn(e.x - cx) || 1) * o.bossKb;
  }
  return n;
}
function explode(x, z, r, dmg, kind) {
  AU.sfx('boom'); cam.shake = Math.max(cam.shake, 7);
  const col = kind === 'fire' ? '255,120,40' : '255,200,90';
  addFx('blast', x, z, 14, { dur: .42, r, fire: kind === 'fire' }); addFx('ring', x, z, 6, { dur: .38, col, r: r * 1.5 });
  for (let k = 0; k < 7; k++) addFx('spark', x + rnd(-r * .6, r * .6), z + rnd(-r * .25, r * .25), rnd(4, 40), { dur: .3, scale: rnd(.8, 1.6), delay: rnd(0, .1) });
  aoeHit(x, z, r, r * .75, dmg, { charge: true, kb: 280 });
}
function updDive(a, dt) {   // John's jump melee: every enemy under the falling blade is hit once, then a small burst where he lands
  const m = P.c.jumpMelee, dmg = P.c.melee.damage * m.damageMult * meleeMult();
  if (!a.landed) {
    for (const e of enemies) {
      if (e.dead || e.spawnT > 0 || e.air || a.hit.has(e)) continue;
      if (Math.abs(e.x - P.x) < m.hw + e.w / 2 && Math.abs(e.z - P.z) < m.hd && P.y <= (e.h || 60) + 30) { a.hit.add(e); hurtEnemy(e, dmg, { srcX: P.x, kb: 120, charge: true }); addFx('spark', e.x, e.z, e.h * .6 || 30, { dur: .2, scale: 1.2 }); }
    }
    if (P.y <= 0 || P.vy >= 0) {   // landed
      a.landed = 1; a.lt = 0; aoeHit(P.x, P.z, m.landRadius, m.landDepth, dmg, { hit: a.hit, charge: true, kb: 260 });
      addFx('ring', P.x, P.z, 6, { dur: .35, col: '255,236,180', r: m.landRadius * 1.1 }); AU.sfx('slam'); cam.shake = Math.max(cam.shake, 5);
    }
  } else { a.lt += dt; if (a.lt >= m.recover) P.act = null; }
}
function jumpMelee() {
  const c = P.c, m = c.jumpMelee; let dmg = c.melee.damage * m.damageMult * meleeMult(), reach = m.reach, depth = m.depth; const sw = jonesSword();
  if (sw) { const c3 = c.spells.spellSword; dmg *= c3.damageMult; reach *= c3.reachMult; depth *= c3.areaMult; }
  if (isWW()) dmg *= c.special.damageMult;
  const off = m.offset != null ? m.offset : reach / 2 - 4;
  zones.push({ x: P.x + P.face * off, z: P.z, hw: reach / 2, hd: depth, t: 0.14, delay: 0, dmg, hit: new Set(), charge: true });
  if (P.id === 'john') { addFx('stab', P.x + P.face * 22, P.z, P.y, { dur: .32 }); AU.sfx('swing'); }
  else {
    const pal = { jane: ['255,236,200', '230,190,120', '255,255,255'], jones: ['110,90,255', '160,220,255', '255,255,255'], jaggy: ['255,60,40', '255,160,140', '255,255,255'], jragon: ['255,170,70', '255,226,170', '255,255,255'] }[P.id];
    addFx('jarc', P.x, P.z, P.y + 24, { face: P.face, dur: .3, R: reach * (sw ? .45 : .8), Ry: reach * (sw ? .3 : .55), pal });
    if (sw) AU.sfx('blade');
  }
}
function jumpRange(dmg) {
  const r = P.c.jumpRange, fy = P.y + 38;
  if (P.id === 'john' || P.id === 'jones') {   // a fan of three projectiles flying down and forward
    const bolt = P.id === 'jones';
    r.angles.forEach(a => {
      const q = a * Math.PI / 180, vx = P.face * Math.sin(q) * r.speed, vy = -Math.cos(q) * r.speed;
      shots.push(bolt ? { x: P.x + P.face * 22, z: P.z, y: fy + 4, vx, vy, g: 0, dmg, type: 'bolt', life: 2, maxD: r.maxDistance, dist: 0, t: 0 } : { x: P.x + P.face * 18, z: P.z, y: fy, vx, vy, g: 0, dmg, type: 'arrow', life: 2 });
    });
    AU.sfx(bolt ? 'bolt' : 'bow'); return;
  }
  if (P.id === 'jragon') { const q = r.angle * Math.PI / 180; shots.push({ x: P.x + P.face * 26, z: P.z, y: fy + 6, vx: P.face * Math.cos(q) * r.speed, vy: -Math.sin(q) * r.speed, g: 0, dmg: r.damage * rangeMult(), type: 'fireball_big', sc: .7, splash: r.splash, life: 3, t: 0 }); AU.sfx('fire'); return; }   // fireball diagonally to the ground
  if (P.id === 'jane') { shots.push({ x: P.x + P.face * 14, z: P.z, y: fy, vx: P.face * r.vx, vy: -r.vy, g: r.gravity, dmg: r.damage * rangeMult(), type: 'grenade', splash: r.radius, life: 2, t: 0 }); AU.sfx('leap'); return; }
}
function comboFree() { return G.dev || P.c.ammo === 0 || (P.id === 'jane' && P.buff > 0); }   // fighters with no ammo, Jane's machine gun and dev mode never pay
function startCombo() {
  const c = P.c.combo; if (!G.dev) P.comboCd = c.cooldown != null ? c.cooldown : G0.combo.cooldown;
  if (c.ammoCost && !comboFree()) P.ammo -= c.ammoCost;
  if (P.id === 'jones') P.combo = [];   // the two simultaneous presses must not be read as a spell combo
  P.act = { type: 'combo', t: 0, dur: c.duration, fired: false, n: 0, at: 2 };
  if (P.id === 'john') AU.sfx('swing');
}
function updCombo(a, dt) {
  const c = P.c.combo;
  if (P.id === 'john') {   // whirlwind: every full turn of the sword hits everything around him once
    const turn = c.duration / c.spins;
    while (a.n < c.spins && a.t >= (a.n + .5) * turn) {
      a.n++; const dmg = P.c.melee.damage * c.damageMult * meleeMult();
      aoeHit(P.x, P.z, c.radius, c.depth, dmg, { charge: true, kb: c.knockback }); addFx('whirl', P.x, P.z, 30, { dur: .36, R: c.radius }); AU.sfx('swing'); cam.shake = Math.max(cam.shake, 3);
    }
  } else if (!a.fired && a.t >= a.dur * (c.fireAt || c.hitAt || c.startAt)) {
    a.fired = true;
    if (P.id === 'jane') { shots.push({ x: P.x + P.face * 24, z: P.z, y: P.y + 44, vx: P.face * c.vx, vy: c.vy, g: c.gravity, dmg: c.damage * rangeMult(), type: 'grenade', splash: c.radius, life: 3, t: 0 }); AU.sfx('leap'); }
    else if (P.id === 'jones') {
      AU.sfx('slam'); AU.sfx('zap'); cam.shake = Math.max(cam.shake, 8); addFx('ring', P.x + P.face * 30, P.z, 6, { dur: .45, col: '120,190,255', r: c.radius * 1.2 });
      aoes.push({ kind: 'zap', t: 0, dur: c.zapTime, step: c.zapTime / c.ticks, tt: 0, n: 0, ticks: c.ticks, dmg: c.damage * specialMult(), rx: c.radius, rz: c.depth, once: new Set(), ox: P.x + P.face * 30, oz: P.z, face: P.face });
    } else if (P.id === 'jragon') {   // flamethrower: lasts until the combo's duration runs out or he moves
      AU.sfx('fire'); const left = a.dur - a.t;
      aoes.push({ kind: 'flame', follow: true, t: 0, dur: left, step: c.tick, tt: 0, n: 0, ticks: Math.round(left / c.tick), dmg: c.dps * c.tick * specialMult(), len: c.length, d: c.depth, face: P.face, once: new Set(), off: 40, hy: 58 });
    } else if (P.id === 'jaggy') {
      AU.sfx('howl'); cam.shake = Math.max(cam.shake, 6);
      for (let k = 0; k < 3; k++) addFx('ring', P.x, P.z, 24, { dur: .5, col: k === 1 ? '255,224,208' : '255,90,70', r: c.radius * (1 + k * .08), delay: k * .1 });
      addFx('ring', P.x, P.z, 10, { dur: .9, col: '255,120,100', r: 620, delay: .12 });
      aoeHit(P.x, P.z, c.all ? 1e5 : c.radius, c.all ? 1e5 : c.depth, c.damage * specialMult() * (isWW() ? P.c.special.damageMult : 1), { charge: true, kb: c.knockback, stun: c.stun, bossKb: c.knockback * c.bossKnockbackFactor });   // the howl reaches every enemy on the map
    }
  }
  if (a.t >= a.dur) P.act = null;
}
function updAoes(dt) {
  for (const a of aoes) {
    if (a.kind === 'pillar') { updPillar(a, dt); continue; }
    a.t += dt; if (a.follow) { if (!(P && P.act && P.act.type === 'combo' && P.state !== 'down')) a.t = a.dur; else a.face = P.face; } if (a.follow && a.t >= a.dur) a.n = a.ticks;
    a.tt += dt;
    while (a.n < a.ticks && a.tt >= a.step * a.n) {
      a.n++;
      if (a.kind === 'zap') { aoeHit(a.ox, a.oz, a.rx, a.rz, a.dmg, { once: a.once, kb: 90 }); if (a.n % 2) AU.sfx('zap'); }
      else {
        if (a.n % 5 === 1) AU.sfx('fire');
        const x0 = P.x + a.face * (a.off || 26);
        for (const e of enemies) {
          if (e.dead || e.spawnT > 0 || e.air) continue;
          const dx = (e.x - x0) * a.face; if (dx < -e.w / 2 || dx > a.len + e.w / 2 || Math.abs(e.z - P.z) > a.d + 6) continue;
          const ch = !a.once.has(e); a.once.add(e); hurtEnemy(e, a.dmg, { srcX: x0 - a.face * 40, kb: 60, charge: ch, quiet: a.n % 2 === 0 });
        }
      }
    }
  } aoes = aoes.filter(a => a.t < a.dur);
}
function doMelee() {
  if (P.act && P.act.air) { jumpMelee(); return; }
  const m = P.c.melee, hit = P.act ? P.act.hit || 0 : 0, hc = G0.chain.hits[hit]; let dmg = m.damage * meleeMult() * hc.dmg, reach = m.reach * hc.reach, depth = m.depth * (hc.depth || 1); const sw = jonesSword();
  if (sw) { const c3 = P.c.spells.spellSword; dmg *= c3.damageMult; reach *= c3.reachMult; depth *= c3.areaMult; }
  if (isWW()) dmg *= P.c.special.damageMult;
  zones.push({ x: P.x + P.face * (reach / 2 + 6), z: P.z, hw: reach / 2, hd: depth, t: 0.12, delay: 0, dmg, hit: new Set(), charge: true, kb: 170 * hc.kb });
  if (hit === 2) { cam.shake = Math.max(cam.shake, 4); AU.sfx('blade'); }
  if (P.id === 'jones') { if (sw) { addFx('arc', P.x, P.z, hit === 1 ? 20 : 34, { face: P.face, dur: .26, R: reach + 10, Ry: Math.min(92, reach * .5), up: hit === 1 }); AU.sfx('blade'); } else addFx('slash_staff', P.x + P.face * 40 * hc.reach, P.z, hit === 1 ? 52 : 30, { face: P.face, dur: .22, up: hit === 1, scale: hc.reach * (hit === 2 ? 1.25 : 1) }); }
  else if (P.id === 'jaggy') {   // the orange-red claw arc (same as his jump attack), sized to the reach of this hit
    const ww = isWW() ? 1.2 : 1; addFx('jarc', P.x, P.z, hit === 1 ? 20 : 36, { face: P.face, dur: hit === 2 ? .3 : .24, R: reach * .8 * ww, Ry: Math.min(70, reach * .5) * ww, up: hit === 1, pal: ['255,60,40', '255,160,140', '255,255,255'] });
  }
  else if (P.id === 'jragon') {   // heavy axe arc, sized to the reach of this hit; the finisher also shakes the ground
    addFx('jarc', P.x, P.z, hit === 1 ? 22 : 40, { face: P.face, dur: hit === 2 ? .34 : .26, R: reach * .82, Ry: Math.min(84, reach * .55), up: hit === 1, pal: ['255,170,70', '255,226,170', '255,255,255'] });
    if (hit === 2) { addFx('ring', P.x + P.face * reach * .7, P.z, 4, { dur: .4, col: '255,150,60', r: 90 }); for (let k = 0; k < 6; k++) fx.push({ kind: 'debris', x: P.x + P.face * (reach * .7 + rnd(-24, 24)), z: P.z + rnd(-10, 10), y: 0, vy: rnd(160, 320), t: 0, delay: 0, dur: .6, rot: rnd(0, 6), sc: rnd(.9, 1.5) }); }
  }
  else if (P.id === 'john') addFx('slash', P.x + P.face * 40 * hc.reach, P.z, hit === 1 ? 52 : 30, { face: P.face, dur: .22, up: hit === 1, scale: hc.reach * (hit === 2 ? 1.25 : 1) });
  else addFx('slash_rifle', P.x + P.face * 34 * hc.reach, P.z, hit === 1 ? 52 : 30, { face: P.face, dur: .22, up: hit === 1, scale: hc.reach * (hit === 2 ? 1.25 : 1) });
  if (P.id === 'john' && P.buff > 0) {
    const f = P.c.special;
    for (let k = 1; k <= f.flurryCount; k++) {
      const x = P.x + P.face * (m.reach / 2 + 6 + f.flurrySpacing * k);
      zones.push({ x, z: P.z, hw: m.reach / 2, hd: m.depth, t: 0.14, delay: f.flurryDelay * k, dmg, hit: new Set(), charge: false });
      addFx('slash', x - P.face * m.reach * .25, P.z, hit === 1 ? 52 : 30, { face: P.face, dur: .22, delay: f.flurryDelay * k, up: hit === 1, scale: hc.reach });
    }
  }
}
function doRange() {
  const r = P.c.range; let dmg = r.damage * rangeMult();
  if (P.id === 'jane' && P.buff > 0) dmg *= 1 + P.c.special.damageBonus;
  if (P.id === 'jaggy') { doCommand(); return; }
  if (P.act && P.act.air) { jumpRange(dmg); return; }
  if (P.id === 'jragon') { shots.push({ x: P.x + P.face * 40, z: P.z, y: 44, vx: P.face * r.projectileSpeed, vy: 0, g: 0, dmg, type: 'fireball_big', sc: .8, splash: r.splash, life: 8, t: 0 }); AU.sfx('fire'); return; }   // slow, hard-hitting fireball (explodes on the first enemy)
  if (P.id === 'jones') { shots.push({ x: P.x + P.face * 32, z: P.z, y: 42, vx: P.face * r.projectileSpeed, vy: 0, g: 0, dmg, type: 'bolt', life: 3, maxD: r.maxDistance, dist: 0, t: 0 }); AU.sfx('bolt'); return; }
  shots.push({ x: P.x + P.face * 26, z: P.z, y: 38, vx: P.face * r.projectileSpeed, vy: 0, g: r.gravity, dmg, type: P.id === 'john' ? 'arrow' : 'bullet', life: 2.5 });
  if (P.id === 'jane') addFx('spark', P.x + P.face * 44, P.z, 40, { dur: .15, scale: .8 });
  AU.sfx(P.id === 'john' ? 'bow' : 'gun');
}
function hurtPlayer(d, srcX, src) {
  if (G.dev || P.inv > 0 || P.state === 'down' || P.hp <= 0) return;   // dev mode: invincible
  if (hasPerk('guard')) d *= 1 - PN().guard.reduce; if (hasPerk('angel')) d *= 1 - PN().angel.reduce;   // Spirit Guard / Angel wings
  if (hasPerk('thorns') && src && !src.dead) hurtEnemy(src, d * PN().thorns.reflect, { quiet: true, noKb: true, col: '#d97fb0' });   // Thorns aura: half of it goes straight back
  P.hp -= d; if (G.test && G.test.hp) P.hp = P.maxHp; P.inv = G0.hurtIframes; P.flash = .15; AU.sfx('hurt'); addText(P.x, P.z, 78, Math.round(d), '#ff5a5a'); cam.shake = Math.max(cam.shake, 3);
  P.log.push({ t: G.clock, a: d }); P.log = P.log.filter(l => G.clock - l.t <= G0.knockdownWindow);
  const sum = P.log.reduce((s, l) => s + l.a, 0);
  if (P.hp <= 0) { P.hp = 0; die(); return; }
  if (sum > G0.knockdownThreshold * P.maxHp) knockDown();
}
const inSpecial = () => !!P && P.buff > 0;   // a timed Special form (John flurry, Jane machine gun, Jaggy werewolf, Jones spell sword): cannot be knocked down
function knockDown() {
  if (G.dev || P.state === 'down' || inSpecial()) return; P.state = 'down'; P.t = 0; P.act = null; P.pull = null; P.log = []; P.vy = Math.max(P.vy, 180); AU.sfx('fall');
  if (P.latch) detach(P.latch); cam.shake = Math.max(cam.shake, 6);
}
function die() {
  if (G.test) { P.hp = P.maxHp; P.inv = 1.5; P.state = 'idle'; P.act = null; addText(P.x, P.z, 90, 'Respawned', '#6f6'); return; }   // test room: no game over
  if (G.state === 'dying') return; G.state = 'dying'; G.t = 0; P.state = 'down'; P.t = 0.5; P.act = null; P.vy = Math.max(P.vy, 180); if (P.latch) detach(P.latch);
  AU.stopMusic(); AU.sfx('over');
}

// ------------------------------------------------------------ enemies
function spawnEnemy(type, x, z, o) {
  o = o || {}; const d = B.enemies[type], sp = SP[d.sprite], sf = d.sizeSf || sp.fh / 64, st = S();
  const hp = d.boss ? st.bossHp : st.minionHp * (d.hpMult || 1);
  const e = { type, d, x, z, y: 0, vy: 0, hp, maxHp: hp, face: x < P.x ? 1 : -1, state: 'move', at: rnd(0, 2), wt: 0, boss: !!d.boss, w: 34 * sf, h: 60 * sf, sf, flash: 0, stun: 0, kx: 0, contactCd: .6,
    offx: rnd(-14, 14), dead: false, deadT: 0, summoned: !!o.summoned, dmg: d.dmg * st.dmgMult, moving: false, inView: false, spawnT: o.poof ? 0.45 : 0, rt: 0,
    ab: (d.abilities || []).map(a => ({ a, cd: rr(a.interval) * (d.boss ? .55 : .7) + rnd(.5, 2) })) };
  e.swCd = 0; e.swT = 0; e.zT = 0; e.zDelay = d.boss ? 0 : rr(G0.zChaseDelay); e.zSpd = rnd(.6, 1);   // each enemy waits a random time before it starts lining up with the player's depth, so a crowd spreads out instead of forming one line
  if (d.flyer) { e.flyer = true; e.y = 58; e.w = 30; e.h = 30; e.fs = 'hover'; e.ft = 0; e.nextDive = rnd(1, 2.5); e.seed = rnd(0, 6); }
  enemies.push(e); if (o.poof) addFx('poof', x, z, 0, { dur: .5 }); return e;
}
function spawnBats(a) {
  for (let i = 0; i < a.count; i++) {
    if (enemies.filter(e => e.isBat && !e.dead).length >= G0.maxBats) break;
    const L = Math.random() < .5, z = rnd(ZMIN, ZMAX), x = L ? cam.x - 40 : cam.x + W + 40;
    enemies.push({ isBat: true, type: 'bat', d: B.enemies.bat, x, z, y: 34, vx: (L ? 1 : -1) * a.speed, vz: (P.z - z) * .3, face: L ? 1 : -1, hp: 1, maxHp: 1, w: 26, h: 26, sf: 1, dead: false, deadT: 0, flash: 0, at: rnd(0, 3),
      spawnT: i * .28, dmg: a.dmg * S().dmgMult, boss: false, state: 'fly', stun: 0, kx: 0, contactCd: 0, ab: [] });
  }
}
function canUse(e, a) {
  const dx = Math.abs(P.x - e.x); if (!(e.x > cam.x + 24 && e.x < cam.x + W - 24) || P.state === 'down' || G.state === 'dying') return false;
  switch (a.type) {
    case 'shoot': return dx < 560;
    case 'pounce': return dx >= a.range[0] && dx <= a.range[1];
    case 'suck': return dx >= a.range[0] && dx <= a.range[1] && !P.latch;
    case 'summon': return enemies.filter(x => x.summoned && !x.dead).length + a.count <= a.max;
    case 'howl': return true;
    case 'lob': return dx < 560 && dx > 60;
    case 'grab': return dx >= a.range[0] && dx <= a.range[1] && !P.pull && Math.abs(P.z - e.z) < 90;
    case 'slam': return true;
    case 'bats': return enemies.filter(x => x.isBat && !x.dead).length === 0;
  } return false;
}
function contact(e) {
  if (e.contactCd > 0 || P.state === 'down' || P.inv > 0 || e.dmg <= 0) return;
  if (Math.abs(P.x - e.x) < e.w * .5 + 14 && Math.abs(P.z - e.z) < 14 && P.y < e.y + e.h * .55) { hurtPlayer(e.dmg, e.x, e); e.contactCd = G0.contactCooldown; }
}
function detach(e) { if (P.latch === e) P.latch = null; if (e.state === 'latch') { e.state = 'recover'; e.rt = .8; e.y = 0; e.x = P.x + P.face * 46; } }
function fireAbility(e) {
  const a = e.cur.a, st = S();
  switch (a.type) {
    case 'shoot': {
      const ang = Math.atan2(P.z - e.z, P.x - e.x);
      for (let i = 0; i < a.count; i++) { const q = ang + (i - (a.count - 1) / 2) * a.spread; eshots.push({ x: e.x + e.face * 22, z: e.z, y: 34, vx: Math.cos(q) * a.speed, vz: Math.sin(q) * a.speed, dmg: a.dmg * st.dmgMult, owner: e, life: 6, t: 0, kind: a.kind || 'orb', vy: 0, g: 0 }); }
      AU.sfx(a.kind === 'fire' ? 'fire' : 'zap'); e.state = 'recover'; e.rt = .4; break;
    }
    case 'summon': {
      const list = Array.isArray(a.spawn) ? a.spawn : [a.spawn];
      for (let i = 0; i < a.count; i++) spawnEnemy(pick(list), clamp(e.x + rnd(-170, 170), cam.x + 40, cam.x + W - 40), rnd(ZMIN, ZMAX), { summoned: true, poof: true });
      AU.sfx('summon'); cam.shake = Math.max(cam.shake, 4); e.state = 'recover'; e.rt = .6; break;
    }
    case 'lob': {
      const sx = e.x + e.face * 18, sy = 46, g = a.gravity, T = clamp(Math.abs(P.x - sx) / a.speed, .35, 1.7), vy = (30 - sy + .5 * g * T * T) / T;
      eshots.push({ x: sx, z: e.z, y: sy, vx: (P.x - sx) / T, vz: (P.z - e.z) / T, vy, g, dmg: a.dmg * st.dmgMult, owner: e, life: T + 1.5, t: 0, kind: a.shot });
      AU.sfx(a.shot === 'arrow' ? 'bow' : 'swing'); e.state = 'recover'; e.rt = .5; break;
    }
    case 'grab': {
      const sx = e.x + e.face * 16, ddx = P.x - sx, ddz = P.z - e.z, L = Math.hypot(ddx, ddz) || 1;
      eshots.push({ x: sx, z: e.z, y: 14, vx: ddx / L * a.speed, vz: ddz / L * a.speed, vy: 0, g: 0, dmg: a.dmg * st.dmgMult, life: 1.4, t: 0, kind: 'bandage', owner: e, a });
      AU.sfx('grab'); e.state = 'recover'; e.rt = .7; break;
    }
    case 'slam': e.state = 'slam'; e.sl = { t: 0, a, tx: clamp(P.x, cam.x + 60, cam.x + W - 60), tz: P.z, locked: false }; AU.sfx('leap'); break;
    case 'bats': spawnBats(a); AU.sfx('bat'); e.state = 'recover'; e.rt = .6; break;
    case 'howl':
      AU.sfx('howl'); G.flash = .6; cam.shake = 14; addFx('ring', e.x, e.z, 20, { dur: .9, col: '255,40,40', r: 520 });
      if (P.state !== 'down') knockDown(); e.state = 'recover'; e.rt = .7; break;
    case 'pounce': case 'suck': {
      const dx = clamp(P.x - e.x, -a.range[1] - 80, a.range[1] + 80), dz = P.z - e.z;
      e.state = 'leap'; e.lt = 0; e.leapT = a.leapTime; e.lvx = dx / a.leapTime; e.lvz = dz / a.leapTime; e.vy = .5 * G0.gravity * a.leapTime; e.leapHit = false; e.face = dx >= 0 ? 1 : -1; AU.sfx('leap'); break;
    }
  }
}
const slowF = e => (P && P.chillT > 0 ? P.c.spells.blizzard.speedFactor : 1) * (e && e.slowT > 0 ? PN().boots.slow : 1);   // Jones' Blizzard halves enemy movement
function updBat(e, dt) {
  e.x += e.vx * slowF(e) * dt; e.z = clamp(e.z + e.vz * dt, ZMIN - 10, ZMAX + 10); e.y = 34 + Math.sin(e.at * 7) * 10;
  if (P.state !== 'down' && P.inv <= 0 && Math.abs(P.x - e.x) < 24 && Math.abs(P.z - e.z) < 14 && P.y < e.y + 8) { hurtPlayer(e.dmg, e.x, e); e.dead = true; e.deadT = .5; }
  if (e.x < cam.x - 140 || e.x > cam.x + W + 140) { e.dead = true; e.deadT = 2; }
}
function updFlyer(e, dt) {
  const d = e.d, spd = d.speed * slowF(e); e.ft += dt; e.face = P.x > e.x ? 1 : -1; e.moving = true;
  if (!e.inView && e.x > cam.x + 30 && e.x < cam.x + W - 30) e.inView = true;
  const mv = (tx, tz, sp) => { const mx = tx - e.x, mz = tz - e.z, l = Math.hypot(mx, mz) || 1, k = Math.min(1, l / 20); e.x += mx / l * sp * k * dt; e.z = clamp(e.z + mz / l * sp * k * dt * .8, ZMIN - 20, ZMAX); };
  if (e.fs === 'hover') {
    const tx = !e.inView ? clamp(e.x, cam.x + 90, cam.x + W - 90) : P.x + Math.sin(e.at * 1.4 + e.seed) * 170, tz = P.z + Math.cos(e.at * 1.1 + e.seed) * 40;
    mv(tx, tz, spd * .55); e.y += (58 + Math.sin(e.at * 5) * 6 - e.y) * Math.min(1, 4 * dt);
    if (e.ft > e.nextDive && e.inView && P.state !== 'down') { e.fs = 'dive'; e.ft = 0; e.tx = P.x; e.tz = P.z; }
  } else if (e.fs === 'dive') {
    mv(e.tx, e.tz, spd * 1.5); e.y += (20 - e.y) * Math.min(1, 7 * dt);
    if (P.state !== 'down' && P.inv <= 0 && Math.abs(P.x - e.x) < 26 && Math.abs(P.z - e.z) < 16 && P.y < e.y + 34) { hurtPlayer(e.dmg, e.x, e); e.fs = 'away'; e.ft = 0; }
    else if (e.ft > 1.0 || (Math.abs(e.tx - e.x) < 8 && e.ft > .35)) { e.fs = 'away'; e.ft = 0; }
  } else {
    e.x += (P.x >= e.x ? -1 : 1) * spd * .9 * dt; e.y += (66 - e.y) * Math.min(1, 3 * dt);
    if (e.ft > .9) { e.fs = 'hover'; e.ft = 0; e.nextDive = rnd(1.4, 2.8); }
  }
  if (e.inView) e.x = clamp(e.x, cam.x + 24, cam.x + W - 24);
}
function updEnemy(e, dt) {
  e.at += dt; e.flash -= dt; e.contactCd -= dt;
  if (e.dead) { e.deadT += dt; if (e.flyer) e.y = Math.max(0, e.y - 300 * dt); return; }
  if (e.spawnT > 0) { e.spawnT -= dt; return; }
  if (e.isBat) return updBat(e, dt);
  if (e.flyer) return updFlyer(e, dt);
  const d = e.d; if (e.kx) { e.x += e.kx * dt; e.kx *= Math.pow(0.002, dt); if (Math.abs(e.kx) < 8) e.kx = 0; }
  for (const ab of e.ab) ab.cd -= dt; e.swCd -= dt;
  if (e.stun > 0) { e.stun -= dt; e.moving = false; return; }
  const dx = P.x - e.x;
  switch (e.state) {
    case 'move': {
      for (const ab of e.ab) if (ab.cd <= 0 && canUse(e, ab.a)) { ab.cd = rr(ab.a.interval); e.cur = ab; e.state = 'wind'; e.wt = 0; e.windup = ab.a.windup; e.moving = false; return; }
      if (Math.abs(dx) > 6) e.face = dx > 0 ? 1 : -1;
      if (d.swing && e.swCd <= 0 && P.state !== 'down' && Math.abs(dx) < d.swing.reach && Math.abs(P.z - e.z) < 22) { e.state = 'swing'; e.swT = 0; e.swDone = false; e.moving = false; break; }
      let tx = P.x + e.offx; const tz = P.z;
      if (!e.inView) { e.offT = (e.offT || 0) + dt; tx = clamp(e.x, cam.x + 70, cam.x + W - 70); if (e.offT > 5) e.x = clamp(e.x, cam.x + 40, cam.x + W - 40); }   // walk into view first, never retreat off-screen
      else if (d.ai === 'ranged') {
        const ad = Math.abs(dx), fleeX = e.x - sgn(dx) * 220;
        if (ad < d.keepDist - 50) tx = (fleeX > cam.x + 60 && fleeX < cam.x + W - 60) ? fleeX : e.x + sgn(dx) * 40;   // cornered at the edge: stand and fight instead of fleeing
        else if (ad < d.keepDist + 50) tx = e.x;
      }
      e.zT += dt; const mx = tx - e.x, mz = e.zT < e.zDelay ? 0 : tz - e.z; e.moving = false;
      if (Math.abs(mx) > 5 || Math.abs(mz) > 5) {
        const spd = d.speed * slowF(e); e.x += sgn(mx) * Math.min(1, Math.abs(mx) / 12) * spd * dt; e.z = clamp(e.z + sgn(mz) * Math.min(1, Math.abs(mz) / 12) * spd * .7 * (e.zT < e.zDelay + 2 ? e.zSpd : 1) * dt, ZMIN, ZMAX); e.moving = true;
      }
      contact(e); break;
    }
    case 'wind': e.wt += dt; if (Math.abs(dx) > 6) e.face = dx > 0 ? 1 : -1; if (e.wt >= e.windup) fireAbility(e); break;
    case 'leap': {
      const a = e.cur.a; e.lt += dt; e.x += e.lvx * dt; e.z = clamp(e.z + e.lvz * dt, ZMIN, ZMAX); e.vy -= G0.gravity * dt; e.y += e.vy * dt;
      if (!e.leapHit && P.state !== 'down' && P.inv <= 0 && Math.abs(P.x - e.x) < (e.w + 30) / 2 && Math.abs(P.z - e.z) < 20 && P.y < e.y + e.h * .7) {
        e.leapHit = true;
        if (a.type === 'pounce') hurtPlayer(a.dmg * S().dmgMult, e.x, e);
        else if (!P.latch) { e.state = 'latch'; P.latch = e; e.latchT = a.latchTime; e.tick = .25; e.hitsL = 0; e.y = 24; AU.sfx('suck'); break; }
      }
      if ((e.y <= 0 && e.lt > .1) || e.lt >= e.leapT + .2) { e.y = 0; e.vy = 0; e.state = 'recover'; e.rt = a.type === 'pounce' ? .55 : .7; }
      break;
    }
    case 'latch': {
      const a = e.cur.a; e.x = P.x + P.face * 10; e.z = P.z + 1; e.y = 24; e.face = -P.face;
      if (P.state === 'down' || P.latch !== e || P.hp <= 0) { detach(e); break; }
      e.tick -= dt; if (e.tick <= 0) { e.tick = a.tick; hurtPlayer(a.tickDmg * S().dmgMult, e.x, e); e.hp = Math.min(e.maxHp, e.hp + a.heal); addText(e.x, e.z, e.h + 10, '+' + a.heal, '#6f6'); AU.sfx('suck'); }
      e.latchT -= dt; if (e.latchT <= 0 || e.hitsL >= a.breakHits) detach(e); break;
    }
    case 'swing': {
      const sw = d.swing; e.swT += dt; e.moving = false;
      if (e.swT < sw.windup * .8 && Math.abs(dx) > 6) e.face = dx > 0 ? 1 : -1;
      if (!e.swDone && e.swT >= sw.windup) {
        e.swDone = true; AU.sfx('swing'); const cx = e.x + e.face * sw.reach * .5;
        if (P.state !== 'down' && P.inv <= 0 && Math.abs(P.x - cx) < sw.reach * .5 + 16 && Math.abs(P.z - e.z) < 24 && P.y < 38) hurtPlayer(sw.dmg * S().dmgMult, e.x, e);
      }
      if (e.swT >= sw.windup + sw.recover) { e.state = 'move'; e.swCd = sw.cooldown; }
      break;
    }
    case 'slam': {
      const s = e.sl, a = s.a; s.t += dt; const up = a.riseTime, air = a.airTime, fall = a.fallTime;
      if (s.t < up) { const q = s.t / up; e.y = 640 * q * q; e.face = sgn(P.x - e.x); }
      else if (s.t < up + air) {
        e.air = true; e.y = 700; const at = s.t - up;
        if (at < a.lockAt * air) { s.tx = clamp(s.tx + clamp(P.x - s.tx, -150 * dt, 150 * dt), cam.x + 60, cam.x + W - 60); s.tz = clamp(s.tz + clamp(P.z - s.tz, -100 * dt, 100 * dt), ZMIN, ZMAX); } else s.locked = true;
        e.x = s.tx; e.z = s.tz;
      } else if (s.t < up + air + fall) { const q = (s.t - up - air) / fall; e.y = 700 * (1 - q * q); e.x = s.tx; e.z = s.tz; e.air = true; }
      else {
        e.y = 0; e.air = false; e.x = s.tx; e.z = s.tz; AU.sfx('slam'); cam.shake = 14; addFx('ring', e.x, e.z, 6, { dur: .5, col: '255,120,40', r: a.radius * 1.4 });
        if (P.state !== 'down' && P.y < 30 && Math.abs(P.x - e.x) < a.radius + 8 && Math.abs(P.z - e.z) < a.radius * .42) { hurtPlayer(a.dmg * S().dmgMult, e.x, e); if (P.hp > 0 && P.state !== 'down') knockDown(); }
        e.state = 'recover'; e.rt = 1.1; e.sl = null;
      }
      break;
    }
    case 'recover': e.rt -= dt; e.moving = false; contact(e); if (e.rt <= 0) e.state = 'move'; break;
  }
  if (!e.inView && e.x > cam.x + 30 && e.x < cam.x + W - 30) e.inView = true;
  if (e.inView && e.state !== 'latch' && e.state !== 'leap' && e.state !== 'slam') e.x = clamp(e.x, cam.x + 24, cam.x + W - 24);
}
function hurtEnemy(e, dmg, o) {
  if (e.dead || e.spawnT > 0 || e.air) return false; o = o || {};
  if (hasPerk('demon')) dmg *= 1 + PN().demon.dmg;   // Demon wings: all damage dealt +50%
  if (G.dev) dmg = e.hp + 1;   // developer mode: any hit kills
  e.hp -= dmg; e.flash = .1; addText(e.x, e.z, e.isBat ? 50 : e.h + 4, Math.round(dmg), o.col || '#fff'); if (!o.quiet) { addFx('spark', e.x, e.z, e.isBat ? e.y : e.h * .55, { dur: .22 }); AU.sfx('hit'); }
  if (e.state === 'latch') e.hitsL++;
  if (!o.noKb && !e.boss && !e.isBat && !e.flyer && e.state !== 'latch' && e.state !== 'leap') { e.stun = .22; e.kx = sgn(e.x - (o.srcX == null ? P.x : o.srcX)) * (o.kb || 150); }
  if (o.charge && P.buff <= 0) P.power = Math.min(P.powerMax, P.power + G0.powerPerHit);
  if (e.hp <= 0) killEnemy(e); return true;
}
function killEnemy(e) {
  e.dead = true; e.deadT = 0; if (P.latch === e) detach(e); if (!e.isBat) stats.kills++; if (!e.boss && !e.isBat && !e.summoned) rollDrops(e); AU.sfx(e.boss ? 'bossdie' : 'die');
  if (e.boss) { cam.shake = 16; eshots.length = 0; enemies.forEach(b => { if (b.isBat && !b.dead) { b.dead = true; b.deadT = 0; } }); }
}

// ------------------------------------------------------------ stage flow
function devSkip() {
  if (G.state !== 'fight' || !R) return;
  stats.kills += Math.max(0, R.quota - R.spawned); R.spawned = R.quota; R.bossSpawned = true;
  enemies.forEach(e => { if (!e.dead) killEnemy(e); }); eshots.length = 0; R.clearT = 1.2;
}
function startRun(id) {
  if (G.testPick) { startTest(id); return; }
  G.test = null; $('btnTest').classList.add('hidden'); AU.resume(); P = makePlayer(id); stats = { kills: 0, stages: 0, time: 0 }; stageIdx = 0; G.clock = 0; dogs = [];
  ['title', 'select', 'options', 'finish'].forEach(i => $(i).classList.add('hidden')); G.screen = null; beginCard(true);
  $('btnSpec').textContent = id === 'jones' ? 'CAST' : 'SPECIAL'; $('btnRange').textContent = id === 'jaggy' ? 'COMMAND' : 'RANGED';
}
// fade to black, show the stage name card, then fade into the stage
function beginCard(first) { G.state = 'stagecard'; G.t = first ? 1 : 0; G.nextStage = first ? 0 : stageIdx + 1; G.cardSet = false; G.banner = null; if (!first) AU.stopMusic(); }
function resetStage() {
  enemies = []; shots = []; eshots = []; fx = []; zones = []; drops = []; aoes = []; embers = []; round = 0; cam.x = 0; cam.shake = 0; G.flash = 0;
  Object.assign(P, { x: 140, z: 430, y: 0, vy: 0, hp: P.maxHp, power: 0, buff: 0, act: null, state: 'idle', latch: null, log: [], inv: .6, ready: false, ammo: P.ammoMax, pull: null, emptyT: 0, combo: [], spell: null, chillT: 0, castBuf: 0, chillTicks: 0, chillAcc: 0, cmdCd: 0 });
  recalc(); P.hp = P.maxHp;   // (also drops the werewolf bonus HP if Jaggy was transformed)
  syncDogs(); dogs.forEach(d => { d.x = P.x; d.z = P.z; d.cmd = null; d.ret = false; d.aoff = 0; d.y = 0; });
}
function enterIntro() { G.state = 'intro'; G.t = 0; G.fadeA = 1; AU.music(stageIdx, false); AU.sfx('stage'); }
function startRound() {
  R = { quota: S().enemiesPerRound[round], spawned: 0, spawnT: .8, boss: round === 2, bossSpawned: false, clearT: 0 };
  G.state = 'fight'; G.t = 0; setBanner('Wave ' + (round + 1), '', 1.6); AU.sfx('wave');
}
function updSpawner(dt) {
  const st = S();
  if (R.boss && !R.bossSpawned && R.spawned >= R.quota * .5) {
    R.bossSpawned = true; const b = spawnEnemy(st.boss, cam.x + W + 90, 430, {}); b.face = -1;
    setBanner(b.d.title, 'Boss', 2.6); AU.sfx('boss'); AU.music(stageIdx, true);
  }
  R.spawnT -= dt;
  if (R.spawnT <= 0 && R.spawned < R.quota) {
    const r = Math.random(), L = Math.random() < .5;
    const type = r < st.rareChance ? pick(st.rares) : r < st.rareChance + st.uncommonChance ? pick(st.uncommon) : pick(st.minions);
    spawnEnemy(type, L ? cam.x - 50 : cam.x + W + 50, rnd(ZMIN, ZMAX), {}); R.spawned++; R.spawnT = st.spawnInterval * rnd(.85, 1.15);
  }
}
// ------------------------------------------------------------------ v11: perks (see balance.js `perks` / `perkNums`)
const grounded = e => !e.dead && e.spawnT <= 0 && !e.air && !e.isBat && !e.flyer;
// the world-side of every major perk; runs every frame the fight is live
function updPerks(dt) {
  if (!P || P.hp <= 0 || G.state === 'dying') return;
  const N = PN();
  for (const e of enemies) if (e.slowT > 0) e.slowT -= dt;
  if (hasPerk('boots') && P.moving) {   // enemies trailing close behind you are slowed
    const bz = N.boots;
    for (const e of enemies) { if (!grounded(e)) continue; const behind = (P.x - e.x) * P.face; if (behind >= bz.behindMin && behind <= bz.behindMax && Math.abs(e.z - P.z) < bz.depth) e.slowT = bz.slowTime; }
  }
  if (hasPerk('heal')) { P.hp = Math.min(P.maxHp, P.hp + P.maxHp * N.heal.pct * dt); P.healT += dt; if (P.healT >= 1) { P.healT = 0; if (P.hp < P.maxHp - .5) addText(P.x, P.z, 70, '+' + Math.round(P.maxHp * N.heal.pct), '#6f6'); } }
  if (hasPerk('celestial') && P.buff <= 0) P.power = Math.min(P.powerMax, P.power + P.powerMax * N.celestial.regen * dt);
  if (hasPerk('flameA')) {
    P.faT = (P.faT || 0) - dt;
    if (P.faT <= 0) { P.faT = N.flameA.tick; const d = N.flameA.dps * N.flameA.tick * specialMult(); for (const e of enemies) if (!e.dead && e.spawnT <= 0 && !e.air && Math.abs(e.x - P.x) < N.flameA.radius + e.w * .3 && Math.abs(e.z - P.z) < N.flameA.depth) hurtEnemy(e, d, { quiet: true, noKb: true, col: '#ff9a3a' }); }
  }
  if (hasPerk('flame')) {
    const F = N.flame;
    if (P.y === 0 && P.state !== 'down') { if (P.lastEx == null) { P.lastEx = P.x; P.lastEz = P.z; } if (Math.hypot(P.x - P.lastEx, (P.z - P.lastEz) * 1.4) >= F.dropEvery) { P.lastEx = P.x; P.lastEz = P.z; embers.push({ x: P.x - P.face * 4, z: P.z + 2, t: 0, life: F.life, s: Math.random() * 9 }); if (embers.length > F.maxEmbers) embers.shift(); } }
    const d = F.dps * F.tick * specialMult();
    for (const e of enemies) { if (e.dead || e.spawnT > 0 || e.air || e.flyer || (e.emberCd || 0) > G.clock) continue; if (embers.some(m => Math.abs(e.x - m.x) < F.radius + e.w * .3 && Math.abs(e.z - m.z) < F.depth + 4)) { e.emberCd = G.clock + F.tick; hurtEnemy(e, d, { quiet: true, noKb: true, col: '#ff9a3a' }); } }   // standing on several embers still only burns once per tick
  }
  for (const m of embers) m.t += dt; embers = embers.filter(m => m.t < m.life);
}
function doubleJump() {   // Featherweight (double jump): one extra jump in mid-air, and a cloud that shoves grounded enemies underneath away
  const N = PN().bounce; P.djUsed = true; P.vy = P.c.jumpVelocity * (isWW() ? P.c.special.jumpMult : 1) * N.jumpMult; AU.sfx('jump');
  addFx('cloud', P.x, P.z, P.y, { dur: .55 });
  for (const e of enemies) if (grounded(e) && !e.boss && Math.abs(e.x - P.x) < N.pushRadius && Math.abs(e.z - P.z) < N.pushDepth && e.state !== 'latch') { e.stun = Math.max(e.stun || 0, .3); e.kx = (sgn(e.x - P.x) || P.face) * N.push; }
}
function thunderDash(minX, maxX) {   // Thunder dashers: a short, fast dash forward trailing a bolt that paralyses what it passes through
  const N = PN().thunder, x1 = clamp(P.x + P.face * N.dist, minX, maxX);
  if (!G.dev) P.dashCd = N.cooldown;
  P.act = { type: 'dash', t: 0, dur: N.time, fired: true, x0: P.x, x1, hit: new Set() }; P.inv = Math.max(P.inv, N.time + .1);
  addFx('zapline', P.x, P.z, 40, { x1, dur: .4 }); AU.sfx('zap'); cam.shake = Math.max(cam.shake, 3);
}
function updDash(a, dt) {
  const N = PN().thunder, q = Math.min(1, a.t / a.dur), px = P.x; P.x = a.x0 + (a.x1 - a.x0) * q; P.inv = Math.max(P.inv, .1);
  const lo = Math.min(px, P.x) - 14, hi = Math.max(px, P.x) + 14;
  for (const e of enemies) {
    if (!grounded(e) || a.hit.has(e) || e.x < lo - e.w * .4 || e.x > hi + e.w * .4 || Math.abs(e.z - P.z) > N.width) continue;
    a.hit.add(e); hurtEnemy(e, N.damage * specialMult(), { quiet: true, noKb: true, col: '#bfe6ff' }); if (!e.boss) { e.stun = Math.max(e.stun || 0, N.stun); e.kx = 0; }
    addFx('spark', e.x, e.z, e.h * .5, { dur: .3, scale: 1.4 });
  }
  if (a.t >= a.dur) P.act = null;
}
// ------------------------------------------------------------------ v12: TEST ROOM (main menu > Test Mode)
// A single fixed screen with no waves: unlimited health / special bar / ammo, any major perk on or off, and zombies on demand. Open the menu with T (or the flask button).
function startTest(id) {
  AU.resume(); G.test = { hp: false, power: false, ammo: false, zombies: false, zt: 0 }; G.testPick = false; G.tmenu = false;
  P = makePlayer(id); stats = { kills: 0, stages: 0, time: 0 }; stageIdx = 0; G.clock = 0; dogs = []; R = null; G.paused = false;
  ['title', 'select', 'options', 'finish'].forEach(i => $(i).classList.add('hidden')); G.screen = null;
  resetStage(); G.state = 'fight'; G.t = 0; G.fadeA = 1; AU.music(0, false); setBanner('Test room', 'Press T for the test menu', 3);
  $('btnSpec').textContent = id === 'jones' ? 'CAST' : 'SPECIAL'; $('btnRange').textContent = id === 'jaggy' ? 'COMMAND' : 'RANGED';
  $('btnTest').classList.remove('hidden'); buildTestMenu();
}
function spawnTestZombie() {
  const t = G0.test, L = Math.random() < .5, e = spawnEnemy('zombie', L ? cam.x - 40 : cam.x + W + 40, rnd(ZMIN, ZMAX), {});
  e.hp = e.maxHp = t.zombieHp; return e;
}
function updTest(dt) {
  const T = G.test, t = G0.test;
  if (T.hp) P.hp = P.maxHp; if (T.power) P.power = P.powerMax; if (T.ammo) P.ammo = P.ammoMax;
  if (T.zombies) { T.zt -= dt; if (T.zt <= 0 && enemies.filter(e => !e.dead).length < t.maxZombies) { spawnTestZombie(); T.zt = t.interval; } }
}
function setTestMenu(v) {
  if (v && !G.test) return; G.tmenu = !!v; if (v) G.banner = null; $('tmenu').classList.toggle('hidden', !v);
  if (v) { for (const k in keys) keys[k] = false; refreshTestMenu(); setTimeout(() => $('tmClose').focus(), 30); }
}
function refreshTestMenu() {
  if (!G.test) return; const T = G.test, set = (id, on) => { $(id).classList.toggle('on', on); $(id).querySelector('.st').textContent = on ? 'On' : 'Off'; };
  set('tmHp', T.hp); set('tmPower', T.power); set('tmAmmo', T.ammo); set('tmZomb', T.zombies);
  $('tPerks').querySelectorAll('.tg').forEach(b => { const on = P.perks.has(b.dataset.id); b.classList.toggle('on', on); b.querySelector('.st').textContent = on ? 'On' : 'Off'; });
}
function buildTestMenu() {
  $('tPerks').innerHTML = B.perks.major.concat(B.perks.wings).map(r => `<button class="btn sec tg" data-id="${r.id}" title="${r.desc.replace(/"/g, '&quot;')}"><span>${iconHtml(r.id, 'pic')} ${localPerk(r, 'major').name}</span><b class="st">Off</b></button>`).join('');
  $('tPerks').querySelectorAll('.tg').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.id, on = P.perks.has(id); if (on) { P.perks.delete(id); if (id === 'flame') embers = []; if (id === 'thunder') P.jh = -1; } else P.perks.add(id);
    if (id === 'dog') { P.up.dogs = (P.c.startDogs || 0) + (on ? 0 : 1); dogs.length = Math.min(dogs.length, P.up.dogs); if (P.id === 'jaggy') P.dogPicks = on ? 0 : 1; syncDogs(); }   // Animal Companion in the test room: one extra dog on / off
    refreshTestMenu();
  }));
  paintIcons($('tPerks'));
}
function bindTest() {
  [['tmHp', 'hp'], ['tmPower', 'power'], ['tmAmmo', 'ammo'], ['tmZomb', 'zombies']].forEach(([id, k]) => $(id).addEventListener('click', () => { G.test[k] = !G.test[k]; if (k === 'zombies') G.test.zt = 0; refreshTestMenu(); }));
  $('tmSpawn').addEventListener('click', () => spawnTestZombie());
  $('tmClear').addEventListener('click', () => { enemies.length = 0; eshots.length = 0; });
  $('tmClose').addEventListener('click', () => setTestMenu(false)); $('tmExit').addEventListener('click', toMenu);
  $('btnTest').addEventListener('click', () => setTestMenu(!G.tmenu));
}
// ---- offers
function localPerk(r, group) { return Object.assign({ group }, r, P.id === 'jaggy' && r.jaggy ? r.jaggy : {}); }
function perkOffers(kind) {
  const PK = B.perks, free = r => !P.perks.has(r.id), jg = P.id === 'jaggy';
  if (kind === 'minor') return PK.minor.map(r => localPerk(r, 'minor'));
  const majors = PK.major.filter(r => !(jg && r.id === 'dog')), tag = (list, g) => list.filter(free).map(r => localPerk(r, g));   // Jaggy gets the Animal Companion as a fixed extra choice (it stacks), so it is not part of his random draw
  let out;
  if (G.dev) out = tag(majors, 'major').concat(tag(PK.wings, 'wings'));      // developer mode: every perk that is still available
  else if (stageIdx === 3) out = tag(PK.wings, 'wings');                     // the Stage 4 boss: the three wings
  else out = tag(majors, 'major').sort(() => Math.random() - .5).slice(0, 3);
  if (jg) out.push(localPerk(PK.major.find(r => r.id === 'dog'), 'major'));  // Jaggy: always offered, always stackable
  return out;
}
function openReward(kind) {
  G.state = 'reward'; G.rewardKind = kind; AU.sfx('reward');
  const offers = perkOffers(kind); G.offers = offers;
  $('rwTitle').textContent = kind === 'minor' ? 'Wave cleared. Choose a minor perk.' : stageIdx === 3 ? 'Boss down. Choose your wings.' : 'Boss down. Choose a major perk.';
  $('rwCards').classList.toggle('many', offers.length > 4);
  $('rwCards').innerHTML = offers.map((r, i) => { const n = r.group === 'minor' ? P.minors[r.id] || 0 : 0;
    return `<div class="card rw" tabindex="0" data-i="${i}"><div class="ic">${iconHtml(r.id)}</div><div class="nm">${r.name}</div><p class="ds">${r.desc}</p>${n ? `<div class="own">You have x${n}</div>` : ''}<div class="key">${i < 9 ? 'press ' + (i + 1) : ''}</div></div>`; }).join('');
  $('rwCards').querySelectorAll('.card').forEach(c => c.addEventListener('click', () => pickReward(+c.dataset.i))); paintIcons($('rwCards'));
  $('reward').classList.remove('hidden');
}
function pickReward(i) {
  if (G.state !== 'reward' || !G.offers[i]) return; const r = G.offers[i], u = P.up;
  if (r.group === 'minor') {
    P.minors[r.id] = (P.minors[r.id] || 0) + 1;
    if (r.hp) u.hp += r.hp; if (r.melee) u.melee += r.melee; if (r.rs) u.rs += r.rs; if (r.dogDmg) u.dogDmg += r.dogDmg; if (r.specDur) u.specDur += r.specDur;
  } else if (r.id === 'dog') { u.dogs++; if (P.id === 'jaggy') P.dogPicks = (P.dogPicks || 0) + 1; else P.perks.add('dog'); }   // Animal Companion: one more dog (Jaggy can stack it)
  else P.perks.add(r.id);
  recalc(); syncDogs(); AU.sfx('pick'); $('reward').classList.add('hidden');
  if (G.rewardKind === 'minor') { round++; G.state = 'advance'; G.t = 0; }
  else { stats.stages++; if (stageIdx >= 4) return finish(true); AU.sfx('win'); beginCard(false); }
}

function finish(win) {
  G.state = 'over'; AU.stopMusic(); if (win) AU.sfx('win'); stats.time = G.clock;
  const m = Math.floor(stats.time / 60), s = Math.floor(stats.time % 60);
  $('fnTitle').textContent = win ? 'You survived' : 'You died'; $('fnKills').textContent = stats.kills; $('fnStages').textContent = stats.stages + ' / 5';
  $('fnTime').textContent = m + ':' + String(s).padStart(2, '0');
  $('finish').classList.remove('hidden'); setTimeout(() => $('btnAgain').focus(), 50);
}

// ------------------------------------------------------------ update
function updZones(dt) {
  for (const z of zones) {
    if (z.delay > 0) { z.delay -= dt; continue; } z.t -= dt;
    for (const e of enemies) {
      if (e.dead || e.spawnT > 0 || z.hit.has(e)) continue;
      if (Math.abs(e.x - z.x) < z.hw + e.w / 2 && Math.abs(e.z - z.z) < z.hd + 6) { z.hit.add(e); hurtEnemy(e, z.dmg, { charge: z.charge, kb: z.kb || 170, srcX: P.x }); }
    }
  } zones = zones.filter(z => z.delay > 0 || z.t > 0);
}
function updShots(dt) {
  for (const s of shots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.vy -= s.g * dt; s.life -= dt; s.t = (s.t || 0) + dt;
    if (s.maxD) { s.dist += Math.hypot(s.vx, s.vy) * dt; if (s.dist >= s.maxD) { s.life = 0; continue; } }   // energy bolts fade out after their max distance
    if (s.pierce) {   // Fireball: burns through everything in its path, once per enemy
      for (const e of enemies) {
        if (e.dead || e.spawnT > 0 || s.hit.has(e)) continue;
        if (Math.abs(e.x - s.x) < e.w / 2 + s.hw && Math.abs(e.z - s.z) < s.hd) { s.hit.add(e); hurtEnemy(e, s.dmg, { kb: 260, srcX: s.x - sgn(s.vx) * 30 }); addFx('spark', e.x, e.z, e.h * .55, { dur: .3, scale: 1.4 }); }
      }
      if (Math.random() < dt * 40) addFx('spark', s.x - sgn(s.vx) * rnd(10, 50), s.z + rnd(-10, 10), s.y + rnd(-14, 14), { dur: .25, scale: rnd(.4, .8) });
      if (s.x < cam.x - 160 || s.x > cam.x + W + 160) s.life = 0; continue;
    }
    if (s.y <= 0) { s.life = 0; if (s.splash) explode(s.x, s.z, s.splash, s.dmg, s.type === 'grenade' ? 'grenade' : 'fire'); else addFx('spark', s.x, s.z, 4, { dur: .15, scale: .5 }); continue; }
    for (const e of enemies) {
      if (e.dead || e.spawnT > 0) continue; const fl = e.isBat || e.flyer, lo = fl ? e.y - 22 : e.y - 6, hi = fl ? e.y + 22 : e.y + e.h;
      if (Math.abs(e.x - s.x) < e.w / 2 + 6 && Math.abs(e.z - s.z) < 16 && s.y >= lo && s.y <= hi) { if (s.splash) explode(s.x, s.z, s.splash, s.dmg, s.type === 'grenade' ? 'grenade' : 'fire'); else hurtEnemy(e, s.dmg, { charge: true, kb: 110, srcX: s.x - sgn(s.vx) * 30 }); if (!s.splash && s.type === 'fireball_big') addFx('spark', e.x, e.z, e.h * .55, { dur: .3, scale: 1.4 }); s.life = 0; break; }
    }
    if (s.x < cam.x - 120 || s.x > cam.x + W + 120) s.life = 0;
  } shots = shots.filter(s => s.life > 0);
  for (const s of eshots) {
    s.x += s.vx * dt; s.z += s.vz * dt; s.y += s.vy * dt; s.vy -= s.g * dt; s.life -= dt; s.t += dt;
    if (s.g > 0 && s.y <= 0) { s.life = 0; addFx('spark', s.x, s.z, 4, { dur: .15, scale: .5 }); continue; }
    if (P.state !== 'down' && P.inv <= 0 && Math.abs(P.x - s.x) < 18 && Math.abs(P.z - s.z) < 14 && s.y >= P.y - 8 && s.y <= P.y + 64) {
      s.life = 0; addFx('spark', s.x, s.z, s.y, { dur: .2 }); hurtPlayer(s.dmg, s.x, s.owner);
      if (!G.dev && s.kind === 'bandage' && s.owner && !s.owner.dead) { P.pull = { e: s.owner, t: 0, dur: s.a.pullTime, speed: s.a.pullSpeed }; AU.sfx('grab'); }
    }
    if (s.x < cam.x - 160 || s.x > cam.x + W + 160 || s.z < ZMIN - 60 || s.z > ZMAX + 60) s.life = 0;
  } eshots = eshots.filter(s => s.life > 0);
}
function updDogs(dt) {
  const n = dogs.length, dmg = B.dogs.damageFactor * P.c.melee.damage * meleeMult() * (1 + P.up.dogDmg); P.orbit += B.dogs.orbitSpeed * dt;
  dogs.forEach((d, i) => {
    d.t += dt; if (d.biteT != null) d.biteT += dt; const cm = d.cmd, cc = P.c.command;
    if (cm) {   // Jaggy's Command: leap to the target, bite once, go home. If the target dies on the way, jump to the next closest enemy.
      cm.t += dt; if (!cm.e || cm.e.dead || cm.e.spawnT > 0) cm.e = nearestFoe(P.x, P.z);
      if (!cm.e || cm.t > cc.timeout) { d.cmd = null; d.y = 0; }
    }
    if (d.cmd || d.ret) d.prx = null;
    if (d.cmd) {
      const e = d.cmd.e, side = i % 2 ? 1 : -1, tx = e.x + side * (e.w * .5 + 12), tz = e.z + ((i % 3) - 1) * 7, dx = tx - d.x, dz = tz - d.z, dist = Math.hypot(dx, dz), step = cc.leapSpeed * dt;
      d.face = sgn(e.x - d.x) || d.face;
      if (dist <= step) {   // arrived: the one bite, then back to the orbit
        d.x = tx; d.z = tz; d.y = 0; d.biteT = 0; d.bface = d.face; d.cd.set(e, G.clock + B.dogs.hitCooldown); hurtEnemy(e, dmg * cc.damageMult, { kb: 110, srcX: d.x }); d.cmd = null; d.ret = true;   // now it WALKS back to Jaggy
      } else { d.x += dx / dist * step; d.z += dz / dist * step; d.y = Math.sin(clamp(1 - dist / d.cmd.d0, 0, 1) * Math.PI) * Math.min(60, d.cmd.d0 * .25); }
    } else if (d.ret) {   // after a Command bite the dog walks home at a normal pace, then picks up the orbit from wherever it met him
      const dx = d.x - P.x, dz = (d.z - P.z) / .4, far = Math.hypot(P.x - d.x, P.z - d.z), sp = B.dogs.returnSpeed * Math.max(1, far / 520);
      d.y = Math.max(0, (d.y || 0) - 300 * dt);
      if (far <= B.dogs.orbitRadius * .9) { d.ret = false; d.aoff = Math.atan2(dz, dx) - (P.orbit + i * Math.PI * 2 / n); }
      else { d.x += (P.x - d.x) / far * sp * dt; d.z += (P.z - d.z) / far * sp * dt; d.face = P.x > d.x ? 1 : -1; d.walking = true; }
    } else {
      const a = P.orbit + (d.aoff || 0) + i * Math.PI * 2 / n, tx = P.x + Math.cos(a) * B.dogs.orbitRadius, tz = P.z + Math.sin(a) * B.dogs.orbitRadius * .4, k = Math.min(1, 12 * dt);
      d.x += (tx - d.x) * k; d.z += (tz - d.z) * k; d.y = Math.max(0, (d.y || 0) - 300 * dt);
      const rx = d.x - P.x, dvx = d.prx == null ? 0 : rx - d.prx; d.prx = rx;   // face the way he is circling (his motion relative to the fighter, so it still turns while the fighter runs)
      if (Math.abs(dvx) > .25 && !(d.biteT != null && d.biteT < .3)) d.face = dvx > 0 ? 1 : -1;
    }
    if (d.cmd) return;   // no incidental bites while a dog is running its Command
    const gap = B.dogs.hitCooldown;
    for (const e of enemies) {
      if (e.dead || e.spawnT > 0) continue;
      if (Math.abs(e.x - d.x) < e.w / 2 + 18 && Math.abs(e.z - d.z) < 36 && (d.cd.get(e) || 0) < G.clock) { d.cd.set(e, G.clock + gap); d.biteT = 0; d.bface = sgn(e.x - d.x); d.face = d.bface; hurtEnemy(e, dmg, { kb: 110, srcX: d.x }); }
    }
  });
}
function rollDrops(e) {
  const D = G0.drops, xs = clamp(e.x, cam.x + 30, cam.x + W - 30); let off = 0;
  if (Math.random() < D.heartChance) { drops.push({ kind: 'heart', x: xs, z: e.z, t: 0, life: D.lifetime }); off = 18; }
  if (Math.random() < D.ammoChance) drops.push({ kind: P.c.ammoDrop || 'ammo', x: xs + off, z: e.z, t: 0, life: D.lifetime });
}
function updDrops(dt) {
  for (const d of drops) {
    d.t += dt; if (G.state === 'dying' || P.state === 'down') continue;
    if (Math.abs(P.x - d.x) < 28 && Math.abs(P.z - d.z) < 24) {
      if (d.kind === 'heart' && P.hp < P.maxHp - .01) { heal(P.maxHp * G0.drops.heartHeal); d.t = 1e9; AU.sfx('heal'); }
      else if ((d.kind === 'mana' || d.kind === 'blood') && P.power < P.powerMax - .01) {   // Jones' mana spark / Jaggy's blood bag: a slice of the power bar
        const g = d.kind === 'mana' ? G0.drops.manaGain : G0.drops.bloodGain; P.power = Math.min(P.powerMax, P.power + P.powerMax * g); d.t = 1e9; AU.sfx('pickup');
        if (d.kind === 'mana') addText(P.x, P.z, 84, '+' + Math.round(g * 100) + '% special', '#8fd0ff'); addFx('spark', P.x, P.z, 40, { dur: .3 });   // blood bags pick up silently
      }
      else if (d.kind === 'ammo' && P.ammo < P.ammoMax) { P.ammo = P.ammoMax; d.t = 1e9; AU.sfx('pickup'); addText(P.x, P.z, 84, 'Ammo full', '#ffd24a'); }
    }
  } drops = drops.filter(d => d.t < d.life);
}
function updFx(dt) {
  for (const f of fx) { if (f.delay > 0) { f.delay -= dt; continue; } f.t += dt; } fx = fx.filter(f => f.delay > 0 || f.t < f.dur);
}
function updWorld(dt) {
  updPerks(dt);
  enemies.forEach(e => updEnemy(e, dt));
  enemies = enemies.filter(e => !(e.dead && e.deadT > (e.isBat ? .5 : 1.1)));
  updDogs(dt); updZones(dt); updAoes(dt); updShots(dt); updDrops(dt); updFx(dt);
}
function update(dt) {
  if (G.state === 'title' || G.state === 'over' || G.paused || G.tmenu) return;
  if (G.state !== 'reward' && G.state !== 'stagecard') G.clock += dt;
  G.fadeA = Math.max(0, (G.fadeA || 0) - dt);
  if (G.banner) { G.banner.t += dt; if (G.banner.t > G.banner.dur) G.banner = null; }
  cam.shake = Math.max(0, cam.shake - 30 * dt); G.flash = Math.max(0, G.flash - dt);
  switch (G.state) {
    case 'intro': updPlayer(dt, true); updWorld(dt); G.t += dt; if (G.t > 1.8) startRound(); break;
    case 'stagecard':
      G.t += dt;
      if (G.t < 1) { updPlayer(dt, false); updWorld(dt); }
      else if (!G.cardSet) { G.cardSet = true; stageIdx = G.nextStage; resetStage(); }
      if (G.t >= 3.8) enterIntro();
      break;
    case 'fight': {
      if (G.test) { updPlayer(dt, true); updTest(dt); updWorld(dt); break; }   // test room: no waves, no rewards
      updPlayer(dt, true); updSpawner(dt); updWorld(dt);
      const left = enemies.filter(e => !e.dead && !e.isBat).length;
      if (R.spawned >= R.quota && (!R.boss || R.bossSpawned) && left === 0) {
        R.clearT += dt; if (R.clearT > 1.2) { eshots.length = 0; if (round >= 2 && stageIdx >= 4) { stats.stages++; finish(true); } else openReward(round < 2 ? 'minor' : 'major'); }   // beating Stage 5 ends the game: no perk
      }
      break;
    }
    case 'advance': {
      updPlayer(dt, true); updWorld(dt); const target = round * LOCK, want = P.x - 380;
      if (want > cam.x) cam.x = Math.min(target, want); if (cam.x >= target - .5) { cam.x = target; startRound(); } break;
    }
    case 'clear': updPlayer(dt, false); updWorld(dt); G.t += dt; if (G.t > 2.4) startStage(); break;
    case 'dying': updPlayer(dt, false); updWorld(dt); G.t += dt; if (G.t > 1.8) finish(false); break;
    case 'reward': break;
  }
}

// ------------------------------------------------------------ drawing
const vig = document.createElement('canvas'); vig.width = W; vig.height = H;
(function () { const c = vig.getContext('2d'), g = c.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 620); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.62)'); c.fillStyle = g; c.fillRect(0, 0, W, H); })();
let bgT = 0;   // animation clock for the backgrounds (keeps running on the menus, freezes on pause)
function drawBG() {
  const n = stageIdx + 1, far = img['bg_far_' + n], mid = img['bg_mid_' + n], gr = img['bg_ground_' + n], sp = B.parallax || { far: .12, mid: .5 }, BG = window.BGFX;
  ctx.fillStyle = '#0b0810'; ctx.fillRect(0, 0, W, H);
  const layer = (im, f, y) => { if (im && im.width) for (let x = -((cam.x * f) % 960); x < W; x += 960) ctx.drawImage(im, Math.round(x), y); };
  layer(far, sp.far, 0); if (BG && far && far.width) BG.far(ctx, stageIdx, cam, bgT, far);   // sky + distance (+ animated stars, clouds, haze)
  if (BG && mid && mid.width) BG.mid(ctx, stageIdx, mid, cam, bgT); else layer(mid, sp.mid, 0);   // nearer scenery (swaying trees ...)
  layer(gr, 1, 300); if (BG) BG.ground(ctx, stageIdx, cam, bgT);   // floor
}
function shadow(x, z, r) { ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.beginPath(); ctx.ellipse(x - cam.x, z, r, r * .28, 0, 0, 7); ctx.fill(); }
function playerDraw() {
  const sp = SP[P.id], sw = jonesSword(); let an = 'stand', fi;
  const ww = isWW(), A = a => sw && sp.anims[a + '_sw'] ? a + '_sw' : ww && sp.anims[a + '_ww'] ? a + '_ww' : a;   // spell sword / werewolf form have their own animation rows
  if (P.state === 'down') { an = A('fall'); fi = P.t < .25 ? 0 : P.t < .8 ? 1 : 2; }
  else if (P.act && P.act.type === 'dash') { an = A('walk'); fi = frameAt(P.id, an, P.at * 2.2); }
  else if (P.act && P.act.type === 'dive') { an = 'jmelee'; fi = P.act.landed ? 4 : P.act.t < .05 ? 2 : 3; }   // John's dive: blade pointing straight down all the way
  else if (P.act) { const ty = P.act.type; an = A(P.act.air && ty === 'melee' ? 'jmelee' : P.act.air && ty === 'range' ? 'jrange' : ty === 'melee' && P.act.hit ? 'melee' + (P.act.hit + 1) : ty); if (!sp.anims[an]) an = A(ty); fi = Math.min(sp.anims[an].frames - 1, Math.floor(P.act.t / P.act.dur * sp.anims[an].frames)); if (P.id === 'jragon' && ty === 'combo') fi = P.act.t < .3 ? Math.min(1, Math.floor(P.act.t / .15)) : 2 + Math.floor((P.act.t - .3) * 12) % 4; }   // Jragon's flamethrower: 2 inhale frames, then a looping breath

  else if (P.y > 0) { an = A('jump'); fi = P.vy > 140 ? 0 : P.vy > -140 ? 1 : 2; }
  else if (P.moving) { an = A('walk'); fi = frameAt(P.id, an, P.at); } else { an = A('stand'); fi = frameAt(P.id, an, P.at); }
  shadow(P.x, P.z, P.c.shadow || 22);
  if (P.buff > 0) {
    const g = ctx.createRadialGradient(P.x - cam.x, P.z - 40, 8, P.x - cam.x, P.z - 40, 58 + Math.sin(G.clock * 9) * 5), c = P.id === 'john' ? '255,200,60' : P.id === 'jones' ? '120,190,255' : P.id === 'jaggy' ? '255,50,40' : '255,110,40';
    g.addColorStop(0, `rgba(${c},.45)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(P.x - cam.x - 70, P.z - 110, 140, 140);
  }
  perkBack(P.x - cam.x, P.z - P.y);
  drawSpr(P.id, an, fi, P.x - cam.x, P.z - P.y, P.face < 0, { flash: P.flash > 0, alpha: P.inv > 0 && P.state !== 'down' && Math.floor(G.clock * 20) % 2 ? .6 : 1 });
  perkFront(P.x - cam.x, P.z - P.y);
}
// ------------------------------------------------------------------ v11: perk overlays (drawn procedurally on and around the player)
function glow(x, y, r, col, al) { const g = ctx.createRadialGradient(x, y, r * .1, x, y, r); g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
function tongue(x, y, h, w, col, al) { ctx.fillStyle = `rgba(${col},${al})`; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x - w * .6, y - h * .5, x + (h % 3 - 1) * 1.5, y - h); ctx.quadraticCurveTo(x + w * .6, y - h * .5, x + w, y); ctx.closePath(); ctx.fill(); }
// ------------------------------------------------------------------ v13: perk icons (sprites in sprites/perk_icons.png, one frame per perk, in this order)
const PERK_ICONS = ['hp', 'melee', 'rs', 'dur', 'boots', 'flame', 'bounce', 'thunder', 'heal', 'flameA', 'guard', 'thorns', 'dog', 'demon', 'angel', 'celestial'];
const iconHtml = (id, cls) => `<canvas class="${cls || 'pic'}" data-pi="${id}" width="${SP.perk_icons.pw}" height="${SP.perk_icons.ph}"></canvas>`;
function paintIcons(root) {   // fills every <canvas data-pi> under root from the icon sheet (canvases, not data URLs, so it also works from file://)
  const sp = SP.perk_icons; root.querySelectorAll('canvas[data-pi]').forEach(c => { const i = PERK_ICONS.indexOf(c.dataset.pi), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height); if (i >= 0) x.drawImage(img.perk_icons, sp.ox + i * sp.cw + sp.pad, sp.pad, sp.pw, sp.ph, 0, 0, sp.pw, sp.ph); });
}
function perkBack(x, fy) {   // behind the sprite
  const t = G.clock, N = PN(), back = -(P.face || 1), by = fy - 46;
  if (hasPerk('flameA')) {   // the area of effect, shown as a ring of low flames
    const rx = N.flameA.radius, ry = N.flameA.depth, zc = P.z; ctx.save();
    ctx.fillStyle = 'rgba(255,90,20,.07)'; ctx.beginPath(); ctx.ellipse(x, zc, rx, ry, 0, 0, 7); ctx.fill();
    for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2, h = 9 + 6 * Math.sin(t * 9 + k * 1.9) + 3 * Math.sin(t * 15 + k), px = x + Math.cos(a) * rx, py = zc + Math.sin(a) * ry; tongue(px, py, h, 4, k % 2 ? '255,150,40' : '255,70,20', .34); }
    ctx.restore();
  }
  if (hasPerk('heal')) { ctx.save(); glow(x, by, 52 + 3 * Math.sin(t * 3), '90,230,120', .22 + .05 * Math.sin(t * 3)); ctx.strokeStyle = 'rgba(120,255,150,.16)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, P.z, 34 + 3 * Math.sin(t * 3), 12, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  const wing = hasPerk('demon') ? 'demon' : hasPerk('angel') ? 'angel' : hasPerk('celestial') ? 'celestial' : null;
  if (wing) {
    ctx.save();
    if (wing === 'demon') { glow(x, by, 66, '255,40,20', .3 + .06 * Math.sin(t * 8)); for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + t * .6; tongue(x + Math.cos(a) * 34, by + 26 + Math.sin(a) * 18, 12 + 6 * Math.sin(t * 10 + k * 2), 5, k % 2 ? '255,90,30' : '230,30,20', .3); } }
    else if (wing === 'angel') glow(x, by, 70, '255,215,70', .3 + .05 * Math.sin(t * 3));
    else { glow(x, by, 70, '90,170,255', .3 + .06 * Math.sin(t * 2.4)); for (let k = 0; k < 6; k++) { const ph = (t * .5 + k / 6) % 1, a = k * 2.4; ctx.fillStyle = `rgba(200,235,255,${.7 * (1 - ph)})`; ctx.fillRect(x + Math.cos(a) * 30 * (.6 + ph * .5) - 1, by + 30 - ph * 80 - 1, 2.4, 2.4); } }
    const sx = x + back * 5, sy = fy - 46 + (P.moving ? Math.sin(t * 14) * 1.2 : 0);
    // The fighter is seen three-quarter on: the near wing trails BEHIND him, the far wing reaches out to the FRONT (drawn first, so the body hides its root). Both sway up and down together, slowly.
    const wn = 'wings_' + wing, k = wing === 'demon' ? .7 : wing === 'angel' ? .5 : .45, ft = (t + (P.moving ? t * .3 : 0)) * k, fr = frameAt(wn, 'flap', ft), fl = P.face < 0;
    drawSpr(wn, 'flap', fr, x - back * 6, sy + 3, !fl, { scale: wing === 'demon' ? .62 : .76, tint: wing === 'celestial' ? null : 'rgba(18,8,28,.38)', alpha: wing === 'celestial' ? .8 : 1 });   // far wing: front side, smaller and darker
    drawSpr(wn, 'flap', fr, sx, sy, fl, { scale: wing === 'demon' ? .8 : .98 });   // near wing: back side
    ctx.restore();
  }
}
function perkFront(x, fy) {   // in front of the sprite
  const t = G.clock, back = -(P.face || 1), by = fy - 46; ctx.save();
  if (hasPerk('boots')) {
    const mv = P.moving && P.y === 0; ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) { const ph = (t * (mv ? 3.2 : 1.2) + k / 3) % 1, len = mv ? 20 + k * 4 : 7, x0 = x + back * (6 + ph * 18), y0 = fy - 3 - k * 5; ctx.strokeStyle = `rgba(235,245,255,${(mv ? .6 : .18) * (1 - ph)})`; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + back * len, y0); ctx.stroke(); }
  }
  if (hasPerk('bounce')) { for (let k = 0; k < 3; k++) { const ph = (t * 1.5 + k / 3) % 1, px = x + back * (8 + ph * 26), py = fy - 3 - ph * 5, r = 3.5 + ph * 5; ctx.fillStyle = `rgba(240,240,248,${.65 * (1 - ph)})`; ctx.strokeStyle = `rgba(150,150,175,${.4 * (1 - ph)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); ctx.stroke(); } }
  if (hasPerk('thunder')) {
    const sd = Math.floor(t * 16); ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) { const r = i => { const v = Math.sin((sd * 7 + k * 13 + i * 5.1) * 12.9898) * 43758.5453; return v - Math.floor(v); }; const x0 = x + (r(0) - .5) * 34, y0 = fy - 1 - r(1) * 6; ctx.strokeStyle = r(2) < .5 ? 'rgba(190,230,255,.95)' : 'rgba(255,235,110,.95)'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + (r(3) - .5) * 8, y0 - 4 - r(4) * 3); ctx.lineTo(x0 + (r(5) - .5) * 10, y0 - 9 - r(6) * 4); ctx.stroke(); }
  }
  if (hasPerk('guard')) for (const s of [-1, 1]) {
    const sx = x + s * 27, sy = by + 2, al = .26 + .08 * Math.sin(t * 3 + s);
    ctx.fillStyle = `rgba(130,190,255,${al})`; ctx.strokeStyle = `rgba(200,230,255,${al + .3})`; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(sx - 7, sy - 17); ctx.lineTo(sx + 7, sy - 17); ctx.lineTo(sx + 7, sy + 2); ctx.quadraticCurveTo(sx + 6, sy + 14, sx, sy + 19); ctx.quadraticCurveTo(sx - 6, sy + 14, sx - 7, sy + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (hasPerk('thorns')) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const bob = Math.sin(t * 2.6 + k * 2.1 + s) * 4, px = x + s * (30 + (k % 2) * 5), py = by + 20 - k * 22 + bob, ang = (s > 0 ? 0 : Math.PI) + Math.sin(t * 2 + k) * .25;
    ctx.save(); ctx.translate(px, py); ctx.rotate(ang); ctx.fillStyle = '#5f8a3c'; ctx.strokeStyle = '#1d2f12'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-6, -2.5); ctx.lineTo(8, 0); ctx.lineTo(-6, 2.5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-1, -2); ctx.lineTo(1, -6); ctx.lineTo(3, -1.5); ctx.moveTo(-1, 2); ctx.lineTo(1, 6); ctx.lineTo(3, 1.5); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}
function drawEmbers() {
  for (const m of embers) {
    const x = m.x - cam.x, y = m.z, fade = Math.min(1, (m.life - m.t) / 1.2), grow = Math.min(1, m.t / .15) * fade; ctx.save();
    glow(x, y - 3, 22 * grow + 4, '255,120,30', .42 * fade);
    for (let k = 0; k < 3; k++) tongue(x + (k - 1) * 6, y + 1, (7 + 5 * Math.sin(G.clock * 12 + m.s + k * 2)) * grow, 4, k === 1 ? '255,200,80' : '255,100,25', .85 * fade);
    ctx.restore();
  }
}
function drawPerkHud() {
  const names = []; Object.keys(P.minors).forEach(id => names.push([id, P.minors[id]]));
  B.perks.major.concat(B.perks.wings).forEach(r => { if (r.id === 'dog') { if (P.id === 'jaggy' ? P.dogPicks : P.perks.has('dog')) names.push(['dog', P.id === 'jaggy' ? P.dogPicks : 0]); } else if (P.perks.has(r.id)) names.push([r.id, 0]); });
  if (!names.length) return; ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.imageSmoothingEnabled = false;
  names.forEach(([id, n], i) => { const x = 18 + i * 28, y = H - 36; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x - 2, y - 20, 28, 28); drawSpr('perk_icons', 'icons', PERK_ICONS.indexOf(id), x + 12, y - 6, false, { scale: .78 }); if (n > 1) { ctx.font = 'bold 11px sans-serif'; ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.strokeText('x' + n, x + 14, y + 6); ctx.fillText('x' + n, x + 14, y + 6); } });
  if (hasPerk('thunder')) { const cd = !G.dev && P.dashCd > 0; ctx.font = '12px sans-serif'; ctx.fillStyle = cd ? '#8c7f66' : '#9fe0a8'; ctx.fillText(cd ? 'Dash ' + P.dashCd.toFixed(1) + 's' : 'Dash READY (hold jump)', 18, H - 52); }
  ctx.restore();
}
function drawZapLine(f, p, x, y) {
  const x1 = f.x1 - cam.x, seed = Math.floor(f.t * 30), al = p < .5 ? 1 : 1 - (p - .5) / .5, n = 14;
  const r = k => { const v = Math.sin((seed * 31 + k * 17.7) * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const path = (amp, off) => { ctx.beginPath(); for (let k = 0; k <= n; k++) { const px = x + (x1 - x) * k / n, py = y + (k === 0 || k === n ? 0 : (r(k + off) - .5) * amp); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); };
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(90,160,255,${.35 * al})`; ctx.lineWidth = 10; path(26, 0); ctx.strokeStyle = `rgba(160,220,255,${.8 * al})`; ctx.lineWidth = 4; path(22, 0); ctx.strokeStyle = `rgba(255,255,255,${al})`; ctx.lineWidth = 1.8; path(22, 0);
  ctx.strokeStyle = `rgba(190,230,255,${.7 * al})`; ctx.lineWidth = 1.5; path(30, 40); ctx.restore();
}
function drawCloud(f, p, x, y) {
  ctx.save(); const R = PN().bounce.pushRadius, al = .8 * (1 - p);
  for (let k = 0; k < 7; k++) { const s = k % 2 ? 1 : -1, dist = (k >> 1) * .3 + .25, px = x + s * R * dist * (.3 + p * .9) * (k === 0 ? 0 : 1), py = y + 4 + (k % 3) * 2 - p * 4, r = 8 + (k % 3) * 3 + p * 9;
    ctx.fillStyle = `rgba(242,242,250,${al})`; ctx.strokeStyle = `rgba(160,160,185,${al * .6})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
function enemyFrame(e) {
  const sp = SP[e.d.sprite], has = a => sp.anims[a], A = (a, f) => [a, Math.min(sp.anims[a].frames - 1, f)];
  if (e.flyer) return ['fly', frameAt(e.d.sprite, 'fly', e.at)];
  if (e.dead) return A('stand', 0);
  if (e.state === 'swing') { const sw = e.d.swing; return A('swing', e.swT < sw.windup * .5 ? 0 : e.swT < sw.windup ? 1 : 2 + Math.min(2, Math.floor((e.swT - sw.windup) / .12))); }
  if (e.state === 'slam') return A('jump', e.sl.t < e.sl.a.riseTime ? 0 : 1);
  if (e.state === 'wind') {
    const t = e.cur.a.type, cand = { shoot: ['cast', 'fire', 'range', 'shoot'], lob: ['throw', 'shoot'], grab: ['throw'], summon: ['summon'], bats: ['summon'], howl: ['howl'], pounce: ['pounce'], suck: ['jump'], slam: ['jump'] }[t] || [];
    const an = cand.find(has) || 'stand', n = sp.anims[an].frames; let f = Math.floor(e.wt / e.windup * n); if (t === 'pounce') f = Math.min(f, 1); if (t === 'suck' || t === 'slam') f = 0; return A(an, f);
  }
  if (e.state === 'leap') { const half = e.lt < e.leapT / 2; return e.cur.a.type === 'pounce' && has('pounce') ? A('pounce', half ? 2 : 3) : has('jump') ? A('jump', half ? 0 : 2) : A('stand', 0); }
  if (e.state === 'latch') return A('suck', Math.floor(e.at * 8) % 4);
  if (e.state === 'recover' && e.cur) {
    const t = e.cur.a.type; if (t === 'pounce' && has('pounce')) return A('pounce', 4); if (t === 'slam') return A('jump', 2);
    const cand = { shoot: ['cast', 'fire', 'range', 'shoot'], lob: ['throw', 'shoot'], grab: ['throw'] }[t], an = cand && cand.find(has); if (an) return A(an, sp.anims[an].frames - 1);
  }
  if (e.moving) return ['walk', frameAt(e.d.sprite, 'walk', e.at)]; return ['stand', frameAt(e.d.sprite, 'stand', e.at)];
}
function drawSlamMarker(e) {
  const s = e.sl, a = s.a, p = clamp((s.t - a.riseTime) / (a.airTime + a.fallTime), 0, 1), x = s.tx - cam.x, rx = a.radius, ry = rx * .42;
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,' + (.25 + .4 * p) + ')'; ctx.beginPath(); ctx.ellipse(x, s.tz, rx * (.45 + .55 * p), ry * (.45 + .55 * p), 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,40,30,' + (.1 + .22 * p) + ')'; ctx.strokeStyle = s.locked ? (Math.floor(G.clock * 12) % 2 ? '#ff2a2a' : '#ffb0a0') : '#ff9a3a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, s.tz, rx, ry, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
}
function enemyDraw(e) {
  if (e.spawnT > 0) return;
  if (e.isBat) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(e.x - cam.x, e.z, 12, 4, 0, 0, 7); ctx.fill(); drawSpr('bat', 'fly', frameAt('bat', 'fly', e.at), e.x - cam.x, e.z - e.y + 16, e.face < 0, { alpha: e.dead ? .4 : 1 }); return; }
  if (e.state === 'slam' && e.sl && e.sl.t >= e.sl.a.riseTime) drawSlamMarker(e);
  const [an, fi] = enemyFrame(e); if (!e.air) shadow(e.x, e.z, 20 * e.sf);
  const o = { flash: e.flash > 0, tint: e.slowT > 0 ? 'rgba(88,88,104,.6)' : slowF() < 1 ? 'rgba(110,185,255,.42)' : null }; let rot = 0; if (e.d.spriteScale) o.scale = PX * e.d.spriteScale;   // the Stage 5 boss is Jragon's sheet drawn larger
  if (e.dead) { const p = Math.min(1, e.deadT / .35); rot = -(e.face) * p * Math.PI / 2; o.rot = rot; o.alpha = e.deadT < .6 ? 1 : Math.max(0, 1 - (e.deadT - .6) / .5); }
  drawSpr(e.d.sprite, an, fi, e.x - cam.x, e.z - e.y, e.face < 0, o);
  if (!e.boss && !e.dead && e.hp < e.maxHp) { const bw = 34 * e.sf, x = e.x - cam.x - bw / 2, y = e.z - e.y - e.h * 1.28; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 1, y - 1, bw + 2, 5); ctx.fillStyle = '#b8283a'; ctx.fillRect(x, y, bw * e.hp / e.maxHp, 3); }
}
function dogDraw(d) {
  shadow(d.x, d.z, 13); const dy = d.y || 0, bt = SP.dog.anims.bite, biting = d.biteT != null && d.biteT < bt.frames / bt.fps;
  if (biting) drawSpr('dog', 'bite', Math.min(bt.frames - 1, Math.floor(d.biteT * bt.fps)), d.x - cam.x, d.z - dy, d.bface < 0, { scale: 1.1 });   // lunges and snaps at the enemy it hit
  else drawSpr('dog', 'run', frameAt('dog', 'run', d.ret ? d.t * .55 : d.t), d.x - cam.x, d.z - dy, d.face < 0, { scale: 1.1 });
}
function shotDraw(s) {
  const x = s.x - cam.x, y = s.z - s.y;
  if (s.type === 'bolt') {   // energy bolt: fades away over the last third of its range
    const al = clamp((s.maxD - s.dist) / (s.maxD * .3), 0, 1); ctx.fillStyle = 'rgba(0,0,0,' + .22 * al + ')'; ctx.beginPath(); ctx.ellipse(x, s.z, 8, 3, 0, 0, 7); ctx.fill();
    drawSpr('bolt', 'fly', frameAt('bolt', 'fly', s.t), x, y, s.vx < 0, { scale: 1.1, alpha: al, rot: Math.atan2(-s.vy, Math.abs(s.vx)) * sgn(s.vx || 1) }); return;
  }
  if (s.type === 'grenade') {   // spinning hand grenade
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, s.z, 7, 2.6, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(s.t * 14); ctx.fillStyle = '#16221a'; ctx.beginPath(); ctx.ellipse(0, 0, 7, 8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#5f9a3a'; ctx.beginPath(); ctx.ellipse(0, 0, 5.4, 6.4, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#a6dc6a'; ctx.fillRect(-3, -4, 2, 3);
    ctx.fillStyle = '#2c4020'; ctx.fillRect(-5, -.5, 10, 1.5); ctx.fillStyle = '#8a8a92'; ctx.fillRect(-2, -10, 4, 4); ctx.fillStyle = '#d4aa30'; ctx.fillRect(2, -11, 3, 2); ctx.restore(); return;
  }
  if (s.type === 'fireball_big') {
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, s.z, 30 * (s.sc || 1), 9 * (s.sc || 1), 0, 0, 7); ctx.fill();
    const q = s.sc || 1, gr = 110 * q; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 6 * q, x, y, gr); g.addColorStop(0, 'rgba(255,150,50,.35)'); g.addColorStop(1, 'rgba(255,90,20,0)'); ctx.fillStyle = g; ctx.fillRect(x - gr, y - gr, gr * 2, gr * 2); ctx.restore();
    drawSpr('fireball_big', 'fly', frameAt('fireball_big', 'fly', s.t), x, y, s.vx < 0, { scale: 1.9 * q, rot: s.vy ? Math.atan2(-s.vy, Math.abs(s.vx)) * sgn(s.vx || 1) : 0 }); return;   // tilts to match a diagonal flight
  } ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, s.z, 8, 3, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(x, y); ctx.scale(sgn(s.vx), 1); ctx.rotate(Math.atan2(-s.vy, Math.abs(s.vx))); const sp = SP[s.type], k = s.type === 'arrow' ? 1.1 : 1.3;
  ctx.drawImage(img[s.type], 0, 0, sp.pw || sp.fw * (sp.res || 1), sp.ph || sp.fh * (sp.res || 1), -sp.ax * k, -sp.ay * k, sp.fw * k, sp.fh * k); ctx.restore();
}
function eshotDraw(s) {
  const x = s.x - cam.x, y = s.z - s.y; ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, s.z, 9, 3, 0, 0, 7); ctx.fill();
  if (s.kind === 'orb') drawSpr('particle', 'fly', frameAt('particle', 'fly', s.t), x, y + 16, false, { scale: 1.5 });
  else if (s.kind === 'fire') drawSpr('fireball', 'fly', frameAt('fireball', 'fly', s.t), x, y, s.vx < 0, { scale: 1.5 });
  else if (s.kind === 'rock') drawSpr('rock', 'fly', 0, x, y, false, { scale: 1.7, rot: s.t * 9 });
  else if (s.kind === 'arrow') { ctx.save(); ctx.translate(x, y); ctx.scale(sgn(s.vx), 1); ctx.rotate(Math.atan2(-s.vy, Math.abs(s.vx))); const sp = SP.arrow; ctx.drawImage(img.arrow, 0, 0, sp.pw || sp.fw * (sp.res || 1), sp.ph || sp.fh * (sp.res || 1), -sp.ax * 1.1, -sp.ay * 1.1, sp.fw * 1.1, sp.fh * 1.1); ctx.restore(); }
  else if (s.kind === 'bandage') drawSpr('bandage', 'fly', 0, x, y, false, { scale: 1.5 });
}
function dropDraw(d) {
  if (d.life - d.t < 4 && Math.floor(d.t * 8) % 2) return;
  const bob = Math.abs(Math.sin(d.t * 4)) * 4, n = d.kind === 'heart' || d.kind === 'mana' || d.kind === 'blood' ? d.kind : 'ammo'; shadow(d.x, d.z, 11);
  drawSpr(n, 'idle', frameAt(n, 'idle', d.t), d.x - cam.x, d.z - 2 - bob, false, { scale: 1.5 });
}
function rope(o, tx, ty) {
  const ox = o.x - cam.x + o.face * 14, oy = o.z - o.y - o.h * .5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(tx, ty);
  ctx.strokeStyle = '#2a1c14'; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = '#e6d6a8'; ctx.lineWidth = 3.5; ctx.stroke(); ctx.lineCap = 'butt';
}
function drawRopes() {
  for (const s of eshots) if (s.kind === 'bandage' && s.owner && !s.owner.dead) rope(s.owner, s.x - cam.x, s.z - s.y);
  if (P && P.pull && P.pull.e && !P.pull.e.dead) rope(P.pull.e, P.x - cam.x, P.z - P.y - 30);
}
function drawFx(f) {
  if (f.delay > 0) return; const p = f.t / f.dur, x = f.x - cam.x, y = f.z - f.y;
  if (f.kind === 'text') { ctx.font = 'bold 17px "Palatino Linotype",Georgia,serif'; ctx.textAlign = 'center'; ctx.globalAlpha = 1 - p * p; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(f.txt, x, y - 34 - p * 34); ctx.fillStyle = f.col; ctx.fillText(f.txt, x, y - 34 - p * 34); ctx.globalAlpha = 1; return; }
  if (f.kind === 'ring') { ctx.strokeStyle = `rgba(${f.col},${.8 * (1 - p)})`; ctx.lineWidth = 6 * (1 - p) + 1; ctx.beginPath(); ctx.ellipse(x, f.z - 10, f.r * p, f.r * p * .35, 0, 0, 7); ctx.stroke(); return; }
  if (f.kind === 'arc') { drawArc(f, p, x, y); return; }
  if (f.kind === 'jarc') { drawJArc(f, p, x, y); return; }
  if (f.kind === 'zapline') { drawZapLine(f, p, x, y); return; }
  if (f.kind === 'cloud') { drawCloud(f, p, x, y); return; }
  if (f.kind === 'stab') {   // John's downward stab: a bright shaft of light from the blade tip into the ground
    const top = f.z - f.y - 34, bot = f.z, w = 7 * (1 - p * .6), al = p < .3 ? 1 : 1 - (p - .3) / .7;
    ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = 'rgba(255,225,120,.55)'; ctx.fillRect(x - w, top, w * 2, bot - top); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fillRect(x - w * .35, top, w * .7, bot - top);
    ctx.strokeStyle = 'rgba(255,220,110,' + .8 * al + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, f.z, 12 + 34 * p, (12 + 34 * p) * .35, 0, 0, 7); ctx.stroke(); ctx.restore(); return;
  }
  if (f.kind === 'whirl') {   // John's whirlwind: two bright sweeps circling him
    const al = p < .6 ? 1 : 1 - (p - .6) / .4; ctx.save(); ctx.lineCap = 'round';
    for (let k = 0; k < 2; k++) {
      const a1 = p * Math.PI * 2 + k * Math.PI, rx = f.R * (.75 + .25 * p), ry = rx * .38;
      for (let q = 0; q < 3; q++) { ctx.strokeStyle = q === 0 ? `rgba(255,200,80,${.35 * al})` : q === 1 ? `rgba(255,240,170,${.7 * al})` : `rgba(255,255,255,${.95 * al})`; ctx.lineWidth = 12 - q * 4; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, a1 - 1.9, a1); ctx.stroke(); }
    } ctx.restore(); return;
  }
  if (f.kind === 'blast') {   // grenade / fireball burst
    const r = f.r * (.45 + .6 * Math.min(1, p * 1.8)), al = 1 - p * p;
    ctx.save(); ctx.translate(x, y); ctx.scale(1, .72); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, r * .1, 0, 0, r); g.addColorStop(0, `rgba(255,250,210,${al})`); g.addColorStop(.35, `rgba(255,190,70,${.85 * al})`); g.addColorStop(.75, `rgba(${f.fire ? '255,70,20' : '255,110,30'},${.5 * al})`); g.addColorStop(1, 'rgba(255,60,10,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.restore(); return;
  }
  if (f.kind === 'cracks') {   // earthquake: jagged fissures radiating from Jones, fading as the dust settles
    ctx.save(); ctx.translate(x, f.z); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; const grow = Math.min(1, p * 5), al = p < .6 ? 1 : 1 - (p - .6) / .4;
    for (const pts of f.segs) {
      const n = Math.max(2, Math.ceil(pts.length * grow)); ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < n; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      ctx.strokeStyle = `rgba(12,6,4,${.85 * al})`; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = `rgba(255,170,70,${.45 * al * (1 - p)})`; ctx.lineWidth = 2; ctx.stroke();
    } ctx.restore(); return;
  }
  if (f.kind === 'debris') {
    const t = f.t, up = f.vy * t - 520 * t * t, yy = Math.max(0, up); if (up < 0 && t > .3) return;
    drawSpr('rock', 'fly', 0, x, f.z - yy, false, { scale: f.sc, rot: f.rot + t * 8, alpha: 1 - p * p }); return;
  }
  if (!SP[f.kind]) return;
  const a = SP[f.kind].anims.fx, fr = Math.min(a.frames - 1, Math.floor(p * a.frames));
  drawSpr(f.kind, 'fx', fr, x, y, f.face < 0, { scale: (f.scale || 1) * (f.kind.indexOf('slash') === 0 ? 1.2 : 1.6), alpha: 1 - p * .3, flipY: f.up });   // up = a rising swing: the slash sweeps from low to high
}
// Spell sword swing: a crisp, tapered crescent swept from above Jones down to the ground in front of him (drawn as vector so it can be any size)
function drawArc(f, p, x, y) {
  const ud = f.up ? -1 : 1, end = -80 + 160 * Math.min(1, p * 1.6), start = Math.max(-80, end - 110), steps = 22, R = f.R, Ry = f.Ry, wmax = Math.max(16, R * .11) * (p > .7 ? 1 - (p - .7) / .3 : 1), fa = p < .75 ? 1 : 1 - (p - .75) / .25;
  const layer = (sc, fill, blur) => {
    ctx.beginPath(); const o = [], inn = [];
    for (let k = 0; k <= steps; k++) { const t = k / steps, ang = (start + (end - start) * t) * Math.PI / 180, w = wmax * sc * Math.pow(Math.sin(Math.PI * Math.min(1, .12 + t * .88)), .8);
      o.push([Math.cos(ang) * (R + w * .5) * f.face, Math.sin(ang) * (Ry + w * .35) * ud]); inn.push([Math.cos(ang) * (R - w * .5) * f.face, Math.sin(ang) * (Ry - w * .35) * ud]); }
    ctx.moveTo(x + o[0][0], y + o[0][1]); o.forEach(q => ctx.lineTo(x + q[0], y + q[1])); inn.reverse().forEach(q => ctx.lineTo(x + q[0], y + q[1])); ctx.closePath();
    ctx.shadowColor = 'rgba(110,170,255,.9)'; ctx.shadowBlur = blur; ctx.fillStyle = fill; ctx.fill();
  };
  ctx.save(); ctx.globalAlpha = fa; layer(1.5, 'rgba(110,90,255,.35)', 24); layer(1.0, 'rgba(160,220,255,.85)', 10); layer(.5, 'rgba(255,255,255,.98)', 0); ctx.restore();
}
// Jump-attack swipe: a tapered crescent swept from in front of the fighter down to below him (drawn as vector, coloured per fighter)
function drawJArc(f, p, x, y) {
  const ud = f.up ? -1 : 1, a0 = -25, a1 = 118, end = a0 + (a1 - a0) * Math.min(1, p * 1.7), start = Math.max(a0, end - 105), steps = 20, R = f.R, Ry = f.Ry, wmax = Math.max(10, R * .16) * (p > .7 ? 1 - (p - .7) / .3 : 1), fa = p < .7 ? 1 : 1 - (p - .7) / .3;
  const layer = (sc, col, al) => {
    const o = [], inn = [];
    for (let k = 0; k <= steps; k++) { const t = k / steps, ang = (start + (end - start) * t) * Math.PI / 180, w = wmax * sc * Math.pow(Math.sin(Math.PI * Math.min(1, .1 + t * .9)), .8);
      o.push([Math.cos(ang) * (R + w * .5) * f.face, Math.sin(ang) * (Ry + w * .4) * ud]); inn.push([Math.cos(ang) * (R - w * .5) * f.face, Math.sin(ang) * (Ry - w * .4) * ud]); }
    ctx.beginPath(); ctx.moveTo(x + o[0][0], y + o[0][1]); o.forEach(q => ctx.lineTo(x + q[0], y + q[1])); inn.reverse().forEach(q => ctx.lineTo(x + q[0], y + q[1])); ctx.closePath(); ctx.fillStyle = `rgba(${col},${al * fa})`; ctx.fill();
  };
  ctx.save(); layer(1.5, f.pal[0], .45); layer(1, f.pal[1], .85); layer(.45, f.pal[2], .98); ctx.restore();
}
// timed area effects: Jones' lightning and Jragon's flame breath
function aoeDraw(a) {
  if (a.kind === 'pillar') { drawPillar(a); return; }
  const x0 = a.kind === 'zap' ? a.ox : P.x + a.face * (a.off || 26), p = a.t / a.dur, fade = p > .8 ? 1 - (p - .8) / .2 : 1, seed = Math.floor(a.t * 24);
  const r = (k) => { const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  ctx.save();
  if (a.kind === 'zap') {
    const gx = x0 - cam.x, gz = a.oz, grow = Math.min(1, .35 + a.t * 5); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (let k = 0; k < 11; k++) {
      const ang = k / 11 * Math.PI * 2 + r(k) * .5, len = a.rx * grow * (.55 + r(k + 20) * .45), pts = [[0, -14]], n = 7;
      for (let j = 1; j <= n; j++) { const t = j / n; pts.push([Math.cos(ang) * len * t + (r(k * 9 + j) - .5) * 22, -14 + Math.sin(ang) * len * .42 * t + (r(k * 7 + j) - .5) * 16 - Math.sin(t * Math.PI) * 16]); }
      for (const [w, col] of [[9, `rgba(80,140,255,${.35 * fade})`], [4.5, `rgba(150,215,255,${.85 * fade})`], [1.8, `rgba(255,255,255,${fade})`]]) {
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(gx + pts[0][0], gz + pts[0][1]); for (let j = 1; j < pts.length; j++) ctx.lineTo(gx + pts[j][0], gz + pts[j][1]); ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(gx, gz - 10, 4, gx, gz - 10, 60); gr.addColorStop(0, `rgba(170,220,255,${.7 * fade})`); gr.addColorStop(1, 'rgba(80,140,255,0)'); ctx.fillStyle = gr; ctx.fillRect(gx - 60, gz - 70, 120, 120);
  } else {   // flame breath: a stream of additive fireballs that widens and cools along its length
    const gx = x0 - cam.x, gy = P.z - P.y - (a.hy || 40), L = a.len * Math.min(1, a.t * 7); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 56; k++) {
      const u = ((k / 56) + (a.t * 2.6) % 1) % 1, d = u * L, sp = (r(k) - .5) * 2 * (4 + u * 26), rad = 6 + u * 17 + r(k + 40) * 5;
      const px = gx + a.face * (d + 22), py = gy + sp + u * u * -6, al = (1 - u * .75) * fade;
      const g = ctx.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, `rgba(255,${240 - u * 110 | 0},${170 - u * 150 | 0},${.9 * al})`); g.addColorStop(.5, `rgba(255,${130 - u * 70 | 0},30,${.5 * al})`); g.addColorStop(1, 'rgba(200,40,10,0)');
      ctx.fillStyle = g; ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
  }
  ctx.restore();
}
function drawChill() {   // Blizzard: drifting snow over the whole screen + a cold tint, fading in and out
  const al = clamp(Math.min(P.chillT, P.chillMax - P.chillT + .3) / .8, 0, 1); if (al <= 0) return;
  ctx.save(); ctx.fillStyle = `rgba(130,190,255,${.10 * al})`; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 620); g.addColorStop(0, 'rgba(190,230,255,0)'); g.addColorStop(1, `rgba(190,230,255,${.28 * al})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; const t = G.clock;
  for (let i = 0; i < 150; i++) {
    const sp = 60 + (i % 7) * 26, x = ((i * 97.3 - t * (110 + (i % 5) * 22) + Math.sin(t * .8 + i) * 18) % (W + 40) + W + 40) % (W + 40) - 20, y = ((i * 53.7 + t * sp) % (H + 20)) - 10, r = 1 + (i % 4) * .6;
    ctx.globalAlpha = al * (.45 + .4 * ((i * 13) % 5) / 5); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  } ctx.restore();
}
function bar(x, y, w, h, fr, col, back) { ctx.fillStyle = back || 'rgba(0,0,0,.65)'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4); ctx.fillStyle = col; ctx.fillRect(x, y, Math.max(0, w * clamp(fr, 0, 1)), h); }
function text(t, x, y, size, col, align, weight) { ctx.font = (weight || 'bold') + ' ' + size + 'px "Palatino Linotype","Book Antiqua",Georgia,serif'; ctx.textAlign = align || 'left'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(t, x, y); ctx.fillStyle = col || '#e8dfc6'; ctx.fillText(t, x, y); }
function drawHUD() {
  if (!PT) { hudBody(W, H, W - 164, false); drawBanner(); return; }
  const k = 1.7; ctx.save(); ctx.scale(k, k); hudBody(W / k, H / k, W / k - 14, true); ctx.restore(); drawBanner();   // portrait: the game is shown small, so the HUD is drawn bigger
}
function drawBanner() {
  if (G.banner) {
    const b = G.banner, p = b.t / b.dur, a = p < .15 ? p / .15 : p > .8 ? (1 - p) / .2 : 1; ctx.globalAlpha = a;
    text(b.a, W / 2, 190, b.b ? 56 : 64, '#e8dfc6', 'center', 'italic 900'); if (b.b) text(b.b, W / 2, 232, 30, '#e0a13a', 'center', 'italic 700'); ctx.globalAlpha = 1;
  }
}
function hudBody(W, H, rx, pt) {
  text(P.c.name, 18, 22, 16, '#e8dfc6'); bar(18, 28, 250, 16, P.hp / P.maxHp, P.hp / P.maxHp < .3 ? '#d4202f' : '#b8283a');
  text(Math.ceil(P.hp) + ' / ' + Math.ceil(P.maxHp), 24, 41, 12, '#fff');
  const pr = G.dev ? 1 : P.power / P.powerMax; bar(18, 54, 250, 11, pr, P.ready ? (Math.floor(G.clock * 6) % 2 ? '#ffe27a' : '#e0a13a') : '#3a7bd5');
  const jn = P.id === 'jones';
  if (P.ready) text((jn ? 'CAST READY  (L)' : 'SPECIAL READY  (L)'), 276, 64, 13, '#ffe27a'); else if (P.buff > 0) { bar(18, 70, 250, 5, P.buff / P.buffMax, jn ? '#7ab8ff' : '#e0a13a'); text(jn ? 'Spell sword' : P.id === 'john' ? 'Sword flurry' : P.id === 'jaggy' ? 'Werewolf' : 'Machine gun', 276, 64, 13, jn ? '#8fd0ff' : '#e0a13a'); }
  if (jn && P.chillT > 0) { bar(18, P.buff > 0 ? 80 : 70, 250, 5, P.chillT / P.chillMax, '#a8e0ff'); text('Blizzard', 276, P.buff > 0 ? 86 : 76, 13, '#a8e0ff'); }
  if (jn) {
    const sp = comboSpell(), seq = P.combo.slice(-2).map(k => k.type === 'M' ? 'Melee' : 'Ranged').join(' + ');
    text(sp ? seq + '  \u2192  ' + SPELL_NAMES[sp] + '  (press Cast)' : 'Combo: two attacks, then Cast', 18, 100, 13, sp ? SPELL_COLS[sp] : '#8c7f66');
    text('R+R Fireball  \u00B7  M+M Spell sword  \u00B7  R+M Earthquake  \u00B7  M+R Blizzard', 18, 116, 11, '#8c7f66', 'left', '600');
  } else if (P.id === 'jaggy') {
    const cd = !G.dev && P.cmdCd > 0; text(cd ? 'Command ' + P.cmdCd.toFixed(1) + 's' : 'Command READY  (K)', 18, 92, 13, cd ? '#8c7f66' : '#ffd24a');
  } else if (P.c.ammo > 0) { const inf = G.dev || (P.id === 'jane' && P.buff > 0); text((P.id === 'john' ? 'Arrows ' : 'Bullets ') + (inf ? '\u221E' : P.ammo + ' / ' + P.ammoMax), 18, 92, 13, !inf && P.ammo === 0 ? '#ff6a5a' : '#e8dfc6'); }
  { const cd = !G.dev && P.comboCd > 0, cc = P.c.combo.ammoCost, yy = jn ? 134 : P.id === 'jaggy' ? 110 : P.c.ammo > 0 ? 110 : 92, lowAmmo = cc && !comboFree() && P.ammo < cc;
    text(cd ? 'Combo ' + P.comboCd.toFixed(1) + 's' : lowAmmo ? 'Combo needs ' + cc + ' ammo' : 'Combo READY  (Melee + Ranged' + (cc ? ', ' + cc + ' ammo' : '') + ')', 18, yy, 13, cd || lowAmmo ? '#8c7f66' : '#9fe0a8'); }
  drawPerkHud();
  if (G.test) text('T: test menu' + (G.dev ? '  \u00B7  DEV MODE' : ''), W - 18, H - 14, 13, '#7ad0ff', 'right');
  if (G.dev) text('DEV MODE  \u00B7  P: skip wave', 18, H - 14, 14, '#ff6a5a');
  const st = S(), left = G.state === 'fight' && R ? (R.quota - R.spawned) + enemies.filter(e => !e.dead && !e.isBat && !e.boss).length : 0;
  text(G.test ? 'TEST ROOM' : 'Stage ' + (stageIdx + 1) + '  ·  Wave ' + Math.min(3, round + 1) + '/3', rx, 22, 15, G.test ? '#7ad0ff' : '#e8dfc6', 'right');
  if (G.state === 'fight' && !G.test) text('Foes left ' + left, rx, 42, 13, '#c9bda0', 'right'); text('Kills ' + stats.kills, rx, 60, 13, '#c9bda0', 'right');
  const bs = enemies.find(e => e.boss && !e.dead);
  if (bs) { const bw = pt ? W - 40 : 340, x = (W - bw) / 2, y = pt ? H - 40 : 30; text(bs.d.title, W / 2, y - 7, 15, '#e8dfc6', 'center'); bar(x, y, bw, 12, bs.hp / bs.maxHp, '#7a1fa8'); }
  if (G.state === 'advance' && Math.floor(G.clock * 2.5) % 2) text('GO  >>>', W - 40, H / 2 - 30, 40, '#e0a13a', 'right');
}
function render() {
  ctx.save(); if (cam.shake > 0) ctx.translate(rnd(-cam.shake, cam.shake) * .5, rnd(-cam.shake, cam.shake) * .5);
  drawBG(); ctx.imageSmoothingEnabled = false;   // sprites are pixel art: crisp nearest-neighbour scaling (the backgrounds above stay smooth)
  if (G.state !== 'title') {
    drawEmbers(); const items = []; if (P) items.push({ z: P.z, f: playerDraw });
    enemies.forEach(e => items.push({ z: e.state === 'latch' ? P.z + 1 : e.z, f: () => enemyDraw(e) })); dogs.forEach(d => items.push({ z: d.z, f: () => dogDraw(d) }));
    shots.forEach(s => items.push({ z: s.z, f: () => shotDraw(s) })); eshots.forEach(s => items.push({ z: s.z, f: () => eshotDraw(s) }));
    drops.forEach(d => items.push({ z: d.z, f: () => dropDraw(d) })); aoes.forEach(a => items.push({ z: (a.kind === 'zap' || a.kind === 'pillar' ? a.oz : P.z) + 2, f: () => aoeDraw(a) })); items.sort((a, b) => a.z - b.z); items.forEach(i => i.f()); drawRopes(); fx.forEach(drawFx);
    if (window.BGFX) window.BGFX.front(ctx, stageIdx, cam, bgT);   // light particles in front of the action (sand, leaves, embers)
  }
  ctx.restore(); ctx.drawImage(vig, 0, 0);
  if (P && P.chillT > 0 && G.state !== 'title') drawChill();
  if (stageIdx === 4) { ctx.fillStyle = `rgba(255,70,0,${.04 + .03 * Math.sin(G.clock * 1.6)})`; ctx.fillRect(0, 0, W, H); }
  if (G.flash > 0) { ctx.fillStyle = `rgba(200,20,20,${G.flash * .5})`; ctx.fillRect(0, 0, W, H); }
  if (G.state !== 'title' && P) drawHUD();
  const fa = G.state === 'stagecard' ? Math.min(1, G.t) : (G.fadeA || 0);
  if (fa > 0) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, fa)})`; ctx.fillRect(0, 0, W, H); }
  if (G.state === 'stagecard' && G.t >= 1) {
    const ta = clamp((G.t - 1.2) / .6, 0, 1) * clamp((3.8 - G.t) / .5, 0, 1), st = B.stages[G.cardSet ? stageIdx : G.nextStage]; ctx.globalAlpha = ta;
    text('STAGE ' + (G.nextStage + 1), W / 2, H / 2 - 52, 30, '#e0a13a', 'center', 'italic 700');
    text(st.name, W / 2, H / 2 + 20, 76, '#e8dfc6', 'center', 'italic 900');
    ctx.fillStyle = 'rgba(160,30,45,.9)'; ctx.fillRect(W / 2 - 150, H / 2 + 42, 300, 3);
    text(st.sub, W / 2, H / 2 + 82, 24, '#a99d84', 'center', 'italic 600'); ctx.globalAlpha = 1;
  }
  if (G.paused) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H); }
}

// ------------------------------------------------------------ UI + loop
function toggleMute() { const m = AU.toggleMute(); $('btnMute').innerHTML = m ? '&#128263;' : '&#128266;'; }
let menuArm = false;
// The pause menu and the main-menu Options screen share the same settings; 'pm' and 'op' are the element-id prefixes of the two copies.
const OPTSETS = ['pm', 'op'];
function refreshOpts() {
  for (const x of OPTSETS) {
    $(x + 'Sfx').textContent = 'Sound effects: ' + (AU.sfxOn ? 'On' : 'Off'); $(x + 'Music').textContent = 'Music: ' + (AU.musicOn ? 'On' : 'Off');
    $(x + 'Dev').textContent = 'Developer mode: ' + (G.dev ? 'On' : 'Off'); $(x + 'Dev').classList.remove('hidden'); $(x + 'Pw').classList.add('hidden'); $(x + 'PwErr').textContent = '';
  }
  $('pmSkip').classList.toggle('hidden', !G.dev); $('btnMute').innerHTML = AU.muted ? '&#128263;' : '&#128266;';
}
function refreshPause() { refreshOpts(); $('pmMenu').textContent = 'Main menu'; menuArm = false; }
function setPaused(v) {
  if (v && (G.state === 'title' || G.state === 'over' || G.state === 'reward')) return;
  G.paused = v; $('pause').classList.toggle('hidden', !v); if (v) refreshPause();
}
function togglePause() { setPaused(!G.paused); }
// main-menu screens: 'title' (Play Game / Options), 'select' (choose a fighter), 'options'
function showScreen(name) {
  G.screen = name; ['title', 'select', 'options'].forEach(i => $(i).classList.toggle('hidden', i !== name));
  if (name === 'options') refreshOpts(); setTimeout(() => { const b = { title: 'tPlay', select: null, options: 'opBack' }[name]; if (b) $(b).focus(); }, 30);
}
function escKey() { if (G.tmenu) { setTestMenu(false); return; } if (G.state === 'title') { if (G.screen !== 'title') showScreen('title'); } else togglePause(); }
function toMenu() {
  setPaused(false); AU.stopMusic(); G.state = 'title'; G.banner = null; stageIdx = 0; enemies = []; shots = []; eshots = []; fx = []; zones = []; dogs = []; drops = []; aoes = []; P = null; R = null; G.test = null; G.testPick = false; setTestMenu(false); $('btnTest').classList.add('hidden');
  $('reward').classList.add('hidden'); $('finish').classList.add('hidden'); showScreen('title');
}
function bindOpts(x) {
  $(x + 'Sfx').addEventListener('click', () => { AU.setSfx(!AU.sfxOn); refreshOpts(); });
  $(x + 'Music').addEventListener('click', () => { AU.setMusic(!AU.musicOn); refreshOpts(); });
  $(x + 'Dev').addEventListener('click', () => {
    if (G.dev) { G.dev = false; refreshOpts(); return; }
    $(x + 'Dev').classList.add('hidden'); $(x + 'Pw').classList.remove('hidden'); $(x + 'PwIn').value = ''; $(x + 'PwErr').textContent = ''; $(x + 'PwIn').focus();
  });
  const tryPw = () => {
    if ($(x + 'PwIn').value === G0.devPassword) { G.dev = true; refreshOpts(); }
    else { $(x + 'PwErr').textContent = 'Wrong password'; $(x + 'PwIn').value = ''; $(x + 'PwIn').focus(); }
  };
  $(x + 'PwGo').addEventListener('click', tryPw);
  $(x + 'PwIn').addEventListener('keydown', e => { if (e.code === 'Enter' || e.code === 'NumpadEnter') tryPw(); });
}
function bindPause() {
  OPTSETS.forEach(bindOpts); bindTest();
  $('pmResume').addEventListener('click', () => setPaused(false));
  $('pmSkip').addEventListener('click', () => { setPaused(false); devSkip(); });
  $('pmMenu').addEventListener('click', () => { if (!menuArm) { menuArm = true; $('pmMenu').textContent = 'Tap again to abandon this run'; } else toMenu(); });
  $('tPlay').addEventListener('click', () => { AU.resume(); G.testPick = false; $('selTitle').textContent = 'Choose your fighter'; showScreen('select'); });
  $('tTest').addEventListener('click', () => { AU.resume(); G.testPick = true; $('selTitle').textContent = 'Test mode: choose your fighter'; showScreen('select'); });
  $('tOptions').addEventListener('click', () => { AU.resume(); showScreen('options'); });
  $('tSelBack').addEventListener('click', () => showScreen('title')); $('opBack').addEventListener('click', () => showScreen('title'));
}
let cardTimer = 0, cardF = 0, cardDraw = null;
function buildTitle() {
  const INFO = {
    john: ['Hunter and melee specialist. Sword in hand, bow on his back.', 'Melee: sword, tap 3 times for a 3-hit combo<br>Ranged: arrow that arcs downward<br>Special: sword flurry, 5 cuts per swing for 10s<br>Air: dive straight down onto enemies / 1 arrow<br>Combo (melee + ranged): 360\u00b0 sword swing, 3s cooldown'],
    jane: ['Cowboy and range specialist. Fast rifle, light on health.', 'Melee: rifle, tap 3 times for a 3-hit combo<br>Ranged: fast, straight bullets<br>Special: machine gun, triple fire rate, double damage and unlimited ammo for 10s<br>Air: rifle swing / grenade drop (10 ammo)<br>Combo (melee + ranged): lobbed grenade (10 ammo, no cooldown)'],
    jaggy: ['Feral brawler. The fastest runner, and he never fights alone.', 'Melee: claws, tap 3 times for a 3-hit combo<br>Command: every dog leaps at the nearest enemy and bites once (2s cooldown, 1s as a werewolf)<br>Special: werewolf for 15s. More health, speed and attack speed, double claw damage, regenerates 1% health per second. Starts with a dog<br>Air: claw arc / Command<br>Combo (melee + ranged): howl that pushes every enemy on the map back'],
    jragon: ['Demon brute. Slow, enormous health and an axe that hits like a falling tree.', 'Melee: axe, tap 3 times for a 3-hit combo<br>Ranged: slow, heavy fireball (no ammo)<br>Special: axe slam, a flaming pillar rises under every enemy<br>Air: axe arc / fireball down to the ground<br>Combo (melee + ranged): flamethrower for up to 3s, move to stop'],
    jones: ['Wizard and magic user. Staff strikes, free energy bolts and four combo spells.', 'Melee: staff, tap 3 times for a 3-hit combo<br>Ranged: energy bolt, fades at half screen<br>Cast: 2 attacks, then Cast. R+R Fireball, M+M Spell sword, R+M Earthquake, M+R Blizzard<br>Air: staff arc / 3 bolts down<br>Combo (melee + ranged): staff slam and lightning']
  };
  const U = 10 / 64;   // design px -> cqw, so every fighter is drawn at the same scale on the cards
  $('cards').innerHTML = ['john', 'jane', 'jones', 'jaggy', 'jragon'].map((id, i) => {
    const c = B.players[id], sp = SP[id], rows = Object.keys(sp.anims).length, cols = Math.max(...Object.values(sp.anims).map(a => a.frames));
    const stats = id === 'jones' ? `Health ${c.maxHp} · Melee ${c.melee.damage} · Ranged ${c.range.damage} · No ammo needed` : id === 'jaggy' ? `Health ${c.maxHp} · Melee ${c.melee.damage} · No ranged attack · Speed ${c.moveSpeed}` : id === 'jragon' ? `Health ${c.maxHp} · Melee ${c.melee.damage} · Ranged ${c.range.damage} · No ammo needed` : `Health ${c.maxHp} · Melee ${c.melee.damage} · Ranged ${c.range.damage} · Ammo ${c.ammo}`;
    return `<div class="card" tabindex="0" data-id="${id}"><div class="sprw"><canvas class="spr" data-id="${id}" data-cols="${cols}" data-fr="${sp.anims.stand.frames}" width="${sp.pw}" height="${sp.ph}" style="width:calc(${sp.fw * U}*var(--su));height:calc(${sp.fh * U}*var(--su));"></canvas></div><div class="nm">${c.name} <span style="font-size:calc(1.4*var(--u));color:#8c7f66">key ${i + 1}</span></div><div class="ds">${INFO[id][0]}</div><div class="st">${stats}<br>${INFO[id][1]}</div></div>`;
  }).join('');
  $('cards').querySelectorAll('.card').forEach(c => c.addEventListener('click', () => startRun(c.dataset.id)));
  const draw = f => $('cards').querySelectorAll('canvas.spr').forEach(s => {
    const sp = SP[s.dataset.id], fr = f % +s.dataset.fr, x = s.getContext('2d'); x.clearRect(0, 0, s.width, s.height); x.imageSmoothingEnabled = false;
    x.drawImage(img[s.dataset.id], sp.ox + fr * sp.cw + sp.pad, sp.pad, sp.pw, sp.ph, 0, 0, sp.pw, sp.ph);
  });
  cardDraw = draw; draw(cardF);
  if (cardTimer) return;
  cardTimer = setInterval(() => { cardF++; cardDraw(cardF); }, 200);
}
let last = 0;
function loop(ts) { const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; if (!G.paused) bgT += dt; update(dt); render(); syncTouchLayer(); requestAnimationFrame(loop); }
// On touch devices the on-screen controls must not sit on top of menus (title, pause, reward, finish), or they swallow the taps.
let menuUp = null;
function syncTouchLayer() {
  const m = G.paused || G.tmenu || !['intro', 'fight', 'advance', 'dying', 'stagecard'].includes(G.state);
  if (m !== menuUp) { menuUp = m; document.body.classList.toggle('uimenu', m); if (m) { tch.ax = tch.az = 0; tch.melee = tch.range = false; } }
}
function init() {
  buildTitle(); bindTouch(); bindPause(); $('loading').classList.add('hidden');
  $('btnAgain').addEventListener('click', () => { $('finish').classList.add('hidden'); G.state = 'title'; stageIdx = 0; G.testPick = false; $('selTitle').textContent = 'Choose your fighter'; showScreen('select'); });
  $('btnMute').addEventListener('click', toggleMute); $('btnPause').addEventListener('click', togglePause);
  $('btnFs').addEventListener('click', () => { const d = document.documentElement; (d.requestFullscreen ? d.requestFullscreen() : Promise.reject()).then(() => { try { screen.orientation.lock('landscape'); } catch (e) {} }).catch(() => {}); });
  requestAnimationFrame(loop);
}
window.NB = { hurtPlayer, knockDown, fireAbility, openReward, perkOffers, get embers() { return embers; }, quake, spawnEnemy, startCombo, explode, aoeHit, get aoes() { return aoes; }, setDev(v) { G.dev = v; }, gotoStage(i) { stageIdx = i; resetStage(); }, get bgT() { return bgT; }, showScreen, get combo() { return P && P.combo; }, comboSpell, tryCast, notePress, get shots() { return shots; }, get fx() { return fx; }, dogBiting() { return dogs.some(d => d.biteT != null && d.biteT < .2); }, get drops() { return drops; }, get dogs() { return dogs; }, doCommand, nearestFoe, startRun, update, render, pickReward, get G() { return G; }, get P() { return P; }, get enemies() { return enemies; }, get stats() { return stats; }, get stageIdx() { return stageIdx; }, get round() { return round; }, get cam() { return cam; }, get eshots() { return eshots; }, finish, killEnemy };
loadAssets(init);
})();
