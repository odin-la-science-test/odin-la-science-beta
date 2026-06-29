import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

import { T } from './tools-theme';

// ─── Messaging ───────────────────────────────────────────────────────────────
const MESSAGES = [
  { from: 'left', avatar: 'ML', text: 'Avez-vous les résultats du test de croissance ?' },
  { from: 'right', avatar: 'G', text: 'Oui — rendement 2.3 μg/μL, pH 7.4. Tout nominal.' },
  { from: 'left', avatar: 'ML', text: 'Parfait. On peut lancer la centrifugation demain.' },
  { from: 'right', avatar: 'G', text: 'Confirmé. Je prépare le protocole ce soir.' },
];

export function MessagerieDemo() {
  // The conversation auto-advance is a raw setTimeout timer loop (not a
  // motion/react `animate` prop), so the app-root <MotionConfig
  // reducedMotion="user"> does NOT cover it. Gate it explicitly: when the user
  // prefers reduced motion, render the static end-state — every message shown,
  // no typing indicator, no looping (WCAG 2.3.3).
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(reduced ? MESSAGES.length : 1);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (reduced) return;
    if (visible >= MESSAGES.length) {
      const t = setTimeout(() => setVisible(1), 2500);
      return () => clearTimeout(t);
    }
    const t1 = setTimeout(() => setTyping(true), 1400);
    const t2 = setTimeout(() => {
      setTyping(false);
      setVisible((v) => v + 1);
    }, 2400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [reduced, visible]);

  return (
    <div className="flex h-full flex-col" style={{ fontSize: 'clamp(5px, 0.65vw, 8.5px)' }}>
      <div
        className="flex shrink-0 items-center gap-1.5 px-3 py-2"
        style={{ borderBottom: `1px solid ${T.border}`, background: T.surface }}
      >
        <div className="h-2 w-2 rounded-full" style={{ background: T.hugin }} />
        <span style={{ color: T.fg, fontWeight: 600 }}>Science Lab — Général</span>
        <span style={{ color: T.fgMuted, marginLeft: 'auto' }}>12 membres</span>
      </div>

      <div className="flex flex-1 flex-col justify-end gap-2 overflow-hidden px-3 py-2">
        <AnimatePresence initial={false}>
          {MESSAGES.slice(0, visible).map((m, i) => (
            <motion.div
              key={`msg-${i}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className={`flex items-end gap-1.5 ${m.from === 'right' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className="flex shrink-0 items-center justify-center rounded-full font-bold"
                style={{
                  width: 'clamp(12px, 1.5vw, 20px)',
                  height: 'clamp(12px, 1.5vw, 20px)',
                  background: m.from === 'left' ? T.accentDim : 'rgba(62,186,138,0.25)',
                  color: m.from === 'left' ? T.accent : T.hugin,
                  fontSize: 'clamp(4px, 0.45vw, 6px)',
                }}
              >
                {m.avatar}
              </div>
              <div
                className="max-w-[65%] rounded-xl px-2 py-1.5"
                style={{
                  background: m.from === 'right' ? T.accentDim : T.white8,
                  color: m.from === 'right' ? T.accent : T.fgDim,
                  borderRadius: m.from === 'right' ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                }}
              >
                {m.text}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        <AnimatePresence>
          {typing && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex items-end gap-1.5"
            >
              <div
                className="flex shrink-0 items-center justify-center rounded-full font-bold"
                style={{
                  width: 'clamp(12px, 1.5vw, 20px)',
                  height: 'clamp(12px, 1.5vw, 20px)',
                  background: T.accentDim,
                  color: T.accent,
                  fontSize: 'clamp(4px, 0.45vw, 6px)',
                }}
              >
                {MESSAGES[visible]?.from === 'right' ? 'G' : 'ML'}
              </div>
              <div
                className="flex items-center gap-1 rounded-xl px-3 py-2"
                style={{ background: T.white8 }}
              >
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    className="rounded-full"
                    style={{
                      width: 'clamp(3px, 0.4vw, 5px)',
                      height: 'clamp(3px, 0.4vw, 5px)',
                      background: T.fgMuted,
                    }}
                    animate={reduced ? { opacity: 0.6 } : { opacity: [0.3, 1, 0.3] }}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : {
                            repeat: Infinity,
                            duration: 0.9,
                            delay: i * 0.2,
                            ease: 'easeInOut',
                          }
                    }
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div
        className="flex shrink-0 items-center gap-2 px-3 py-2"
        style={{ borderTop: `1px solid ${T.border}` }}
      >
        <div
          className="flex flex-1 items-center rounded-lg px-2 py-1"
          style={{ background: T.white8 }}
        >
          <span style={{ color: T.fgMuted }}>Répondre…</span>
          <motion.span
            animate={reduced ? { opacity: 1 } : { opacity: [1, 1, 0, 0] }}
            transition={
              reduced
                ? { duration: 0 }
                : {
                    repeat: Infinity,
                    duration: 1,
                    ease: 'linear',
                    times: [0, 0.45, 0.5, 0.95],
                  }
            }
            style={{ color: T.accent, marginLeft: 1 }}
          >
            |
          </motion.span>
        </div>
        <div className="rounded px-1.5 py-1" style={{ background: T.accentDim, color: T.accent }}>
          →
        </div>
      </div>
    </div>
  );
}

// ─── Notes ───────────────────────────────────────────────────────────────────
const CHECKS = [
  'Centrifuger 5 min à 4 000 rpm',
  'Éliminer le surnageant',
  'Resuspendre le culot dans 500 μL PBS',
  'Incuber 10 min à 37 °C',
  'Doser par spectrophotométrie (λ 260 nm)',
];

export function NotesDemo() {
  // The checklist auto-tick is a raw setInterval timer loop (not a motion/react
  // `animate` prop), so the app-root <MotionConfig reducedMotion="user"> does
  // NOT cover it. Gate it explicitly: when the user prefers reduced motion,
  // render the static end-state — every item checked, no looping (WCAG 2.3.3).
  const reduced = useReducedMotion();
  const [checkedCount, setCheckedCount] = useState(reduced ? CHECKS.length : 0);

  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => {
      setCheckedCount((c) => (c >= CHECKS.length ? 0 : c + 1));
    }, 1100);
    return () => clearInterval(id);
  }, [reduced]);

  return (
    <div className="flex h-full flex-col" style={{ fontSize: 'clamp(5px, 0.65vw, 8.5px)' }}>
      <div
        className="shrink-0 px-3 py-2"
        style={{ borderBottom: `1px solid ${T.border}`, background: T.surface }}
      >
        <div style={{ color: T.fg, fontWeight: 700, fontSize: 'clamp(6px, 0.85vw, 11px)' }}>
          Extraction ADN — E. coli K-12
        </div>
        <div style={{ color: T.fgMuted, marginTop: 2 }}>07 mai 2026 · Protocole v3</div>
      </div>

      <div className="flex flex-1 flex-col gap-2 overflow-hidden px-3 py-2.5">
        <div
          style={{
            color: T.hugin,
            fontWeight: 700,
            fontSize: 'clamp(4px, 0.5vw, 6px)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}
        >
          Protocole
        </div>

        <div className="flex flex-col gap-1.5">
          {CHECKS.map((text, i) => {
            const done = i < checkedCount;
            return (
              <motion.div
                key={text}
                className="flex items-start gap-1.5"
                animate={{ opacity: i <= checkedCount ? 1 : 0.4 }}
                transition={{ duration: 0.3 }}
              >
                <motion.div
                  className="mt-[1px] flex shrink-0 items-center justify-center rounded"
                  animate={{
                    background: done ? 'rgba(74,222,128,0.2)' : T.white6,
                    borderColor: done ? '#4ade8060' : T.border,
                  }}
                  transition={{ duration: 0.25 }}
                  style={{
                    width: 'clamp(7px, 0.9vw, 12px)',
                    height: 'clamp(7px, 0.9vw, 12px)',
                    border: `1px solid ${T.border}`,
                    color: '#4ade80',
                    fontSize: 'clamp(4px, 0.4vw, 5px)',
                  }}
                >
                  <AnimatePresence>
                    {done && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                      >
                        ✓
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.div>
                <span
                  style={{
                    color: done ? T.fgMuted : T.fgDim,
                    textDecoration: done ? 'line-through' : 'none',
                    transition: 'color 0.3s, text-decoration 0.3s',
                  }}
                >
                  {text}
                </span>
              </motion.div>
            );
          })}
        </div>

        <div style={{ borderTop: `1px solid ${T.border}`, marginTop: 4 }} />
        <div
          style={{
            color: T.fgMuted,
            fontSize: 'clamp(4px, 0.5vw, 6px)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            fontWeight: 700,
          }}
        >
          Résultats
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            ['Rendement', '2.3 μg/μL'],
            ['pH mesuré', '7.4'],
            ['A260/A280', '1.87'],
            ['Volume', '500 μL'],
          ].map(([k, v]) => (
            <div
              key={k}
              className="flex justify-between rounded px-1.5 py-1"
              style={{ background: T.white5 }}
            >
              <span style={{ color: T.fgMuted }}>{k}</span>
              <span style={{ color: T.fg, fontWeight: 600 }}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Inventory ────────────────────────────────────────────────────────────────
export { InventaireDemo } from './lab-demos-inventaire';
