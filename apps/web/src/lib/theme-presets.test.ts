import { afterEach, describe, expect, it } from 'vitest';

import {
  applyPresetColors,
  getCurrentFamily,
  getFamilies,
  getFamily,
  getFamilyPreset,
  getPreset,
  THEME_FAMILIES,
  THEME_PRESETS,
  type ThemeMode,
  type ThemePresetId,
} from './theme-presets';

// AgDR-0111 coverage: theme-presets is the source of truth for the 10 theme
// families × 4 modes. Covers the catalogue invariants, the lookup helpers
// (with their fallbacks) and the data-theme application side effect.

const MODES: ThemeMode[] = ['dark', 'dim', 'light', 'onyx'];

describe('theme-presets catalogue', () => {
  it('has 4 modes for each of the 10 families (40 presets, unique ids)', () => {
    expect(THEME_FAMILIES).toHaveLength(10);
    expect(THEME_PRESETS).toHaveLength(40);
    expect(new Set(THEME_PRESETS.map((p) => p.id)).size).toBe(40);
  });

  it('every preset references a known family and every family has all 4 modes', () => {
    const familyIds = new Set(THEME_FAMILIES.map((f) => f.id));
    for (const preset of THEME_PRESETS) {
      expect(familyIds.has(preset.familyId)).toBe(true);
    }
    for (const family of THEME_FAMILIES) {
      const modes = THEME_PRESETS.filter((p) => p.familyId === family.id).map((p) => p.mode);
      expect(new Set(modes)).toEqual(new Set(MODES));
    }
  });
});

describe('getPreset / getFamily lookups', () => {
  it('returns the matching preset, falling back to odin-dark for an unknown id', () => {
    expect(getPreset('jade-light').familyId).toBe('jade');
    expect(getPreset('mystery-theme' as ThemePresetId).id).toBe('odin-dark');
  });

  it('returns the matching family, falling back to the first (odin) for an unknown id', () => {
    expect(getFamily('ocean').id).toBe('ocean');
    expect(getFamily('not-a-family').id).toBe('odin');
  });

  it('getFamilies exposes the full family list', () => {
    expect(getFamilies()).toBe(THEME_FAMILIES);
  });
});

describe('getFamilyPreset', () => {
  it('returns the exact family+mode preset when it exists', () => {
    const p = getFamilyPreset('rose', 'onyx');
    expect(p.id).toBe('rose-onyx');
  });

  it('falls back to the dark preset of the family when the mode is missing', () => {
    // every family currently has all modes, so force the miss with a bogus mode
    const p = getFamilyPreset('forest', 'sepia' as ThemeMode);
    expect(p.id).toBe('forest-dark');
  });

  it('falls back to odin-dark when the family is unknown', () => {
    expect(getFamilyPreset('ghost', 'dark').id).toBe('odin-dark');
  });
});

describe('getCurrentFamily', () => {
  it('resolves a preset id back to its family', () => {
    expect(getCurrentFamily('amber-light').id).toBe('amber');
    // unknown preset → odin-dark → odin family
    expect(getCurrentFamily('nope' as ThemePresetId).id).toBe('odin');
  });
});

describe('applyPresetColors', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('style');
  });

  it('sets data-theme to the preset id for a non-default theme', () => {
    applyPresetColors(getPreset('jade-onyx'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('jade-onyx');
  });

  it('removes data-theme for the odin-dim default theme', () => {
    document.documentElement.setAttribute('data-theme', 'leftover');
    applyPresetColors(getPreset('odin-dim'));
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('clears stale inline color overrides on apply', () => {
    document.documentElement.style.setProperty('--color-primary', '#ff0000');
    expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe('#ff0000');

    applyPresetColors(getPreset('ocean-dark'));
    expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe('');
  });
});
