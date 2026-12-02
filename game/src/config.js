// VOID GAMBLE — VOIDSLING v26 — config: the single source of truth.
//
// One sharp verb: GAMBLE. [G] bets the multiplier on one slingshot pass
// (PERFECT within 10 degrees doubles it, WIDE resets it to x1). [D] doubles
// the bet down: x4 if perfect, x0 if wide. [B] BURST and [O] ORBIT LOCK are
// the family defaults, priced and background. The boss is THE VOID KING, a
// creature with a face, eyes and a crown — never a disc with a rim and a
// label. The look is ILLUSTRATED: gradient washes, noise, texture, a
// creature boss, cratered rocks, a painted fireball comet. Nothing here is
// a flat circle.
//
// The Pillow renderer (/tmp/v26-render/render.py) reads SAVE, LEDGER,
// PALETTE and LAYOUT straight out of this file, so the shots can never
// drift from the frozen numbers. The canvas renderer (render.js) imports
// them too. One file, one truth.

export const W = 1280;
export const H = 720;

// The deterministic seed. mulberry32 below is the same in JS and in the
// Pillow renderer, so the star field agrees between the live canvas and
// the shots.
export const SEED = 26001;

/** mulberry32: a small deterministic generator. Same draws in JS and Python. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- the frozen save

export const SAVE = {
  wave: 11,
  waveOf: 12,
  waveName: 'GAMBLE',
  score: 119800,
  best: 124900,
  runs: 62,
  lives: 6,
  shards: 79,
  hull: 75,
  betsUsed: 2,
  betsMax: 3,
  winnings: 18400,
  mult: 4,
  bossHp: 5,
  bossHpMax: 9,
  timer: '0:55',
};

// The ledger. It sums exactly to SAVE.score; the sim asserts it.
export const LEDGER = [
  ['SLINGSHOT CHAIN', 31200],
  ['STAR SHARDS', 24500],
  ['GAMBLE WINNINGS', 18400],
  ['PERFECT PASSES', 14800],
  ['WAVE CLEARS', 12300],
  ['BOSS DAMAGE', 10100],
  ['FLARE DODGES', 8500],
];

// What the score would be without the gamble: 119800 - 18400.
export const WITHOUT_GAMBLE = 101400;

// ---------------------------------------------------------------- costs and rules

export const COST = {
  gamble: 10, // [G] GAMBLE: bet the multiplier on one pass
  doubleDown: 5, // [D] DOUBLE DOWN: x4 if perfect, x0 if wide
  burst: 10, // [B] BURST: clear the rocks near the comet
  lock: 5, // [O] ORBIT LOCK: hold the comet on its orbit
};

export const BETS_MAX = 3; // bets a run holds
export const PERFECT_DEG = 10; // a pass within this is PERFECT
export const GAMBLE_WIN = 9200; // score one perfect gamble win adds
export const DOUBLE_WIN = 18400; // score one perfect double-down win adds
export const FLARES_INCOMING = 2; // flares on the field
export const FLARE_SECONDS = 5; // seconds until a flare lands

// The pick-1-of-3 cards (decision shot) and the set bonus.
export const CARDS = [
  { name: 'CHEAPER GAMBLE', effect: 'BET COSTS 5, NOT 10', cost: 15 },
  { name: '+1 BET SLOT', effect: 'FOUR BETS A RUN, NOT THREE', cost: 20 },
  { name: 'SAFER BET', effect: 'WIDE PAYS ×2, NOT ×1', cost: 10 },
];
export const SET_BONUS = 'TWO GAMBLE CARDS — ONE BET IS FREE';

// ---------------------------------------------------------------- palette
// Near-black field, warm amber + teal washes, gold HUD. No lime (v25),
// no molten orange (v12), no ivory, no ice-blue, no near-white, no
// silver, no dark navy, no violet, no crimson, no emerald, no sapphire,
// no rose, no plum.

export const PALETTE = {
  field: '#07080D',
  fieldWarm: '#0D0A08',
  amber: '#F2A33C',
  amberDeep: '#B96A1B',
  amberBright: '#FFC46B',
  teal: '#2EC4B6',
  tealDeep: '#14655E',
  tealDark: '#0B2E2A',
  gold: '#FFD166',
  goldPale: '#FFE9A8',
  cream: '#FFF3D6',
  dim: '#8A7B5C',
  rockBase: '#4A3A2E',
  rockDark: '#2E2118',
  rockHi: '#C89B6A',
  flare: '#FF5A2A',
  flareHi: '#FF8A3D',
  bossBody: '#0E2A28',
  bossRim: '#F2A33C',
  eye: '#FFD166',
  pupil: '#1A0E02',
};

// ---------------------------------------------------------------- layout
// Every position the shots and the live canvas share. The banner lives in
// clear sky (y 56-118): no planet, rock, comet or boss ever enters it.
// The HUD row (y 128-168) is tight: few stats, big key numbers.

export const LAYOUT = {
  topbar: { y: 28, titleX: 28, rightX: 1252 },
  banner: { x: 640, y: 88, text: 'BET ×4 → ×8 OR ×1' },
  betLive: { x: 1120, y: 88 },
  hud: { y: 148, scoreX: 28, bestX: 340, livesX: 560, shardsX: 720, betsX: 900, multX: 1150 },
  boss: { x: 955, y: 470, w: 250, h: 280 },
  comet: { x: 470, y: 430, core: 26, glow: 95 },
  trail: { x0: 170, y0: 670, cx: 300, cy: 480, x1: 470, y1: 430 },
  planets: [
    { name: 'AURELIA', x: 295, y: 545, r: 72, kind: 'teal' },
    { name: 'OBSIDIAN', x: 1085, y: 235, r: 58, kind: 'amber' },
  ],
  rocks: [
    { x: 180, y: 300, r: 34 },
    { x: 620, y: 300, r: 26 },
    { x: 760, y: 620, r: 40 },
    { x: 560, y: 640, r: 22 },
    { x: 180, y: 620, r: 30 },
    { x: 880, y: 200, r: 24 },
    { x: 120, y: 470, r: 20 },
    { x: 700, y: 470, r: 30 },
  ],
  shards: [
    { x: 350, y: 480 },
    { x: 520, y: 380 },
    { x: 640, y: 350 },
    { x: 780, y: 420 },
    { x: 900, y: 330 },
    { x: 250, y: 380 },
    { x: 430, y: 640 },
    { x: 980, y: 640 },
    { x: 1120, y: 480 },
    { x: 150, y: 560 },
  ],
  flares: [
    { x1: 150, y1: 200, x2: 280, y2: 310 },
    { x1: 1240, y1: 290, x2: 1120, y2: 380 },
  ],
  stars: { tiny: 90, medium: 40, bright: 12 },
  cards: { y: 210, h: 380, w: 300, gap: 40 },
  ledgerPanel: { x: 340, y: 120, w: 600, h: 490 },
};

// HUD strings the checks look for (all eight must appear in the sources).
export const HUD_STRINGS = ['SCORE', 'WAVE 11', 'LIVES', 'SHARDS', 'HULL', 'BETS', 'WINNINGS', 'BOSS HP'];
