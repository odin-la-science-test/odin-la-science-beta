import { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useMotionValue } from 'motion/react';

import { cn } from '@/lib/utils';

interface AnimatedCounterProps {
  target: number;
  suffix?: string;
  duration?: number;
  className?: string;
}

/**
 * AnimatedCounter - Animates a number from 0 to a target when it enters the viewport.
 * Uses motion for a smooth animation.
 */
export function AnimatedCounter({
  target,
  suffix = '',
  duration = 2,
  className,
}: Readonly<AnimatedCounterProps>) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const motionValue = useMotionValue(0);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const unsubscribe = motionValue.on('change', (v) => {
      setDisplay(Math.round(v));
    });
    return unsubscribe;
  }, [motionValue]);

  useEffect(() => {
    if (isInView) {
      animate(motionValue, target, { duration });
    }
  }, [isInView, motionValue, target, duration]);

  return (
    <motion.span ref={ref} className={cn('tabular-nums', className)}>
      {display}
      {suffix}
    </motion.span>
  );
}
