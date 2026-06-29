import { render } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { describe, expect, it } from 'vitest';

import { AuthInputField } from '@/components/common/auth-input-field';

expect.extend(toHaveNoViolations);

describe('WCAG accessibility (axe-core)', () => {
  it('AuthInputField without error must not have a11y violations', async () => {
    const { container } = render(
      <AuthInputField
        id="test-email"
        label="Adresse email"
        register={{
          name: 'email',
          ref: () => {},
          onChange: async () => {},
          onBlur: async () => {},
        }}
        type="email"
        placeholder="exemple@ols.fr"
        autoComplete="email"
      />,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('AuthInputField with error exposes an accessible aria message', async () => {
    const { container } = render(
      <AuthInputField
        id="test-email-error"
        label="Adresse email"
        register={{
          name: 'email',
          ref: () => {},
          onChange: async () => {},
          onBlur: async () => {},
        }}
        type="email"
        error="Email invalide"
      />,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
