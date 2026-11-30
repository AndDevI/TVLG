import { describe, expect, it } from 'vitest';
import { FocusManager, pickNext, type Box } from '../src/core/focus';

const box = (left: number, top: number, width = 100, height = 100): Box => ({ left, top, width, height });

describe('pickNext', () => {
  // Layout parecido com a Home: 3 cartões em cima, 4 tiles embaixo.
  const cards = [
    { item: 'card1', box: box(0, 0, 300, 100) },
    { item: 'card2', box: box(330, 0, 300, 100) },
    { item: 'card3', box: box(660, 0, 300, 100) },
  ];
  const tiles = [
    { item: 'tile1', box: box(0, 200) },
    { item: 'tile2', box: box(130, 200) },
    { item: 'tile3', box: box(260, 200) },
    { item: 'tile4', box: box(390, 200) },
  ];
  const all = cards.concat(tiles);

  it('anda para o vizinho imediato na horizontal', () => {
    expect(pickNext(box(130, 200), all.filter((c) => c.item !== 'tile2'), 'right')).toBe('tile3');
    expect(pickNext(box(130, 200), all.filter((c) => c.item !== 'tile2'), 'left')).toBe('tile1');
  });

  it('sobe para o cartão que se sobrepõe horizontalmente', () => {
    expect(pickNext(box(390, 200), all, 'up')).toBe('card2');
    expect(pickNext(box(0, 200), all, 'up')).toBe('card1');
  });

  it('desce do cartão para o tile mais alinhado', () => {
    expect(pickNext(box(330, 0, 300, 100), all, 'down')).toBe('tile4');
  });

  it('retorna null quando não há nada na direção', () => {
    expect(pickNext(box(390, 200), all, 'right')).toBeNull();
    expect(pickNext(box(0, 0, 300, 100), all, 'up')).toBeNull();
  });

  it('↑ sem ninguém alinhado aceita o mais próximo (cartão → botão do cabeçalho)', () => {
    const header = [{ item: 'search', box: box(1600, -200, 64, 64) }];
    expect(pickNext(box(0, 0, 300, 100), header, 'up')).toBe('search');
  });

  it('→ não salta na diagonal para outra linha', () => {
    const diag = [{ item: 'above-right', box: box(500, -150, 300, 100) }];
    expect(pickNext(box(0, 0, 300, 100), diag, 'right')).toBeNull();
  });

  it('ignora candidatos invisíveis (tamanho zero)', () => {
    const hidden = [{ item: 'ghost', box: box(130, 200, 0, 0) }, { item: 'real', box: box(260, 200) }];
    expect(pickNext(box(0, 200), hidden, 'right')).toBe('real');
  });
});

function makeEl(fid: string, rect: Box): HTMLElement {
  const el = document.createElement('div');
  el.setAttribute('data-focusable', '');
  el.setAttribute('data-fid', fid);
  el.getBoundingClientRect = () =>
    ({ left: rect.left, top: rect.top, width: rect.width, height: rect.height, right: rect.left + rect.width, bottom: rect.top + rect.height, x: rect.left, y: rect.top, toJSON() {} }) as DOMRect;
  return el;
}

function focusedFids(root: HTMLElement): string[] {
  const out: string[] = [];
  const list = root.querySelectorAll('.is-focused');
  for (let i = 0; i < list.length; i++) out.push(list[i].getAttribute('data-fid') || '');
  return out;
}

describe('FocusManager', () => {
  it('nunca deixa dois elementos focados (regressão: restore após revalidate)', () => {
    const root = document.createElement('div');
    const a = makeEl('a', box(0, 0));
    const b = makeEl('b', box(200, 0));
    root.appendChild(a);
    root.appendChild(b);
    const fm = new FocusManager(root);
    fm.revalidate(); // sem foco → foca o primeiro
    expect(focusedFids(root)).toEqual(['a']);
    fm.restore('b');
    expect(focusedFids(root)).toEqual(['b']);
  });

  it('limpa a classe ao trocar de escopo e lembra o último foco por escopo', () => {
    const home = document.createElement('div');
    const other = document.createElement('div');
    home.appendChild(makeEl('h1', box(0, 0)));
    home.appendChild(makeEl('h2', box(200, 0)));
    other.appendChild(makeEl('o1', box(0, 0)));
    const fm = new FocusManager(home);
    fm.restore('h2');
    fm.setScope('other', other);
    fm.restore();
    expect(focusedFids(home)).toEqual([]);
    expect(focusedFids(other)).toEqual(['o1']);
    fm.setScope('root', home);
    fm.restore();
    expect(focusedFids(home)).toEqual(['h2']);
    expect(focusedFids(other)).toEqual([]);
  });

  it('move pela geometria e chama onEdge na borda', () => {
    const root = document.createElement('div');
    root.appendChild(makeEl('a', box(0, 0)));
    root.appendChild(makeEl('b', box(200, 0)));
    const edges: string[] = [];
    const fm = new FocusManager(root, {
      onEdge(dir) {
        edges.push(dir);
        return true;
      },
    });
    fm.restore('a');
    expect(fm.move('right')).toBe(true);
    expect(focusedFids(root)).toEqual(['b']);
    fm.move('right');
    expect(edges).toEqual(['right']);
    expect(focusedFids(root)).toEqual(['b']);
  });

  it('reencontra o elemento pelo data-fid quando a lista é recriada', () => {
    const root = document.createElement('div');
    const old = makeEl('shelf:netflix', box(0, 0));
    root.appendChild(old);
    const fm = new FocusManager(root);
    fm.restore('shelf:netflix');
    root.removeChild(old);
    const fresh = makeEl('shelf:netflix', box(0, 0));
    root.appendChild(fresh);
    fm.revalidate();
    expect(fm.focused).toBe(fresh);
    expect(focusedFids(root)).toEqual(['shelf:netflix']);
  });
});
