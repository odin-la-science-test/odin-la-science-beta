import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { ChevronRight, Home } from 'lucide-react';
import { motion } from 'motion/react';

import { registry } from '@/lib/module-registry';
import { cn } from '@/lib/utils';
import { useWorkspaceStore } from '@/stores';
import { useBreadcrumbStore } from '@/stores/breadcrumb-store';

// ═══════════════════════════════════════════════════════════════════════════
// BREADCRUMBS - Pure navigation component
//
// Displays:  Home > Atlas > Bacteriology
// No toolbar logic — that lives in ModuleToolbar (separate component).
// Labels are resolved from the module registry — no hardcoded module list.
// ═══════════════════════════════════════════════════════════════════════════

interface BreadcrumbSegment {
  label: string;
  path: string;
  /** Navigation target when it differs from `path` (e.g. a non-routable crumb that
   *  must link to a real surface — see breadcrumb-store `hrefs`). */
  href?: string;
}

/**
 * Labels for non-module route segments (platforms, system pages).
 * Module segments are resolved dynamically from the registry.
 */
const SYSTEM_SEGMENT_LABELS: Record<string, string> = {
  atlas: 'atlas.title',
  lab: 'lab.title',
  admin: 'breadcrumbs.admin',
  profile: 'profile.title',
  settings: 'settingsPage.title',
};

/**
 * Build breadcrumb segments from the current pathname.
 * Skips the root `/` segment (represented by the Home icon).
 */
function buildBreadcrumbs(
  pathname: string,
  t: (key: string) => string,
  dynamicLabels: Record<string, string>,
  dynamicHrefs: Record<string, string>,
): BreadcrumbSegment[] {
  const segments = pathname.split('/').filter(Boolean);
  const crumbs: BreadcrumbSegment[] = [];

  let currentPath = '';
  for (const segment of segments) {
    currentPath += `/${segment}`;

    // 1) Dynamic label from breadcrumb store (e.g., org name for /lab/organization/3)
    const dynamicLabel = dynamicLabels[currentPath];
    if (dynamicLabel) {
      crumbs.push({ label: dynamicLabel, path: currentPath, href: dynamicHrefs[currentPath] });
      continue;
    }

    // 2) Skip numeric segments with no dynamic label (don't show raw IDs)
    if (/^\d+$/.test(segment)) continue;

    // 3) System labels, then registry, then fallback
    const systemKey = SYSTEM_SEGMENT_LABELS[segment];
    const moduleDef = !systemKey ? registry.getBySegment(segment) : undefined;
    const labelKey = systemKey ?? moduleDef?.translationKey;
    const label = labelKey ? t(labelKey) : segment.charAt(0).toUpperCase() + segment.slice(1);
    crumbs.push({ label, path: currentPath });
  }

  return crumbs;
}

interface BreadcrumbsProps {
  /** Override the current item's label (e.g., selected detail item name) */
  currentItemLabel?: string;
  /** Override the pathname (e.g., for split editor groups that don't match the URL) */
  pathOverride?: string;
  /** Force render even when workspace toggle is disabled */
  forceVisible?: boolean;
  className?: string;
}

export function Breadcrumbs({
  currentItemLabel,
  pathOverride,
  forceVisible = false,
  className,
}: Readonly<BreadcrumbsProps>) {
  const { t } = useTranslation();
  const location = useLocation();
  const showBreadcrumbs = useWorkspaceStore((s) => s.showBreadcrumbs);
  const dynamicLabels = useBreadcrumbStore((s) => s.labels);
  const dynamicHrefs = useBreadcrumbStore((s) => s.hrefs);

  const crumbs = buildBreadcrumbs(
    pathOverride ?? location.pathname,
    t,
    dynamicLabels,
    dynamicHrefs,
  );

  // Don't render if disabled or on root page
  if ((!showBreadcrumbs && !forceVisible) || crumbs.length === 0) return null;

  return (
    <motion.nav
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: 0.1 }}
      aria-label={t('common.breadcrumb')}
      className={cn(
        'flex min-w-0 flex-1 items-center gap-1',
        'text-xs text-foreground/70',
        className,
      )}
    >
      {/* Home icon */}
      <Link
        to="/"
        className="flex shrink-0 items-center transition-colors duration-200 hover:text-foreground"
        aria-label={t('breadcrumbs.home')}
      >
        <Home className="h-3.5 w-3.5" strokeWidth={1.5} />
      </Link>

      {/* Segments */}
      {crumbs.map((crumb, index) => {
        const isLast = index === crumbs.length - 1 && !currentItemLabel;
        const isBeforeLast = index === crumbs.length - 1 && !!currentItemLabel;

        return (
          <div key={crumb.path} className="flex items-center gap-1">
            <ChevronRight className="h-3 w-3 shrink-0 text-foreground/40" />
            {isLast ? (
              <span
                className="max-w-[200px] truncate font-medium text-foreground"
                aria-current="page"
              >
                {crumb.label}
              </span>
            ) : (
              <Link
                to={crumb.href ?? crumb.path}
                className={cn(
                  'max-w-[200px] truncate transition-colors duration-200 hover:text-foreground',
                  isBeforeLast && 'text-foreground/70',
                )}
              >
                {crumb.label}
              </Link>
            )}
          </div>
        );
      })}

      {/* Optional: Selected item name (e.g., "E. coli") */}
      {currentItemLabel && (
        <div className="flex items-center gap-1">
          <ChevronRight className="h-3 w-3 shrink-0 text-foreground/40" />
          <span className="max-w-[200px] truncate font-medium text-foreground" aria-current="page">
            {currentItemLabel}
          </span>
        </div>
      )}
    </motion.nav>
  );
}
