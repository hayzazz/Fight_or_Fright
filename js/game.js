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
  keys.forEach(k => { const im = new Image(); im.onload = im.onerror = () => { if (++loadedN >= keys.length) cb(); }; im.src = SP[k].src; img[k] = im; });
}
const tmp = document.createElement('canvas'), tctx = tmp.getContext('2d');
function frameAt(name, anim, t) { const a = SP[name].anims[anim]; return a.loop ? Math.floor(t * a.fps) % a.frames : Math.min(a.frames - 1, Math.floor(t * a.fps)); }
function drawSpr(name, anim, f, x, y, flip, o) {
  const s = SP[name], a = s.anims[anim] || s.anims.stand || s.anims.fly, im = img[name]; o = o || {};
  const sc = o.scale || PX; ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  if (o.rot) ctx.rotate(o.rot); if (flip) ctx.scale(-1, 1); if (o.alpha != null) ctx.globalAlpha = o.alpha;
  const dx = -s.ax * sc, dy = -s.ay * sc, rs = s.res || 1, pw = s.fw * rs, ph = s.fh * rs;   // sheets store `res` pixels per design pixel
  if (o.flash || o.tint) {
    tmp.width = pw; tmp.height = ph;
    tctx.drawImage(im, f * pw, a.row * ph, pw, ph, 0, 0, pw, ph);
    tctx.globalCompositeOperation = 'source-atop'; tctx.fillStyle = o.flash ? 'rgba(255,255,255,.8)' : o.tint; tctx.fillRect(0, 0, pw, ph); tctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(tmp, 0, 0, pw, ph, dx, dy, s.fw * sc, s.fh * sc);
  } else ctx.drawImage(im, f * pw, a.row * ph, pw, ph, dx, dy, s.fw * sc, s.fh * sc);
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
  if (e.code === 'KeyP') { if (G.dev && !G.paused) devSkip(); else togglePause(); }   // dev mode: P skips the wave, Esc pauses
  if (G.state === 'reward' && /^Digit[1-3]$/.test(e.code)) pickReward(+e.code[5] - 1);
  if (G.state === 'title' && G.screen === 'select') { const id = { Digit1: 'john', Digit2: 'jane', Digit3: 'jones' }[e.code]; if (id) startRun(id); }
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
  bindBtn('btnJump', () => { jumpQ = true; }); bindBtn('btnSpec', () => { specQ = true; });
  bindBtn('btnMelee', () => { tch.melee = true; notePress('M'); }, () => { tch.melee = false; }); bindBtn('btnRange', () => { tch.range = true; notePress('R'); }, () => { tch.range = false; });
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
let G = { state: 'title', screen: 'title', t: 0, clock: 0, paused: false, banner: null, flash: 0, rewardKind: null, offers: [], dev: loadDev() };
let P = null, enemies = [], shots = [], eshots = [], fx = [], zones = [], dogs = [], drops = [];
let cam = { x: 0, shake: 0 }, stageIdx = 0, round = 0, R = null, stats = { kills: 0, stages: 0, time: 0 };
const S = () => B.stages[stageIdx];
function setBanner(a, b, dur) { G.banner = { a, b: b || '', t: 0, dur: dur || 2 }; }
function addFx(kind, x, z, y, o) { fx.push(Object.assign({ kind, x, z, y, t: 0, delay: 0, dur: .3 }, o || {})); }
function addText(x, z, y, txt, col) { if (!G0.showDamageNumbers && col !== '#6f6') return; fx.push({ kind: 'text', x: x + rnd(-8, 8), z, y, txt, col: col || '#fff', t: 0, delay: 0, dur: .8 }); }

// ------------------------------------------------------------ player
function makePlayer(id) {
  const c = B.players[id];
  return { id, c, x: 140, z: 430, y: 0, vy: 0, face: 1, hp: c.maxHp, maxHp: c.maxHp, power: 0, powerMax: 100, ready: false, buff: 0, buffMax: 1, inv: 0, flash: 0, state: 'idle', t: 0, act: null, log: [],
    latch: null, up: { melee: 0, range: 0, hp: 0, power: 0, aura: 0, dogs: 0, ammo: 0 }, ammo: c.ammo, ammoMax: c.ammo, emptyT: 0, pull: null, auraT: 0, at: 0, moving: false, orbit: 0, combo: [], spell: null, chillT: 0, chillMax: 1, castBuf: 0, chillTicks: 0, chillAcc: 0 };
}
const meleeMult = () => 1 + P.up.melee, rangeMult = () => 1 + P.up.range;
function heal(v) { const a = Math.min(P.maxHp - P.hp, v); if (a > 0.4) { P.hp += a; addText(P.x, P.z, 70, '+' + Math.round(a), '#6f6'); } }
function recalc() {
  const old = P.maxHp; P.maxHp = P.c.maxHp * (1 + P.up.hp); P.hp += P.maxHp - old;
  const oa = P.ammoMax; P.ammoMax = Math.round(P.c.ammo * (1 + P.up.ammo)); P.ammo += P.ammoMax - oa;   // Jones: ammo is 0 and unused
  P.powerMax = 100 * Math.max(B.powerReqFloor, 1 - P.up.power); P.power = Math.min(P.power, P.powerMax);
}
function syncDogs() { while (dogs.length < P.up.dogs) dogs.push({ x: P.x, z: P.z, face: 1, cd: new WeakMap(), t: Math.random() }); }

function updPlayer(dt, canAct) {
  const c = P.c; P.at += dt; P.inv -= dt; P.flash -= dt; P.emptyT -= dt;
  if (P.buff > 0) { P.buff -= dt; if (P.buff <= 0) { P.spell = null; addFx('poof', P.x, P.z, 0, { dur: .5 }); } }
  if (P.chillT > 0) P.chillT -= dt;
  if (P.chillTicks > 0) { P.chillAcc += dt; if (P.chillAcc >= 1) { P.chillAcc -= 1; P.chillTicks--; if (G.state === 'fight' || G.state === 'advance' || G.state === 'intro') chillTick(); } }
  if (P.up.aura > 0 && P.hp > 0) { P.auraT += dt; if (P.auraT >= B.aura.interval) { P.auraT = 0; heal(P.maxHp * P.up.aura); } }
  const rdy = G.dev || P.power >= P.powerMax - 0.001; if (rdy && !P.ready) AU.sfx('ready'); P.ready = rdy;
  if (P.y > 0 || P.vy !== 0) { P.vy -= G0.gravity * dt; P.y += P.vy * dt; if (P.y <= 0) { P.y = 0; P.vy = 0; } }
  if (P.state === 'down') {
    P.t += dt; if (G.state === 'dying') { P.t = Math.min(P.t, 0.5); return; }
    if (P.t >= G0.knockdownTime) { P.state = 'idle'; P.t = 0; P.inv = 0.3; } return;
  }
  const I = readInput(), minX = cam.x + 26, maxX = cam.x + W - 26, sp = c.moveSpeed * (P.act ? G0.attackMoveFactor : 1);
  P.moving = !!(I.ax || I.az);
  P.x = clamp(P.x + I.ax * sp * dt, minX, maxX); P.z = clamp(P.z + I.az * sp * 0.75 * dt, ZMIN, ZMAX);
  if (P.pull) {
    const pl = P.pull, o = pl.e; pl.t += dt;
    if (!o || o.dead || pl.t > pl.dur || Math.abs(o.x - P.x) < 46) P.pull = null;
    else { P.x = clamp(P.x + sgn(o.x - P.x) * pl.speed * dt, minX, maxX); P.z = clamp(P.z + clamp(o.z - P.z, -1, 1) * 160 * dt, ZMIN, ZMAX); if (!P.act) P.face = sgn(o.x - P.x); }
  }
  if (!P.act && Math.abs(I.ax) > 0.15) P.face = sgn(I.ax);
  if (jumpQ) { if (canAct && P.y === 0 && !P.act) { P.vy = c.jumpVelocity; AU.sfx('jump'); } jumpQ = false; }
  if (specQ) { if (P.id === 'jones') P.castBuf = .7; else if (canAct && !P.act && P.ready && P.buff <= 0) startSpecial(); specQ = false; }
  if (P.castBuf > 0) { P.castBuf -= dt; if (canAct && !P.act) { P.castBuf = 0; tryCast(); } }   // Cast pressed during an attack swing waits for it to finish
  if (!canAct) return;
  if (P.act) {
    const a = P.act; a.t += dt;
    if (!a.fired && a.t >= a.dur * a.at) { a.fired = true; if (a.type === 'melee') doMelee(); else if (a.type === 'range') doRange(); else if (a.type === 'cast' || a.type === 'slam') doSpell(a.spell); }
    if (a.t >= a.dur) P.act = null;
  } else if (I.melee) startAct('melee'); else if (I.range) startAct('range');
}
function startAct(type) {
  const c = P.c, d = c[type]; let dur = d.duration;
  if (type === 'range') {
    const inf = G.dev || P.id === 'jones' || (P.id === 'jane' && P.buff > 0);   // Machine gun (or dev mode) = unlimited ammo; Jones casts bolts for free
    if (!inf && P.ammo < 1) { if (P.emptyT <= 0) { P.emptyT = .5; AU.sfx('empty'); addText(P.x, P.z, 84, 'No ammo', '#ffd24a'); } return; }
    if (!inf) P.ammo -= 1;
  }
  if (type === 'range' && P.id === 'jane' && P.buff > 0) dur /= (1 + c.special.attackSpeedBonus);
  if (type === 'melee' && jonesSword()) dur /= P.c.spells.spellSword.attackSpeedMult;
  P.act = { type, t: 0, dur, at: type === 'melee' ? d.hitAt : d.fireAt, fired: false };
  if (type === 'melee') AU.sfx('swing');
}
function startSpecial() {
  const c = P.c; if (!G.dev) { P.power = 0; P.ready = false; } P.buff = P.buffMax = c.special.duration;
  P.act = { type: 'special', t: 0, dur: 0.6, at: 2, fired: true }; P.inv = Math.max(P.inv, 0.6); AU.sfx('special');
  addFx('ring', P.x, P.z, 20, { dur: .7, col: P.id === 'john' ? '255,207,58' : '255,106,42', r: 150 }); cam.shake = Math.max(cam.shake, 5);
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
  if (!P.ready) { if (P.emptyT <= 0) { P.emptyT = .6; AU.sfx('empty'); addText(P.x, P.z, 84, 'Power not full', '#ffd24a'); } return; }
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
    shots.push({ x: P.x + P.face * 34, z: P.z, y: 40, vx: P.face * f.speed, vy: 0, g: 0, dmg: f.damage * rangeMult(), type: 'fireball_big', pierce: true, hit: new Set(), hw: f.hitWidth, hd: f.hitDepth, life: 4, t: 0 });
  } else if (sp === 'sword') {
    P.buff = P.buffMax = S_.spellSword.duration; P.spell = 'sword'; AU.sfx('blade'); addFx('ring', P.x, P.z, 20, { dur: .8, col: '140,200,255', r: 180 }); addFx('poof', P.x, P.z, 0, { dur: .5 });
  } else if (sp === 'earthquake') quake();
  else if (sp === 'blizzard') { P.chillT = P.chillMax = S_.blizzard.duration; P.chillTicks = Math.round(S_.blizzard.duration); P.chillAcc = 0; AU.sfx('ice'); addFx('ring', P.x, P.z, 10, { dur: 1.0, col: '170,225,255', r: 520 }); addFx('ring', P.x, P.z, 10, { dur: 1.4, col: '210,240,255', r: 760, delay: .15 }); cam.shake = Math.max(cam.shake, 5); }
}
function chillTick() {   // Blizzard: every second each enemy loses a % of its max health
  const b = P.c.spells.blizzard;
  for (const e of enemies) { if (e.dead || e.spawnT > 0 || e.air) continue; hurtEnemy(e, e.maxHp * (e.boss ? b.bossTickPct : b.tickPct), { quiet: true, noKb: true, col: '#8fd8ff' }); }
}
function quake() {
  const q = P.c.spells.earthquake; AU.sfx('slam'); cam.shake = 22;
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
function doMelee() {
  const m = P.c.melee; let dmg = m.damage * meleeMult(), reach = m.reach, depth = m.depth; const sw = jonesSword();
  if (sw) { const c3 = P.c.spells.spellSword; dmg *= c3.damageMult; reach *= c3.reachMult; depth *= c3.areaMult; }
  zones.push({ x: P.x + P.face * (reach / 2 + 6), z: P.z, hw: reach / 2, hd: depth, t: 0.12, delay: 0, dmg, hit: new Set(), charge: true });
  if (P.id === 'jones') { if (sw) { addFx('arc', P.x, P.z, 34, { face: P.face, dur: .26, R: reach + 10, Ry: Math.min(92, reach * .5) }); AU.sfx('blade'); } else addFx('slash_staff', P.x + P.face * 40, P.z, 30, { face: P.face, dur: .22 }); }
  else if (P.id === 'john') addFx('slash', P.x + P.face * 40, P.z, 30, { face: P.face, dur: .22 });
  else addFx('slash_rifle', P.x + P.face * 34, P.z, 30, { face: P.face, dur: .22 });
  if (P.id === 'john' && P.buff > 0) {
    const f = P.c.special;
    for (let k = 1; k <= f.flurryCount; k++) {
      const x = P.x + P.face * (m.reach / 2 + 6 + f.flurrySpacing * k);
      zones.push({ x, z: P.z, hw: m.reach / 2, hd: m.depth, t: 0.14, delay: f.flurryDelay * k, dmg, hit: new Set(), charge: false });
      addFx('slash', x - P.face * m.reach * .25, P.z, 30, { face: P.face, dur: .22, delay: f.flurryDelay * k });
    }
  }
}
function doRange() {
  const r = P.c.range; let dmg = r.damage * rangeMult();
  if (P.id === 'jane' && P.buff > 0) dmg *= 1 + P.c.special.damageBonus;
  if (P.id === 'jones') { shots.push({ x: P.x + P.face * 32, z: P.z, y: 42, vx: P.face * r.projectileSpeed, vy: 0, g: 0, dmg, type: 'bolt', life: 3, maxD: r.maxDistance, dist: 0, t: 0 }); AU.sfx('bolt'); return; }
  shots.push({ x: P.x + P.face * 26, z: P.z, y: 38, vx: P.face * r.projectileSpeed, vy: 0, g: r.gravity, dmg, type: P.id === 'john' ? 'arrow' : 'bullet', life: 2.5 });
  if (P.id === 'jane') addFx('spark', P.x + P.face * 44, P.z, 40, { dur: .15, scale: .8 });
  AU.sfx(P.id === 'john' ? 'bow' : 'gun');
}
function hurtPlayer(d, srcX) {
  if (G.dev || P.inv > 0 || P.state === 'down' || P.hp <= 0) return;   // dev mode: invincible
  P.hp -= d; P.inv = G0.hurtIframes; P.flash = .15; AU.sfx('hurt'); addText(P.x, P.z, 78, Math.round(d), '#ff5a5a'); cam.shake = Math.max(cam.shake, 3);
  P.log.push({ t: G.clock, a: d }); P.log = P.log.filter(l => G.clock - l.t <= G0.knockdownWindow);
  const sum = P.log.reduce((s, l) => s + l.a, 0);
  if (P.hp <= 0) { P.hp = 0; die(); return; }
  if (sum > G0.knockdownThreshold * P.maxHp) knockDown();
}
function knockDown() {
  if (G.dev || P.state === 'down') return; P.state = 'down'; P.t = 0; P.act = null; P.pull = null; P.log = []; P.vy = Math.max(P.vy, 180); AU.sfx('fall');
  if (P.latch) detach(P.latch); cam.shake = Math.max(cam.shake, 6);
}
function die() {
  if (G.state === 'dying') return; G.state = 'dying'; G.t = 0; P.state = 'down'; P.t = 0.5; P.act = null; P.vy = Math.max(P.vy, 180); if (P.latch) detach(P.latch);
  AU.stopMusic(); AU.sfx('over');
}

// ------------------------------------------------------------ enemies
function spawnEnemy(type, x, z, o) {
  o = o || {}; const d = B.enemies[type], sp = SP[d.sprite], sf = sp.fh / 64, st = S();
  const hp = d.boss ? st.bossHp : st.minionHp * (d.hpMult || 1);
  const e = { type, d, x, z, y: 0, vy: 0, hp, maxHp: hp, face: x < P.x ? 1 : -1, state: 'move', at: rnd(0, 2), wt: 0, boss: !!d.boss, w: 34 * sf, h: 60 * sf, sf, flash: 0, stun: 0, kx: 0, contactCd: .6,
    offx: rnd(-14, 14), dead: false, deadT: 0, summoned: !!o.summoned, dmg: d.dmg * st.dmgMult, moving: false, inView: false, spawnT: o.poof ? 0.45 : 0, rt: 0,
    ab: (d.abilities || []).map(a => ({ a, cd: rr(a.interval) * (d.boss ? .55 : .7) + rnd(.5, 2) })) };
  e.swCd = 0; e.swT = 0;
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
  if (Math.abs(P.x - e.x) < e.w * .5 + 14 && Math.abs(P.z - e.z) < 14 && P.y < e.y + e.h * .55) { hurtPlayer(e.dmg, e.x); e.contactCd = G0.contactCooldown; }
}
function detach(e) { if (P.latch === e) P.latch = null; if (e.state === 'latch') { e.state = 'recover'; e.rt = .8; e.y = 0; e.x = P.x + P.face * 46; } }
function fireAbility(e) {
  const a = e.cur.a, st = S();
  switch (a.type) {
    case 'shoot': {
      const ang = Math.atan2(P.z - e.z, P.x - e.x);
      for (let i = 0; i < a.count; i++) { const q = ang + (i - (a.count - 1) / 2) * a.spread; eshots.push({ x: e.x + e.face * 22, z: e.z, y: 34, vx: Math.cos(q) * a.speed, vz: Math.sin(q) * a.speed, dmg: a.dmg * st.dmgMult, life: 6, t: 0, kind: a.kind || 'orb', vy: 0, g: 0 }); }
      AU.sfx(a.kind === 'fire' ? 'fire' : 'zap'); e.state = 'recover'; e.rt = .4; break;
    }
    case 'summon': {
      const list = Array.isArray(a.spawn) ? a.spawn : [a.spawn];
      for (let i = 0; i < a.count; i++) spawnEnemy(pick(list), clamp(e.x + rnd(-170, 170), cam.x + 40, cam.x + W - 40), rnd(ZMIN, ZMAX), { summoned: true, poof: true });
      AU.sfx('summon'); cam.shake = Math.max(cam.shake, 4); e.state = 'recover'; e.rt = .6; break;
    }
    case 'lob': {
      const sx = e.x + e.face * 18, sy = 46, g = a.gravity, T = clamp(Math.abs(P.x - sx) / a.speed, .35, 1.7), vy = (30 - sy + .5 * g * T * T) / T;
      eshots.push({ x: sx, z: e.z, y: sy, vx: (P.x - sx) / T, vz: (P.z - e.z) / T, vy, g, dmg: a.dmg * st.dmgMult, life: T + 1.5, t: 0, kind: a.shot });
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
const slowF = () => (P && P.chillT > 0 ? P.c.spells.blizzard.speedFactor : 1);   // Jones' Blizzard halves enemy movement
function updBat(e, dt) {
  e.x += e.vx * slowF() * dt; e.z = clamp(e.z + e.vz * dt, ZMIN - 10, ZMAX + 10); e.y = 34 + Math.sin(e.at * 7) * 10;
  if (P.state !== 'down' && P.inv <= 0 && Math.abs(P.x - e.x) < 24 && Math.abs(P.z - e.z) < 14 && P.y < e.y + 8) { hurtPlayer(e.dmg, e.x); e.dead = true; e.deadT = .5; }
  if (e.x < cam.x - 140 || e.x > cam.x + W + 140) { e.dead = true; e.deadT = 2; }
}
function updFlyer(e, dt) {
  const d = e.d, spd = d.speed * slowF(); e.ft += dt; e.face = P.x > e.x ? 1 : -1; e.moving = true;
  if (!e.inView && e.x > cam.x + 30 && e.x < cam.x + W - 30) e.inView = true;
  const mv = (tx, tz, sp) => { const mx = tx - e.x, mz = tz - e.z, l = Math.hypot(mx, mz) || 1, k = Math.min(1, l / 20); e.x += mx / l * sp * k * dt; e.z = clamp(e.z + mz / l * sp * k * dt * .8, ZMIN - 20, ZMAX); };
  if (e.fs === 'hover') {
    const tx = !e.inView ? clamp(e.x, cam.x + 90, cam.x + W - 90) : P.x + Math.sin(e.at * 1.4 + e.seed) * 170, tz = P.z + Math.cos(e.at * 1.1 + e.seed) * 40;
    mv(tx, tz, spd * .55); e.y += (58 + Math.sin(e.at * 5) * 6 - e.y) * Math.min(1, 4 * dt);
    if (e.ft > e.nextDive && e.inView && P.state !== 'down') { e.fs = 'dive'; e.ft = 0; e.tx = P.x; e.tz = P.z; }
  } else if (e.fs === 'dive') {
    mv(e.tx, e.tz, spd * 1.5); e.y += (20 - e.y) * Math.min(1, 7 * dt);
    if (P.state !== 'down' && P.inv <= 0 && Math.abs(P.x - e.x) < 26 && Math.abs(P.z - e.z) < 16 && P.y < e.y + 34) { hurtPlayer(e.dmg, e.x); e.fs = 'away'; e.ft = 0; }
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
      const mx = tx - e.x, mz = tz - e.z; e.moving = false;
      if (Math.abs(mx) > 5 || Math.abs(mz) > 5) {
        const spd = d.speed * slowF(); e.x += sgn(mx) * Math.min(1, Math.abs(mx) / 12) * spd * dt; e.z = clamp(e.z + sgn(mz) * Math.min(1, Math.abs(mz) / 12) * spd * .7 * dt, ZMIN, ZMAX); e.moving = true;
      }
      contact(e); break;
    }
    case 'wind': e.wt += dt; if (Math.abs(dx) > 6) e.face = dx > 0 ? 1 : -1; if (e.wt >= e.windup) fireAbility(e); break;
    case 'leap': {
      const a = e.cur.a; e.lt += dt; e.x += e.lvx * dt; e.z = clamp(e.z + e.lvz * dt, ZMIN, ZMAX); e.vy -= G0.gravity * dt; e.y += e.vy * dt;
      if (!e.leapHit && P.state !== 'down' && P.inv <= 0 && Math.abs(P.x - e.x) < (e.w + 30) / 2 && Math.abs(P.z - e.z) < 20 && P.y < e.y + e.h * .7) {
        e.leapHit = true;
        if (a.type === 'pounce') hurtPlayer(a.dmg * S().dmgMult, e.x);
        else if (!P.latch) { e.state = 'latch'; P.latch = e; e.latchT = a.latchTime; e.tick = .25; e.hitsL = 0; e.y = 24; AU.sfx('suck'); break; }
      }
      if ((e.y <= 0 && e.lt > .1) || e.lt >= e.leapT + .2) { e.y = 0; e.vy = 0; e.state = 'recover'; e.rt = a.type === 'pounce' ? .55 : .7; }
      break;
    }
    case 'latch': {
      const a = e.cur.a; e.x = P.x + P.face * 10; e.z = P.z + 1; e.y = 24; e.face = -P.face;
      if (P.state === 'down' || P.latch !== e || P.hp <= 0) { detach(e); break; }
      e.tick -= dt; if (e.tick <= 0) { e.tick = a.tick; hurtPlayer(a.tickDmg * S().dmgMult, e.x); e.hp = Math.min(e.maxHp, e.hp + a.heal); addText(e.x, e.z, e.h + 10, '+' + a.heal, '#6f6'); AU.sfx('suck'); }
      e.latchT -= dt; if (e.latchT <= 0 || e.hitsL >= a.breakHits) detach(e); break;
    }
    case 'swing': {
      const sw = d.swing; e.swT += dt; e.moving = false;
      if (e.swT < sw.windup * .8 && Math.abs(dx) > 6) e.face = dx > 0 ? 1 : -1;
      if (!e.swDone && e.swT >= sw.windup) {
        e.swDone = true; AU.sfx('swing'); const cx = e.x + e.face * sw.reach * .5;
        if (P.state !== 'down' && P.inv <= 0 && Math.abs(P.x - cx) < sw.reach * .5 + 16 && Math.abs(P.z - e.z) < 24 && P.y < 38) hurtPlayer(sw.dmg * S().dmgMult, e.x);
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
        if (P.state !== 'down' && P.y < 30 && Math.abs(P.x - e.x) < a.radius + 8 && Math.abs(P.z - e.z) < a.radius * .42) { hurtPlayer(a.dmg * S().dmgMult, e.x); if (P.hp > 0 && P.state !== 'down') knockDown(); }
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
  AU.resume(); P = makePlayer(id); stats = { kills: 0, stages: 0, time: 0 }; stageIdx = 0; G.clock = 0; dogs = [];
  ['title', 'select', 'options', 'finish'].forEach(i => $(i).classList.add('hidden')); G.screen = null; beginCard(true);
  $('btnSpec').textContent = id === 'jones' ? 'CAST' : 'SPECIAL';
}
// fade to black, show the stage name card, then fade into the stage
function beginCard(first) { G.state = 'stagecard'; G.t = first ? 1 : 0; G.nextStage = first ? 0 : stageIdx + 1; G.cardSet = false; G.banner = null; if (!first) AU.stopMusic(); }
function resetStage() {
  enemies = []; shots = []; eshots = []; fx = []; zones = []; drops = []; round = 0; cam.x = 0; cam.shake = 0; G.flash = 0;
  Object.assign(P, { x: 140, z: 430, y: 0, vy: 0, hp: P.maxHp, power: 0, buff: 0, act: null, state: 'idle', latch: null, log: [], inv: .6, ready: false, ammo: P.ammoMax, pull: null, emptyT: 0, combo: [], spell: null, chillT: 0, castBuf: 0, chillTicks: 0, chillAcc: 0 });
  syncDogs(); dogs.forEach(d => { d.x = P.x; d.z = P.z; });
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
function openReward(kind) {
  G.state = 'reward'; G.rewardKind = kind; AU.sfx('reward');
  let offers = kind === 'minor' ? B.rewards.minor.slice() : B.rewards.major.filter(r => !(r.ammoMax && P.id === 'jones')).sort(() => Math.random() - .5).slice(0, 3);
  G.offers = offers; $('rwTitle').textContent = kind === 'minor' ? 'Wave cleared. Take a boon.' : 'Boss down. Choose a gift.';
  $('rwCards').innerHTML = offers.map((r, i) => `<div class="card rw" tabindex="0" data-i="${i}"><div class="ic">${r.icon}</div><div class="nm">${r.name}</div><p class="ds">${r.desc}</p><div class="key">press ${i + 1}</div></div>`).join('');
  $('rwCards').querySelectorAll('.card').forEach(c => c.addEventListener('click', () => pickReward(+c.dataset.i)));
  $('reward').classList.remove('hidden');
}
function pickReward(i) {
  if (G.state !== 'reward' || !G.offers[i]) return; const r = G.offers[i], u = P.up;
  if (r.heal) heal(P.maxHp * r.heal); if (r.meleeDmg) u.melee += r.meleeDmg; if (r.rangeDmg) u.range += r.rangeDmg; if (r.maxHp) u.hp += r.maxHp;
  if (r.ammoMax) u.ammo += r.ammoMax; if (r.powerReq) u.power += r.powerReq; if (r.auraHeal) u.aura += r.auraHeal; if (r.dogs) u.dogs += r.dogs;
  recalc(); syncDogs(); AU.sfx('pick'); $('reward').classList.add('hidden');
  if (G.rewardKind === 'minor') { round++; G.state = 'advance'; G.t = 0; }
  else { stats.stages++; if (stageIdx >= 4) return finish(true); AU.sfx('win'); beginCard(false); }
}
function finish(win) {
  G.state = 'over'; AU.stopMusic(); if (win) AU.sfx('win'); stats.time = G.clock;
  const m = Math.floor(stats.time / 60), s = Math.floor(stats.time % 60);
  $('fnTitle').textContent = win ? 'You survived' : 'You died'; $('fnKills').textContent = stats.kills; $('fnStages').textContent = stats.stages + ' / 5';
  $('fnTime').textContent = m + ':' + String(s).padStart(2, '0'); $('finish').classList.remove('hidden'); setTimeout(() => $('btnAgain').focus(), 50);
}

// ------------------------------------------------------------ update
function updZones(dt) {
  for (const z of zones) {
    if (z.delay > 0) { z.delay -= dt; continue; } z.t -= dt;
    for (const e of enemies) {
      if (e.dead || e.spawnT > 0 || z.hit.has(e)) continue;
      if (Math.abs(e.x - z.x) < z.hw + e.w / 2 && Math.abs(e.z - z.z) < z.hd + 6) { z.hit.add(e); hurtEnemy(e, z.dmg, { charge: z.charge, kb: 170, srcX: P.x }); }
    }
  } zones = zones.filter(z => z.delay > 0 || z.t > 0);
}
function updShots(dt) {
  for (const s of shots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.vy -= s.g * dt; s.life -= dt; s.t = (s.t || 0) + dt;
    if (s.maxD) { s.dist += Math.abs(s.vx) * dt; if (s.dist >= s.maxD) { s.life = 0; continue; } }   // energy bolts fade out after their max distance
    if (s.pierce) {   // Fireball: burns through everything in its path, once per enemy
      for (const e of enemies) {
        if (e.dead || e.spawnT > 0 || s.hit.has(e)) continue;
        if (Math.abs(e.x - s.x) < e.w / 2 + s.hw && Math.abs(e.z - s.z) < s.hd) { s.hit.add(e); hurtEnemy(e, s.dmg, { kb: 260, srcX: s.x - sgn(s.vx) * 30 }); addFx('spark', e.x, e.z, e.h * .55, { dur: .3, scale: 1.4 }); }
      }
      if (Math.random() < dt * 40) addFx('spark', s.x - sgn(s.vx) * rnd(10, 50), s.z + rnd(-10, 10), s.y + rnd(-14, 14), { dur: .25, scale: rnd(.4, .8) });
      if (s.x < cam.x - 160 || s.x > cam.x + W + 160) s.life = 0; continue;
    }
    if (s.y <= 0) { s.life = 0; addFx('spark', s.x, s.z, 4, { dur: .15, scale: .5 }); continue; }
    for (const e of enemies) {
      if (e.dead || e.spawnT > 0) continue; const fl = e.isBat || e.flyer, lo = fl ? e.y - 22 : e.y - 6, hi = fl ? e.y + 22 : e.y + e.h;
      if (Math.abs(e.x - s.x) < e.w / 2 + 6 && Math.abs(e.z - s.z) < 16 && s.y >= lo && s.y <= hi) { hurtEnemy(e, s.dmg, { charge: true, kb: 110, srcX: s.x - sgn(s.vx) * 30 }); s.life = 0; break; }
    }
    if (s.x < cam.x - 120 || s.x > cam.x + W + 120) s.life = 0;
  } shots = shots.filter(s => s.life > 0);
  for (const s of eshots) {
    s.x += s.vx * dt; s.z += s.vz * dt; s.y += s.vy * dt; s.vy -= s.g * dt; s.life -= dt; s.t += dt;
    if (s.g > 0 && s.y <= 0) { s.life = 0; addFx('spark', s.x, s.z, 4, { dur: .15, scale: .5 }); continue; }
    if (P.state !== 'down' && P.inv <= 0 && Math.abs(P.x - s.x) < 18 && Math.abs(P.z - s.z) < 14 && s.y >= P.y - 8 && s.y <= P.y + 64) {
      s.life = 0; addFx('spark', s.x, s.z, s.y, { dur: .2 }); hurtPlayer(s.dmg, s.x);
      if (!G.dev && s.kind === 'bandage' && s.owner && !s.owner.dead) { P.pull = { e: s.owner, t: 0, dur: s.a.pullTime, speed: s.a.pullSpeed }; AU.sfx('grab'); }
    }
    if (s.x < cam.x - 160 || s.x > cam.x + W + 160 || s.z < ZMIN - 60 || s.z > ZMAX + 60) s.life = 0;
  } eshots = eshots.filter(s => s.life > 0);
}
function updDogs(dt) {
  const n = dogs.length, dmg = B.dogs.damageFactor * P.c.melee.damage * meleeMult(); P.orbit += B.dogs.orbitSpeed * dt;
  dogs.forEach((d, i) => {
    d.t += dt; if (d.biteT != null) d.biteT += dt; const a = P.orbit + i * Math.PI * 2 / n, tx = P.x + Math.cos(a) * B.dogs.orbitRadius, tz = P.z + Math.sin(a) * B.dogs.orbitRadius * .4, k = Math.min(1, 12 * dt);
    const ox = d.x; d.x += (tx - d.x) * k; d.z += (tz - d.z) * k; if (Math.abs(d.x - ox) > .2 && !(d.biteT != null && d.biteT < .3)) d.face = d.x > ox ? 1 : -1;
    for (const e of enemies) {
      if (e.dead || e.spawnT > 0) continue;
      if (Math.abs(e.x - d.x) < e.w / 2 + 18 && Math.abs(e.z - d.z) < 36 && (d.cd.get(e) || 0) < G.clock) { d.cd.set(e, G.clock + B.dogs.hitCooldown); d.biteT = 0; d.bface = sgn(e.x - d.x); d.face = d.bface; hurtEnemy(e, dmg, { kb: 110, srcX: d.x }); }
    }
  });
}
function rollDrops(e) {
  const D = G0.drops, xs = clamp(e.x, cam.x + 30, cam.x + W - 30); let off = 0;
  if (Math.random() < D.heartChance) { drops.push({ kind: 'heart', x: xs, z: e.z, t: 0, life: D.lifetime }); off = 18; }
  if (Math.random() < D.ammoChance) drops.push({ kind: P.id === 'jones' ? 'mana' : 'ammo', x: xs + off, z: e.z, t: 0, life: D.lifetime });
}
function updDrops(dt) {
  for (const d of drops) {
    d.t += dt; if (G.state === 'dying' || P.state === 'down') continue;
    if (Math.abs(P.x - d.x) < 28 && Math.abs(P.z - d.z) < 24) {
      if (d.kind === 'heart' && P.hp < P.maxHp - .01) { heal(P.maxHp * G0.drops.heartHeal); d.t = 1e9; AU.sfx('heal'); }
      else if (d.kind === 'mana' && P.power < P.powerMax - .01) { P.power = Math.min(P.powerMax, P.power + P.powerMax * G0.drops.manaGain); d.t = 1e9; AU.sfx('pickup'); addText(P.x, P.z, 84, '+' + Math.round(G0.drops.manaGain * 100) + '% power', '#8fd0ff'); addFx('spark', P.x, P.z, 40, { dur: .3 }); }
      else if (d.kind === 'ammo' && P.ammo < P.ammoMax) { P.ammo = P.ammoMax; d.t = 1e9; AU.sfx('pickup'); addText(P.x, P.z, 84, 'Ammo full', '#ffd24a'); }
    }
  } drops = drops.filter(d => d.t < d.life);
}
function updFx(dt) {
  for (const f of fx) { if (f.delay > 0) { f.delay -= dt; continue; } f.t += dt; } fx = fx.filter(f => f.delay > 0 || f.t < f.dur);
}
function updWorld(dt) {
  enemies.forEach(e => updEnemy(e, dt));
  enemies = enemies.filter(e => !(e.dead && e.deadT > (e.isBat ? .5 : 1.1)));
  updDogs(dt); updZones(dt); updShots(dt); updDrops(dt); updFx(dt);
}
function update(dt) {
  if (G.state === 'title' || G.state === 'over' || G.paused) return;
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
      updPlayer(dt, true); updSpawner(dt); updWorld(dt);
      const left = enemies.filter(e => !e.dead && !e.isBat).length;
      if (R.spawned >= R.quota && (!R.boss || R.bossSpawned) && left === 0) {
        R.clearT += dt; if (R.clearT > 1.2) { eshots.length = 0; openReward(round < 2 ? 'minor' : 'major'); }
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
  const A = a => sw && sp.anims[a + '_sw'] ? a + '_sw' : a;   // Jones' spell sword has its own animation rows
  if (P.state === 'down') { an = 'fall'; fi = P.t < .25 ? 0 : P.t < .8 ? 1 : 2; }
  else if (P.act) { an = A(P.act.type); fi = Math.min(sp.anims[an].frames - 1, Math.floor(P.act.t / P.act.dur * sp.anims[an].frames)); }
  else if (P.y > 0) { an = A('jump'); fi = P.vy > 140 ? 0 : P.vy > -140 ? 1 : 2; }
  else if (P.moving) { an = A('walk'); fi = frameAt(P.id, an, P.at); } else { an = A('stand'); fi = frameAt(P.id, an, P.at); }
  shadow(P.x, P.z, 22);
  if (P.buff > 0) {
    const g = ctx.createRadialGradient(P.x - cam.x, P.z - 40, 8, P.x - cam.x, P.z - 40, 58 + Math.sin(G.clock * 9) * 5), c = P.id === 'john' ? '255,200,60' : P.id === 'jones' ? '120,190,255' : '255,110,40';
    g.addColorStop(0, `rgba(${c},.45)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(P.x - cam.x - 70, P.z - 110, 140, 140);
  }
  drawSpr(P.id, an, fi, P.x - cam.x, P.z - P.y, P.face < 0, { flash: P.flash > 0, alpha: P.inv > 0 && P.state !== 'down' && Math.floor(G.clock * 20) % 2 ? .6 : 1 });
}
function enemyFrame(e) {
  const sp = SP[e.d.sprite], has = a => sp.anims[a], A = (a, f) => [a, Math.min(sp.anims[a].frames - 1, f)];
  if (e.flyer) return ['fly', frameAt(e.d.sprite, 'fly', e.at)];
  if (e.dead) return A('stand', 0);
  if (e.state === 'swing') { const sw = e.d.swing; return A('swing', e.swT < sw.windup * .5 ? 0 : e.swT < sw.windup ? 1 : 2 + Math.min(2, Math.floor((e.swT - sw.windup) / .12))); }
  if (e.state === 'slam') return A('jump', e.sl.t < e.sl.a.riseTime ? 0 : 1);
  if (e.state === 'wind') {
    const t = e.cur.a.type, cand = { shoot: ['cast', 'fire', 'shoot'], lob: ['throw', 'shoot'], grab: ['throw'], summon: ['summon'], bats: ['summon'], howl: ['howl'], pounce: ['pounce'], suck: ['jump'], slam: ['jump'] }[t] || [];
    const an = cand.find(has) || 'stand', n = sp.anims[an].frames; let f = Math.floor(e.wt / e.windup * n); if (t === 'pounce') f = Math.min(f, 1); if (t === 'suck' || t === 'slam') f = 0; return A(an, f);
  }
  if (e.state === 'leap') { const half = e.lt < e.leapT / 2; return e.cur.a.type === 'pounce' && has('pounce') ? A('pounce', half ? 2 : 3) : has('jump') ? A('jump', half ? 0 : 2) : A('stand', 0); }
  if (e.state === 'latch') return A('suck', Math.floor(e.at * 8) % 4);
  if (e.state === 'recover' && e.cur) {
    const t = e.cur.a.type; if (t === 'pounce' && has('pounce')) return A('pounce', 4); if (t === 'slam') return A('jump', 2);
    const cand = { shoot: ['cast', 'fire', 'shoot'], lob: ['throw', 'shoot'], grab: ['throw'] }[t], an = cand && cand.find(has); if (an) return A(an, sp.anims[an].frames - 1);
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
  const o = { flash: e.flash > 0, tint: slowF() < 1 ? 'rgba(110,185,255,.42)' : null }; let rot = 0;
  if (e.dead) { const p = Math.min(1, e.deadT / .35); rot = -(e.face) * p * Math.PI / 2; o.rot = rot; o.alpha = e.deadT < .6 ? 1 : Math.max(0, 1 - (e.deadT - .6) / .5); }
  drawSpr(e.d.sprite, an, fi, e.x - cam.x, e.z - e.y, e.face < 0, o);
  if (!e.boss && !e.dead && e.hp < e.maxHp) { const bw = 34 * e.sf, x = e.x - cam.x - bw / 2, y = e.z - e.y - e.h * 1.28; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 1, y - 1, bw + 2, 5); ctx.fillStyle = '#b8283a'; ctx.fillRect(x, y, bw * e.hp / e.maxHp, 3); }
}
function dogDraw(d) {
  shadow(d.x, d.z, 13); const bt = SP.dog.anims.bite, biting = d.biteT != null && d.biteT < bt.frames / bt.fps;
  if (biting) drawSpr('dog', 'bite', Math.min(bt.frames - 1, Math.floor(d.biteT * bt.fps)), d.x - cam.x, d.z, d.bface < 0, { scale: 1.1 });   // lunges and snaps at the enemy it hit
  else drawSpr('dog', 'run', frameAt('dog', 'run', d.t), d.x - cam.x, d.z, d.face < 0, { scale: 1.1 });
}
function shotDraw(s) {
  const x = s.x - cam.x, y = s.z - s.y;
  if (s.type === 'bolt') {   // energy bolt: fades away over the last third of its range
    const al = clamp((s.maxD - s.dist) / (s.maxD * .3), 0, 1); ctx.fillStyle = 'rgba(0,0,0,' + .22 * al + ')'; ctx.beginPath(); ctx.ellipse(x, s.z, 8, 3, 0, 0, 7); ctx.fill();
    drawSpr('bolt', 'fly', frameAt('bolt', 'fly', s.t), x, y, s.vx < 0, { scale: 1.1, alpha: al }); return;
  }
  if (s.type === 'fireball_big') {
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, s.z, 30, 9, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 6, x, y, 110); g.addColorStop(0, 'rgba(255,150,50,.35)'); g.addColorStop(1, 'rgba(255,90,20,0)'); ctx.fillStyle = g; ctx.fillRect(x - 110, y - 110, 220, 220); ctx.restore();
    drawSpr('fireball_big', 'fly', frameAt('fireball_big', 'fly', s.t), x, y, s.vx < 0, { scale: 1.9 }); return;
  } ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, s.z, 8, 3, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(x, y); ctx.scale(sgn(s.vx), 1); ctx.rotate(Math.atan2(-s.vy, Math.abs(s.vx))); const sp = SP[s.type], k = s.type === 'arrow' ? 1.1 : 1.3;
  ctx.drawImage(img[s.type], 0, 0, sp.fw * (sp.res || 1), sp.fh * (sp.res || 1), -sp.ax * k, -sp.ay * k, sp.fw * k, sp.fh * k); ctx.restore();
}
function eshotDraw(s) {
  const x = s.x - cam.x, y = s.z - s.y; ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, s.z, 9, 3, 0, 0, 7); ctx.fill();
  if (s.kind === 'orb') drawSpr('particle', 'fly', frameAt('particle', 'fly', s.t), x, y + 16, false, { scale: 1.5 });
  else if (s.kind === 'fire') drawSpr('fireball', 'fly', frameAt('fireball', 'fly', s.t), x, y, s.vx < 0, { scale: 1.5 });
  else if (s.kind === 'rock') drawSpr('rock', 'fly', 0, x, y, false, { scale: 1.7, rot: s.t * 9 });
  else if (s.kind === 'arrow') { ctx.save(); ctx.translate(x, y); ctx.scale(sgn(s.vx), 1); ctx.rotate(Math.atan2(-s.vy, Math.abs(s.vx))); const sp = SP.arrow; ctx.drawImage(img.arrow, 0, 0, sp.fw * (sp.res || 1), sp.fh * (sp.res || 1), -sp.ax * 1.1, -sp.ay * 1.1, sp.fw * 1.1, sp.fh * 1.1); ctx.restore(); }
  else if (s.kind === 'bandage') drawSpr('bandage', 'fly', 0, x, y, false, { scale: 1.5 });
}
function dropDraw(d) {
  if (d.life - d.t < 4 && Math.floor(d.t * 8) % 2) return;
  const bob = Math.abs(Math.sin(d.t * 4)) * 4, n = d.kind === 'heart' ? 'heart' : d.kind === 'mana' ? 'mana' : 'ammo'; shadow(d.x, d.z, 11);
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
  const a = SP[f.kind].anims.fx, fr = Math.min(a.frames - 1, Math.floor(p * a.frames));
  drawSpr(f.kind, 'fx', fr, x, y, f.face < 0, { scale: (f.scale || 1) * (f.kind.indexOf('slash') === 0 ? 1.2 : 1.6), alpha: 1 - p * .3 });
}
// Spell sword swing: a crisp, tapered crescent swept from above Jones down to the ground in front of him (drawn as vector so it can be any size)
function drawArc(f, p, x, y) {
  const end = -80 + 160 * Math.min(1, p * 1.6), start = Math.max(-80, end - 110), steps = 22, R = f.R, Ry = f.Ry, wmax = Math.max(16, R * .11) * (p > .7 ? 1 - (p - .7) / .3 : 1), fa = p < .75 ? 1 : 1 - (p - .75) / .25;
  const layer = (sc, fill, blur) => {
    ctx.beginPath(); const o = [], inn = [];
    for (let k = 0; k <= steps; k++) { const t = k / steps, ang = (start + (end - start) * t) * Math.PI / 180, w = wmax * sc * Math.pow(Math.sin(Math.PI * Math.min(1, .12 + t * .88)), .8);
      o.push([Math.cos(ang) * (R + w * .5) * f.face, Math.sin(ang) * (Ry + w * .35)]); inn.push([Math.cos(ang) * (R - w * .5) * f.face, Math.sin(ang) * (Ry - w * .35)]); }
    ctx.moveTo(x + o[0][0], y + o[0][1]); o.forEach(q => ctx.lineTo(x + q[0], y + q[1])); inn.reverse().forEach(q => ctx.lineTo(x + q[0], y + q[1])); ctx.closePath();
    ctx.shadowColor = 'rgba(110,170,255,.9)'; ctx.shadowBlur = blur; ctx.fillStyle = fill; ctx.fill();
  };
  ctx.save(); ctx.globalAlpha = fa; layer(1.5, 'rgba(110,90,255,.35)', 24); layer(1.0, 'rgba(160,220,255,.85)', 10); layer(.5, 'rgba(255,255,255,.98)', 0); ctx.restore();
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
  if (P.ready) text((jn ? 'CAST READY  (L)' : 'SPECIAL READY  (L)'), 276, 64, 13, '#ffe27a'); else if (P.buff > 0) { bar(18, 70, 250, 5, P.buff / P.buffMax, jn ? '#7ab8ff' : '#e0a13a'); text(jn ? 'Spell sword' : P.id === 'john' ? 'Sword flurry' : 'Machine gun', 276, 64, 13, jn ? '#8fd0ff' : '#e0a13a'); }
  if (jn && P.chillT > 0) { bar(18, P.buff > 0 ? 80 : 70, 250, 5, P.chillT / P.chillMax, '#a8e0ff'); text('Blizzard', 276, P.buff > 0 ? 86 : 76, 13, '#a8e0ff'); }
  if (jn) {
    const sp = comboSpell(), seq = P.combo.slice(-2).map(k => k.type === 'M' ? 'Melee' : 'Ranged').join(' + ');
    text(sp ? seq + '  \u2192  ' + SPELL_NAMES[sp] + '  (press Cast)' : 'Combo: two attacks, then Cast', 18, 100, 13, sp ? SPELL_COLS[sp] : '#8c7f66');
    text('R+R Fireball  \u00B7  M+M Spell sword  \u00B7  R+M Earthquake  \u00B7  M+R Blizzard', 18, 116, 11, '#8c7f66', 'left', '600');
  } else { const inf = G.dev || (P.id === 'jane' && P.buff > 0); text((P.id === 'john' ? 'Arrows ' : 'Bullets ') + (inf ? '\u221E' : P.ammo + ' / ' + P.ammoMax), 18, 92, 13, !inf && P.ammo === 0 ? '#ff6a5a' : '#e8dfc6'); }
  if (G.dev) text('DEV MODE  \u00B7  P: skip wave', 18, H - 14, 14, '#ff6a5a');
  const st = S(), left = G.state === 'fight' && R ? (R.quota - R.spawned) + enemies.filter(e => !e.dead && !e.isBat && !e.boss).length : 0;
  text('Stage ' + (stageIdx + 1) + '  ·  Wave ' + Math.min(3, round + 1) + '/3', rx, 22, 15, '#e8dfc6', 'right');
  if (G.state === 'fight') text('Foes left ' + left, rx, 42, 13, '#c9bda0', 'right'); text('Kills ' + stats.kills, rx, 60, 13, '#c9bda0', 'right');
  const bs = enemies.find(e => e.boss && !e.dead);
  if (bs) { const bw = pt ? W - 40 : 340, x = (W - bw) / 2, y = pt ? H - 40 : 30; text(bs.d.title, W / 2, y - 7, 15, '#e8dfc6', 'center'); bar(x, y, bw, 12, bs.hp / bs.maxHp, '#7a1fa8'); }
  if (G.state === 'advance' && Math.floor(G.clock * 2.5) % 2) text('GO  >>>', W - 40, H / 2 - 30, 40, '#e0a13a', 'right');
}
function render() {
  ctx.save(); if (cam.shake > 0) ctx.translate(rnd(-cam.shake, cam.shake) * .5, rnd(-cam.shake, cam.shake) * .5);
  drawBG();
  if (G.state !== 'title') {
    const items = []; if (P) items.push({ z: P.z, f: playerDraw });
    enemies.forEach(e => items.push({ z: e.state === 'latch' ? P.z + 1 : e.z, f: () => enemyDraw(e) })); dogs.forEach(d => items.push({ z: d.z, f: () => dogDraw(d) }));
    shots.forEach(s => items.push({ z: s.z, f: () => shotDraw(s) })); eshots.forEach(s => items.push({ z: s.z, f: () => eshotDraw(s) }));
    drops.forEach(d => items.push({ z: d.z, f: () => dropDraw(d) })); items.sort((a, b) => a.z - b.z); items.forEach(i => i.f()); drawRopes(); fx.forEach(drawFx);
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
function escKey() { if (G.state === 'title') { if (G.screen !== 'title') showScreen('title'); } else togglePause(); }
function toMenu() {
  setPaused(false); AU.stopMusic(); G.state = 'title'; G.banner = null; stageIdx = 0; enemies = []; shots = []; eshots = []; fx = []; zones = []; dogs = []; drops = []; P = null; R = null;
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
  OPTSETS.forEach(bindOpts);
  $('pmResume').addEventListener('click', () => setPaused(false));
  $('pmSkip').addEventListener('click', () => { setPaused(false); devSkip(); });
  $('pmMenu').addEventListener('click', () => { if (!menuArm) { menuArm = true; $('pmMenu').textContent = 'Tap again to abandon this run'; } else toMenu(); });
  $('tPlay').addEventListener('click', () => { AU.resume(); showScreen('select'); });
  $('tOptions').addEventListener('click', () => { AU.resume(); showScreen('options'); });
  $('tSelBack').addEventListener('click', () => showScreen('title')); $('opBack').addEventListener('click', () => showScreen('title'));
}
function buildTitle() {
  const INFO = {
    john: ['Hunter and melee specialist. Sword in hand, bow on his back.', 'Melee: swing the sword<br>Ranged: arrow that arcs downward<br>Special: sword flurry, 5 cuts per swing for 10s'],
    jane: ['Cowboy and range specialist. Fast rifle, light on health.', 'Melee: rifle butt<br>Ranged: fast, straight bullets<br>Special: machine gun, triple fire rate, double damage and unlimited ammo for 10s'],
    jones: ['Wizard and magic user. Staff strikes, free energy bolts and four combo spells.', 'Melee: staff strike<br>Ranged: energy bolt, fades at half screen<br>Cast: 2 attacks, then Cast. R+R Fireball, M+M Spell sword, R+M Earthquake, M+R Blizzard']
  };
  const U = 10 / 64;   // design px -> cqw, so every fighter is drawn at the same scale on the cards
  $('cards').innerHTML = ['john', 'jane', 'jones'].map((id, i) => {
    const c = B.players[id], sp = SP[id], rows = Object.keys(sp.anims).length, cols = Math.max(...Object.values(sp.anims).map(a => a.frames));
    const stats = id === 'jones' ? `Health ${c.maxHp} · Melee ${c.melee.damage} · Ranged ${c.range.damage} · No ammo needed` : `Health ${c.maxHp} · Melee ${c.melee.damage} · Ranged ${c.range.damage} · Ammo ${c.ammo}`;
    return `<div class="card" tabindex="0" data-id="${id}"><div class="sprw"><div class="spr" data-cols="${cols}" data-fr="${sp.anims.stand.frames}" style="width:calc(${sp.fw * U}*var(--su));height:calc(${sp.fh * U}*var(--su));background-image:url(${sp.src});background-size:${cols * 100}% ${rows * 100}%"></div></div><div class="nm">${c.name} <span style="font-size:calc(1.4*var(--u));color:#8c7f66">key ${i + 1}</span></div><div class="ds">${INFO[id][0]}</div><div class="st">${stats}<br>${INFO[id][1]}</div></div>`;
  }).join('');
  $('cards').querySelectorAll('.card').forEach(c => c.addEventListener('click', () => startRun(c.dataset.id)));
  let f = 0; setInterval(() => { f++; $('cards').querySelectorAll('.spr').forEach(s => { const cols = +s.dataset.cols; s.style.backgroundPosition = ((f % +s.dataset.fr) * 100 / (cols - 1)) + '% 0%'; }); }, 200);
}
let last = 0;
function loop(ts) { const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; if (!G.paused) bgT += dt; update(dt); render(); syncTouchLayer(); requestAnimationFrame(loop); }
// On touch devices the on-screen controls must not sit on top of menus (title, pause, reward, finish), or they swallow the taps.
let menuUp = null;
function syncTouchLayer() {
  const m = G.paused || !['intro', 'fight', 'advance', 'dying', 'stagecard'].includes(G.state);
  if (m !== menuUp) { menuUp = m; document.body.classList.toggle('uimenu', m); if (m) { tch.ax = tch.az = 0; tch.melee = tch.range = false; } }
}
function init() {
  buildTitle(); bindTouch(); bindPause(); $('loading').classList.add('hidden');
  $('btnAgain').addEventListener('click', () => { $('finish').classList.add('hidden'); G.state = 'title'; stageIdx = 0; showScreen('select'); });
  $('btnMute').addEventListener('click', toggleMute); $('btnPause').addEventListener('click', togglePause);
  $('btnFs').addEventListener('click', () => { const d = document.documentElement; (d.requestFullscreen ? d.requestFullscreen() : Promise.reject()).then(() => { try { screen.orientation.lock('landscape'); } catch (e) {} }).catch(() => {}); });
  requestAnimationFrame(loop);
}
window.NB = { setDev(v) { G.dev = v; }, gotoStage(i) { stageIdx = i; resetStage(); }, get bgT() { return bgT; }, showScreen, get combo() { return P && P.combo; }, comboSpell, tryCast, notePress, get shots() { return shots; }, get fx() { return fx; }, dogBiting() { return dogs.some(d => d.biteT != null && d.biteT < .2); }, get drops() { return drops; }, startRun, update, render, pickReward, get G() { return G; }, get P() { return P; }, get enemies() { return enemies; }, get stats() { return stats; }, get stageIdx() { return stageIdx; }, get round() { return round; }, get cam() { return cam; }, get eshots() { return eshots; }, finish, killEnemy };
loadAssets(init);
})();
