// ─── Theme tokens (Odin Dim) — shared across device showcase components ───
export const T = {
  bg: '#353438',
  surface: '#3a393d',
  chrome: '#434247',
  card: '#3c3b3f',
  border: '#53525a',
  fg: '#e5e1e6',
  fgDim: '#9e9da3',
  accent: '#c3c0ff',
  accentDim: 'rgba(195,192,255,0.25)',
  accentGhost: 'rgba(195,192,255,0.10)',
  emerald: '#3eba8a',
  emeraldDim: 'rgba(62,186,138,0.25)',
  amber: '#d4a04a',
  amberDim: 'rgba(212,160,74,0.25)',
  white5: 'rgba(255,255,255,0.05)',
  white8: 'rgba(255,255,255,0.08)',
  white12: 'rgba(255,255,255,0.12)',
  white20: 'rgba(255,255,255,0.20)',
} as const;

export const CYCLE_MS = 5000;
export const LAYOUTS = ['ide', 'classic', 'mobile'] as const;
export type LayoutMode = (typeof LAYOUTS)[number];
