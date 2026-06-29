import { type ComponentType, lazy, type ReactNode, Suspense } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';

import { AppShell, ProtectedRoute, PublicRoute } from '@/components/common';
import { ModuleErrorBoundary } from '@/components/common/module-error-boundary';
import { ModuleLifecycleWrapper } from '@/components/common/module-lifecycle-wrapper';
import { PageLoader } from '@/components/common/page-loader';
import { PlatformProvider } from '@/contexts/platform-context';
import { getPlatformId } from '@/lib/accent-colors';
import type { ModuleRoute } from '@/lib/module-registry';
import { registry } from '@/lib/module-registry';
import type { ModuleDefinition } from '@/lib/module-registry/types';
import { ErrorPage } from '@/pages';
import { useAuthStore } from '@/stores';
import { useAdminViewStore } from '@/stores/admin-view-store';

// ─── Lazy-loaded pages (code splitting) ───────────────────────────────────────
const ProfilePage = lazy(() =>
  import('@/features/profile').then((m) => ({ default: m.ProfilePage })),
);
const SettingsPage = lazy(() =>
  import('@/features/settings').then((m) => ({ default: m.SettingsPage })),
);
const HomePage = lazy(() => import('@/pages/home-page').then((m) => ({ default: m.HomePage })));
const WorkspacePage = lazy(() =>
  import('@/pages/workspace-page').then((m) => ({ default: m.WorkspacePage })),
);
const DocsPage = lazy(() => import('@/pages/docs-page').then((m) => ({ default: m.DocsPage })));
const MuninAtlasPage = lazy(() =>
  import('@/pages/munin-atlas-page').then((m) => ({ default: m.MuninAtlasPage })),
);
const HuginLabPage = lazy(() =>
  import('@/pages/hugin-lab-page').then((m) => ({ default: m.HuginLabPage })),
);
const LandingPage = lazy(() =>
  import('@/pages/landing-page').then((m) => ({ default: m.LandingPage })),
);
const BetaConditionsPage = lazy(() =>
  import('@/pages/beta-conditions-page').then((m) => ({ default: m.BetaConditionsPage })),
);
const MentionsLegalesPage = lazy(() =>
  import('@/pages/legal').then((m) => ({ default: m.MentionsLegalesPage })),
);
const PrivacyPage = lazy(() => import('@/pages/legal').then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import('@/pages/legal').then((m) => ({ default: m.TermsPage })));
const LoginPage = lazy(() => import('@/pages/auth').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('@/pages/auth').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth').then((m) => ({ default: m.ForgotPasswordPage })),
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/auth').then((m) => ({ default: m.ResetPasswordPage })),
);
const VerifyEmailPage = lazy(() =>
  import('@/pages/auth').then((m) => ({ default: m.VerifyEmailPage })),
);
const OAuthCallbackPage = lazy(() =>
  import('@/pages/auth').then((m) => ({ default: m.OAuthCallbackPage })),
);
const NotFoundPage = lazy(() =>
  import('@/pages/not-found-page').then((m) => ({ default: m.NotFoundPage })),
);

/**
 * Guard that redirects guests away from modules they cannot access.
 * Modules opt-in to guest access via guestAccess: 'read' in their definition.
 */
function GuestModuleGuard({
  mod,
  children,
}: Readonly<{ mod: ModuleDefinition; children: ReactNode }>) {
  const isGuest = useAuthStore((s) => s.user?.role === 'GUEST');

  if (isGuest && mod.guestAccess !== 'read') {
    // SYSTEM surfaces have no Munin/Hugin hub — send guests to the home, not a
    // platform hub (a system surface is not a Lab/Atlas product).
    const HUB_BY_PLATFORM: Record<ModuleDefinition['platform'], string> = {
      lab: '/lab',
      atlas: '/atlas',
      system: '/home',
    };
    return <Navigate to={HUB_BY_PLATFORM[mod.platform]} replace />;
  }

  return <>{children}</>;
}

