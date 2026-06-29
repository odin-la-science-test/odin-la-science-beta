// ─── Theme tokens (Odin Dim) — shared across tools section mockups ───
export const T = {
  bg: '#353438',
  surface: '#3a393d',
  chrome: '#434247',
  card: '#3c3b3f',
  border: '#53525a',
  fg: '#e5e1e6',
  fgDim: '#acaab4',
  fgMuted: '#78777e',
  accent: '#c3c0ff',
  accentDim: 'rgba(195,192,255,0.25)',
  munin: '#8b5cf6',
  hugin: '#3eba8a',
  white3: 'rgba(255,255,255,0.03)',
  white5: 'rgba(255,255,255,0.05)',
  white6: 'rgba(255,255,255,0.06)',
  white8: 'rgba(255,255,255,0.08)',
  white10: 'rgba(255,255,255,0.10)',
  white15: 'rgba(255,255,255,0.15)',
  white20: 'rgba(255,255,255,0.20)',
  white30: 'rgba(255,255,255,0.30)',
  white50: 'rgba(255,255,255,0.50)',
  white70: 'rgba(255,255,255,0.70)',
} as const;

// Badge colors matching real app
export const BADGE = {
  purple: { bg: 'rgba(167,139,250,0.15)', fg: '#a78bfa' },
  teal: { bg: 'rgba(45,212,191,0.15)', fg: '#2dd4bf' },
  sky: { bg: 'rgba(56,189,248,0.15)', fg: '#38bdf8' },
  red: { bg: 'rgba(248,113,113,0.15)', fg: '#f87171' },
  green: { bg: 'rgba(74,222,128,0.15)', fg: '#4ade80' },
  gray: { bg: 'rgba(148,163,184,0.12)', fg: '#94a3b8' },
} as const;
