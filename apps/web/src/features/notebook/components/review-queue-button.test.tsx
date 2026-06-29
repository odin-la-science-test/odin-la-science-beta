import { renderWithProviders, screen, userEvent } from '@/test/test-utils';

import { ReviewQueueButton } from './review-queue-button';

const mockNavigate = vi.fn();
vi.mock('react-router', async (importOriginal) => {
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports -- vitest importOriginal needs the full module type via import(); no `import type` equivalent for a whole-module type
  const actual = await importOriginal<typeof import('react-router')>();
  return { ...actual, useNavigate: () => mockNavigate };
});

const useReviewQueue = vi.fn();
vi.mock('../hooks', () => ({ useReviewQueue: () => useReviewQueue() }));

describe('ReviewQueueButton', () => {
  beforeEach(() => {
    mockNavigate.mockReset();
    useReviewQueue.mockReset();
  });

  it('shows the count badge when entries await a signature', () => {
    useReviewQueue.mockReturnValue({ data: [{ id: 1 }, { id: 2 }] });
    renderWithProviders(<ReviewQueueButton />);
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('renders no count badge when the queue is empty', () => {
    useReviewQueue.mockReturnValue({ data: [] });
    renderWithProviders(<ReviewQueueButton />);
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('navigates to the inbox on click', async () => {
    useReviewQueue.mockReturnValue({ data: [] });
    const user = userEvent.setup();
    renderWithProviders(<ReviewQueueButton />);

    await user.click(screen.getByRole('button'));

    expect(mockNavigate).toHaveBeenCalledWith('/lab/notebook/to-sign');
  });
});
