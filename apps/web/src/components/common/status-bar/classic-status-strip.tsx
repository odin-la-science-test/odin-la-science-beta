import { useTranslation } from 'react-i18next';
import { CloudOff } from 'lucide-react';

import { useOfflineStatus } from '@/hooks/use-offline-status';

// ═══════════════════════════════════════════════════════════════════════════
// CLASSIC STATUS STRIP — minimal conditional status bar for Classic mode
//
// The full Status Bar is IDE-only (a power-user workbench strip), but the
// offline/sync indicator it hosts is an ESSENTIAL (Nielsen heuristic #1 —
// visibility of system status — + data safety: unsynced changes). So Classic
// keeps a minimal home for it (AgDR-LOCAL-0024 §101 carve-out).
//
// It materialises ONLY when there is something exceptional to flag (offline or
// pending sync) — surface the exceptional state, not a redundant "all-fine"
// badge (NN/g — Visibility of System Status). No clutter when everything is fine.
// ═══════════════════════════════════════════════════════════════════════════

export function ClassicStatusStrip() {
  const { t } = useTranslation();
  const { isOnline, pendingCount } = useOfflineStatus();

  // Nothing exceptional to report → render nothing (conditional strip).
  if (isOnline && pendingCount === 0) return null;

  return (
    <section
      aria-label={t('statusBar.offlineLabel')}
      className="hidden h-6 shrink-0 items-center gap-1.5 border-t border-border/30 surface-low px-3 text-[11px] font-medium text-warning lg:flex"
    >
      <CloudOff className="h-3 w-3 shrink-0" />
      <span>
        {pendingCount > 0
          ? `${t('statusBar.offlineLabel')} (${t('statusBar.pending', { count: pendingCount })})`
          : t('statusBar.offlineLabel')}
      </span>
    </section>
  );
}
