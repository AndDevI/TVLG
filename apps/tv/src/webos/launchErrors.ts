import type { LaunchErrorCategory } from './types';

/**
 * Códigos de erro de `launch` documentados pela LG
 * (webostv.developer.lge.com/develop/references/application-manager, lidos em 30/11/2026).
 */
const CATEGORY_BY_CODE: { [code: string]: LaunchErrorCategory } = {
  '-3': 'memory', // No free memory.
  '-4': 'memory', // Failed to allocate memory while launching an app.
  '-101': 'not_installed', // The app was not found.
  '-105': 'invalid', // Invalid id is specified.
  '-102': 'locked', // The app has been locked.
  '-305': 'locked', // Failed to match Pincode.
  '-306': 'locked', // Pin is not matched.
  '-103': 'security', // Security checks verified failed.
  '-104': 'security', // Cannot launch a privileged app on development mode from developer apps path.
  '-303': 'security', // Failed to check App Signing.
  '-302': 'security', // Failed to check DRM.
  '-201': 'busy', // Waiting for a native app.
  '-203': 'busy', // The native app is already launching.
  '-107': 'busy', // Cannot launch the last app by killing a foreground app...
  '-311': 'eula', // EULA errors.
  '-308': 'not_installed', // Failed to find LaunchPoint.
};

export function categorize(code: number | 'timeout' | 'unavailable' | 'exception'): LaunchErrorCategory {
  if (code === 'timeout') return 'timeout';
  if (code === 'unavailable') return 'unavailable';
  if (code === 'exception') return 'unknown';
  return CATEGORY_BY_CODE[String(code)] || 'unknown';
}

export function describeLaunchError(category: LaunchErrorCategory, appName: string, code?: number): string {
  switch (category) {
    case 'not_installed':
      return appName + ' não está instalado nesta TV.';
    case 'invalid':
      return 'Não foi possível identificar o aplicativo ' + appName + '.';
    case 'memory':
      return 'A TV está sem memória para abrir ' + appName + '. Feche outros apps ou reinicie a TV.';
    case 'locked':
      return appName + ' está bloqueado (controle dos pais ou PIN).';
    case 'security':
      return 'A TV bloqueou a abertura de ' + appName + ' por segurança.';
    case 'busy':
      return appName + ' já está abrindo. Aguarde um instante.';
    case 'eula':
      return 'Aceite os termos de uso de ' + appName + ' pela interface da LG.';
    case 'timeout':
      return 'Sem resposta ao abrir ' + appName + '. Tente novamente.';
    case 'unavailable':
      return 'Abrir aplicativos só funciona na TV LG.';
    default:
      return 'Não foi possível abrir ' + appName + (typeof code === 'number' ? ' (código ' + code + ').' : '.');
  }
}
