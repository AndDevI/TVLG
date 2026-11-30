#!/usr/bin/env node
// Gera os PNGs exigidos pelo appinfo.json (LG): icon 80×80, largeIcon 130×130,
// splash 1920×1080. Desenho procedural do orbe (roxo/dourado sobre preto),
// sem dependências. Saída: apps/tv/public/. Uso: node scripts/gen-icons.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'apps', 'tv', 'public');

// Paleta noturna de src/themes/tokens.json (fundo preto do ícone/splash).
const BG = [0, 0, 0];
const PURPLE = [0xa4, 0x5a, 0xe0];
const PURPLE_DEEP = [0x65, 0x10, 0x8f];
const CORE = [0xb9, 0x8a, 0xe8];
const GOLD = [0xd8, 0xb4, 0x5a];

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function encodePng(w, h, rgb) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bits
  ihdr[9] = 2; // RGB
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const over = (dst, src, alpha) => mix(dst, src, Math.max(0, Math.min(1, alpha)));

/** Cor do orbe em coordenadas normalizadas (u, v) — raio 1 = anel externo. */
function orbColor(u, v, bg) {
  const r = Math.sqrt(u * u + v * v);
  let c = bg;
  if (r < 1.45) c = over(c, PURPLE, 0.32 * Math.pow(Math.max(0, 1 - Math.abs(r - 0.7) / 0.75), 2));
  // Anel A: arco ~65% da volta, gradiente roxo → dourado.
  const ang = (Math.atan2(v, u) + Math.PI * 1.5) % (Math.PI * 2);
  const frac = ang / (Math.PI * 2);
  if (Math.abs(r - 0.92) < 0.045 && frac < 0.66) c = over(c, mix(PURPLE, GOLD, frac / 0.66), 1);
  if (r <= 0.6) {
    const t = Math.min(1, Math.sqrt(u * u + (v + 0.12) * (v + 0.12)) / 0.68);
    c = t < 0.6 ? mix(CORE, PURPLE, t / 0.6) : mix(PURPLE, PURPLE_DEEP, (t - 0.6) / 0.4);
    const sx = (u + 0.12) / 0.2;
    const sy = (v + 0.34) / 0.11;
    if (sx * sx + sy * sy < 1) c = over(c, [255, 255, 255], 0.22);
  } else if (r <= 0.64) {
    c = GOLD;
  }
  return c;
}

function render(w, h, cx, cy, R) {
  const rgb = Buffer.alloc(w * 3 * h);
  const SS = 4;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      let col = BG;
      if (Math.abs(dx) < R * 1.5 && Math.abs(dy) < R * 1.5) {
        const acc = [0, 0, 0];
        for (let sy = 0; sy < SS; sy++) {
          for (let sx = 0; sx < SS; sx++) {
            const u = (x + (sx + 0.5) / SS - cx) / R;
            const v = (y + (sy + 0.5) / SS - cy) / R;
            const c = orbColor(u, v, BG);
            acc[0] += c[0];
            acc[1] += c[1];
            acc[2] += c[2];
          }
        }
        col = [acc[0] / (SS * SS), acc[1] / (SS * SS), acc[2] / (SS * SS)];
      }
      const i = (y * w + x) * 3;
      rgb[i] = Math.round(col[0]);
      rgb[i + 1] = Math.round(col[1]);
      rgb[i + 2] = Math.round(col[2]);
    }
  }
  return encodePng(w, h, rgb);
}

const outputs = [
  ['icon.png', 80, 80, 40, 40, 36],
  ['largeIcon.png', 130, 130, 65, 65, 58],
  ['splash.png', 1920, 1080, 960, 540, 150],
];
for (const [name, w, h, cx, cy, R] of outputs) {
  const png = render(w, h, cx, cy, R);
  writeFileSync(join(OUT, name), png);
  console.log(`[gen-icons] ${name} ${w}×${h} — ${png.length} bytes`);
}
