// Empacotamento .ipk sem dependências (ar + tar ustar + gzip).
//
// Formato espelhado de um .ipk gerado pelo ares-package e instalado com
// sucesso em TVs LG: ar com `debian-binary`, `control.tar.gz`, `data.tar.gz`;
// data em usr/palm/applications/<id>/..., só arquivos, modo 0644, dono root.
// mtime NUNCA é zero: o pkgverifier do webOS 5.x rejeita datas de 1970
// ("ipk verified failed") — achado documentado no FreeMyTvWebOS (MIT).
import { gunzipSync, gzipSync } from 'node:zlib';

const BLOCK = 512;

function octal(value, width) {
  const s = value.toString(8);
  if (s.length > width - 1) throw new Error(`valor ${value} não cabe em ${width} bytes octais`);
  return s.padStart(width - 1, '0') + '\0';
}

function writeString(buf, offset, width, str) {
  const bytes = Buffer.from(str, 'utf8');
  if (bytes.length > width) throw new Error(`campo "${str}" excede ${width} bytes`);
  bytes.copy(buf, offset);
}

function splitName(path) {
  if (Buffer.byteLength(path) <= 100) return { name: path, prefix: '' };
  const cut = path.lastIndexOf('/', 155);
  if (cut <= 0 || Buffer.byteLength(path.slice(cut + 1)) > 100) throw new Error(`caminho longo demais para ustar: ${path}`);
  return { name: path.slice(cut + 1), prefix: path.slice(0, cut) };
}

/** @param {{path: string, data: Buffer, mtime: number, mode?: number}[]} entries */
export function createTar(entries) {
  const parts = [];
  for (const e of entries) {
    if (!(e.mtime > 0)) throw new Error(`mtime inválido (${e.mtime}) para ${e.path}`);
    const h = Buffer.alloc(BLOCK, 0);
    const { name, prefix } = splitName(e.path);
    writeString(h, 0, 100, name);
    writeString(h, 100, 8, octal(e.mode ?? 0o644, 8));
    writeString(h, 108, 8, octal(0, 8));
    writeString(h, 116, 8, octal(0, 8));
    writeString(h, 124, 12, octal(e.data.length, 12));
    writeString(h, 136, 12, octal(Math.floor(e.mtime), 12));
    h.fill(0x20, 148, 156); // checksum calculado com o campo em espaços
    writeString(h, 156, 1, '0');
    writeString(h, 257, 6, 'ustar\0');
    writeString(h, 263, 2, '00');
    writeString(h, 265, 32, 'root');
    writeString(h, 297, 32, 'root');
    writeString(h, 345, 155, prefix);
    let sum = 0;
    for (const b of h) sum += b;
    writeString(h, 148, 8, sum.toString(8).padStart(6, '0') + '\0 ');
    parts.push(h, e.data);
    const pad = (BLOCK - (e.data.length % BLOCK)) % BLOCK;
    if (pad) parts.push(Buffer.alloc(pad, 0));
  }
  parts.push(Buffer.alloc(BLOCK * 2, 0));
  return Buffer.concat(parts);
}

export function parseTar(buf) {
  const out = [];
  let off = 0;
  while (off + BLOCK <= buf.length) {
    const h = buf.subarray(off, off + BLOCK);
    if (h.every((b) => b === 0)) break;
    const str = (a, b) => h.subarray(a, b).toString('utf8').replace(/\0.*$/s, '');
    const name = str(0, 100);
    const prefix = str(345, 500);
    const size = parseInt(str(124, 136).trim() || '0', 8);
    const stored = parseInt(str(148, 156).trim(), 8);
    const copy = Buffer.from(h);
    copy.fill(0x20, 148, 156);
    let sum = 0;
    for (const b of copy) sum += b;
    out.push({
      path: prefix ? prefix + '/' + name : name,
      size,
      mode: parseInt(str(100, 108).trim(), 8),
      mtime: parseInt(str(136, 148).trim(), 8),
      type: str(156, 157) || '0',
      uname: str(265, 297),
      checksumOk: stored === sum,
      data: buf.subarray(off + BLOCK, off + BLOCK + size),
    });
    off += BLOCK + Math.ceil(size / BLOCK) * BLOCK;
  }
  return out;
}

