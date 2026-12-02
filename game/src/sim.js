// VOID GAMBLE — sim: the headless logic test.
//
// Run: node src/sim.js (from game/). No network, no files, no DOM.
// It asserts the ledger, the gamble, the double-down, burst and lock,
// the boss machine, and 600 frames of physics — then prints SIM OK and
// exits 0. A failed assertion prints what broke and exits 1.

import { SAVE, LEDGER, WITHOUT_GAMBLE, COST, BETS_MAX, PERFECT_DEG, GAMBLE_WIN, DOUBLE_WIN, SEED, mulberry32 } from './config.js';
import { makeWorld, shardsLeft, rocksLeft, starDraws } from './world.js';
import { createState, ledgerSums, spendShards, damageHull, tickTimer, hudLine } from './state.js';
import { placeGamble, placeDoubleDown, resolvePass, burst, orbitLock, releaseLock } from './gamble.js';
import { makeBoss, tickBoss, hitBoss, devourPull, isOpen, bossLine } from './boss.js';
import { makeComet, stepComet, bounceEdge, hitsRock, hitsShard, passError, DT } from './physics.js';

let n = 0;
let ok = 0;
const fails = [];

function check(name, got, want) {
  n += 1;
  if (got === want) {
    ok += 1;
  } else {
    fails.push(`${name}: got ${got}, want ${want}`);
  }
}

function checkTrue(name, got) {
  check(name, got === true, true);
}

// ---------------------------------------------------------------- the ledger
const ls = ledgerSums();
check('ledger sums to score', ls.sum, 119800);
check('ledger score is the frozen score', ls.score, SAVE.score);
checkTrue('ledger ok', ls.ok);
check('without gamble', WITHOUT_GAMBLE, 101400);
check('ledger has seven rows', LEDGER.length, 7);

// ---------------------------------------------------------------- the save
check('save score', SAVE.score, 119800);
check('save best', SAVE.best, 124900);
check('save runs', SAVE.runs, 62);
check('save lives', SAVE.lives, 6);
check('save shards', SAVE.shards, 79);
check('save hull', SAVE.hull, 75);
check('save bets used', SAVE.betsUsed, 2);
check('save bets max', SAVE.betsMax, 3);
check('save winnings', SAVE.winnings, 18400);
check('save mult', SAVE.mult, 4);
check('save boss hp', SAVE.bossHp, 5);
check('save boss hp max', SAVE.bossHpMax, 9);
check('save wave', SAVE.wave, 11);
check('save timer', SAVE.timer, '0:55');

// ---------------------------------------------------------------- the world
const world = makeWorld();
check('world planets', world.planets.length, 2);
check('world rocks', world.rocks.length, 8);
check('world shards', world.shards.length, 10);
check('world flares', world.flares.length, 2);
check('world stars', world.stars.length, 142);
check('shards left at start', shardsLeft(world), 10);
check('rocks left at start', rocksLeft(world), 8);
check('world seed', world.seed, SEED);

// The RNG cross-check: the renderer must draw the same five numbers.
const draws = starDraws();
console.log(`RNG first five: ${draws.map((d) => d.toFixed(6)).join(' ')}`);
const again = mulberry32(SEED);
checkTrue('rng deterministic', again() === draws[0] && again() === draws[1]);

// ---------------------------------------------------------------- the gamble
let s = createState();
check('state starts at the save', s.score, 119800);
check('state mult starts x4', s.mult, 4);
check('state bets used starts 2', s.betsUsed, 2);

let g = placeGamble(s);
checkTrue('gamble places', g.ok);
check('gamble costs 10 shards', s.shards, 69);
check('gamble uses the third bet', s.betsUsed, 3);
checkTrue('a bet is live', s.bet !== null);

g = placeGamble(s);
checkTrue('second gamble refuses while live', !g.ok);
check('second gamble reason', g.reason, 'A BET IS ALREADY LIVE');

