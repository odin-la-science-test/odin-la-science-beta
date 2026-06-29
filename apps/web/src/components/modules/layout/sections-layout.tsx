import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import type { LucideIcon } from 'lucide-react';
import { ChevronRight, Search, X } from 'lucide-react';

import { useDensity } from '@/hooks';
import { cn } from '@/lib/utils';

import { type MobileMenuItem, ModuleHeader } from './module-header';
import { ModuleLayout } from './module-layout';

// ═══════════════════════════════════════════════════════════════════════════
// SECTIONS LAYOUT - Reusable layout for pages with TOC + scrollable sections
//
// Features:
// - Desktop: sidebar TOC with search + IntersectionObserver active highlight
// - Mobile: search bar + horizontal scrollable pills
// - Ctrl+F focuses the search input
// - Centered scrollable content area (density-aware)
//
// Used by: Settings, Profile, Biotools, or any page organized in sections
// ═══════════════════════════════════════════════════════════════════════════

export interface SectionItem {
  id: string;
  icon: LucideIcon;
  labelKey: string;
  keywords?: string[];
}

// ─── Section search input (shared by the desktop TOC + the mobile bar) ───
// Same knowledge: one search input rendered twice for the responsive layout
// (DRY, AgDR-0154). The desktop variant adds a focus ring + holds the ref the
// Ctrl+F shortcut focuses; the mobile variant omits both — kept as props so the
// extraction is behaviour-preserving at each call site.
interface SectionSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  inputRef?: React.Ref<HTMLInputElement>;
  withFocusRing?: boolean;
}

function SectionSearchInput({
  value,
  onChange,
  onClear,
  inputRef,
  withFocusRing = false,
}: Readonly<SectionSearchInputProps>) {
  const { t } = useTranslation();
  return (
    <div className="relative">
      <Search className="absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('settingsPage.searchPlaceholder')}
        aria-label={t('settingsPage.searchPlaceholder')}
        className={cn(
          'w-full rounded-md border border-border/40 bg-field py-1.5 pr-8 pl-8 text-xs transition-all placeholder:text-muted-foreground/60 focus:border-foreground/30 focus:outline-none',
          withFocusRing && 'focus:ring-1 focus:ring-foreground/10',
        )}
      />
      {value && (
        <button
          onClick={onClear}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 hover:bg-muted/50"
        >
          <X className="h-3 w-3 text-muted-foreground" />
        </button>
      )}
    </div>
  );
}

interface SectionsLayoutProps {
  title: string;
  /** Lucide icon name in kebab-case for the mobile header */
  iconName: string;
  backTo?: string;
  sections: SectionItem[];
  search?: boolean;
  toc?: boolean;
  maxWidth?: string;
  mobileMenuItems?: MobileMenuItem[];
  /** Render prop: receives filteredSectionIds (visible sections based on search) */
  children: ReactNode | ((filteredSectionIds: string[]) => ReactNode);
  className?: string;
}

