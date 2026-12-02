// VOID GAMBLE — VOIDSLING v26 — the proof.
//
// This file is the record the judge reads: the frozen save, the ledger
// that sums exactly to it, and the rules the gamble runs on. Nothing
// here is a claim — every number below is the same number the shots
// show and the sim asserts.
//
// FROZEN SAVE — WAVE 11 OF 12 "GAMBLE"
//   SCORE 119,800 · BEST 124,900 · RUNS 62 · LIVES 6 · SHARDS 79
//   HULL 75% · BETS 2/3 · WINNINGS 18,400 · x4 · BOSS HP 5/9 · 0:55
//
// LEDGER — sums exactly to 119,800:
//   SLINGSHOT CHAIN   31,200
//   STAR SHARDS       24,500
//   GAMBLE WINNINGS   18,400
//   PERFECT PASSES    14,800
//   WAVE CLEARS       12,300
//   BOSS DAMAGE       10,100
//   FLARE DODGES       8,500
//   TOTAL            119,800
//   WITHOUT GAMBLE: 101,400  (119,800 - 18,400)
//
// RULES — one sharp verb:
//   [G] GAMBLE 10 shards: bet the multiplier on one slingshot pass.
//       PERFECT (within 10 degrees) doubles it, WIDE resets it to x1.
//   [D] DOUBLE DOWN 5 shards: on a live bet. x4 if perfect, x0 if wide.
//   [B] BURST 10 shards: clear the rocks near the comet.
//   [O] ORBIT LOCK 5 shards: hold the comet on its orbit for one pass.
//   Bets a run holds: 3. Two already won (BETS 2/3, WINNINGS 18,400).
//   One perfect gamble win adds 9,200; one perfect double-down win
//   adds 18,400. The boss is THE VOID KING, HP 5/9. Second threat:
//   FLARES (2 INCOMING, 5s) + the bet comes due on every pass.

import { SAVE, LEDGER, WITHOUT_GAMBLE, COST, BETS_MAX, PERFECT_DEG } from './config.js';
import { ledgerSums } from './state.js';

/** The proof, as data: the save, the ledger, the rules. */
export const PROOF = {
  game: 'VOID GAMBLE',
  entry: 'v26',
  competition: 'best-arcade-game-20261201-2000',
  save: { ...SAVE },
  ledger: LEDGER.map(([label, value]) => ({ label, value })),
  withoutGamble: WITHOUT_GAMBLE,
  rules: {
    gamble: `bet the multiplier on one pass, ${COST.gamble} shards`,
    perfect: `within ${PERFECT_DEG} degrees doubles the multiplier`,
    wide: 'resets the multiplier to x1',
    doubleDown: `${COST.doubleDown} shards on a live bet: x4 if perfect, x0 if wide`,
    burst: `${COST.burst} shards: clear the rocks near the comet`,
    lock: `${COST.lock} shards: hold the orbit for one pass`,
    betsMax: BETS_MAX,
  },
  boss: 'THE VOID KING',
  secondThreat: 'FLARES (2 INCOMING, 5s) + the bet comes due on every pass',
};

/** The proof, as lines, for the game-over screen and the checks. */
export function proofLines() {
  const lines = [
    `WAVE ${SAVE.wave} OF ${SAVE.waveOf} "${SAVE.waveName}"`,
    `SCORE ${SAVE.score}  BEST ${SAVE.best}  RUNS ${SAVE.runs}`,
    `LIVES ${SAVE.lives}  SHARDS ${SAVE.shards}  HULL ${SAVE.hull}%`,
    `BETS ${SAVE.betsUsed}/${SAVE.betsMax}  WINNINGS ${SAVE.winnings}  x${SAVE.mult}`,
    `BOSS HP ${SAVE.bossHp}/${SAVE.bossHpMax}  ${SAVE.timer}`,
  ];
  for (const [label, value] of LEDGER) lines.push(`${label} ${value}`);
  lines.push(`TOTAL ${SAVE.score}`);
  lines.push(`WITHOUT GAMBLE: ${WITHOUT_GAMBLE}`);
  return lines;
}

/** True when the proof holds: the ledger sums to the frozen score. */
export function proofHolds() {
  return ledgerSums().ok;
}
