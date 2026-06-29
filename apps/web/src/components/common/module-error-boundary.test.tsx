import React from 'react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/test/test-utils';

import { ModuleErrorBoundary } from './module-error-boundary';

vi.mock('@/lib/module-registry', () => ({
  registry: {
    getById: vi.fn(() => null),
    getAll: vi.fn(() => []),
    getByRoute: vi.fn(),
    getBySegment: vi.fn(),
    getSections: vi.fn(() => []),
    getSearchProviders: vi.fn(() => []),
  },
}));

vi.mock('@/lib/logger', () => ({
  logger: {
    error: vi.fn(),
    warn: vi.fn(),
    info: vi.fn(),
    debug: vi.fn(),
    tagged: vi.fn(() => ({ error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() })),
  },
}));

function ThrowingChild(): React.ReactElement {
  throw new Error('Crash de test');
}

describe('ModuleErrorBoundary', () => {
  it('renders children when there is no error', () => {
    renderWithProviders(
      <ModuleErrorBoundary moduleId="test-module">
        <p>Contenu normal</p>
      </ModuleErrorBoundary>,
    );

    expect(screen.getByText('Contenu normal')).toBeInTheDocument();
  });

  it('displays the fallback UI when a child throws an error', () => {
    // Suppress React error logs in the console during this test
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    renderWithProviders(
      <ModuleErrorBoundary moduleId="test-module">
        <ThrowingChild />
      </ModuleErrorBoundary>,
    );

    expect(screen.getByRole('button')).toBeInTheDocument();
    consoleError.mockRestore();
  });

  it('the reset button restores children after an error', async () => {
    const user = userEvent.setup();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    let shouldThrow = true;

    function ConditionalChild(): React.ReactElement {
      if (shouldThrow) throw new Error('Crash');
      return <p>Recupere</p>;
    }

    const { rerender } = renderWithProviders(
      <ModuleErrorBoundary moduleId="test-module">
        <ConditionalChild />
      </ModuleErrorBoundary>,
    );

    // The fallback is displayed
    expect(screen.getByRole('button')).toBeInTheDocument();

    // Prevent the next render from crashing
    shouldThrow = false;

    await user.click(screen.getByRole('button'));

    rerender(
      <ModuleErrorBoundary moduleId="test-module">
        <ConditionalChild />
      </ModuleErrorBoundary>,
    );

    expect(screen.getByText('Recupere')).toBeInTheDocument();
    consoleError.mockRestore();
  });
});
