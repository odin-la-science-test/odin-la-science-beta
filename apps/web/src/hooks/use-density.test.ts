import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { Density } from '@/stores';

import { useDensity } from './use-density';

// useThemeStore is mocked to a plain selector over a controllable density.
let mockDensity: Density = 'normal';
vi.mock('@/stores', () => ({
  useThemeStore: (selector: (s: { density: Density }) => unknown) =>
    selector({ density: mockDensity }),
}));

function densityOf(d: Density) {
  mockDensity = d;
  return renderHook(() => useDensity()).result.current;
}

// AgDR-0111 coverage: useDensity maps the active density to its Tailwind class
// set. Asserts the selection + that each preset is complete and ordered.
describe('useDensity', () => {
  it('returns the class set matching the active density', () => {
    (['compact', 'normal', 'comfortable'] as const).forEach((d) => {
      expect(densityOf(d).density).toBe(d);
    });
  });

  it('compact is the tightest, comfortable the roomiest (representative tokens)', () => {
    expect(densityOf('compact').headerHeight).toBe('h-9');
    expect(densityOf('normal').headerHeight).toBe('h-16');
    expect(densityOf('comfortable').headerHeight).toBe('h-20');

    expect(densityOf('compact').headerButtonSize).toBe('xs');
    expect(densityOf('normal').headerButtonSize).toBe('sm');
    expect(densityOf('comfortable').headerButtonSize).toBe('default');
  });

  it('every density preset populates all class tokens (no empty strings)', () => {
    (['compact', 'normal', 'comfortable'] as const).forEach((d) => {
      Object.values(densityOf(d)).forEach((token) => {
        expect(typeof token).toBe('string');
        expect(token.length).toBeGreaterThan(0);
      });
    });
  });
});
