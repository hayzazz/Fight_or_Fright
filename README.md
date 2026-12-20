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
| Melee | J | MELEE |
| Ranged (uses ammo) | K | RANGED |
| Special (when the blue bar is full) | L (or C) | SPECIAL (CAST for Jones) |
| Pause menu | Esc (or P outside Developer mode) | Pause button, top right |
| Mute | M | Sound button, top right |

The main menu has **Play Game** (opens fighter select: press 1 for John, 2 for Jane, 3 for Jones, or click a card) and **Options** (sound, music and Developer mode, the same settings as the pause menu). Esc goes back. On reward screens, press 1, 2 or 3.

## Stages

1. Gloomy Grave  2. Dread Desert  3. Fright Forest  4. Creepy Cavern  5. Demon's Inferno

After each boss reward the screen fades to black, shows the next stage's name, then fades in.

## Jones the wizard

Jones is the third fighter: 125 health, no ammo ever. Melee is a staff strike (12 damage, like Jane's rifle butt). Ranged is an energy bolt (5 damage) that flies straight and fades out after 480 px, about half the screen.
His special is **Cast**. First press two attack buttons within 1 second of each other (M = melee, R = ranged), then press Cast within 1 second of the second press. The power bar must be full, like every other special. The HUD shows the combo you have buffered and the spell it will cast.

| Combo | Spell | Effect |
|---|---|---|
| R + R + Cast | Fireball | A large fireball (100 damage, scaled by ranged upgrades) that passes through every enemy |
| M + M + Cast | Spell sword | 10 s: staff becomes a sword. Melee damage x3, reach x3, area (depth) x3, swing speed x2. The power bar does not charge during it |
| R + M + Cast | Earthquake | Every enemy on screen takes 75% of its max health (bosses 20%) and is knocked back (bosses half as far) |
| M + R + Cast | Blizzard | 10 s: all enemy movement speed halved, and every second each enemy loses 5% of its max health (bosses 2%), so 50% / 20% over the full 10 s. Applies to enemies that spawn during it too (they turn blue) |

All spell numbers are under `players.jones.spells` in `balance.js`. In Developer mode casts are free and always ready, but you still need the combo. The "Bigger Bag" reward is not offered to Jones.

## What's in v2 / v3 / v4 / v5

- **v5:** main menu (Play Game / Options), Jones, and animated backgrounds. `js/bgfx.js` adds twinkling stars, a breathing moon, drifting clouds and mist, swaying trees (graveyard and forest), will-o-wisps, bats, blowing sand and a tumbleweed, heat haze, falling leaves, fireflies, pulsing crystals and rising embers over the three PNG layers. It is procedural, so the PNG layers stay editable. Set `background.animated` to `false` in `balance.js` to turn it off.

- **v4 art pass:** all sprites redrawn at 2x resolution with smooth outlines, cel shading, jointed arms and legs, detailed faces and weapons, longer walk/idle/attack animations, three-layer parallax backgrounds, and a bite animation for the dog companion (it lunges and snaps at whatever it hits).

- **Ammo:** John has 10 arrows, Jane 30 bullets. Ammo refills at the start of each stage. Jane has unlimited ammo during Machine gun.
- **Drops:** each kill has a 10% chance to drop a heart (heals 10%) and, rolled separately, a 20% chance to drop an ammo bag (full refill). Jones never uses ammo, so for him the ammo bag is a blue mana spark that adds 10% to his power bar (`manaGain` in `balance.js`). Walk over them to collect; they blink out after about 15 seconds. Bosses and boss summons never drop.
- **Pause menu:** Resume, Sound effects on/off, Music on/off, Developer mode, Main menu (asks to confirm, abandons the run).
- **Developer mode:** in the pause menu, enter the password (`Happy123`, set as `devPassword` in `balance.js`). While on: every attack one-hit-kills every enemy (bosses too, kills still count), you are invincible, ammo is unlimited, and Special is free and always ready (it doesn't use the power bar). Press **P** to kill everything in the current wave and move on as if you'd finished it (on phones use the "skip this wave" button in the pause menu). Esc or the pause button still pauses. It turns off when the page is reloaded, so the password is needed each session.
- **Bigger Bag** major reward: ammo limit +100% (stacks).
- **New enemies:** rock-throwing zombie (S1), bandage mummy that pulls you in (S2), skeleton archer (S3), bats (S4), and the lava Stage 5, Demon's Inferno, with Cronenberg, red imp, trident demon and the dragon boss. Jump over rocks, arrows and bandages.
- The skeleton's sword only hurts if the swing lands. Enemy minions no longer collide with each other, and there is no on-screen enemy cap.

## Files

- `js/balance.js` - every damage, health, speed, spawn count, drop chance, reward value and timing. Edit and refresh.
- `sprites/*.png` - one sprite sheet per character, enemy, projectile, drop and effect (drawn at 2x resolution, `res` in `layouts.js`). Each stage has three background layers that scroll at different speeds: `bg_far_N.png` (sky and distance), `bg_mid_N.png` (nearer scenery, transparent) and `bg_ground_N.png` (the floor). Scroll speeds are `parallax` in `balance.js`.
- `sprites/layouts.js` - the frame size, anchor point and animation rows for every sheet.
- `js/game.js` - the game engine.
- `js/bgfx.js` - the animated-background effects.
- `js/audio.js` - generated sound effects and one music theme per stage (no audio files).
- `tools/generate_sprites.py` (styles, sheets, small sprites, backgrounds), `tools/gfx.py` (shaded drawing toolkit), `tools/rig.py` (character rig), `tools/poses.py` (animation key frames) and `tools/sprites_extra.py` - the scripts that drew the sprites (need Python and Pillow; a full run takes about 10 seconds).

## Editing sprites

Each sheet is a grid: one row per animation, one column per frame. Open a PNG in any pixel editor,
redraw the frames, save with the same size and grid, and refresh the game. To add frames or change
animation speed, edit that sheet's entry in `sprites/layouts.js` (`frames`, `fps`, `row`).
The `ax`/`ay` values are the point drawn at the character's feet.

Running `tools/generate_sprites.py` again overwrites every PNG and `layouts.js`, including hand edits.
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
