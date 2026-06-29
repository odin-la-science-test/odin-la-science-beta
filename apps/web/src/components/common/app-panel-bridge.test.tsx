import { beforeEach, describe, expect, it } from 'vitest';

import { usePanelRegistryStore } from '@/stores/panel-registry-store';

import { getPanelTitleKey } from './app-panel-bridge';

describe('getPanelTitleKey', () => {
  beforeEach(() => {
    usePanelRegistryStore.setState({ panels: {} });
  });

  it('returns the registered panel label when the panel is registered', () => {
    usePanelRegistryStore.setState({
      panels: {
        'my-panel': {
          id: 'my-panel',
          label: 'Mon panneau',
          icon: 'file',
          category: 'app',
          zone: 'activity-panel',
        },
      },
    });
    expect(getPanelTitleKey('my-panel')).toBe('Mon panneau');
  });

  it('falls back to the object-safe leaf <id>.title for an unregistered panel (#459 guest crash)', () => {
    // Regression for #459: a bare panelId is an i18n NAMESPACE, and t(namespace)
    // returns the whole object → "Objects are not valid as a React child" (it is
    // rendered as a JSX child in global-sidebar-content). A guest's persisted
    // sidebar layout can reference the guestAccess-gated, hence unregistered,
    // support panel — the fallback must be a LEAF key so t() yields a string.
    expect(getPanelTitleKey('support')).toBe('support.title');
    expect(getPanelTitleKey('notes')).toBe('notes.title');
  });
});
