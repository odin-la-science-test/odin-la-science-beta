import { Bell, ChevronRight, LayoutPanelLeft, Search, Settings, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

import { useDemoSequence } from '../hooks/use-demo-sequence';
import { IdeTerminalPanel } from './device-showcase-ide-terminal';
import { T } from './device-showcase-tokens';

const FONT_SIZE_XS = 'clamp(3.5px, 0.4vw, 6px)';

// IDE SHELL — coloured tabs + command palette + output panel
// prettier-ignore
const IDE_STEPS = [{tab:0,phase:0},{tab:1,phase:0},{tab:2,phase:0},{tab:2,phase:1},{tab:1,phase:1},{tab:2,phase:0},{tab:2,phase:2},{tab:0,phase:2},{tab:0,phase:0}];
// prettier-ignore
const IDE_MS = [1800,1400,1200,3500,2200,1200,3800,2000,1500] as const;

// prettier-ignore
const TABS = [
  { label: 'Mycologie',  tc: T.accent  },
  { label: 'Inventaire', tc: T.emerald },
  { label: 'Messagerie', tc: '#fbbf24' },
] as const;

const ATLAS = ['Mycologie', 'Bactériologie', 'Virologie'] as const;
const LAB = ['Inventaire', 'Messagerie', 'Protocoles'] as const;

// prettier-ignore
const ROWS = [
  { sp: 'Saccharomyces cerevisiae', type: 'Levure',    cat: 'Fermentation', t: '32.5°C', ok: true  },
  { sp: 'Candida albicans',         type: 'Levure',    cat: 'Pathogène',    t: '37°C',   ok: false },
  { sp: 'Aspergillus niger',        type: 'Moisissure',cat: 'Industriel',   t: '35°C',   ok: false },
  { sp: 'Penicillium chrysog.',     type: 'Moisissure',cat: 'Médicinal',    t: '25°C',   ok: false },
  { sp: 'Agaricus bisporus',        type: 'Champignon',cat: 'Comestible',   t: '18°C',   ok: false },
  { sp: 'Amanita phalloides',       type: 'Champignon',cat: 'Toxique',      t: '15°C',   ok: false },
] as const;

// prettier-ignore
const CMD = [
  { group: 'Espèces', tc: T.accent,     items: ['Saccharomyces cerevisiae', 'Candida albicans', 'Aspergillus niger'] },
  { group: 'Modules', tc: T.emerald,    items: ['Mycologie', 'Inventaire'] },
] as const;

export function IdeContent() {
  const reduced = useReducedMotion();
  const stepIdx = useDemoSequence(IDE_MS, !reduced);
  const { tab: activeTab, phase } = IDE_STEPS[stepIdx]!;
  const tc = TABS[activeTab]?.tc ?? T.accent;
  const tabLabel = TABS[activeTab]?.label ?? 'Mycologie';
  const FS = 'clamp(4.5px, 0.55vw, 8px)';

  return (
    <div className="flex h-full w-full flex-col" style={{ background: T.bg, fontSize: FS }}>
      {/* Tab bar */}
      <div
        className="flex h-[7%] shrink-0 items-end gap-[0.5%] px-[1%]"
        style={{ background: T.chrome, borderBottom: `1px solid ${T.border}` }}
      >
        {TABS.map((tab, i) => (
          <motion.div
            key={tab.label}
            className="relative flex h-[88%] items-center gap-[5%] rounded-t-sm px-[3%]"
            animate={{ background: i === activeTab ? `${tab.tc}15` : T.white5 }}
            transition={{ duration: 0.15 }}
          >
            <motion.div
              className="absolute top-0 right-0 left-0 h-[2px] rounded-t-sm"
              animate={{ opacity: i === activeTab ? 1 : 0 }}
              transition={{ duration: 0.15 }}
              style={{ background: tab.tc }}
            />
            <div className="h-[4px] w-[4px] shrink-0 rounded-full" style={{ background: tab.tc }} />
            <span style={{ color: i === activeTab ? T.fg : T.fgDim, whiteSpace: 'nowrap' }}>
              {tab.label}
            </span>
            <X size={6} style={{ color: T.fgDim, flexShrink: 0 }} />
          </motion.div>
        ))}
        <div className="flex-1" />
        <div
          className="mb-[2%] flex items-center gap-[2%] rounded px-[2%] py-[1%]"
          style={{ background: T.white8, color: T.fgDim }}
        >
          <Search size={6} />
          <span style={{ fontSize: 'clamp(4px, 0.45vw, 6.5px)' }}>⌘K</span>
        </div>
      </div>

      {/* Main layout */}
      <div className="flex min-h-0 flex-1">
        {/* Activity bar */}
        <div
          className="flex w-[5%] shrink-0 flex-col items-center gap-[12%] py-[4%]"
          style={{ background: T.surface, borderRight: `1px solid ${T.border}` }}
        >
          {[
            { Icon: LayoutPanelLeft, active: phase !== 1, id: 'layout' },
            { Icon: Search, active: phase === 1, id: 'search' },
            { Icon: Bell, active: false, id: 'bell' },
          ].map(({ Icon, active, id }) => (
            <motion.div
              key={id}
              animate={{ color: active ? T.accent : T.fgDim }}
              transition={{ duration: 0.2 }}
            >
              <Icon size={9} />
            </motion.div>
          ))}
          <div className="mt-auto" style={{ color: T.fgDim }}>
            <Settings size={9} />
          </div>
        </div>

        {/* Explorer sidebar */}
        <div
          className="flex w-[18%] shrink-0 flex-col overflow-hidden px-[3%] py-[3%]"
          style={{ background: T.surface, borderRight: `1px solid ${T.border}` }}
        >
          <div
            className="mb-[3%]"
            style={{
              color: T.accentDim,
              fontWeight: 700,
              letterSpacing: '0.08em',
              fontSize: FONT_SIZE_XS,
              textTransform: 'uppercase',
            }}
          >
            Atlas
          </div>
          {ATLAS.map((name, i) => (
            <div
              key={name}
              className="flex items-center gap-[5%] rounded-sm px-[3%] py-[2%]"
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
          <div
            className="mt-[5%] mb-[2%]"
            style={{
              color: T.emerald,
              fontWeight: 700,
              letterSpacing: '0.08em',
              fontSize: FONT_SIZE_XS,
              textTransform: 'uppercase',
            }}
          >
            Lab
          </div>
          {LAB.map((name) => (
            <div
              key={name}
              className="flex items-center gap-[5%] px-[3%] py-[2%]"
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

        {/* Center */}
        <div className="relative flex min-w-0 flex-1 flex-col">
          {/* Nav bar / breadcrumb */}
          <div
            className="flex h-[6%] shrink-0 items-center gap-[1.5%] px-[2%]"
            style={{ background: T.chrome, borderBottom: `1px solid ${T.border}` }}
          >
            <span style={{ color: T.fgDim }}>‹</span>
            <span style={{ color: T.fgDim }}>›</span>
            <span style={{ color: T.fgDim, margin: '0 1%' }}>·</span>
            <span style={{ color: T.fgDim }}>Atlas</span>
            <ChevronRight size={6} style={{ color: T.fgDim }} />
            <span style={{ color: T.fg, fontWeight: 600 }}>{tabLabel}</span>
            <div className="flex-1" />
            <motion.div
              className="h-[8px] w-[1.5px] rounded"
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

          {/* Toolbar */}
          <div
            className="flex h-[5%] shrink-0 items-center gap-[2%] px-[2%]"
            style={{ background: T.white5, borderBottom: `1px solid ${T.border}` }}
          >
            <div
              className="flex items-center gap-[2%] rounded px-[2%] py-[0.5%]"
              style={{ background: T.white8, color: T.fgDim, flex: 1, maxWidth: '38%' }}
            >
              <Search size={6} />
              <span>Filtrer les espèces…</span>
            </div>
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

          {/* Table + overlays */}
          <div className="relative flex min-h-0 flex-1 flex-col">
            <div
              className="flex shrink-0 items-center px-[2%] py-[1%]"
              style={{
                background: T.white5,
                borderBottom: `1px solid ${T.border}`,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                fontSize: FONT_SIZE_XS,
                color: T.fgDim,
              }}
            >
              <span style={{ flex: '0 0 34%' }}>Espèce</span>
              <span style={{ flex: '0 0 16%' }}>Type</span>
              <span style={{ flex: '0 0 20%' }}>Catégorie</span>
              <span style={{ flex: '0 0 14%' }}>T. opt.</span>
              <span style={{ flex: '0 0 10%' }}>Dim.</span>
            </div>
            <div className="flex flex-1 flex-col overflow-hidden">
              {ROWS.map((row, i) => {
                const otherCatColor =
                  row.cat === 'Médicinal' || row.cat === 'Comestible' ? T.emerald : T.fgDim;
                const catColor =
                  row.cat === 'Pathogène' || row.cat === 'Toxique' ? '#f87171' : otherCatColor;
                const stripeBg = i % 2 === 0 ? T.white5 : 'transparent';
                const rowBg = i === activeTab ? `${tc}10` : stripeBg;
                return (
                  <motion.div
                    key={row.sp}
                    className="relative flex flex-1 items-center px-[2%]"
                    style={{ borderBottom: `1px solid ${T.white5}` }}
                    animate={{ background: rowBg }}
                    transition={{ duration: 0.15 }}
                  >
                    <motion.div
                      className="absolute top-0 left-0 h-full w-[2px]"
                      animate={{ opacity: i === activeTab ? 1 : 0 }}
                      style={{ background: tc }}
                      transition={{ duration: 0.15 }}
                    />
                    <span
                      className="truncate"
                      style={{ flex: '0 0 34%', color: T.fg, fontStyle: 'italic' }}
                    >
                      {row.sp}
                    </span>
                    <span style={{ flex: '0 0 16%', color: T.fgDim }}>{row.type}</span>
                    <span style={{ flex: '0 0 20%', color: catColor }}>{row.cat}</span>
                    <span style={{ flex: '0 0 14%', color: T.fgDim }}>{row.t}</span>
                    <span style={{ flex: '0 0 10%', color: row.ok ? T.emerald : T.fgDim }}>
                      {row.ok ? '✓' : '−'}
                    </span>
                  </motion.div>
                );
              })}
            </div>

            {/* Phase 1 — Command palette */}
            <AnimatePresence>
              {phase === 1 && (
                <>
                  <motion.div
                    className="absolute inset-0"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(3px)' }}
                  />
                  <motion.div
                    className="absolute top-[6%] right-[6%] left-[6%] flex flex-col overflow-hidden rounded-xl"
                    initial={{ opacity: 0, scale: 0.95, y: -10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -10 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    style={{
                      background: T.chrome,
                      border: `1px solid ${T.border}`,
                      boxShadow: '0 20px 48px rgba(0,0,0,0.5)',
                    }}
                  >
                    <div
                      className="flex items-center gap-[2%] px-[3%] py-[3%]"
                      style={{ borderBottom: `1px solid ${T.border}` }}
                    >
                      <Search size={8} style={{ color: T.fgDim, flexShrink: 0 }} />
                      <span style={{ color: T.fgDim, flex: 1 }}>Rechercher dans OLS…</span>
                      <motion.div
                        className="h-[9px] w-[1.5px] rounded"
                        animate={{ opacity: [1, 1, 0, 0] }}
                        transition={{
                          repeat: Infinity,
                          duration: 1,
                          ease: 'linear',
                          times: [0, 0.45, 0.5, 0.95],
                        }}
                        style={{ background: T.accent }}
                      />
                      <div
                        className="ml-[2%] rounded-full px-[3%] py-[0.5%]"
                        style={{
                          background: `${tc}20`,
                          border: `1px solid ${tc}40`,
                          color: tc,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {tabLabel}
                      </div>
                    </div>
                    {CMD.map((group, gi) => (
                      <div
                        key={group.group}
                        className="px-[2%] py-[2%]"
                        style={{ borderBottom: `1px solid ${T.white5}` }}
                      >
                        <div
                          className="mb-[2%] px-[2%]"
                          style={{
                            color: T.fgDim,
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: '0.08em',
                            fontSize: FONT_SIZE_XS,
                          }}
                        >
                          {group.group}
                        </div>
                        {group.items.map((item, ii) => (
                          <motion.div
                            key={item}
                            className="flex items-center gap-[3%] rounded px-[2%] py-[1.5%]"
                            animate={{
                              background:
                                gi === 0 && ii === activeTab % 3 ? `${tc}12` : 'transparent',
                            }}
                            transition={{ duration: 0.15 }}
                          >
                            <div
                              className="h-[4px] w-[4px] shrink-0 rounded-sm"
                              style={{ background: group.tc }}
                            />
                            <span
                              style={{
                                color: gi === 0 && ii === activeTab % 3 ? T.fg : T.fgDim,
                                fontStyle: gi === 0 ? 'italic' : 'normal',
                              }}
                            >
                              {item}
                            </span>
                          </motion.div>
                        ))}
                      </div>
                    ))}
                    <div
                      className="flex items-center gap-[3%] px-[3%] py-[2%]"
                      style={{ color: T.fgDim, fontSize: FONT_SIZE_XS }}
                    >
                      <span>↑↓ naviguer</span>
                      <span>·</span>
                      <span>↵ ouvrir</span>
                      <span>·</span>
                      <span>Esc fermer</span>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            <IdeTerminalPanel show={phase === 2} />
          </div>
        </div>
      </div>

      {/* Status bar */}
      <div
        className="flex h-[4%] shrink-0 items-center gap-[2%] px-[3%]"
        style={{ background: tc, color: 'rgba(0,0,0,0.7)', fontSize: FONT_SIZE_XS }}
      >
        <LayoutPanelLeft size={7} />
        <span>OLS</span>
        <div className="flex-1" />
        <span>UTF-8</span>
        <span>·</span>
        <span>Français</span>
      </div>
    </div>
  );
}
