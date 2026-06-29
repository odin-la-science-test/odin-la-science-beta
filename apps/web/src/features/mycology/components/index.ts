// Re-export identification tools configured for mycology
import { createIdentificationTools } from '@/lib/create-identification-tools';

import { MYCOLOGY_ACCENT } from '../config';
import { useIdentifyByApiCode, useIdentifyByProfile } from '../hooks';
import { getMycologyIdentificationConfig } from '../identification-config';

export { FungusDetail } from './fungus-detail';
export { FungusOverviewPanel } from './fungus-overview-panel';
export { FungusEditor } from './mycology-editor';

export const IdentificationTools = createIdentificationTools(
  getMycologyIdentificationConfig,
  useIdentifyByProfile,
  useIdentifyByApiCode,
  {
    activityLogKey: 'activity.mycology.identify',
    activityIcon: 'leaf',
    accentColor: MYCOLOGY_ACCENT,
  },
);
