import type { ReactNode } from 'react';
import { motion } from 'motion/react';

import { cn } from '@/lib/utils';

import { ErrorShell } from './error-shell';

// ═══════════════════════════════════════════════════════════════════════════
// ERROR PAGE LAYOUT — the animated full-screen fallback scaffold shared by the
// route-error page and the 404 page. The motion choreography (container fade-up,
// spring-scaled big number, staggered heading / description / actions at delays
// 0.1 / 0.2 / 0.3 / 0.4) is ONE piece of knowledge: both fallback pages must
// animate identically, so it lives here once (DRY same-knowledge, AgDR-0154).
// The big text, heading, copy and action buttons are content — passed in.
// ═══════════════════════════════════════════════════════════════════════════

interface ErrorPageLayoutProps {
  /** Large hero text (e.g. "Oops" or "404"). */
  bigText: ReactNode;
  /** Override the hero text sizing (the only thing that differs per page). */
  bigTextClassName?: string;
  heading: ReactNode;
  /** Extra classes on the heading (e.g. destructive tint on the error page). */
  headingClassName?: string;
  description: ReactNode;
  /** Action buttons row (Home + Retry / Home + Back). */
  actions: ReactNode;
}

function ErrorHero({ bigText, className }: Readonly<{ bigText: ReactNode; className?: string }>) {
  return (
    <motion.div
      className={cn('gradient-text leading-none font-bold', className)}
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.1, duration: 0.5, type: 'spring', stiffness: 100 }}
    >
      {bigText}
    </motion.div>
  );
}

export function ErrorPageLayout({
  bigText,
  bigTextClassName,
  heading,
  headingClassName,
  description,
  actions,
}: Readonly<ErrorPageLayoutProps>) {
  return (
    <ErrorShell>
      <motion.div
        className="relative z-10 mx-auto max-w-lg text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        <ErrorHero bigText={bigText} className={bigTextClassName} />

        <motion.h2
          className={cn('mb-3 text-xl font-semibold sm:text-2xl', headingClassName)}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          {heading}
        </motion.h2>

        <motion.p
          className="mb-8 text-sm text-muted-foreground sm:text-base"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          {description}
        </motion.p>

        <motion.div
          className="flex flex-col justify-center gap-3 sm:flex-row"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          {actions}
        </motion.div>
      </motion.div>
    </ErrorShell>
  );
}
