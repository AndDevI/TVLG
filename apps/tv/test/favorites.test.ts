import { describe, expect, it } from 'vitest';
import { defaultShelf, effectiveFavoriteIds, filterApps, foldText, moveFavorite, resolveShelf, toggleFavorite } from '../src/services/favorites';
import type { LauncherApp } from '../src/webos/types';

const app = (id: string, name: string, catalogKey?: string, verified = true): LauncherApp => ({
  id,
  name,
  installed: verified,
  canLaunch: true,
  verified,
  source: verified ? 'launchpoints' : 'unverified',
  catalogKey,
});

const apps = [
  app('com.x.random', 'Zeta App'),
  app('youtube.leanback.v4', 'YouTube', 'youtube'),
  app('netflix', 'Netflix', 'netflix'),
  app('com.palm.app.settings', 'Configurações', 'settings'),
];

const ids = (list: LauncherApp[]) => list.map((a) => a.id);

describe('fileira de favoritos', () => {
  it('ordem padrão segue o catálogo e completa com apps confirmados', () => {
    expect(ids(defaultShelf(apps))).toEqual(['netflix', 'youtube.leanback.v4', 'com.palm.app.settings', 'com.x.random']);
  });

  it('não completa a fileira com apps não verificados', () => {
    const list = [app('netflix', 'Netflix', 'netflix'), app('maybe', 'Talvez', undefined, false)];
    expect(ids(defaultShelf(list))).toEqual(['netflix']);
  });

  it('favoritos salvos mantêm a ordem do usuário e escondem os ausentes', () => {
    expect(ids(resolveShelf(apps, ['com.palm.app.settings', 'removido', 'netflix']))).toEqual(['com.palm.app.settings', 'netflix']);
  });

  it('se nenhum favorito salvo existir, volta à ordem padrão (apps sempre visíveis)', () => {
    expect(ids(resolveShelf(apps, ['removido']))).toEqual(ids(defaultShelf(apps)));
  });

  it('effectiveFavoriteIds preserva favoritos fora da listagem atual', () => {
    expect(effectiveFavoriteIds(apps, ['netflix', 'sumiu'])).toEqual(['netflix', 'sumiu']);
  });

  it('toggle adiciona e remove', () => {
    expect(toggleFavorite(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleFavorite(['a', 'b'], 'a')).toEqual(['b']);
  });

  it('move troca com o vizinho visível e para nas bordas', () => {
    const all = ['a', 'oculto', 'b', 'c'];
    const visible = ['a', 'b', 'c'];
    expect(moveFavorite(all, visible, 'b', -1)).toEqual(['b', 'oculto', 'a', 'c']);
    expect(moveFavorite(all, visible, 'c', 1)).toBe(all);
  });
});

describe('busca', () => {
  it('ignora acentos e caixa, ordena por nome', () => {
    expect(foldText('Configurações')).toBe('configuracoes');
    expect(ids(filterApps(apps, 'config'))).toEqual(['com.palm.app.settings']);
    expect(ids(filterApps(apps, ''))).toEqual(['com.palm.app.settings', 'netflix', 'youtube.leanback.v4', 'com.x.random']);
    expect(filterApps(apps, 'nada')).toEqual([]);
  });
});
