/// <reference types="vitest/config" />
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { themeify, type ThemeTokens } from './build/themeify.ts';
import { webosLegacy } from './build/webos-legacy.ts';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

const appinfo = JSON.parse(readFileSync(here('./public/appinfo.json'), 'utf8')) as { version: string };
const tokens = JSON.parse(readFileSync(here('./src/themes/tokens.json'), 'utf8')) as ThemeTokens;

function gitShortSha(): string {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'nogit';
  }
}

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(appinfo.version),
    __BUILD_ID__: JSON.stringify(gitShortSha()),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  css: {
    postcss: { plugins: [themeify({ day: tokens.day, night: tokens.night })] },
  },
  plugins: [webosLegacy()],
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.ts'],
  },
});
