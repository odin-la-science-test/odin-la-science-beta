import { AnimatePresence, motion } from 'motion/react';

import { useCycleIndex } from '../hooks/use-cycle-index';
import { abbrev, ATLAS_ROWS } from './atlas-data';
import { BoolCell, MockBadge } from './tools-primitives';
import { T } from './tools-theme';

export function AtlasMockup() {
  const rows = ATLAS_ROWS;

  const activeRow = useCycleIndex(rows.length, 2500);
  const detail = rows[activeRow] ?? rows[0]!;

  return (
    // Decorative fake-UI mockup — hidden from assistive tech (#797, WCAG 1.3.1/4.1.2).
    <div
      aria-hidden="true"
      className="flex"
      style={{ background: T.bg, color: T.fg, fontSize: 'clamp(6px, 0.7vw, 9px)' }}
    >
      {/* ── Sidebar ── */}
      <div
        data-anim-left
        className="flex w-[80px] shrink-0 flex-col px-2 py-2 sm:w-[100px]"
        style={{ background: T.surface, borderRight: `1px solid ${T.border}` }}
      >
        <div className="mb-3 flex items-center gap-1.5">
          <div className="h-3 w-3 rounded" style={{ background: T.accent }} />
          <span
            className="font-bold"
            style={{ color: T.white70, fontSize: 'clamp(6px, 0.7vw, 8px)' }}
          >
            OLS
          </span>
        </div>
        <div className="mb-3 h-4 rounded" style={{ background: T.white6 }} />
        <div
          className="mb-1.5 font-bold tracking-wider uppercase"
          style={{ color: T.munin, fontSize: 'clamp(4px, 0.5vw, 6px)' }}
        >
          Atlas
        </div>
        <div className="mb-3 space-y-0.5">
          <div className="rounded px-1.5 py-0.5" style={{ color: T.white30 }}>
            Bactériologie
          </div>
          <div
            className="rounded px-1.5 py-0.5"
            style={{ background: T.white8, color: T.white70, fontWeight: 600 }}
          >
            Mycologie
          </div>
        </div>
        <div
          className="mb-1.5 font-bold tracking-wider uppercase"
          style={{ color: T.hugin, fontSize: 'clamp(4px, 0.5vw, 6px)' }}
        >
          Lab
        </div>
        <div className="space-y-0.5">
          {['Contacts', 'Notes', 'QuickShare', 'Support'].map((l) => (
            <div key={l} className="px-1.5 py-0.5" style={{ color: T.white30 }}>
              {l}
            </div>
          ))}
        </div>
        <div
          className="mt-auto flex items-center gap-1.5 pt-2"
          style={{ borderTop: `1px solid ${T.border}` }}
        >
          <div className="h-3 w-3 rounded-full" style={{ background: T.white10 }} />
          <span style={{ color: T.white30 }}>Réglages</span>
        </div>
      </div>

      {/* ── Main content ── */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div
          className="flex items-center gap-1 px-3 py-1.5"
          style={{
            borderBottom: `1px solid ${T.border}`,
            color: T.fgMuted,
            fontSize: 'clamp(5px, 0.55vw, 7px)',
          }}
        >
          <span>Munin Atlas</span>
          <span style={{ color: T.white20 }}>›</span>
          <span style={{ color: T.white50 }}>Mycologie</span>
        </div>

        <div
          data-anim-fade
          className="flex gap-4 px-3 py-2"
          style={{ borderBottom: `1px solid ${T.border}`, transitionDelay: '0.2s' }}
        >
          {[
            { n: '12', l: 'Total' },
            { n: '3', l: 'Levures' },
            { n: '4', l: 'Moisissures' },
            { n: '2', l: 'Pathogènes' },
          ].map((s) => (
            <div key={s.l} className="text-center">
              <div
                className="font-bold"
                style={{ fontSize: 'clamp(8px, 1vw, 13px)', color: T.white70 }}
              >
                {s.n}
              </div>
              <div style={{ fontSize: 'clamp(4px, 0.45vw, 6px)', color: T.white20 }}>{s.l}</div>
            </div>
          ))}
        </div>

        <div className="flex-1 overflow-hidden">
          {/* Header */}
          <div
            className="grid items-center px-2 py-1.5"
            style={{
              gridTemplateColumns: '1fr 52px 56px 20px 20px 20px 20px auto',
              borderBottom: `1px solid ${T.border}`,
              background: T.white3,
              color: T.fgMuted,
              fontSize: 'clamp(4px, 0.5vw, 6px)',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            <span>Espèce ↕</span>
            <span>Type ↕</span>
            <span>Catégorie ↕</span>
            <span className="text-center">Aer.</span>
            <span className="text-center">Dim.</span>
            <span className="text-center">Enc.</span>
            <span className="text-center">Mel.</span>
            <span className="hidden sm:block">Pathogénicité ↕</span>
          </div>

          {/* Rows — selected row = solid table-selection bg + left accent bar */}
          {rows.map((r, i) => {
            const stripeBg = i % 2 === 0 ? T.white3 : 'transparent';
            const rowBg = i === activeRow ? 'rgba(195,192,255,0.10)' : stripeBg;
            return (
              <motion.div
                key={r.sp}
                data-anim-row={i + 1}
                className="relative grid items-center px-2 py-[3px]"
                style={{
                  gridTemplateColumns: '1fr 52px 56px 20px 20px 20px 20px auto',
                  borderBottom: `1px solid ${T.white5}`,
                }}
                animate={{ backgroundColor: rowBg }}
                transition={{ duration: 0.15 }}
              >
                {/* Left accent bar — appears instantly on selection */}
                <motion.div
                  className="pointer-events-none absolute top-0 left-0 h-full w-[2px]"
                  animate={{ opacity: i === activeRow ? 1 : 0 }}
                  transition={{ duration: 0.15 }}
                  style={{ background: T.accent }}
                />
                <span className="truncate pr-1 italic" style={{ color: T.white70 }}>
                  {r.sp}
                </span>
                <MockBadge label={r.type} color={r.tc} />
                <MockBadge label={r.cat} color={r.cc} />
                <BoolCell v={r.a} />
                <BoolCell v={r.d} />
                <BoolCell v={r.e} />
                <BoolCell v={r.m} />
                <span
                  className="hidden truncate sm:block"
                  style={{ color: T.white30, maxWidth: 120 }}
                >
                  {r.path}
                </span>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* ── Detail panel — updates when selected row changes ── */}
      <div
        data-anim-right
        className="hidden w-[120px] shrink-0 flex-col space-y-1.5 p-2 sm:flex lg:w-[145px]"
        style={{
          background: T.surface,
          borderLeft: `1px solid ${T.border}`,
          transitionDelay: '0.3s',
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeRow}
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col space-y-1.5"
          >
            {/* Species header */}
            <div
              className="flex items-center gap-1 pb-1.5"
              style={{ borderBottom: `1px solid ${T.border}` }}
            >
              <div
                className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full"
                style={{ background: T.accentDim }}
              >
                <span style={{ fontSize: 'clamp(4px, 0.4vw, 5px)', color: T.accent }}>★</span>
              </div>
              <div className="min-w-0">
                <div
                  className="truncate font-semibold italic"
                  style={{ color: T.white70, fontSize: 'clamp(5px, 0.6vw, 8px)' }}
                >
                  {abbrev(detail.sp)}
                </div>
                <MockBadge label={detail.cat} color={detail.cc} />
              </div>
            </div>

            {/* Classification */}
            <div
              className="font-bold tracking-wider uppercase"
              style={{ color: T.fgMuted, fontSize: 'clamp(4px, 0.45vw, 5px)' }}
            >
              Classification
            </div>
            <div className="space-y-[2px]" style={{ fontSize: 'clamp(5px, 0.55vw, 7px)' }}>
              {[
                ['Espèce', abbrev(detail.sp)],
                ['Type', null],
                ['Catégorie', null],
                ['Morphologie', detail.morpho],
                ['Reproduction', detail.repro],
              ].map(([label, val]) => {
                let valueNode = <MockBadge label={detail.cat} color={detail.cc} />;
                if (val) {
                  valueNode = (
                    <span className="truncate" style={{ color: T.white50 }}>
                      {val}
                    </span>
                  );
                } else if (label === 'Type') {
                  valueNode = <MockBadge label={detail.type} color={detail.tc} />;
                }
                return (
                  <div key={label} className="flex items-center justify-between gap-1">
                    <span style={{ color: T.white30 }}>{label}</span>
                    {valueNode}
                  </div>
                );
              })}
            </div>

            {/* Characteristics */}
            <div
              className="pt-1 font-bold tracking-wider uppercase"
              style={{ color: T.fgMuted, fontSize: 'clamp(4px, 0.45vw, 5px)' }}
            >
              Caractéristiques
            </div>
            <div
              className="grid grid-cols-2 gap-0.5"
              style={{ fontSize: 'clamp(5px, 0.5vw, 6px)' }}
            >
              {(
                [
                  ['Aérobie', detail.a, detail.a === '+'],
                  ['Dimorphe', detail.d, detail.d === '+'],
                  ['Encapsulé', detail.e, detail.e === '+'],
                  ['Mélanine', detail.m, detail.m === '+'],
                ] satisfies [string, string, boolean][]
              ).map(([label, val, pos]) => (
                <div
                  key={label}
                  className="rounded py-[2px] text-center"
                  style={{
                    background: pos ? 'rgba(74,222,128,0.1)' : T.white5,
                    color: pos ? '#4ade8090' : T.white20,
                  }}
                >
                  {label} {val}
                </div>
              ))}
            </div>

            {/* Conditions */}
            <div
              className="pt-1 font-bold tracking-wider uppercase"
              style={{ color: T.fgMuted, fontSize: 'clamp(4px, 0.45vw, 5px)' }}
            >
              Conditions
            </div>
            <div className="space-y-[2px]" style={{ fontSize: 'clamp(5px, 0.55vw, 7px)' }}>
              {[
                ['T. optimale', detail.tOpt],
                ['T. maximale', detail.tMax],
                ['Milieu', detail.milieu],
              ].map(([label, val]) => (
                <div key={label} className="flex justify-between gap-1">
                  <span style={{ color: T.white30 }}>{label}</span>
                  <span className="truncate font-medium" style={{ color: T.white50 }}>
                    {val}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
