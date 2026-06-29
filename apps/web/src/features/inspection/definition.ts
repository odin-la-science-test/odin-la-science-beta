import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

const InspectionPage = lazy(() => import('./page').then((m) => ({ default: m.InspectionPage })));

// AgDR-LOCAL-0040 (#478) — inspection-evidence surface. A cross-cutting (AgDR-0224 /
// AgDR-LOCAL-0030) read projection over the org's immutable AgDR-0136 audit log +
// the always-on readiness heuristic. Owns no write-model, so it is never tier-gated
// (catalogued under SYSTEM_AND_OVERLAY_KEYS) and lives in the utility area, not the
// product hub. No search provider: there is no audit-search endpoint (opt out → null).
export const inspectionModule: ModuleDefinition = {
  id: 'inspection',
  moduleKey: 'inspection',
  translationKey: 'inspection.title',
  descriptionKey: 'inspection.description',
  icon: 'shield-check',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'cross-cutting',

  route: {
    path: 'lab/inspection',
    element: InspectionPage,
  },

  search: null,
  tour: [],
};
