import { type MouseEvent, type ReactNode, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, ArrowUpRight, Lock, type LucideIcon, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';

import { AppTopBar } from '@/components/common';
import { LoadingState } from '@/components/modules/shared';
import { Button } from '@/components/ui';
import { ModuleIcon } from '@/components/ui/module-icon';
import { type HubModule, useGuestGuard, useHubModules } from '@/hooks';
import { getModuleCategoryLabelKey, sortByCategory } from '@/lib/module-registry/types';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// DASHBOARD PAGE TEMPLATE - Generic dashboard for module categories (Atlas, Lab)
// ═══════════════════════════════════════════════════════════════════════════

interface ModuleCardProps {
  readonly module: HubModule;
  readonly accentColor: string;
  readonly delay?: number;
  readonly onLockedClick?: () => void;
}

function HubModuleCard({
  module,
  accentColor,
  delay = 0,
  onLockedClick,
}: Readonly<ModuleCardProps>) {
  const { isGuest } = useGuestGuard();
  const isLocked = module.locked || (isGuest && module.guestAccess !== 'read');
  const [hovered, setHovered] = useState(false);

  const handleClick = (e: MouseEvent) => {
    if (isLocked && onLockedClick) {
      e.preventDefault();
      onLockedClick();
    }
  };

  const inner = (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay, ease: [0.25, 0.1, 0.25, 1] }}
      className={cn(
        'flex h-full items-center gap-4 rounded-xl bg-card p-4 transition-all duration-200',
        isLocked ? 'opacity-55' : 'cursor-pointer',
      )}
      style={
        hovered && !isLocked
          ? { borderColor: `${accentColor}50`, boxShadow: `0 2px 16px ${accentColor}12` }
          : undefined
      }
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Icon */}
      <div
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${accentColor}18` }}
      >
        <ModuleIcon
          icon={module.icon}
          svgIcon={module.svgIcon}
          className={module.svgIcon ? 'h-8 w-8 scale-110' : 'h-8 w-8'}
          style={module.svgIcon ? undefined : { color: accentColor }}
          strokeWidth={1.5}
        />
      </div>

      {/* Text */}
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="truncate text-base font-semibold text-foreground/90">
            {module.title}
          </span>
          {isLocked ? (
            <Lock className="h-4 w-4 shrink-0 text-muted-foreground/40" />
          ) : (
            <ArrowUpRight
              className="h-4 w-4 shrink-0 transition-all duration-150"
              style={{
                color: accentColor,
                opacity: hovered ? 1 : 0,
                transform: hovered ? 'none' : 'translateX(-3px) translateY(3px)',
              }}
            />
          )}
        </div>
        {module.description && (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground/60">
            {module.description}
          </p>
        )}
      </div>
    </motion.div>
  );

  if (isLocked) {
    return (
      <button
        type="button"
        onClick={handleClick}
        className="block h-full w-full cursor-not-allowed text-left"
      >
        {inner}
      </button>
    );
  }

  return (
    <Link to={module.routePath} className="block h-full">
      {inner}
    </Link>
  );
}

interface DashboardErrorStateProps {
  icon: LucideIcon;
  onRetry: () => void;
  errorText: string;
}

function DashboardErrorState({
  icon: Icon,
  onRetry,
  errorText,
}: Readonly<DashboardErrorStateProps>) {
  const { t } = useTranslation();

  return (
    <motion.div
      className="flex flex-col items-center justify-center py-20"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="mb-4 rounded-full bg-destructive/10 p-4">
        <Icon className="h-10 w-10 text-destructive" />
      </div>
      <p className="mb-2 font-medium text-foreground">{errorText}</p>
      <p className="mb-4 text-sm text-muted-foreground">{t('errors.networkError')}</p>
      <Button onClick={onRetry} variant="outline" className="gap-2">
        <RefreshCw className="h-4 w-4" />
        {t('common.retry')}
      </Button>
    </motion.div>
  );
}

interface DashboardEmptyStateProps {
  icon: LucideIcon;
  emptyText: string;
  platformLogo?: string;
}

function DashboardEmptyState({
  icon: Icon,
  emptyText,
  platformLogo,
}: Readonly<DashboardEmptyStateProps>) {
  return (
    <motion.div
      className="flex flex-col items-center justify-center py-20"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {platformLogo ? (
        <img src={platformLogo} alt="" aria-hidden className="mb-4 h-16 w-16 opacity-30" />
      ) : (
        <Icon className="mb-4 h-16 w-16 text-muted-foreground/50" />
      )}
      <p className="text-muted-foreground">{emptyText}</p>
    </motion.div>
  );
}

interface DashboardPageTemplateProps {
  /** Module Category (MUNIN_ATLAS, HUGIN_LAB) */
  category: 'MUNIN_ATLAS' | 'HUGIN_LAB';
  /** Pre-translated texts and a formatter for modules count */
  translations: {
    titleText: string;
    subtitleText: string;
    loadingText: string;
    errorText: string;
    emptyText: string;
    getModulesCountText: (count: number) => string;
  };
  /** Accent color for cards */
  accentColor: string;
  /** Background component */
  background: ReactNode;
  /** Icon for empty/error states */
  icon: LucideIcon;
  /** Platform raven logo path (e.g. /logos/munin.svg). Shown in header and empty state. */
  platformLogo?: string;
  /** Cross-navigation to the other platform */
  crossNav?: {
    labelKey: string;
    to: string;
  };
}

export function DashboardPageTemplate({
  category,
  translations,
  accentColor,
  background,
  icon,
  platformLogo,
  crossNav,
}: Readonly<DashboardPageTemplateProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: modules, isLoading, isError, refetch } = useHubModules(category);

  const groupedModules = useMemo(() => {
    if (!modules) return [];
    const groups = new Map<string, typeof modules>();
    for (const mod of modules) {
      const cat = mod.category ?? 'other';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat)!.push(mod);
    }
    return sortByCategory(Array.from(groups.entries()));
  }, [modules]);

  const handleLockedClick = () => {
    void navigate('/register');
  };

  const renderContent = (): ReactNode => {
    if (isLoading)
      return (
        <LoadingState
          theme={category === 'MUNIN_ATLAS' ? 'munin' : 'hugin'}
          size="lg"
          message={translations.loadingText}
          className="py-20"
        />
      );
    if (isError)
      return (
        <DashboardErrorState
          icon={icon}
          onRetry={() => void refetch()}
          errorText={translations.errorText}
        />
      );
    if (!modules || modules.length === 0)
      return (
        <DashboardEmptyState
          icon={icon}
          emptyText={translations.emptyText}
          platformLogo={platformLogo}
        />
      );
    return (
      <motion.div
        data-tour="hub-modules-grid"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        {groupedModules.map(([cat, mods]) => (
          <div key={cat}>
            <h3 className="mb-3 px-1 text-xs font-medium tracking-wider text-muted-foreground uppercase">
              {t(getModuleCategoryLabelKey(cat))}
            </h3>
            <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {mods.map((module, index) => (
                <HubModuleCard
                  key={module.moduleKey}
                  module={module}
                  accentColor={accentColor}
                  delay={0.1 + index * 0.05}
                  onLockedClick={handleLockedClick}
                />
              ))}
            </div>
          </div>
        ))}
      </motion.div>
    );
  };

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      {/* Background */}
      {background}

      {/* ─── Top Bar (shared with home page) ─── */}
      <AppTopBar />

      {/* Main Content */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 py-6 pb-24 sm:px-6 sm:py-8 md:px-8 lg:pb-8">
        <div>
          {/* Page Header */}
          <motion.div
            className="mb-6 text-center"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {platformLogo && (
              <div className="mb-4 flex justify-center">
                <img src={platformLogo} alt="" aria-hidden className="h-16 w-16" />
              </div>
            )}
            <h1 className="mb-2 text-3xl font-bold tracking-tight brand-title sm:text-4xl">
              {translations.titleText}
            </h1>
            <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
              {translations.subtitleText}
            </p>
            {modules && modules.length > 0 && (
              <motion.p
                className="mt-2 text-sm text-muted-foreground/70"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
              >
                {translations.getModulesCountText(modules.length)}
              </motion.p>
            )}
            {crossNav && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="mt-4"
              >
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-muted-foreground"
                  onClick={() => void navigate(crossNav.to)}
                >
                  {t(crossNav.labelKey)}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </motion.div>
            )}
          </motion.div>

          {/* Content */}
          {renderContent()}
        </div>
      </div>
    </div>
  );
}
