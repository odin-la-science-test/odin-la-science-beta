import { motion } from 'motion/react';

import { useCycleIndex } from '../hooks/use-cycle-index';

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.15 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const CARDS = [
  { accent: 'bg-violet-500/20', bar: 'rgba(139,92,246,0.5)', delay: 0.4 },
  { accent: 'bg-emerald-500/20', bar: 'rgba(52,211,153,0.5)', delay: 0.6 },
  { accent: 'bg-amber-500/20', bar: 'rgba(251,191,36,0.5)', delay: 0.8, hideOnMobile: true },
];

/**
 * Browser-window mockup: simulates a user clicking through cards left→right.
 */
export function AppMockup() {
  // User clicks through cards sequentially, 2.5 s per card
  const activeCard = useCycleIndex(CARDS.length, 2500);

  return (
    <div className="relative mx-auto max-w-5xl">
      <div className="pointer-events-none absolute -inset-4 rounded-3xl bg-muted/30 blur-2xl" />

      <div className="relative overflow-hidden rounded-2xl border border-border/40">
        {/* Browser chrome */}
        <div className="flex items-center gap-3 bg-slate-800 px-4 py-3 dark:bg-slate-900">
          <div className="flex gap-1.5">
            <div className="h-3 w-3 rounded-full bg-rose-400/80" />
            <div className="h-3 w-3 rounded-full bg-amber-400/80" />
            <div className="h-3 w-3 rounded-full bg-emerald-400/80" />
          </div>
          <div className="flex flex-1 justify-center">
            <div className="rounded-md bg-slate-700/60 px-6 py-1 font-mono text-xs text-slate-400">
              app.odinlascience.fr
            </div>
          </div>
        </div>

        {/* App content */}
        <motion.div
          className="flex aspect-[16/9] gap-3 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 sm:gap-4 sm:p-6"
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
        >
          {/* Sidebar — active icon follows the active card */}
          <motion.div
            variants={fadeUp}
            className="flex w-12 shrink-0 flex-col items-center gap-3 rounded-lg bg-white/5 p-2 pt-4 sm:w-16"
          >
            {[0, 1, 2, 3].map((i) => (
              <motion.div
                key={i}
                className={`h-7 w-7 rounded-lg sm:h-8 sm:w-8 ${i === 3 ? 'mt-auto' : ''}`}
                animate={{
                  backgroundColor:
                    i === activeCard ? 'rgba(139,92,246,0.45)' : 'rgba(255,255,255,0.06)',
                }}
                transition={{ duration: 0.2 }}
              />
            ))}
          </motion.div>

          {/* Main area */}
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            {/* Toolbar — reflects which card is open */}
            <motion.div
              variants={fadeUp}
              className="flex h-8 shrink-0 items-center gap-3 rounded-lg bg-white/5 px-3 sm:h-10 sm:px-4"
            >
              <motion.div
                className="h-2.5 rounded sm:h-3"
                style={{ background: CARDS[activeCard]?.bar ?? 'rgba(139,92,246,0.5)' }}
                animate={{ width: ['4rem', '7rem'] }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
                key={activeCard}
              />
              <div className="h-2.5 w-12 rounded bg-white/10 sm:h-3 sm:w-16" />
              {/* Loading dot — blinks only while "loading" the selected card */}
              <motion.div
                key={`dot-${activeCard}`}
                className="ml-auto h-2 w-2 rounded-full sm:h-2.5 sm:w-2.5"
                style={{ background: CARDS[activeCard]?.bar ?? 'rgba(139,92,246,0.5)' }}
                initial={{ opacity: 1 }}
                animate={{ opacity: [1, 0.3, 1, 0.3, 1, 0] }}
                transition={{ duration: 1.2, ease: 'linear', times: [0, 0.2, 0.4, 0.6, 0.8, 1] }}
              />
            </motion.div>

            {/* Content cards */}
            <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
              {CARDS.map(({ accent, delay, hideOnMobile }, i) => (
                <motion.div
                  key={i}
                  className={`flex flex-col gap-2 rounded-lg p-2.5 sm:p-3 ${hideOnMobile ? 'hidden sm:flex' : ''}`}
                  initial={{ opacity: 0, scale: 0.95 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay, duration: 0.5 }}
                  animate={{
                    backgroundColor:
                      i === activeCard ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.05)',
                    boxShadow:
                      i === activeCard
                        ? 'inset 2px 0 0 rgba(195,192,255,0.6)'
                        : 'inset 2px 0 0 transparent',
                  }}
                  style={{ transition: 'background-color 0.2s, box-shadow 0.2s' }}
                >
                  <motion.div
                    className={`h-2 sm:h-2.5 ${accent} rounded`}
                    initial={{ width: 0 }}
                    whileInView={{ width: '100%' }}
                    viewport={{ once: true }}
                    transition={{ delay: delay + 0.2, duration: 0.6, ease: 'easeOut' }}
                  />
                  <div className="h-1.5 w-3/4 rounded bg-white/10 sm:h-2" />
                  <div className="h-1.5 w-full rounded bg-white/10 sm:h-2" />
                  <div className="mt-auto h-1.5 w-1/2 rounded bg-white/5 sm:h-2" />
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
