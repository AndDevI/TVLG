/**
 * Medições para a Fase 5 — números reais medidos na TV, nunca estimados.
 * - tempo até interativo: navegação → primeiro frame com a Home montada;
 * - medidor de FPS opcional (desligado por padrão; liga em Preferências);
 * - inatividade: pausa animações e escurece a tela (proteção OLED).
 */
export function nowMs(): number {
  return window.performance && window.performance.now ? window.performance.now() : new Date().getTime();
}

/** Resolve após dois frames: a Home já foi pintada. */
export function measureInteractive(cb: (ms: number) => void): void {
  const raf = window.requestAnimationFrame;
  if (!raf) {
    setTimeout(function () {
      cb(Math.round(nowMs()));
    }, 0);
    return;
  }
  raf(function () {
    raf(function () {
      cb(Math.round(nowMs()));
    });
  });
}

export class FpsMeter {
  private running = false;
  private frames = 0;
  private windowStart = 0;
  private handle = 0;

  constructor(private onSample: (fps: number) => void) {}

  start(): void {
    if (this.running || !window.requestAnimationFrame) return;
    this.running = true;
    this.frames = 0;
    this.windowStart = nowMs();
    const self = this;
    const tick = function () {
      if (!self.running) return;
      self.frames++;
      const t = nowMs();
      if (t - self.windowStart >= 1000) {
        self.onSample(Math.round((self.frames * 1000) / (t - self.windowStart)));
        self.frames = 0;
        self.windowStart = t;
      }
      self.handle = window.requestAnimationFrame(tick);
    };
    this.handle = window.requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    if (this.handle && window.cancelAnimationFrame) window.cancelAnimationFrame(this.handle);
    this.handle = 0;
  }
}

export type IdleState = 'active' | 'paused' | 'dimmed';

/**
 * Máquina de inatividade com UM timer pendente por vez (sem polling).
 * pauseAfterMs: para animações; dimAfterMs: escurece a tela.
 */
export class IdleTracker {
  private timer: number | null = null;
  private state: IdleState = 'active';

  constructor(
    private pauseAfterMs: number,
    private dimAfterMs: number,
    private onChange: (s: IdleState) => void,
  ) {}

  setPauseAfter(ms: number): void {
    this.pauseAfterMs = ms;
    this.activity();
  }

  activity(): void {
    if (this.state !== 'active') {
      this.state = 'active';
      this.onChange('active');
    }
    this.schedule(this.pauseAfterMs, 'paused');
  }

  stop(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private schedule(ms: number, next: IdleState): void {
    this.stop();
    const self = this;
    this.timer = window.setTimeout(function () {
      self.state = next;
      self.onChange(next);
      if (next === 'paused' && self.dimAfterMs > self.pauseAfterMs) {
        self.schedule(self.dimAfterMs - self.pauseAfterMs, 'dimmed');
      } else {
        self.timer = null;
      }
    }, ms);
  }
}
