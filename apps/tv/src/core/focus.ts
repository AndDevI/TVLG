/**
 * Navegação espacial para D-pad.
 *
 * - Foco é uma CLASSE (`is-focused`), não o foco nativo do DOM: element.focus()
 *   rola ancestrais com overflow:hidden e desloca o layout na TV. Foco nativo só
 *   é usado em campos de texto, para abrir o teclado virtual do webOS.
 * - O próximo alvo é escolhido pela geometria (getBoundingClientRect), então o
 *   layout pode mudar sem reescrever um grafo de navegação.
 * - O último foco de cada escopo (tela) é lembrado para o retorno de apps.
 */
export type Dir = 'up' | 'down' | 'left' | 'right';
export type Box = { left: number; top: number; width: number; height: number };
export type Candidate<T> = { item: T; box: Box };

const FOCUSABLE = 'data-focusable';
const FOCUSED_CLASS = 'is-focused';

function overlap(a0: number, a1: number, b0: number, b1: number): number {
  return Math.min(a1, b1) - Math.max(a0, b0);
}

/**
 * Escolhe o candidato mais próximo na direção pedida. Função pura para teste.
 * Pontuação = distância no eixo principal + 3 × afastamento no eixo ortogonal
 * (zero quando há sobreposição), com desempate pela distância entre centros.
 *
 * ←/→ só andam na MESMA linha (exigem sobreposição vertical): no fim da
 * fileira o foco fica parado em vez de saltar na diagonal.
 * ↑/↓ preferem quem se sobrepõe, mas aceitam o mais próximo (ex.: de um
 * cartão para os botões do cabeçalho, que ficam à direita).
 */
export function pickNext<T>(from: Box, candidates: Array<Candidate<T>>, dir: Dir): T | null {
  const fr = from.left + from.width;
  const fb = from.top + from.height;
  const fcx = from.left + from.width / 2;
  const fcy = from.top + from.height / 2;
  const EPS = 1;
  const horizontal = dir === 'left' || dir === 'right';
  let best: T | null = null;
  let bestScore = Infinity;
  let bestAligned: T | null = null;
  let bestAlignedScore = Infinity;

  for (const c of candidates) {
    const b = c.box;
    if (b.width <= 0 || b.height <= 0) continue;
    const br = b.left + b.width;
    const bb = b.top + b.height;
    const cx = b.left + b.width / 2;
    const cy = b.top + b.height / 2;
    let primary: number;
    let ortho: number;

    if (dir === 'right') {
      if (cx <= fcx + EPS) continue;
      primary = Math.max(0, b.left - fr);
      const ov = overlap(from.top, fb, b.top, bb);
      ortho = ov > 0 ? 0 : -ov;
    } else if (dir === 'left') {
      if (cx >= fcx - EPS) continue;
      primary = Math.max(0, from.left - br);
      const ov = overlap(from.top, fb, b.top, bb);
      ortho = ov > 0 ? 0 : -ov;
    } else if (dir === 'down') {
      if (cy <= fcy + EPS) continue;
      primary = Math.max(0, b.top - fb);
      const ov = overlap(from.left, fr, b.left, br);
      ortho = ov > 0 ? 0 : -ov;
    } else {
      if (cy >= fcy - EPS) continue;
      primary = Math.max(0, from.top - bb);
      const ov = overlap(from.left, fr, b.left, br);
      ortho = ov > 0 ? 0 : -ov;
    }

    const centerDist = Math.abs(cx - fcx) + Math.abs(cy - fcy);
    const score = primary + ortho * 3 + centerDist * 0.01;
    if (ortho === 0 && score < bestAlignedScore) {
      bestAlignedScore = score;
      bestAligned = c.item;
    }
    if (score < bestScore) {
      bestScore = score;
      best = c.item;
    }
  }
  if (horizontal) return bestAligned;
  return bestAligned !== null ? bestAligned : best;
}

