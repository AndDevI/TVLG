import { describe, expect, it } from 'vitest';
import { WebOsAppManager } from '../src/webos/applicationManager';
import { LunaError } from '../src/webos/bridge';
import { categorize, describeLaunchError } from '../src/webos/launchErrors';
import { fakeBridge } from './fakeBridge';

const AM = 'luna://com.webos.applicationManager';

describe('lançamento de apps', () => {
  it('envia só id (+ params do próprio webOS) para applicationManager/launch', async () => {
    let sent: unknown = null;
    const m = new WebOsAppManager(
      fakeBridge({
        [AM + '/launch']: (p) => {
          sent = p;
          return { returnValue: true };
        },
      }),
    );
    expect(await m.launch({ id: 'netflix', name: 'Netflix' })).toEqual({ ok: true });
    expect(sent).toEqual({ id: 'netflix' });
    await m.launch({ id: 'com.webos.app.hdmi1', name: 'HDMI 1', launchParams: { source: 'hdmi1' } });
    expect(sent).toEqual({ id: 'com.webos.app.hdmi1', params: { source: 'hdmi1' } });
  });

  it('recusa ID inválido sem chamar a TV', async () => {
    const bridge = fakeBridge({});
    const res = await new WebOsAppManager(bridge).launch({ id: "x'; rm -rf /", name: 'X' });
    expect(res.ok).toBe(false);
    expect(bridge.calls).toEqual([]);
  });

  it('traduz códigos documentados pela LG em mensagens claras', async () => {
    const cases: Array<[number, string]> = [
      [-3, 'memory'],
      [-101, 'not_installed'],
      [-102, 'locked'],
      [-103, 'security'],
      [-203, 'busy'],
      [-311, 'eula'],
      [-999, 'unknown'],
    ];
    for (const [code, category] of cases) {
      const m = new WebOsAppManager(fakeBridge({ [AM + '/launch']: () => new LunaError(code, 'x') }));
      const res = await m.launch({ id: 'netflix', name: 'Netflix' });
      expect(res).toMatchObject({ ok: false, category, code });
    }
  });

  it('mensagens em pt-BR citam o app', () => {
    expect(describeLaunchError('memory', 'Netflix')).toContain('sem memória');
    expect(describeLaunchError('not_installed', 'Spotify')).toBe('Spotify não está instalado nesta TV.');
    expect(categorize('timeout')).toBe('timeout');
  });

  it('isInstalled devolve null quando a TV não suporta getAppLoadStatus', async () => {
    expect(await new WebOsAppManager(fakeBridge({})).isInstalled('netflix')).toBeNull();
    const yes = new WebOsAppManager(fakeBridge({ [AM + '/getAppLoadStatus']: () => ({ returnValue: true, exist: true }) }));
    expect(await yes.isInstalled('netflix')).toBe(true);
  });
});
