import { useCallback, useEffect, useState } from 'react';

import { cn } from '@/lib/utils';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';

// ═══════════════════════════════════════════════════════════════════════════
// MOBILE SIDEBAR OVERLAY — Shell-managed mobile overlay for panel content
//
// The shell provides a portal target. Modules render their detail/form
// content into this target via createPortal. When the target has content,
// the overlay becomes visible (full-screen, z-50).
//
// This replaces MobileOverlays in collection-content.tsx — the module no
// longer manages its own fixed overlay, the shell handles the presentation.
// ═══════════════════════════════════════════════════════════════════════════

export function MobileSidebarOverlay() {
  const setMobileOverlayTarget = usePanelRegistryStore((s) => s.setMobileOverlayTarget);
  const [hasContent, setHasContent] = useState(false);
  const [node, setNode] = useState<HTMLDivElement | null>(null);

  // Callback ref — registers the portal target in the store
  const portalRef = useCallback(
    (el: HTMLDivElement | null) => {
      setNode(el);
      setMobileOverlayTarget(el);
    },
    [setMobileOverlayTarget],
  );

  // Observe whether the portal target has children
  useEffect(() => {
    if (!node) return;
    const observer = new MutationObserver(() => {
      setHasContent(node.childElementCount > 0);
    });
    observer.observe(node, { childList: true });
    return () => observer.disconnect();
  }, [node]);

  // Cleanup on unmount
  useEffect(() => {
    return () => setMobileOverlayTarget(null);
  }, [setMobileOverlayTarget]);

  return (
    <div
      ref={portalRef}
      className={cn(
        'lg:hidden',
        hasContent ? 'fixed inset-0 z-50 flex flex-col overflow-hidden bg-background' : 'hidden',
      )}
    />
  );
}
