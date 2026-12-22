/* =====================================================================
   FIGHT OR FRIGHT - BALANCE FILE
   Every number that affects difficulty lives here. Edit, save, refresh.
   Times are in seconds, speeds in pixels/second, "dmg" is raw health points.
   ===================================================================== */
window.BALANCE = {

  /* ---------------- GLOBAL RULES ---------------- */
  global: {
    powerPerHit: 4,            // Special-bar points gained per successful melee/ranged hit (the bar needs 100 points)
    hurtIframes: 0.5,          // invulnerability after taking any hit
    hurtKnockback: { px: 28 }, // how far a hit pushes the player away from the attacker (a character can have knockbackMult)
    enemySwingDamage: 1.0,     // one dial for every enemy swing (1.3 = 30% harder)
    groundReach: 88,           // melee swings from the ground reach this high (px): flyers above it need a jump attack
    flyers: { height: [96, 120], windup: 0.45, diveTime: 0.55, diveTo: 16, overshoot: 150, firstDive: [1.2, 3.4], nextDive: [1.6, 3.6], batStay: 11 },   // bats and imps: each keeps its own height within `height`, hangs still for `windup`, then swoops down to diveTo and out the other side
    knockdownThreshold: 0.20,  // taking more than this fraction of max health ...
    knockdownWindow: 1.0,      // ... within this many seconds knocks the player down
    knockdownTime: 1.0,        // seconds on the ground (invulnerable) before getting back up
    contactCooldown: 1.0,      // an enemy can only damage by touching once per this many seconds
    attackMoveFactor: 0.4,     // movement speed multiplier while attacking
    showDamageNumbers: true,
    maxBats: 10,               // cap on bats summoned by the Vampire boss
    gravity: 1500,             // jump gravity. Jump height = jumpVelocity^2 / (2 x gravity): the v9.1 values (608 / 622 / 566) are the old ones x1.414, i.e. double the height (about 123 px for John)
    combo: { cooldown: 5, window: 0.12 },   // COMBINATION attack (press melee + ranged together on the ground): cooldown in seconds. window = how soon after the first button the second must arrive
    chain: {   // 3-HIT MELEE CHAIN (grounded only): tap melee again within `window` s of a swing finishing to follow up. The 3rd hit is the heavy finisher; after it the chain starts over.
      window: 0.45, buffer: 0.28,   // window = how long after a swing you have to start the next one; buffer = a tap during a swing is remembered this long
      hits: [   // dur = swing time multiplier, dmg / reach / depth / kb = multipliers on the fighter's own melee numbers, hitAt = when in the swing it lands, lunge = extra px stepped forward
        { dur: 1,    dmg: 1, reach: 1.15, depth: 1,    kb: 1 },
        { dur: 0.95, dmg: 1, reach: 1.25, depth: 1,    kb: 1,   hitAt: 0.58 },
        { dur: 1.55, dmg: 2, reach: 1.55, depth: 1.25, kb: 2.4, hitAt: 0.52, lunge: 22 }
      ] },

    zChaseDelay: [0, 4],       // every enemy waits a random time in this range (seconds after spawning) before it starts matching the player's depth (Z), so crowds spread out. [0, 0] = the old behaviour
    test: { zombieHp: 100, maxZombies: 6, interval: 1.2 },   // TEST ROOM (main menu > Test Mode): the zombies it summons (hit points, how many can be alive, seconds between spawns)

    devPassword: 'Happy123',   // password for the pause-menu Developer mode
    drops: { heartChance: 0.10, heartHeal: 0.10, ammoChance: 0.20, manaGain: 0.10, bloodGain: 0.05, lifetime: 15 }   // every killed minion rolls each chance; hearts heal a fraction of max health; ammo bags refill all ammo (fighters without ammo get a different drop on that roll, set by `ammoDrop` in their block: Jones = mana spark (+manaGain of the power bar), Jaggy = blood bag (+bloodGain), Jragon = a second heart roll)
  },

  /* background scroll speed relative to the camera (1 = moves with the floor). far = sky and distance, mid = nearer scenery */
  parallax: { far: 0.12, mid: 0.5 },
  /* animated backgrounds (js/bgfx.js): twinkling stars, swaying trees, mist, fireflies, blowing sand, embers ... set animated to false to switch it all off */
  background: { animated: true },

  /* ---------------- PLAYER CHARACTERS ---------------- */
  players: {
    john: {
      name: 'John', maxHp: 150, moveSpeed: 150, jumpVelocity: 608, ammo: 10,        // ammo = arrows per stage
      melee:   { damage: 20, duration: 0.42, hitAt: 0.45, reach: 64, depth: 26 },     // duration = whole swing; hitAt = fraction when the hit lands
      range:   { damage: 10, duration: 0.62, fireAt: 0.5, projectileSpeed: 620, gravity: 240 },  // arrow arcs downward (gravity)
      special: { duration: 10, flurryCount: 5, flurrySpacing: 46, flurryDelay: 0.07 }  // sword flurry: each melee sends out 5 attacks
    },
    jane: {
      name: 'Jane', maxHp: 100, moveSpeed: 150, jumpVelocity: 608, ammo: 30,        // ammo = bullets per stage (unlimited during Machine gun)
      melee:   { damage: 12, duration: 0.40, hitAt: 0.45, reach: 56, depth: 26 },
      range:   { damage: 5, duration: 0.26, fireAt: 0.3, projectileSpeed: 900, gravity: 0 },    // bullets fly straight
      special: { duration: 10, attackSpeedBonus: 2.0, damageBonus: 1.0 }              // machine gun: +200% attack speed, +100% damage, unlimited ammo
    },
    jones: {
      name: 'Jones', maxHp: 125, moveSpeed: 150, jumpVelocity: 608, ammo: 0, ammoDrop: 'mana',        // Jones never needs ammunition
      melee:   { damage: 12, duration: 0.40, hitAt: 0.45, reach: 56, depth: 26 },       // staff strike (damage similar to Jane)
      range:   { damage: 5, duration: 0.40, fireAt: 0.35, projectileSpeed: 560, gravity: 0, maxDistance: 480 },   // energy bolt: straight, fades out after maxDistance (about half the 960px screen)
      special: { duration: 10 },
      /* CAST: press two attack buttons within comboWindow seconds of each other, then press Cast (needs a full Special bar, like the other specials).
         M = melee button, R = ranged button.  Fireball = R R,  Spell sword = M M,  Earthquake = R M,  Blizzard = M R. */
      spells: {
        comboWindow: 1.0,                                                               // max seconds between the two attack presses, and between the 2nd press and Cast
        fireball:   { damage: 100, speed: 430, hitWidth: 44, hitDepth: 44 },            // large fireball that passes through every enemy (damage scales with ranged upgrades)
        spellSword: { duration: 10, damageMult: 3, reachMult: 3, areaMult: 3, attackSpeedMult: 2 },   // staff becomes a sword: x3 melee damage, x3 reach, x3 depth (area), double swing speed
        earthquake: { damagePct: 0.75, bossDamagePct: 0.20, knockback: 520, bossKnockbackFactor: 0.5 },   // % of each enemy's MAX health; every enemy on screen is knocked back
        blizzard:   { duration: 10, speedFactor: 0.5, tickPct: 0.05, bossTickPct: 0.02 }   // all enemy movement speed x0.5 for the duration, and every second each enemy loses tickPct of its MAX health (bosses bossTickPct)
      }
    },
    /* JAGGY: melee-only, fastest runner, starts with a dog. Ranged button = COMMAND (no ammo). Blood bags (from the ammo roll) add bloodGain to the Special bar (silently, no text). */
    jaggy: {
      name: 'Jaggy', maxHp: 120, moveSpeed: 195, jumpVelocity: 622, ammo: 0, ammoDrop: 'blood', startDogs: 1,
      melee:   { damage: 18, duration: 0.28, hitAt: 0.5, reach: 62, depth: 26 },      // fast, high-damage claw rake
      range:   { duration: 0.45, fireAt: 0.4 },                                      // the Command call animation (no projectile)
      command: { cooldown: 2, leapSpeed: 950, damageMult: 1.0, timeout: 1.5, wwCooldownMult: 0.5 },   // cooldown 2 s in human form, x wwCooldownMult = 1 s as a werewolf. Alpha Bond shortens both.    // every dog leaps to the enemy closest to Jaggy, bites it ONCE (damageMult x a normal dog bite), then returns to orbit. timeout = give up if it hasn't arrived. wwCooldownMult = cooldown multiplier while in werewolf mode (0.5 = -50%)
      special: { duration: 15, hpBonus: 0.5, moveMult: 1.3, jumpMult: 1.2, attackSpeedMult: 1.5, damageMult: 2, regenPct: 0.01 }   // WEREWOLF: +50% max HP (kept as extra current HP), faster, double claw damage, and regenPct of max health regained every second
    },
    /* JRAGON: slow, heavy demon with an axe and lots of health. No ammo. Ranged = a slow, hard-hitting fireball. Special = axe slam, a flaming pillar under EVERY enemy. */
    jragon: {
      name: 'Jragon', knockbackMult: 0.55, maxHp: 260, moveSpeed: 108, jumpVelocity: 560, ammo: 0, ammoDrop: 'mana', shadow: 28,
      melee:   { damage: 40, duration: 0.64, hitAt: 0.5, reach: 101, depth: 32 },                                            // heavy axe swing (the 3-hit chain multipliers in global.chain apply on top)
      range:   { damage: 45, duration: 0.8, fireAt: 0.5, projectileSpeed: 250, gravity: 0, splash: 46 },                     // slow fireball that explodes on the first enemy it touches (radius = splash). Needs no ammo
      special: { damage: 140, windup: 0.45, stagger: 0.05, rise: 0.7, bossMaxPct: 0.20, stun: 0.6 }                          // axe slam: a pillar rises under every living enemy `windup` s later (stagger s apart). damage x Special; a boss loses at most bossMaxPct of its max health per pillar
    }
  },

  /* ---------------- PERKS ----------------
     After every wave you pick a perk. Waves 1 and 2: one of 4 MINOR perks (picking the same one again stacks it additively).
     Wave 3 (the boss): one of 3 random MAJOR perks from the pool below; a major perk you already own is never offered again this run.
     The Stage 4 boss offers the three WINGS instead. Beating Stage 5's boss ends the game, so no perk is offered.
     Developer mode offers every perk that has not been picked yet (all majors and all wings) so any of them can be tested.
     "Special" damage = Jones' spells (Fireball) and his combo, Jaggy's combo, and the Special-scaled perks below (Flamewalker, Demon's Fury, Thunder dashers).
     Animal Companion (major): one dog that orbits you and bites. For JAGGY it is always offered as an extra 4th choice on every boss reward (also after the Stage 4 boss) and stacks, one more dog per pick.
     Fighter-specific wording: a perk with `jaggy: { name, desc }` shows that text for Jaggy. */
  perks: {
    minor: [
      { id: 'hp',    name: 'Vitality',         desc: 'Max health +10% and heal for the same amount.', hp: 0.10 },
      { id: 'melee', name: 'Weapons Training', desc: 'Melee damage +25%.',                             melee: 0.25 },
      { id: 'rs',    name: 'Sharpened Skills', desc: 'Range and Special damage +20%.',                 rs: 0.20,
        jaggy: { name: 'Pack Training', desc: 'Pet damage +20% (also boosts his Special damage).', dogDmg: 0.20 } },
      { id: 'dur',         name: 'Lasting Power',    desc: 'Special duration +2 seconds.', specDur: 2 }
    ],
    major: [
      { id: 'boots',   name: 'Boots of Speed',   desc: 'Move 25% faster. Enemies behind you are slowed by 50% for 1s (they turn dull grey).' },
      { id: 'flame',   name: 'Flamewalker',      desc: 'Embers follow your feet and linger 5s, burning enemies for 10 damage per second (scales with Special).' },
      { id: 'bounce',  name: 'Featherweight',     desc: 'Double jump. The second jump puffs a cloud that pushes enemies below you away.' },
      { id: 'thunder',       name: 'Thunder Dashers',  desc: 'Hold jump to dash forward in a bolt that paralyses enemies for 0.5s and deals 10 damage (scales with Special). 2s cooldown.' },
      { id: 'heal',    name: 'Coat of Cure',     desc: 'Heal 2% of your max health every second.' },
      { id: 'flameA',  name: "Demon's Fury", desc: 'A ring of fire damages nearby enemies for 10 per second (scales with Special).' },
      { id: 'guard',   name: 'Spirit Guard', desc: 'Damage you take is reduced by 20%.' },
      { id: 'dog',      name: 'Animal Companion', desc: 'A loyal dog follows you and bites enemies for you (its damage grows with your melee damage).',
                        jaggy: { desc: 'Gain another dog. Stacks, so the pack keeps growing.' } },
      { id: 'thorns',  name: 'Thorns Aura',      desc: 'Enemies that hurt you take half of that damage back.' }
    ],
    wings: [   // offered after the Stage 4 boss (the only stage 4 offer)
      { id: 'demon',     name: 'Demon Wings',     desc: 'ALL damage you deal +50%.' },
      { id: 'angel',     name: 'Angel Wings',     desc: 'ALL damage you take -50%.' },
      { id: 'celestial', name: 'Celestial Wings', desc: 'Special bar regenerates 5% per second.' }
    ]
  },
  perkNums: {
    boots:   { speedBonus: 0.25, slow: 0.5, slowTime: 1.0, behindMin: 8, behindMax: 260, depth: 60 },       // enemies within behindMax px behind you (and depth px in z) are slowed while you are moving
    flame:   { dps: 10, life: 5, dropEvery: 26, radius: 20, depth: 14, maxEmbers: 50, tick: 0.25 },          // an ember every dropEvery px walked; enemies touching it take dps per second (tick s apart)
    bounce:  { jumpMult: 0.95, pushRadius: 70, pushDepth: 40, push: 300 },                                  // second jump power as a fraction of the first; cloud pushes grounded enemies within the radius
    thunder: { hold: 0.25, dist: 320, time: 0.14, cooldown: 2, damage: 10, stun: 0.5, width: 36 },          // dist = about a third of the screen
    heal:    { pct: 0.02 },
    flameA:  { dps: 10, radius: 96, depth: 52, tick: 0.25 },
    guard:   { reduce: 0.20 },
    thorns:  { reflect: 0.5 },
    demon:   { dmg: 0.5 }, angel: { reduce: 0.5 }, celestial: { regen: 0.05 }
  },
  powerReqFloor: 0.10,         // the Special bar can never need less than 10% of its base size
  dogs: { returnSpeed: 120, damageFactor: 0.5, orbitRadius: 74, orbitSpeed: 2.4, hitCooldown: 0.5, cmdCooldownFloor: 0.2, biteHeight: 46 },   // damage = factor x player's melee damage (with upgrades)

  /* ---------------- STAGES ----------------
     minionHp  : hit points of every regular enemy this stage (John melee = 20 dmg, so 20 hp = 1 hit, 90 hp = 5 hits)
     bossHp    : boss hit points
     dmgMult   : multiplier on all enemy damage this stage
     enemiesPerRound: [wave1, wave2, wave3]  - minions spawned per round (the boss comes on top, mid-wave 3)
     spawnInterval: seconds between spawns. enemiesPerRound x spawnInterval ~= 30-40s per round if you keep killing. There is no on-screen cap.
     minions / uncommon / rares : the three spawn tiers. uncommonChance and rareChance are the odds of each spawn being that tier
                                  (everything else is a common minion).                                                    */
  stages: [
    { name: 'Gloomy Grave',        sub: 'The dead do not rest.',            minionHp: 20, bossHp: 500,  dmgMult: 1.0,  enemiesPerRound: [40, 40, 38], spawnInterval: 1.0,  uncommonChance: 0.20, rareChance: 0.24,
      minions: ['zombie'],   uncommon: ['zombieThrower'], rares: ['zombieRunner'], boss: 'zombieBoss' },
    { name: 'Dread Desert',      sub: 'Sand hides what was buried.',      minionHp: 35, bossHp: 700,  dmgMult: 1.0,  enemiesPerRound: [36, 36, 34], spawnInterval: 1.0, uncommonChance: 0.20, rareChance: 0.24,
      minions: ['mummy'],    uncommon: ['mummyGrabber'],  rares: ['pharaoh'],      boss: 'pharaohBoss' },
    { name: 'Fright Forest',      sub: 'Something is following you.',      minionHp: 50, bossHp: 900,  dmgMult: 1.0,  enemiesPerRound: [34, 34, 32], spawnInterval: 1.0, uncommonChance: 0.20, rareChance: 0.24,
      minions: ['skeleton'], uncommon: ['skeletonArcher'], rares: ['werewolf'],    boss: 'werewolfBoss' },
    { name: 'Creepy Cavern',     sub: 'They have been waiting.',          minionHp: 70, bossHp: 1100, dmgMult: 1.0,  enemiesPerRound: [32, 32, 30], spawnInterval: 1.0,  uncommonChance: 0.20, rareChance: 0.24,
      minions: ['thrall'],   uncommon: ['batMinion'],    rares: ['vampire'],      boss: 'vampireBoss' },
    { name: 'Demon\'s Inferno',          sub: 'Hell has been waiting for you.',   minionHp: 90, bossHp: 1800, dmgMult: 1.25, enemiesPerRound: [30, 30, 28], spawnInterval: 1.0,  uncommonChance: 0.20, rareChance: 0.24,
      minions: ['cronenberg'], uncommon: ['imp'],        rares: ['tridentDemon'], boss: 'dragonBoss' }
  ],

  /* ---------------- ENEMIES ----------------
     hpMult   : multiplies the stage's minionHp (bosses use the stage bossHp)
     dmg      : flyers only: damage of a dive (x stage dmgMult). Touching an enemy never hurts
     speed    : walking speed
     ai       : 'chase' walks at the player; 'ranged' keeps its distance (keepDist)
     swing    : melee swing - { windup (the warning), recover, dmg, cooldown }. Its reach is measured from the sprite (sprites/layouts.js, `hit`)
     abilities: special moves, each on its own cooldown [min,max]; windup = warning time before it happens
                types: shoot (straight projectiles), lob (gravity-arc projectile: shot 'rock' or 'arrow'), grab (bandage that pulls you in),
                       summon, pounce, howl, suck, bats, slam (leaps out of sight and lands on a marked spot)                     */
  enemies: {
    zombie:        { sprite: 'zombie',         speed: 42,  dmg: 0,  hpMult: 1.0, ai: 'chase', swing: { windup: 0.5, recover: 0.4, dmg: 8, cooldown: 0.9 } },
    zombieThrower: { sprite: 'zombie_thrower', speed: 34,  dmg: 0,  hpMult: 1.0, ai: 'ranged', keepDist: 280,
                     abilities: [ { type: 'lob', shot: 'rock', interval: [2.6, 4], windup: 0.6, speed: 300, gravity: 520, dmg: 10 } ] },
    zombieRunner:  { sprite: 'zombie_runner',  speed: 105, dmg: 0,  hpMult: 0.8, ai: 'chase', swing: { windup: 0.32, recover: 0.35, dmg: 9, cooldown: 0.8 } },
    zombieBoss:    { sprite: 'zombie_boss',    boss: true, title: 'THE GRAVE HULK', speed: 34, dmg: 0, ai: 'chase', swing: { windup: 0.75, recover: 0.6, dmg: 20, cooldown: 0.9 } },

    mummy:         { sprite: 'mummy',          speed: 42,  dmg: 0, hpMult: 1.1, ai: 'chase', swing: { windup: 0.55, recover: 0.45, dmg: 12, cooldown: 1.0 } },
    mummyGrabber:  { sprite: 'mummy_grabber',  speed: 36,  dmg: 0,  hpMult: 1.1, ai: 'chase', swing: { windup: 0.55, recover: 0.45, dmg: 10, cooldown: 1.0 },
                     abilities: [ { type: 'grab', interval: [4, 6], windup: 0.6, range: [90, 400], speed: 360, dmg: 5, pullSpeed: 420, pullTime: 0.8 } ] },
    pharaoh:       { sprite: 'pharaoh',        speed: 34,  dmg: 0, hpMult: 1.5, ai: 'ranged', keepDist: 270,
                     abilities: [ { type: 'shoot', interval: [3.5, 5], windup: 0.7, count: 1, spread: 0, speed: 200, dmg: 12 } ] },
    pharaohBoss:   { sprite: 'pharaoh_boss',   boss: true, title: 'THE DUST PHARAOH', speed: 36, dmg: 0, ai: 'ranged', keepDist: 260,
                     abilities: [ { type: 'shoot',  interval: [2.6, 3.6], windup: 0.7, count: 5, spread: 0.22, speed: 200, dmg: 14 },
                                  { type: 'summon', interval: [12, 15],   windup: 1.0, spawn: ['mummy'], count: 3, max: 6 } ] },

    skeleton:      { sprite: 'skeleton',       speed: 105, dmg: 0,  hpMult: 1.0, ai: 'chase', swing: { windup: 0.5, recover: 0.45, dmg: 12, cooldown: 1.0 } },
    skeletonArcher:{ sprite: 'skeleton_archer', speed: 60, dmg: 0, hpMult: 0.9, ai: 'ranged', keepDist: 300,
                     abilities: [ { type: 'lob', shot: 'arrow', interval: [2.4, 3.6], windup: 0.7, speed: 420, gravity: 300, dmg: 10 } ] },
    werewolf:      { sprite: 'werewolf',       speed: 130, dmg: 0, hpMult: 1.4, ai: 'chase', swing: { windup: 0.38, recover: 0.4, dmg: 12, cooldown: 0.9 },
                     abilities: [ { type: 'pounce', interval: [3, 5], windup: 0.55, range: [120, 380], leapTime: 0.55, dmg: 16 } ] },
    werewolfBoss:  { sprite: 'werewolf_boss',  boss: true, title: 'THE ALPHA', speed: 120, dmg: 0, ai: 'chase', swing: { windup: 0.45, recover: 0.45, dmg: 22, cooldown: 0.9 },
                     abilities: [ { type: 'pounce', interval: [4, 6],   windup: 0.55, range: [120, 400], leapTime: 0.6, dmg: 24 },
                                  { type: 'howl',   interval: [14, 18], windup: 1.3 } ] },

    thrall:        { sprite: 'thrall',         speed: 45,  dmg: 0, hpMult: 1.0, ai: 'chase', swing: { windup: 0.55, recover: 0.45, dmg: 15, cooldown: 1.0 } },
    batMinion:     { sprite: 'bat',            flyer: true, speed: 190, dmg: 10, hpMult: 0.3, ai: 'flyer' },     // swoops down at the player, then flies off
    vampire:       { sprite: 'vampire',        speed: 58,  dmg: 0, hpMult: 1.4, ai: 'chase', swing: { windup: 0.42, recover: 0.42, dmg: 12, cooldown: 0.9 },
                     abilities: [ { type: 'suck', interval: [4, 6], windup: 0.45, range: [100, 320], leapTime: 0.55, tick: 0.5, tickDmg: 4, latchTime: 3, heal: 6, breakHits: 3 } ] },
    vampireBoss:   { sprite: 'vampire_boss',   boss: true, title: 'COUNT NOCTURNE', speed: 62, dmg: 0, ai: 'chase', swing: { windup: 0.5, recover: 0.45, dmg: 22, cooldown: 0.9 },
                     abilities: [ { type: 'suck', interval: [6, 8],   windup: 0.45, range: [100, 340], leapTime: 0.55, tick: 0.5, tickDmg: 6, latchTime: 3, heal: 20, breakHits: 4 },
                                  { type: 'bats', interval: [10, 13], windup: 1.0, count: 5, speed: 250, dmg: 12 } ] },

    cronenberg:    { sprite: 'cronenberg',     speed: 42,  dmg: 0, hpMult: 1.0, ai: 'chase', swing: { windup: 0.6, recover: 0.5, dmg: 17, cooldown: 1.1 } },
    imp:           { sprite: 'imp',            flyer: true, speed: 150, dmg: 14, hpMult: 0.9, ai: 'flyer' },     // circles overhead, then dives
    tridentDemon:  { sprite: 'demon_trident',  speed: 40,  dmg: 0, hpMult: 1.2, ai: 'ranged', keepDist: 270,
                     abilities: [ { type: 'shoot', interval: [2.6, 4], windup: 0.7, count: 1, spread: 0, speed: 230, dmg: 14, kind: 'fire' } ] },
    dragonBoss:    { sprite: 'dragon_boss', spriteScale: 1.333, sizeSf: 1.75,   boss: true, title: 'THE INFERNAL WYRM', speed: 44, dmg: 0, ai: 'chase', swing: { windup: 0.7, recover: 0.6, dmg: 27, cooldown: 1.2 },
                     abilities: [ { type: 'shoot', interval: [3.0, 4.2], windup: 0.75, count: 3, spread: 0.26, speed: 240, dmg: 16, kind: 'fire' },
                                  { type: 'slam',  interval: [7, 9], windup: 0.6, riseTime: 0.35, airTime: 1.05, lockAt: 0.6, fallTime: 0.22, radius: 84, dmg: 45 } ] },

    bat:           { sprite: 'bat', flyer: true, speed: 220, dmg: 12, hpMult: 0.01, ai: 'flyer' }      // spawned by vampire boss
  }
};



