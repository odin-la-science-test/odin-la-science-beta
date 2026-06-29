import type { PanelZone } from '@/stores/panel-registry/types';

// ═══════════════════════════════════════════════════════════════════════════
// PANEL → ZONE DERIVATION (AgDR-LOCAL-0026 item 8)
//
// A panel declares its *kind* and the zone is derived, mirroring the
// leading/trailing convention (Apple HIG Sidebars/Inspectors + VS Code Primary/
// Secondary Side Bar): navigation & filters live on the leading side (Primary
// Side Bar); the inspector — the contextual detail of the selected item — lives
// on the trailing side (Secondary Side Bar). The default is overridable by the
// user at runtime (drag-to-edge / View menu, AgDR-LOCAL-0026 item 3).
// ═══════════════════════════════════════════════════════════════════════════

export type PanelKind = 'navigation' | 'filter' | 'inspector';

/** Derive a panel's default side-bar zone from its kind (AgDR-LOCAL-0026 item 8). */
export function deriveZoneFromKind(kind: PanelKind): Extract<PanelZone, 'primary' | 'secondary'> {
  return kind === 'inspector' ? 'secondary' : 'primary';
}
