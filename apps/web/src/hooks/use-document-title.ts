import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';

// Direct path, not the @/lib/module-registry barrel: the barrel re-exports every
// module definition, and importing it from an always-mounted shell hook would
// widen the import graph / risk cycles (no-circular, AgDR-0023).
import { registry } from '@/lib/module-registry/registry';

// Top-level app routes that are not modules. Keys verified present in the locale
// catalogue (locale-parity gate).
const STATIC_ROUTE_TITLE_KEYS: Record<string, string> = {
  '/home': 'common.home',
  '/profile': 'profile.title',
  '/settings': 'settings.title',
  '/docs': 'docs.title',
  '/atlas': 'atlas.title',
  '/lab': 'lab.title',
};

/**
 * Sets a per-route `document.title` (WCAG 2.4.2 — pages must be distinguishable).
 * Module routes use their `translationKey`; known top-level routes a static key;
 * anything else falls back to the app name alone. Format: `<page> · <app>`.
 */
export function useDocumentTitle(): void {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  useEffect(() => {
    const appName = t('common.appName');
    const pageKey =
      STATIC_ROUTE_TITLE_KEYS[pathname] ?? registry.getByRoute(pathname)?.translationKey;
    document.title = pageKey ? `${t(pageKey)} · ${appName}` : appName;
  }, [pathname, t]);
}