export type FocusHooks = {
  onFocus?: (el: HTMLElement) => void;
  /** Chamado quando não há vizinho na direção; retorne true se tratou. */
  onEdge?: (dir: Dir, from: HTMLElement) => boolean;
};

export class FocusManager {
  private scope: HTMLElement;
  private scopeName = 'root';
  private current: HTMLElement | null = null;
  private memory: { [scope: string]: string } = {};

  constructor(scope: HTMLElement, private hooks: FocusHooks = {}) {
    this.scope = scope;
  }

  get focused(): HTMLElement | null {
    return this.current;
  }

  setScope(name: string, el: HTMLElement): void {
    this.rememberCurrent();
    this.blur();
    this.scopeName = name;
    this.scope = el;
  }

  /** Remove o foco visual atual (sempre limpa a classe antes de esquecer o elemento). */
  blur(): void {
    if (this.current) removeFocusClass(this.current);
    this.current = null;
  }

  list(): HTMLElement[] {
    const nodes = this.scope.querySelectorAll('[' + FOCUSABLE + ']');
    const out: HTMLElement[] = [];
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i] as HTMLElement;
      if (el.getAttribute('aria-disabled') === 'true') continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      out.push(el);
    }
    return out;
  }

  focus(el: HTMLElement | null): void {
    if (!el || el === this.current) return;
    if (this.current) {
      removeFocusClass(this.current);
    }
    this.current = el;
    addFocusClass(el);
    if (this.hooks.onFocus) this.hooks.onFocus(el);
  }

  /** Foca pelo id estável (data-fid) ou o primeiro focável do escopo. */
  restore(preferredFid?: string): void {
    const fid = preferredFid || this.memory[this.scopeName];
    let target: HTMLElement | null = null;
    if (fid) {
      const el = this.scope.querySelector('[data-fid="' + cssEscapeFid(fid) + '"]') as HTMLElement | null;
      if (el && el.hasAttribute(FOCUSABLE)) target = el;
    }
    if (!target) {
      const all = this.list();
      target = all.length ? all[0] : null;
    }
    if (!target) {
      this.blur();
      return;
    }
    if (target === this.current) {
      // Mesmo elemento: reaplica a classe (pode ter sido recriado) e o efeito do foco.
      addFocusClass(target);
      if (this.hooks.onFocus) this.hooks.onFocus(target);
      return;
    }
    this.focus(target);
  }

  /** Revalida o foco atual após re-render (o elemento pode ter sido trocado). */
  revalidate(): void {
    if (this.current && this.scope.contains(this.current)) return;
    const fid = this.current ? this.current.getAttribute('data-fid') : null;
    this.blur();
    this.restore(fid || undefined);
  }

  move(dir: Dir): boolean {
    if (!this.current || !this.scope.contains(this.current)) {
      this.restore();
      return !!this.current;
    }
    const from = this.current;
    const candidates: Array<Candidate<HTMLElement>> = [];
    const all = this.list();
    for (const el of all) {
      if (el === from) continue;
      candidates.push({ item: el, box: el.getBoundingClientRect() });
    }
    const next = pickNext(from.getBoundingClientRect(), candidates, dir);
    if (next) {
      this.focus(next);
      return true;
    }
    return this.hooks.onEdge ? this.hooks.onEdge(dir, from) : false;
  }

  rememberCurrent(): void {
    if (this.current) {
      const fid = this.current.getAttribute('data-fid');
      if (fid) this.memory[this.scopeName] = fid;
    }
  }
}

function addFocusClass(el: HTMLElement): void {
  if ((' ' + el.className + ' ').indexOf(' ' + FOCUSED_CLASS + ' ') === -1) {
    el.className = el.className ? el.className + ' ' + FOCUSED_CLASS : FOCUSED_CLASS;
  }
}

function removeFocusClass(el: HTMLElement): void {
  el.className = (' ' + el.className + ' ').replace(' ' + FOCUSED_CLASS + ' ', ' ').replace(/^\s+|\s+$/g, '');
}

function cssEscapeFid(fid: string): string {
  return fid.replace(/["\\]/g, '\\$&');
}
