import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

import { CalculatorInput, CalculatorResult, SolveForPicker } from './calculator-primitives';

describe('SolveForPicker', () => {
  const options = [
    { key: 'a', label: 'A' },
    { key: 'b', label: 'B' },
  ] as const;

  it('marks the selected option active and the others inactive', () => {
    render(<SolveForPicker options={options} value="a" onChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'A' })).toHaveClass('chip-active');
    expect(screen.getByRole('button', { name: 'B' })).toHaveClass('chip-inactive');
  });

  it('calls onChange with the option key when clicked', () => {
    const onChange = vi.fn();
    render(<SolveForPicker options={options} value="a" onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'B' }));
    expect(onChange).toHaveBeenCalledWith('b');
  });
});

describe('CalculatorInput', () => {
  it('is enabled and uses the placeholder when it is not the target', () => {
    render(<CalculatorInput label="Absorbance" value="0.5" onChange={vi.fn()} placeholder="0" />);
    const input = screen.getByDisplayValue('0.5');
    expect(input).not.toBeDisabled();
    expect(input).toHaveAttribute('placeholder', '0');
  });

  it('is disabled and shows the calculated placeholder when it is the target', () => {
    render(<CalculatorInput label="Result" value="" onChange={vi.fn()} isTarget />);
    const input = screen.getByPlaceholderText('biotools.common.calculated');
    expect(input).toBeDisabled();
  });
});

describe('CalculatorResult', () => {
  it('renders the result label and the children expression', () => {
    render(<CalculatorResult>pH = 7.0</CalculatorResult>);

    expect(screen.getByText('biotools.common.result')).toBeInTheDocument();
    expect(screen.getByText('pH = 7.0')).toBeInTheDocument();
  });
});
