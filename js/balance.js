/* =====================================================================
   FIGHT OR FRIGHT - BALANCE FILE
   Every number that affects difficulty lives here. Edit, save, refresh.
   Times are in seconds, speeds in pixels/second, "dmg" is raw health points.
   ===================================================================== */
window.BALANCE = {

  /* ---------------- GLOBAL RULES ---------------- */
  global: {
    powerPerHit: 4,            // power points gained per successful melee/ranged hit (bar needs 100 points, less with "New knowledge")
    hurtIframes: 0.25,         // brief invulnerability after taking any hit
    knockdownThreshold: 0.20,  // taking more than this fraction of max health ...
    knockdownWindow: 1.0,      // ... within this many seconds knocks the player down
    knockdownTime: 1.0,        // seconds on the ground (invulnerable) before getting back up
    contactCooldown: 1.0,      // an enemy can only damage by touching once per this many seconds
    attackMoveFactor: 0.4,     // movement speed multiplier while attacking
    showDamageNumbers: true,
    maxBats: 10,               // cap on bats summoned by the Vampire boss
    gravity: 1500,             // jump gravity
    devPassword: 'Happy123',   // password for the pause-menu Developer mode
    drops: { heartChance: 0.10, heartHeal: 0.10, ammoChance: 0.20, manaGain: 0.10, lifetime: 15 }   // every killed minion rolls each chance; hearts heal a fraction of max health; ammo bags refill all ammo (Jones gets a mana spark instead, worth manaGain of his power bar, same chance as ammoChance)
  },

  /* background scroll speed relative to the camera (1 = moves with the floor). far = sky and distance, mid = nearer scenery */
  parallax: { far: 0.12, mid: 0.5 },
  /* animated backgrounds (js/bgfx.js): twinkling stars, swaying trees, mist, fireflies, blowing sand, embers ... set animated to false to switch it all off */
  background: { animated: true },

  /* ---------------- PLAYER CHARACTERS ---------------- */
  players: {
    john: {
      name: 'John', maxHp: 150, moveSpeed: 150, jumpVelocity: 430, ammo: 10,        // ammo = arrows per stage
      melee:   { damage: 20, duration: 0.42, hitAt: 0.45, reach: 64, depth: 26 },     // duration = whole swing; hitAt = fraction when the hit lands
      range:   { damage: 10, duration: 0.62, fireAt: 0.5, projectileSpeed: 620, gravity: 240 },  // arrow arcs downward (gravity)
      special: { duration: 10, flurryCount: 5, flurrySpacing: 46, flurryDelay: 0.07 }  // sword flurry: each melee sends out 5 attacks
    },
    jane: {
      name: 'Jane', maxHp: 100, moveSpeed: 150, jumpVelocity: 430, ammo: 30,        // ammo = bullets per stage (unlimited during Machine gun)
      melee:   { damage: 12, duration: 0.40, hitAt: 0.45, reach: 56, depth: 26 },
      range:   { damage: 5, duration: 0.26, fireAt: 0.3, projectileSpeed: 900, gravity: 0 },    // bullets fly straight
      special: { duration: 10, attackSpeedBonus: 2.0, damageBonus: 1.0 }              // machine gun: +200% attack speed, +100% damage, unlimited ammo
    },
    jones: {
      name: 'Jones', maxHp: 125, moveSpeed: 150, jumpVelocity: 430, ammo: 0,        // Jones never needs ammunition
      melee:   { damage: 12, duration: 0.40, hitAt: 0.45, reach: 56, depth: 26 },       // staff strike (damage similar to Jane)
      range:   { damage: 5, duration: 0.40, fireAt: 0.35, projectileSpeed: 560, gravity: 0, maxDistance: 480 },   // energy bolt: straight, fades out after maxDistance (about half the 960px screen)
      special: { duration: 10 },
      /* CAST: press two attack buttons within comboWindow seconds of each other, then press Cast (needs a full power bar, like the other specials).
         M = melee button, R = ranged button.  Fireball = R R,  Spell sword = M M,  Earthquake = R M,  Blizzard = M R. */
      spells: {
        comboWindow: 1.0,                                                               // max seconds between the two attack presses, and between the 2nd press and Cast
        fireball:   { damage: 100, speed: 430, hitWidth: 44, hitDepth: 44 },            // large fireball that passes through every enemy (damage scales with ranged upgrades)
        spellSword: { duration: 10, damageMult: 3, reachMult: 3, areaMult: 3, attackSpeedMult: 2 },   // staff becomes a sword: x3 melee damage, x3 reach, x3 depth (area), double swing speed
        earthquake: { damagePct: 0.75, bossDamagePct: 0.20, knockback: 520, bossKnockbackFactor: 0.5 },   // % of each enemy's MAX health; every enemy on screen is knocked back
        blizzard:   { duration: 10, speedFactor: 0.5, tickPct: 0.05, bossTickPct: 0.02 }   // all enemy movement speed x0.5 for the duration, and every second each enemy loses tickPct of its MAX health (bosses bossTickPct)
      }
    }
  },

  /* ---------------- REWARDS ---------------- */
  /* Percentages STACK additively on repeat picks. Keys the engine understands:
     heal (fraction of max hp), meleeDmg, rangeDmg, maxHp, powerReq (reduces bar requirement), auraHeal, dogs, ammoMax (not offered to Jones, who has no ammo) */
  rewards: {
    minor: [
      { id: 'potion',  icon: '\uD83E\uDDEA', name: 'Minor Potion',     desc: 'Heal 25% of your health.',          heal: 0.25 },
      { id: 'weapons', icon: '\u2694\uFE0F', name: 'Weapons Training', desc: 'Melee damage +20%.',                meleeDmg: 0.20 },
      { id: 'range',   icon: '\uD83C\uDFAF', name: 'Shooting Range',   desc: 'Ranged damage +20%.',               rangeDmg: 0.20 }
    ],
    major: [   // three of these seven are offered at random after each boss
      { id: 'iron',      icon: '\uD83D\uDCAA', name: 'Pumping Iron',     desc: 'Melee damage +100%.',               meleeDmg: 1.0 },
      { id: 'accuracy',  icon: '\uD83C\uDFF9', name: 'Learned Accuracy', desc: 'Ranged damage +100%.',              rangeDmg: 1.0 },
      { id: 'gains',     icon: '\u2764\uFE0F', name: 'Maximise Gains',   desc: 'Total health +100%.',               maxHp: 1.0 },
      { id: 'knowledge', icon: '\uD83E\uDDE0', name: 'New Knowledge',    desc: 'Power bar requirement -25%.',       powerReq: 0.25 },
      { id: 'aura',      icon: '\u2728',       name: 'Healing Aura',     desc: 'Heal 2% of health every 2 seconds.', auraHeal: 0.02 },
      { id: 'dog',       icon: '\uD83D\uDC15', name: 'Animal Companion', desc: 'A dog orbits you and bites enemies. More dogs each pick.', dogs: 1 },
      { id: 'bag',       icon: '\uD83C\uDF92', name: 'Bigger Bag',       desc: 'Ammo limit +100%.',                 ammoMax: 1.0 }
    ]
  },
  powerReqFloor: 0.10,         // the power bar can never need less than 10% of its base size
  aura: { interval: 2 },
  dogs: { damageFactor: 0.5, orbitRadius: 74, orbitSpeed: 2.4, hitCooldown: 0.5 },   // damage = factor x player's melee damage (with upgrades)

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
     dmg      : damage dealt by touching the player (x stage dmgMult). 0 = harmless to touch
     speed    : walking speed
     ai       : 'chase' walks at the player; 'ranged' keeps its distance (keepDist)
     swing    : melee swing instead of touch damage - { reach, windup, recover, dmg, cooldown }
     abilities: special moves, each on its own cooldown [min,max]; windup = warning time before it happens
                types: shoot (straight projectiles), lob (gravity-arc projectile: shot 'rock' or 'arrow'), grab (bandage that pulls you in),
                       summon, pounce, howl, suck, bats, slam (leaps out of sight and lands on a marked spot)                     */
  enemies: {
    zombie:        { sprite: 'zombie',         speed: 42,  dmg: 6,  hpMult: 1.0, ai: 'chase' },
    zombieThrower: { sprite: 'zombie_thrower', speed: 34,  dmg: 6,  hpMult: 1.0, ai: 'ranged', keepDist: 280,
                     abilities: [ { type: 'lob', shot: 'rock', interval: [2.6, 4], windup: 0.6, speed: 300, gravity: 520, dmg: 10 } ] },
    zombieRunner:  { sprite: 'zombie_runner',  speed: 105, dmg: 7,  hpMult: 0.8, ai: 'chase' },
    zombieBoss:    { sprite: 'zombie_boss',    boss: true, title: 'THE GRAVE HULK', speed: 34, dmg: 16, ai: 'chase' },

    mummy:         { sprite: 'mummy',          speed: 42,  dmg: 10, hpMult: 1.1, ai: 'chase' },
    mummyGrabber:  { sprite: 'mummy_grabber',  speed: 36,  dmg: 8,  hpMult: 1.1, ai: 'chase',
                     abilities: [ { type: 'grab', interval: [4, 6], windup: 0.6, range: [90, 400], speed: 360, dmg: 5, pullSpeed: 420, pullTime: 0.8 } ] },
    pharaoh:       { sprite: 'pharaoh',        speed: 34,  dmg: 10, hpMult: 1.5, ai: 'ranged', keepDist: 270,
                     abilities: [ { type: 'shoot', interval: [3.5, 5], windup: 0.7, count: 1, spread: 0, speed: 200, dmg: 12 } ] },
    pharaohBoss:   { sprite: 'pharaoh_boss',   boss: true, title: 'THE DUST PHARAOH', speed: 36, dmg: 16, ai: 'ranged', keepDist: 260,
                     abilities: [ { type: 'shoot',  interval: [2.6, 3.6], windup: 0.7, count: 5, spread: 0.22, speed: 200, dmg: 14 },
                                  { type: 'summon', interval: [12, 15],   windup: 1.0, spawn: ['mummy'], count: 3, max: 6 } ] },

    skeleton:      { sprite: 'skeleton',       speed: 105, dmg: 0,  hpMult: 1.0, ai: 'chase', swing: { reach: 62, windup: 0.5, recover: 0.45, dmg: 12, cooldown: 1.0 } },
    skeletonArcher:{ sprite: 'skeleton_archer', speed: 60, dmg: 0, hpMult: 0.9, ai: 'ranged', keepDist: 300,
                     abilities: [ { type: 'lob', shot: 'arrow', interval: [2.4, 3.6], windup: 0.7, speed: 420, gravity: 300, dmg: 10 } ] },
    werewolf:      { sprite: 'werewolf',       speed: 130, dmg: 10, hpMult: 1.4, ai: 'chase',
                     abilities: [ { type: 'pounce', interval: [3, 5], windup: 0.55, range: [120, 380], leapTime: 0.55, dmg: 16 } ] },
    werewolfBoss:  { sprite: 'werewolf_boss',  boss: true, title: 'THE ALPHA', speed: 120, dmg: 18, ai: 'chase',
                     abilities: [ { type: 'pounce', interval: [4, 6],   windup: 0.55, range: [120, 400], leapTime: 0.6, dmg: 24 },
                                  { type: 'howl',   interval: [14, 18], windup: 1.3 } ] },

    thrall:        { sprite: 'thrall',         speed: 45,  dmg: 12, hpMult: 1.0, ai: 'chase' },
    batMinion:     { sprite: 'bat',            flyer: true, speed: 190, dmg: 10, hpMult: 0.3, ai: 'flyer' },     // swoops down at the player, then flies off
    vampire:       { sprite: 'vampire',        speed: 58,  dmg: 10, hpMult: 1.4, ai: 'chase',
                     abilities: [ { type: 'suck', interval: [4, 6], windup: 0.45, range: [100, 320], leapTime: 0.55, tick: 0.5, tickDmg: 4, latchTime: 3, heal: 6, breakHits: 3 } ] },
    vampireBoss:   { sprite: 'vampire_boss',   boss: true, title: 'COUNT NOCTURNE', speed: 62, dmg: 18, ai: 'chase',
                     abilities: [ { type: 'suck', interval: [6, 8],   windup: 0.45, range: [100, 340], leapTime: 0.55, tick: 0.5, tickDmg: 6, latchTime: 3, heal: 20, breakHits: 4 },
                                  { type: 'bats', interval: [10, 13], windup: 1.0, count: 5, speed: 250, dmg: 12 } ] },

    cronenberg:    { sprite: 'cronenberg',     speed: 42,  dmg: 14, hpMult: 1.0, ai: 'chase' },
    imp:           { sprite: 'imp',            speed: 125, dmg: 10, hpMult: 0.9, ai: 'chase',
                     abilities: [ { type: 'pounce', interval: [2.5, 4], windup: 0.45, range: [100, 360], leapTime: 0.5, dmg: 14 } ] },
    tridentDemon:  { sprite: 'demon_trident',  speed: 40,  dmg: 10, hpMult: 1.2, ai: 'ranged', keepDist: 270,
                     abilities: [ { type: 'shoot', interval: [2.6, 4], windup: 0.7, count: 1, spread: 0, speed: 230, dmg: 14, kind: 'fire' } ] },
    dragonBoss:    { sprite: 'dragon_boss',    boss: true, title: 'THE INFERNAL WYRM', speed: 44, dmg: 22, ai: 'chase',
                     abilities: [ { type: 'shoot', interval: [3.0, 4.2], windup: 0.75, count: 3, spread: 0.26, speed: 240, dmg: 16, kind: 'fire' },
                                  { type: 'slam',  interval: [7, 9], windup: 0.6, riseTime: 0.35, airTime: 1.05, lockAt: 0.6, fallTime: 0.22, radius: 84, dmg: 45 } ] },

    bat:           { sprite: 'bat', speed: 250, dmg: 12, hp: 1 }      // spawned by vampire boss
  }
};
