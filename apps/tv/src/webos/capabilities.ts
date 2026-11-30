import type { LunaBridge } from './bridge';

/** Retrato do ambiente para o painel de diagnóstico e decisões de runtime. */
export type Capabilities = {
  isWebOS: boolean;
  luna: LunaBridge['via'];
  chromium: number | null;
  webOSVersionHint: string;
  viewport: string;
  userAgent: string;
};

/** Mapa Chromium → webOS (referência pública da LG; só uma pista, não prova). */
function webOSHint(chromium: number | null): string {
  if (chromium === null) return 'desconhecido';
  if (chromium <= 38) return 'webOS 3.x (provável)';
  if (chromium <= 53) return 'webOS 4.x (provável)';
  if (chromium <= 68) return 'webOS 5 (provável)';
  if (chromium <= 79) return 'webOS 6 (provável)';
  if (chromium <= 87) return 'webOS 22 (provável)';
  if (chromium <= 94) return 'webOS 23 (provável)';
  return 'webOS 24+ (provável)';
}

export function detectCapabilities(win: Window, bridge: LunaBridge): Capabilities {
  const ua = win.navigator.userAgent || '';
  const m = /Chrome\/(\d+)/.exec(ua);
  const chromium = m ? parseInt(m[1], 10) : null;
  const isWebOS = !!win.PalmSystem || /Web0S|webOS/i.test(ua);
  return {
    isWebOS,
    luna: bridge.via,
    chromium,
    webOSVersionHint: isWebOS ? webOSHint(chromium) : 'fora da TV',
    viewport: win.innerWidth + '×' + win.innerHeight,
    userAgent: ua,
  };
}
