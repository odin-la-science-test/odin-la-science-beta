import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ProjectDeleteButton } from './project-delete-button';

describe('ProjectDeleteButton', () => {
  it('calls onDelete when clicked', () => {
    const onDelete = vi.fn();
    render(<ProjectDeleteButton onDelete={onDelete} />);

    fireEvent.click(screen.getByRole('button'));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('is disabled while the deletion is pending', () => {
    render(<ProjectDeleteButton onDelete={vi.fn()} disabled />);
    expect(screen.getByRole('button')).toBeDisabled();
  });
});