let r = resolvePass(s, 6);
checkTrue('perfect pass resolves', r.ok);
check('perfect result', r.result, 'PERFECT');
check('perfect doubles x4 to x8', r.mult, 8);
check('perfect win is 9200', r.win, GAMBLE_WIN);
check('perfect win adds score', s.score, 119800 + 9200);
check('perfect win adds winnings', s.winnings, 18400 + 9200);
check('bets won is now 3', s.betsWon, 3);
checkTrue('bet spent after resolve', s.bet === null);

g = placeGamble(s);
checkTrue('fourth gamble refuses: no bets left', !g.ok);
check('fourth gamble reason', g.reason, 'NO BETS LEFT THIS RUN');

// Wide: a fresh state, one bet left.
s = createState();
s.betsUsed = 2;
placeGamble(s);
r = resolvePass(s, 40);
check('wide result', r.result, 'WIDE');
check('wide resets x4 to x1', r.mult, 1);
check('wide wins nothing', r.win, 0);
check('wide keeps the score', s.score, 119800);

// Double down: x4 perfect, x0 wide.
s = createState();
s.betsUsed = 2;
placeGamble(s);
let d = placeDoubleDown(s);
checkTrue('double down places', d.ok);
check('double down costs 5 more', s.shards, 79 - 10 - 5);
checkTrue('bet is doubled', s.bet.doubled);
d = placeDoubleDown(s);
checkTrue('second double refuses', !d.ok);
check('second double reason', d.reason, 'ALREADY DOUBLED DOWN');
r = resolvePass(s, 4);
check('double perfect result', r.result, 'PERFECT');
check('double perfect x4 from x4 is x16', r.mult, 16);
check('double perfect win is 18400', r.win, DOUBLE_WIN);

s = createState();
s.betsUsed = 2;
placeGamble(s);
placeDoubleDown(s);
r = resolvePass(s, 90);
check('double wide result', r.result, 'WIDE');
check('double wide zeroes the multiplier', r.mult, 0);

d = placeDoubleDown(createState());
checkTrue('double without a live bet refuses', !d.ok);
check('double without bet reason', d.reason, 'NO LIVE GAMBLE TO DOUBLE');

r = resolvePass(createState(), 5);
checkTrue('resolve without a bet refuses', !r.ok);
check('resolve without bet reason', r.reason, 'NO BET LIVE');

// Short purse refuses and spends nothing.
s = createState();
s.shards = 4;
g = placeGamble(s);
checkTrue('gamble with 4 shards refuses', !g.ok);
check('gamble refusal reason', g.reason, 'NOT ENOUGH SHARDS');
check('refusal spends nothing', s.shards, 4);

// ---------------------------------------------------------------- burst + lock
s = createState();
const w2 = makeWorld();
const c2 = makeComet();
c2.x = 180;
c2.y = 300;
let b = burst(s, w2, c2);
checkTrue('burst places', b.ok);
check('burst costs 10', s.shards, 69);
checkTrue('burst clears the rock at the comet', b.cleared >= 1);
s.shards = 2;
b = burst(s, w2, c2);
checkTrue('burst with 2 shards refuses', !b.ok);
check('burst refusal spends nothing', s.shards, 2);

s = createState();
let l = orbitLock(s);
checkTrue('lock places', l.ok);
check('lock costs 5', s.shards, 74);
l = orbitLock(s);
checkTrue('second lock refuses', !l.ok);
check('second lock reason', l.reason, 'LOCK ALREADY HOLDING');
releaseLock(s);
l = orbitLock(s);
checkTrue('lock places again after release', l.ok);
s.shards = 1;
s.locked = false;
l = orbitLock(s);
checkTrue('lock with 1 shard refuses', !l.ok);

// ---------------------------------------------------------------- the boss
let boss = makeBoss(5, 9);
check('boss starts IDLE', boss.state, 'IDLE');
check('boss hp 5 of 9', boss.hp, 5);
check('boss hits already landed', boss.hits, 4);
check('devour pulls nothing while idle', devourPull(boss), 0);
checkTrue('boss not open while idle', !isOpen(boss));
let h = hitBoss(boss);
checkTrue('hit while idle refuses', !h.ok);
check('hit while idle reason', h.reason, 'THE KING IS NOT OPEN');

