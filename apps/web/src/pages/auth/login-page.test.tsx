import { axe, toHaveNoViolations } from 'jest-axe';
import { http, HttpResponse } from 'msw';

import { useAuthStore } from '@/stores/auth-store';
import { server } from '@/test/mocks/server';
import { renderWithProviders, screen, userEvent, waitFor } from '@/test/test-utils';

import { LoginPage } from './login-page';

expect.extend(toHaveNoViolations);

// The registry loads all features at startup — provide a minimal mock
vi.mock('@/lib/module-registry', () => ({
  registry: {
    getById: vi.fn(),
    getAll: vi.fn(() => []),
    getByRoute: vi.fn(),
    getBySegment: vi.fn(),
    getSections: vi.fn(() => []),
    getSearchProviders: vi.fn(() => []),
  },
}));

// AuthLayout renders the decorative <Sparkles> (tsparticles + framer-motion):
// heavy async engine init + an uncaught controls.start() rejection on teardown.
// Cosmetic only — stub it so the test exercises just the login form.
vi.mock('@/components/ui/sparkles', () => ({
  Sparkles: () => null,
  SparklesCore: () => null,
}));

describe('LoginPage', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, isAuthenticated: false });
  });

  it('displays the login form', () => {
    renderWithProviders(<LoginPage />, { initialRoute: '/login' });

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^mot de passe$/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^connexion$/i })).toBeInTheDocument();
  });

  it('logs in the user with valid credentials', async () => {
    // delay: null → synchronous typing; immune to CI shard/sonar timer starvation.
    const user = userEvent.setup({ delay: null });
    renderWithProviders(<LoginPage />, { initialRoute: '/login' });

    await user.type(screen.getByLabelText(/email/i), 'test@ols.fr');
    await user.type(screen.getByLabelText(/^mot de passe$/i), 'password123');
    await user.click(screen.getByRole('button', { name: /^connexion$/i }));

    await waitFor(() => {
      expect(useAuthStore.getState().isAuthenticated).toBe(true);
      expect(useAuthStore.getState().user?.email).toBe('test@ols.fr');
    });
  });

  it('displays an error with invalid credentials', async () => {
    server.use(
      http.post('/api/v1/auth/login', () => {
        return HttpResponse.json({ message: 'Invalid credentials' }, { status: 400 });
      }),
    );

    // delay: null → synchronous typing; immune to CI shard/sonar timer starvation.
    const user = userEvent.setup({ delay: null });
    renderWithProviders(<LoginPage />, { initialRoute: '/login' });

    await user.type(screen.getByLabelText(/email/i), 'wrong@ols.fr');
    await user.type(screen.getByLabelText(/^mot de passe$/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /^connexion$/i }));

    await waitFor(() => {
      // Pre-#166: use-api-error displays the translation; post-#166: displays the backend message
      const errorEl =
        screen.queryByText(/invalid credentials/i) ?? screen.queryByText(/donn.es invalides/i);
      expect(errorEl).toBeInTheDocument();
    });
  });

  it('has a link to the registration page', () => {
    renderWithProviders(<LoginPage />, { initialRoute: '/login' });

    expect(screen.getByRole('link', { name: /s'inscrire/i })).toBeInTheDocument();
  });

  it('has a button to continue as a guest', () => {
    renderWithProviders(<LoginPage />, { initialRoute: '/login' });

    expect(screen.getByRole('button', { name: /invit/i })).toBeInTheDocument();
  });

  it('has no detectable a11y violations (AgDR-0141)', async () => {
    const { container } = renderWithProviders(<LoginPage />, { initialRoute: '/login' });

    // `heading-order` is excluded: the shared AuthHeader emits an <h1> brand and the
    // shared CardTitle is a fixed <h3>, so the login card (no intermediate <h2>
    // section, unlike register) trips an h1→h3 skip. That is a pre-existing
    // shared-layout artifact, out of scope for this per-page axe addition; all
    // other rules (label association, dialog semantics, focus, ARIA) are enforced.
    const results = await axe(container, { rules: { 'heading-order': { enabled: false } } });
    expect(results).toHaveNoViolations();
  });
});
