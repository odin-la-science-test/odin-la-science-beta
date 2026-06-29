import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Layers } from 'lucide-react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
// Deep-import the registry SINGLETON (not the '@/lib/module-registry' index that
// transitively pulls every feature definition) — keeps this shell component out
// of the components→features cycle (AgDR-0023), same pattern as use-global-search.
import { registry } from '@/lib/module-registry/registry';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores';
import { useModuleAccessStore } from '@/stores/module-access-store';

// ═══════════════════════════════════════════════════════════════════════════
// UTILITIES MENU (AgDR-LOCAL-0036) — the utility-cluster front-door for the
// cross-cutting / shared-service AGGREGATE views (signets · annotations ·
// archive · files). Importance rule: notifications is a received feed → a direct
// bell; these are no-feed surfaces → a low-emphasis top-right SUB-MENU (NN/g
// progressive disclosure), never a 4th always-on cluster icon, never a product
// hub card, never a mode-specific rail. Surfaces are resolved BY ROLE
// (registry.getUtilitySurfaces) — the core never names a module (LOCAL-0030);
// the glyph is a neutral Lucide icon (AgDR-0224 §3: non-products get no brand).
// ═══════════════════════════════════════════════════════════════════════════

export function UtilitiesMenu() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const accessibleKeys = useModuleAccessStore((s) => s.accessibleKeys);
  const accessLoaded = useModuleAccessStore((s) => s.loaded);
  const isGuest = useAuthStore((s) => s.user?.role === 'GUEST');

  const surfaces = registry
    .getUtilitySurfaces()
    .filter((m) => !accessLoaded || accessibleKeys.has(m.moduleKey))
    .filter((m) => !isGuest || m.guestAccess === 'read');

  // Nothing reachable → render no affordance (don't show an empty menu).
  if (surfaces.length === 0) return null;

  const btnClass = cn(
    'inline-flex h-6 w-6 items-center justify-center rounded-sm transition-colors',
    'text-foreground/70 hover:bg-muted/40 hover:text-foreground',
  );

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <button className={btnClass} aria-label={t('utilities.menuLabel')}>
              <Layers className="h-3.5 w-3.5" />
            </button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">
          {t('utilities.menuLabel')}
        </TooltipContent>
      </Tooltip>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          {t('utilities.menuLabel')}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {surfaces.map((m) => (
          <DropdownMenuItem
            key={m.id}
            onClick={() => void navigate(`/${m.route.path}`)}
            className="cursor-pointer gap-2"
          >
            <span className="shrink-0 text-muted-foreground">
              <DynamicIcon name={m.icon} className="h-3.5 w-3.5" />
            </span>
            <span className="flex-1 truncate">{t(m.translationKey)}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
