import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';

// Direct module path (not the shared barrel) — the barrel transitively re-exports
// the module registry, so importing it from a registered view would close an
// import cycle the moment a feature page imports this view (no-circular, AgDR-0023).
import { LoadingState } from '@/components/modules/shared/loading-state';

import { registerView } from './registry';
import type { ViewRenderer, ViewRendererProps } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// GRAPH VIEW (AgDR-0232 / AgDR-LOCAL-0037 Phase 2 — the open-registry custom
// view this LOCAL adds to the AgDR-0207 catalogue, the next registered view
// after the microplate plate grid + phylogeny tree). It renders the collection's
// items as nodes and their EntityLink edges as edges, with per-user CanvasLayout
// positions and a mandatory accessible Table fallback (AgDR-0141).
//
// This file is the THIN renderer: it conforms to `ViewRenderer<T>`, reads the
// graph field mappings off `props.fields` (entityType/labelField/canvasKey, wired
// in Phase 3 from `collection.graph`), and lazy-loads the heavy React-Flow +
// dagre canvas (`graph-canvas.tsx`) behind a dynamic import + Suspense — so
// neither library enters the main bundle (AgDR-0030 size budget). Mirrors the
// tree-view / plate-view registration path; the dispatcher never changes.
// ═══════════════════════════════════════════════════════════════════════════

export const GRAPH_VIEW_ID = 'graph';

// Dynamic import — @xyflow/react + dagre live only in this lazily-fetched chunk.
const GraphCanvas = lazy(() =>
  import('./graph/graph-canvas').then((m) => ({ default: m.GraphCanvas })),
);

function GraphViewInner({
  data,
  fields,
  onSelect,
  selectedId,
}: Readonly<ViewRendererProps<{ id: number }>>) {
  const { t } = useTranslation();
  // `canvasKey` falls back to the entity slug so positions still scope sanely
  // before Phase 3 threads the explicit collection key.
  const canvasKey = fields?.canvasKey ?? fields?.entityType ?? GRAPH_VIEW_ID;

  return (
    <Suspense fallback={<LoadingState message={t('graph.loading')} />}>
      <GraphCanvas
        items={data}
        canvasKey={canvasKey}
        entityType={fields?.entityType}
        labelField={fields?.labelField}
        onSelect={onSelect}
        selectedId={selectedId}
      />
    </Suspense>
  );
}

// Typed wrapper so the registry's `ViewRenderer` (default generic) stays exact.
const GraphView = GraphViewInner as ViewRenderer;

registerView(GRAPH_VIEW_ID, {
  renderer: GraphView,
  labelKey: 'common.viewGraph',
  fallbackLabel: 'Graph',
  icon: 'workflow',
});
