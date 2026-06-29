import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

const PdfToolkitPage = lazy(() => import('./page').then((m) => ({ default: m.PdfToolkitPage })));

export const pdfToolkitModule: ModuleDefinition = {
  id: 'pdf-toolkit',
  moduleKey: 'pdf-toolkit',
  translationKey: 'pdfToolkit.title',
  descriptionKey: 'pdfToolkit.description',
  icon: 'file-text',
  svgIcon: 'pdf-toolkit',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  category: 'outils',

  route: {
    path: 'lab/pdf',
    element: PdfToolkitPage,
  },

  // AgDR-LOCAL-0021
  collection: { views: ['table'] },
};
