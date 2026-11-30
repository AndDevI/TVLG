import { LunaError, type LunaBridge, type LunaResponse } from '../src/webos/bridge';

export type Handler = (params: { [k: string]: unknown }) => LunaResponse | LunaError;

/** Ponte Luna falsa: responde por "serviço/método"; ausente = método inexistente. */
export function fakeBridge(handlers: { [uri: string]: Handler }): LunaBridge & { calls: string[] } {
  const calls: string[] = [];
  return {
    available: true,
    via: 'PalmServiceBridge',
    calls,
    call(service, method, params) {
      const key = service + '/' + method;
      calls.push(key);
      const h = handlers[key];
      if (!h) return Promise.reject(new LunaError(-1, 'Unknown method "' + method + '"'));
      const res = h(params as { [k: string]: unknown });
      return res instanceof LunaError ? Promise.reject(res) : Promise.resolve(res);
    },
  };
}
