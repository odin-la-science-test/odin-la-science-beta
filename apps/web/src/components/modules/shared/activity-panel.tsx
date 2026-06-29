import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

import { useActivityControllerFindForEntity } from '@/api/generated/activity/activity';

import { formatAuditAction } from './format-audit-action';

// ═══════════════════════════════════════════════════════════════════════════
// AUDIT TRAIL PANEL — inline, read-only audit trail of an entity (AgDR-LOCAL-0032).
//
// Display label "Audit trail"; the internal slug / backend route stays `activity`
// (internal ≠ display label, per the LOCAL-0031 Account/profile precedent). The
// who-did-what trail projected from the AuditLog (AgDR-0136). Distinct from BOTH
// the AgDR-0197 "History" (undo/redo browser) AND the bottom-panel "Output" session
// log — the three are renamed apart to satisfy the AgDR-0224 §3 de-overload rule.
// ═══════════════════════════════════════════════════════════════════════════

interface ActivityPanelProps {
  entityType: string;
  entityId: number;
  onClose: () => void;
}

export function ActivityPanel({ entityType, entityId, onClose }: Readonly<ActivityPanelProps>) {
  const { t } = useTranslation();
  const { data, isLoading } = useActivityControllerFindForEntity({
    entityType,
    entityId: String(entityId),
  });
  const entries = data?.data ?? [];

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleString(undefined, {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="border-b border-border/30 bg-muted/20">
      <div className="flex items-center justify-between px-3 py-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          {t('entityActions.auditTrail', { defaultValue: 'Audit trail' })}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('common.close')}
          className="rounded p-0.5 transition-colors hover:bg-muted/50"
        >
          <X className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </div>

      <div className="max-h-48 overflow-y-auto px-3 pb-2">
        {isLoading && (
          <p className="py-2 text-center text-xs text-muted-foreground">
            {t('common.loading', { defaultValue: 'Loading…' })}
          </p>
        )}
        {!isLoading && entries.length === 0 && (
          <p className="py-2 text-center text-xs text-muted-foreground">
            {t('entityActions.noAuditTrail', { defaultValue: 'No audit entries yet' })}
          </p>
        )}
        {!isLoading && entries.length > 0 && (
          <ol className="space-y-1.5 pt-1">
            {entries.map((entry) => (
              <li key={entry.id} className="flex items-start gap-2 text-xs">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/50" />
                <div className="min-w-0 flex-1">
                  <p className="leading-snug break-words text-foreground">
                    {formatAuditAction(entry.action, t)}
                  </p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground/70">
                    {formatDate(entry.occurredAt)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
