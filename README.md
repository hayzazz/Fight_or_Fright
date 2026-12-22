# Fight or Fright

A horror side-scrolling beat-em-up. 5 stages, 3 waves each, a boss at the end of every stage.

## Run it

Open `index.html` in a desktop browser. No server or install needed.

To play on a phone, put the whole folder on any static host (GitHub Pages, Netlify, itch.io), or run
`python3 -m http.server 8000` in this folder and open `http://<your-computer-ip>:8000` on the phone.
Hold the phone sideways. The first tap starts the audio.

## Controls

| Action | Keyboard | Phone (landscape) |
|---|---|---|
| Move (X and depth) | Arrows or WASD | Joystick, drag anywhere on the left |
| Jump | Space | JUMP |
| Melee (tap 3 times = 3-hit combo, on the ground) | J | MELEE |
| Ranged (uses ammo; Jaggy: Command) | K | RANGED (COMMAND for Jaggy) |
| **Jump attack** | Press Melee or Ranged while in the air | same |
| **Combination attack** | J + K together while standing or walking (5 s cooldown; John 3 s, Jane none but 10 ammo) | MELEE + RANGED together (two thumbs) |
| Special (when the blue bar is full) | L (or C) | SPECIAL (CAST for Jones) |
| Pause menu | Esc (or P outside Developer mode) | Pause button, top right |
| Mute | M | Sound button, top right |

The main menu has **Play Game** (opens fighter select: press 1 for John, 2 for Jane, 3 for Jones, 4 for Jaggy, 5 for Jragon, or click a card), **Test Mode** (see below) and **Options** (sound, music and Developer mode, the same settings as the pause menu). Esc goes back. On reward screens, press 1, 2 or 3.

## Stages

1. Gloomy Grave  2. Dread Desert  3. Fright Forest  4. Creepy Cavern  5. Demon's Inferno

After each boss perk the screen fades to black, shows the next stage's name, then fades in.

## Jones the wizard

