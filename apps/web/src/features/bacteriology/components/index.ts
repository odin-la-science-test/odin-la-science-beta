// Re-export identification tools configured for bacteriology
import { createIdentificationTools } from '@/lib/create-identification-tools';

import { BACTERIOLOGY_ACCENT } from '../config';
import { useIdentifyByApiCode, useIdentifyByProfile } from '../hooks';
import { getBacteriologyIdentificationConfig } from '../identification-config';

export { BacteriumEditor } from './bacteriology-editor';
export { BacteriumDetail } from './bacterium-detail';
export { GramOverviewPanel } from './gram-overview-panel';

export const IdentificationTools = createIdentificationTools(
  getBacteriologyIdentificationConfig,
  useIdentifyByProfile,
  useIdentifyByApiCode,
  {
    activityLogKey: 'activity.bacteriology.identify',
    activityIcon: 'bug',
    accentColor: BACTERIOLOGY_ACCENT,
  },
);
