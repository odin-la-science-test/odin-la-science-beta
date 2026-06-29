import { describe, expect, it } from 'vitest';

import { renderWithProviders, screen } from '@/test/test-utils';

import { WhySection } from './why-section';

// The global test setup (src/test/setup.ts) loads the real `common` namespace in
// FR, so assertions read the actual surfaced copy. The AI-trust + EU-sovereignty
// rows fold the differentiator message (#744 / #743) into the before/after
// comparison; their copy is sourced from docs/explanation/avantages-concurrentiels.md.
describe('WhySection', () => {
  it('renders the section heading', () => {
    renderWithProviders(<WhySection />);
    expect(
      screen.getByRole('heading', { level: 2, name: /pourquoi choisir/i }),
    ).toBeInTheDocument();
  });

  it('folds the AI-trust differentiator into a before/after row', () => {
    renderWithProviders(<WhySection />);
    expect(screen.getByText(/ia opaque et non traçable/i)).toBeInTheDocument();
    expect(screen.getByText(/validée par un humain/i)).toBeInTheDocument();
  });

  it('folds the EU-sovereignty differentiator into a before/after row', () => {
    renderWithProviders(<WhySection />);
    expect(screen.getByText(/données hébergées hors ue/i)).toBeInTheDocument();
    expect(screen.getByText(/100% en europe/i)).toBeInTheDocument();
  });
});
