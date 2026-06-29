import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

import { CycleProgress, DesktopFrame, LayoutIndicator, PhoneFrame } from './device-showcase-frames';
import { ClassicContent, IdeContent, MobileContent } from './device-showcase-layouts';
import { CYCLE_MS, type LayoutMode, LAYOUTS } from './device-showcase-tokens';

// ═══════════════════════════════════════════════════════════════════════════
// DEVICE SHOWCASE
//
// Animated 3D device mockups cycling between the 3 app layouts:
//   0 — IDE (desktop)      : title bar, activity bar, sidebars, tabs, status bar
//   1 — Classic (desktop)  : wide sidebar, nav bar, content card
//   2 — Mobile (phone)     : full-width content, bottom nav bar
// ═══════════════════════════════════════════════════════════════════════════

const CONTENT_MAP: Record<LayoutMode, () => React.ReactNode> = {
  ide: () => <IdeContent />,
  classic: () => <ClassicContent />,
  mobile: () => <MobileContent />,
};

export function DeviceShowcase() {
  const [active, setActive] = useState<LayoutMode>('ide');
  const [paused, setPaused] = useState(false);
  // The auto-cycle is a raw setInterval timer loop (not a motion/react `animate`
  // prop), so the app-root <MotionConfig reducedMotion="user"> does NOT cover
  // it. Gate it explicitly: when the user prefers reduced motion, never start
  // the looping timer — render a single static frame. Manual layout selection
  // via LayoutIndicator still works (WCAG 2.3.3).
  const reduced = useReducedMotion();

  const next = useCallback(() => {
    setActive((prev) => LAYOUTS[(LAYOUTS.indexOf(prev) + 1) % LAYOUTS.length]!);
  }, []);

  useEffect(() => {
    if (reduced || paused) return;
    const timer = setInterval(next, CYCLE_MS);
    return () => clearInterval(timer);
  }, [reduced, paused, next, active]);

  const handleSelect = (mode: LayoutMode) => {
    setActive(mode);
    setPaused(true);
    setTimeout(() => setPaused(false), 10000);
  };

  const isPhone = active === 'mobile';

  return (
    <div
      // Decorative fake-UI showcase — hide its populated-mockup text from
      // assistive tech (WCAG 2.2 SC 1.3.1 / 4.1.2, #797); same pattern as the
      // mascot canvas (mascot-3d.tsx). No interactive descendants.
      aria-hidden="true"
      className="flex flex-col items-center"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Fixed-height wrapper prevents layout shift between desktop/phone */}
      <div className="relative aspect-[16/9] w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            {isPhone ? (
              <div className="h-full py-[2%]">
                <div className="h-full" style={{ aspectRatio: '9/18' }}>
                  <PhoneFrame>{CONTENT_MAP[active]()}</PhoneFrame>
                </div>
              </div>
            ) : (
              <div className="flex h-full w-full items-center">
                <DesktopFrame>{CONTENT_MAP[active]()}</DesktopFrame>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <CycleProgress active={active} duration={paused ? 99999 : CYCLE_MS} />
      <LayoutIndicator active={active} onSelect={handleSelect} />
    </div>
  );
}