let st = tickBoss(boss, 8);
check('idle 8s becomes TAUNT', st, 'TAUNT');
st = tickBoss(boss, 3);
check('taunt 3s becomes DEVOUR', st, 'DEVOUR');
check('devour pulls 260', devourPull(boss), 260);
st = tickBoss(boss, 4);
check('devour 4s becomes STAGGER', st, 'STAGGER');
checkTrue('boss open in stagger', isOpen(boss));
h = hitBoss(boss);
checkTrue('hit in stagger lands', h.ok);
check('hit drops hp to 4', boss.hp, 4);
check('hit counts', boss.hits, 5);
st = tickBoss(boss, 3);
check('stagger 3s becomes IDLE', st, 'IDLE');
check('boss line names the king', bossLine(boss).startsWith('THE VOID KING'), true);

// Defeat: five hits from 5 HP.
boss = makeBoss(5, 9);
boss.state = 'STAGGER';
for (let i = 0; i < 5; i++) {
  if (boss.state !== 'STAGGER' && boss.state !== 'DEFEATED') boss.state = 'STAGGER';
  hitBoss(boss);
}
check('five hits defeat the king', boss.state, 'DEFEATED');
check('defeated hp is 0', boss.hp, 0);
h = hitBoss(boss);
checkTrue('hit after defeat refuses', !h.ok);

// ---------------------------------------------------------------- state rules
s = createState();
const dmg = damageHull(s, 26);
check('rock hit costs 26 hull', dmg.hull, 49);
check('lives stay 6 after one hit', dmg.lives, 6);
damageHull(s, 49);
check('hull zero spends a life', s.lives, 5);
check('hull refills after a lost life', s.hull, 100);
s.lives = 1;
s.hull = 10;
damageHull(s, 10);
checkTrue('last life lost ends the run', s.over);
check('phase is over', s.phase, 'over');

s = createState();
const t = tickTimer(s);
check('timer ticks to 0:54', t, '0:54');
const hud = hudLine(s);
checkTrue('hud names SCORE', hud.includes('SCORE'));
checkTrue('hud names WAVE 11', hud.includes('WAVE 11'));
checkTrue('hud names LIVES', hud.includes('LIVES'));
checkTrue('hud names SHARDS', hud.includes('SHARDS'));
checkTrue('hud names HULL', hud.includes('HULL'));
checkTrue('hud names BETS', hud.includes('BETS'));
checkTrue('hud names WINNINGS', hud.includes('WINNINGS'));
checkTrue('hud names BOSS HP', hud.includes('BOSS HP'));

// ---------------------------------------------------------------- 600 frames
const w3 = makeWorld();
const c3 = makeComet();
c3.vx = 120;
c3.vy = -60;
let finite = true;
let everWell = false;
for (let i = 0; i < 600; i++) {
  stepComet(c3, w3.planets, DT);
  bounceEdge(c3, 1280, 720);
  if (!Number.isFinite(c3.x) || !Number.isFinite(c3.y) || !Number.isFinite(c3.vx) || !Number.isFinite(c3.vy)) finite = false;
  if (c3.inWell) everWell = true;
  if (c3.x < 0 || c3.x > 1280 || c3.y < 0 || c3.y > 720) finite = false;
}
checkTrue('600 frames stay finite and in-field', finite);
checkTrue('the comet enters a well in 600 frames', everWell);
checkTrue('a rock hit reads', hitsRock({ x: 180, y: 300 }, { x: 180, y: 300, r: 34 }));
checkTrue('a shard pickup reads', hitsShard({ x: 350, y: 480 }, { x: 350, y: 480 }));
const err = passError({ inWell: true, closest: 100, closestAngle: 45, x: 400, y: 400 }, { x: 295, y: 545 });
checkTrue('a pass error is a number', typeof err === 'number' && Number.isFinite(err));
check('no well means no pass error', passError({ inWell: false, closest: Infinity }, { x: 0, y: 0 }), null);

// ---------------------------------------------------------------- verdict
console.log(`SIM ${ok}/${n} assertions passed`);
if (fails.length > 0) {
  for (const f of fails) console.error(`FAIL: ${f}`);
  process.exit(1);
}
console.log('SIM OK');
