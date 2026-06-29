import { describe, expect, it, vi } from 'vitest';

import {
  getAccentForPath,
  getPlatformId,
  HUGIN_PRIMARY,
  isSystemRoute,
  MUNIN_PRIMARY,
  PLATFORMS,
} from './accent-colors';

// The background components are only stored as references in PLATFORMS; stub
// them so the test doesn't pull the real component tree into the module graph.
vi.mock('@/components/common/backgrounds', () => ({
  DotsBackground: () => null,
  GridsBackground: () => null,
}));

// AgDR-0111 coverage: accent-colors is the single source of truth for platform
// identity. Asserts the platform map and the route→accent / system-route logic
// (including the '/' exact-only guard).
describe('accent-colors', () => {
  describe('PLATFORMS map', () => {
    it('maps munin→violet and hugin→emerald with a background component each', () => {
      expect(PLATFORMS.munin.accent).toBe(MUNIN_PRIMARY);
      expect(PLATFORMS.hugin.accent).toBe(HUGIN_PRIMARY);
      expect(typeof PLATFORMS.munin.Background).toBe('function');
      expect(typeof PLATFORMS.hugin.Background).toBe('function');
    });
  });

  describe('getPlatformId', () => {
    it('maps module platform → platform id, null for system', () => {
      expect(getPlatformId('atlas')).toBe('munin');
      expect(getPlatformId('lab')).toBe('hugin');
      expect(getPlatformId('system')).toBeNull();
    });
  });

  describe('getAccentForPath', () => {
    it('returns the platform accent under /lab and /atlas', () => {
      expect(getAccentForPath('/lab/notes')).toBe(HUGIN_PRIMARY);
      expect(getAccentForPath('/atlas/bacteriology')).toBe(MUNIN_PRIMARY);
    });

    it('returns null for system and unknown routes', () => {
      expect(getAccentForPath('/settings')).toBeNull();
      expect(getAccentForPath('/some/unknown/path')).toBeNull();
    });
  });

  describe('isSystemRoute', () => {
    it('matches system routes exactly or as a path prefix', () => {
      expect(isSystemRoute('/settings')).toBe(true);
      expect(isSystemRoute('/settings/appearance')).toBe(true);
      expect(isSystemRoute('/profile')).toBe(true);
    });

    it("matches '/' only exactly, never as a prefix of other routes", () => {
      expect(isSystemRoute('/')).toBe(true);
      // the route !== '/' guard means '/' must not swallow every path
      expect(isSystemRoute('/lab/notes')).toBe(false);
    });

    it('does not match a route that merely shares a prefix substring', () => {
      expect(isSystemRoute('/settingsX')).toBe(false);
    });
  });
});
