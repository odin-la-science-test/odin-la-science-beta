import { type CSSProperties, type ReactNode, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

import { useUnifiedSidebarContext } from '@/components/common/unified-sidebar';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { cn } from '@/lib/utils';
import { useEditorGroupsStore } from '@/stores/editor-groups-store';

// ═══════════════════════════════════════════════════════════════════════════
// SIDEBAR PORTAL ZONE — generic component reused by both sidebars
//
// • SidebarPortalZone  – a portal zone for a given editor group
// • SplitPortalPanel   – split layout (vertical resize) when splitActive
//
// GlobalSidebar and SecondarySidebar both use these building blocks.
// ═══════════════════════════════════════════════════════════════════════════

// ─── Types ──────────────────────────────────────────────────────────────

export interface PortalZoneRegistration {
  moduleKey: string;
  moduleTitle: string;
  accentColor: string;
}

export interface SidebarPortalZoneProps {
  /** Editor group id ('main' | 'split') */
  groupId: string;
  /** Registration for this group — null if nothing registered */
  registration: PortalZoneRegistration | null;
  /** Callback to set the DOM element used as portal target */
  setPortalTarget: (el: HTMLDivElement | null, groupId: string) => void;
  /** If provided, shows an X button in the header to close/dismiss the panel */
  onClose?: () => void;
  /** Additional className for the portal div (scroll, padding, etc.) */
  portalClassName?: string;
  className?: string;
  /** Hide the colored module title header (e.g. when shown in a tab that already has the name) */
  hideModuleHeader?: boolean;
}

/**
 * Single portal zone for one editor group.
 * Renders:
 *  - a colored module header (when registered)
 *  - a portal target div where modules render content via createPortal
 */
export function SidebarPortalZone({
  groupId,
  registration,
  setPortalTarget,
  onClose,
  portalClassName,
  className,
  hideModuleHeader = false,
}: Readonly<SidebarPortalZoneProps>) {
  const { t } = useTranslation();
  // Auto-suppress module header when inside a unified sidebar that already provides one
  const sidebarCtx = useUnifiedSidebarContext();
  const effectiveHideHeader = hideModuleHeader || (sidebarCtx?.suppressModuleHeader ?? false);

  // Callback ref: called with the DOM node on mount, and with null on unmount.
  // This is sufficient — no separate useEffect cleanup needed (which would race).
  const portalRef = useCallback(
    (node: HTMLDivElement | null) => {
      setPortalTarget(node, groupId);
    },
    [setPortalTarget, groupId],
  );

  // Propagate accent color as CSS var so portalled content inherits it
  const accentStyle: (CSSProperties & Record<`--${string}`, string>) | undefined =
    registration?.accentColor ? { '--module-accent': registration.accentColor } : undefined;

  return (
    <div className={cn('flex h-full flex-col overflow-hidden', className)} style={accentStyle}>
      {/* Module header — title + optional close button */}
      {registration && !effectiveHideHeader && (
        <div className="flex shrink-0 items-center justify-between border-b border-border/30 bg-muted/30 px-3 py-1.5">
          <span className="truncate text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
            {registration.moduleTitle}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t('common.close')}
              className="ml-2 shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
      {/* Portal target — modules render their content here via createPortal */}
      <div ref={portalRef} className={cn('flex-1 overflow-hidden', portalClassName)} />
    </div>
  );
}

// ─── Split Portal Panel ─────────────────────────────────────────────────

export interface SplitPortalPanelProps {
  /** Unique id prefix for the resizable panel group (e.g. 'filters', 'detail') */
  panelId: string;
  /** Default group id (e.g. 'main') */
  mainGroupId: string;
  /** Split group id (e.g. 'split') */
  splitGroupId: string;
  /** Whether the split group has a registration */
  hasSplitRegistration: boolean;
  /** Render a single portal zone for the given groupId */
  renderZone: (groupId: string) => ReactNode;
}

/**
 * When split is active AND the split group has a registration,
 * renders two resizable panels (vertical) with a handle between them.
 * Otherwise renders a single zone for the main group.
 */
export function SplitPortalPanel({
  panelId,
  mainGroupId,
  splitGroupId,
  hasSplitRegistration,
  renderZone,
}: Readonly<SplitPortalPanelProps>) {
  const splitActive = useEditorGroupsStore((s) => s.splitActive);

  if (splitActive && hasSplitRegistration) {
    return (
      <ResizablePanelGroup orientation="vertical" id={`${panelId}-split`}>
        <ResizablePanel id={`${panelId}-main`} defaultSize="50" minSize="20">
          {renderZone(mainGroupId)}
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel id={`${panelId}-split-panel`} defaultSize="50" minSize="20">
          {renderZone(splitGroupId)}
        </ResizablePanel>
      </ResizablePanelGroup>
    );
  }

  return <>{renderZone(mainGroupId)}</>;
}
