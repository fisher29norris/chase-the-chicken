/* ============================================================
   DIFFICULTY: this is the only file you need to tweak.
   Too hard?  Lower chicken.speed or raise dive.reach.
   Too easy?  Do the opposite. Small steps (about 5%) go a long way.
   Units: the yard is always 400 wide, so speed 200 = half a yard per second.
   ============================================================ */
const CONFIG = {
  round: { seconds: 60, catchBonus: 2 },

  farmer: { speed: 182, mudFactor: 0.5 },

  dive: {
    speed: 405,        // how fast the lunge is
    time: 0.25,        // how long the lunge lasts, in seconds
    reach: 36,         // catch radius while diving
    missPenalty: 0.75, // seconds spent face down after a miss
    runReach: 23,      // catch radius when just running into the chicken
  },

  chicken: {
    speed: 180,        // sprint speed of the first chicken
    speedPerCatch: 0.025, // each catch makes the next one this much faster (2.5%)
    maxSpeedUp: 1.35,  // ...up to this multiple
    noticeRange: 130,  // how close you get before the first one bolts
    stamina: 1.7,      // seconds of sprinting before it has to catch its breath
    staminaPerCatch: 0.07,
    maxStamina: 2.9,
    tiredTime: 1.15,   // seconds spent puffing at reduced speed
    tiredFactor: 0.56,
    dodge: 0.18,       // chance to sidestep a dive...
    dodgePerCatch: 0.035,
    maxDodge: 0.55,
    fake: 0.24,        // chance (per opportunity) to fake you out
    fakePerCatch: 0.04,
    maxFake: 0.6,
  },

  /* Personalities multiply the numbers above, so each bird needs its own approach. */
  types: {
    classic:  { speed: 1, stamina: 1, tired: 1, tiredFactor: 1, turn: 13, notice: 1 },
    sprinter: { speed: 1.34, stamina: .62, tired: 1.75, tiredFactor: .55, turn: 6.5, notice: 1.12, dodge: .1, fake: 0 }, // outlast her, pounce while she puffs
    faker:    { speed: .92, stamina: 1.2, tired: .8, tiredFactor: 1, turn: 15, notice: .92, dodge: .8, fake: 1 },          // dodges dives: run her down
    possum:   { speed: 1.02, stamina: 1, tired: 1, tiredFactor: 1, turn: 13, notice: 1.05, dodge: .15, fake: .1 },         // plays dead: stop, wait for the peek, then dive
  },
  /* Chicken Run lands */
  thrower: { speed: 1.02, range: 270, every: 2.3, ball: 205, freeze: .8 },
  ghost: { speed: .96, solid: 1.5, faded: 1.5 },
  ice: { grip: 2.3, diveLonger: 1.35 },
  lantern: 150,

  boss: { every: 10, hits: 3, points: 10, extraSeconds: 3, speed: .84, stompRange: 66 },

  combo: { window: 6, max: 5 },

  golden: { points: 5, speedFactor: 1.08, stays: 10 },
  rooster: { speed: 132, stays: 8, knockout: 0.85 },
};
