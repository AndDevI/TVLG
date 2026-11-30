import { isValidAppId } from '../services/settings';
import { LunaError, type LunaBridge } from './bridge';
import { APP_MANAGER, discoverApps } from './appDiscovery';
import { categorize, describeLaunchError } from './launchErrors';
import type { DiscoveryResult, LaunchResult, TvAppManager } from './types';

const LAUNCH_TIMEOUT_MS = 8000;

/** Adaptador real: só usa métodos do applicationManager (sem root, sem exec). */
export class WebOsAppManager implements TvAppManager {
  readonly kind = 'webos' as const;

  constructor(private bridge: LunaBridge) {}

  listAvailableApps(): Promise<DiscoveryResult> {
    return discoverApps(this.bridge);
  }

  /** null = não foi possível confirmar (método indisponível nesta versão). */
  isInstalled(appId: string): Promise<boolean | null> {
    if (!isValidAppId(appId)) return Promise.resolve(false);
    return this.bridge.call(APP_MANAGER, 'getAppLoadStatus', { appId }, 3000).then(
      function (res) {
        return res.exist === true;
      },
      function () {
        return null;
      },
    );
  }

  launch(app: { id: string; name: string; launchParams?: { [k: string]: unknown } }): Promise<LaunchResult> {
    if (!isValidAppId(app.id)) {
      return Promise.resolve({ ok: false, category: 'invalid', reason: describeLaunchError('invalid', app.name) } as LaunchResult);
    }
    const params: { id: string; params?: object } = { id: app.id };
    if (app.launchParams) params.params = app.launchParams;
    return this.bridge.call(APP_MANAGER, 'launch', params, LAUNCH_TIMEOUT_MS).then(
      function (): LaunchResult {
        return { ok: true };
      },
      function (err: unknown): LaunchResult {
        const code = err instanceof LunaError ? err.code : 'exception';
        const category = categorize(code);
        const numeric = typeof code === 'number' ? code : undefined;
        const result: LaunchResult = { ok: false, category, reason: describeLaunchError(category, app.name, numeric) };
        if (numeric !== undefined) result.code = numeric;
        return result;
      },
    );
  }
}
