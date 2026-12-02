// VOID GAMBLE — render: the live canvas, the same scene as the shots.
//
// Every painter here mirrors the Pillow renderer shot for shot: same
// layout, same palette, same positions from config.js. The canvas draws
// with radial gradients and layered washes, never a flat fill — the boss
// is a creature (face, eyes, crown, claws), the rocks are cratered, the
// comet is a painted fireball. If it reads as a flat circle here, it
// reads as one on the sheet.

import { W, H, PALETTE, LAYOUT, SAVE } from './config.js';

function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function wash(ctx, x, y, r, color, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, a));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** The field: near-black, amber + teal nebula washes, layered stars. */
export function paintField(ctx, world) {
  ctx.fillStyle = PALETTE.field;
  ctx.fillRect(0, 0, W, H);
  wash(ctx, 300, 500, 420, PALETTE.amberDeep, 0.16);
  wash(ctx, 1000, 300, 380, PALETTE.tealDeep, 0.14);
  wash(ctx, 640, 620, 500, PALETTE.amber, 0.05);
  wash(ctx, 180, 220, 260, PALETTE.teal, 0.05);
  for (const s of world.stars) {
    ctx.fillStyle = rgba(PALETTE.cream, s.a);
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    if (s.layer === 'bright') {
      ctx.strokeStyle = rgba(PALETTE.gold, 0.7);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(s.x - 8, s.y);
      ctx.lineTo(s.x + 8, s.y);
      ctx.moveTo(s.x, s.y - 8);
      ctx.lineTo(s.x, s.y + 8);
      ctx.stroke();
    }
  }
}

