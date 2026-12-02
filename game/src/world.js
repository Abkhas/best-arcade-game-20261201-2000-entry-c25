// VOID GAMBLE — world: the field, built once from the seed.
//
// Planets, rocks, shards and flares come straight from config.js's
// LAYOUT, so the live canvas and the Pillow shots can never disagree
// about where anything sits. The star field is the only generated part:
// mulberry32(SEED) draws it in one fixed order (tiny, then medium, then
// bright), so the canvas and the shots draw the same sky.

import { LAYOUT, SEED, W, H, mulberry32 } from './config.js';

/** The whole field: planets, rocks, shards, flares, stars, boss spot. */
export function makeWorld(seed = SEED) {
  const rnd = mulberry32(seed);
  const stars = [];
  const counts = LAYOUT.stars;
  for (let i = 0; i < counts.tiny; i++) {
    stars.push({ x: 20 + rnd() * (W - 40), y: 180 + rnd() * (H - 200), r: 1, a: 0.35 + rnd() * 0.3, layer: 'tiny' });
  }
  for (let i = 0; i < counts.medium; i++) {
    stars.push({ x: 20 + rnd() * (W - 40), y: 180 + rnd() * (H - 200), r: 2, a: 0.5 + rnd() * 0.35, layer: 'medium' });
  }
  for (let i = 0; i < counts.bright; i++) {
    stars.push({ x: 40 + rnd() * (W - 80), y: 200 + rnd() * (H - 240), r: 3, a: 0.9, layer: 'bright' });
  }
  return {
    seed,
    planets: LAYOUT.planets.map((p) => ({ ...p })),
    rocks: LAYOUT.rocks.map((r) => ({ ...r, hit: false })),
    shards: LAYOUT.shards.map((s) => ({ ...s, taken: false })),
    flares: LAYOUT.flares.map((f) => ({ ...f, seconds: 5 })),
    stars,
    boss: { ...LAYOUT.boss },
    cometSpot: { ...LAYOUT.comet },
    trail: { ...LAYOUT.trail },
  };
}

/** How many shards are still on the field. */
export function shardsLeft(world) {
  return world.shards.filter((s) => !s.taken).length;
}

/** How many rocks are still a threat. */
export function rocksLeft(world) {
  return world.rocks.filter((r) => !r.hit).length;
}

/** The first five star draws, for the cross-check with the renderer. */
export function starDraws(seed = SEED) {
  const rnd = mulberry32(seed);
  const out = [];
  for (let i = 0; i < 5; i++) out.push(rnd());
  return out;
}
