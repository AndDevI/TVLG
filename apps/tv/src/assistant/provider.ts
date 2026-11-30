/**
 * Ponto de extensão para o Jarvis residencial (plano §6 Fase 8).
 * NADA aqui abre conexão, microfone ou tráfego de rede nesta versão.
 * Nunca embutir token de IA no app da TV — o pareamento futuro será por
 * servidor local com credencial própria do dispositivo.
 */
export type AssistantState = 'disabled' | 'idle' | 'listening' | 'thinking' | 'speaking' | 'error';

export type AssistantEvent =
  | { type: 'assistant:connected' }
  | { type: 'assistant:state'; state: AssistantState }
  | { type: 'assistant:notification'; title: string; body: string };

export interface AssistantProvider {
  readonly id: string;
  readonly enabled: boolean;
  state(): AssistantState;
  subscribe(listener: (e: AssistantEvent) => void): () => void;
  connect(): Promise<void>;
  disconnect(): void;
}

export class DisabledProvider implements AssistantProvider {
  readonly id = 'disabled';
  readonly enabled = false;

  state(): AssistantState {
    return 'disabled';
  }

  subscribe(): () => void {
    return function () {
      /* nenhum evento é emitido */
    };
  }

  connect(): Promise<void> {
    return Promise.reject(new Error('Assistente Jarvis não faz parte desta versão.'));
  }

  disconnect(): void {
    /* nada a desconectar */
  }
}
