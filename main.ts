// Ember Clash — the entrypoint for make.fun's "best two-player fighting game"
// bounty (best-two-player-fighting-game-20261129-1200). Node 22, standard
// library only. It copies this repository's game/
// (plain static files a desktop browser loads offline) and screenshots/ into
// /output (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the vendored make.fun library, which is the
// summary the judge reads.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes; the
// rest refuse an entry the scorer would refuse (at most 4 screenshots, each
// at most 256 KiB; at most 993 files and directories in game/, 48 MiB of game
// files in all, and no path under game/ over 1000 bytes).
const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, dossierCaps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; list every one, each path with
  // the cap it is over, and exit 1. The grader keeps a run's output from you,
  // so a local run (above) is where you read this before you submit.
  console.error(dossierRefusalReport(outDir, dossierCaps, err));
  process.exitCode = 1;
}

// The entrypoint's output is mode 0644, whatever the caller's umask is.
const chmodWalk = (dir: string): void => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) chmodWalk(path);
    else if (entry.isFile()) chmodSync(path, 0o644);
  }
};
chmodWalk(outDir);

// ---- dossier refusals ----
// Walk game/ and screenshots/ the way buildDossier does and report every
// refusal it would make, one line each: a cap overrun names the cap and the
// measured value, any other broken rule names the file and what it breaks.

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function listDir(path: string, shown: string, found: string[]) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    found.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

function checkGameTree(dir: string, caps: DossierCaps, found: string[]): void {
  const fmt = (v: number): string => v.toLocaleString('en-US');
  const tree = join(dir, 'game');
  if (!isDir(tree)) {
    found.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
    return;
  }
  const files: { path: string; bytes: number }[] = [];
  const dirs: string[] = [];
  const longPaths: string[] = [];
  const perTop = new Map<string, number>();
  let entries = 0;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    const shown = rel === '' ? 'game/' : `game/${rel}/`;
    for (const entry of listDir(rel === '' ? tree : join(tree, rel), shown, found)) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
        longPaths.push(`dossier cap: game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)})`);
      }
      entries += 1;
      const top = path.split('/')[0]!;
      if (rel !== '') perTop.set(top, (perTop.get(top) ?? 0) + 1);
      const st = lstatSync(join(tree, path));
      if (st.isDirectory()) {
        dirs.push(path);
        stack.push(path);
      } else if (st.isFile()) {
        files.push({ path, bytes: st.size });
      } else {
        found.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
  }
  found.push(...longPaths.slice(0, 5));
  if (longPaths.length > 5) {
    found.push(`dossier cap: ... and ${fmt(longPaths.length - 5)} more paths under game/ over ${fmt(caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)} bytes`);
  }
  if (entries > (caps.game_max_files ?? Infinity)) {
    const biggest = [...perTop].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, n]) => `game/${top}/ (${fmt(n)})`);
    found.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(caps.game_max_files!)})${biggest.length > 0 ? `; the most in ${biggest.join(', ')}` : ''}`);
  }
  const total = files.reduce((sum, f) => sum + f.bytes, 0);
  if (total > (caps.game_max_bytes ?? Infinity)) {
    const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `game/${f.path} (${fmt(f.bytes)} bytes)`);
    found.push(`dossier cap: game/'s files come to ${fmt(total)} bytes (max ${fmt(caps.game_max_bytes!)}); the largest: ${largest.join(', ')}`);
  }
  const index = files.find((f) => f.path === 'index.html');
  if (dirs.includes('index.html')) found.push('dossier: game/index.html is a directory, not the page');
  else if (index === undefined) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
  else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
}

function checkScreenshots(dir: string, caps: DossierCaps, found: string[]): void {
  const fmt = (v: number): string => v.toLocaleString('en-US');
  const shots = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shots)) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
    return;
  }
  const names = listDir(shots, 'screenshots/', found)
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (names.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (names.length > maxShots) found.push(`dossier cap: screenshots/ has ${fmt(names.length)} files (max ${fmt(maxShots)}): ${names.join(', ')}`);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of names) {
    const path = join(shots, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    if (lstatSync(path).size > maxBytes) {
      found.push(`dossier cap: screenshots/${name} is ${fmt(lstatSync(path).size)} bytes (max ${fmt(maxBytes)})`);
    }
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
    }
  }
}

function dossierRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  checkGameTree(dir, caps, found);
  checkScreenshots(dir, caps, found);
  return found;
}

/** What main.ts prints on stderr when buildDossier refuses: every refusal, then buildDossier's own words. */
function dossierRefusalReport(dir: string, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = dossierRefusals(dir, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
