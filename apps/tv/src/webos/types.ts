/** Contrato interno de apps (plano §7.1). */
export type AppSource = 'launchpoints' | 'loadstatus' | 'unverified' | 'mock';

export type LauncherApp = {
  /** ID real, confirmado no dispositivo (exceto source = 'unverified'). */
  id: string;
  name: string;
  iconUrl?: string;
  /** Cor de fundo informada pelo webOS para o tile, quando houver. */
  iconColor?: string;
  installed: boolean;
  canLaunch: boolean;
  /** false = não foi possível confirmar a instalação nesta TV. */
  verified: boolean;
  source: AppSource;
  /** Chave do catálogo (netflix, store…) quando o app é conhecido. */
  catalogKey?: string;
  /** Parâmetros de lançamento vindos do próprio webOS (ex.: launch points de entradas). */
  launchParams?: { [k: string]: unknown };
};

export type DiscoveryMethod = 'listLaunchPoints' | 'getAppLoadStatus' | 'unverified' | 'mock';

export type DiscoveryResult = {
  apps: LauncherApp[];
  method: DiscoveryMethod;
  /** Observações técnicas para o painel de diagnóstico. */
  notes: string[];
};

export type LaunchErrorCategory =
  | 'not_installed'
  | 'memory'
  | 'locked'
  | 'security'
  | 'busy'
  | 'eula'
  | 'timeout'
  | 'unavailable'
  | 'invalid'
  | 'unknown';

export type LaunchResult =
  | { ok: true }
  | { ok: false; category: LaunchErrorCategory; code?: number; reason: string };

export interface TvAppManager {
  readonly kind: 'webos' | 'mock';
  listAvailableApps(): Promise<DiscoveryResult>;
  isInstalled(appId: string): Promise<boolean | null>;
  launch(app: { id: string; name: string; launchParams?: { [k: string]: unknown } }): Promise<LaunchResult>;
}
