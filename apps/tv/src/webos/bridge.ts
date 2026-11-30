/**
 * Chamada a serviços Luna a partir do app empacotado.
 *
 * Ordem de preferência:
 *   1. window.webOS.service.request (se o webOSTV.js oficial for incluído);
 *   2. PalmServiceBridge (a ponte nativa que o próprio webOSTV.js usa).
 * Toda chamada tem timeout. Sem bridge → `available = false` e o app usa o
 * adaptador mock (navegador) ou mostra erro claro.
 */
export type LunaResponse = { returnValue?: boolean; errorCode?: number; errorText?: string; [k: string]: unknown };

/**
 * Classe simples (não estende Error): subclasses de built-ins perdem o
 * `instanceof` quando transpiladas para ES5 em motores antigos.
 */
export class LunaError {
  readonly name = 'LunaError';
  readonly message: string;
  constructor(
    public code: number | 'timeout' | 'unavailable' | 'exception',
    public errorText: string,
    public response?: LunaResponse,
  ) {
    this.message = errorText;
  }
}

export interface LunaBridge {
  readonly available: boolean;
  readonly via: 'webOSTV.js' | 'PalmServiceBridge' | 'none';
  call(service: string, method: string, params: object, timeoutMs: number): Promise<LunaResponse>;
}

const SERVICE_RE = /^luna:\/\/[a-z0-9.]+$/i;
const METHOD_RE = /^[A-Za-z][A-Za-z0-9/]*$/;

export function createLunaBridge(win: Window): LunaBridge {
  const webOS = win.webOS;
  if (webOS && webOS.service && typeof webOS.service.request === 'function') {
    const request = webOS.service.request;
    return {
      available: true,
      via: 'webOSTV.js',
      call(service, method, params, timeoutMs) {
        return withTimeout(timeoutMs, function (ok, fail) {
          guard(service, method);
          request.call(webOS.service, service, {
            method,
            parameters: params,
            onSuccess: function (res) {
              settle(res as LunaResponse, ok, fail);
            },
            onFailure: function (res) {
              const r = (res || {}) as LunaResponse;
              fail(new LunaError(typeof r.errorCode === 'number' ? r.errorCode : -1, String(r.errorText || 'falha'), r));
            },
          });
        });
      },
    };
  }

  const Bridge = win.PalmServiceBridge;
  if (typeof Bridge === 'function') {
    // Mantém referência às pontes em voo: sem isso o GC pode coletá-las antes do callback.
    const inflight: PalmServiceBridgeInstance[] = [];
    return {
      available: true,
      via: 'PalmServiceBridge',
      call(service, method, params, timeoutMs) {
        let bridge: PalmServiceBridgeInstance | null = null;
        const release = function () {
          if (!bridge) return;
          const i = inflight.indexOf(bridge);
          if (i !== -1) inflight.splice(i, 1);
          try {
            bridge.cancel();
          } catch (e) {
            /* ignora */
          }
          bridge = null;
        };
        return withTimeout(
          timeoutMs,
          function (ok, fail) {
            guard(service, method);
            bridge = new Bridge();
            inflight.push(bridge);
            bridge.onservicecallback = function (msg: string) {
              let res: LunaResponse;
              try {
                res = JSON.parse(msg) as LunaResponse;
              } catch (e) {
                release();
                fail(new LunaError('exception', 'resposta inválida do serviço'));
                return;
              }
              release();
              settle(res, ok, fail);
            };
            bridge.call(service + '/' + method, JSON.stringify(params || {}));
          },
          release,
        );
      },
    };
  }

  return {
    available: false,
    via: 'none',
    call() {
      return Promise.reject(new LunaError('unavailable', 'serviços webOS indisponíveis neste ambiente'));
    },
  };
}

function guard(service: string, method: string): void {
  if (!SERVICE_RE.test(service) || !METHOD_RE.test(method)) {
    throw new LunaError('exception', 'serviço/método inválido');
  }
}

function settle(res: LunaResponse, ok: (r: LunaResponse) => void, fail: (e: LunaError) => void): void {
  if (res && res.returnValue === false) {
    fail(new LunaError(typeof res.errorCode === 'number' ? res.errorCode : -1, String(res.errorText || 'falha'), res));
  } else {
    ok(res || {});
  }
}

function withTimeout(
  ms: number,
  run: (ok: (r: LunaResponse) => void, fail: (e: LunaError) => void) => void,
  onTimeout?: () => void,
): Promise<LunaResponse> {
  return new Promise<LunaResponse>(function (resolve, reject) {
    let done = false;
    const timer = setTimeout(function () {
      if (done) return;
      done = true;
      if (onTimeout) onTimeout();
      reject(new LunaError('timeout', 'sem resposta em ' + ms + ' ms'));
    }, ms);
    const ok = function (r: LunaResponse) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(r);
    };
    const fail = function (e: LunaError) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      reject(e);
    };
    try {
      run(ok, fail);
    } catch (e) {
      fail(e instanceof LunaError ? e : new LunaError('exception', String((e as Error).message || e)));
    }
  });
}