/**
 * Wrapper that renders adminView for ADMIN users, or the regular element otherwise.
 * Admin can toggle to user view via the module menu bar.
 */
function AdminViewSwitch({ mod }: Readonly<{ mod: ModuleDefinition }>) {
  const isAdmin = useAuthStore((s) => s.user?.role === 'SITE_ADMIN');
  const isUserViewForced = useAdminViewStore((s) => s.isUserViewForced(mod.id));
  const AdminView = mod.adminView;
  const UserView = mod.route.element;

  const showAdmin = isAdmin && AdminView && !isUserViewForced;
  const View = showAdmin ? AdminView : UserView;

  return (
    <Suspense fallback={<PageLoader />}>
      <View />
    </Suspense>
  );
}

/**
 * Convert a ModuleRoute to a React Router route object.
 * Wraps the lazy element in Suspense for code-splitting.
 * If a platformId is provided, wraps in PlatformProvider for automatic accent + background.
 */
function toRouteObject(
  route: ModuleRoute,
  modulePlatform?: 'atlas' | 'lab' | 'system',
  moduleId?: string,
) {
  const Element = route.element;
  const platformId = modulePlatform ? getPlatformId(modulePlatform) : null;

  const content = (
    <Suspense fallback={<PageLoader />}>
      <Element />
    </Suspense>
  );

  const wrapped = moduleId ? (
    <ModuleErrorBoundary moduleId={moduleId}>
      <ModuleLifecycleWrapper moduleId={moduleId}>{content}</ModuleLifecycleWrapper>
    </ModuleErrorBoundary>
  ) : (
    content
  );

  return {
    path: route.path,
    element: platformId ? (
      <PlatformProvider platform={platformId}>{wrapped}</PlatformProvider>
    ) : (
      wrapped
    ),
  };
}

/** Route for a module with an admin view — AdminViewSwitch swaps views by role. */
function buildAdminViewRoute(mod: ModuleDefinition): ReturnType<typeof toRouteObject> {
  const platformId = getPlatformId(mod.platform);
  const inner = (
    <GuestModuleGuard mod={mod}>
      <ModuleErrorBoundary moduleId={mod.id}>
        <ModuleLifecycleWrapper moduleId={mod.id}>
          <AdminViewSwitch mod={mod} />
        </ModuleLifecycleWrapper>
      </ModuleErrorBoundary>
    </GuestModuleGuard>
  );
  const element = platformId ? (
    <PlatformProvider platform={platformId}>{inner}</PlatformProvider>
  ) : (
    inner
  );
  return { path: mod.route.path, element };
}

/** Guest-guarded non-public child routes of a module (e.g. shared views). */
function buildGuardedChildRoutes(mod: ModuleDefinition): ReturnType<typeof toRouteObject>[] {
  return (mod.route.children ?? [])
    .filter((child) => !child.public)
    .map((child) => {
      const route = toRouteObject(child, mod.platform, mod.id);
      return { ...route, element: <GuestModuleGuard mod={mod}>{route.element}</GuestModuleGuard> };
    });
}

// ─── Build module routes from registry ───
function buildModuleRoutes() {
  const routes: ReturnType<typeof toRouteObject>[] = [];

  for (const mod of registry.getAll()) {
    if (mod.adminView) {
      routes.push(buildAdminViewRoute(mod));
    } else {
      // Wrap with GuestModuleGuard for guest access control
      const route = toRouteObject(mod.route, mod.platform, mod.id);
      routes.push({
        ...route,
        element: <GuestModuleGuard mod={mod}>{route.element}</GuestModuleGuard>,
      });
    }

    routes.push(...buildGuardedChildRoutes(mod));
  }

  return routes;
}

