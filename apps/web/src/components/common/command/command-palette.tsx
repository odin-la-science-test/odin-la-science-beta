import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { Command } from 'cmdk';
import { Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { parseSearchInput, type SearchResult, useGlobalSearch } from '@/hooks';
import { registry } from '@/lib/module-registry';
import { cn } from '@/lib/utils';
import {
  useActivityBarStore,
  useAuthStore,
  useCommandPaletteStore,
  useLanguageStore,
  useProfilesStore,
  useThemeStore,
  useWorkspaceStore,
} from '@/stores';
import { useModuleAccessStore } from '@/stores/module-access-store';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';

import { CommandActions } from './command-actions';
import { CommandFooter, CommandInput } from './command-input';
import { CommandGroup } from './command-item';
import { CommandLayoutActions } from './command-layout-actions';
import { CommandNavigation } from './command-navigation';
import { ModeHints } from './mode-hints';
import { SearchResultItem } from './search-result-item';
import { useCommandAsk } from './use-command-ask';
import { useProfileSwitch } from './use-profile-switch';

// ═══════════════════════════════════════════════════════════════════════════
// COMMAND PALETTE - Ctrl+K for quick search + federated search
// Desktop only - Inspired by VS Code, Linear, Notion
// Prefixes: > commands, @ entities, # tags
// ═══════════════════════════════════════════════════════════════════════════

export function CommandPalette() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const { isOpen, close } = useCommandPaletteStore();
  const {
    recentModules,
    pinnedModules,
    addRecent,
    tabBarVisible,
    toggleTabBar,
    focusMode,
    toggleFocusMode,
    statusBarVisible,
    toggleStatusBar,
    menuBarVisible,
    toggleMenuBar,
    layoutMode,
  } = useWorkspaceStore();
  const {
    activityBarVisible,
    toggleActivityBar,
    togglePanel: toggleActivityPanel,
    setPosition: setActivityBarPosition,
  } = useActivityBarStore();
  const activityPanelZone = usePanelRegistryStore(
    (s) =>
      s.zones['activity-panel'] ?? {
        stack: [],
        activeTab: null,
        viewMode: 'tabs' as const,
        isOpen: false,
      },
  );
  const toggleZone = usePanelRegistryStore((s) => s.toggleZone);
  const activityPanelOpen = activityPanelZone.isOpen && activityPanelZone.stack.length > 0;
  const activeActivityPanel = activityPanelZone.isOpen ? activityPanelZone.activeTab : null;
  const { theme, toggleTheme } = useThemeStore();
  const { language, changeLanguage } = useLanguageStore();
  const { profiles, activeProfileId } = useProfilesStore();

  const accessibleKeys = useModuleAccessStore((s) => s.accessibleKeys);
  const accessLoaded = useModuleAccessStore((s) => s.loaded);
  const isGuest = useAuthStore((s) => s.user?.role === 'GUEST');
  const modules = useMemo(
    () =>
      registry
        .getAll()
        .filter((m) => !accessLoaded || accessibleKeys.has(m.moduleKey))
        .filter((m) => !isGuest || m.guestAccess === 'read')
        .map((m) => ({
          moduleKey: m.moduleKey,
          // Module KIND (AgDR-0224 / LOCAL-0031) — carried through so the catalogue
          // groups `product` surfaces under "Modules" and routes system /
          // cross-cutting / shared-service surfaces to "Utilities" (issue #163).
          kind: m.kind,
          title: t(m.translationKey),
          icon: m.icon,
          svgIcon: m.svgIcon,
          description: m.descriptionKey ? t(m.descriptionKey) : '',
          routePath: `/${m.route.path}`,
        })),
    [t, accessibleKeys, accessLoaded, isGuest],
  );

  const inputRef = useRef<HTMLInputElement>(null);
  // The element that had focus when the palette opened — restored on close so a
  // keyboard user lands back on the trigger (Esc), like every other overlay.
  const triggerRef = useRef<HTMLElement | null>(null);
  const [search, setSearch] = useState('');

  // Reset search when dialog opens (derived state pattern)
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen && !prevOpen) {
    setSearch('');
  }
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
  }

  // Parse search input for prefix modes
  const parsed = useMemo(() => parseSearchInput(search), [search]);

  // Federated search — only fires in 'entity', 'tag', or 'mixed' mode with enough characters
  const entityQuery =
    parsed.mode === 'entity' || parsed.mode === 'tag' || parsed.mode === 'mixed'
      ? parsed.query
      : '';
  const searchMode = parsed.mode === 'entity' || parsed.mode === 'tag' ? parsed.mode : 'entity';
  const { data: searchResults, isFetching: isSearching } = useGlobalSearch(entityQuery, searchMode);

  // Does the search have any entity results?
  const hasEntityResults = (searchResults?.total ?? 0) > 0;

  // AgDR-LOCAL-0005 — profile switch + confirm-on-mode-change flow. Issues #305 / #351.
  // Close the palette once a switch lands (same-mode immediately, mode-change after confirm).
  const { requestSwitch, confirmDialog } = useProfileSwitch(layoutMode, close);

  // Focus input when opened, restore focus to the trigger when closed.
  useEffect(() => {
    if (isOpen) {
      // Capture the invoking trigger (button, etc.) before stealing focus.
      const active = document.activeElement;
      triggerRef.current = active instanceof HTMLElement ? active : null;
      // Small delay to ensure the dialog is rendered
      setTimeout(() => inputRef.current?.focus(), 50);
      return;
    }
    // On close, return focus to the trigger so keyboard users keep their place
    // instead of being dropped on <body> (WAI-ARIA APG modal dialog pattern).
    const trigger = triggerRef.current;
    if (trigger?.isConnected) {
      trigger.focus();
    }
    triggerRef.current = null;
  }, [isOpen]);

  const handleNavigate = useCallback(
    (path: string, recentInfo?: { title: string; icon: string }) => {
      close();
      if (recentInfo) {
        addRecent({ path, title: recentInfo.title, icon: recentInfo.icon });
      }
      if (location.pathname !== path) {
        void navigate(path);
      }
    },
    [close, navigate, location.pathname, addRecent],
  );

  // AgDR-0217 — `ask` natural-language resolution (extracted to keep this lean).
  const { resolve, handleAsk } = useCommandAsk(modules, handleNavigate, t);

  const handleToggleTheme = useCallback(() => {
    toggleTheme();
    const newMode = theme === 'light' ? 'dark' : 'light';
    addRecent({
      path: '__action:theme',
      title: newMode === 'dark' ? 'Dark mode' : 'Light mode',
      icon: 'sun',
      type: 'action',
    });
    close();
  }, [theme, toggleTheme, close, addRecent]);

  // Handle language change
  const handleLanguageChange = useCallback(
    (lang: string) => {
      changeLanguage(lang);
      addRecent({
        path: '__action:language',
        title: `Language: ${lang.toUpperCase()}`,
        icon: 'languages',
        type: 'action',
      });
      close();
    },
    [changeLanguage, close, addRecent],
  );

  // Get module info from modules list
  const getModuleInfo = useCallback(
    (path: string) => {
      return modules.find((m) => m.routePath === path || `/${m.routePath}` === path);
    },
    [modules],
  );

  // Filter pinned modules with full info
  const pinnedWithInfo = useMemo(() => {
    return pinnedModules
      .map((path) => {
        const moduleInfo = getModuleInfo(path);
        const recentInfo = recentModules.find((r) => r.path === path);
        return moduleInfo || recentInfo ? { path, module: moduleInfo, recent: recentInfo } : null;
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [pinnedModules, getModuleInfo, recentModules]);

  // Handle search result selection
  const handleResultSelect = useCallback(
    (result: SearchResult) => {
      close();
      void navigate(result.path);
    },
    [close, navigate],
  );

  // Determine what sections to show based on mode
  const showCommands = parsed.mode === 'command' || parsed.mode === 'mixed';
  const showNavigation = parsed.mode === 'mixed'; // Pinned, Recent, Navigation, Modules — only in mixed mode
  const showEntities = parsed.mode === 'entity' || parsed.mode === 'tag' || parsed.mode === 'mixed';

  // Empty "home" view — mixed mode with no query (palette just opened). Progressive
  // disclosure: show only the personalised shortlist (pinned, recent, recent actions)
  // + the mode hints, NOT the full catalogue of every module and every action. The
  // catalogue appears once the user actually types. This is what keeps Ctrl+K from
  // opening as a ~50-item firehose; the prefix hints become worth learning because
  // the empty state no longer dumps everything anyway.
  const isEmptyHome = parsed.mode === 'mixed' && parsed.query.length === 0;
  const hasShortlist = pinnedWithInfo.length > 0 || recentModules.length > 0;

  // Clicking a mode-hint chip pre-fills its prefix and refocuses the input, so the
  // prefixes are discoverable by mouse — not only by typing them.
  const handlePickMode = useCallback((prefix: string) => {
    setSearch(prefix);
    inputRef.current?.focus();
  }, []);

  // Placeholder based on mode
  const placeholderText = useMemo(() => {
    if (search.startsWith('>')) return t('commandPalette.placeholders.commands');
    if (search.startsWith('@')) return t('commandPalette.placeholders.entities');
    if (search.startsWith('#')) return t('commandPalette.placeholders.tags');
    if (search.startsWith('?')) return t('commandPalette.placeholders.ask');
    return t('commandPalette.placeholder');
  }, [search, t]);

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-50 glass-overlay"
              onClick={close}
            />

            {/* Command Dialog — static positioning layer (no entrance transform/opacity) so the
              glass-overlay below is composited from frame 1 instead of popping in late
              (crbug 1194050). The frosted backdrop above carries the fade-in. The dialog
              semantics live on this wrapper (not the cmdk Command, which owns the inner
              combobox/listbox roles) — WAI-ARIA APG modal dialog pattern. */}
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t('commandPalette.title')}
              className="fixed top-[12%] left-1/2 z-50 mx-4 flex max-h-[80vh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 flex-col sm:mx-0 sm:w-full"
            >
              <Command
                className={cn(
                  'rounded-xl border border-border/50',
                  // Glass is intentional (AgDR-0037 — command palette is a Tier-3 overlay).
                  // It stays; what we removed is the entrance TRANSFORM on this layer: Chromium
                  // drops backdrop-filter while an element is mid transform/opacity animation
                  // (crbug 1194050) and an opacity<1 ancestor is a backdrop-root (MDN), which
                  // made the frost "pop in" ~150ms late. The glass surface is now static so the
                  // blur is correct from the first frame; the entrance liveliness moves to the
                  // backdrop fade.
                  'glass-overlay shadow-2xl',
                  'flex max-h-[80vh] flex-col overflow-hidden',
                )}
                loop
                shouldFilter={parsed.mode === 'mixed' || parsed.mode === 'command'}
                filter={(value, _search) => {
                  // Use the stripped query (without prefix) for filtering
                  const q = parsed.query.toLowerCase();
                  if (!q) return 1;
                  if (value.toLowerCase().includes(q)) return 1;
                  return 0;
                }}
              >
                <CommandInput
                  inputRef={inputRef}
                  search={search}
                  onSearchChange={setSearch}
                  placeholderText={placeholderText}
                  parsed={parsed}
                  isSearching={isSearching}
                  onClose={close}
                  t={t}
                />

                {/* Mode hints — shown when input is empty; chips are clickable */}
                {!search && <ModeHints t={t} onPick={handlePickMode} />}

                {/* Results */}
                <Command.List className="flex-1 overflow-y-auto p-2">
                  {/* ── ASK (natural-language resolution, AgDR-0217) ── */}
                  {parsed.mode === 'ask' && (
                    // Single action row (no query echo — the query is already in the
                    // input; repeating it verbatim read as duplicated text, AgDR-0217).
                    <Command.Item
                      value="__ask__"
                      onSelect={() => handleAsk(parsed.query)}
                      disabled={resolve.isPending || parsed.query.trim().length === 0}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm aria-selected:bg-muted/50"
                    >
                      <Sparkles className="h-4 w-4 shrink-0 text-primary" />
                      <span className="flex-1 truncate">
                        {parsed.query.trim()
                          ? t('commandPalette.ask')
                          : t('commandPalette.askHint')}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {resolve.isPending ? t('commandPalette.searching') : '↵'}
                      </span>
                    </Command.Item>
                  )}
                  {/* Empty home with nothing pinned/recent yet — invite the user to
                    type or pick a mode rather than showing a blank list. */}
                  {isEmptyHome && !hasShortlist && (
                    <div className="px-3 py-8 text-center text-sm text-muted-foreground">
                      {t('commandPalette.emptyHint')}
                    </div>
                  )}
                  {/* Empty state — managed manually to avoid false positives from cmdk */}
                  {!isSearching &&
                    !hasEntityResults &&
                    showEntities &&
                    !showCommands &&
                    entityQuery.length >= 2 && (
                      <div className="py-8 text-center text-sm text-muted-foreground">
                        {t('commandPalette.noResults')}
                      </div>
                    )}
                  {isSearching && (
                    <div className="py-8 text-center text-sm text-muted-foreground">
                      {t('commandPalette.searching')}
                    </div>
                  )}
                  {/* In command mode, let cmdk handle the empty state */}
                  {showCommands && !showEntities && (
                    <Command.Empty className="py-8 text-center text-sm text-muted-foreground">
                      {t('commandPalette.noResults')}
                    </Command.Empty>
                  )}

                  {/* ── ENTITY RESULTS (from federated search) ── */}
                  {showEntities &&
                    hasEntityResults &&
                    searchResults!.groups.map((group) => (
                      <CommandGroup key={group.moduleId} heading={t(group.typeLabel)}>
                        {group.results.map((r) => (
                          <SearchResultItem
                            key={`${group.moduleId}-${r.id}`}
                            result={r}
                            onSelect={() => handleResultSelect(r)}
                          />
                        ))}
                      </CommandGroup>
                    ))}

                  {/* ── COMMANDS & NAVIGATION ── */}
                  {showCommands && (
                    <>
                      <CommandNavigation
                        showNavigation={showNavigation}
                        isEmptyHome={isEmptyHome}
                        pinnedWithInfo={pinnedWithInfo}
                        recentModules={recentModules}
                        modules={modules}
                        pinnedModules={pinnedModules}
                        language={language}
                        handleNavigate={handleNavigate}
                        handleToggleTheme={handleToggleTheme}
                        handleLanguageChange={handleLanguageChange}
                        toggleTabBar={toggleTabBar}
                        toggleZone={toggleZone}
                        toggleActivityBar={toggleActivityBar}
                        toggleActivityPanel={toggleActivityPanel}
                        toggleFocusMode={toggleFocusMode}
                        close={close}
                      />

                      {/* Actions & layout — hidden on the empty home (progressive
                        disclosure); they appear once the user types or enters the
                        > command mode. */}
                      {!isEmptyHome && (
                        <>
                          <CommandActions
                            theme={theme}
                            language={language}
                            tabBarVisible={tabBarVisible}
                            statusBarVisible={statusBarVisible}
                            menuBarVisible={menuBarVisible}
                            activityBarVisible={activityBarVisible}
                            activityPanelOpen={activityPanelOpen}
                            activeActivityPanel={activeActivityPanel}
                            focusMode={focusMode}
                            handleToggleTheme={handleToggleTheme}
                            handleLanguageChange={handleLanguageChange}
                            toggleTabBar={toggleTabBar}
                            toggleZone={toggleZone}
                            toggleActivityBar={toggleActivityBar}
                            setActivityBarPosition={setActivityBarPosition}
                            toggleStatusBar={toggleStatusBar}
                            toggleMenuBar={toggleMenuBar}
                            toggleActivityPanel={toggleActivityPanel}
                            toggleFocusMode={toggleFocusMode}
                            addRecent={addRecent}
                            close={close}
                          />

                          <CommandLayoutActions
                            profiles={profiles}
                            activeProfileId={activeProfileId}
                            handleNavigate={handleNavigate}
                            handleSwitchProfile={requestSwitch}
                            addRecent={addRecent}
                            close={close}
                          />
                        </>
                      )}
                    </>
                  )}
                </Command.List>

                <CommandFooter
                  t={t}
                  searchResults={searchResults}
                  parsed={parsed}
                  entityQuery={entityQuery}
                />
              </Command>
            </div>
          </>
        )}
      </AnimatePresence>

      {confirmDialog}
    </>
  );
}
