// The entry the grader runs: copy game/ and screenshots/ into the output directory,
// then write dossier.json with make.fun's own library. The output directory is a mount,
// so it is never removed, only emptied, and it is left world-readable at the end.
//
//   node main.ts                       writes to /output
//   MAKEFUN_OUTPUT_DIR=out node main.ts
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = resolve(process.env.MAKEFUN_BOT_DIR ?? fileURLToPath(new URL('.', import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

/** The dossier's caps, as the bounty's gate gives them. */
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Empty the output directory's children, never the mounted directory itself. */
function clearOut() {
  mkdirSync(outDir, { recursive: true });
  for (const name of readdirSync(outDir)) {
    if (name.startsWith('.')) continue;
    rmSync(join(outDir, name), { recursive: true, force: true });
  }
}

/** Make the whole output tree readable: directories 0755, files 0644. */
function makeReadable(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      makeReadable(path);
      chmodSync(path, 0o755);
    } else {
      chmodSync(path, 0o644);
    }
  }
}

function main() {
  const shotsFrom = join(root, 'screenshots');
  if (!existsSync(shotsFrom)) {
    console.error(`screenshots/ is missing at ${shotsFrom}; the capture step has not run yet.`);
    process.exit(1);
  }
  const shots = readdirSync(shotsFrom).filter((name) => /\.(png|jpe?g)$/i.test(name));
  if (shots.length === 0) {
    console.error(`screenshots/ at ${shotsFrom} holds no PNG or JPEG; the capture step wrote nothing.`);
    process.exit(1);
  }

  clearOut();
  cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(shotsFrom, join(outDir, 'screenshots'), { recursive: true });

  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  makeReadable(outDir);
  console.log(`copied game/ and ${shots.length} screenshot(s) to ${outDir}`);
  console.log(`wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
}

main();
