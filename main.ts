// FridayProof — hand-in program for black-friday-deal-finder-01 (Node 22, stdlib only).
//
// The site lives in app/ as plain static files (index.html, style.css, the
// deal data in deals.js and the finder logic in app.js). This program copies
// app/ and screenshots/ into the grader's output directory and writes the
// dossier the judge reads, using the kit's vendored library untouched.
//
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve locally: node --experimental-strip-types serve.ts  (or any static server on app/)

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// The site must be present and non-empty before anything is handed in.
const appDir = join(repoRoot, 'app');
if (!existsSync(join(appDir, 'index.html'))) fail('app/index.html is missing');
const shotsDir = join(repoRoot, 'screenshots');
if (!existsSync(shotsDir)) fail('screenshots/ is missing');
const shots = readdirSync(shotsDir).filter((f) => statSync(join(shotsDir, f)).isFile());
if (shots.length < 3 || shots.length > 4) fail(`screenshots/ must hold 3 or 4 images, found ${shots.length}`);

// The gate takes plain files and directories only: refuse a symlink anywhere
// in app/ instead of handing in something the scorer would reject.
function assertPlain(dir: string): void {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = lstatSync(p);
    if (!st.isFile() && !st.isDirectory()) fail(`${p} is not a plain file or directory`);
    if (st.isDirectory()) assertPlain(p);
  }
}
assertPlain(appDir);

mkdirSync(outDir, { recursive: true });
cpSync(appDir, join(outDir, 'app'), { recursive: true });
cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

// The gate's caps: app/ at most 993 entries and 16 MiB, screenshots at most
// 4 files of 256 KiB, dossier text at most 160 KiB.
writeFileSync(
  join(outDir, 'dossier.json'),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);

console.log(`FridayProof handed in: ${shots.length} screenshots, dossier written to ${join(outDir, 'dossier.json')}`);
