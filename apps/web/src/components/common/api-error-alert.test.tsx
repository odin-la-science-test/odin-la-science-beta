import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/test/test-utils';

import { ApiErrorAlert } from './api-error-alert';

const mockGetErrorInfo = vi.fn();

vi.mock('@/hooks', () => ({
  useApiError: () => ({ getErrorInfo: mockGetErrorInfo }),
}));

describe('ApiErrorAlert', () => {
  beforeEach(() => {
    mockGetErrorInfo.mockReturnValue({
      message: 'Erreur serveur',
      isNetwork: false,
      isTimeout: false,
      isServerError: true,
      isRetryable: true,
    });
  });

  it('returns null when error is null', () => {
    const { container } = renderWithProviders(<ApiErrorAlert error={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('returns null when error is undefined', () => {
    const { container } = renderWithProviders(<ApiErrorAlert error={undefined} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('displays the error message', () => {
    renderWithProviders(<ApiErrorAlert error={new Error('boom')} />);
    expect(screen.getByText('Erreur serveur')).toBeInTheDocument();
  });

  it('shows the retry button when onRetry is provided and isRetryable is true', () => {
    const onRetry = vi.fn();
    renderWithProviders(<ApiErrorAlert error={new Error('boom')} onRetry={onRetry} />);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('does not show the retry button when onRetry is not provided', () => {
    renderWithProviders(<ApiErrorAlert error={new Error('boom')} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('calls onRetry on button click', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    renderWithProviders(<ApiErrorAlert error={new Error('boom')} onRetry={onRetry} />);

    await user.click(screen.getByRole('button'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('does not show the retry button when isRetryable is false', () => {
    mockGetErrorInfo.mockReturnValue({
      message: 'Erreur de validation',
      isNetwork: false,
      isTimeout: false,
      isServerError: false,
      isRetryable: false,
    });
    const onRetry = vi.fn();
    renderWithProviders(<ApiErrorAlert error={new Error('boom')} onRetry={onRetry} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
