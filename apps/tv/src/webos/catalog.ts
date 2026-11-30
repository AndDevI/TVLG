/**
 * Catálogo de apps conhecidos com IDs CANDIDATOS.
 *
 * ATENÇÃO: nenhum ID abaixo foi confirmado na TV-alvo. Eles vêm de convenções
 * públicas da comunidade webOS (ex.: catálogo do FreeMyTvWebOS, MIT) e variam
 * por versão do webOS. Regra do plano §6 Fase 4: o app só exibe um item como
 * instalado depois de confirmado pelo próprio webOS (listLaunchPoints ou
 * getAppLoadStatus). Atualize `verifiedOn` ao validar em um aparelho real.
 */
export type CatalogEntry = {
  key: string;
  name: string;
  candidates: string[];
  /** Modelo/firmware onde o ID foi confirmado; vazio = não verificado. */
  verifiedOn: string[];
};

export const CATALOG: CatalogEntry[] = [
  { key: 'netflix', name: 'Netflix', candidates: ['netflix'], verifiedOn: [] },
  { key: 'youtube', name: 'YouTube', candidates: ['youtube.leanback.v4'], verifiedOn: [] },
  { key: 'prime', name: 'Prime Video', candidates: ['amazon'], verifiedOn: [] },
  { key: 'spotify', name: 'Spotify', candidates: ['spotify-beehive'], verifiedOn: [] },
  { key: 'browser', name: 'Navegador', candidates: ['com.webos.app.browser'], verifiedOn: [] },
  { key: 'store', name: 'LG Store', candidates: ['com.webos.app.discovery', 'com.webos.app.lgstore'], verifiedOn: [] },
  { key: 'settings', name: 'Configurações', candidates: ['com.palm.app.settings'], verifiedOn: [] },
  { key: 'globoplay', name: 'Globoplay', candidates: ['globoplaywebos'], verifiedOn: [] },
  { key: 'disney', name: 'Disney+', candidates: ['com.disney.disneyplus-prod'], verifiedOn: [] },
];

/** Ordem padrão da fileira "Seus aplicativos" (plano §0 item 2). */
export const DEFAULT_FAVORITE_KEYS = ['netflix', 'youtube', 'prime', 'spotify', 'browser', 'store', 'settings'];
export const DEFAULT_FAVORITES_LIMIT = 8;

export function catalogKeyFor(appId: string): string | undefined {
  for (const entry of CATALOG) {
    if (entry.candidates.indexOf(appId) !== -1) return entry.key;
  }
  return undefined;
}

export function catalogEntry(key: string): CatalogEntry | undefined {
  for (const entry of CATALOG) if (entry.key === key) return entry;
  return undefined;
}
