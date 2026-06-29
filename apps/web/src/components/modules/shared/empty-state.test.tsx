import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { EmptyState } from './empty-state';

describe('EmptyState', () => {
  it('displays the title and description', () => {
    render(<EmptyState title="Aucun resultat" description="Essayez une autre recherche" />);

    expect(screen.getByText('Aucun resultat')).toBeInTheDocument();
    expect(screen.getByText('Essayez une autre recherche')).toBeInTheDocument();
  });

  it('displays a ReactNode icon passed as a prop', () => {
    const iconNode = <svg data-testid="custom-icon" />;
    render(<EmptyState icon={iconNode} title="Vide" />);

    expect(screen.getByText('Vide')).toBeInTheDocument();
    expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
  });

  it('does not display a description when not provided', () => {
    render(<EmptyState title="Titre seul" />);

    expect(screen.getByText('Titre seul')).toBeInTheDocument();
    expect(screen.queryByRole('paragraph')).not.toBeInTheDocument();
  });

  it('displays the action button when provided', () => {
    render(<EmptyState title="Aucun element" action={<button>Creer un element</button>} />);

    expect(screen.getByRole('button', { name: 'Creer un element' })).toBeInTheDocument();
  });

  it('does not display an action button when not provided', () => {
    render(<EmptyState title="Aucun element" />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
