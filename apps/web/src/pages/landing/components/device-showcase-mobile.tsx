import { Bell, Home, Layers, Search, User } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

import { useDemoSequence } from '../hooks/use-demo-sequence';
import { T } from './device-showcase-tokens';

// MOBILE SHELL — bottom nav + tab sheet (spring from Layers)
// prettier-ignore
const MOBILE_STEPS = [
  { item: 0, phase: 0 }, { item: 1, phase: 0 }, { item: 2, phase: 0 },
  { item: 2, phase: 1 }, { item: 3, phase: 1 },
  { item: 3, phase: 0 }, { item: 4, phase: 0 }, { item: 0, phase: 0 },
];
// prettier-ignore
const MOBILE_MS = [1500, 1400, 1200, 3800, 2000, 1200, 1600, 1500] as const;

// prettier-ignore
const LIST_ITEMS = [
  { name: 'Saccharomyces cerevisiae', sub: 'Levure · Fermentation', tc: T.accent    },
  { name: 'Candida albicans',         sub: 'Levure · Pathogène',    tc: T.accent    },
  { name: 'Aspergillus niger',        sub: 'Moisissure · Industriel',tc: '#f59e0b'  },
  { name: 'Penicillium chrysog.',     sub: 'Moisissure · Médicinal', tc: '#f59e0b'  },
  { name: 'Agaricus bisporus',        sub: 'Champignon · Comestible',tc: T.emeraldDim},
  { name: 'Amanita phalloides',       sub: 'Champignon · Toxique',   tc: '#f87171'  },
] as const;

// prettier-ignore
const OPEN_TABS = [
  { label: 'Atlas · Mycologie',       tc: T.accent     },
  { label: 'Lab · Inventaire',        tc: T.emeraldDim },
  { label: 'Lab · Messagerie',        tc: '#fbbf24'    },
  { label: 'Atlas · Bactériologie',   tc: T.accent     },
] as const;

