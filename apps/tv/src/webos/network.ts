import type { LunaBridge } from './bridge';

/**
 * Estado de rede para o ícone do cabeçalho. Consulta pontual (sem assinatura
 * permanente): na abertura e ao voltar para o launcher.
 */
export type NetState = 'wifi' | 'wired' | 'offline' | 'unknown';

const CONNECTION_MANAGER = 'luna://com.webos.service.connectionmanager';

export function readNetworkState(bridge: LunaBridge, nav: Navigator): Promise<NetState> {
  const fallback = function (): NetState {
    if (typeof nav.onLine === 'boolean') return nav.onLine ? 'unknown' : 'offline';
    return 'unknown';
  };
  if (!bridge.available) return Promise.resolve(nav.onLine === false ? 'offline' : 'unknown');
  return bridge.call(CONNECTION_MANAGER, 'getStatus', {}, 3000).then(
    function (res): NetState {
      const wifi = res.wifi as { state?: string } | undefined;
      const wired = res.wired as { state?: string } | undefined;
      if (wired && wired.state === 'connected') return 'wired';
      if (wifi && wifi.state === 'connected') return 'wifi';
      if (res.isInternetConnectionAvailable === false) return 'offline';
      return fallback();
    },
    function () {
      return fallback();
    },
  );
}
