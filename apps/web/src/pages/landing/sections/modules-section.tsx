import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dna, type LucideIcon, Search, Shield } from 'lucide-react';

import { HUGIN_PRIMARY, MUNIN_PRIMARY } from '@/lib/accent-colors';

interface Module {
  key: string;
  platform: 'atlas' | 'lab';
  comingSoon?: boolean;
  svgIcon?: string;
  icon?: LucideIcon;
}

const ALL_MODULES: Module[] = [
  // ── Atlas ──────────────────────────────────────────────────────────────
  { key: 'landing.modules.existing.bacteriology', svgIcon: 'bacteriology', platform: 'atlas' },
  { key: 'landing.modules.existing.mycology', svgIcon: 'mycology', platform: 'atlas' },
  // ── Lab ────────────────────────────────────────────────────────────────
  { key: 'landing.modules.existing.notes', svgIcon: 'note', platform: 'lab' },
  { key: 'landing.modules.existing.contacts', svgIcon: 'contact', platform: 'lab' },
  { key: 'landing.modules.existing.chat', svgIcon: 'messaging', platform: 'lab' },
  { key: 'landing.modules.existing.calendar', svgIcon: 'calendar', platform: 'lab' },
  { key: 'landing.modules.existing.quickshare', svgIcon: 'quickshare', platform: 'lab' },
  { key: 'landing.modules.existing.annotations', svgIcon: 'annotation', platform: 'lab' },
  { key: 'landing.modules.existing.collections', svgIcon: 'signet', platform: 'lab' },
  { key: 'landing.modules.existing.support', svgIcon: 'support', platform: 'lab' },
  { key: 'landing.modules.existing.notifications', svgIcon: 'notification', platform: 'lab' },
  { key: 'landing.modules.existing.organizations', svgIcon: 'organization', platform: 'lab' },
  { key: 'landing.modules.existing.inventory', svgIcon: 'inventory', platform: 'lab' },
  { key: 'landing.modules.existing.equipment', svgIcon: 'equipment', platform: 'lab' },
  { key: 'landing.modules.existing.storage', svgIcon: 'storage-location', platform: 'lab' },
  { key: 'landing.modules.existing.suppliers', svgIcon: 'supplier', platform: 'lab' },
  { key: 'landing.modules.existing.references', svgIcon: 'reference', platform: 'lab' },
  { key: 'landing.modules.existing.biblioWatch', svgIcon: 'biblio-watch', platform: 'lab' },
  { key: 'landing.modules.existing.sop', svgIcon: 'sop', platform: 'lab' },
  { key: 'landing.modules.existing.validation', svgIcon: 'validation', platform: 'lab' },
  { key: 'landing.modules.existing.oosAlert', svgIcon: 'oos-alert', platform: 'lab' },
  { key: 'landing.modules.existing.bufferCalc', svgIcon: 'buffer-calc', platform: 'lab' },
  { key: 'landing.modules.existing.cellCount', svgIcon: 'cell-count', platform: 'lab' },
  { key: 'landing.modules.existing.microplate', svgIcon: 'microplate', platform: 'lab' },
  { key: 'landing.modules.existing.cellCulture', svgIcon: 'cell-culture', platform: 'lab' },
  { key: 'landing.modules.existing.notebook', svgIcon: 'notebook', platform: 'lab' },
  { key: 'landing.modules.existing.biotools', svgIcon: 'biotools', platform: 'lab' },
  { key: 'landing.modules.existing.phylogeny', svgIcon: 'phylogeny', platform: 'lab' },
  { key: 'landing.modules.existing.projects', svgIcon: 'project', platform: 'lab' },
  { key: 'landing.modules.existing.reservation', svgIcon: 'reservation', platform: 'lab' },
  { key: 'landing.modules.existing.budget', svgIcon: 'budget', platform: 'lab' },
  { key: 'landing.modules.existing.archive', svgIcon: 'archive', platform: 'lab' },
  { key: 'landing.modules.existing.fileStorage', svgIcon: 'file-storage', platform: 'lab' },
  { key: 'landing.modules.existing.videoCall', svgIcon: 'video-call', platform: 'lab' },
  { key: 'landing.modules.existing.mail', svgIcon: 'mail', platform: 'lab' },
  { key: 'landing.modules.existing.meeting', svgIcon: 'meeting', platform: 'lab' },
  // ── Coming soon ────────────────────────────────────────────────────────
  { key: 'landing.modules.coming.virology', icon: Dna, platform: 'atlas', comingSoon: true },
  { key: 'landing.modules.coming.immunology', icon: Shield, platform: 'atlas', comingSoon: true },
];

type Filter = 'all' | 'atlas' | 'lab';

// Static (grep-able + extractable) i18n keys for the platform filter chips.
const FILTER_LABEL_KEYS: Record<Filter, string> = {
  all: 'landing.modules.filters.all',
  atlas: 'landing.modules.filters.atlas',
  lab: 'landing.modules.filters.lab',
};

