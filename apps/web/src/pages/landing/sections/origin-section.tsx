import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Mascot3D, MascotField, type MascotKey } from '../components';

const STEPS = [
  { titleKey: 'landing.origin.problem.title', descKey: 'landing.origin.problem.description' },
  { titleKey: 'landing.origin.team.title', descKey: 'landing.origin.team.description' },
  { titleKey: 'landing.origin.mission.title', descKey: 'landing.origin.mission.description' },
] as const;

interface MascotItem {
  key: MascotKey;
  alt: string;
  rotate: string;
  position: string;
  side: 'left' | 'right';
}

const MASCOTS: MascotItem[] = [
  {
    key: 'bacteria',
    alt: 'Bactériologie',
    rotate: '-rotate-3',
    position: 'top-2 left-0',
    side: 'left',
  },
  {
    key: 'mushroom',
    alt: 'Mycologie',
    rotate: 'rotate-2',
    position: 'top-2 right-0',
    side: 'right',
  },
  { key: 'flask', alt: 'Lab', rotate: '-rotate-1', position: 'bottom-12 left-0', side: 'left' },
  {
    key: 'atom',
    alt: 'Immunologie',
    rotate: 'rotate-3',
    position: 'bottom-12 right-0',
    side: 'right',
  },
];

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof globalThis.window === 'undefined' ? false : globalThis.window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mq = globalThis.window.matchMedia(query);
    const handler = () => setMatches(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [query]);
  return matches;
}

export function OriginSection() {
  const { t } = useTranslation();
  const isDesktop = useMediaQuery('(min-width: 640px)');

  return (
    <div data-section className="bg-section-alt">
      <div className="px-4 sm:px-6 lg:px-8">
        <MascotField className="relative mx-auto max-w-4xl">
          {isDesktop ? (
            // Desktop: 4-corner floating 3D mascots
            MASCOTS.map(({ key, alt, rotate, position, side }, i) => (
              <div
                key={key}
                data-anim-pop={i + 1}
                className={`mascot-3d-wrap mascot-3d-from-${side} absolute ${position} ${rotate} z-10 h-14 w-14 lg:h-16 lg:w-16`}
              >
                <Mascot3D mascot={key} alt={alt} direction={side === 'left' ? 1 : -1} />
              </div>
            ))
          ) : (
            // Mobile: mascots row above the title
            <div className="mb-2 flex justify-center gap-1">
              {MASCOTS.map(({ key, alt, rotate, side }, i) => (
                <div
                  key={key}
                  data-anim-pop={i + 1}
                  className={`mascot-3d-wrap mascot-3d-from-${side} h-10 w-10 ${rotate}`}
                >
                  <Mascot3D mascot={key} alt={alt} direction={side === 'left' ? 1 : -1} />
                </div>
              ))}
            </div>
          )}

          {/* Content */}
          <div
            className="mx-auto max-w-2xl text-left"
            style={{ marginBottom: 'clamp(0.5rem, 2dvh, 1.5rem)' }}
          >
            <h2
              data-anim="1"
              className="mb-1 text-xl font-bold tracking-tight text-foreground sm:mb-2 sm:text-3xl lg:text-4xl"
            >
              {t('landing.origin.title')}
            </h2>
            <p data-anim="2" className="hidden text-sm text-muted-foreground sm:block sm:text-base">
              {t('landing.origin.subtitle')}
            </p>
          </div>

          <div className="relative mx-auto max-w-2xl space-y-3 pl-5 sm:space-y-5">
            {/* Animated border line */}
            <div className="anim-draw-line absolute top-0 bottom-0 left-0 w-px bg-primary/20" />
            {STEPS.map(({ titleKey, descKey }, i) => (
              <div key={titleKey} data-anim={i + 3}>
                <h3 className="mb-1 text-base font-semibold text-foreground sm:text-lg">
                  {t(titleKey)}
                </h3>
                <p className="text-sm leading-snug text-muted-foreground sm:text-base sm:leading-relaxed">
                  {t(descKey)}
                </p>
              </div>
            ))}
          </div>
        </MascotField>
      </div>
    </div>
  );
}
