import { useTranslation } from 'react-i18next';

import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { useModuleToolbarStore } from '@/stores/module-toolbar-store';

// ═══════════════════════════════════════════════════════════════════════════
// MOBILE CREATE FAB (AgDR-LOCAL-0025)
//
// On mobile, a module's primary `create` action is surfaced as a floating
// action button (Material 3 FAB) instead of hiding in the overflow menu.
// Renders only when the active module declares an action with
// `category: 'create'`. Sits above the Navigation Bar (mobile-only).
// ═══════════════════════════════════════════════════════════════════════════

export function MobileCreateFab() {
  const { t } = useTranslation();
  const createAction = useModuleToolbarStore((s) =>
    s.registration?.actions.find((a) => a.category === 'create'),
  );

  if (!createAction || (createAction.isDisabled?.() ?? false)) return null;

  return (
    <button
      type="button"
      onClick={createAction.action}
      aria-label={t(createAction.labelKey)}
      className="fixed right-4 bottom-20 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform active:scale-95 lg:hidden"
    >
      <DynamicIcon name={createAction.icon} className="h-6 w-6" />
    </button>
  );
}
