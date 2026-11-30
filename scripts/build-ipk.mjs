#!/usr/bin/env node
// Empacota apps/tv/dist em build/<id>_<versão>_all.ipk (sem ares-package).
// Uso: node scripts/build-ipk.mjs   (rode `npm run build` em apps/tv antes)
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildIpk } from './lib/ipk.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'apps', 'tv', 'dist');
const OUT = join(ROOT, 'build');

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

/** mtime reprodutível: SOURCE_DATE_EPOCH > data do último commit > agora. */
function buildEpoch() {
  if (process.env.SOURCE_DATE_EPOCH) return parseInt(process.env.SOURCE_DATE_EPOCH, 10);
  try {
    return parseInt(execSync('git log -1 --format=%ct', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(), 10);
  } catch {
    return Math.floor(Date.now() / 1000);
  }
}

if (!existsSync(join(DIST, 'appinfo.json'))) {
  console.error('[build-ipk] apps/tv/dist/appinfo.json não encontrado. Rode `npm run build` em apps/tv.');
  process.exit(1);
}

const appinfo = JSON.parse(readFileSync(join(DIST, 'appinfo.json'), 'utf8'));
const files = walk(DIST).map((full) => ({ rel: relative(DIST, full).split(sep).join('/'), data: readFileSync(full) }));
const mtime = buildEpoch();
const ipk = buildIpk({
  appId: appinfo.id,
  version: appinfo.version,
  files,
  mtime,
  maintainer: appinfo.vendor || 'Jarvis OS',
  description: appinfo.appDescription || appinfo.title,
});

mkdirSync(OUT, { recursive: true });
const target = join(OUT, `${appinfo.id}_${appinfo.version}_all.ipk`);
writeFileSync(target, ipk);
console.log(`[build-ipk] ${relative(ROOT, target)} — ${files.length} arquivos, ${ipk.length} bytes, mtime ${new Date(mtime * 1000).toISOString()}`);
