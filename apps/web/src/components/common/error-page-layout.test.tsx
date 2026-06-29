import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// Mock the heavy shell deps so the layout renders in isolation.
vi.mock('./error-shell', () => ({
  ErrorShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock('motion/react', () => ({
  motion: {
    div: ({ children, ...props }: React.ComponentProps<'div'>) => <div {...props}>{children}</div>,
    h2: ({ children, ...props }: React.ComponentProps<'h2'>) => <h2 {...props}>{children}</h2>,
    p: ({ children, ...props }: React.ComponentProps<'p'>) => <p {...props}>{children}</p>,
  },
}));

import { ErrorPageLayout } from './error-page-layout';

describe('ErrorPageLayout', () => {
  it('renders the big text, heading, description and actions', () => {
    render(
      <ErrorPageLayout
        bigText="404"
        heading="Not found"
        description="The page does not exist"
        actions={<button>Go home</button>}
      />,
    );

    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument();
    expect(screen.getByText('The page does not exist')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Go home' })).toBeInTheDocument();
  });

  it('applies the per-page big-text and heading class overrides', () => {
    render(
      <ErrorPageLayout
        bigText="Oops"
        bigTextClassName="text-6xl"
        heading="Server error"
        headingClassName="text-destructive"
        description="Something broke"
        actions={null}
      />,
    );

    expect(screen.getByText('Oops')).toHaveClass('text-6xl');
    expect(screen.getByRole('heading', { name: 'Server error' })).toHaveClass('text-destructive');
  });
});
