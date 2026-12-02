// VOID GAMBLE — gamble: the one sharp verb.
//
// [G] GAMBLE (10 shards) bets the multiplier on one slingshot pass:
// PERFECT (within PERFECT_DEG) doubles it, WIDE resets it to x1. [D]
// DOUBLE DOWN (5 shards) rides on a live gamble bet: x4 if perfect,
// x0 if wide. [B] BURST (10) clears the rocks near the comet. [O]
// ORBIT LOCK (5) holds the comet on its orbit for one pass.
//
// Every action either lands or refuses with a reason. A refusal never
// spends shards and never touches the multiplier. The bet comes due on
// the next pass — never later, never silently.

import { COST, BETS_MAX, PERFECT_DEG, GAMBLE_WIN, DOUBLE_WIN } from './config.js';
import { spendShards, addScore } from './state.js';

/** Place a gamble bet. Refuses when the purse is short, a bet is already
 *  live, or the run's three bets are spent. */
export function placeGamble(state) {
  if (state.bet !== null) return { ok: false, reason: 'A BET IS ALREADY LIVE' };
  if (state.betsUsed >= BETS_MAX) return { ok: false, reason: 'NO BETS LEFT THIS RUN' };
  const paid = spendShards(state, COST.gamble);
  if (!paid.ok) return { ok: false, reason: paid.reason };
  state.bet = { kind: 'gamble', doubled: false, cost: COST.gamble };
  state.betsUsed += 1;
  return { ok: true, bet: state.bet, shards: state.shards };
}

/** Double down on the live gamble bet. Refuses without a live bet, when
 *  it is already doubled, or when the purse is short. */
export function placeDoubleDown(state) {
  if (state.bet === null || state.bet.kind !== 'gamble') {
    return { ok: false, reason: 'NO LIVE GAMBLE TO DOUBLE' };
  }
  if (state.bet.doubled) return { ok: false, reason: 'ALREADY DOUBLED DOWN' };
  const paid = spendShards(state, COST.doubleDown);
  if (!paid.ok) return { ok: false, reason: paid.reason };
  state.bet.doubled = true;
  state.bet.cost += COST.doubleDown;
  return { ok: true, bet: state.bet, shards: state.shards };
}

/** Resolve the live bet on a pass of the given error, in degrees.
 *  PERFECT pays, WIDE wipes. Returns the outcome; the bet is spent
 *  either way. Without a live bet there is nothing to resolve. */
export function resolvePass(state, angleErrorDeg) {
  if (state.bet === null) return { ok: false, reason: 'NO BET LIVE' };
  const bet = state.bet;
  state.bet = null;
  const perfect = angleErrorDeg <= PERFECT_DEG;
  if (perfect) {
    const factor = bet.doubled ? 4 : 2;
    state.mult = state.mult * factor;
    const win = bet.doubled ? DOUBLE_WIN : GAMBLE_WIN;
    state.winnings += win;
    state.betsWon += 1;
    addScore(state, win);
    return { ok: true, result: 'PERFECT', factor, mult: state.mult, win, score: state.score };
  }
  state.mult = bet.doubled ? 0 : 1;
  return { ok: true, result: 'WIDE', factor: bet.doubled ? 0 : 1, mult: state.mult, win: 0, score: state.score };
}

/** [B] BURST: clear the rocks near the comet. Refuses when short. */
export function burst(state, world, comet) {
  const paid = spendShards(state, COST.burst);
  if (!paid.ok) return { ok: false, reason: paid.reason };
  let cleared = 0;
  for (const rock of world.rocks) {
    if (rock.hit) continue;
    const dx = rock.x - comet.x;
    const dy = rock.y - comet.y;
    if (Math.sqrt(dx * dx + dy * dy) < 220) {
      rock.hit = true;
      cleared += 1;
    }
  }
  addScore(state, cleared * 100);
  return { ok: true, cleared, score: state.score, shards: state.shards };
}

/** [O] ORBIT LOCK: hold the comet on its orbit for one pass. Refuses
 *  when short, or when a lock is already holding. */
export function orbitLock(state) {
  if (state.locked) return { ok: false, reason: 'LOCK ALREADY HOLDING' };
  const paid = spendShards(state, COST.lock);
  if (!paid.ok) return { ok: false, reason: paid.reason };
  state.locked = true;
  return { ok: true, shards: state.shards };
}

/** Release the orbit lock after a pass. */
export function releaseLock(state) {
  state.locked = false;
  return state;
}
