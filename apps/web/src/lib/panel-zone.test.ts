import { describe, expect, it } from 'vitest';

import { deriveZoneFromKind } from './panel-zone';

describe('deriveZoneFromKind (AgDR-LOCAL-0026 item 8)', () => {
  it('routes navigation and filters to the leading Primary Side Bar', () => {
    expect(deriveZoneFromKind('navigation')).toBe('primary');
    expect(deriveZoneFromKind('filter')).toBe('primary');
  });

  it('routes the inspector (selected-item detail) to the trailing Secondary Side Bar', () => {
    expect(deriveZoneFromKind('inspector')).toBe('secondary');
  });
});