/** A banded planet: gradient body, bands, terminator shade, rim light. */
export function paintPlanet(ctx, p) {
  const g = ctx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.1, p.x, p.y, p.r);
  if (p.kind === 'teal') {
    g.addColorStop(0, '#7FE8DC');
    g.addColorStop(0.45, PALETTE.teal);
    g.addColorStop(0.8, PALETTE.tealDeep);
    g.addColorStop(1, PALETTE.tealDark);
  } else {
    g.addColorStop(0, '#E8B06A');
    g.addColorStop(0.45, PALETTE.amber);
    g.addColorStop(0.8, PALETTE.amberDeep);
    g.addColorStop(1, '#241407');
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = rgba('#000000', 0.18);
  for (let i = 0; i < 4; i++) {
    const by = p.y - p.r * 0.6 + i * p.r * 0.4;
    ctx.beginPath();
    ctx.ellipse(p.x, by, p.r * 1.1, p.r * 0.12, 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = rgba('#000000', 0.35);
  ctx.beginPath();
  ctx.ellipse(p.x + p.r * 0.45, p.y + p.r * 0.3, p.r * 0.9, p.r * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = rgba(PALETTE.goldPale, 0.55);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, Math.PI * 0.9, Math.PI * 1.7);
  ctx.stroke();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(p.name, p.x, p.y + p.r + 22);
}

/** A cratered rock: shaded body, craters, highlight arc, rough edge. */
export function paintRock(ctx, rock) {
  if (rock.hit) return;
  const g = ctx.createRadialGradient(rock.x - rock.r * 0.35, rock.y - rock.r * 0.4, rock.r * 0.1, rock.x, rock.y, rock.r);
  g.addColorStop(0, '#7A5C44');
  g.addColorStop(0.55, PALETTE.rockBase);
  g.addColorStop(1, PALETTE.rockDark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rgba('#000000', 0.4);
  const craters = [
    [-0.3, -0.2, 0.28],
    [0.25, 0.3, 0.22],
    [0.35, -0.35, 0.18],
  ];
  for (const [cx, cy, cr] of craters) {
    ctx.beginPath();
    ctx.arc(rock.x + cx * rock.r, rock.y + cy * rock.r, cr * rock.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = rgba(PALETTE.rockHi, 0.8);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(rock.x, rock.y, rock.r * 0.92, Math.PI * 1.05, Math.PI * 1.6);
  ctx.stroke();
}

/** A gold shard: a faceted diamond with a bright core. */
export function paintShard(ctx, s) {
  if (s.taken) return;
  const r = 11;
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y - r);
  ctx.lineTo(s.x + r * 0.7, s.y);
  ctx.lineTo(s.x, s.y + r);
  ctx.lineTo(s.x - r * 0.7, s.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.goldPale;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y - r * 0.55);
  ctx.lineTo(s.x + r * 0.35, s.y);
  ctx.lineTo(s.x, s.y + r * 0.55);
  ctx.lineTo(s.x - r * 0.35, s.y);
  ctx.closePath();
  ctx.fill();
}

/** An incoming flare: a streak with a bright head. */
export function paintFlare(ctx, f) {
  const g = ctx.createLinearGradient(f.x1, f.y1, f.x2, f.y2);
  g.addColorStop(0, rgba(PALETTE.flare, 0));
  g.addColorStop(1, PALETTE.flareHi);
  ctx.strokeStyle = g;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(f.x1, f.y1);
  ctx.lineTo(f.x2, f.y2);
  ctx.stroke();
  wash(ctx, f.x2, f.y2, 22, PALETTE.flareHi, 0.8);
  ctx.fillStyle = PALETTE.flareHi;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`FLARE ${f.seconds}s`, f.x2 + 12, f.y2 - 8);
}

/** The comet: a painted fireball on a curved slingshot trail. */
export function paintComet(ctx, world, comet) {
  const t = world.trail;
  ctx.strokeStyle = rgba(PALETTE.amber, 0.55);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(t.x0, t.y0);
  ctx.quadraticCurveTo(t.cx, t.cy, t.x1, t.y1);
  ctx.stroke();
  ctx.strokeStyle = rgba(PALETTE.goldPale, 0.8);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(t.x0, t.y0);
  ctx.quadraticCurveTo(t.cx, t.cy, t.x1, t.y1);
  ctx.stroke();
  const c = LAYOUT.comet;
  wash(ctx, c.x, c.y, c.glow, PALETTE.amber, 0.35);
  wash(ctx, c.x, c.y, c.glow * 0.55, PALETTE.teal, 0.2);
  const g = ctx.createRadialGradient(c.x - 8, c.y - 8, 2, c.x, c.y, c.core);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.4, PALETTE.goldPale);
  g.addColorStop(0.75, PALETTE.amber);
  g.addColorStop(1, PALETTE.amberDeep);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.core, 0, Math.PI * 2);
  ctx.fill();
}

/** THE VOID KING: a creature. Crowned head, glowing eyes, jaw, claws,
 *  gradient-washed body with an amber rim — never a disc with a label. */
export function paintBoss(ctx, boss, state) {
  const b = LAYOUT.boss;
  const cx = b.x;
  const cy = b.y;
  // Body: a big washed form, teal-dark with an amber rim on the lit side.
  const g = ctx.createRadialGradient(cx - 60, cy - 70, 20, cx, cy, 150);
  g.addColorStop(0, '#1E4A44');
  g.addColorStop(0.55, PALETTE.bossBody);
  g.addColorStop(1, '#04070A');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 40, 118, 128, 0, 0, Math.PI * 2);
  ctx.fill();
  // Claws: two reaching arms.
  ctx.strokeStyle = PALETTE.bossRim;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 100, cy + 30);
  ctx.quadraticCurveTo(cx - 170, cy + 10, cx - 195, cy - 40);
  ctx.moveTo(cx + 100, cy + 30);
  ctx.quadraticCurveTo(cx + 170, cy + 10, cx + 195, cy - 40);
  ctx.stroke();
  ctx.fillStyle = PALETTE.goldPale;
  for (const [hx, hy] of [[-195, -40], [195, -40]]) {
    ctx.beginPath();
    ctx.moveTo(cx + hx - 12, cy + hy + 14);
    ctx.lineTo(cx + hx, cy + hy - 14);
    ctx.lineTo(cx + hx + 12, cy + hy + 14);
    ctx.closePath();
    ctx.fill();
  }
  // Head: a horned crown above a broad face.
  ctx.fillStyle = '#123B35';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 55, 82, 72, 0, 0, Math.PI * 2);
  ctx.fill();
  // Crown: five gold horns.
  ctx.fillStyle = PALETTE.amber;
  for (let i = -2; i <= 2; i++) {
    const hx = cx + i * 34;
    const hy = cy - 118 - Math.abs(i) * -8 - (i === 0 ? 18 : 0);
    ctx.beginPath();
    ctx.moveTo(hx - 13, cy - 108);
    ctx.lineTo(hx, hy);
    ctx.lineTo(hx + 13, cy - 108);
    ctx.closePath();
    ctx.fill();
  }
  // Brow + eyes: two big glowing eyes, the thing that reads at 256 wide.
  ctx.fillStyle = '#0A1F1C';
  ctx.beginPath();
  ctx.ellipse(cx - 32, cy - 62, 26, 15, -0.08, 0, Math.PI * 2);
  ctx.ellipse(cx + 32, cy - 62, 26, 15, 0.08, 0, Math.PI * 2);
  ctx.fill();
  for (const ex of [-32, 32]) {
    const eg = ctx.createRadialGradient(cx + ex, cy - 62, 1, cx + ex, cy - 62, 15);
    eg.addColorStop(0, '#FFF6C8');
    eg.addColorStop(0.5, PALETTE.eye);
    eg.addColorStop(1, PALETTE.amberDeep);
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(cx + ex, cy - 62, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.pupil;
    ctx.beginPath();
    ctx.arc(cx + ex, cy - 62, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Jaw: a jagged dark mouth with gold teeth.
  ctx.fillStyle = '#05080A';
  ctx.beginPath();
  ctx.moveTo(cx - 46, cy - 22);
  ctx.quadraticCurveTo(cx, cy - 8, cx + 46, cy - 22);
  ctx.quadraticCurveTo(cx + 40, cy + 6, cx, cy + 10);
  ctx.quadraticCurveTo(cx - 40, cy + 6, cx - 46, cy - 22);
  ctx.fill();
  ctx.fillStyle = PALETTE.goldPale;
  for (let i = -2; i <= 2; i++) {
    const tx = cx + i * 16;
    ctx.beginPath();
    ctx.moveTo(tx - 5, cy - 16);
    ctx.lineTo(tx, cy - 6);
    ctx.lineTo(tx + 5, cy - 16);
    ctx.closePath();
    ctx.fill();
  }
  // Amber rim light on the lit side.
  ctx.strokeStyle = rgba(PALETTE.bossRim, 0.85);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 40, 118, 128, 0, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  // Name + HP pips under the creature, never on top of it.
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE VOID KING', cx, cy + 178);
  const pips = state ? state.bossHp : SAVE.bossHp;
  const max = state ? state.bossHpMax : SAVE.bossHpMax;
  for (let i = 0; i < max; i++) {
    ctx.fillStyle = i < pips ? PALETTE.gold : '#2A2418';
    ctx.fillRect(cx - 76 + i * 18, cy + 190, 14, 10);
  }
}

/** The top bar: title left, wave + timer right. */
export function paintTopbar(ctx, state) {
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 26px serif';
  ctx.textAlign = 'left';
  ctx.fillText('VOID GAMBLE', LAYOUT.topbar.titleX, LAYOUT.topbar.y + 8);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`WAVE ${state.wave} OF ${state.waveOf} · ${state.waveName}    ${state.timer}`, LAYOUT.topbar.rightX, LAYOUT.topbar.y + 8);
}

/** The headline banner, in clear sky — never over the play field. */
export function paintBanner(ctx, text) {
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 58px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, LAYOUT.banner.x, LAYOUT.banner.y + 18);
  ctx.fillStyle = PALETTE.flareHi;
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('● BET LIVE', LAYOUT.betLive.x, LAYOUT.betLive.y + 6);
}

