/**
 * Rolagem por transform (composição) em vez de scrollLeft/scrollTop:
 * mantém o item focado visível sem relayout.
 */
export class Scroller {
  private offset = 0;

  constructor(
    private viewport: HTMLElement,
    private track: HTMLElement,
    private axis: 'x' | 'y',
  ) {}

  reset(): void {
    this.offset = 0;
    this.apply();
  }

  ensureVisible(item: HTMLElement): void {
    if (!this.track.contains(item)) return;
    const pad = 16;
    const start = this.axis === 'x' ? item.offsetLeft : item.offsetTop;
    const size = this.axis === 'x' ? item.offsetWidth : item.offsetHeight;
    const view = this.axis === 'x' ? this.viewport.clientWidth : this.viewport.clientHeight;
    const total = this.axis === 'x' ? this.track.scrollWidth : this.track.scrollHeight;
    let next = this.offset;
    if (start - pad < next) next = start - pad;
    else if (start + size + pad > next + view) next = start + size + pad - view;
    const max = Math.max(0, total - view);
    if (next > max) next = max;
    if (next < 0) next = 0;
    if (next !== this.offset) {
      this.offset = next;
      this.apply();
    }
  }

  private apply(): void {
    const t = this.axis === 'x' ? 'translate3d(' + -this.offset + 'px,0,0)' : 'translate3d(0,' + -this.offset + 'px,0)';
    const s = this.track.style as CSSStyleDeclaration & { webkitTransform?: string };
    s.webkitTransform = t;
    s.transform = t;
  }
}
