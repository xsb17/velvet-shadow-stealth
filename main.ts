// Packaging step for VELVET SHADOW: The Gilded Heist.
//
// The playable part already lives as static files: game/index.html plus
// whatever it loads, and four JPEG stills under screenshots/. Nothing here
// compiles or bundles that material. This entry point only stages a clean
// copy of those two folders into the destination the grader reads, then asks
// the vendored make.fun helper to describe the staged copy as dossier.json.
//
// Destination selection, in order:
//   1. MAKEFUN_OUTPUT_DIR when the caller sets it (local dry runs use this)
//   2. /output, which is where the scoring environment expects the entry
//
// Example local run:
//   MAKEFUN_OUTPUT_DIR=/tmp/stealth-out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// Limits handed to buildDossier. Passing the full set (rather than only the
// text limit) means a local run rejects the same oversized entry the scorer
// would reject, instead of producing a dossier that later fails the gate.
const LIMITS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const repoRoot = dirname(fileURLToPath(import.meta.url));
const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

/** Fail early with a sentence a human can act on, not a raw ENOENT stack. */
function requireFolder(absolutePath: string, label: string): void {
  if (!existsSync(absolutePath)) {
    throw new Error(`Cannot package the entry: ${label} is missing at ${absolutePath}`);
  }
  if (!statSync(absolutePath).isDirectory()) {
    throw new Error(`Cannot package the entry: ${label} at ${absolutePath} is not a folder`);
  }
}

/** Copy one top-level folder of the repo into the staged output tree. */
function stageFolder(name: 'game' | 'screenshots'): void {
  const source = join(repoRoot, name);
  requireFolder(source, `${name}/`);
  cpSync(source, join(destination, name), { recursive: true, force: true });
}

/** Count regular files below a staged folder, for the run summary. */
function countStagedFiles(folder: string): number {
  let total = 0;
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (entry.isDirectory()) total += countStagedFiles(join(folder, entry.name));
    else if (entry.isFile()) total += 1;
  }
  return total;
}

function main(): void {
  // The entry page is the one file the whole submission hinges on, so check
  // for it before copying anything; a missing index.html is almost always a
  // sign the game was never exported into game/ in the first place.
  const entryPage = join(repoRoot, 'game', 'index.html');
  if (!existsSync(entryPage)) {
    throw new Error(`Cannot package the entry: expected the playable page at ${entryPage}`);
  }

  mkdirSync(destination, { recursive: true });
  stageFolder('game');
  stageFolder('screenshots');

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(destination, LIMITS);
  } catch (problem) {
    if (problem instanceof DossierError) {
      const capNote = problem.limit === null ? '' : ` [limit: ${problem.limit}]`;
      throw new Error(`The staged entry was refused${capNote}: ${problem.message}`);
    }
    throw problem;
  }

  const dossierPath = join(destination, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  const gameFiles = countStagedFiles(join(destination, 'game'));
  const shotFiles = countStagedFiles(join(destination, 'screenshots'));
  console.log(
    `Staged ${gameFiles} game file(s) and ${shotFiles} screenshot(s) into ${destination}`,
  );
  console.log(`Wrote ${dossierPath} (${dossier.byteLength} bytes)`);
}

try {
  main();
} catch (problem) {
  console.error(problem instanceof Error ? problem.message : String(problem));
  process.exitCode = 1;
}
