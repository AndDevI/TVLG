import { describe, expect, it } from 'vitest';
import { discoverApps, launchPointIcon, mapLaunchPoints } from '../src/webos/appDiscovery';
import { LunaError } from '../src/webos/bridge';
import { CATALOG } from '../src/webos/catalog';
import { fakeBridge } from './fakeBridge';

const AM = 'luna://com.webos.applicationManager';

describe('mapLaunchPoints', () => {
  it('mapeia, deduplica e filtra apps de sistema desconhecidos', () => {
    const apps = mapLaunchPoints([
      { id: 'netflix', title: 'Netflix', largeIcon: '/usr/palm/applications/netflix/large.png', iconColor: '#000000' },
      { id: 'netflix', title: 'Netflix (duplicado)' },
      { id: 'com.webos.app.livetv', title: 'TV ao vivo', systemApp: true },
      { id: 'com.palm.app.settings', title: 'Configurações', systemApp: true },
      { id: 'bad id', title: 'Inválido' },
      { appId: 'com.x.app', id: 'com.x.app_default', title: '' },
    ]);
    expect(apps.map((a) => a.id)).toEqual(['netflix', 'com.palm.app.settings', 'com.x.app']);
    expect(apps[0].iconUrl).toBe('file:///usr/palm/applications/netflix/large.png');
    expect(apps[0].catalogKey).toBe('netflix');
    expect(apps[2].name).toBe('com.x.app');
  });

  it('nunca aceita ícones com caracteres perigosos ou esquemas inesperados', () => {
    expect(launchPointIcon({ icon: 'javascript:alert(1)' })).toBeUndefined();
    expect(launchPointIcon({ icon: '/a/b".png' })).toBeUndefined();
    expect(launchPointIcon({ icon: 'http://insecure/x.png' })).toBeUndefined();
    expect(launchPointIcon({ icon: 'icon.png', folderPath: '/usr/palm/applications/x/' })).toBe('file:///usr/palm/applications/x/icon.png');
  });

  it('não confia em launchParams que não sejam objeto simples', () => {
    const [a] = mapLaunchPoints([{ id: 'x.app', title: 'X', params: 'rm -rf' }]);
    expect(a.launchParams).toBeUndefined();
  });
});

describe('discoverApps — cadeia de fallback (plano Fase 4)', () => {
  it('1) usa listLaunchPoints quando permitido', async () => {
    const bridge = fakeBridge({
      [AM + '/listLaunchPoints']: () => ({ returnValue: true, launchPoints: [{ id: 'netflix', title: 'Netflix' }] }),
    });
    const res = await discoverApps(bridge);
    expect(res.method).toBe('listLaunchPoints');
    expect(res.apps[0].verified).toBe(true);
  });

  it('2) negado → confirma candidatos com getAppLoadStatus (sem falso positivo)', async () => {
    const installed = ['netflix', 'com.webos.app.lgstore'];
    const bridge = fakeBridge({
      [AM + '/listLaunchPoints']: () => new LunaError(-1, 'Denied method call'),
      [AM + '/getAppLoadStatus']: (p) => ({ returnValue: true, exist: installed.indexOf(String(p.appId)) !== -1 }),
    });
    const res = await discoverApps(bridge);
    expect(res.method).toBe('getAppLoadStatus');
    expect(res.apps.map((a) => a.id)).toEqual(['netflix', 'com.webos.app.lgstore']);
    expect(res.apps.every((a) => a.verified)).toBe(true);
    expect(res.notes.join(' ')).toContain('Denied');
  });

  it('3) nada disponível (ex.: webOS 3.x bloqueado) → catálogo rotulado como NÃO verificado', async () => {
    const bridge = fakeBridge({});
    const res = await discoverApps(bridge);
    expect(res.method).toBe('unverified');
    expect(res.apps.length).toBe(CATALOG.length);
    expect(res.apps.every((a) => !a.verified && !a.installed)).toBe(true);
  });

  it('lista vazia de launch points também cai no fallback', async () => {
    const bridge = fakeBridge({
      [AM + '/listLaunchPoints']: () => ({ returnValue: true, launchPoints: [] }),
      [AM + '/getAppLoadStatus']: () => ({ returnValue: true, exist: false }),
    });
    const res = await discoverApps(bridge);
    expect(res.method).toBe('getAppLoadStatus');
    expect(res.apps).toEqual([]);
  });
});
