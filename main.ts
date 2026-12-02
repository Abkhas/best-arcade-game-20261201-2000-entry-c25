// VOID GAMBLE — VOIDSLING v26 — the entry program.
//
// It hands the game in: copies game/ and screenshots/ from beside this
// file to the output directory and writes /output/dossier.json with the
// vendored make.fun library. Node 22, standard library only, no build,
// no install. Outside the grader's container, MAKEFUN_OUTPUT_DIR stands
// in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The game is VOID GAMBLE: a comet slingshots around two planets, dodges
// rocks, collects shards, and bets its multiplier on every pass against
// THE VOID KING. One sharp verb — GAMBLE — with a painted, illustrated
// look: gradient washes, cratered rocks, a creature boss.

import { cpSync, existsSync, mkdirSync, writeFileSync, chmodSync, readdirSync, lstatSync, openSync, readSync, closeSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { buildDossier, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const bytes = buildDossier(out, caps);
  const dossierPath = join(out, 'dossier.json');
  writeFileSync(dossierPath, bytes, { mode: 0o644 });
  chmodSync(dossierPath, 0o644);
  const sha = createHash('sha256').update(bytes).digest('hex').slice(0, 8);
  console.log(`dossier.json ${bytes.length} bytes sha ${sha} mode 0644`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalText(out, err));
  process.exitCode = 1;
}

// ---- what buildDossier refused, in plain words ----

function refusalText(dir, err) {
  const found = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  let entries = 0;
  let total = 0;
  const stack = [''];
  try {
    while (stack.length > 0) {
      const rel = stack.pop();
      for (const e of readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true })) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        entries++;
        const st = lstatSync(join(gameDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) total += st.size;
        else found.push(`game/${path} is a link or special file`);
        if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) found.push(`game/${path} is over ${GAME_PATH_MAX_BYTES} bytes long`);
      }
    }
  } catch {
    found.push('game/ cannot be read');
  }
  if (entries > caps.game_max_files) found.push(`game/ holds ${entries} entries (max ${caps.game_max_files})`);
  if (total > caps.game_max_bytes) found.push(`game/ comes to ${total} bytes (max ${caps.game_max_bytes})`);
  if (!existsSync(join(gameDir, 'index.html'))) found.push('game/index.html is missing');
  else if (lstatSync(join(gameDir, 'index.html')).size > INDEX_HTML_MAX_BYTES) found.push('game/index.html is over 1 MiB');
  try {
    const shots = readdirSync(shotsDir, { withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => e.name).sort();
    if (shots.length === 0) found.push('screenshots/ holds no image');
    if (shots.length > caps.screenshots.max) found.push(`screenshots/ has ${shots.length} files (max ${caps.screenshots.max})`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const p = join(shotsDir, name);
      if (lstatSync(p).size > caps.screenshots.max_bytes) found.push(`screenshots/${name} is over 256 KiB`);
      const head = Buffer.alloc(8);
      const fd = openSync(p, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  } catch {
    found.push('screenshots/ cannot be read');
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written (${found.length} reason${found.length === 1 ? '' : 's'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
