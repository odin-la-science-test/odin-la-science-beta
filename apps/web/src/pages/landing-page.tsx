import { useRef } from 'react';

import {
  LandingFooter,
  LandingMeshBg,
  LandingNav,
  LandingPostShowcaseBg,
  LogoPattern,
  ScrollDots,
} from './landing/components';
import { useFullpageScroll } from './landing/hooks/use-fullpage-scroll';
import {
  CtaSection,
  HeroSection,
  ModulesSection,
  OriginSection,
  PricingSection,
  SecuritySection,
  ShowcaseSection,
  ToolsSection,
  ToolsSection2,
  TrustSection,
  WhySection,
} from './landing/sections';

// ═══════════════════════════════════════════════════════════════════════════
// LANDING PAGE
// Desktop: scroll by section. Mobile: scroll by block.
// ═══════════════════════════════════════════════════════════════════════════

export function LandingPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { activeIndex, scrollToIndex, getTotalStops } = useFullpageScroll(containerRef);

  return (
    <div className="relative text-foreground">
      <LandingNav activeIndex={activeIndex} onNavigate={scrollToIndex} />
      <ScrollDots
        activeIndex={activeIndex}
        totalSections={getTotalStops()}
        footerIndex={getTotalStops() - 1}
        onDotClick={scrollToIndex}
      />

      <div ref={containerRef} className="relative h-dvh overflow-y-auto scroll-smooth">
        {/* Background effects */}
        <LandingMeshBg />
        <LandingPostShowcaseBg />
        <div className="pointer-events-none absolute top-[15%] left-1/2 z-0 h-[400px] w-[600px] [transform:translateX(-50%)_translateZ(0)] rounded-full bg-primary/8 blur-[150px]" />
        <div className="pointer-events-none absolute right-0 bottom-0 left-0 z-0 h-dvh">
          <LogoPattern />
        </div>

        {/* Sections — each component manages its own data-section/data-block.
            Wrapped in <main> for the landmark; the footer stays a sibling so its
            <footer> keeps the top-level contentinfo role (AgDR-0141). */}
        <main className="contents">
          <HeroSection />
          <ShowcaseSection />
          <TrustSection />
          <WhySection />
          <ToolsSection />
          <ToolsSection2 />
          <ModulesSection />
          <SecuritySection />
          <OriginSection />
          <PricingSection />
          <CtaSection />
        </main>
        <div data-section className="flex flex-col">
          <LandingFooter />
        </div>
      </div>
    </div>
  );
}
