import { Bell, ChevronRight, Settings } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

import { useDemoSequence } from '../hooks/use-demo-sequence';
import { T } from './device-showcase-tokens';

// CLASSIC SHELL — ATLAS/LAB sidebar + species list + notifications panel (spring)
// prettier-ignore
const CLASSIC_STEPS = [{item:0,phase:0},{item:1,phase:0},{item:2,phase:0},{item:2,phase:1},{item:3,phase:1},{item:3,phase:0},{item:4,phase:0},{item:0,phase:0}];
// prettier-ignore
const CLASSIC_MS = [1800,1600,1400,3800,2500,1200,1800,1500] as const;

const ATLAS_ITEMS = ['Mycologie', 'Bactériologie', 'Virologie'] as const;
const LAB_ITEMS = ['Inventaire', 'Messagerie', 'Protocoles'] as const;

// prettier-ignore
const LIST_ITEMS = [
  { name: 'Saccharomyces cerevisiae', type: 'Levure',     tc: T.accent    },
  { name: 'Candida albicans',         type: 'Levure',     tc: T.accent    },
  { name: 'Aspergillus niger',        type: 'Moisissure', tc: '#f59e0b'   },
  { name: 'Penicillium chrysogenum',  type: 'Moisissure', tc: '#f59e0b'   },
  { name: 'Agaricus bisporus',        type: 'Champignon', tc: T.emeraldDim },
  { name: 'Amanita phalloides',       type: 'Champignon', tc: '#f87171'   },
] as const;

// prettier-ignore
const NOTIFS = [
  { text: 'Inventaire mis à jour — 3 articles en stock bas', sub: 'il y a 2 min',  tc: T.accent,     read: false },
  { text: 'Protocole Extraction ADN v3 disponible',          sub: 'il y a 15 min', tc: T.emeraldDim, read: false },
  { text: 'Rapport hebdomadaire généré',                     sub: 'hier',          tc: T.white12,    read: true  },
  { text: 'Alerte stock — Éthanol 95% épuisé',               sub: 'hier',          tc: '#fbbf24',    read: true  },
] as const;

