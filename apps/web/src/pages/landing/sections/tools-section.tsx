import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { cn } from '@/lib/utils';

import { AtlasMockup } from './atlas-mockup';
import { LabMockup } from './lab-mockup';
import { BrowserFrame } from './tools-primitives';

/* ═══════════════════════════════════════════════════════════════════════════
   TOOLS SECTIONS — Munin Atlas & Hugin Lab showcases
   One layout, three data sites: a platform-showcase row (logo + copy column and
   a BrowserFrame-wrapped mockup), with `reversed` flipping the lg column order
   and `altBackground` toggling the alternating section gradient (AgDR-0154 §3).
   ═══════════════════════════════════════════════════════════════════════════ */

interface PlatformShowcaseRowProps {
  readonly logoSrc: string;
  readonly titleKey: string;
  readonly descKey: string;
  readonly url: string;
  readonly mockup: ReactNode;
  /** lg: render the mockup before the copy column (Lab row). */
  readonly reversed?: boolean;
  /** Apply the alternating section-gradient background (Atlas row). */
  readonly altBackground?: boolean;
}

function PlatformShowcaseRow({
  logoSrc,
  titleKey,
  descKey,
  url,
  mockup,
  reversed = false,
  altBackground = false,
}: PlatformShowcaseRowProps) {
  const { t } = useTranslation();

  return (
    <div data-section className={altBackground ? 'bg-section-alt' : undefined}>
      <div className="lg:px-8">
        <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-5 lg:items-center lg:gap-10">
          <div
            className={cn('px-4 sm:px-6 lg:col-span-2 lg:px-0', reversed && 'lg:order-2')}
            style={{ marginBottom: 'clamp(1rem, 3dvh, 2rem)' }}
          >
            <div
              data-anim="1"
              className="flex items-center gap-3"
              style={{ marginBottom: 'clamp(0.5rem, 1.5dvh, 1rem)' }}
            >
              <img src={logoSrc} alt="" aria-hidden className="h-10 w-10 shrink-0" />
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
                {t(titleKey)}
              </h2>
            </div>
            <p data-anim="2" className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t(descKey)}
            </p>
          </div>
          <div
            data-anim-scale
            className={cn(
              'rounded-xl px-4 transition-all duration-500 hover:brightness-110 sm:px-6 lg:col-span-3 lg:px-0',
              reversed && 'lg:order-1',
            )}
          >
            <BrowserFrame url={url}>{mockup}</BrowserFrame>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ToolsSection() {
  return (
    <PlatformShowcaseRow
      altBackground
      logoSrc="/logos/munin.svg"
      titleKey="landing.tools.muninAtlas.title"
      descKey="landing.tools.muninAtlas.description"
      url="odinlascience.fr/atlas"
      mockup={<AtlasMockup />}
    />
  );
}

export function ToolsSection2() {
  return (
    <PlatformShowcaseRow
      reversed
      logoSrc="/logos/hugin.svg"
      titleKey="landing.tools.huginLab.title"
      descKey="landing.tools.huginLab.description"
      url="odinlascience.fr/lab"
      mockup={<LabMockup />}
    />
  );
}
