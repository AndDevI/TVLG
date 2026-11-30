import { JarvisApp } from './app';
import { DisabledProvider } from './assistant/provider';
import { applyScale } from './core/scale';
import { Diagnostics } from './services/diagnostics';
import { safeLocalStorage, SettingsStore } from './services/settings';
import './styles/base.css';
import './styles/home.css';
import './styles/orb.css';
import './styles/screens.css';
import { WebOsAppManager } from './webos/applicationManager';
import { createLunaBridge } from './webos/bridge';
import { detectCapabilities } from './webos/capabilities';
import { MockAppManager } from './webos/mockAppManager';

/**
 * Ponto de entrada. Fora da TV (sem ponte Luna) usa o adaptador MOCK,
 * sinalizado na tela; na TV usa somente o applicationManager oficial.
 */
function boot(): void {
  const win = window;
  applyScale(win);
  win.addEventListener(
    'resize',
    function () {
      applyScale(win);
    },
    false,
  );

  const store = safeLocalStorage(win);
  const diag = new Diagnostics(store);
  diag.installGlobalHandler(win);
  const settings = new SettingsStore(store, function (msg) {
    diag.log('error', msg);
  });
  const bridge = createLunaBridge(win);
  const caps = detectCapabilities(win, bridge);
  const manager = bridge.available ? new WebOsAppManager(bridge) : new MockAppManager();

  const root = document.getElementById('app');
  if (!root) return;
  new JarvisApp({ win, manager, bridge, settings, diag, caps, assistant: new DisabledProvider() }).start(root);
}

boot();