/** @param {{name: string, data: Buffer}[]} members @param {number} mtime */
export function createAr(members, mtime) {
  const parts = [Buffer.from('!<arch>\n', 'latin1')];
  for (const m of members) {
    if (m.name.length > 16) throw new Error(`nome ar longo demais: ${m.name}`);
    const header =
      m.name.padEnd(16) +
      String(Math.floor(mtime)).padEnd(12) +
      '0'.padEnd(6) +
      '0'.padEnd(6) +
      '100644'.padEnd(8) +
      String(m.data.length).padEnd(10) +
      '`\n';
    parts.push(Buffer.from(header, 'latin1'), m.data);
    if (m.data.length % 2) parts.push(Buffer.from('\n', 'latin1'));
  }
  return Buffer.concat(parts);
}

export function parseAr(buf) {
  if (buf.subarray(0, 8).toString('latin1') !== '!<arch>\n') throw new Error('não é um arquivo ar');
  const out = [];
  let off = 8;
  while (off + 60 <= buf.length) {
    const h = buf.subarray(off, off + 60).toString('latin1');
    if (h.slice(58, 60) !== '`\n') throw new Error(`cabeçalho ar inválido em ${off}`);
    const name = h.slice(0, 16).trim().replace(/\/$/, '');
    const size = parseInt(h.slice(48, 58).trim(), 10);
    out.push({ name, mtime: parseInt(h.slice(16, 28).trim(), 10), data: buf.subarray(off + 60, off + 60 + size) });
    off += 60 + size + (size % 2);
  }
  return out;
}

/**
 * @param {{ appId: string, version: string, files: {rel: string, data: Buffer}[], mtime: number,
 *           maintainer: string, description: string }} opt
 */
export function buildIpk(opt) {
  const { appId, version, files, mtime } = opt;
  const installedSize = files.reduce((n, f) => n + f.data.length, 0);
  const control = [
    `Package: ${appId}`,
    `Version: ${version}`,
    'Section: misc',
    'Priority: optional',
    `Installed-Size: ${installedSize}`,
    'Architecture: all',
    `Maintainer: ${opt.maintainer}`,
    `Description: ${opt.description}`,
    '',
  ].join('\n');
  const controlTar = createTar([{ path: 'control', data: Buffer.from(control, 'utf8'), mtime }]);
  const sorted = files.slice().sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
  const dataTar = createTar(sorted.map((f) => ({ path: `usr/palm/applications/${appId}/${f.rel}`, data: f.data, mtime })));
  // mtime fixo no cabeçalho gzip → build reprodutível.
  const gz = (b) => {
    const z = gzipSync(b, { level: 9 });
    z.writeUInt32LE(Math.floor(mtime) >>> 0, 4);
    return z;
  };
  return createAr(
    [
      { name: 'debian-binary', data: Buffer.from('2.0\n', 'latin1') },
      { name: 'control.tar.gz', data: gz(controlTar) },
      { name: 'data.tar.gz', data: gz(dataTar) },
    ],
    mtime,
  );
}

export function readIpk(buf) {
  const members = parseAr(buf);
  const get = (n) => {
    const m = members.find((x) => x.name === n);
    if (!m) throw new Error(`membro ausente no .ipk: ${n}`);
    return m;
  };
  return {
    order: members.map((m) => m.name),
    arMtimes: members.map((m) => m.mtime),
    debianBinary: get('debian-binary').data.toString('latin1'),
    control: parseTar(gunzipSync(get('control.tar.gz').data)),
    data: parseTar(gunzipSync(get('data.tar.gz').data)),
  };
}
