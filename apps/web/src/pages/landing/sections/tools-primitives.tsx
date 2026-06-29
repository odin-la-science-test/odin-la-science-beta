import { T } from './tools-theme';

/* ─── Browser chrome wrapper ─── */
export function BrowserFrame({
  children,
  url,
}: Readonly<{ children: React.ReactNode; url: string }>) {
  return (
    <div
      className="mx-auto w-full max-w-lg overflow-hidden rounded-xl lg:max-w-none"
      style={{ border: `1.5px solid ${T.border}`, background: T.bg }}
    >
      <div
        className="flex items-center gap-2 px-3 py-1.5"
        style={{ background: '#1e1e22', borderBottom: `1px solid ${T.border}` }}
      >
        <div className="flex gap-1">
          <div className="rounded-sm" style={{ width: 7, height: 7, background: T.white15 }} />
          <div className="rounded-sm" style={{ width: 7, height: 7, background: T.white10 }} />
          <div className="rounded-sm" style={{ width: 7, height: 7, background: T.white10 }} />
        </div>
        <div className="flex flex-1 justify-center">
          <div
            className="flex items-center gap-1.5 rounded px-3 py-0.5"
            style={{ background: T.white8 }}
          >
            <div
              className="rounded-full"
              style={{ width: 5, height: 5, background: T.accentDim }}
            />
            <span className="font-mono text-[clamp(5px,0.8vw,8px)]" style={{ color: T.fgDim }}>
              {url}
            </span>
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}

/* ─── Tiny badge component ─── */
export function MockBadge({
  label,
  color,
}: Readonly<{ label: string; color: { bg: string; fg: string } }>) {
  return (
    <span
      className="rounded px-1 py-[1px] text-[clamp(4px,0.55vw,6px)] font-semibold whitespace-nowrap"
      style={{ backgroundColor: color.bg, color: color.fg }}
    >
      {label}
    </span>
  );
}

const BOOL_COLOR: Record<string, string> = {
  '+': '#4ade8080',
  '?': T.fgMuted,
};

export function BoolCell({ v }: Readonly<{ v: '+' | '−' | '?' }>) {
  const color = BOOL_COLOR[v] ?? T.white20;
  return (
    <span className="block text-center" style={{ color }}>
      {v}
    </span>
  );
}
