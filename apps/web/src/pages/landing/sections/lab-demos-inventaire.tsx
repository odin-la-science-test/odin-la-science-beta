import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

import { useCycleIndex } from '../hooks/use-cycle-index';
import { T } from './tools-theme';

// prettier-ignore
const INV_ITEMS = [
  { name: 'Éthanol 95%', type: 'SOL.',   qty: 2.5, unit: 'L',  lowStock: false, expiry: 'ok'      },
  { name: 'HCl 37%',     type: 'RÉACT.', qty: 0.8, unit: 'L',  lowStock: true,  expiry: 'ok'      },
  { name: 'PBS 10×',     type: 'SOL.',   qty: 12,  unit: 'mL', lowStock: false, expiry: 'soon'    },
  { name: 'Agar LB',     type: 'CONS.',  qty: 0,   unit: 'kg', lowStock: true,  expiry: 'expired' },
  { name: 'EDTA 0.5 M',  type: 'SOL.',   qty: 5,   unit: 'mL', lowStock: false, expiry: 'ok'      },
  { name: 'Tris-HCl 1 M',type: 'RÉACT.', qty: 1.2, unit: 'L',  lowStock: false, expiry: 'ok'      },
];

// prettier-ignore
const TYPE_STYLE: Record<string, { bg: string; fg: string }> = {
  'RÉACT.': { bg: 'rgba(195,192,255,0.12)', fg: '#c3c0ff' },
  'CONS.':  { bg: 'rgba(62,186,138,0.12)',  fg: '#3eba8a' },
  'SOL.':   { bg: 'rgba(251,191,36,0.12)',  fg: '#fbbf24' },
};
// prettier-ignore
const EXPIRY_DOT: Record<string, string> = { ok: '#4ade80', soon: '#fbbf24', expired: '#f87171' };

const COLS = '1fr 52px 60px 28px';

export function InventaireDemo() {
  // prefers-reduced-motion: freeze the row cycle + the edit-pulse + the cursor (#347).
  const reduced = useReducedMotion();
  const activeRow = useCycleIndex(INV_ITEMS.length, 900, !reduced);
  const [editQty, setEditQty] = useState<number | null>(null);

  useEffect(() => {
    if (reduced) return;
    const item = INV_ITEMS[activeRow];
    const t1 = setTimeout(() => {
      if (item && item.qty > 0)
        setEditQty(Math.max(0, +(item.qty + (item.lowStock ? 1 : -0.1)).toFixed(1)));
    }, 500);
    const t2 = setTimeout(() => setEditQty(null), 1400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [activeRow, reduced]);

  return (
    <div className="flex h-full flex-col" style={{ fontSize: 'clamp(5px, 0.65vw, 8.5px)' }}>
      <div
        className="flex shrink-0 items-center gap-2 px-3 py-2"
        style={{ borderBottom: `1px solid ${T.border}`, background: T.surface }}
      >
        <span style={{ color: T.fg, fontWeight: 600 }}>Inventaire</span>
        <span style={{ color: T.fgMuted }}>· 24 articles</span>
        <div
          className="ml-auto rounded px-1.5 py-0.5"
          style={{ background: T.accentDim, color: T.accent }}
        >
          + Ajouter
        </div>
      </div>

      <div
        className="grid shrink-0 px-3 py-1"
        style={{
          gridTemplateColumns: COLS,
          background: T.white3,
          borderBottom: `1px solid ${T.border}`,
          color: T.fgMuted,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          fontSize: 'clamp(4px, 0.45vw, 6px)',
        }}
      >
        <span>Réactif</span>
        <span>Type</span>
        <span>Qté</span>
        <span>Exp.</span>
      </div>

      <div className="flex flex-1 flex-col overflow-hidden">
        {INV_ITEMS.map((item, i) => {
          const ts = TYPE_STYLE[item.type] ?? TYPE_STYLE['SOL.']!;
          const expDot = EXPIRY_DOT[item.expiry] ?? EXPIRY_DOT.ok!;
          const isActive = i === activeRow;
          const displayQty = isActive && editQty !== null ? editQty : item.qty;
          const isEditing = isActive && editQty !== null;

          const stockColor = item.lowStock ? '#fbbf24' : T.white50;
          const qtyColor = isEditing ? T.accent : stockColor;
          return (
            <motion.div
              key={item.name}
              className="relative grid items-center px-3 py-1.5"
              style={{ gridTemplateColumns: COLS, borderBottom: `1px solid ${T.white5}` }}
              animate={{ backgroundColor: isActive ? 'rgba(195,192,255,0.08)' : 'transparent' }}
              transition={{ duration: 0.15 }}
            >
              <motion.div
                className="pointer-events-none absolute top-0 left-0 h-full w-[2px]"
                animate={{ opacity: isActive ? 1 : 0 }}
                transition={{ duration: 0.15 }}
                style={{ background: T.accent }}
              />
              <span className="flex items-center gap-1" style={{ color: T.fgDim }}>
                {item.lowStock && (
                  <span
                    style={{ color: '#fbbf24', fontSize: 'clamp(5px, 0.6vw, 8px)', lineHeight: 1 }}
                  >
                    ▲
                  </span>
                )}
                {item.name}
              </span>
              <span
                className="rounded px-1 py-[1px] text-center"
                style={{ background: ts.bg, color: ts.fg, fontSize: 'clamp(4px, 0.45vw, 5.5px)' }}
              >
                {item.type}
              </span>
              <motion.span
                key={`${item.name}-${displayQty}`}
                animate={{ color: qtyColor }}
                transition={{ duration: 0.2 }}
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {isEditing ? (
                  <>
                    {displayQty} {item.unit}
                    <motion.span
                      animate={{ opacity: [1, 1, 0, 0] }}
                      transition={{
                        repeat: Infinity,
                        duration: 0.8,
                        ease: 'linear',
                        times: [0, 0.45, 0.5, 0.95],
                      }}
                      style={{ color: T.accent }}
                    >
                      |
                    </motion.span>
                  </>
                ) : (
                  `${item.qty} ${item.unit}`
                )}
              </motion.span>
              <div className="flex justify-center">
                <div className="h-[5px] w-[5px] rounded-full" style={{ background: expDot }} />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
