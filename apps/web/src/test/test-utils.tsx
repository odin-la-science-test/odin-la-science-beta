/**
 * Test utilities — entry point for all tests.
 * Docs: https://testing-library.com/docs/react-testing-library/intro
 */
import type { ReactElement, ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';

import { TooltipProvider } from '@/components/ui';
import i18n from '@/i18n';

/**
 * Creates an isolated QueryClient for tests (no retry, no cache).
 */
export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

interface ProvidersOptions {
  /** Initial route for MemoryRouter */
  initialRoute?: string;
  /** Custom QueryClient (defaults to createTestQueryClient()) */
  queryClient?: QueryClient;
}

/**
 * Wrapper with all the necessary providers (Router, i18n, React Query).
 */
function createProviders({ initialRoute = '/', queryClient }: ProvidersOptions = {}) {
  const client = queryClient ?? createTestQueryClient();

  return function Providers({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={[initialRoute]}>
        <I18nextProvider i18n={i18n}>
          <QueryClientProvider client={client}>
            <TooltipProvider>{children}</TooltipProvider>
          </QueryClientProvider>
        </I18nextProvider>
      </MemoryRouter>
    );
  };
}

/**
 * Render a component with all the real providers.
 *
 * @example
 * renderWithProviders(<ContactsPage />);
 * renderWithProviders(<ProfilePage />, { initialRoute: '/profile' });
 */
export function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'> & ProvidersOptions,
) {
  const { initialRoute, queryClient, ...renderOptions } = options ?? {};
  return render(ui, {
    wrapper: createProviders({ initialRoute, queryClient }),
    ...renderOptions,
  });
}

// Re-export everything from @testing-library/react for a single import
export * from '@testing-library/react';
export { default as userEvent } from '@testing-library/user-event';
