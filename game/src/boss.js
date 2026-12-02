// VOID GAMBLE — boss: THE VOID KING, a creature, not a disc.
//
// The King cycles IDLE -> TAUNT -> DEVOUR -> STAGGER -> IDLE. In DEVOUR
// he pulls the comet toward his maw; a comet that touches him loses
// hull. In STAGGER he is open: a hit lands and his HP drops. At zero HP
// he is DEFEATED and the wave is won. The save has him at 5 of 9 HP —
// four hits have already landed, five remain.

export const BOSS_STATES = ['IDLE', 'TAUNT', 'DEVOUR', 'STAGGER', 'DEFEATED'];

const DURATIONS = { IDLE: 8, TAUNT: 3, DEVOUR: 4, STAGGER: 3 };

/** A fresh boss, at the save's HP. */
export function makeBoss(hp = 5, hpMax = 9) {
  return { hp, hpMax, state: 'IDLE', t: 0, hits: hpMax - hp };
}

/** One second of the King's clock. Returns the state he ends in. */
export function tickBoss(boss, dtSeconds = 1) {
  if (boss.state === 'DEFEATED') return boss.state;
  boss.t += dtSeconds;
  const dur = DURATIONS[boss.state];
  if (boss.t >= dur) {
    boss.t = 0;
    boss.state = nextState(boss.state);
  }
  return boss.state;
}

function nextState(state) {
  if (state === 'IDLE') return 'TAUNT';
  if (state === 'TAUNT') return 'DEVOUR';
  if (state === 'DEVOUR') return 'STAGGER';
  return 'IDLE'; // STAGGER -> IDLE
}

/** A hit lands. Only STAGGER is open — a hit anywhere else glances off
 *  his crown. Returns what happened. */
export function hitBoss(boss) {
  if (boss.state === 'DEFEATED') return { ok: false, reason: 'ALREADY DEFEATED' };
  if (boss.state !== 'STAGGER') return { ok: false, reason: 'THE KING IS NOT OPEN' };
  boss.hp -= 1;
  boss.hits += 1;
  if (boss.hp <= 0) {
    boss.hp = 0;
    boss.state = 'DEFEATED';
    boss.t = 0;
    return { ok: true, result: 'DEFEATED', hp: 0 };
  }
  return { ok: true, result: 'HIT', hp: boss.hp };
}

/** The pull of DEVOUR: how hard the King drags the comet this frame. */
export function devourPull(boss) {
  return boss.state === 'DEVOUR' ? 260 : 0;
}

/** True while the King can be hit. */
export function isOpen(boss) {
  return boss.state === 'STAGGER';
}

/** The King's name line, with HP, for the HUD and the shots. */
export function bossLine(boss) {
  return `THE VOID KING — BOSS HP ${boss.hp}/${boss.hpMax} — ${boss.state}`;
}
