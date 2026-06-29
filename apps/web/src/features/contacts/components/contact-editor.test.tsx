import { renderWithProviders, screen, userEvent, waitFor } from '@/test/test-utils';

import { ContactEditor } from './contact-editor';

vi.mock('@/lib/module-registry', () => ({
  registry: {
    getById: vi.fn(),
    getAll: vi.fn(() => []),
    getByRoute: vi.fn(),
    getBySegment: vi.fn(),
    getSections: vi.fn(() => []),
    getSearchProviders: vi.fn(() => []),
    getSettings: vi.fn(() => []),
  },
}));

describe('ContactEditor', () => {
  const mockOnSaved = vi.fn();
  const mockOnCancel = vi.fn();

  beforeEach(() => {
    mockOnSaved.mockClear();
    mockOnCancel.mockClear();
  });

  it('displays the creation form', () => {
    renderWithProviders(
      <ContactEditor onSaved={mockOnSaved} onCancel={mockOnCancel} moduleKey="contacts" />,
    );

    // SidebarFormField does not use htmlFor — find by exact placeholder
    expect(screen.getByPlaceholderText('Prénom du contact')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Nom du contact')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/email@exemple/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/\+33/i)).toBeInTheDocument();
  });

  it('creates a contact with valid data', async () => {
    const user = userEvent.setup();

    renderWithProviders(
      <ContactEditor onSaved={mockOnSaved} onCancel={mockOnCancel} moduleKey="contacts" />,
    );

    await user.type(screen.getByPlaceholderText('Prénom du contact'), 'Alice');
    await user.type(screen.getByPlaceholderText('Nom du contact'), 'Dupont');
    await user.type(screen.getByPlaceholderText(/email@exemple/i), 'alice@test.fr');

    const submitButton = screen.getByRole('button', { name: /créer|enregistrer|sauvegarder/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockOnSaved).toHaveBeenCalled();
    });
  });

  // WCAG 2.2 SC 3.3.1 + 4.1.3 — #745: an invalid email surfaces a programmatic
  // association (aria-invalid + aria-describedby → live-region error) via the
  // shared SidebarFormField, not just visible red text. firstName is filled so
  // the form-level "at least one field" refine passes and only the email format
  // error remains; mode:onBlur validates the field when focus leaves it.
  it('associates the email validation error with the input (#745)', async () => {
    const user = userEvent.setup();

    renderWithProviders(
      <ContactEditor onSaved={mockOnSaved} onCancel={mockOnCancel} moduleKey="contacts" />,
    );

    await user.type(screen.getByPlaceholderText('Prénom du contact'), 'Alice');
    await user.type(screen.getByPlaceholderText(/email@exemple/i), 'not-an-email');
    await user.tab();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveAttribute('id');

    // Re-query the input after the error re-render to read the updated ARIA.
    const email = screen.getByPlaceholderText(/email@exemple/i);
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveAttribute('aria-describedby', alert.getAttribute('id'));
    expect(mockOnSaved).not.toHaveBeenCalled();
  });

  it('calls onCancel when cancelled', async () => {
    const user = userEvent.setup();

    renderWithProviders(
      <ContactEditor onSaved={mockOnSaved} onCancel={mockOnCancel} moduleKey="contacts" />,
    );

    const cancelButton = screen.getByRole('button', { name: /annuler/i });
    await user.click(cancelButton);

    expect(mockOnCancel).toHaveBeenCalled();
  });
});
