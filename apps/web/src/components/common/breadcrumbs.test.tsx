import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Breadcrumbs } from './breadcrumbs';

vi.mock('@/stores', () => ({
  useWorkspaceStore: (selector: (s: { showBreadcrumbs: boolean }) => unknown) =>
    selector({ showBreadcrumbs: true }),
}));

vi.mock('@/stores/breadcrumb-store', () => ({
  useBreadcrumbStore: (
    selector: (s: { labels: Record<string, string>; hrefs: Record<string, string> }) => unknown,
  ) => selector({ labels: {}, hrefs: {} }),
}));

vi.mock('@/lib/module-registry', () => ({
  registry: {
    getBySegment: () => undefined,
  },
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

// Breadcrumbs needs a Router — wrap with MemoryRouter
import { MemoryRouter } from 'react-router';

function renderInRouter(ui: React.ReactElement, path = '/') {
  return render(<MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>);
}

describe('Breadcrumbs', () => {
  it('renders nothing on the root page (no segments)', () => {
    const { container } = renderInRouter(<Breadcrumbs forceVisible />, '/');
    expect(container.firstChild).toBeNull();
  });

  it('displays segments when the path contains parts', () => {
    renderInRouter(<Breadcrumbs forceVisible />, '/atlas/bacteriologie');

    expect(screen.getByRole('navigation', { name: 'common.breadcrumb' })).toBeInTheDocument();
    expect(screen.getByText('atlas.title')).toBeInTheDocument();
  });

  it('displays the accessible Home link', () => {
    renderInRouter(<Breadcrumbs forceVisible />, '/atlas');

    const homeLink = screen.getByRole('link', { name: 'breadcrumbs.home' });
    expect(homeLink).toBeInTheDocument();
  });
});