/** The tight HUD row: few stats, big key numbers. */
export function paintHud(ctx, state) {
  const y = LAYOUT.hud.y;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('SCORE', LAYOUT.hud.scoreX, y - 8);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(String(state.score).replace(/\B(?=(\d{3})+(?!\d))/g, ','), LAYOUT.hud.scoreX, y + 34);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`BEST ${String(state.best).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`, LAYOUT.hud.bestX, y - 2);
  ctx.fillText(`RUNS ${state.runs}`, LAYOUT.hud.bestX, y + 20);
  ctx.fillText('LIVES', LAYOUT.hud.livesX, y - 2);
  for (let i = 0; i < state.lives; i++) {
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(LAYOUT.hud.livesX + i * 20 + 6, y + 8);
    ctx.lineTo(LAYOUT.hud.livesX + i * 20 + 12, y + 16);
    ctx.lineTo(LAYOUT.hud.livesX + i * 20 + 6, y + 24);
    ctx.lineTo(LAYOUT.hud.livesX + i * 20, y + 16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`SHARDS ${state.shards}`, LAYOUT.hud.shardsX, y - 2);
  ctx.fillText(`HULL ${state.hull}%`, LAYOUT.hud.shardsX, y + 20);
  ctx.fillText(`BETS ${state.betsUsed}/${state.betsMax}`, LAYOUT.hud.betsX, y - 2);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`WINNINGS ${String(state.winnings).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`, LAYOUT.hud.betsX, y + 20);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`×${state.mult}`, LAYOUT.hud.multX + 70, y + 34);
}

/** The keys legend, bottom-left, small. */
export function paintKeys(ctx) {
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('[G] GAMBLE 10  ·  [D] DOUBLE DOWN 5  ·  [B] BURST 10  ·  [O] LOCK 5', 28, H - 18);
}

/** The full cover scene. */
export function paintCover(ctx, world, state, boss) {
  paintField(ctx, world);
  for (const p of world.planets) paintPlanet(ctx, p);
  for (const r of world.rocks) paintRock(ctx, r);
  for (const s of world.shards) paintShard(ctx, s);
  for (const f of world.flares) paintFlare(ctx, f);
  paintBoss(ctx, boss, state);
  paintComet(ctx, world, null);
  paintTopbar(ctx, state);
  paintBanner(ctx, LAYOUT.banner.text);
  paintHud(ctx, state);
  paintKeys(ctx);
}
