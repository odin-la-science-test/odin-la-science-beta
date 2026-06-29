import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TooltipProvider } from '@/components/ui';

import { DeleteButton } from './delete-button';

vi.mock('react-i18next', async (importOriginal) => {
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports -- vitest importOriginal needs the full module type via import(); no `import type` equivalent for a whole-module type
  const actual = await importOriginal<typeof import('react-i18next')>();
  return {
    ...actual,
    useTranslation: () => ({
      t: (key: string) => key,
    }),
  };
});

describe('DeleteButton', () => {
  it('is enabled by default', () => {
    render(<DeleteButton onClick={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'common.delete' })).not.toBeDisabled();
  });

  it('is disabled when the disabled prop is true', () => {
    render(<DeleteButton onClick={vi.fn()} disabled />);

    expect(screen.getByRole('button', { name: 'common.delete' })).toBeDisabled();
  });

  it('does not call onClick until the confirmation is accepted', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();

    render(<DeleteButton onClick={onClick} />);

    // First click opens the confirmation — nothing destructive happens yet.
    await user.click(screen.getByRole('button', { name: 'common.delete' }));
    expect(onClick).not.toHaveBeenCalled();

    // Accepting the confirmation fires the destructive action.
    const dialog = await screen.findByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: 'common.delete' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('does not call onClick when the confirmation is cancelled', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();

    render(<DeleteButton onClick={onClick} />);

    await user.click(screen.getByRole('button', { name: 'common.delete' }));
    const dialog = await screen.findByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: 'common.cancel' }));

    expect(onClick).not.toHaveBeenCalled();
  });

  it('uses the label provided as a prop', () => {
    render(<DeleteButton onClick={vi.fn()} label="Supprimer la bacterie" />);

    expect(screen.getByRole('button', { name: 'Supprimer la bacterie' })).toBeInTheDocument();
  });

  it('renders a responsive label span by default (collapses via container query)', () => {
    render(<DeleteButton onClick={vi.fn()} label="Supprimer" />);

    // The label is in the DOM with the container-query class so it shows in a
    // wide slot and collapses to icon-only in a narrow one.
    const span = screen.getByText('Supprimer');
    expect(span.className).toContain('@[8rem]:inline');
    expect(span.className).toContain('hidden');
  });

  it('omits the label span and exposes the aria-label in icon-only mode', () => {
    render(
      <TooltipProvider>
        <DeleteButton onClick={vi.fn()} iconOnly label="Supprimer" />
      </TooltipProvider>,
    );

    expect(screen.queryByText('Supprimer')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Supprimer' })).toHaveAttribute(
      'aria-label',
      'Supprimer',
    );
  });
});
