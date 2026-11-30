/**
 * Helpers mínimos de DOM. Regra do projeto: texto vindo de dados (nomes de apps,
 * metadados do webOS) entra SOMENTE via textContent — nunca innerHTML.
 * A única exceção é `svgIcon`, que recebe constantes do próprio código.
 */
export type Attrs = { [name: string]: string | number | boolean | null | undefined };

export function h(tag: string, attrs?: Attrs | null, children?: Array<Node | string | null | undefined>): HTMLElement {
  const el = document.createElement(tag);
  if (attrs) {
    for (const name in attrs) {
      if (!Object.prototype.hasOwnProperty.call(attrs, name)) continue;
      const v = attrs[name];
      if (v === null || v === undefined || v === false) continue;
      if (name === 'class') el.className = String(v);
      else if (name === 'text') el.textContent = String(v);
      else el.setAttribute(name, v === true ? '' : String(v));
    }
  }
  if (children) {
    for (const c of children) {
      if (c === null || c === undefined) continue;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
  }
  return el;
}

export function clear(el: Element): void {
  while (el.firstChild) el.removeChild(el.firstChild);
}

/** Atualiza texto só quando muda (evita relayout desnecessário a cada minuto). */
export function setText(el: Element, value: string): void {
  if (el.textContent !== value) el.textContent = value;
}

export function toggleClass(el: Element, cls: string, on: boolean): void {
  const has = (' ' + el.className + ' ').indexOf(' ' + cls + ' ') !== -1;
  if (on && !has) el.className = el.className ? el.className + ' ' + cls : cls;
  else if (!on && has) el.className = (' ' + el.className + ' ').replace(' ' + cls + ' ', ' ').replace(/^\s+|\s+$/g, '');
}

export function hasClass(el: Element, cls: string): boolean {
  return (' ' + el.className + ' ').indexOf(' ' + cls + ' ') !== -1;
}

/** Ícone SVG a partir de constante do código (src/ui/icons.ts). */
export function svgIcon(markup: string, cls?: string): HTMLElement {
  const span = h('span', { class: cls ? 'icon ' + cls : 'icon', 'aria-hidden': 'true' });
  span.innerHTML = markup;
  return span;
}

/** Equivalente a Element.closest (só existe a partir do Chromium 41). */
export function closestWithAttr(start: Element | null, attr: string, stop?: Element): HTMLElement | null {
  let cur: Element | null = start;
  while (cur && cur !== stop) {
    if (cur.nodeType === 1 && cur.hasAttribute(attr)) return cur as HTMLElement;
    cur = cur.parentElement;
  }
  return null;
}