export function ModulesSection() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const filtered = useMemo(() => {
    return ALL_MODULES.filter((m) => {
      const name = t(m.key).toLowerCase();
      const matchSearch = !search || name.includes(search.toLowerCase());
      const matchFilter = filter === 'all' || m.platform === filter;
      return matchSearch && matchFilter;
    });
  }, [search, filter, t]);

  const totalExisting = ALL_MODULES.filter((m) => !m.comingSoon).length;
  const listRef = useRef<HTMLDivElement>(null);
  const hasBeenSeen = useRef(false);

  // When filtering after the section was already scrolled into view,
  // newly mounted items won't have in-view from the IO. Add it manually.
  useEffect(() => {
    if (!hasBeenSeen.current) {
      // Check if any child already has in-view (user already scrolled here)
      const first = listRef.current?.querySelector('[data-anim].in-view');
      if (first) hasBeenSeen.current = true;
    }
    if (hasBeenSeen.current && listRef.current) {
      listRef.current.querySelectorAll('[data-anim]:not(.in-view)').forEach((el, i) => {
        setTimeout(() => el.classList.add('in-view'), i * 70);
      });
    }
  }, [filtered]);

  return (
    <div data-section>
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          {/* Header */}
          <div
            className="mx-auto max-w-2xl text-left"
            style={{ marginBottom: 'clamp(1rem, 3dvh, 2rem)' }}
          >
            <div className="mb-2 flex items-baseline justify-start gap-3">
              <h2
                data-anim="1"
                className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl"
              >
                {t('landing.modules.title')}
              </h2>
              <span data-anim="2" className="text-4xl font-extrabold text-primary sm:text-5xl">
                {totalExisting}+
              </span>
            </div>
            <p data-anim="3" className="text-sm text-muted-foreground sm:text-base">
              {t('landing.modules.subtitle')}
            </p>
          </div>

          {/* Search + filters */}
          <div
            data-anim="4"
            className="mx-auto flex max-w-md flex-col items-center sm:flex-row"
            style={{
              gap: 'clamp(0.5rem, 1.5dvh, 0.75rem)',
              marginBottom: 'clamp(1rem, 3dvh, 1.5rem)',
            }}
          >
            <div className="relative w-full flex-1">
              <Search
                className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground/40"
                strokeWidth={1.5}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('landing.modules.searchPlaceholder')}
                aria-label={t('landing.modules.searchPlaceholder')}
                className="w-full rounded-xl border border-border/20 bg-muted/20 py-2 pr-3 pl-9 text-sm text-foreground transition-colors placeholder:text-muted-foreground/30 focus:border-primary/30 focus:outline-none"
              />
            </div>
            <div className="flex gap-1">
              {(['all', 'atlas', 'lab'] satisfies Filter[]).map((f) => {
                const isActive = filter === f;
                const label = t(FILTER_LABEL_KEYS[f]);
                const FILTER_COLORS: Record<Filter, string | undefined> = {
                  all: undefined,
                  atlas: MUNIN_PRIMARY,
                  lab: HUGIN_PRIMARY,
                };
                const activeColor = FILTER_COLORS[f];
                return (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                      isActive
                        ? 'text-foreground'
                        : 'text-muted-foreground/50 hover:text-muted-foreground'
                    }`}
                    style={isActive && activeColor ? { color: activeColor } : undefined}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Modules — inline flow, each item staggers in individually */}
          <div
            ref={listRef}
            className="landing-modules-list flex flex-wrap items-center justify-center gap-x-1.5 gap-y-2 sm:gap-x-2 sm:gap-y-2.5"
          >
            {filtered.map(({ key, icon: Icon, svgIcon, platform, comingSoon }, i) => {
              const color = platform === 'atlas' ? MUNIN_PRIMARY : HUGIN_PRIMARY;
              return (
                <span
                  key={key}
                  data-anim
                  className="group/item inline-flex items-center gap-1 transition-colors duration-200"
                  style={{ transitionDelay: `${i * 0.07}s` }}
                >
                  {i > 0 && <span className="mr-1.5 text-border/30 select-none sm:mr-2">·</span>}
                  {svgIcon ? (
                    <img
                      src={`/module-icons/${svgIcon}.svg`}
                      alt=""
                      aria-hidden
                      className="h-3 w-3 shrink-0 transition-all duration-200 group-hover/item:scale-110 sm:h-3.5 sm:w-3.5"
                      style={{ opacity: comingSoon ? 0.25 : 1 }}
                    />
                  ) : (
                    Icon && (
                      <Icon
                        className="h-3 w-3 shrink-0 transition-all duration-200 group-hover/item:scale-110 sm:h-3.5 sm:w-3.5"
                        style={{
                          color: comingSoon ? 'hsl(var(--color-muted-foreground) / 0.25)' : color,
                        }}
                        strokeWidth={1.5}
                      />
                    )
                  )}
                  <span
                    className={`text-sm font-medium transition-colors duration-200 sm:text-base ${comingSoon ? 'text-muted-foreground/30' : 'text-foreground/60 group-hover/item:text-foreground'}`}
                  >
                    {t(key)}
                  </span>
                </span>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <div className="py-8 text-center text-sm text-muted-foreground/40">
              {t('landing.modules.noResults')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
