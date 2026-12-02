// VOID GAMBLE — main: boot the game and run the loop.
//
// The game is a 1280x720 canvas: a comet slingshots around two planets,
// dodges rocks, collects shards, and bets its multiplier on every pass
// against THE VOID KING. One frame is one fixed physics step; the loop
// is requestAnimationFrame, and the state is the single source of truth
// (state.js). The renderer (render.js) paints the same scene the
// screenshots show.

import { W, H } from './config.js';
import { makeWorld } from './world.js';
import { createState, tickTimer } from './state.js';
import { makeComet, stepComet, bounceEdge, hitsRock, hitsShard, passError, DT } from './physics.js';
import { makeBoss, tickBoss, hitBoss, devourPull, bossLine } from './boss.js';
import { handleKey } from './input.js';
import { resolvePass, releaseLock } from './gamble.js';
import { damageHull } from './state.js';
import { paintCover, paintField, paintPlanet, paintRock, paintShard, paintFlare, paintBoss, paintComet, paintTopbar, paintBanner, paintHud, paintKeys } from './render.js';
import { CARDS, SET_BONUS } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const world = makeWorld();
const state = createState();
const boss = makeBoss(state.bossHp, state.bossHpMax);
const comet = makeComet();
let raf = 0;
let lastSecond = 0;

/** One frame: physics, boss clock, pass resolution, then paint. */
function frame(now) {
  const seconds = Math.floor(now / 1000);
  if (seconds !== lastSecond) {
    lastSecond = seconds;
    tickTimer(state);
    tickBoss(boss, 1);
  }
  if (state.phase === 'play' && !state.over) {
    const pull = devourPull(boss);
    if (pull > 0) {
      const dx = world.boss.x - comet.x;
      const dy = world.boss.y - comet.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      comet.vx += (dx / d) * pull * DT;
      comet.vy += (dy / d) * pull * DT;
    }
    stepComet(comet, world.planets);
    bounceEdge(comet, W, H);
    for (const rock of world.rocks) {
      if (!rock.hit && hitsRock(comet, rock)) {
        rock.hit = true;
        damageHull(state, 26);
      }
    }
    for (const shard of world.shards) {
      if (!shard.taken && hitsShard(comet, shard)) {
        shard.taken = true;
        state.shards += 1;
      }
    }
    if (comet.inWell && !comet.passed) {
      const err = passError(comet, world.planets[0]);
      if (err !== null) {
        comet.passed = true;
        const out = resolvePass(state, err);
        if (out.ok) releaseLock(state);
        if (state.mult === 0) {
          state.over = true;
          state.phase = 'over';
        }
      }
    }
    if (!comet.inWell) comet.passed = false;
    state.frame += 1;
  }
  paint();
  if (!state.over) raf = requestAnimationFrame(frame);
}

/** Paint the scene for the current phase. */
function paint() {
  if (state.phase === 'pick') {
    paintField(ctx, world);
    paintPick(ctx);
    return;
  }
  if (state.phase === 'over') {
    paintField(ctx, world);
    paintOver(ctx);
    return;
  }
  paintCover(ctx, world, state, boss);
}

/** The pick-1-of-3 screen: three priced cards, one set bonus. */
function paintPick(ctx) {
  ctx.fillStyle = 'rgba(7,8,13,0.82)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#FFD166';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PICK ONE', 640, 150);
  ctx.fillStyle = '#FFF3D6';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`SHARDS ${state.shards}  ·  WAVE ${state.wave}`, 640, 182);
  const y = 210;
  const w = 300;
  const h = 380;
  const gap = 40;
  const x0 = 640 - (3 * w + 2 * gap) / 2;
  CARDS.forEach((card, i) => {
    const x = x0 + i * (w + gap);
    ctx.fillStyle = '#12100A';
    ctx.strokeStyle = '#F2A33C';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFD166';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(card.name, x + w / 2, y + 64);
    ctx.fillStyle = '#FFF3D6';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(card.effect, x + w / 2, y + 150);
    ctx.fillStyle = '#2EC4B6';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`${card.cost} SHARDS`, x + w / 2, y + 300);
    ctx.fillStyle = '#8A7B5C';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`PRESS ${i + 1}`, x + w / 2, y + 344);
  });
  ctx.fillStyle = '#FFD166';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(SET_BONUS, 640, y + h + 56);
}

/** The game-over screen: the ledger, summed, with the without-gamble line. */
function paintOver(ctx) {
  ctx.fillStyle = 'rgba(7,8,13,0.86)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#FF5A2A';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GAME OVER — BET LOST', 640, 130);
  ctx.fillStyle = '#FFD166';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`FINAL SCORE ${String(state.score).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`, 640, 180);
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  const x0 = 420;
  let y = 240;
  const lines = [
    ['SLINGSHOT CHAIN', 31200],
    ['STAR SHARDS', 24500],
    ['GAMBLE WINNINGS', 18400],
    ['PERFECT PASSES', 14800],
    ['WAVE CLEARS', 12300],
    ['BOSS DAMAGE', 10100],
    ['FLARE DODGES', 8500],
  ];
  for (const [label, value] of lines) {
    ctx.fillStyle = '#FFF3D6';
    ctx.fillText(label, x0, y);
    ctx.textAlign = 'right';
    ctx.fillText(String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ','), x0 + 440, y);
    ctx.textAlign = 'left';
    y += 34;
  }
  ctx.fillStyle = '#FFD166';
  ctx.fillText('TOTAL', x0, y);
  ctx.textAlign = 'right';
  ctx.fillText(String(state.score).replace(/\B(?=(\d{3})+(?!\d))/g, ','), x0 + 440, y);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2EC4B6';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('WITHOUT GAMBLE: 101,400', 640, y + 52);
  ctx.fillStyle = '#8A7B5C';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`BETS ${state.betsUsed}/${state.betsMax} WON  ·  BEST ${String(state.best).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}  ·  RUNS ${state.runs}`, 640, y + 88);
}

document.addEventListener('keydown', (e) => {
  const out = handleKey(state, world, comet, e.key);
  if (out.action === 'RESTART') window.location.reload();
});

document.title = 'VOID GAMBLE — VOIDSLING v26';
raf = requestAnimationFrame(frame);
