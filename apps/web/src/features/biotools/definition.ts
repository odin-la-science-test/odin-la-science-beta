import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

const BiotoolsPage = lazy(() => import('./page').then((m) => ({ default: m.BiotoolsPage })));

export const biotoolsModule: ModuleDefinition = {
  id: 'biotools',
  moduleKey: 'biotools',
  translationKey: 'biotools.title',
  descriptionKey: 'biotools.description',
  icon: 'calculator',
  svgIcon: 'biotools',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'outils',

  route: {
    path: 'lab/biotools',
    element: BiotoolsPage,
  },

  guestAccess: 'read',

  sections: [
    {
      id: 'dilution',
      icon: 'droplets',
      labelKey: 'biotools.dilution.title',
      keywords: ['c1v1', 'dilution', 'volume'],
    },
    {
      id: 'concentration',
      icon: 'flask-conical',
      labelKey: 'biotools.concentration.title',
      keywords: ['masse', 'concentration', 'molaire', 'g/l'],
    },
    {
      id: 'molecular-weight',
      icon: 'atom',
      labelKey: 'biotools.molecularWeight.title',
      keywords: ['masse', 'molaire', 'formule', 'chimique'],
    },
    {
      id: 'serial-dilution',
      icon: 'table',
      labelKey: 'biotools.serialDilution.title',
      keywords: ['serie', 'cascade', 'dilution'],
    },
    {
      id: 'ph-buffer',
      icon: 'test-tube',
      labelKey: 'biotools.phBuffer.title',
      keywords: ['ph', 'tampon', 'henderson', 'hasselbalch', 'pka'],
    },
    {
      id: 'optical-density',
      icon: 'activity',
      labelKey: 'biotools.opticalDensity.title',
      keywords: ['beer', 'lambert', 'absorbance', 'do', 'od'],
    },
    {
      id: 'image-analysis',
      icon: 'image',
      labelKey: 'biotools.imageAnalysis.title',
      keywords: ['image', 'analyse', 'contraste', 'histogramme', 'filtre', 'microscope'],
    },
  ],

  tour: [
    {
      element: '[data-tour="dilution"]',
      titleKey: 'biotools.tour.dilution.title',
      descriptionKey: 'biotools.tour.dilution.description',
    },
    {
      element: '[data-tour="molecular-weight"]',
      titleKey: 'biotools.tour.molecularWeight.title',
      descriptionKey: 'biotools.tour.molecularWeight.description',
    },
  ],
  search: null,
};
