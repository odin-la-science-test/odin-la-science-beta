import { useParams } from 'react-router';

import type { ViewRenderer } from '@/components/modules/views';
import { registerView } from '@/components/modules/views';

import { usePlateDetail } from '../hooks';
import { PlateViewer } from './plate-viewer';

// ═══════════════════════════════════════════════════════════════════════════
// PLATE VIEW (AgDR-0207 trip-wire (a) + AgDR-LOCAL-0021) — the microplate's
// domain-specific custom collection view (a 96-well plate visualisation), now a
// first-class registered view rather than a bespoke page-swap. It self-sources
// its inputs (plateId from the route, format from the plate detail) and ignores
// the headless `ViewRendererProps` it receives from the dispatcher — the plate
// grid owns its own interaction (click empty cell → quick-create, etc.).
//
// Registered as `microplate-plate` at feature load-time (this module is imported
// by wells-page.tsx, the drill-down route element), so the entry exists before
// the toggle renders the option.
// ═══════════════════════════════════════════════════════════════════════════

export const MICROPLATE_PLATE_VIEW_ID = 'microplate-plate';

const PlateView: ViewRenderer = () => {
  const { id } = useParams();
  const plateId = Number(id);
  const { data: plate } = usePlateDetail(plateId);
  return <PlateViewer plateId={plateId} format={plate?.format ?? '96'} />;
};

registerView(MICROPLATE_PLATE_VIEW_ID, {
  renderer: PlateView,
  labelKey: 'microplate.view.grid',
  fallbackLabel: 'Grid',
  icon: 'grid-3x3',
});