export function MobileContent() {
  const reduced = useReducedMotion();
  const stepIdx = useDemoSequence(MOBILE_MS, !reduced);
  const { item: activeItem, phase } = MOBILE_STEPS[stepIdx]!;
  const FS = 'clamp(5px, 0.65vw, 9px)';

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{ background: T.bg, fontSize: FS }}
    >
      {/* Status bar */}
      <div className="flex h-[3.5%] shrink-0 items-center justify-between px-[6%]">
        <span style={{ color: T.fgDim, fontSize: 'clamp(4px, 0.5vw, 7px)' }}>9:41</span>
        <div className="flex items-center gap-[3%]">
          <span style={{ color: T.fgDim, fontSize: 'clamp(4px, 0.5vw, 7px)' }}>▲ 4G</span>
        </div>
      </div>

      {/* Header */}
      <div
        className="flex h-[7%] shrink-0 items-center gap-[3%] px-[5%]"
        style={{ borderBottom: `1px solid ${T.border}` }}
      >
        <div
          className="aspect-square h-[55%] shrink-0 rounded-sm"
          style={{ background: T.accent }}
        />
        <span style={{ color: T.fg, fontWeight: 700 }}>OLS</span>
        <div className="flex-1" />
        <div
          className="flex h-[28px] w-[28px] items-center justify-center rounded-full"
          style={{ background: T.white12 }}
        >
          <User size={10} style={{ color: T.fgDim }} />
        </div>
      </div>

      {/* Search bar */}
      <div className="h-[5.5%] shrink-0 px-[5%] py-[1%]">
        <div
          className="flex h-full items-center gap-[3%] rounded-lg px-[4%]"
          style={{ background: T.white8 }}
        >
          <Search size={9} style={{ color: T.fgDim }} />
          <span style={{ color: T.fgDim }}>Rechercher…</span>
        </div>
      </div>

      {/* Section label */}
      <div className="flex shrink-0 items-center gap-[2%] px-[5%] pb-[1%]">
        <div className="h-[4px] w-[4px] shrink-0 rounded-full" style={{ background: T.accent }} />
        <span
          style={{
            color: T.accentDim,
            fontWeight: 600,
            fontSize: 'clamp(3.5px, 0.45vw, 7px)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}
        >
          Atlas · Mycologie
        </span>
      </div>

      {/* List */}
      <div className="flex flex-1 flex-col overflow-hidden px-[5%]">
        {LIST_ITEMS.map((item, i) => (
          <motion.div
            key={item.name}
            className="relative flex flex-1 items-center gap-[3%] rounded-lg px-[3%]"
            animate={{
              backgroundColor: i === activeItem ? 'rgba(195,192,255,0.09)' : 'transparent',
            }}
            transition={{ duration: 0.15 }}
          >
            <motion.div
              className="pointer-events-none absolute top-0 left-0 h-full w-[2px] rounded-r"
              animate={{ opacity: i === activeItem ? 1 : 0 }}
              transition={{ duration: 0.15 }}
              style={{ background: T.accent }}
            />
            <div
              className="h-[5px] w-[5px] shrink-0 rounded-full"
              style={{ background: item.tc }}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-[5%]">
              <span className="truncate" style={{ color: T.fg, fontStyle: 'italic' }}>
                {item.name}
              </span>
              <span style={{ color: T.fgDim, fontSize: 'clamp(3.5px, 0.45vw, 6.5px)' }}>
                {item.sub}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Bottom nav */}
      <div
        className="flex h-[8%] shrink-0 items-center justify-around px-[2%]"
        style={{ background: T.chrome, borderTop: `1px solid ${T.border}` }}
      >
        {[
          { Icon: Home, label: 'Accueil', active: false, badge: false },
          { Icon: Bell, label: 'Notifs', active: false, badge: true },
          { Icon: Search, label: 'Chercher', active: false, badge: false },
          { Icon: Layers, label: 'Onglets', active: phase === 1, badge: false },
        ].map(({ Icon, label, active, badge }) => (
          <div key={label} className="flex flex-col items-center gap-[3%]">
            <div className="relative">
              <motion.div
                animate={{ color: active ? T.accent : T.fgDim }}
                transition={{ duration: 0.15 }}
              >
                <Icon size={11} />
              </motion.div>
              {badge && (
                <div
                  className="absolute -top-[2px] -right-[3px] h-[5px] w-[5px] rounded-full"
                  style={{ background: '#f87171' }}
                />
              )}
            </div>
            <motion.span
              style={{ fontSize: 'clamp(3px, 0.38vw, 5.5px)' }}
              animate={{ color: active ? T.accent : T.fgDim }}
              transition={{ duration: 0.15 }}
            >
              {label}
            </motion.span>
          </div>
        ))}
      </div>

      {/* Home indicator */}
      <div className="flex shrink-0 justify-center py-[1%]">
        <div className="h-[2px] w-[25%] rounded-full" style={{ background: T.white20 }} />
      </div>

      {/* Phase 1 — Tab sheet (spring from the bottom) */}
      <AnimatePresence>
        {phase === 1 && (
          <>
            <motion.div
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              style={{ background: 'rgba(0,0,0,0.45)', zIndex: 10 }}
            />
            <motion.div
              className="absolute right-0 left-0 flex flex-col overflow-hidden"
              style={{
                bottom: '9%',
                maxHeight: '60%',
                background: T.chrome,
                borderTopLeftRadius: 16,
                borderTopRightRadius: 16,
                borderTop: `1px solid ${T.border}`,
                boxShadow: '0 -8px 32px rgba(0,0,0,0.4)',
                zIndex: 20,
              }}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            >
              {/* Handle bar */}
              <div className="flex justify-center py-[3%]">
                <div className="h-[2px] w-[18%] rounded-full" style={{ background: T.white20 }} />
              </div>
              {/* Header */}
              <div className="flex shrink-0 items-center px-[5%] pb-[2%]">
                <span style={{ color: T.fg, fontWeight: 600 }}>Onglets ouverts</span>
                <div
                  className="ml-[2%] flex h-[5px] w-[5px] items-center justify-center rounded-full"
                  style={{
                    background: T.accentDim,
                    fontSize: 'clamp(3px, 0.35vw, 5px)',
                    color: 'white',
                  }}
                />
                <div
                  className="ml-auto rounded px-[3%] py-[0.5%]"
                  style={{
                    background: T.accentDim,
                    color: T.accent,
                    fontSize: 'clamp(3.5px, 0.4vw, 6px)',
                    fontWeight: 600,
                  }}
                >
                  + Nouveau
                </div>
              </div>
              {/* Tab items */}
              <div className="flex flex-col gap-[2%] overflow-hidden px-[4%] pb-[4%]">
                {OPEN_TABS.map((tab, i) => (
                  <motion.div
                    key={tab.label}
                    className="flex items-center gap-[4%] rounded-xl px-[4%] py-[3%]"
                    style={{
                      background:
                        i === activeItem % OPEN_TABS.length ? `${tab.tc}12` : 'transparent',
                      border: `1px solid ${i === activeItem % OPEN_TABS.length ? tab.tc + '30' : T.white5}`,
                    }}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: i * 0.05 }}
                  >
                    <div
                      className="h-[5px] w-[5px] shrink-0 rounded-full"
                      style={{ background: tab.tc }}
                    />
                    <span style={{ color: T.fg, flex: 1 }}>{tab.label}</span>
                    <span style={{ color: T.fgDim, fontSize: 'clamp(4px, 0.45vw, 7px)' }}>✕</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
