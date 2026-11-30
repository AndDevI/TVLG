import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLunaBridge, LunaError } from '../src/webos/bridge';

type Reply = string | null;

/** Simula a PalmServiceBridge nativa do webOS. */
function installFakePalm(reply: (uri: string, params: string) => Reply) {
  const instances: Array<{ uri: string; params: string; cancelled: boolean }> = [];
  class FakeBridge {
    onservicecallback: ((m: string) => void) | null = null;
    rec = { uri: '', params: '', cancelled: false };
    call(uri: string, params: string) {
      this.rec.uri = uri;
      this.rec.params = params;
      instances.push(this.rec);
      const r = reply(uri, params);
      const cb = this.onservicecallback;
      if (r !== null && cb) setTimeout(() => cb(r), 0);
    }
    cancel() {
      this.rec.cancelled = true;
    }
  }
  return { win: { PalmServiceBridge: FakeBridge } as unknown as Window, instances };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('createLunaBridge', () => {
  it('sem ponte nativa → indisponível (modo navegador)', async () => {
    const b = createLunaBridge({} as Window);
    expect(b.available).toBe(false);
    await expect(b.call('luna://com.webos.applicationManager', 'launch', {}, 100)).rejects.toMatchObject({ code: 'unavailable' });
  });

  it('PalmServiceBridge: monta URI serviço/método e resolve a resposta', async () => {
    const { win, instances } = installFakePalm(() => JSON.stringify({ returnValue: true, exist: true }));
    const b = createLunaBridge(win);
    expect(b.via).toBe('PalmServiceBridge');
    const res = await b.call('luna://com.webos.applicationManager', 'getAppLoadStatus', { appId: 'netflix' }, 1000);
    expect(res.exist).toBe(true);
    expect(instances[0].uri).toBe('luna://com.webos.applicationManager/getAppLoadStatus');
    expect(JSON.parse(instances[0].params)).toEqual({ appId: 'netflix' });
    expect(instances[0].cancelled).toBe(true); // liberada após a resposta
  });

  it('returnValue:false vira LunaError com o código da LG', async () => {
    const { win } = installFakePalm(() => JSON.stringify({ returnValue: false, errorCode: -101, errorText: 'The app was not found.' }));
    const err = await createLunaBridge(win)
      .call('luna://com.webos.applicationManager', 'launch', { id: 'x' }, 1000)
      .catch((e) => e);
    expect(err).toBeInstanceOf(LunaError);
    expect(err.code).toBe(-101);
  });

  it('timeout cancela a chamada pendente', async () => {
    vi.useFakeTimers();
    const { win, instances } = installFakePalm(() => null);
    const p = createLunaBridge(win).call('luna://com.webos.applicationManager', 'launch', { id: 'x' }, 500);
    const assertion = expect(p).rejects.toMatchObject({ code: 'timeout' });
    vi.advanceTimersByTime(600);
    await assertion;
    expect(instances[0].cancelled).toBe(true);
  });

  it('bloqueia serviço/método malformado', async () => {
    const { win, instances } = installFakePalm(() => '{}');
    await expect(createLunaBridge(win).call('luna://x y', 'launch', {}, 100)).rejects.toMatchObject({ code: 'exception' });
    expect(instances.length).toBe(0);
  });

  it('prefere webOS.service.request quando o webOSTV.js está presente', async () => {
    const seen: string[] = [];
    const win = {
      webOS: {
        service: {
          request(uri: string, o: { method: string; onSuccess: (r: object) => void }) {
            seen.push(uri + '/' + o.method);
            o.onSuccess({ returnValue: true });
          },
        },
      },
    } as unknown as Window;
    const b = createLunaBridge(win);
    expect(b.via).toBe('webOSTV.js');
    await b.call('luna://com.webos.applicationManager', 'launch', { id: 'netflix' }, 1000);
    expect(seen).toEqual(['luna://com.webos.applicationManager/launch']);
  });
});