Jones is the third fighter: 125 health, no ammo ever. Melee is a staff strike (12 damage, like Jane's rifle butt). Ranged is an energy bolt (5 damage) that flies straight and fades out after 480 px, about half the screen.
His special is **Cast**. First press two attack buttons within 1 second of each other (M = melee, R = ranged), then press Cast within 1 second of the second press. The Special bar must be full, like every other special. The HUD shows the combo you have buffered and the spell it will cast.

| Combo | Spell | Effect |
|---|---|---|
| R + R + Cast | Fireball | A large fireball (100 damage, scaled by ranged upgrades) that passes through every enemy |
| M + M + Cast | Spell sword | 10 s: staff becomes a sword. Melee damage x3, reach x3, area (depth) x3, swing speed x2. The Special bar does not charge during it |
| R + M + Cast | Earthquake | Every enemy on screen takes 75% of its max health (bosses 20%) and is knocked back (bosses half as far) |
| M + R + Cast | Blizzard | 10 s: all enemy movement speed halved, and every second each enemy loses 5% of its max health (bosses 2%), so 50% / 20% over the full 10 s. Applies to enemies that spawn during it too (they turn blue) |

All spell numbers are under `players.jones.spells` in `balance.js`. In Developer mode casts are free and always ready, but you still need the combo.

## Jaggy

Rough, ragged and clawed: **120 health, the fastest runner (195), melee only**. He starts every run with one dog companion.

- **Melee:** a fast double claw rake, 18 damage every 0.28 s (John: 20 every 0.42 s).
- **Ranged button = Command:** every dog on the map leaps to the enemy closest to Jaggy, bites it **once**, then returns to Jaggy and carries on as normal (if the target dies on the way they pick the next closest). 2 second cooldown (shown in the HUD). **In Werewolf mode the cooldown is halved to 1 second** (`command.wwCooldownMult`). Alpha Bond still stacks with it.
- **Special = Werewolf (15 s):** he turns into a werewolf with +50% max HP (added on top of his current HP; when it wears off max HP drops back and current HP is only capped, never reduced further), 30% faster, 20% higher jumps, 50% faster attacks and double claw damage. The bar does not charge while transformed.
- **Blood bags:** the ammo-bag drop becomes a blood bag that adds 5% to the Special bar.
- **Command:** after biting, the dog now walks back to him at a normal pace (`dogs.returnSpeed`, 120 px/s) and rejoins the orbit where it meets him. His melee slash is the orange-red claw arc.

All numbers: `players.jaggy` in `balance.js`.

## Jragon (v12)

A bulky, red-skinned demon in rags with a big axe: **260 health, slow (108 speed), no ammo, melee and ranged both hit hard**. His sprite sheet (`sprites/jragon.png`) is brand new; the old dragon art is now `sprites/dragon_boss.png` and is used only by the Stage 5 boss.

- **Melee:** axe, 40 damage every 0.64 s; the 3-hit combo (down, up, heavy overhead finisher with a lunge, ground shake and debris) uses the same chain numbers as everyone else.
- **Ranged:** a **slow fireball** (250 px/s, 45 damage) that explodes on the first enemy it touches. No ammo.
- **Jump melee:** the axe swung down in an arc (1.5x melee). **Jump ranged:** a fireball thrown diagonally to the ground (explodes where it lands).
- **Combo (Melee + Ranged):** **flamethrower**, up to 3 s, 30 damage per second (scales with Special), hits everything inside the flame; **move to stop it early**. 6 s cooldown.
- **Special: axe slam.** Instant. A flaming pillar rises under **every living enemy on the map** 0.45 s later, 140 damage each (scales with Special), and stuns non-bosses. A boss loses at most 20% of its max health per pillar. It does not charge the Special bar.

All numbers: `players.jragon` in `balance.js` (`melee`, `range`, `special`, `jumpMelee`, `jumpRange`, `combo`).

## Test Mode (v12)

Main menu > **Test Mode** > pick a fighter. You land in a single-screen test room with no waves and no game over. Press **T** (or the flask button on phones) to open the test menu:

- **Cheats:** unlimited health, unlimited Special bar, unlimited ammo, summon zombies (they keep walking in from both sides until you switch it off; **Spawn 1** and **Clear all** buttons).
- **Major perks:** switch any of the 8 major perks and the 3 wings on or off (including their overlays).

The zombie numbers (`zombieHp` 100, `maxZombies` 6, `interval` 1.2 s) are `global.test` in `balance.js`. Unlimited health still lets knockdowns happen, and dying just respawns you.

## Special mode and knockdowns (v12)

While a timed Special form is active (John's flurry, Jane's machine gun, Jaggy's werewolf, Jones' spell sword) the fighter **cannot be knocked down**, by damage or by the Stage 3 boss's howl. Jones' Blizzard and Jragon's instant slam are not timed forms.

## Jump attacks and combination attacks (v9)

**Jump attack:** press Melee or Ranged while airborne. **Combination attack:** press Melee and Ranged at the same time on the ground (a few frames apart is fine, see `global.combo.window`). It has a 5 second cooldown (`global.combo.cooldown`, shown in the HUD; Developer mode has none). All numbers are in the "JUMP ATTACKS and COMBINATION ATTACKS" block at the bottom of `js/balance.js`.

| | Melee jump attack | Ranged jump attack | Combination attack |
|---|---|---|---|
| John | **Dive:** drops straight down onto the enemies below him, 3x melee damage to everything under the falling blade plus a small burst where he lands | One arrow flying down and forward, normal arrow damage, 1 ammo | One 360 degree sword swing hitting everything around him for 2x melee damage, **3 s cooldown** (`cooldown` in his `combo`) |
| Jane | Rifle swung in a downward arc, 1.5x melee | Grenade dropped to the ground, 30 damage in a radius, bursts on landing or on the first enemy. **Costs 10 ammo** | Grenade lobbed forward on a gravity arc, 40 damage in a radius, bursts on the first enemy or the ground. **Costs 10 ammo, no cooldown** |
| Jones | Staff arc below him, 1.5x melee | Three energy bolts fanned downward, normal bolt damage each | Staff slam, then blue lightning for 0.5 s (5 hits of 10) to everything within 180 px |
| Jaggy | Claw arc below him, 1.5x melee | Command (same as on the ground) | Howl: pushes everything within 230 px back (bosses less) and does 8 damage |

Jane's grenades need 10 ammo (`ammoCost`); with less the attack simply does not happen (the combo falls back to a normal attack, the HUD says what is needed). Her Machine Gun special (unlimited ammo) and Developer mode make them free.

Grenades and fireball splashes never hurt the player. The combo and jump attacks also benefit from the melee / ranged upgrades, and Jones' two simultaneous presses are not counted as a spell combo.

## 3-hit melee combo (v10)

Tap Melee up to three times in a row while standing or walking (not in the air). Press the next one while a swing is still going or within `window` seconds after it and the chain continues; a tap during a swing is remembered, so it flows. Hit 1 is the normal swing (down), hit 2 is a slightly different swing (an upward sweep, a claw uppercut) and hit 3 is a heavy finisher with a bigger lunge, bigger shake and much more knockback. After hit 3, or after the window runs out, it starts over at hit 1. Holding the button keeps chaining.

The numbers are `global.chain` in `js/balance.js` (multipliers on each fighter's own melee numbers): `window` 0.45 s, `buffer` 0.28 s, and per hit `dur` (swing time), `dmg`, `reach`, `depth`, `kb`, `hitAt` and `lunge`. Defaults: hit 1 = 1.15x reach, hit 2 = 1x damage, 1.25x reach, 0.95x time; hit 3 = 2x damage, 1.55x reach, 1.25x depth, 2.4x knockback, 1.55x swing time, +22 px lunge. Special modifiers (John's flurry, Jones' spell sword, Jaggy's werewolf form) apply to every hit. Each fighter has the animation rows `melee`, `melee2`, `melee3` (and `_sw` / `_ww` versions for the spell sword and werewolf).

## Perks (v11)

The old boons/gifts are gone. **After every wave you pick a perk** (`perks` and `perkNums` in `balance.js`):

- **Wave 1 and 2:** one of 4 **minor** perks. Picking the same one again stacks additively.
  - Vitality: max health +10% and heal for the same amount
  - Weapons Training: melee damage +25%
  - Sharpened Skills: Range and Special damage +20% (for Jaggy it is **Pack Training**: pet damage +20%, which also boosts his Special damage)
  - Lasting Power: Special duration +2 s
- **Wave 3 (boss):** one of 3 random **major** perks from the pool of 9 (v13 adds **Animal Companion**, a dog that follows you and bites). A major perk you own is never offered again in that run. In **Developer mode** every perk still available (all 9 plus the 3 wings) is offered.
- **Jaggy and the Animal Companion (v13):** Jaggy is *always* offered Animal Companion as an extra 4th choice after every boss (also the Stage 4 wings offer), and it **stacks**: every pick adds one more dog.
- **Stage 4 boss:** the three **wings** instead (Demon, Angel, Celestial). Beating the **Stage 5** boss ends the game, so no perk is offered there.

Major perks (each draws an overlay on the fighter): **Boots of Speed** (+25% speed, enemies close behind are slowed 50% for 1 s; wind trails), **Flamewalker** (embers that burn for 5 s, 10 damage/s, scales with Special), **Featherweight** (double jump, the second jump puffs a cloud that shoves enemies below away; puffs from the back of the feet), **Thunder Dashers** (hold jump for 0.25 s to dash about a third of the screen, a lightning bolt between start and end paralyses non-boss enemies for 0.5 s and deals 10 damage, scales with Special; 2 s cooldown; a quick tap still jumps; sparks at the feet), **Coat of Cure** (2% max health per second; green glow), **Demon's Fury** (10 damage/s around you, scales with Special; ring of flames shows the area), **Spirit Guard** (-20% damage taken; two shields), **Thorns Aura** (enemies that hurt you take half of that damage back; floating thorns). **Demon Wings** (+50% all damage dealt), **Angel Wings** (-50% damage taken), **Celestial Wings** (Special bar regenerates 5% per second) are drawn as animated wings on the back with a coloured aura. Owned perks show as icons at the bottom left of the screen.

**Damage categories:** Melee scales with Weapons Training. Range scales with Sharpened Skills. Special = Jones' Fireball spell and combo, Jaggy's combo, and the Special-scaled perks. **Combination attacks:** John = Melee, Jane = Range, Jaggy = Special, Jones = Special, Jragon = Special (flamethrower). Jragon's fireball is Range, his axe Melee and his pillars Special. Jones' Earthquake and Blizzard are percentages of enemy health and are not changed by damage perks.

## What's new in v18 (combat overhaul)
- **Enemy swings:** touching an enemy never hurts. Zombies, mummies, cronenbergs, thralls, vampires, werewolves, skeletons and their bosses wind up and swing; only the area the arm sweeps does damage. Settings: `swing` per enemy, and `global.enemySwingDamage` for all of them.
- **Flyers:** bats and imps circle at 96-120 px (each at its own height, with a shadow on the floor), screech, dive and climb away. Ground attacks only reach them during a dive. Settings: `global.flyers`.
- **Jump attacks:** John slashes upward on the way up and dives on the way down. All jump shots fly flat, level with the nearest flyer ahead.
- **Hits:** the player is pushed 28 px and is safe for 0.5 s (`global.hurtKnockback`, `global.hurtIframes`).
- **Hit boxes** are measured from the 3D models and stored in `sprites/layouts.js` (`body` and `hit`). Developer mode: press H to see them.
- **Art:** new hand-keyed attacks (`tools/r3d/attacks.py`) with swing trails traced from the real weapon path; Jragon breathes fire on all fours; raised arms no longer vanish behind heads and beards (`tools/r3d/audit.py` checks this); wings, projectiles, pickups and effects are sprites from `tools/r3d/fx3d.py`.
- Re-render: `python3 tools/r3d/build3d.py [names]`, `python3 tools/r3d/fx3d.py [names]`, then `python3 tools/generate_sprites.py`.

## What's new in v17 (3D-modelled characters)
- Every character, enemy and boss (plus the dog, bat, cronenberg and dragon) is now a 3D model that is posed, lit and rendered, then turned into pixel sprites with the black outline and a limited palette. The game still only loads the PNG sheets in `sprites/`; nothing 3D runs in the browser.
- The tools live in `tools/r3d/`: `styles.py` = colours, proportions and outfits; `heads.py`, `outfits.py` = the parts; `moves.py` = poses; `creatures.py` = the non-humanoids; `core.py` + `sdf.c` = the renderer.
- Re-render: `python3 tools/r3d/build3d.py [names]`, then `python3 tools/generate_sprites.py`. This needs Python with numpy and Pillow, plus gcc. Regenerating overwrites hand edits to the PNGs.
- Attack timing, hit boxes and balance are unchanged. John's combo is now a true 360 degree spin.

## What's new in v16 batch 3 (heads, eyes, hands)
- Heads are slightly oval (narrower and taller, with hair, hats and faces squeezed with them): `HEAD_XS` / `HEAD_YS` in `tools/cb.py`.
- Player eyes are a single coloured oval with a white dot in the middle (colour = `iris` in the character style in `tools/v16.py`).
- Hands differ by perspective: the near hand shows the back of the hand (smooth, knuckles, tendons); the far hand, which holds the weapon, shows the fingers (`hand_(..., back=True)`).

## What's new in v16 batch 2 (enemies and bosses on the new rig)
- All regular enemies and the four boss humanoids (zombie, pharaoh, werewolf, vampire) are rebuilt with the same chibi rig as the heroes (`tools/cb.py`, designs in `tools/v16e.py`): two arms, the weapon (sword, bow, sceptre, trident, rock) always in the far hand, the near hand counter-swings, 2x pixel density, same animation names and frame counts.
- New heads/props in the rig: mummy wraps, pharaoh headdress, slick vampire hair + high collar, skull, imp/demon ears, wings, spade tails, staff, trident, rock, bandage strand.
- Layouts have an optional `sf` (size factor) so hit-boxes, shadows and HP bars keep their old scale; `game.js` reads `sp.sf`.
- Not rebuilt (not humanoid): bat, dog, cronenberg and the Stage 5 dragon boss keep their 2x-density art.

## What's new in v16 (arms + double resolution)

* **Twice the pixel detail.** Every sprite sheet is now drawn at 1.5 sheet pixels per game unit (was 0.75), so one sprite pixel is ONE screen pixel and characters keep exactly their old size on screen.
  `tools/npen.py` `NS = 1.5`, `tools/pixelize.py` `PIXEL_SCALE = 1.5`; the chibi rig draws with `SC = 2` (`tools/v16.py`). Thin detail lines stay 1 pixel wide, the silhouette gets a bold 2 px black outline.
* **Arms rebuilt (heroes, `tools/cb.py`).** Two arms. The FAR arm (screen right, drawn behind the torso, slightly darker) always carries the weapon. The NEAR arm is drawn in front of the body: it swings
  against the stride, hangs relaxed when standing, and for two-handed weapons (Jane's rifle, Jones's staff, Jragon's axe, John's bow) it takes a second grip on the weapon at the nearest point it can reach.
  Hands now have fingers and a thumb. John's ranged attack shows a real bow: bow in the far hand, string pulled by the near hand, arrow with fletching.
* Enemies and bosses are re-rendered at the new density with their old designs; they get the new rig in the next batch.

## What's new in v16 (work in progress)

* **John is drawn by the generated rig again** (`JOHN_USE_ART = False` in `tools/v16.py`). Your drawn sheets and the filter are kept: set it to True to use `tools/source_art/john_source.png`.
* The rig (`tools/cb.py`) was made more human: smaller head (about 3.5 heads tall), longer legs and torso with a waist, visible neck, rounded shoulder / elbow / knee joints, hands with a thumb, nose and ear, slight knee bend when standing; werewolf has a real muzzle, mane and bushy tail.
* (older note) **John built from your own artwork:** `tools/source_art/john_source.png` is the labelled sheet you drew; `tools/import_sheet.py` turns it into the game sheet:
  every frame keeps the position it had in its box (feet, jump height, weapon reach), all frames use ONE scale (0.66 native pixels per source pixel, figure about 41 px tall),
  one shared palette of 16 colours picked from the art itself (plus the black outline colour; gold is only added if a sheet has a glow), a 1 px black outline, and any glow is cut into two flat bands.
  Blades that were cut off by the edge of a source box get a pointed tip. Animation names, frame counts, fps and loops are unchanged. To change John, edit the PNG and run `python3 tools/generate_sprites.py`.
  Tune size with `JOHN_ART_SCALE` and palette size with `JOHN_ART_COLORS` in `tools/v16.py`.
  The same filter is a stand-alone tool: `python3 tools/import_sheet.py in.png out.png --scale 0.66 --colors 16` (also `--size WxH`, `--anchor x,y`). `tools/source_art/john_source_v1.png` is the previous drawing.
* Jane, Jones, Jaggy (human + werewolf) and Jragon use the new from-scratch chibi rig (`tools/cb.py`, designs in `tools/v16.py`).
  Enemies and bosses are still the v15 art and will be rebuilt next.

## What's new in v15 (sprites rebuilt)
- **New pixel-native renderer** (`tools/npen.py`). The old generator drew smooth vector shapes, blurred them down and squashed them into a generic palette. Now every character, enemy, boss, dog, bat and pickup is rasterised straight onto the final pixel grid: hard-edged shapes, a 1 px near-black outline round every body part, flat base colours with a light top-left rim and a dark bottom-right rim, exact 1 px detail lines. No smoothing, no resampling.
- **John redrawn** after the reference art: big head, a hood that frames the face with a lighter top edge and a tail down the back, a short green cloak, big green eyes with a blush cheek, a light-blue blade. Every other fighter and enemy got the same treatment (bigger eyes, flat blush, lighter wolf muzzles, darker far-side limbs, bigger hands, a longer walking stride with a body bob).
- Effects (slashes, sparks, fireballs, bolts, pickups' glows) still go through the old smooth path plus `pixelize.py`; set `NOHARD=1` for the old look of those. Sheet names, frame counts, sizes and anchors are unchanged, so no game code changed. Regenerating overwrites hand edits to PNGs, as before.
- Sheets marked `native` in `layouts.js` are not resampled by `pixelize.py`.

## What's new in v14
- Perks renamed: Bouncing Boots is **Featherweight**, Guardian Aura is **Spirit Guard**, Healing Aura is **Coat of Cure**, Flame Aura is **Demon's Fury**.
- **Demon's Fury** and **Flamewalker** deal double damage (10 per second each, `perks.nums.flameA.dps` / `flame.dps` in `balance.js`).
- Wings are seen three-quarter on: the near wing trails behind the fighter, the far wing reaches out to the front, and both sway slowly up and down together.
- Wings now only sway gently (flap amplitude is in `tools/sprites_perks.py`, `flap_angle`).
- Jragon's jumping fireball tilts to match its diagonal flight.

## What's new in v13
- **Animal Companion** major perk (see Perks). Test Mode has a toggle for it.
- **Sprite icons and animated wings:** all perk icons come from `sprites/perk_icons.png` (16 frames, order listed in `tools/sprites_perks.py`), and Angel, Demon and Celestial Wings are 8-frame flapping sprites (`wings_angel.png`, `wings_demon.png`, `wings_celestial.png`, anchor = shoulder). The old emoji and vector wings are gone.
- **Boots of Speed:** also slows enemies behind you for 1 second (`slowTime`, `behindMax`, `depth` in `balance.js`); slowed enemies turn dull grey.
- "Power bar" is now the **Special bar** everywhere. Blood packs give no text. "Lasting Power" no longer mentions Jones.
- **Enemy Z spread:** enemies wait a random time (`global.zChaseDelay`, seconds [min, max]) before lining up with your depth, so they no longer arrive in one row.
- **Jaggy:** werewolf mode regenerates 1% max health per second (`special.regenPct`); the combo howl pushes **every enemy on the map** (`combo.all`). Dogs face the way they move around you.
- **Melee reach:** Jaggy +20% (52 to 62), Jragon +30% (78 to 101); the slash arc scales with it.

## What's in v2 / v3 / v4 / v5 / v6 / v7 / v8 / v9 / v10 / v11 / v12 / v13

- **v12:** Test Mode and test room, knockdown immunity during Special forms, and a new playable **Jragon** (red demon with an axe, brand-new sprites; the Stage 5 boss now uses its own `dragon_boss` sheet).
- **v11:** Jragon removed as a playable fighter (the Stage 5 boss is unchanged), melee combo reach +15% with matching slash sizes, Jaggy's orange-red claw slash, dogs walk back after a Command bite, combo damage categories, and the reward system replaced by Perks (above).
- **v10:** the unlock-code system from v8 has been removed again (no codes, no locked cards, no finish-screen reveal): every fighter is available from the start. 3-hit melee combo for all fighters. John: dive jump melee, one arrow in the air, one 360 swing combo with a 3 s cooldown. Jane: both grenade attacks cost 10 ammo and the combo has no cooldown. Character and enemy sprite sheets now have a label column and a box around every frame (see Editing sprites).
- **v9.1:** jump height doubled for everyone (`jumpVelocity` x1.414), Jaggy's Command cooldown 2 s (1 s as a werewolf), and the Stage 5 boss now uses the `jragon` sheet (`dragon_boss.png` is gone; see `spriteScale` and `sizeSf` on `dragonBoss` in `balance.js`).
- **v9:** jump attacks and combination attacks for every fighter (above), new animation rows for them, and a new pixel / cartoon art style: sprite sheets are re-sampled to about half the old resolution (0.75 sheet pixels per design pixel, drawn at 2 screen pixels each), hard-edged, squeezed into a small palette and outlined. The backgrounds are unchanged.
- **v8:** mystery fighters and unlock codes, Jaggy's Command is now a single bite per dog and his Werewolf halves its cooldown, Jragon's melee and ranged damage halved and his slam has its own numbers (100% minions, 20% bosses).
- **v7:** two new fighters, Jaggy and Jragon (Jragon has since been removed as a playable fighter; he remains the Stage 5 boss), the `blood` and Jragon/Jaggy sprite sheets, per-fighter reward filters (`only` / `not` in `balance.js`), and quick on-screen taps now always register.
- **v6:** Jones' mana spark drop, stronger Earthquake and Blizzard, and the portrait phone layout (below).

- **v5:** main menu (Play Game / Options), Jones, and animated backgrounds. `js/bgfx.js` adds twinkling stars, a breathing moon, drifting clouds and mist, swaying trees (graveyard and forest), will-o-wisps, bats, blowing sand and a tumbleweed, heat haze, falling leaves, fireflies, pulsing crystals and rising embers over the three PNG layers. It is procedural, so the PNG layers stay editable. Set `background.animated` to `false` in `balance.js` to turn it off.

- **v4 art pass:** all sprites redrawn at 2x resolution with smooth outlines, cel shading, jointed arms and legs, detailed faces and weapons, longer walk/idle/attack animations, three-layer parallax backgrounds, and a bite animation for the dog companion (it lunges and snaps at whatever it hits).

- **Ammo:** John has 10 arrows, Jane 30 bullets. Ammo refills at the start of each stage. Jane has unlimited ammo during Machine gun.
- **Drops:** each kill has a 10% chance to drop a heart (heals 10%) and, rolled separately, a 20% chance to drop an ammo bag (full refill). Jones never uses ammo, so for him the ammo bag is a blue mana spark that adds 10% to his Special bar (`manaGain` in `balance.js`). Walk over them to collect; they blink out after about 15 seconds. Bosses and boss summons never drop.
- **Pause menu:** Resume, Sound effects on/off, Music on/off, Developer mode, Main menu (asks to confirm, abandons the run).
- **Developer mode:** in the pause menu, enter the password (`Happy123`, set as `devPassword` in `balance.js`). While on: every attack one-hit-kills every enemy (bosses too, kills still count), you are invincible, ammo is unlimited, and Special is free and always ready (it doesn't use the Special bar). Press **P** to kill everything in the current wave and move on as if you'd finished it (on phones use the "skip this wave" button in the pause menu). Esc or the pause button still pauses. It turns off when the page is reloaded, so the password is needed each session.
- **New enemies:** rock-throwing zombie (S1), bandage mummy that pulls you in (S2), skeleton archer (S3), bats (S4), and the lava Stage 5, Demon's Inferno, with Cronenberg, red imp, trident demon and the dragon boss. Jump over rocks, arrows and bandages.
- The skeleton's sword only hurts if the swing lands. Enemy minions no longer collide with each other, and there is no on-screen enemy cap.

## Files

- `js/balance.js` - every damage, health, speed, spawn count, drop chance, reward value and timing. Edit and refresh.
- `sprites/*.png` - one sprite sheet per character, enemy, projectile, drop and effect (drawn at 2x resolution, `res` in `layouts.js`). Each stage has three background layers that scroll at different speeds: `bg_far_N.png` (sky and distance), `bg_mid_N.png` (nearer scenery, transparent) and `bg_ground_N.png` (the floor). Scroll speeds are `parallax` in `balance.js`.
- `sprites/layouts.js` - the frame size, anchor point and animation rows for every sheet.
- `js/game.js` - the game engine.
- `js/bgfx.js` - the animated-background effects.
- `js/audio.js` - generated sound effects and one music theme per stage (no audio files).
- `tools/generate_sprites.py` (styles, sheets, small sprites, backgrounds), `tools/gfx.py` (shaded drawing toolkit), `tools/rig.py` (character rig), `tools/poses.py` (animation key frames) and `tools/sprites_extra.py`, `tools/sprites_perks.py` (perk icons and wings) - the scripts that drew the sprites (need Python and Pillow; a full run takes about 10 seconds).

## Editing sprites

**Character and enemy sheets (v10) have drawing guides built in.** Every row has a label on the far left naming the animation (and its frame count), and every used frame sits in a 1 px box (pure magenta, RGB 255,0,255). Draw INSIDE the boxes: the game crops each frame from the inside of its box, so the labels, boxes and the yellow anchor ticks never show in play. (At load the game copies only the inside of each box into a clean atlas with a transparent gutter, so the guides cannot show even when a sprite is rotated, flipped or scaled; the magenta box colour is ignored entirely.) The yellow ticks on the box border mark the body centre line (top and bottom) and the feet line (left and right), which is where the character is placed on the ground. The label column is `ox` in `layouts.js`, with `cw`/`ch` the cell size including its box and `pad` the border thickness; keep the sheet size and layout the same and just repaint. Effects, projectiles, pickups and backgrounds have no guides (those sheets are plain grids).

Each sheet is a grid: one row per animation, one column per frame. Open a PNG in any pixel editor,
redraw the frames, save with the same size and grid, and refresh the game. To add frames or change
animation speed, edit that sheet's entry in `sprites/layouts.js` (`frames`, `fps`, `row`).
The `ax`/`ay` values are the point drawn at the character's feet.

Sprites are pixel art: the sheets are about 40 x 48 px frames drawn at 2x with smoothing off, so draw with hard edges. `layouts.js` has `pw`/`ph` (the real frame size in pixels) next to `fw`/`fh` (the design-grid size used for placement).

Running `tools/generate_sprites.py` again overwrites every PNG and `layouts.js`, including hand edits. It draws smooth hi-res art first, then `tools/pixelize.py` converts it (set the environment variable `NOPIXEL=1` to skip the conversion, which leaves the sheets hi-res and unpixelated; `PIXEL_SCALE` and the colour count are at the top of pixelize.py).
Only run it if you want to start the art over.

## Rebalancing notes

- Minion hit points per stage are `minionHp` in `balance.js`. John's melee does 20, so 20 HP is 1 hit and 90 HP is 5 hits.
  Jane's melee does 12 and her bullets 5, so the same enemies take her more hits.
- Enemies spawn every `spawnInterval` seconds (1.0 now), so a wave takes roughly `enemiesPerRound x spawnInterval` plus mopping up, about 40-55 seconds, longer on boss waves.
  Shorten `spawnInterval` or lower `enemiesPerRound` to speed it up.
- Common, uncommon (`uncommonChance`) and rare (`rareChance`) spawn rolls are per stage. Drop chances and lifetime are under `global.drops`.
- Ammo per character is `ammo` under `players`. Bosses and rares use the abilities listed under `enemies`; each has its own cooldown range and wind-up warning.

## Playing on a phone

- **Landscape:** the controls float over the game, as before.
- **Portrait:** the game keeps its 16:9 shape at the top of the screen and the controls sit in a panel underneath (joystick on the left, Jump / Melee / Ranged / Special or Cast on the right, pause and mute at the top of the panel). The HUD is drawn larger so it stays readable, and the boss health bar moves to the bottom of the game view. Menus, fighter select and rewards re-flow into a single column and scroll if the screen is short. Rotating the phone switches layouts live.
- The layout switch is `updateLayout()` in `game.js` (adds `body.pt`) and the `body.pt` block at the end of the CSS in `index.html`.
