import { Layout, Monitor, Smartphone } from 'lucide-react';
import { motion } from 'motion/react';

import { type LayoutMode, LAYOUTS, T } from './device-showcase-tokens';

// ═══════════════════════════════════════════════════════════════════════════
// DEVICE FRAMES — Browser chrome and phone bezels
// ═══════════════════════════════════════════════════════════════════════════

export function DesktopFrame({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div
      className="relative w-full overflow-hidden rounded-xl"
      style={{ border: `1.5px solid ${T.border}` }}
    >
      {/* Browser chrome */}
      <div
        className="flex items-center gap-2 px-[2%] py-1.5"
        style={{ background: '#1e1e22', borderBottom: `1px solid ${T.border}` }}
      >
        <div className="flex gap-1">
          <div className="rounded-sm" style={{ width: 7, height: 7, background: T.white12 }} />
          <div className="rounded-sm" style={{ width: 7, height: 7, background: T.white8 }} />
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
              odinlascience.fr
            </span>
          </div>
        </div>
      </div>
      <div className="aspect-[16/9]">{children}</div>
    </div>
  );
}

export function PhoneFrame({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div
      className="relative overflow-hidden rounded-[20px]"
      style={{ width: '100%', border: `2px solid ${T.border}`, background: '#0a0a0c' }}
    >
      <div
        className="absolute top-1.5 left-1/2 z-10 -translate-x-1/2 rounded-full"
        style={{ width: 32, height: 6, background: '#0a0a0c' }}
      />
      <div className="aspect-[9/18] overflow-hidden rounded-[18px]">{children}</div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// LAYOUT INDICATOR + PROGRESS BAR
// ═══════════════════════════════════════════════════════════════════════════

const LAYOUT_META: Record<LayoutMode, { icon: typeof Monitor; label: string }> = {
  ide: { icon: Monitor, label: 'IDE' },
  classic: { icon: Layout, label: 'Classique' },
  mobile: { icon: Smartphone, label: 'Mobile' },
};

export function LayoutIndicator({
  active,
  onSelect,
}: Readonly<{
  active: LayoutMode;
  onSelect: (m: LayoutMode) => void;
}>) {
  return (
    <div className="mt-3 flex items-center justify-center gap-1">
      {LAYOUTS.map((mode) => {
        const { icon: Icon, label } = LAYOUT_META[mode];
        const isActive = mode === active;
        return (
          <button
            key={mode}
            onClick={() => onSelect(mode)}
            aria-label={label}
            aria-pressed={isActive}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors duration-300 ${
              isActive ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            <Icon size={12} strokeWidth={1.5} />
            <span className="hidden sm:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function CycleProgress({
  active,
  duration,
}: Readonly<{ active: LayoutMode; duration: number }>) {
  return (
    <div className="mt-2 flex gap-1.5 px-6">
      {LAYOUTS.map((mode) => (
        <div
          key={mode}
          className="h-0.5 flex-1 overflow-hidden rounded-full"
          style={{ background: T.white8 }}
        >
          {mode === active && (
            <motion.div
              className="h-full rounded-full"
              style={{ background: T.accent }}
              initial={{ width: '0%' }}
              animate={{ width: '100%' }}
              transition={{ duration: duration / 1000, ease: 'linear' }}
              key={`${mode}-${active}`}
            />
          )}
          {mode !== active && LAYOUTS.indexOf(mode) < LAYOUTS.indexOf(active) && (
            <div
              className="h-full w-full rounded-full"
              style={{ background: T.accent, opacity: 0.4 }}
            />
          )}
        </div>
      ))}
    </div>
  );
}
