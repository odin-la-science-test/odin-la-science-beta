import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

const BufferCalcPage = lazy(() => import('./page').then((m) => ({ default: m.BufferCalcPage })));

export const bufferCalcModule: ModuleDefinition = {
  id: 'buffer-calc',
  moduleKey: 'buffer-calc',
  translationKey: 'bufferCalc.title',
  descriptionKey: 'bufferCalc.description',
  icon: 'flask-round',
  svgIcon: 'buffer-calc',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  category: 'outils',

  route: {
    path: 'lab/buffer-calc',
    element: BufferCalcPage,
  },

  guestAccess: 'read',

  sections: [
    {
      id: 'buffer-choice',
      icon: 'flask-round',
      labelKey: 'bufferCalc.sections.choice',
      keywords: ['tampon', 'buffer', 'recette'],
    },
    {
      id: 'volume-calc',
      icon: 'calculator',
      labelKey: 'bufferCalc.sections.volumes',
      keywords: ['volume', 'henderson', 'hasselbalch'],
    },
    {
      id: 'stock-solutions',
      icon: 'package',
      labelKey: 'bufferCalc.sections.stock',
      keywords: ['stock', 'inventaire', 'solution'],
    },
  ],
  tour: [],
  search: null,
};
