import { getViewRenderer } from './registry';
import type { ViewRenderer, ViewRendererProps } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// COLLECTION VIEW (AgDR-LOCAL-0021 + AgDR-0207 trip-wire (a)) — the dispatcher.
// Reads the active view id, looks up the OPEN string-keyed registry, and renders
// the headless collection data with the matching renderer. Replaces the hardcoded
// table/cards branch that lived in collection-layout.tsx. The id may be a standard
// catalogue view OR a module-specific custom view; unregistered ids fall back to
// the table renderer.
// ═══════════════════════════════════════════════════════════════════════════

interface CollectionViewProps<T extends { id: number }> extends ViewRendererProps<T> {
  /** The active view id — a standard catalogue view (AgDR-0207) or a custom one. */
  view: string;
}

export function CollectionView<T extends { id: number }>({
  view,
  ...data
}: Readonly<CollectionViewProps<T>>) {
  const Renderer = getViewRenderer(view) as unknown as ViewRenderer<T>;
  return <Renderer {...data} />;
}
