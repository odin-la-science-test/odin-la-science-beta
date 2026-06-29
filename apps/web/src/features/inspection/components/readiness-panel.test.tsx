import { renderWithProviders, screen } from '@/test/test-utils';

import { ReadinessPanel } from './readiness-panel';

const useReadinessMock = vi.fn();
vi.mock('../hooks', () => ({
  useReadiness: () => useReadinessMock(),
}));

const envelope = {
  score: 67,
  computedAt: '2026-06-13T10:00:00.000Z',
  axes: [
    {
      key: 'audit_chain_integrity',
      label: 'Audit-trail hash-chain integrity',
      status: 'pass',
      score: 100,
      clauseRefs: ['21 CFR §11.10(e)', 'ALCOA+ Enduring'],
      detail: 'Chain verified intact end-to-end.',
    },
    {
      key: 'ai_actions_signoff',
      label: 'AI actions reviewed / signed-off coverage',
      status: 'not_measured',
      score: null,
      clauseRefs: ['EU AI Act Art. 14'],
      detail: 'Pending AI-provenance journaling.',
    },
  ],
  disclaimer: 'Internal evidence-assist readiness heuristic — NOT an assertion of accreditation.',
};

describe('ReadinessPanel', () => {
  it('renders the score, per-axis breakdown, statuses and the mandatory disclaimer (#478)', () => {
    useReadinessMock.mockReturnValue({ data: envelope, isLoading: false, isError: false });

    renderWithProviders(<ReadinessPanel />);

    // Score header.
    expect(screen.getByText('67')).toBeInTheDocument();
    // Axis labels + clause refs.
    expect(screen.getByText('Audit-trail hash-chain integrity')).toBeInTheDocument();
    expect(screen.getByText('21 CFR §11.10(e)')).toBeInTheDocument();
    // Status badges localised (test setup runs in fr): pass → "Conforme", not_measured → "Non mesuré".
    expect(screen.getByText('Conforme')).toBeInTheDocument();
    expect(screen.getByText('Non mesuré')).toBeInTheDocument();
    // Measured-axes percentage shown only for the measured axis.
    expect(screen.getByText('100%')).toBeInTheDocument();
    // The over-claim trip-wire disclaimer is always rendered verbatim.
    expect(screen.getByText(/NOT an assertion of accreditation/)).toBeInTheDocument();
  });

  it('shows an error empty-state when readiness cannot be computed', () => {
    useReadinessMock.mockReturnValue({ data: undefined, isLoading: false, isError: true });

    renderWithProviders(<ReadinessPanel />);

    // fr: "Impossible de calculer le score de préparation".
    expect(screen.getByText(/Impossible de calculer/)).toBeInTheDocument();
  });
});
