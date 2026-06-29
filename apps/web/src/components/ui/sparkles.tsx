// SHADCN_VERSION_AT_COPY: n/a — not shadcn-derived (hand-written, AgDR-0047)
'use client';
import { useEffect, useId, useRef, useState } from 'react';
import type { Container } from '@tsparticles/engine';
import Particles, { initParticlesEngine } from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';
import { motion, useAnimation, useReducedMotion } from 'motion/react';

import { cn } from '@/lib/utils';

import { createSparklesOptions } from './sparkles-config';

interface ParticlesProps {
  id?: string;
  className?: string;
  background?: string;
  particleSize?: number;
  minSize?: number;
  maxSize?: number;
  speed?: number;
  particleColor?: string;
  particleDensity?: number;
}

export const SparklesCore = (props: ParticlesProps) => {
  const { id, className, background, minSize, maxSize, speed, particleColor, particleDensity } =
    props;
  const [init, setInit] = useState(false);
  // tsparticles drives its own canvas requestAnimationFrame loop (particle
  // movement + opacity animation) — this is NOT a motion/react `animate` prop,
  // so the app-root <MotionConfig reducedMotion="user"> does NOT cover it. Gate
  // it explicitly: when the user prefers reduced motion, render the static
  // wrapper layer with no particles at all (WCAG 2.3.3).
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    void initParticlesEngine(async (engine) => {
      await loadSlim(engine);
    }).then(() => {
      setInit(true);
    });
  }, [reduced]);
  const controls = useAnimation();

  // `particlesLoaded` is an async callback fired by tsparticles once the engine
  // finishes loading — which can land AFTER the component unmounts (fast route
  // change, or a test tearing the tree down). Calling controls.start() then trips
  // framer-motion's "controls.start() should only be called after a component has
  // mounted" invariant → an uncaught rejection (Sentry noise in prod, a failed
  // run in vitest). Guard on a mounted ref and swallow the teardown race.
  const isMountedRef = useRef(false);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const particlesLoaded = async (container?: Container) => {
    if (container && isMountedRef.current) {
      try {
        await controls.start({
          opacity: 1,
          transition: {
            duration: 1,
          },
        });
      } catch {
        // Animation controls detached mid-flight (unmount/navigation) — non-fatal.
      }
    }
  };

  const generatedId = useId();
  return (
    <motion.div animate={controls} className={cn('opacity-0', className)}>
      {init && !reduced && (
        <Particles
          id={id ?? generatedId}
          className={cn('h-full w-full')}
          particlesLoaded={particlesLoaded}
          options={createSparklesOptions({
            background,
            particleColor,
            particleDensity,
            minSize,
            maxSize,
            speed,
          })}
        />
      )}
    </motion.div>
  );
};

interface SparklesProps {
  readonly className?: string;
  readonly density?: 'subtle' | 'normal' | 'dense';
}

export function Sparkles({ className, density = 'subtle' }: SparklesProps) {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    const checkTheme = () => {
      setIsDark(document.documentElement.classList.contains('dark'));
    };

    checkTheme();

    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => observer.disconnect();
  }, []);

  const densityMap = {
    subtle: 30,
    normal: 50,
    dense: 100,
  };

  const particleColor = isDark ? '#A78BFA' : '#7C3AED';

  return (
    <div
      className={cn('pointer-events-none fixed inset-0 overflow-hidden', className)}
      style={{ zIndex: 1 }}
    >
      <SparklesCore
        background="transparent"
        minSize={isDark ? 0.4 : 0.6}
        maxSize={isDark ? 1.4 : 1.8}
        particleDensity={densityMap[density]}
        particleColor={particleColor}
        speed={2}
        className="h-full w-full"
      />
    </div>
  );
}
