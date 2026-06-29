import { motion } from 'motion/react';

import { HUGIN_PRIMARY, MUNIN_PRIMARY } from '@/lib/accent-colors';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// LOADING STATE - Wave DNA Loader (Elegant wave animation)
// ═══════════════════════════════════════════════════════════════════════════

// Theme colours — only `primary` is used by WaveLoader
const THEME_COLORS = {
  munin: { primary: MUNIN_PRIMARY },
  hugin: { primary: HUGIN_PRIMARY },
  default: { primary: 'hsl(217, 91%, 60%)' },
} as const;

export type LoaderTheme = keyof typeof THEME_COLORS;

interface WaveLoaderProps {
  /** Colour theme: 'munin' (purple), 'hugin' (green), or 'default' (blue) */
  readonly theme?: LoaderTheme;
  /** Loader size: 'sm', 'md', 'lg' */
  readonly size?: 'sm' | 'md' | 'lg';
  /** Custom colour (overrides the theme) */
  readonly customColor?: string;
}

const SIZE_CONFIG = {
  sm: { barWidth: 3, barGap: 4, height: 20 },
  md: { barWidth: 4, barGap: 6, height: 32 },
  lg: { barWidth: 6, barGap: 8, height: 48 },
};

/**
 * WaveLoader - Elegant sound-wave / abstract-DNA loader
 * 5 vertical bars that undulate smoothly with staggered timing
 */
export function WaveLoader({ theme = 'default', size = 'md', customColor }: WaveLoaderProps) {
  const colors = THEME_COLORS[theme];
  const primaryColor = customColor ?? colors.primary;
  const config = SIZE_CONFIG[size];

  // Staggered animation for each bar (wave effect)
  const barVariants = {
    animate: (i: number) => ({
      scaleY: [0.3, 1, 0.3],
      opacity: [0.5, 1, 0.5],
      transition: {
        duration: 1.2,
        repeat: Infinity,
        ease: 'easeInOut' as const, // Ease-in-out for smoothness
        delay: i * 0.12, // Progressive delay for the wave effect
      },
    }),
  };

  return (
    <div
      className="flex items-center justify-center"
      style={{
        gap: `${config.barGap}px`,
        height: `${config.height}px`,
      }}
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.div
          key={i}
          custom={i}
          variants={barVariants}
          animate="animate"
          className="rounded-full"
          style={{
            width: `${config.barWidth}px`,
            height: '100%',
            backgroundColor: primaryColor,
            transformOrigin: 'center',
            boxShadow: `0 0 ${config.barWidth * 2}px ${primaryColor}40`,
          }}
        />
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// LOADING STATE COMPONENT (using the new WaveLoader)
// ═══════════════════════════════════════════════════════════════════════════

interface LoadingStateProps {
  message?: string;
  className?: string;
  /** Colour theme: 'munin' (purple), 'hugin' (green), or 'default' (blue) */
  theme?: LoaderTheme;
  /** Loader size */
  size?: 'sm' | 'md' | 'lg';
  /** Custom colour (overrides the theme) */
  customColor?: string;
}

export function LoadingState({
  message,
  className,
  theme = 'default',
  size = 'md',
  customColor,
}: Readonly<LoadingStateProps>) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className={cn('flex flex-col items-center justify-center px-4 py-16', className)}
    >
      <WaveLoader theme={theme} size={size} customColor={customColor} />
      {message && (
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.3 }}
          className="mt-6 text-sm font-medium text-muted-foreground"
        >
          {message}
        </motion.p>
      )}
    </motion.div>
  );
}
