// LUMEN REEF entry packager for make.fun program/v1 (Node 22, standard library only).
// Copies game/ and screenshots/ into MAKEFUN_OUTPUT_DIR (or /output) and builds dossier.json.

import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readSync,
  writeFileSync,
} from 'node:fs';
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

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryAssets(srcRoot: string, destRoot: string): void {
  const gameSrc = join(srcRoot, 'game');
  if (!existsSync(gameSrc)) {
    throw new Error(`Missing required game/ directory at ${gameSrc}`);
  }
  mkdirSync(destRoot, { recursive: true });
  cpSync(gameSrc, join(destRoot, 'game'), { recursive: true });

  const shotsDest = join(destRoot, 'screenshots');
  mkdirSync(shotsDest, { recursive: true });
  const shotsSrc = join(srcRoot, 'screenshots');
  if (existsSync(shotsSrc)) {
    cpSync(shotsSrc, shotsDest, { recursive: true });
  }
}

function collectDossierViolations(dir: string, caps: DossierCaps): string[] {
  const issues: string[] = [];
  const fmt = (val: number): string => val.toLocaleString('en-US');

  const safeIsDir = (target: string): boolean => {
    try {
      return lstatSync(target).isDirectory();
    } catch {
      return false;
    }
  };

  const safeReaddir = (target: string, label: string) => {
    try {
      return readdirSync(target, { withFileTypes: true });
    } catch {
      issues.push(`dossier: ${label} is unreadable`);
      return [];
    }
  };

  const gameRoot = join(dir, 'game');
  if (!safeIsDir(gameRoot)) {
    issues.push('dossier: game/ directory is missing');
  } else {
    let totalEntries = 0;
    let totalBytes = 0;
    let indexHtmlBytes: number | null = null;
    const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
    const queue = [''];

    while (queue.length > 0) {
      const rel = queue.pop()!;
      const absDir = rel === '' ? gameRoot : join(gameRoot, rel);
      for (const entry of safeReaddir(absDir, rel === '' ? 'game/' : `game/${rel}/`)) {
        const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
        const pathBytes = Buffer.byteLength(relPath);
        if (pathBytes > maxPath) {
          issues.push(`dossier cap: game/${relPath} path is ${fmt(pathBytes)} bytes (max ${fmt(maxPath)})`);
        }
        totalEntries += 1;
        const st = lstatSync(join(gameRoot, relPath));
        if (st.isDirectory()) {
          queue.push(relPath);
        } else if (st.isFile()) {
          totalBytes += st.size;
          if (relPath === 'index.html') {
            indexHtmlBytes = st.size;
          }
        } else {
          issues.push(`dossier: game/${relPath} must be a regular file or directory`);
        }
      }
    }

    if (caps.game_max_files !== undefined && totalEntries > caps.game_max_files) {
      issues.push(`dossier cap: game/ has ${fmt(totalEntries)} entries (max ${fmt(caps.game_max_files)})`);
    }
    if (caps.game_max_bytes !== undefined && totalBytes > caps.game_max_bytes) {
      issues.push(`dossier cap: game/ is ${fmt(totalBytes)} bytes (max ${fmt(caps.game_max_bytes)})`);
    }
    if (indexHtmlBytes === null) {
      issues.push('dossier: game/index.html is missing');
    } else if (indexHtmlBytes > INDEX_HTML_MAX_BYTES) {
      issues.push(`dossier cap: game/index.html is ${fmt(indexHtmlBytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  const shotsRoot = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!safeIsDir(shotsRoot)) {
    issues.push('dossier: screenshots/ directory is missing');
  } else {
    const imageFiles = safeReaddir(shotsRoot, 'screenshots/')
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();

    if (imageFiles.length === 0) {
      issues.push('dossier: screenshots/ contains no images');
    }
    if (imageFiles.length > maxShots) {
      issues.push(`dossier cap: screenshots/ has ${fmt(imageFiles.length)} images (max ${fmt(maxShots)})`);
    }
    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of imageFiles) {
      const fullPath = join(shotsRoot, name);
      const size = lstatSync(fullPath).size;
      if (size > maxShotBytes) {
        issues.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxShotBytes)})`);
      }
      const header = Buffer.alloc(8);
      const fd = openSync(fullPath, 'r');
      try {
        readSync(fd, header, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = header.equals(pngSig);
      const isJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
      if (!isPng && !isJpeg) {
        issues.push(`dossier: screenshots/${name} must be a valid PNG or JPEG`);
      }
    }
  }

  return issues;
}

copyEntryAssets(repoRoot, outputDir);

try {
  const dossierJson = buildDossier(outputDir, CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossierJson);
} catch (error) {
  if (!(error instanceof DossierError)) {
    throw error;
  }
  const problems = collectDossierViolations(outputDir, CAPS);
  if (problems.length === 0) {
    console.error(`main.ts: failed to write dossier.json: ${error.message}`);
  } else {
    console.error(`main.ts: buildDossier rejected output (${problems.length} issue(s)):`);
    for (const line of problems) {
      console.error(`  - ${line}`);
    }
    console.error(`  (first error: ${error.message})`);
  }
  process.exitCode = 1;
}
