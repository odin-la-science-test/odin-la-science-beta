import type { PanelZone } from '@/stores/panel-registry-store';

/** Narrows an unknown drop-zone identifier to a {@link PanelZone}, or `undefined` if it isn't one. */
export function asPanelZone(value: unknown): PanelZone | undefined {
  return value === 'activity-panel' || value === 'primary' || value === 'secondary'
    ? value
    : undefined;
}
