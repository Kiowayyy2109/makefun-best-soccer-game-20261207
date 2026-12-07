// Rooftop Derby — hand-in program for the make.fun best soccer game bounty.
// Node 22, standard library only. The game itself is the static site in game/
// (it opens offline in a desktop browser); this program delivers it: it copies
// game/ and screenshots/ into the output directory and writes dossier.json,
// the summary the judge reads, with the vendored make.fun dossier builder.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps for this bounty: the dossier text the judge reads is capped,
// screenshots are at most 4 files of 256 KiB, and game/ stays far below the
// file-count and byte ceilings.
const caps: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

/** Copy one deliverable tree (game/ or screenshots/) into the output directory. */
function copyTree(name: string): void {
  const from = join(repoDir, name);
  if (!existsSync(from)) throw new Error(`main.ts: ${name}/ is missing from the repository`);
  cpSync(from, join(outputDir, name), { recursive: true });
}

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  copyTree('game');
  copyTree('screenshots');
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
}

/** Count the files and bytes one delivered tree holds, for the hand-in summary line. */
function treeStats(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const inner = treeStats(path);
      files += inner.files;
      bytes += inner.bytes;
    } else if (entry.isFile()) {
      files += 1;
      bytes += statSync(path).size;
    }
  }
  return { files, bytes };
}

try {
  handIn();
  const game = treeStats(join(outputDir, 'game'));
  const shots = treeStats(join(outputDir, 'screenshots'));
  const dossierBytes = statSync(join(outputDir, 'dossier.json')).size;
  console.log(
    `main.ts: handed in Rooftop Derby: game ${game.files} files (${game.bytes} bytes), ` +
      `${shots.files} screenshots (${shots.bytes} bytes), dossier.json ${dossierBytes} bytes`,
  );
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: the dossier builder refused this entry: ${err.message}`);
  } else {
    console.error(`main.ts: hand-in failed: ${err instanceof Error ? err.message : String(err)}`);
  }
  process.exitCode = 1;
}
