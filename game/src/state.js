// VOID GAMBLE — state: the run, from the frozen save.
//
// The save is the authority: every number on the shots comes from SAVE.
// The state starts at the save and only moves by the rules in gamble.js,
// boss.js and input.js. Nothing here invents a number.

import { SAVE, LEDGER } from './config.js';

/** A fresh run, at the frozen save. */
export function createState() {
  return {
    wave: SAVE.wave,
    waveOf: SAVE.waveOf,
    waveName: SAVE.waveName,
    score: SAVE.score,
    best: SAVE.best,
    runs: SAVE.runs,
    lives: SAVE.lives,
    shards: SAVE.shards,
    hull: SAVE.hull,
    betsUsed: SAVE.betsUsed,
    betsMax: SAVE.betsMax,
    betsWon: 2, // two of the three bets already won
    winnings: SAVE.winnings,
    mult: SAVE.mult,
    bossHp: SAVE.bossHp,
    bossHpMax: SAVE.bossHpMax,
    timer: SAVE.timer,
    timerSeconds: 55,
    bet: null, // the live bet, or null: { kind, doubled, cost }
    phase: 'play', // play | pick | over | moment
    frame: 0,
    over: false,
  };
}

/** The ledger, as the game-over screen shows it. */
export function ledgerLines() {
  return LEDGER.map(([label, value]) => ({ label, value }));
}

/** True when the ledger sums exactly to the frozen score. */
export function ledgerSums() {
  const sum = LEDGER.reduce((n, [, v]) => n + v, 0);
  return { sum, score: SAVE.score, ok: sum === SAVE.score };
}

/** Add score, and keep BEST honest (best is the best run ever). */
export function addScore(state, n) {
  state.score += n;
  if (state.score > state.best) state.best = state.score;
  return state.score;
}

/** Spend shards. Refuses when the purse is short. */
export function spendShards(state, cost) {
  if (state.shards < cost) return { ok: false, reason: 'NOT ENOUGH SHARDS' };
  state.shards -= cost;
  return { ok: true, left: state.shards };
}

/** Hull damage. At zero hull a life goes; at zero lives the run ends. */
export function damageHull(state, n) {
  state.hull -= n;
  if (state.hull <= 0) {
    state.hull = 0;
    state.lives -= 1;
    if (state.lives <= 0) {
      state.lives = 0;
      state.over = true;
      state.phase = 'over';
    } else {
      state.hull = 100;
    }
  }
  return { hull: state.hull, lives: state.lives, over: state.over };
}

/** One second of the run clock. At zero the wave ends in a pick. */
export function tickTimer(state) {
  if (state.timerSeconds > 0) state.timerSeconds -= 1;
  const s = state.timerSeconds;
  state.timer = `0:${String(s).padStart(2, '0')}`;
  if (s === 0 && state.phase === 'play') state.phase = 'pick';
  return state.timer;
}

/** The HUD line, one string, for the checks. */
export function hudLine(state) {
  return `SCORE ${state.score} WAVE ${state.wave} LIVES ${state.lives} SHARDS ${state.shards} HULL ${state.hull}% BETS ${state.betsUsed}/${state.betsMax} WINNINGS ${state.winnings} BOSS HP ${state.bossHp}/${state.bossHpMax}`;
}
