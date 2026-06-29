import { MemoryRouter } from 'react-router';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks', () => ({
  useDensity: () => ({ density: 'comfortable' }),
}));

import { SidebarPanelList, SidebarPanelViewAllLink } from './sidebar-panel-chrome';

describe('SidebarPanelList', () => {
  it('renders a spinner while loading and hides the children', () => {
    const { container } = render(
      <SidebarPanelList isLoading>
        <div>list content</div>
      </SidebarPanelList>,
    );

    expect(screen.queryByText('list content')).not.toBeInTheDocument();
    // The loader is an svg (lucide Loader2) with the spin animation class.
    expect(container.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('renders the children when not loading', () => {
    render(
      <SidebarPanelList isLoading={false}>
        <div>list content</div>
      </SidebarPanelList>,
    );

    expect(screen.getByText('list content')).toBeInTheDocument();
  });
});

describe('SidebarPanelViewAllLink', () => {
  it('renders a link to the given route with the given label', () => {
    render(
      <MemoryRouter>
        <SidebarPanelViewAllLink to="/lab/notes" label="Notes — View all" />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: /Notes — View all/ });
    expect(link).toHaveAttribute('href', '/lab/notes');
  });
});
