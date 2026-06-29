import { triggerDownload } from '@/lib/export';
import { renderWithProviders, screen, userEvent } from '@/test/test-utils';

import { AuditReviewTable } from './audit-review-table';

const useAuditReviewMock = vi.fn();
const exportMutate = vi.fn();
const pdfMutate = vi.fn();
vi.mock('../hooks', () => ({
  useAuditReview: (params: unknown) => useAuditReviewMock(params),
  useExportBundle: () => ({ mutate: exportMutate, isPending: false }),
  useExportPdf: () => ({ mutate: pdfMutate, isPending: false }),
}));
vi.mock('@/lib/export', () => ({ triggerDownload: vi.fn() }));
vi.mock('@/hooks/use-toast', () => ({ toast: vi.fn() }));

const fixture = {
  data: [
    {
      id: 42,
      occurredAt: '2026-06-13T10:00:00.000Z',
      actorId: 7,
      actorType: 'human',
      action: 'notebook.delete',
      targetType: 'notebook',
      targetId: '99',
      payload: { ids: ['99'] },
      ipAddress: '203.0.113.5',
    },
  ],
  meta: { totalElements: 30, page: 0, size: 25, totalPages: 2 },
  links: {},
};

describe('AuditReviewTable', () => {
  beforeEach(() => {
    useAuditReviewMock.mockReset();
    exportMutate.mockReset();
    pdfMutate.mockReset();
    useAuditReviewMock.mockReturnValue({
      data: fixture,
      isLoading: false,
      isPlaceholderData: false,
    });
  });

  it('renders the audit rows and the pagination (#478)', () => {
    renderWithProviders(<AuditReviewTable />);

    expect(screen.getByText('notebook.delete')).toBeInTheDocument();
    expect(screen.getByText('notebook #99')).toBeInTheDocument();
    expect(screen.getByText('203.0.113.5')).toBeInTheDocument();
    // First query is the unfiltered first page.
    expect(useAuditReviewMock).toHaveBeenCalledWith(expect.objectContaining({ page: 0, size: 25 }));
  });

  it('applies the actor-type facet filter and resets to the first page', async () => {
    renderWithProviders(<AuditReviewTable />);

    // fr label for the `human` facet is "Humain".
    await userEvent.click(screen.getByRole('button', { name: 'Humain' }));

    expect(useAuditReviewMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ actorType: 'human', page: 0 }),
    );
  });

  it('exports the current filtered segment and triggers a download on success (#478)', async () => {
    exportMutate.mockImplementation(
      (_params: unknown, opts: { onSuccess: (b: unknown) => void }) => {
        opts.onSuccess({
          manifest: { generatedAt: '2026-06-13T10:00:00.000Z', organizationId: 1, entryCount: 3 },
        });
      },
    );

    renderWithProviders(<AuditReviewTable />);

    await userEvent.click(screen.getByRole('button', { name: /Exporter les preuves/ }));

    // Filters the segment by what is being viewed (here: human facet not selected → no actorType).
    expect(exportMutate).toHaveBeenCalledTimes(1);
    // The success path writes the downloadable bundle.
    expect(triggerDownload).toHaveBeenCalledWith(
      expect.any(Blob),
      'inspection-evidence-1-2026-06-13.json',
    );
  });

  it('exports a PDF of the current segment and downloads it (#478)', async () => {
    pdfMutate.mockImplementation((_params: unknown, opts: { onSuccess: (b: unknown) => void }) => {
      opts.onSuccess(new Blob(['%PDF-1.7'], { type: 'application/pdf' }));
    });

    renderWithProviders(<AuditReviewTable />);

    await userEvent.click(screen.getByRole('button', { name: /Exporter en PDF/ }));

    expect(pdfMutate).toHaveBeenCalledTimes(1);
    expect(triggerDownload).toHaveBeenCalledWith(expect.any(Blob), expect.stringMatching(/\.pdf$/));
  });
});
