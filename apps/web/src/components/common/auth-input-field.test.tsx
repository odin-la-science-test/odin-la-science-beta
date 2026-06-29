import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { AuthInputField } from './auth-input-field';

const baseRegister = {
  name: 'field',
  ref: () => {},
  onChange: async () => {},
  onBlur: async () => {},
};

describe('AuthInputField', () => {
  it('displays the label and input', () => {
    render(
      <AuthInputField id="email" label="Adresse email" register={baseRegister} type="email" />,
    );

    expect(screen.getByLabelText('Adresse email')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('displays the error message when error is provided', () => {
    render(
      <AuthInputField
        id="email"
        label="Adresse email"
        register={baseRegister}
        type="email"
        error="Email invalide"
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Email invalide');
  });

  it('aria-invalid is true when an error is present', () => {
    render(
      <AuthInputField
        id="email"
        label="Adresse email"
        register={baseRegister}
        type="email"
        error="Champ requis"
      />,
    );

    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  });

  it('aria-invalid is false when there is no error', () => {
    render(
      <AuthInputField id="email" label="Adresse email" register={baseRegister} type="email" />,
    );

    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'false');
  });

  it('password field: toggles visibility on eye button click', async () => {
    const user = userEvent.setup();

    render(
      <AuthInputField id="pwd" label="Mot de passe" register={baseRegister} type="password" />,
    );

    const input = screen.getByLabelText('Mot de passe');
    expect(input).toHaveAttribute('type', 'password');

    const toggleBtn = screen.getByRole('button');
    await user.click(toggleBtn);
    expect(input).toHaveAttribute('type', 'text');

    await user.click(toggleBtn);
    expect(input).toHaveAttribute('type', 'password');
  });
});
