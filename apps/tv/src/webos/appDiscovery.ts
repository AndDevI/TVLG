import { isValidAppId } from '../services/settings';
import { LunaError, type LunaBridge } from './bridge';
import { CATALOG, catalogKeyFor } from './catalog';
import type { DiscoveryResult, LauncherApp } from './types';

/**
 * Descoberta de apps em cadeia (plano §6 Fase 4):
 *   1. listLaunchPoints — NÃO documentado pela LG para apps de terceiros;
 *      funciona em parte das versões e é negado em outras.
 *   2. getAppLoadStatus — documentado (webOS 4.0+): confirma cada ID candidato.
 *   3. Lista NÃO VERIFICADA — rotulada como tal na interface; nenhum falso positivo.
 */
export const APP_MANAGER = 'luna://com.webos.applicationManager';
const LIST_TIMEOUT_MS = 6000;
const STATUS_TIMEOUT_MS = 3000;

type LaunchPoint = {
  id?: unknown;
  appId?: unknown;
  title?: unknown;
  icon?: unknown;
  largeIcon?: unknown;
  folderPath?: unknown;
  iconColor?: unknown;
  systemApp?: unknown;
  params?: unknown;
};

const COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;

/** Resolve o caminho do ícone informado pelo webOS para uma URL utilizável. */
export function launchPointIcon(lp: LaunchPoint): string | undefined {
  const raw = typeof lp.largeIcon === 'string' && lp.largeIcon ? lp.largeIcon : typeof lp.icon === 'string' ? lp.icon : '';
  if (!raw) return undefined;
  if (/["'<>\s\\]/.test(raw)) return undefined;
  if (/^(https:|file:|data:image\/png;|data:image\/jpeg;)/i.test(raw)) return raw;
  if (raw.charAt(0) === '/') return 'file://' + raw;
  if (typeof lp.folderPath === 'string' && lp.folderPath.charAt(0) === '/' && !/["'<>\s\\]/.test(lp.folderPath)) {
    return 'file://' + lp.folderPath.replace(/\/$/, '') + '/' + raw;
  }
  return undefined;
}

export function mapLaunchPoints(list: unknown[]): LauncherApp[] {
  const out: LauncherApp[] = [];
  const seen: { [id: string]: boolean } = {};
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const lp = item as LaunchPoint;
    const id = typeof lp.appId === 'string' && lp.appId ? lp.appId : lp.id;
    if (!isValidAppId(id) || seen[id]) continue;
    const key = catalogKeyFor(id);
    // Apps de sistema só entram se forem conhecidos (loja, configurações, navegador).
    if (lp.systemApp === true && !key) continue;
    seen[id] = true;
    const name = typeof lp.title === 'string' && lp.title.replace(/\s+/g, '') ? lp.title.slice(0, 60) : id;
    const app: LauncherApp = {
      id,
      name,
      installed: true,
      canLaunch: true,
      verified: true,
      source: 'launchpoints',
    };
    const icon = launchPointIcon(lp);
    if (icon) app.iconUrl = icon;
    if (typeof lp.iconColor === 'string' && COLOR_RE.test(lp.iconColor)) app.iconColor = lp.iconColor;
    if (key) app.catalogKey = key;
    if (lp.params && typeof lp.params === 'object' && Object.prototype.toString.call(lp.params) === '[object Object]') {
      app.launchParams = lp.params as { [k: string]: unknown };
    }
    out.push(app);
  }
  return out;
}

export function discoverApps(bridge: LunaBridge): Promise<DiscoveryResult> {
  const notes: string[] = [];
  return bridge
    .call(APP_MANAGER, 'listLaunchPoints', {}, LIST_TIMEOUT_MS)
    .then(function (res) {
      const lps = res.launchPoints;
      if (Object.prototype.toString.call(lps) !== '[object Array]') {
        throw new LunaError('exception', 'listLaunchPoints sem launchPoints');
      }
      const apps = mapLaunchPoints(lps as unknown[]);
      if (!apps.length) throw new LunaError('exception', 'listLaunchPoints retornou lista vazia');
      notes.push('listLaunchPoints: ' + apps.length + ' apps');
      return { apps, method: 'listLaunchPoints', notes } as DiscoveryResult;
    })
    .catch(function (err: unknown) {
      notes.push('listLaunchPoints indisponível: ' + describe(err));
      return verifyCatalog(bridge, notes);
    });
}

function verifyCatalog(bridge: LunaBridge, notes: string[]): Promise<DiscoveryResult> {
  type Probe = { key: string; name: string; id: string; exist: boolean | null; err?: string };
  const probes: Array<Promise<Probe>> = [];
  for (const entry of CATALOG) {
    for (const id of entry.candidates) {
      probes.push(
        bridge.call(APP_MANAGER, 'getAppLoadStatus', { appId: id }, STATUS_TIMEOUT_MS).then(
          function (res): Probe {
            return { key: entry.key, name: entry.name, id, exist: res.exist === true };
          },
          function (err: unknown): Probe {
            return { key: entry.key, name: entry.name, id, exist: null, err: describe(err) };
          },
        ),
      );
    }
  }
  return Promise.all(probes).then(function (results) {
    let answered = 0;
    const apps: LauncherApp[] = [];
    const taken: { [key: string]: boolean } = {};
    for (const p of results) {
      if (p.exist !== null) answered++;
      if (p.exist === true && !taken[p.key]) {
        taken[p.key] = true;
        apps.push({ id: p.id, name: p.name, installed: true, canLaunch: true, verified: true, source: 'loadstatus', catalogKey: p.key });
      }
    }
    if (answered > 0) {
      notes.push('getAppLoadStatus: ' + apps.length + ' de ' + CATALOG.length + ' apps conhecidos confirmados');
      return { apps, method: 'getAppLoadStatus', notes } as DiscoveryResult;
    }
    const firstErr = results.length ? results[0].err : '';
    notes.push('getAppLoadStatus indisponível: ' + (firstErr || 'sem resposta'));
    return { apps: unverifiedCatalog(), method: 'unverified', notes } as DiscoveryResult;
  });
}

/** Último recurso: catálogo rotulado como não verificado (o lançamento devolve erro real). */
export function unverifiedCatalog(): LauncherApp[] {
  const out: LauncherApp[] = [];
  for (const entry of CATALOG) {
    out.push({
      id: entry.candidates[0],
      name: entry.name,
      installed: false,
      canLaunch: true,
      verified: false,
      source: 'unverified',
      catalogKey: entry.key,
    });
  }
  return out;
}

function describe(err: unknown): string {
  if (err instanceof LunaError) return String(err.code) + ' ' + err.errorText;
  return String(err);
}
