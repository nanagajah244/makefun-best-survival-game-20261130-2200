// EMBERFALL — main.ts (Node 22, standard library only).
// Hands the game in: copies game/ and screenshots/ beside this file to /output
// (or $MAKEFUN_OUTPUT_DIR when set) and writes /output/dossier.json with the
// vendored make.fun library. The output directory is only created, never deleted:
// the grader mounts /output, and removing it fails the run.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the bytes; the rest refuse
// an entry the scorer would refuse, so passing them here fails locally first.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  // The bounty caps the dossier at 1.5 MiB; refuse loudly here rather than at the grader.
  if (dossier.length > 1572864) {
    console.error(`main.ts: dossier.json is ${dossier.length} bytes, over the 1.5 MiB cap`);
    process.exitCode = 1;
  } else {
    writeFileSync(join(out, 'dossier.json'), dossier);
    const sha = createHash('sha256').update(dossier).digest('hex');
    console.log(`dossier.json written: ${dossier.length} bytes, sha256 ${sha}`);
  }
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
