// VOID GAMBLE — physics: the comet's slingshot flight.
//
// The comet flies on inertia and bends around the planets' gravity wells.
// A pass is measured where the comet swings closest to a planet: the
// angle between its velocity there and the ideal slingshot line is the
// pass error, in degrees. A pass within PERFECT_DEG of ideal is PERFECT.
// All of it is deterministic: fixed dt, no wall clock, no randomness
// inside a step (the world is seeded once, in world.js).

import { LAYOUT } from './config.js';

export const G = 90000; // gravity strength of one planet well
export const DT = 1 / 60; // fixed step, 60 frames a second
export const COMET_RADIUS = 14; // the comet's hit radius
export const WELL_RADIUS = 190; // a planet's slingshot well
export const SHARD_RADIUS = 16; // a shard's pickup radius
export const ROCK_HIT = 26; // a rock hit costs this much hull

/** A fresh comet, parked at the layout's comet spot, at rest. */
export function makeComet() {
  return {
    x: LAYOUT.comet.x,
    y: LAYOUT.comet.y,
    vx: 0,
    vy: 0,
    angle: 0, // flight angle, degrees
    closest: Infinity, // closest approach to any planet this pass
    closestAngle: 0, // flight angle at that closest approach
    inWell: false, // inside a planet's well right now
    passed: false, // this pass already resolved
  };
}

/** One fixed step: gravity from every planet, then move. */
export function stepComet(comet, planets, dt = DT) {
  for (const p of planets) {
    const dx = p.x - comet.x;
    const dy = p.y - comet.y;
    const d2 = dx * dx + dy * dy;
    const d = Math.sqrt(d2) || 1;
    const pull = G / Math.max(d2, 900);
    comet.vx += (dx / d) * pull * dt;
    comet.vy += (dy / d) * pull * dt;
    if (d < WELL_RADIUS) {
      comet.inWell = true;
      if (d < comet.closest) {
        comet.closest = d;
        comet.closestAngle = Math.atan2(comet.vy, comet.vx) * 180 / Math.PI;
      }
    }
  }
  comet.x += comet.vx * dt;
  comet.y += comet.vy * dt;
  comet.angle = Math.atan2(comet.vy, comet.vx) * 180 / Math.PI;
  return comet;
}

/** The pass error, in degrees: how far the closest approach's flight
 *  angle sits from the ideal slingshot line (90 degrees off the planet).
 *  Null when the comet never entered a well. */
export function passError(comet, planet) {
  if (!comet.inWell || comet.closest === Infinity) return null;
  const ideal = Math.atan2(comet.y - planet.y, comet.x - planet.x) * 180 / Math.PI + 90;
  let err = Math.abs(comet.closestAngle - ideal) % 360;
  if (err > 180) err = 360 - err;
  return err;
}

/** True when the comet is inside the field (it never leaves: the edge
 *  bounces it back, softly, so a run cannot fly off-screen). */
export function inField(comet, w, h) {
  return comet.x >= 0 && comet.x <= w && comet.y >= 0 && comet.y <= h;
}

/** Bounce the comet off the field edge, keeping its speed. */
export function bounceEdge(comet, w, h) {
  if (comet.x < COMET_RADIUS) {
    comet.x = COMET_RADIUS;
    comet.vx = Math.abs(comet.vx);
  }
  if (comet.x > w - COMET_RADIUS) {
    comet.x = w - COMET_RADIUS;
    comet.vx = -Math.abs(comet.vx);
  }
  if (comet.y < COMET_RADIUS) {
    comet.y = COMET_RADIUS;
    comet.vy = Math.abs(comet.vy);
  }
  if (comet.y > h - COMET_RADIUS) {
    comet.y = h - COMET_RADIUS;
    comet.vy = -Math.abs(comet.vy);
  }
  return comet;
}

/** True when the comet touches a rock (centre distance under the radii). */
export function hitsRock(comet, rock) {
  const dx = comet.x - rock.x;
  const dy = comet.y - rock.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  return d < COMET_RADIUS + rock.r;
}

/** True when the comet touches a shard. */
export function hitsShard(comet, shard) {
  const dx = comet.x - shard.x;
  const dy = comet.y - shard.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  return d < COMET_RADIUS + SHARD_RADIUS;
}
