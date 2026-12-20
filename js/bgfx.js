/* FIGHT OR FRIGHT - animated backgrounds.
   The three background PNG layers per stage (far / mid / ground) stay plain editable images; this file brings them to life
   with procedural effects drawn on top of / between them: twinkling stars, swaying trees, drifting mist, fireflies, blowing sand, embers ...
   Everything is deterministic (no stored state), so it costs very little. Turn it all off with BALANCE.background.animated = false.
   Hooks used by game.js:  BGFX.far(ctx, stage, cam, t)   after the far layer
                           BGFX.mid(ctx, stage, img, cam, t) draws the mid layer (some stages sway)  + extras on top of it
                           BGFX.ground(ctx, stage, cam, t)  after the ground layer
                           BGFX.front(ctx, stage, cam, t)   after characters (light particles in front of the action)      */
(function () {
'use strict';
const W = 960, H = 540, TAU = Math.PI * 2;
const CFG = () => (window.BALANCE && window.BALANCE.background) || {};
const mod = (a, n) => ((a % n) + n) % n;
const hash = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };   // stable pseudo-random 0..1
const FAR = () => (window.BALANCE.parallax || {}).far || .12, MID = () => (window.BALANCE.parallax || {}).mid || .5;

// ---- cached soft glow sprites (radial gradients) -------------------------------------------------------
const glowCache = {};
function glowSpr(rgb) {
  if (glowCache[rgb]) return glowCache[rgb];
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(.35, `rgba(${rgb},.45)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return glowCache[rgb] = c;
}
function glow(ctx, x, y, r, rgb, a) { ctx.globalAlpha = a; ctx.drawImage(glowSpr(rgb), x - r, y - r, r * 2, r * 2); }
function additive(ctx, fn) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; fn(); ctx.restore(); }

// ---- building blocks ----------------------------------------------------------------------------------
// twinkling stars (positions are fixed per stage; they follow the far layer's parallax)
function stars(ctx, cam, t, n, ymax, seed, rgb) {
  const f = FAR(); additive(ctx, () => {
    for (let i = 0; i < n; i++) {
      const x = mod(hash(i, seed) * W - cam.x * f, W), y = hash(i, seed + 1) * ymax, sp = 1.2 + hash(i, seed + 2) * 3, ph = hash(i, seed + 3) * TAU, big = hash(i, seed + 4) > .8;
      const a = Math.pow(Math.sin(t * sp + ph) * .5 + .5, 2) * (big ? 1 : .8); if (a < .05) continue;
      ctx.globalAlpha = a; ctx.fillStyle = `rgb(${rgb})`; ctx.fillRect(x, y, big ? 2 : 1, big ? 2 : 1);
      if (big && a > .5) { ctx.globalAlpha = a * .6; ctx.fillRect(x - 2, y + .5, 6, 1); ctx.fillRect(x + .5, y - 2, 1, 6); }
    }
  });
}
// big soft glow that breathes (moon, crater ...) placed in a layer's own coordinates; repeats with the 960px tiling
function pulse(ctx, cam, f, x, y, r, rgb, a0, a1, t, sp, ph) {
  const a = a0 + (a1 - a0) * (Math.sin(t * sp + (ph || 0)) * .5 + .5), bx = mod(x - cam.x * f, W);
  additive(ctx, () => { glow(ctx, bx, y, r, rgb, a); if (bx < r) glow(ctx, bx + W, y, r, rgb, a); if (bx > W - r) glow(ctx, bx - W, y, r, rgb, a); });
}
// drifting cloud / mist blobs (soft squashed ellipses); speed in px/s, parallax f
function drift(ctx, cam, t, o) {
  const FW = W + 400, rgb = o.rgb;
  for (let i = 0; i < o.n; i++) {
    const x = mod(hash(i, o.seed) * FW + t * o.speed - cam.x * o.f, FW) - 200, y = o.y0 + hash(i, o.seed + 1) * (o.y1 - o.y0), w = o.w * (.7 + hash(i, o.seed + 2) * .7), h = w * o.sq;
    ctx.save(); ctx.translate(x, y); ctx.scale(1, h / w); ctx.globalAlpha = o.a * (.6 + .4 * Math.sin(t * .3 + i)); ctx.drawImage(glowSpr(rgb), -w, -w, w * 2, w * 2); ctx.restore();
  }
}
// round particles floating about on a looping field (fireflies, wisps, spores, embers ...)
function floaters(ctx, cam, t, o) {
  const FW = W + 300; additive(ctx, () => {
    for (let i = 0; i < o.n; i++) {
      const bx = hash(i, o.seed) * FW, by = o.y0 + hash(i, o.seed + 1) * (o.y1 - o.y0), sp = .4 + hash(i, o.seed + 2), ph = hash(i, o.seed + 3) * TAU;
      let x = bx + (o.vx || 0) * t * (.6 + sp * .4) + Math.sin(t * .5 * sp + ph) * (o.wx == null ? 26 : o.wx) - cam.x * o.f, y = by + (o.vy || 0) * t * (.6 + sp * .4) + Math.cos(t * .7 * sp + ph) * (o.wy == null ? 12 : o.wy);
      x = mod(x, FW) - 150; if (o.vy) y = o.y0 + mod(y - o.y0, o.y1 - o.y0);
      const bl = o.blink ? Math.pow(Math.sin(t * o.blink * sp + ph) * .5 + .5, 1.5) : 1, al = o.a * bl * (o.vy ? clampf(Math.min(y - o.y0, o.y1 - y) / 40, 0, 1) : 1); if (al < .02) continue;
      glow(ctx, x, y, o.r * (.7 + sp * .3), o.rgb, al); ctx.globalAlpha = Math.min(1, al * 1.6); ctx.fillStyle = o.core || '#fff'; ctx.fillRect(x - .5, y - .5, o.r > 8 ? 2 : 1.5, o.r > 8 ? 2 : 1.5);
    }
  });
}
const clampf = (v, a, b) => v < a ? a : v > b ? b : v;
// a layer drawn in thin strips that lean in the wind: the higher up the picture, the more it moves (trunks sway, ground stays put)
function sway(ctx, im, cam, f, t, amp, spd, h) {
  const step = 4, base = -mod(cam.x * f, W), gust = Math.sin(t * .23) * .5 + Math.sin(t * .61 + 1) * .3;
  for (let sy = 0; sy < h; sy += step) {
    const hf = 1 - sy / h, dx = amp * Math.pow(hf, 1.6) * (Math.sin(t * spd + sy * .013) * .7 + Math.sin(t * spd * .47 + sy * .021 + 1.3) * .45 + gust * .8);
    for (let x = base - W; x < W; x += W) ctx.drawImage(im, 0, sy, W, step, Math.round(x + dx), sy, W, step);
  }
}
// heat haze: a horizontal band of a layer re-drawn with a travelling wobble
function haze(ctx, im, cam, f, t, y0, y1, amp, spd) {
  const step = 3, base = -mod(cam.x * f, W);
  for (let sy = y0; sy < y1; sy += step) {
    const k = (sy - y0) / (y1 - y0), dx = amp * k * Math.sin(t * spd + sy * .11);
    for (let x = base - W; x < W; x += W) ctx.drawImage(im, 0, sy, W, step, Math.round(x + dx), sy, W, step);
  }
}
// bat silhouettes crossing the sky
function bats(ctx, cam, t, n, y0, y1, rgb, seed) {
  ctx.fillStyle = rgb;
  for (let i = 0; i < n; i++) {
    const sp = 55 + hash(i, seed) * 50, per = (W + 200) / sp + 6 + hash(i, seed + 1) * 12, tt = mod(t + hash(i, seed + 2) * per, per), x = tt * sp - 100, dir = hash(i, seed + 5) > .5 ? 1 : -1;
    if (x > W + 100) continue; const px = dir > 0 ? x : W - x, y = y0 + hash(i, seed + 3) * (y1 - y0) + Math.sin(tt * 2 + i) * 14, fl = Math.sin(t * 14 + i * 2), s = .8 + hash(i, seed + 4) * .6;
    ctx.save(); ctx.translate(px - cam.x * .02, y); ctx.scale(s * dir, s); ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(7, -7 - fl * 6, 15, -2 - fl * 8); ctx.quadraticCurveTo(10, 1, 6, 1); ctx.quadraticCurveTo(3, 4, 0, 2);
    ctx.quadraticCurveTo(-3, 4, -6, 1); ctx.quadraticCurveTo(-10, 1, -15, -2 - fl * 8); ctx.quadraticCurveTo(-7, -7 - fl * 6, 0, 0); ctx.fill(); ctx.restore();
  }
}
// pairs of eyes that open and close in the dark
function eyes(ctx, cam, t, f, list, rgb) {
  additive(ctx, () => {
    list.forEach((e, i) => {
      const cyc = 7 + i * 1.7, ph = mod(t + i * 3.1, cyc) / cyc; if (ph > .5) return; const a = Math.sin(ph / .5 * Math.PI), x = mod(e[0] - cam.x * f, W);
      for (const off of [0, W]) { const xx = x - (off ? W : 0); glow(ctx, xx - 3, e[1], 5, rgb, a * .7); glow(ctx, xx + 3, e[1], 5, rgb, a * .7); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.fillRect(xx - 4, e[1] - .5, 2, 1.5); ctx.fillRect(xx + 2, e[1] - .5, 2, 1.5); }
    });
  });
}
// streaks of wind-blown dust / sand
function streaks(ctx, cam, t, o) {
  const FW = W + 500; ctx.save(); ctx.strokeStyle = `rgb(${o.rgb})`; ctx.lineCap = 'round';
  for (let i = 0; i < o.n; i++) {
    const sp = o.v * (.6 + hash(i, o.seed) * .8), L = o.len * (.5 + hash(i, o.seed + 1)), x = mod(hash(i, o.seed + 2) * FW + t * sp - cam.x * o.f, FW) - 250, y = o.y0 + hash(i, o.seed + 3) * (o.y1 - o.y0) + Math.sin(t * 1.3 + i) * 3;
    ctx.globalAlpha = o.a * (.4 + hash(i, o.seed + 4) * .6); ctx.lineWidth = 1 + (hash(i, o.seed + 5) > .8 ? 1 : 0); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + L, y + L * .04); ctx.stroke();
  } ctx.restore();
}

// ---- the five stages ----------------------------------------------------------------------------------
const STAGES = [
  { // 1 Gloomy Grave: twinkling stars, breathing moon, passing clouds, swaying dead trees, wisps, mist, bats
    far(ctx, cam, t) {
      stars(ctx, cam, t, 70, 190, 11, '220,225,255'); pulse(ctx, cam, FAR(), 740, 82, 120, '200,205,255', .10, .26, t, .6);
      drift(ctx, cam, t, { n: 7, seed: 5, y0: 40, y1: 150, w: 120, sq: .2, speed: 7, f: FAR(), rgb: '34,22,58', a: .55 });
      bats(ctx, cam, t, 3, 40, 150, 'rgba(10,6,18,.9)', 21);
    },
    mid(ctx, im, cam, t) { sway(ctx, im, cam, MID(), t, 3.4, 1.1, 300); },
    midfx(ctx, cam, t) {
      floaters(ctx, cam, t, { n: 9, seed: 31, y0: 205, y1: 290, f: MID(), rgb: '130,255,215', core: '#e8fff6', r: 15, a: .55, wx: 40, wy: 16, blink: 1.2, vx: 6 });
      drift(ctx, cam, t, { n: 6, seed: 8, y0: 262, y1: 296, w: 150, sq: .16, speed: 14, f: MID() * .9, rgb: '175,175,215', a: .20 });
    },
    ground(ctx, cam, t) { drift(ctx, cam, t, { n: 5, seed: 18, y0: 306, y1: 380, w: 190, sq: .14, speed: 20, f: .9, rgb: '150,150,190', a: .09 }); }
  },
  { // 2 Dread Desert: stars, breathing moon, heat shimmer, wind-blown sand, dust clouds, tumbleweed
    far(ctx, cam, t, im) {
      stars(ctx, cam, t, 55, 130, 12, '255,230,205'); pulse(ctx, cam, FAR(), 200, 132, 160, '255,205,165', .08, .2, t, .5);
      if (im) haze(ctx, im, cam, FAR(), t, 200, 300, 1.6, 2.4);
      drift(ctx, cam, t, { n: 5, seed: 6, y0: 60, y1: 150, w: 130, sq: .17, speed: 10, f: FAR(), rgb: '90,50,70', a: .35 });
    },
    mid(ctx, im, cam, t) { sway(ctx, im, cam, MID(), t, .9, 1.5, 300); },
    midfx(ctx, cam, t) { drift(ctx, cam, t, { n: 7, seed: 9, y0: 255, y1: 300, w: 170, sq: .2, speed: 60, f: MID() * .9, rgb: '225,165,130', a: .17 }); streaks(ctx, cam, t, { n: 26, seed: 3, y0: 200, y1: 300, v: 330, len: 50, f: MID(), rgb: '240,200,150', a: .22 }); },
    ground(ctx, cam, t) {
      streaks(ctx, cam, t, { n: 46, seed: 4, y0: 304, y1: 540, v: 420, len: 70, f: .95, rgb: '236,196,146', a: .22 });
      const FW = 2300, wx = mod(t * 85 + 400, FW) - 150 + cam.x * 0, x = mod(wx - cam.x, FW) - 150, y = 430 + Math.sin(t * 2.1) * 3, r = 15, rot = t * 5.5;   // tumbleweed
      if (x > -40 && x < W + 40) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y + r + 2, r * .9, 4, 0, 0, TAU); ctx.fill(); ctx.save(); ctx.translate(x, y - Math.abs(Math.sin(t * 2.1)) * 6); ctx.rotate(rot); ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 1.4;
        for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; ctx.beginPath(); ctx.arc(0, 0, r * (.55 + (k % 3) * .22), a, a + 2.2); ctx.stroke(); } ctx.strokeStyle = '#a07c4a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.restore(); }
    },
    front(ctx, cam, t) { streaks(ctx, cam, t, { n: 12, seed: 7, y0: 330, y1: 540, v: 640, len: 130, f: 1.2, rgb: '246,214,170', a: .12 }); }
  },
  { // 3 Fright Forest: swaying trunks and canopy, pulsing light shafts, fireflies, drifting fog, falling leaves, watching eyes
    far(ctx, cam, t) {
      const f = FAR(); additive(ctx, () => [60, 330, 600, 820].forEach((x, i) => { const bx = mod(x - cam.x * f, W); for (const o of [0, -W]) { ctx.globalAlpha = .035 + .05 * (Math.sin(t * .5 + i * 1.7) * .5 + .5); ctx.fillStyle = 'rgb(190,235,215)';
        ctx.beginPath(); ctx.moveTo(bx + o, 0); ctx.lineTo(bx + o + 46, 0); ctx.lineTo(bx + o + 150, 300); ctx.lineTo(bx + o + 50, 300); ctx.fill(); } }));
      drift(ctx, cam, t, { n: 6, seed: 7, y0: 200, y1: 290, w: 170, sq: .16, speed: 9, f: FAR(), rgb: '150,205,185', a: .13 });
      eyes(ctx, cam, t, FAR(), [[130, 190], [420, 215], [700, 175], [880, 235]], '255,210,90');
    },
    mid(ctx, im, cam, t) { sway(ctx, im, cam, MID(), t, 4.6, .9, 300); },
    midfx(ctx, cam, t) {
      floaters(ctx, cam, t, { n: 22, seed: 41, y0: 90, y1: 280, f: MID(), rgb: '190,255,140', core: '#f4ffd8', r: 12, a: .6, wx: 50, wy: 24, blink: 1.6, vx: 4 });
      eyes(ctx, cam, t + 3, MID(), [[200, 205], [610, 235], [790, 190]], '255,90,60');
      drift(ctx, cam, t, { n: 6, seed: 12, y0: 250, y1: 296, w: 160, sq: .16, speed: 12, f: MID() * .9, rgb: '140,190,170', a: .17 });
    },
    ground(ctx, cam, t) { drift(ctx, cam, t, { n: 5, seed: 19, y0: 310, y1: 400, w: 200, sq: .13, speed: 16, f: .9, rgb: '130,175,150', a: .1 }); },
    front(ctx, cam, t) {   // falling leaves
      ctx.save();
      for (let i = 0; i < 26; i++) {
        const sp = 40 + hash(i, 2) * 50, x = mod(hash(i, 1) * (W + 200) + Math.sin(t * .8 + i) * 40 - t * 14 - cam.x * (.6 + hash(i, 5) * .4), W + 200) - 100, y = mod(hash(i, 3) * (H + 40) + t * sp, H + 40) - 20, rot = t * (1 + hash(i, 4) * 2) + i, s = 2 + hash(i, 6) * 2.2;
        ctx.globalAlpha = .75; ctx.fillStyle = ['#7a5a1e', '#9a4a1c', '#5a7a2a', '#a87a22'][i % 4]; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, Math.abs(Math.cos(t * 2 + i)) * .8 + .2); ctx.beginPath(); ctx.ellipse(0, 0, s * 1.5, s * .8, 0, 0, TAU); ctx.fill(); ctx.restore();
      } ctx.restore();
    }
  },
  { // 4 Creepy Cavern: pulsing crystals, drifting spores, dripping dust, mist, bats, watching eyes
    far(ctx, cam, t) {
      eyes(ctx, cam, t, FAR(), [[100, 150], [340, 185], [610, 140], [860, 200]], '255,60,90');
      drift(ctx, cam, t, { n: 7, seed: 14, y0: 190, y1: 290, w: 170, sq: .17, speed: 8, f: FAR(), rgb: '150,100,175', a: .14 });
      bats(ctx, cam, t, 3, 60, 170, 'rgba(8,4,12,.85)', 33);
    },
    midfx(ctx, cam, t) {
      [120, 400, 710, 880].forEach((x, i) => pulse(ctx, cam, MID(), x, 252, 78, '255,60,120', .12, .42, t, 1.3 + i * .22, i * 1.9));
      floaters(ctx, cam, t, { n: 24, seed: 51, y0: 120, y1: 300, f: MID(), rgb: '255,110,170', core: '#ffe4ef', r: 10, a: .5, wx: 30, wy: 10, blink: 1.0, vy: -9 });
      drift(ctx, cam, t, { n: 6, seed: 15, y0: 262, y1: 298, w: 160, sq: .15, speed: 10, f: MID() * .9, rgb: '175,120,195', a: .16 });
    },
    ground(ctx, cam, t) { drift(ctx, cam, t, { n: 5, seed: 20, y0: 310, y1: 400, w: 200, sq: .13, speed: 12, f: .9, rgb: '165,115,185', a: .08 }); },
    front(ctx, cam, t) {   // dust and grit trickling down from the roof
      ctx.save(); ctx.fillStyle = '#b8a0c0';
      for (let i = 0; i < 18; i++) { const x = mod(hash(i, 8) * (W + 100) - cam.x * .8 + Math.sin(t + i) * 4, W + 100) - 50, y = mod(hash(i, 9) * H + t * (50 + hash(i, 10) * 70), H), s = 1 + hash(i, 11); ctx.globalAlpha = .35 * Math.min(1, y / 60); ctx.fillRect(x, y, s, s * 1.6); }
      ctx.restore();
    }
  },
  { // 5 Demon's Inferno: flickering lava glow, breathing craters, smoke, heat haze, rising embers, falling ash, bubbling ground
    far(ctx, cam, t, im) {
      if (im) haze(ctx, im, cam, FAR(), t, 120, 300, 2.2, 3.2);
      const fl = .5 + Math.sin(t * 1.9) * .2 + Math.sin(t * 5.3) * .15 + Math.sin(t * 11) * .08;
      additive(ctx, () => { const g = ctx.createLinearGradient(0, 120, 0, 300); g.addColorStop(0, 'rgba(255,70,10,0)'); g.addColorStop(1, `rgba(255,90,20,${.12 + fl * .16})`); ctx.fillStyle = g; ctx.fillRect(0, 120, W, 180); });
      [[200, 130], [520, 170], [790, 110]].forEach(([x, y], i) => pulse(ctx, cam, FAR(), x, y, 90, '255,150,40', .2, .65, t, 2.2 + i * .7, i * 2));
      drift(ctx, cam, t, { n: 9, seed: 16, y0: 20, y1: 120, w: 130, sq: .2, speed: 12, f: FAR(), rgb: '24,8,12', a: .5 });
      stars(ctx, cam, t, 40, 190, 13, '255,190,110');
      if (mod(t, 11) < .35) { additive(ctx, () => { ctx.globalAlpha = (1 - mod(t, 11) / .35) * .12 * (Math.sin(t * 60) * .5 + .5 + .4); ctx.fillStyle = '#ff8a50'; ctx.fillRect(0, 0, W, 300); }); }   // distant flash
    },
    midfx(ctx, cam, t) {
      floaters(ctx, cam, t, { n: 40, seed: 61, y0: 60, y1: 300, f: MID(), rgb: '255,150,50', core: '#ffe9a0', r: 9, a: .7, wx: 22, wy: 0, blink: 3, vy: -34, vx: 10 });
      drift(ctx, cam, t, { n: 6, seed: 17, y0: 255, y1: 300, w: 150, sq: .17, speed: 9, f: MID() * .9, rgb: '255,110,40', a: .12 });
    },
    ground(ctx, cam, t) {
      additive(ctx, () => {   // glints and bubbling pops on the lava ground
        for (let i = 0; i < 38; i++) {
          const x = mod(hash(i, 70) * (W + 200) - cam.x, W + 200) - 100, y = 308 + hash(i, 71) * 220, ph = mod(t * (.5 + hash(i, 72) * .8) + hash(i, 73) * 5, 3);
          if (ph < 1.4) { const k = ph / 1.4; ctx.globalAlpha = (1 - k) * .55; ctx.strokeStyle = 'rgb(255,160,60)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y, 3 + k * 13, (3 + k * 13) * .35, 0, 0, TAU); ctx.stroke(); glow(ctx, x, y, 10, '255,120,30', (1 - k) * .5); }
        }
      });
    },
    front(ctx, cam, t) {
      floaters(ctx, cam, t, { n: 24, seed: 81, y0: 0, y1: H, f: 1.15, rgb: '255,170,60', core: '#fff0b0', r: 7, a: .55, wx: 20, wy: 0, blink: 4, vy: -48, vx: 18 });
      ctx.save(); ctx.fillStyle = '#6a5a5a';
      for (let i = 0; i < 22; i++) { const x = mod(hash(i, 90) * (W + 200) + Math.sin(t * .7 + i) * 30 - t * 10 - cam.x * .9, W + 200) - 100, y = mod(hash(i, 91) * H + t * (28 + hash(i, 92) * 30), H); ctx.globalAlpha = .4; ctx.fillRect(x, y, 2, 2); }
      ctx.restore();
    }
  }
];

window.BGFX = {
  on() { const c = CFG(); return c.animated !== false; },
  far(ctx, stage, cam, t, im) { if (!this.on()) return; const s = STAGES[stage]; if (s && s.far) { ctx.save(); s.far(ctx, cam, t, im); ctx.restore(); } },
  mid(ctx, stage, im, cam, t) {   // returns after drawing the mid layer itself (swaying where the stage wants it) and its extras
    const s = STAGES[stage], on = this.on();
    if (on && s && s.mid) { ctx.save(); s.mid(ctx, im, cam, t); ctx.restore(); }
    else { const base = -mod(cam.x * MID(), W); for (let x = base; x < W; x += W) ctx.drawImage(im, Math.round(x), 0); }
    if (on && s && s.midfx) { ctx.save(); s.midfx(ctx, cam, t); ctx.restore(); }
  },
  ground(ctx, stage, cam, t) { if (!this.on()) return; const s = STAGES[stage]; if (s && s.ground) { ctx.save(); s.ground(ctx, cam, t); ctx.restore(); } },
  front(ctx, stage, cam, t) { if (!this.on()) return; const s = STAGES[stage]; if (s && s.front) { ctx.save(); s.front(ctx, cam, t); ctx.restore(); } }
};
})();