export function ClassicContent() {
  const reduced = useReducedMotion();
  const stepIdx = useDemoSequence(CLASSIC_MS, !reduced);
  const { item: activeItem, phase } = CLASSIC_STEPS[stepIdx]!;
  const FS = 'clamp(4.5px, 0.55vw, 8px)';

  return (
    <div className="flex h-full w-full" style={{ background: T.bg, fontSize: FS }}>
      {/* Sidebar */}
      <div
        className="flex w-[20%] shrink-0 flex-col px-[4%] py-[4%]"
        style={{ background: T.surface, borderRight: `1px solid ${T.border}` }}
      >
        {/* Logo + app name */}
        <div className="mb-[6%] flex items-center gap-[8%]">
          <div
            className="aspect-square w-[18%] shrink-0 rounded-sm"
            style={{ background: T.accent }}
          />
          <span style={{ color: T.fg, fontWeight: 700 }}>OLS</span>
        </div>

        {/* ATLAS section */}
        <div
          className="mb-[2%]"
          style={{
            color: T.accentDim,
            fontWeight: 700,
            letterSpacing: '0.08em',
            fontSize: 'clamp(3.5px, 0.4vw, 6px)',
            textTransform: 'uppercase',
          }}
        >
          Atlas
        </div>
        <div className="mb-[5%] flex flex-col gap-[2%]">
          {ATLAS_ITEMS.map((name, i) => (
            <div
              key={name}
              className="flex items-center gap-[5%] rounded-sm px-[4%] py-[2%]"
              style={{
                background: i === 0 ? T.accentGhost : 'transparent',
                color: i === 0 ? T.accent : T.fgDim,
                fontWeight: i === 0 ? 500 : 400,
              }}
            >
              <div
                className="h-[3px] w-[3px] shrink-0 rounded-full"
                style={{ background: i === 0 ? T.accent : T.white8 }}
              />
              {name}
            </div>
          ))}
        </div>

        {/* LAB section */}
        <div
          className="mb-[2%]"
          style={{
            color: T.emeraldDim,
            fontWeight: 700,
            letterSpacing: '0.08em',
            fontSize: 'clamp(3.5px, 0.4vw, 6px)',
            textTransform: 'uppercase',
          }}
        >
          Lab
        </div>
        <div className="flex flex-col gap-[2%]">
          {LAB_ITEMS.map((name) => (
            <div
              key={name}
              className="flex items-center gap-[5%] px-[4%] py-[2%]"
              style={{ color: T.fgDim }}
            >
              <div
                className="h-[3px] w-[3px] shrink-0 rounded-full"
                style={{ background: T.emeraldDim }}
              />
              {name}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          className="mt-auto flex items-center justify-between pt-[4%]"
          style={{ borderTop: `1px solid ${T.border}` }}
        >
          <motion.div
            animate={{ color: phase === 1 ? T.accent : T.fgDim }}
            transition={{ duration: 0.2 }}
          >
            <Bell size={10} />
          </motion.div>
          <div style={{ color: T.fgDim }}>
            <Settings size={10} />
          </div>
          <div
            className="flex h-[12px] w-[12px] items-center justify-center rounded-full"
            style={{ background: T.white12 }}
          >
            <span style={{ color: T.fgDim, fontSize: 'clamp(3px, 0.35vw, 5px)', fontWeight: 700 }}>
              G
            </span>
          </div>
        </div>
      </div>

      {/* Main */}
      <div className="relative flex min-w-0 flex-1 flex-col p-[2%]">
        {/* Nav bar */}
        <div
          className="mb-[1.5%] flex h-[8%] shrink-0 items-center gap-[2%] rounded-lg px-[2.5%]"
          style={{ background: T.chrome, border: `1px solid ${T.border}` }}
        >
          <div className="flex items-center gap-[2%]">
            <span style={{ color: T.fgDim }}>‹</span>
            <span style={{ color: T.fgDim }}>›</span>
          </div>
          <span style={{ color: T.fgDim }}>Atlas</span>
          <ChevronRight size={7} style={{ color: T.fgDim }} />
          <span style={{ color: T.fg, fontWeight: 600 }}>Mycologie</span>
          <div className="flex-1" />
          <motion.div
            className="h-[10px] w-[1.5px] rounded"
            animate={{ opacity: [1, 1, 0, 0] }}
            transition={{
              repeat: Infinity,
              duration: 1,
              ease: 'linear',
              times: [0, 0.45, 0.5, 0.95],
            }}
            style={{ background: T.fgDim }}
          />
        </div>

        {/* Content + overlay */}
        <div
          className="relative flex-1 overflow-hidden rounded-xl"
          style={{ background: T.card, border: `1px solid ${T.border}` }}
        >
          {/* List */}
          <div className="flex h-full flex-col">
            <div
              className="flex h-[9%] shrink-0 items-center gap-[2%] px-[3%]"
              style={{ borderBottom: `1px solid ${T.border}` }}
            >
              <span style={{ color: T.fg, fontWeight: 600 }}>Mycologie</span>
              <span style={{ color: T.fgDim }}>· {LIST_ITEMS.length} espèces</span>
              <div className="flex-1" />
              <div
                className="rounded px-[2%] py-[0.5%]"
                style={{
                  background: T.accentDim,
                  color: T.accent,
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                }}
              >
                + Ajouter
              </div>
            </div>
            <div className="flex flex-1 flex-col overflow-hidden">
              {LIST_ITEMS.map((item, i) => {
                const stripeBg = i % 2 === 0 ? T.white5 : 'transparent';
                const rowBg = i === activeItem ? 'rgba(195,192,255,0.09)' : stripeBg;
                return (
                  <motion.div
                    key={item.name}
                    className="relative flex flex-1 items-center gap-[2%] px-[3%]"
                    style={{ borderBottom: `1px solid ${T.white5}` }}
                    animate={{ backgroundColor: rowBg }}
                    transition={{ duration: 0.15 }}
                  >
                    <motion.div
                      className="pointer-events-none absolute top-0 left-0 h-full w-[2px]"
                      animate={{ opacity: i === activeItem ? 1 : 0 }}
                      transition={{ duration: 0.15 }}
                      style={{ background: T.accent }}
                    />
                    <div
                      className="h-[5px] w-[5px] shrink-0 rounded-full"
                      style={{ background: item.tc }}
                    />
                    <span
                      className="truncate"
                      style={{ color: T.fg, fontStyle: 'italic', flex: 1 }}
                    >
                      {item.name}
                    </span>
                    <span style={{ color: T.fgDim, flexShrink: 0 }}>{item.type}</span>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Phase 1 — notifications panel (spring from the right) */}
          <AnimatePresence>
            {phase === 1 && (
              <>
                <motion.div
                  className="absolute inset-0"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  style={{ background: 'rgba(0,0,0,0.25)' }}
                />
                <motion.div
                  className="absolute top-0 right-0 bottom-0 flex flex-col overflow-hidden"
                  initial={{ x: '100%', opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: '100%', opacity: 0 }}
                  transition={{ type: 'spring', damping: 28, stiffness: 320 }}
                  style={{
                    width: '48%',
                    background: T.surface,
                    borderLeft: `1px solid ${T.border}`,
                    boxShadow: '-12px 0 32px rgba(0,0,0,0.35)',
                  }}
                >
                  <div
                    className="flex h-[10%] shrink-0 items-center px-[5%]"
                    style={{ borderBottom: `1px solid ${T.border}` }}
                  >
                    <span style={{ color: T.fg, fontWeight: 600 }}>Notifications</span>
                    <div
                      className="ml-[3%] flex h-[5px] w-[5px] items-center justify-center rounded-full"
                      style={{
                        background: '#f87171',
                        fontSize: 'clamp(3px, 0.3vw, 5px)',
                        color: 'white',
                      }}
                    />
                    <div className="ml-auto" style={{ color: T.fgDim }}>
                      ✕
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col gap-[3%] overflow-hidden p-[4%]">
                    {NOTIFS.map((n, i) => (
                      <motion.div
                        key={`notif-${i}`}
                        className="rounded-lg p-[4%]"
                        style={{
                          background: n.read ? 'transparent' : `${n.tc}10`,
                          border: `1px solid ${n.read ? T.white5 : n.tc + '30'}`,
                        }}
                        initial={{ opacity: 0, x: 8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.2, delay: i * 0.07 }}
                      >
                        <div className="flex items-start gap-[4%]">
                          <div
                            className="mt-[2%] h-[4px] w-[4px] shrink-0 rounded-full"
                            style={{ background: n.tc }}
                          />
                          <div className="flex flex-col gap-[6%]">
                            <span
                              style={{
                                color: n.read ? T.fgDim : T.fg,
                                fontWeight: n.read ? 400 : 500,
                              }}
                            >
                              {n.text}
                            </span>
                            <span
                              style={{
                                color: T.fgDim,
                                fontSize: 'clamp(3.5px, 0.4vw, 6px)',
                              }}
                            >
                              {n.sub}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
