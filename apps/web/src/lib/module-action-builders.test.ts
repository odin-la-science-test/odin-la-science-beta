import { describe, expect, it, vi } from 'vitest';

import {
  createExportAction,
  createNewItemAction,
  createViewModeAction,
} from './module-action-builders';

// AgDR-0111 coverage: the action builders are pure factories used by the
// pre-built layouts. Asserts each builder's static shape plus the toggled
// label/icon/predicate branches and that the supplied callback is wired in.
describe('module-action-builders', () => {
  describe('createViewModeAction', () => {
    it('in table mode offers the "view cards" action and is not active', () => {
      const onToggle = vi.fn();
      const action = createViewModeAction({ viewMode: 'table', onToggle });

      expect(action).toMatchObject({
        id: 'view-mode',
        labelKey: 'common.viewCards',
        icon: 'layout-grid',
        category: 'representation',
        mobile: true,
      });
      expect(action.isActive?.()).toBe(false);
      action.action?.();
      expect(onToggle).toHaveBeenCalledTimes(1);
    });

    it('in cards mode offers the "view table" action and is active', () => {
      const action = createViewModeAction({ viewMode: 'cards', onToggle: vi.fn() });
      expect(action.labelKey).toBe('common.viewTable');
      expect(action.icon).toBe('layout-list');
      expect(action.isActive?.()).toBe(true);
    });
  });

  describe('createExportAction', () => {
    it('is disabled exactly when export is not allowed, and carries a separator', () => {
      const enabled = createExportAction({ onExport: vi.fn(), canExport: true });
      const disabled = createExportAction({ onExport: vi.fn(), canExport: false });

      expect(enabled).toMatchObject({ id: 'export', icon: 'download', separator: true });
      expect(enabled.isDisabled?.()).toBe(false);
      expect(disabled.isDisabled?.()).toBe(true);
    });

    it('wires the export callback', () => {
      const onExport = vi.fn();
      createExportAction({ onExport, canExport: true }).action?.();
      expect(onExport).toHaveBeenCalledTimes(1);
    });
  });

  describe('createNewItemAction', () => {
    it('passes the label through and is the primary create action', () => {
      const onNew = vi.fn();
      const action = createNewItemAction({ labelKey: 'notes.new', onNew });

      expect(action).toMatchObject({
        id: 'new-item',
        labelKey: 'notes.new',
        icon: 'plus',
        category: 'create',
        priority: 'primary',
        mobile: true,
      });
      action.action?.();
      expect(onNew).toHaveBeenCalledTimes(1);
    });
  });
});
