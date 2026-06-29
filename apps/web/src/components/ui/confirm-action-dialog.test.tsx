import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ConfirmActionDialog } from './confirm-action-dialog';

vi.mock('react-i18next', async (importOriginal) => {
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports -- vitest importOriginal needs the full module type via import()
  const actual = await importOriginal<typeof import('react-i18next')>();
  return {
    ...actual,
    useTranslation: () => ({ t: (key: string) => key }),
  };
});

describe('ConfirmActionDialog', () => {
  it('runs onConfirm only when the action is accepted', async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();

    render(
      <ConfirmActionDialog
        open
        onOpenChange={vi.fn()}
        title="Widen access?"
        description="More people will see this."
        confirmLabel="common.confirm"
        onConfirm={onConfirm}
      />,
    );

    const dialog = await screen.findByRole('alertdialog');
    expect(within(dialog).getByText('Widen access?')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'common.confirm' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('does not run onConfirm when cancelled', async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();

    render(
      <ConfirmActionDialog
        open
        onOpenChange={vi.fn()}
        title="Widen access?"
        onConfirm={onConfirm}
      />,
    );

    const dialog = await screen.findByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: 'common.cancel' }));
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