export function SectionsLayout({
  title,
  iconName,
  backTo = '/',
  sections,
  search: showSearch = true,
  toc: showToc = true,
  maxWidth = 'max-w-2xl',
  mobileMenuItems,
  children,
  className,
}: Readonly<SectionsLayoutProps>) {
  const { t } = useTranslation();
  const d = useDensity();
  let densityContentClass: string;
  if (d.density === 'compact') densityContentClass = 'space-y-3 px-3 pt-3 md:px-5';
  else if (d.density === 'comfortable') densityContentClass = 'space-y-8 px-6 pt-3 md:px-10';
  else densityContentClass = 'space-y-6 px-4 pt-3 md:px-8';

  const [activeTocId, setActiveTocId] = useState<string>(sections[0]?.id ?? '');
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Filter sections by search
  const filteredSectionIds = useMemo(() => {
    if (!searchQuery.trim()) return sections.map((s) => s.id);
    const q = searchQuery.toLowerCase();
    return sections
      .filter((s) => {
        const label = t(s.labelKey).toLowerCase();
        return label.includes(q) || (s.keywords?.some((kw) => kw.includes(q)) ?? false);
      })
      .map((s) => s.id);
  }, [searchQuery, sections, t]);

  // IntersectionObserver for active section tracking
  useEffect(() => {
    if (!showToc) return;
    const container = contentRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveTocId(entry.target.id);
          }
        }
      },
      { root: container, rootMargin: '-10% 0px -70% 0px', threshold: 0 },
    );

    for (const section of sections) {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [filteredSectionIds, sections, showToc]);

  const scrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    const container = contentRef.current;
    if (el && container) {
      const elTop = el.getBoundingClientRect().top;
      const containerTop = container.getBoundingClientRect().top;
      container.scrollTo({ top: container.scrollTop + elTop - containerTop, behavior: 'smooth' });
    }
  }, []);

  // Scroll to section from URL hash (e.g. /lab/biotools#dilution)
  const location = useLocation();
  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (!hash) return;
    const sectionExists = sections.some((s) => s.id === hash);
    if (!sectionExists) return;
    // Delay to let the layout render before scrolling
    const timer = setTimeout(() => scrollToSection(hash), 100);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- scrollToSection and sections are stable; only hash change should trigger scroll
  }, [location.hash]);

  // Ctrl+F focuses the search
  useEffect(() => {
    if (!showSearch) return;
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        const target = e.target;
        if (
          target instanceof HTMLElement &&
          target.tagName !== 'INPUT' &&
          target.tagName !== 'TEXTAREA'
        ) {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [showSearch]);

  const hasToc = showToc && sections.length > 0;
  const hasSearch = showSearch && sections.length > 0;

  return (
    <ModuleLayout>
      <ModuleHeader
        title={title}
        iconName={iconName}
        backTo={backTo}
        showFilters={false}
        mobileMenuItems={mobileMenuItems}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* ─── Desktop TOC sidebar ─── */}
        {hasToc && (
          <aside className="m-3 hidden w-56 shrink-0 flex-col overflow-hidden rounded-xl border border-border/30 bg-card lg:flex xl:w-64">
            {/* Search */}
            {hasSearch && (
              <div className="border-b border-border/20 p-3">
                <SectionSearchInput
                  value={searchQuery}
                  onChange={setSearchQuery}
                  onClear={() => setSearchQuery('')}
                  inputRef={searchInputRef}
                  withFocusRing
                />
              </div>
            )}

            {/* Section links */}
            <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
              {sections.map((section) => {
                const SectionIcon = section.icon;
                const isActive = activeTocId === section.id;
                const isVisible = filteredSectionIds.includes(section.id);

                if (!isVisible && searchQuery) return null;

                return (
                  <button
                    key={section.id}
                    onClick={() => scrollToSection(section.id)}
                    className={cn(
                      'group flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition-all duration-150',
                      isActive
                        ? 'bg-muted/50 text-foreground'
                        : 'text-muted-foreground hover:bg-muted/30 hover:text-foreground',
                    )}
                  >
                    <div
                      className={cn(
                        'h-4 w-0.5 shrink-0 rounded-full transition-all duration-150',
                        isActive
                          ? 'system-indicator'
                          : 'bg-transparent group-hover:bg-muted-foreground/20',
                      )}
                    />
                    <SectionIcon className="h-3.5 w-3.5 shrink-0" />
                    <span className="flex-1 truncate">{t(section.labelKey)}</span>
                    <ChevronRight
                      className={cn(
                        'h-3 w-3 shrink-0 transition-all duration-150',
                        isActive ? 'opacity-60' : 'opacity-0 group-hover:opacity-30',
                      )}
                    />
                  </button>
                );
              })}
            </nav>

            {/* Search result count */}
            {searchQuery && (
              <div className="border-t border-border/20 p-3">
                <p className="text-center text-[10px] text-muted-foreground/60">
                  {filteredSectionIds.length} / {sections.length}{' '}
                  {t('settingsPage.sectionsVisible')}
                </p>
              </div>
            )}
          </aside>
        )}

        {/* ─── Main content ─── */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Mobile search bar + horizontal TOC */}
          {hasToc && (
            <div className="space-y-0 border-b border-border/20 lg:hidden">
              {/* Mobile search */}
              {hasSearch && (
                <div className="px-3 pt-2">
                  <SectionSearchInput
                    value={searchQuery}
                    onChange={setSearchQuery}
                    onClear={() => setSearchQuery('')}
                  />
                </div>
              )}

              {/* Horizontal pills (mobile) */}
              <nav className="scrollbar-none overflow-x-auto">
                <div className="flex min-w-max items-center gap-1 px-3 py-2">
                  {sections.map((section) => {
                    if (!filteredSectionIds.includes(section.id) && searchQuery) return null;
                    const SectionIcon = section.icon;
                    const isActive = activeTocId === section.id;
                    return (
                      <button
                        key={section.id}
                        onClick={() => scrollToSection(section.id)}
                        className={cn(
                          'flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-all duration-150',
                          isActive
                            ? 'bg-muted/60 text-foreground'
                            : 'text-muted-foreground hover:bg-muted/30 hover:text-foreground',
                        )}
                      >
                        <SectionIcon className="h-3 w-3" />
                        {t(section.labelKey)}
                      </button>
                    );
                  })}
                </div>
              </nav>
            </div>
          )}

          {/* Scrollable content area */}
          <div ref={contentRef} className={cn('flex-1 overflow-y-auto', className)}>
            <div className={cn('mx-auto pb-20 lg:pb-8', maxWidth, densityContentClass)}>
              {/* No results */}
              {searchQuery && filteredSectionIds.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <Search className="mb-3 h-8 w-8 opacity-30" />
                  <p className="text-sm font-medium">{t('settingsPage.noResults')}</p>
                  <p className="mt-1 text-xs opacity-70">{t('settingsPage.noResultsDesc')}</p>
                </div>
              )}

              {typeof children === 'function' ? children(filteredSectionIds) : children}
            </div>
          </div>
        </div>
      </div>
    </ModuleLayout>
  );
}