// ─── Build public routes from registry (no auth required) ───
function buildPublicRoutes() {
  const routes: RouteObject[] = [];

  for (const mod of registry.getAll()) {
    if (mod.route.children) {
      for (const child of mod.route.children) {
        if (child.public) {
          // Pass platform + moduleId so public module children still get the
          // ModuleErrorBoundary + ModuleLifecycleWrapper (CONVENTIONS §13). These
          // routes live outside the ProtectedRoute layout, so they also need an
          // errorElement of their own (data routers intercept render/loader errors
          // before any React error boundary above RouterProvider).
          routes.push({
            ...toRouteObject(child, mod.platform, mod.id),
            errorElement: <ErrorPage />,
          });
        }
      }
    }
  }

  return routes;
}

/**
 * Wraps a lazy page in Suspense with a PageLoader fallback.
 */
function LazyPage({ Page }: { readonly Page: ComponentType }) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Page />
    </Suspense>
  );
}

/**
 * Root route: Landing page for visitors, Dashboard for authenticated users.
 */
function RootRoute() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (!isAuthenticated) {
    return (
      <Suspense fallback={<PageLoader />}>
        <LandingPage />
      </Suspense>
    );
  }
  return <Navigate to="/home" replace />;
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootRoute />,
    errorElement: <ErrorPage />,
  },
  {
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    errorElement: <ErrorPage />,
    children: [
      {
        path: '/home',
        element: <LazyPage Page={HomePage} />,
      },
      {
        path: 'workspace',
        element: <LazyPage Page={WorkspacePage} />,
      },
      {
        path: 'profile',
        element: <LazyPage Page={ProfilePage} />,
      },
      {
        path: 'settings',
        element: <LazyPage Page={SettingsPage} />,
      },
      {
        path: 'docs',
        element: <LazyPage Page={DocsPage} />,
      },
      {
        // Munin Atlas - knowledge base
        path: 'atlas',
        element: <LazyPage Page={MuninAtlasPage} />,
      },
      {
        // Hugin Lab - laboratory tools
        path: 'lab',
        element: <LazyPage Page={HuginLabPage} />,
      },
      // All module routes (generated from registry)
      ...buildModuleRoutes(),
    ],
  },
  {
    path: 'beta-conditions',
    element: <LazyPage Page={BetaConditionsPage} />,
    errorElement: <ErrorPage />,
  },
  {
    path: 'mentions-legales',
    element: <LazyPage Page={MentionsLegalesPage} />,
    errorElement: <ErrorPage />,
  },
  {
    path: 'privacy',
    element: <LazyPage Page={PrivacyPage} />,
    errorElement: <ErrorPage />,
  },
  {
    path: 'terms',
    element: <LazyPage Page={TermsPage} />,
    errorElement: <ErrorPage />,
  },
  {
    path: 'login',
    element: (
      <PublicRoute>
        <Suspense fallback={<PageLoader />}>
          <LoginPage />
        </Suspense>
      </PublicRoute>
    ),
    errorElement: <ErrorPage />,
  },
  {
    path: 'register',
    element: (
      <PublicRoute>
        <Suspense fallback={<PageLoader />}>
          <RegisterPage />
        </Suspense>
      </PublicRoute>
    ),
    errorElement: <ErrorPage />,
  },
  {
    path: 'forgot-password',
    element: (
      <PublicRoute>
        <Suspense fallback={<PageLoader />}>
          <ForgotPasswordPage />
        </Suspense>
      </PublicRoute>
    ),
    errorElement: <ErrorPage />,
  },
  {
    path: 'reset-password',
    element: <LazyPage Page={ResetPasswordPage} />,
    errorElement: <ErrorPage />,
  },
  {
    path: 'verify-email',
    element: <LazyPage Page={VerifyEmailPage} />,
    errorElement: <ErrorPage />,
  },
  {
    path: 'oauth-callback',
    element: <LazyPage Page={OAuthCallbackPage} />,
    errorElement: <ErrorPage />,
  },
  // Public module routes (no auth required, e.g., shared view)
  ...buildPublicRoutes(),
  {
    path: '*',
    element: <LazyPage Page={NotFoundPage} />,
    errorElement: <ErrorPage />,
  },
]);
