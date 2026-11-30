/** Injetados pelo vite.config.ts em tempo de build. */
declare const __APP_VERSION__: string;
declare const __BUILD_ID__: string;
declare const __BUILD_TIME__: string;

/**
 * Ponte nativa exposta pelo Web App Manager do webOS a apps empacotados.
 * É o mecanismo que o webOSTV.js oficial usa por baixo de webOS.service.request.
 */
interface PalmServiceBridgeInstance {
  onservicecallback: ((message: string) => void) | null;
  call(uri: string, params: string): void;
  cancel(): void;
}

interface WebOSServiceRequestOptions {
  method: string;
  parameters?: object;
  onSuccess?: (res: Record<string, unknown>) => void;
  onFailure?: (res: Record<string, unknown>) => void;
  subscribe?: boolean;
}

interface Window {
  PalmServiceBridge?: { new (): PalmServiceBridgeInstance };
  PalmSystem?: { identifier?: string; activate?: () => void; deviceInfo?: string };
  webOS?: {
    service?: { request?: (uri: string, options: WebOSServiceRequestOptions) => unknown };
  };
}

/** CSS importado só pelo efeito colateral (o Vite extrai para um arquivo). */
declare module '*.css';
