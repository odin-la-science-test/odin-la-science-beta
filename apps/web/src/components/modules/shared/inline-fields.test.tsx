import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { InlineText } from './inline-fields/inline-text';

const baseRegistration = {
  name: 'field',
  ref: () => {},
  onChange: vi.fn(),
  onBlur: vi.fn(),
};

describe('InlineText', () => {
  it('displays the label and the input field', () => {
    render(<InlineText registration={baseRegistration} label="Nom" />);

    expect(screen.getByText('Nom')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('displays the SaveIndicator when saveStatus is saving', () => {
    render(<InlineText registration={baseRegistration} label="Nom" saveStatus="saving" />);

    // Lucide Loader2 is an SVG with no explicit role — find its container via the label
    const label = screen.getByText('Nom');
    const wrapper = label.parentElement;
    // The wrapper should contain an extra element (the indicator)
    expect(wrapper?.children.length).toBeGreaterThan(1);
  });

  it('calls onFieldBlur on field blur', async () => {
    const onFieldBlur = vi.fn();
    const user = userEvent.setup();

    render(<InlineText registration={baseRegistration} label="Email" onFieldBlur={onFieldBlur} />);

    const input = screen.getByRole('textbox');
    await user.click(input);
    await user.tab();

    expect(onFieldBlur).toHaveBeenCalledOnce();
  });
});
