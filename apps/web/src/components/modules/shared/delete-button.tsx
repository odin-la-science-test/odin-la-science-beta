import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2 } from 'lucide-react';

import {
  Button,
  ConfirmActionDialog,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// DELETE BUTTON — The single destructive trigger (AgDR-0202 settings extension)
//
// Always confirms through the shared ConfirmActionDialog — a delete is never
// one click. The label is RESPONSIVE to the available space, not a per-site
// choice: it shows when the host slot is wide enough (`@container` ancestor ≥
// ~8rem) and collapses to icon-only + tooltip when the slot is cramped. This is
// the AgDR-0212/LOCAL-0022 "actions collapse, they don't vanish" rule and the
// NN/g icon-usability guidance (labels preferred; icon-only only when space is
// constrained) — wired once here instead of hand-picked per call site.
// `iconOnly` forces the collapsed form for genuinely dense icon rows.
// ═══════════════════════════════════════════════════════════════════════════

interface DeleteButtonProps {
  /** Runs after the user confirms the dialog */
  onClick: () => void;
  disabled?: boolean;
  /** Visible / accessible label. Default: t('common.delete') */
  label?: string;
  /** Force the collapsed icon-only form regardless of available space */
  iconOnly?: boolean;
  /** Confirmation title. Default: t('common.deleteConfirmTitle') */
  confirmTitle?: string;
  /** Confirmation body. Default: t('common.deleteConfirmDescription') */
  confirmDescription?: string;
  className?: string;
}

export function DeleteButton({
  onClick,
  disabled,
  label,
  iconOnly = false,
  confirmTitle,
  confirmDescription,
  className,
}: Readonly<DeleteButtonProps>) {
  const { t } = useTranslation();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const resolvedLabel = label ?? t('common.delete');

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirmOpen(true)}
            disabled={disabled}
            aria-label={resolvedLabel}
            className={cn('h-7 gap-1.5 text-xs text-destructive hover:text-destructive', className)}
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" />
            {!iconOnly && <span className="hidden @[8rem]:inline">{resolvedLabel}</span>}
          </Button>
        </TooltipTrigger>
        {/* Tooltip backs the collapsed (icon-only) state; harmless when the label shows. */}
        <TooltipContent>{resolvedLabel}</TooltipContent>
      </Tooltip>
      <ConfirmActionDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={confirmTitle ?? t('common.deleteConfirmTitle')}
        description={confirmDescription ?? t('common.deleteConfirmDescription')}
        confirmLabel={resolvedLabel}
        destructive
        onConfirm={onClick}
      />
    </>
  );
}
