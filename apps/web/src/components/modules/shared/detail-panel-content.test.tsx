import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { DetailPanelContent } from './detail-content';

vi.mock('@/hooks', () => ({
  useDensity: () => ({
    density: 'normal',
    detailPadding: 'p-4',
    detailSectionGap: 'space-y-3',
  }),
}));

describe('DetailPanelContent', () => {
  it('displays the title and children', () => {
    render(
      <DetailPanelContent title="Fiche bacterie">
        <p>Contenu detail</p>
      </DetailPanelContent>,
    );

    expect(screen.getByText('Fiche bacterie')).toBeInTheDocument();
    expect(screen.getByText('Contenu detail')).toBeInTheDocument();
  });

  it('displays the subtitle when provided', () => {
    render(
      <DetailPanelContent title="Fiche bacterie" subtitle="Staphylococcus aureus">
        <p>Corps</p>
      </DetailPanelContent>,
    );

    expect(screen.getByText('Staphylococcus aureus')).toBeInTheDocument();
  });

  it('does not display a subtitle when not provided', () => {
    render(
      <DetailPanelContent title="Titre simple">
        <p>Corps</p>
      </DetailPanelContent>,
    );

    // The subtitle area (p.truncate.text-xs) should not exist
    expect(document.querySelector('p.truncate')).not.toBeInTheDocument();
  });

  it('displays the badge when provided', () => {
    render(
      <DetailPanelContent title="Titre" badge={<span>ACTIF</span>}>
        <p>Corps</p>
      </DetailPanelContent>,
    );

    expect(screen.getByText('ACTIF')).toBeInTheDocument();
  });

  it('displays actions when provided', () => {
    render(
      <DetailPanelContent title="Titre" actions={<button>Modifier</button>}>
        <p>Corps</p>
      </DetailPanelContent>,
    );

    expect(screen.getByRole('button', { name: 'Modifier' })).toBeInTheDocument();
  });
});
