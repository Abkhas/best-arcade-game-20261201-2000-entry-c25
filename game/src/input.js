// VOID GAMBLE — input: one key, one action.
//
// [G] GAMBLE, [D] DOUBLE DOWN, [B] BURST, [O] ORBIT LOCK — four keys,
// all distinct, no collision. On the pick screen, 1 / 2 / 3 buys a card.
// Every key either lands or refuses with a reason; nothing happens
// silently, and a refusal never spends shards.

import { placeGamble, placeDoubleDown, burst, orbitLock } from './gamble.js';
import { CARDS } from './config.js';
import { spendShards } from './state.js';

/** Handle one key press. Needs the world and comet for BURST. */
export function handleKey(state, world, comet, key) {
  const k = String(key).toLowerCase();
  if (state.phase === 'pick') return handlePick(state, k);
  if (state.phase === 'over') {
    if (k === 'r') return { ok: true, action: 'RESTART' };
    return { ok: false, reason: 'RUN OVER — PRESS R' };
  }
  if (k === 'g') return { action: 'GAMBLE', ...placeGamble(state) };
  if (k === 'd') return { action: 'DOUBLE DOWN', ...placeDoubleDown(state) };
  if (k === 'b') return { action: 'BURST', ...burst(state, world, comet) };
  if (k === 'o') return { action: 'ORBIT LOCK', ...orbitLock(state) };
  return { ok: false, reason: 'NO SUCH KEY' };
}

/** Buy a card on the pick screen: 1, 2 or 3. */
export function handlePick(state, key) {
  const n = Number(key);
  if (n !== 1 && n !== 2 && n !== 3) return { ok: false, reason: 'PICK 1, 2 OR 3' };
  const card = CARDS[n - 1];
  const paid = spendShards(state, card.cost);
  if (!paid.ok) return { ok: false, reason: paid.reason };
  state.picked = card.name;
  state.phase = 'play';
  return { ok: true, action: 'PICK', card: card.name, shards: state.shards };
}

/** The keys line, for the cover's legend. */
export function keysLine() {
  return '[G] GAMBLE 10  ·  [D] DOUBLE DOWN 5  ·  [B] BURST 10  ·  [O] LOCK 5';
}