/* =====================================================================
   JUMP ATTACKS and COMBINATION ATTACKS (v9)
   jumpMelee / jumpRange: used when melee / ranged is pressed while in the air.  combo: melee + ranged pressed together while standing or walking (cooldown: global.combo).
   damageMult is applied on top of the character's normal melee damage; ranged jump attacks use the normal ranged damage per projectile unless a `damage` is given here.
   All of them still scale with the melee / ranged reward upgrades. Angles are measured from straight down (0 = down, 90 = flat forward).
   ===================================================================== */
const _P = window.BALANCE.players;
Object.assign(_P.john, {
  jumpMelee: { rise: { duration: 0.34, hitAt: 0.4, damageMult: 1.5, depth: 32 }, dive: 1100, damageMult: 3, hw: 30, hd: 28, landRadius: 64, landDepth: 40, recover: 0.12 },     // pressed on the way UP = `rise`, a rising slash; on the way DOWN = DIVE: he drops straight down at `dive` px/s; every enemy under the falling blade (hw wide, hd deep) is hit once, plus a burst of landRadius where he lands. damageMult x his melee damage
  jumpRange: { duration: 0.5, fireAt: 0.45, speed: 620 },                                                      // ONE arrow flying flat, costs 1 ammo
  combo:     { duration: 0.5, spins: 1, damageMult: 2, radius: 92, depth: 60, knockback: 280, cooldown: 3 }     // whirlwind: one 360 degree swing hitting everything around him; its own 3 s cooldown
});
Object.assign(_P.jane, {
  jumpMelee: { damageMult: 1.5, duration: 0.4, hitAt: 0.55, reach: 66, depth: 32 },                            // rifle swung down in an arc below her
  jumpRange: { duration: 0.45, fireAt: 0.5, damage: 30, radius: 84, vx: 560, vy: 0, gravity: 160, ammoCost: 10 },            // grenade thrown almost flat: explodes on the first enemy it touches or on landing (never hurts Jane)
  combo:     { duration: 0.6, fireAt: 0.5, damage: 40, radius: 112, vx: 340, vy: 300, gravity: 900, ammoCost: 10, cooldown: 0 }           // grenade lobbed in front of her (gravity arc), explodes on the first enemy it touches or the ground
});
Object.assign(_P.jones, {
  jumpMelee: { damageMult: 1.5, duration: 0.4, hitAt: 0.55, reach: 66, depth: 32 },                            // staff swung down in an arc below him
  jumpRange: { duration: 0.5, fireAt: 0.45, speed: 560, spread: [-22, 0, 22], maxDistance: 420 },              // three energy bolts side by side, flying flat (spread = height offsets)
  combo:     { duration: 0.7, hitAt: 0.55, zapTime: 0.5, ticks: 5, damage: 10, radius: 180, depth: 80 }        // staff slam, then blue lightning for zapTime seconds: `ticks` hits of `damage` to everything within the radius
});
Object.assign(_P.jaggy, {
  jumpMelee: { damageMult: 1.5, duration: 0.3, hitAt: 0.5, reach: 62, depth: 32 },                             // claws raked down in an arc below him (his Command in the air is the normal Command)
  combo:     { duration: 0.65, hitAt: 0.4, radius: 230, depth: 100, all: true, damage: 8, knockback: 520, bossKnockbackFactor: 0.4, stun: 0.5 }   // howl on the spot: pushes EVERY enemy on the map back (all: true; set false to use radius/depth instead) and does a little damage. radius/depth also size the visual rings
});
Object.assign(_P.jragon, {
  jumpMelee: { damageMult: 1.5, duration: 0.45, hitAt: 0.55, reach: 84, depth: 38 },                           // axe swung down in a big arc below him
  jumpRange: { duration: 0.55, fireAt: 0.45, damage: 45, speed: 380, splash: 46 },                             // a fireball thrown flat; explodes on contact
  combo:     { duration: 3, fireAt: 0.1, dps: 30, tick: 0.2, length: 270, depth: 34, mouth: [46, 26], cooldown: 6, cancelAfter: 0.25 }   // FLAMETHROWER: breathes fire for up to `duration` s (move to stop early); every enemy in the cone takes dps (x Special) per second, hit every `tick` s
});
