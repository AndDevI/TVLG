import { DEFAULT_FAVORITE_KEYS, DEFAULT_FAVORITES_LIMIT } from '../webos/catalog';
import type { LauncherApp } from '../webos/types';
import { MAX_FAVORITES } from './settings';

/**
 * Regras da fileira "Seus aplicativos". Funções puras (testáveis).
 * - favoritos salvos: na ordem do usuário, ocultando apps não encontrados
 *   (o ID continua salvo: a listagem pode falhar temporariamente);
 * - sem favoritos salvos: ordem padrão do catálogo, completada com outros apps
 *   CONFIRMADOS até o limite.
 */
export function resolveShelf(apps: LauncherApp[], favorites: string[]): LauncherApp[] {
  const byId: { [id: string]: LauncherApp } = {};
  for (const a of apps) byId[a.id] = a;

  if (favorites.length) {
    const out: LauncherApp[] = [];
    for (const id of favorites) if (byId[id]) out.push(byId[id]);
    if (out.length) return out;
  }
  return defaultShelf(apps);
}

export function defaultShelf(apps: LauncherApp[]): LauncherApp[] {
  const out: LauncherApp[] = [];
  const used: { [id: string]: boolean } = {};
  for (const key of DEFAULT_FAVORITE_KEYS) {
    for (const a of apps) {
      if (a.catalogKey === key && !used[a.id]) {
        out.push(a);
        used[a.id] = true;
        break;
      }
    }
  }
  for (const a of apps) {
    if (out.length >= DEFAULT_FAVORITES_LIMIT) break;
    if (!used[a.id] && a.verified) {
      out.push(a);
      used[a.id] = true;
    }
  }
  return out.slice(0, DEFAULT_FAVORITES_LIMIT);
}

/** IDs efetivos atuais (materializa a ordem padrão antes de editar). */
export function effectiveFavoriteIds(apps: LauncherApp[], favorites: string[]): string[] {
  const shelf = resolveShelf(apps, favorites);
  const ids: string[] = [];
  for (const a of shelf) ids.push(a.id);
  // Preserva favoritos salvos que não apareceram nesta listagem.
  for (const id of favorites) if (ids.indexOf(id) === -1) ids.push(id);
  return ids;
}

export function toggleFavorite(ids: string[], id: string): string[] {
  const out = ids.slice();
  const i = out.indexOf(id);
  if (i === -1) {
    if (out.length < MAX_FAVORITES) out.push(id);
  } else {
    out.splice(i, 1);
  }
  return out;
}

/** Move `id` uma posição entre os itens VISÍVEIS (ids presentes em `visible`). */
export function moveFavorite(ids: string[], visible: string[], id: string, delta: -1 | 1): string[] {
  const vi = visible.indexOf(id);
  const target = visible[vi + delta];
  if (vi === -1 || target === undefined) return ids;
  const out = ids.slice();
  const a = out.indexOf(id);
  const b = out.indexOf(target);
  if (a === -1 || b === -1) return ids;
  out[a] = target;
  out[b] = id;
  return out;
}

const ACCENTS: { [c: string]: string } = {
  á: 'a', à: 'a', â: 'a', ã: 'a', ä: 'a', é: 'e', ê: 'e', è: 'e', í: 'i', ì: 'i', î: 'i',
  ó: 'o', ô: 'o', õ: 'o', ò: 'o', ö: 'o', ú: 'u', ù: 'u', û: 'u', ü: 'u', ç: 'c', ñ: 'n',
};

export function foldText(s: string): string {
  return s.toLowerCase().replace(/[^\u0000-~]/g, function (c) {
    return ACCENTS[c] || c;
  });
}

export function filterApps(apps: LauncherApp[], query: string): LauncherApp[] {
  const q = foldText(query.replace(/^\s+|\s+$/g, ''));
  const list = apps.slice().sort(function (a, b) {
    return foldText(a.name) < foldText(b.name) ? -1 : foldText(a.name) > foldText(b.name) ? 1 : 0;
  });
  if (!q) return list;
  const out: LauncherApp[] = [];
  for (const a of list) if (foldText(a.name).indexOf(q) !== -1) out.push(a);
  return out;
}
