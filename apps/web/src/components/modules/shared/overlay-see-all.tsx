import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ArrowRight } from 'lucide-react';

// Deep-import the singleton (not the index that pulls every feature) — keeps this
// shared component out of the components→features cycle (AgDR-0023).
import { registry } from '@/lib/module-registry/registry';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// OVERLAY "SEE ALL" FOOTER (AgDR-LOCAL-0036) — the generic front-door from any
// LOCAL-0008 overlay dialog (add-to-signet / annotate / collection / archive…)
// to its aggregate "all my X" page. Wired ONCE here, not hand-coded per dialog:
// each overlay drops <OverlaySeeAll entitySlug="signet" /> and this resolves the
// target surface + its route BY ROLE from the canonical LOCAL-0008 entity slug
// (registry.getByEntitySlug — never a hardcoded module id, LOCAL-0030), and
// labels it from the surface's own translation. Mirrors the notifications
// flyout's "see all" affordance. Renders nothing if the surface is unresolved.
// ═══════════════════════════════════════════════════════════════════════════

interface OverlaySeeAllProps {
  /** Canonical LOCAL-0008 entity slug of the overlay's target surface, e.g. 'signet'. */
  entitySlug: string;
  /** Called before navigating — e.g. to close the host dialog. */
  onNavigate?: () => void;
  className?: string;
}

export function OverlaySeeAll({ entitySlug, onNavigate, className }: Readonly<OverlaySeeAllProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const surface = registry.getByEntitySlug(entitySlug);
  if (!surface) return null;

  return (
    <button
      type="button"
      onClick={() => {
        onNavigate?.();
        void navigate(`/${surface.route.path}`);
      }}
      className={cn(
        'flex w-full items-center justify-center gap-1 border-t border-border/50 pt-3',
        'text-xs font-medium text-primary transition-colors hover:text-primary/80',
        className,
      )}
    >
      {t('entityActions.seeAll', { surface: t(surface.translationKey) })}
      <ArrowRight className="h-3.5 w-3.5" />
    </button>
  );
}
