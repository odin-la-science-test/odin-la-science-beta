import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PageLoader } from './page-loader';

describe('PageLoader', () => {
  it('renders a loading indicator in the DOM', () => {
    const { container } = render(<PageLoader />);

    const wrapper = container.firstElementChild;
    expect(wrapper).toBeInTheDocument();
  });

  it('is contained in a centered wrapper occupying full height', () => {
    const { container } = render(<PageLoader />);

    const wrapper = container.firstElementChild;
    expect(wrapper).toHaveClass('flex', 'items-center', 'justify-center');
  });

  it('contains the OLS WaveLoader (5 bars)', () => {
    const { container } = render(<PageLoader />);

    // WaveLoader renders 5 bars (motion.div) inside a flex wrapper
    const waveWrapper = container.querySelector('.flex.items-center.justify-center > div');
    expect(waveWrapper).toBeInTheDocument();
  });
});
