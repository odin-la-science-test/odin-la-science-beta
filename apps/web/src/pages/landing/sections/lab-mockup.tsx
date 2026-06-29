import { AnimatePresence, motion } from 'motion/react';

import { useCycleIndex } from '../hooks/use-cycle-index';
import { InventaireDemo, MessagerieDemo, NotesDemo } from './lab-demos';
import { T } from './tools-theme';

const DEMOS = [
  { key: 'chat', label: 'Messagerie', component: MessagerieDemo },
  { key: 'notes', label: 'Notes', component: NotesDemo },
  { key: 'inv', label: 'Inventaire', component: InventaireDemo },
];

export function LabMockup() {
  const activeDemo = useCycleIndex(DEMOS.length, 4500);
  const Demo = DEMOS[activeDemo]!.component;

  return (
    // Decorative fake-UI mockup (nests the lab-demos panels) — hidden from
    // assistive tech (#797, WCAG 1.3.1/4.1.2); aria-hidden inherits to children.
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden"
      style={{
        background: T.bg,
        color: T.fg,
        minHeight: 'clamp(220px, 26vw, 370px)',
      }}
    >
      {/* Breadcrumb + progress dots */}
      <div
        className="flex shrink-0 items-center gap-1 px-3 py-1.5"
        style={{
          borderBottom: `1px solid ${T.border}`,
          fontSize: 'clamp(4px, 0.55vw, 7px)',
          color: T.fgMuted,
        }}
      >
        <span>Hugin Lab</span>
        <span style={{ color: T.white20 }}>›</span>
        <AnimatePresence mode="wait">
          <motion.span
            key={activeDemo}
            initial={{ opacity: 0, x: 4 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -4 }}
            transition={{ duration: 0.2 }}
            style={{ color: T.fg, fontWeight: 600 }}
          >
            {DEMOS[activeDemo]!.label}
          </motion.span>
        </AnimatePresence>
        <div className="ml-auto flex gap-1">
          {DEMOS.map((d, i) => (
            <div
              key={d.key}
              className="rounded-full"
              style={{
                width: i === activeDemo ? 'clamp(10px, 1.2vw, 16px)' : 'clamp(4px, 0.5vw, 6px)',
                height: 'clamp(4px, 0.5vw, 6px)',
                background: i === activeDemo ? T.accent : T.white20,
                transition: 'width 0.3s ease, background 0.3s ease',
              }}
            />
          ))}
        </div>
      </div>

      {/* Active demo */}
      <div className="relative min-h-0 flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeDemo}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0"
          >
            <Demo />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
