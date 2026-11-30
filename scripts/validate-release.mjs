#!/usr/bin/env node
// Valida o .ipk ANTES de qualquer instalação na TV (plano §6 Fase 3/6).
// Falha (exit 1) em qualquer violação. Uso: node scripts/validate-release.mjs [caminho.ipk]
import { createRequire } from 'node:module';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readIpk } from './lib/ipk.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const requireFromApp = createRequire(join(ROOT, 'apps', 'tv', 'package.json'));
const acorn = requireFromApp('acorn');

// Orçamentos iniciais — revisar com medições reais na TV (Fase 5).
const BUDGET = { jsBytes: 120 * 1024, cssBytes: 48 * 1024, totalBytes: 600 * 1024 };
const RESERVED_PREFIXES = ['com.palm', 'com.webos', 'com.lge', 'com.palmdts'];
const ID_RE = /^[a-z0-9][a-z0-9.-]+$/;
const VERSION_RE = /^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/;
const SECRET_PATTERNS = [/ghp_[A-Za-z0-9]{20,}/, /github_pat_[A-Za-z0-9_]{20,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /sk-ant-[A-Za-z0-9-]{10,}/, /AKIA[0-9A-Z]{16}/];

const errors = [];
const notes = [];
const fail = (m) => errors.push(m);

function pickIpk() {
  if (process.argv[2]) return process.argv[2];
  const dir = join(ROOT, 'build');
  const list = readdirSync(dir).filter((f) => f.endsWith('.ipk'));
  if (list.length !== 1) throw new Error(`esperado 1 .ipk em build/, encontrado ${list.length}`);
  return join(dir, list[0]);
}

const ipkPath = pickIpk();
const ipk = readIpk(readFileSync(ipkPath));

// --- estrutura ar/tar
if (ipk.order.join(',') !== 'debian-binary,control.tar.gz,data.tar.gz') fail(`ordem dos membros ar inesperada: ${ipk.order}`);
if (ipk.debianBinary !== '2.0\n') fail('debian-binary deve ser "2.0\\n"');
for (const t of ipk.arMtimes) if (!(t > 0)) fail('mtime zero no ar');
for (const e of [...ipk.control, ...ipk.data]) {
  if (!e.checksumOk) fail(`checksum tar inválido: ${e.path}`);
  if (!(e.mtime > 946684800)) fail(`mtime implausível (<2000) em ${e.path} — webOS 5.x recusa`);
  if (e.type !== '0') fail(`tipo de entrada inesperado (${e.type}) em ${e.path}`);
}

// --- appinfo
const prefixRe = /^usr\/palm\/applications\/([^/]+)\//;
const first = ipk.data[0] && prefixRe.exec(ipk.data[0].path);
if (!first) fail('data.tar.gz não está em usr/palm/applications/<id>/');
const appDir = first ? `usr/palm/applications/${first[1]}/` : '';
const files = {};
for (const e of ipk.data) {
  if (!e.path.startsWith(appDir)) fail(`arquivo fora da pasta do app: ${e.path}`);
  if (e.path.includes('..')) fail(`caminho com "..": ${e.path}`);
  files[e.path.slice(appDir.length)] = e.data;
}
const appinfoRaw = files['appinfo.json'];
if (!appinfoRaw) fail('appinfo.json ausente');
const appinfo = appinfoRaw ? JSON.parse(appinfoRaw.toString('utf8')) : {};
for (const k of ['id', 'title', 'type', 'main', 'icon', 'version']) if (!appinfo[k]) fail(`appinfo.${k} obrigatório (exigência LG)`);
if (appinfo.id && !ID_RE.test(appinfo.id)) fail(`appinfo.id fora da regra LG (a-z, 0-9, "-" e "."): ${appinfo.id}`);
if (appinfo.id && RESERVED_PREFIXES.some((p) => appinfo.id.startsWith(p))) fail(`appinfo.id usa prefixo reservado: ${appinfo.id}`);
if (appinfo.id && first && appinfo.id !== first[1]) fail('pasta do app difere de appinfo.id');
if (appinfo.version && !VERSION_RE.test(appinfo.version)) fail(`appinfo.version deve ser X.Y.Z sem zeros à esquerda: ${appinfo.version}`);
if (appinfo.type !== 'web') fail('appinfo.type deve ser "web"');
for (const k of ['main', 'icon', 'largeIcon', 'splashBackground']) {
  if (appinfo[k] && !files[appinfo[k]]) fail(`appinfo.${k} aponta para arquivo inexistente: ${appinfo[k]}`);
}
const control = ipk.control.find((e) => e.path === 'control');
const controlText = control ? control.data.toString('utf8') : '';
if (!controlText.includes(`Package: ${appinfo.id}\n`)) fail('control.Package difere de appinfo.id');
if (!controlText.includes(`Version: ${appinfo.version}\n`)) fail('control.Version difere de appinfo.version');

// --- PNG: tamanhos exigidos pela LG
function pngSize(buf) {
  if (!buf || buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}
const expectSize = { icon: [80, 80], largeIcon: [130, 130], splashBackground: [1920, 1080] };
for (const [k, [w, h]] of Object.entries(expectSize)) {
  if (!appinfo[k]) continue;
  const size = pngSize(files[appinfo[k]]);
  if (!size) fail(`${appinfo[k]} não é PNG`);
  else if (size[0] !== w || size[1] !== h) fail(`${appinfo[k]} deve ter ${w}×${h}, tem ${size[0]}×${size[1]}`);
}

// --- HTML/JS/CSS compatíveis com Chromium 38 (webOS 3.x)
const html = files[appinfo.main] ? files[appinfo.main].toString('utf8') : '';
if (/type="module"/.test(html)) fail('index.html contém <script type="module"> (não roda no webOS 3.x / bloqueado em file://)');
if (/crossorigin/.test(html)) fail('index.html contém crossorigin (arriscado em file://)');
if (/https?:\/\//.test(html)) fail('index.html referencia recurso remoto: a Home precisa abrir offline');

let js = 0;
let css = 0;
let total = 0;
for (const [rel, data] of Object.entries(files)) {
  total += data.length;
  if (rel.endsWith('.js')) {
    js += data.length;
    try {
      acorn.parse(data.toString('utf8'), { ecmaVersion: 5, sourceType: 'script' });
    } catch (e) {
      fail(`${rel} não é ES5 válido: ${e.message}`);
    }
  }
  if (rel.endsWith('.css')) {
    css += data.length;
    const text = data.toString('utf8');
    if (text.includes('var(--')) fail(`${rel} ainda contém var(--…) (sem suporte no Chromium 38)`);
    if (/@keyframes/.test(text) && !/@-webkit-keyframes/.test(text)) fail(`${rel}: animações sem prefixo -webkit- (Chromium 38)`);
  }
  if (/\.(js|css|html|json)$/.test(rel)) {
    const text = data.toString('utf8');
    for (const re of SECRET_PATTERNS) if (re.test(text)) fail(`${rel} parece conter um segredo (${re})`);
  }
}
if (js > BUDGET.jsBytes) fail(`JS ${js} B excede orçamento ${BUDGET.jsBytes} B`);
if (css > BUDGET.cssBytes) fail(`CSS ${css} B excede orçamento ${BUDGET.cssBytes} B`);
if (total > BUDGET.totalBytes) fail(`pacote ${total} B excede orçamento ${BUDGET.totalBytes} B`);
notes.push(`JS ${js} B · CSS ${css} B · total ${total} B · ${Object.keys(files).length} arquivos`);

if (errors.length) {
  console.error(`[validate] ${ipkPath}\n  ✗ ` + errors.join('\n  ✗ '));
  process.exit(1);
}
console.log(`[validate] OK ${appinfo.id} ${appinfo.version} — ${notes.join(' | ')}`);
