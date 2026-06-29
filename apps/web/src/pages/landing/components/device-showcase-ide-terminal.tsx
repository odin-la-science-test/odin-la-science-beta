import { AnimatePresence, motion } from 'motion/react';

import { T } from './device-showcase-tokens';

const TABS = ['Sortie', 'Problèmes', 'Journal'] as const;
const LINES = [
  { prompt: false, text: 'VITE v5.4.11  ready in 842 ms', c: T.fgDim },
  { prompt: false, text: '➜  Local:   http://localhost:5173/', c: T.emeraldDim },
  { prompt: false, text: '➜  Network: use --host to expose', c: T.fgDim },
  { prompt: true, text: 'pnpm prisma migrate deploy', c: T.white20 },
  { prompt: false, text: 'Environment variables loaded (14)', c: T.emeraldDim },
] as const;

export function IdeTerminalPanel({ show }: Readonly<{ show: boolean }>) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="absolute right-0 bottom-0 left-0 flex flex-col overflow-hidden"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ duration: 0.35, ease: 'easeInOut' }}
          style={{ height: '38%', background: T.chrome, borderTop: `1px solid ${T.border}` }}
        >
          {/* Tab bar */}
          <div
            className="flex h-[18%] shrink-0 items-center gap-[3%] px-[3%]"
            style={{ borderBottom: `1px solid ${T.border}`, fontSize: 'clamp(4px, 0.45vw, 7px)' }}
          >
            {TABS.map((tab, i) => (
              <div
                key={tab}
                className="relative flex items-center gap-[3%] px-[4%] py-[1%]"
                style={{ color: i === 0 ? T.fg : T.fgDim, fontWeight: i === 0 ? 600 : 400 }}
              >
                {i === 0 && (
                  <div
                    className="absolute right-0 bottom-0 left-0 h-[2px]"
                    style={{ background: T.accent }}
                  />
                )}
                {tab}
              </div>
            ))}
            <div className="flex-1" />
            <div style={{ color: T.fgDim, fontSize: 'clamp(4px, 0.4vw, 6px)' }}>✕</div>
          </div>

          {/* Output lines */}
          <div
            className="flex flex-1 flex-col justify-end gap-[4%] overflow-hidden px-[3%] pt-[2%] pb-[3%]"
            style={{ fontSize: 'clamp(4px, 0.45vw, 7px)', fontFamily: 'monospace' }}
          >
            {LINES.map((line, i) => (
              <div key={`line-${i}`} className="flex items-center gap-[2%]">
                {line.prompt && <span style={{ color: T.accent, flexShrink: 0 }}>$</span>}
                <span style={{ color: line.c }}>{line.text}</span>
              </div>
            ))}
            <div className="flex items-center gap-[2%]">
              <span style={{ color: T.accent }}>$</span>
              <motion.div
                className="h-[9px] w-[1.5px] rounded"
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
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
