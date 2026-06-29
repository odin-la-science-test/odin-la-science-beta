import { BADGE } from './tools-theme';

export function abbrev(sp: string) {
  const parts = sp.split(' ');
  return `${parts[0]?.[0] ?? '?'}. ${parts[1] ?? ''}`;
}

// prettier-ignore
export const ATLAS_ROWS = [
  { sp: 'Saccharomyces cerevisiae', type: 'Levures',     tc: BADGE.purple, cat: 'Fermentation', cc: BADGE.gray,  a: '+' as const, d: '−' as const, e: '−' as const, m: '−' as const, path: 'Non pathogène, généralement reconnu comme sûr (GRAS)',        morpho: 'Cellules ovoïdes',   repro: 'Bourgeonnement', tOpt: '32.5°C', tMax: '40°C', milieu: 'Malt, glucose'    },
  { sp: 'Candida albicans',         type: 'Levures',     tc: BADGE.purple, cat: 'Pathogènes',   cc: BADGE.red,   a: '+' as const, d: '+' as const, e: '+' as const, m: '−' as const, path: 'Candidoses (muguet, vaginite, infections systémiques)',         morpho: 'Blastospores / hyphes', repro: 'Bourgeonnement', tOpt: '37°C',   tMax: '45°C', milieu: 'Sabouraud, CHROM' },
  { sp: 'Aspergillus niger',        type: 'Moisissures', tc: BADGE.teal,   cat: 'Culture',      cc: BADGE.gray,  a: '+' as const, d: '−' as const, e: '−' as const, m: '+' as const, path: 'Rarement pathogène, peut causer aspergilloses',               morpho: 'Conidies noires',    repro: 'Conidiospores',  tOpt: '35°C',   tMax: '48°C', milieu: 'PDA, Czapek'     },
  { sp: 'Penicillium chrysogenum',  type: 'Moisissures', tc: BADGE.teal,   cat: 'Médicinaux',   cc: BADGE.green, a: '+' as const, d: '−' as const, e: '−' as const, m: '−' as const, path: 'Non pathogène généralement, allergènes possibles',             morpho: 'Conidies vertes',    repro: 'Phialospores',   tOpt: '25°C',   tMax: '37°C', milieu: 'PDA, MEA'        },
  { sp: 'Agaricus bisporus',        type: 'Filamenteux', tc: BADGE.sky,    cat: 'Comestibles',  cc: BADGE.green, a: '+' as const, d: '−' as const, e: '−' as const, m: '−' as const, path: 'Non pathogène, comestible et nutritif',                        morpho: 'Chapeau brun clair', repro: 'Basidiospores',  tOpt: '18°C',   tMax: '27°C', milieu: 'Compost, paille' },
  { sp: 'Amanita phalloides',       type: 'Filamenteux', tc: BADGE.sky,    cat: 'Toxiques',     cc: BADGE.red,   a: '+' as const, d: '−' as const, e: '−' as const, m: '−' as const, path: 'Hautement toxique, amatoxines causant nécrose hépatique',     morpho: 'Chapeau verdâtre',   repro: 'Basidiospores',  tOpt: '15°C',   tMax: '25°C', milieu: 'Forêts feuillues'},
];
