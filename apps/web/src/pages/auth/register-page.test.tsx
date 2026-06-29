import { axe, toHaveNoViolations } from 'jest-axe';
import { http, HttpResponse } from 'msw';

import { useAuthStore } from '@/stores/auth-store';
import { server } from '@/test/mocks/server';
import { renderWithProviders, screen, userEvent, waitFor } from '@/test/test-utils';

import { RegisterPage } from './register-page';

expect.extend(toHaveNoViolations);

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

// AuthLayout renders the decorative <Sparkles> (tsparticles + framer-motion).
// In jsdom/happy-dom its async engine init is heavy enough to blow the test
// budget under CI contention, and its `particlesLoaded` → controls.start()
// fires an uncaught rejection that fails the run. The particles are purely
// cosmetic — stub them out so these tests exercise only the form logic.
vi.mock('@/components/ui/sparkles', () => ({
  Sparkles: () => null,
  SparklesCore: () => null,
}));

describe('RegisterPage', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, isAuthenticated: false });
  });

  it('displays the registration form', () => {
    renderWithProviders(<RegisterPage />, { initialRoute: '/register' });

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getAllByLabelText(/mot de passe/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('checkbox')).toBeInTheDocument();
  });

  it('registers a user with valid data', async () => {
    // delay: null → synchronous typing (no per-keystroke setTimeout). Under CI
    // shard/sonar contention the default delay's timers get starved, blowing the
    // 5s budget on this 5-field form; synchronous input keeps it ~instant.
    const user = userEvent.setup({ delay: null });
    renderWithProviders(<RegisterPage />, { initialRoute: '/register' });

    await user.type(screen.getByLabelText(/^prénom$/i), 'Test');
    await user.type(screen.getByLabelText('Nom'), 'User');
    await user.type(screen.getByLabelText(/email/i), 'new@ols.fr');

    await user.type(screen.getByLabelText(/^mot de passe$/i), 'Password123!');
    await user.type(screen.getByLabelText(/^confirmer le mot de passe$/i), 'Password123!');

    await user.click(screen.getByRole('checkbox'));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /créer/i })).toBeEnabled();
    });

    await user.click(screen.getByRole('button', { name: /créer/i }));

    await waitFor(() => {
      expect(useAuthStore.getState().isAuthenticated).toBe(true);
    });
  });

  it('has a link to the login page', () => {
    renderWithProviders(<RegisterPage />, { initialRoute: '/register' });

    expect(screen.getByRole('link', { name: /connexion/i })).toBeInTheDocument();
  });

  it('has no detectable a11y violations (AgDR-0141)', async () => {
    const { container } = renderWithProviders(<RegisterPage />, { initialRoute: '/register' });

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('displays an error if registration fails', async () => {
    // The backend returns 409 (ConflictException) for an already-used email,
    // in RFC 9457 format with the `detail` field.
    server.use(
      http.post('/api/v1/auth/register', () => {
        return HttpResponse.json(
          {
            type: 'about:blank',
            title: 'Conflict',
            status: 409,
            detail: 'Un compte existe deja avec cet email',
            instance: '/api/v1/auth/register',
          },
          { status: 409 },
        );
      }),
    );

    // delay: null → synchronous typing (no per-keystroke setTimeout). Under CI
    // shard/sonar contention the default delay's timers get starved, blowing the
    // 5s budget on this 5-field form; synchronous input keeps it ~instant.
    const user = userEvent.setup({ delay: null });
    renderWithProviders(<RegisterPage />, { initialRoute: '/register' });

    await user.type(screen.getByLabelText(/^prénom$/i), 'Test');
    await user.type(screen.getByLabelText('Nom'), 'User');
    await user.type(screen.getByLabelText(/email/i), 'existing@ols.fr');

    await user.type(screen.getByLabelText(/^mot de passe$/i), 'Password123!');
    await user.type(screen.getByLabelText(/^confirmer le mot de passe$/i), 'Password123!');

    await user.click(screen.getByRole('checkbox'));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /créer/i })).toBeEnabled();
    });

    await user.click(screen.getByRole('button', { name: /créer/i }));

    await waitFor(() => {
      // Registration failed: the store remains unauthenticated
      expect(useAuthStore.getState().isAuthenticated).toBe(false);
      // A generic error message is displayed (not the raw backend message)
      expect(screen.getByText(/erreur inconnue/i)).toBeInTheDocument();
    });
  });
});
