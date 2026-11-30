import { describeLaunchError } from './launchErrors';
import type { DiscoveryResult, LaunchResult, LauncherApp, TvAppManager } from './types';

/**
 * DADOS SIMULADOS — usado só fora da TV (navegador/testes). A interface exibe
 * o selo "Dados simulados" sempre que este adaptador está ativo (plano §6 Fase 2).
 * `failIds` permite demonstrar o caminho de erro.
 */
const MOCK_APPS: Array<[string, string, string]> = [
  ['netflix', 'Netflix', 'netflix'],
  ['youtube.leanback.v4', 'YouTube', 'youtube'],
  ['amazon', 'Prime Video', 'prime'],
  ['spotify-beehive', 'Spotify', 'spotify'],
  ['com.webos.app.browser', 'Navegador', 'browser'],
  ['com.webos.app.discovery', 'LG Store', 'store'],
  ['com.palm.app.settings', 'Configurações', 'settings'],
  ['globoplaywebos', 'Globoplay', 'globoplay'],
  ['com.disney.disneyplus-prod', 'Disney+', 'disney'],
  ['mock.cameras', 'Câmeras (simulado)', ''],
];

export class MockAppManager implements TvAppManager {
  readonly kind = 'mock' as const;

  constructor(
    private delayMs = 250,
    private failIds: { [id: string]: number } = {},
  ) {}

  listAvailableApps(): Promise<DiscoveryResult> {
    const apps: LauncherApp[] = [];
    for (const [id, name, key] of MOCK_APPS) {
      const app: LauncherApp = { id, name, installed: true, canLaunch: true, verified: true, source: 'mock' };
      if (key) app.catalogKey = key;
      apps.push(app);
    }
    return delay(this.delayMs).then(function () {
      return { apps, method: 'mock', notes: ['Dados simulados (fora da TV)'] } as DiscoveryResult;
    });
  }

  isInstalled(appId: string): Promise<boolean | null> {
    for (const [id] of MOCK_APPS) if (id === appId) return Promise.resolve(true);
    return Promise.resolve(false);
  }

  launch(app: { id: string; name: string }): Promise<LaunchResult> {
    const code = this.failIds[app.id];
    return delay(this.delayMs).then(function (): LaunchResult {
      if (typeof code === 'number') {
        return { ok: false, category: 'memory', code, reason: describeLaunchError('memory', app.name, code) };
      }
      return { ok: true };
    });
  }
}

function delay(ms: number): Promise<void> {
  return new Promise<void>(function (resolve) {
    setTimeout(resolve, ms);
  });
}
