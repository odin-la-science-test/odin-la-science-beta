import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Input } from '@/components/ui';

import { SidebarFormField } from './sidebar-form-components';

// WCAG 2.2 SC 3.3.1 (Error Identification) + 4.1.3 (Status Messages) — #745.
// The shared form field wires the visible error text to the control once, so
// every editor that uses it inherits the association.
describe('SidebarFormField — error a11y wiring (#745)', () => {
  it('does not set aria-invalid / aria-describedby when there is no error', () => {
    render(
      <SidebarFormField label="Email">
        <Input placeholder="email" />
      </SidebarFormField>,
    );

    const input = screen.getByPlaceholderText('email');
    expect(input).not.toHaveAttribute('aria-invalid', 'true');
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('wires aria-invalid + aria-describedby to the control and exposes a live-region error on error', () => {
    render(
      <SidebarFormField label="Email" error="Adresse email invalide">
        <Input placeholder="email" />
      </SidebarFormField>,
    );

    const input = screen.getByPlaceholderText('email');
    const alert = screen.getByRole('alert');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(alert).toHaveTextContent('Adresse email invalide');
    expect(alert).toHaveAttribute('id');
    // aria-describedby points at the error node's id.
    expect(input).toHaveAttribute('aria-describedby', alert.getAttribute('id'));
  });

  it('leaves multi-child fields untouched (no single control to target)', () => {
    render(
      <SidebarFormField label="Email" error="boom">
        <Input placeholder="a" />
        <Input placeholder="b" />
      </SidebarFormField>,
    );

    // The error still renders as a live region, but no control is cloned.
    expect(screen.getByRole('alert')).toHaveTextContent('boom');
    expect(screen.getByPlaceholderText('a')).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByPlaceholderText('b')).not.toHaveAttribute('aria-invalid', 'true');
  });
});
