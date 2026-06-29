import { MemoryRouter, Route, Routes } from 'react-router';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ProtectedRoute } from '@/components/common/protected-route';

vi.mock('@/stores', () => {
  let _isAuthenticated = false;
  const store = (fn: (s: { isAuthenticated: boolean; user: null }) => unknown) =>
    fn({ isAuthenticated: _isAuthenticated, user: null });
  store.persist = {
    hasHydrated: () => true,
    onFinishHydration: () => () => {},
  };
  store.__setAuth = (v: boolean) => {
    _isAuthenticated = v;
  };
  return { useAuthStore: store };
});

// Helper to reset auth state between tests
import * as storesMock from '@/stores';

function setAuthenticated(value: boolean) {
  const store: unknown = storesMock.useAuthStore;
  if (
    typeof store === 'function' &&
    '__setAuth' in store &&
    typeof store.__setAuth === 'function'
  ) {
    store.__setAuth(value);
  }
}

function renderRoute(isAuthenticated: boolean) {
  setAuthenticated(isAuthenticated);
  return render(
    <MemoryRouter initialEntries={['/protected']}>
      <Routes>
        <Route
          path="/protected"
          element={
            <ProtectedRoute>
              <div>Contenu protege</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<div>Page login</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  it('redirects to /login when not authenticated', () => {
    renderRoute(false);
    expect(screen.getByText('Page login')).toBeInTheDocument();
    expect(screen.queryByText('Contenu protege')).not.toBeInTheDocument();
  });

  it('renders children when authenticated', () => {
    renderRoute(true);
    expect(screen.getByText('Contenu protege')).toBeInTheDocument();
    expect(screen.queryByText('Page login')).not.toBeInTheDocument();
  });
});
