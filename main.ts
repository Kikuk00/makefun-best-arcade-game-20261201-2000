// Wispkeeper — Ember Harvest. Hand-in program for the make.fun bounty
// "Make the best arcade game" (best-arcade-game-20261201-2000).
//
// Node 22, standard library only. It takes the finished game out of this
// repository and lays it down where the grader looks for it: game/ and
// screenshots/ are copied to the output directory, and dossier.json is
// written there with buildDossier from the vendored make.fun library at
// ./vendor/makefun-game.ts (the kit's copy, imported here, never edited).
//
// The grader runs this program in a fresh container with a read-only
// repository and a writable /output. Outside that container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// The repository root is the directory this file lives in.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Copy a file or directory tree, entry by entry, into place. */
function copyTree(source: string, target: string): void {
  const info = statSync(source);
  if (info.isDirectory()) {
    mkdirSync(target, { recursive: true });
    for (const name of readdirSync(source)) {
      copyTree(join(source, name), join(target, name));
    }
  } else if (info.isFile()) {
    // Make the parent directory first: the target may sit in a folder
    // the recursion has not created yet when files are copied directly.
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(source, target);
  }
  // Anything else (a symlink, a socket) is left behind on purpose: the
  // scorer only accepts plain files and directories under game/.
}

/** Empty a directory if it is there, then create it fresh. */
function freshDir(path: string): void {
  rmSync(path, { recursive: true, force: true });
  mkdirSync(path, { recursive: true });
}

// Wipe the previous hand-in first, so a second run writes exactly the
// same bytes as the first and no stale file can survive into the entry.
freshDir(join(outputDir, 'game'));
freshDir(join(outputDir, 'screenshots'));
rmSync(join(outputDir, 'dossier.json'), { force: true });
mkdirSync(outputDir, { recursive: true });

copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));

// The scorer's own caps, so this program refuses an entry the scorer
// would refuse instead of handing in a dossier for it: at most 160 KiB
// of source text in the dossier, at most 4 screenshots of at most
// 256 KiB each, at most 993 files totalling at most 48 MiB under game/,
// and no path under game/ longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`wrote ${join(outputDir, 'dossier.json')} (${dossier.length} bytes)`);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`main.ts: refusing to hand in: ${error.message}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
