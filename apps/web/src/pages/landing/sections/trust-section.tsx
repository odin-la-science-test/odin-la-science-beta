import { useTranslation } from 'react-i18next';

import { AnimatedCounter } from '../components';

const PARTNERS = ['landing.trust.partners.bioEcoAgro', 'landing.trust.partners.univLille'] as const;

const STATS = [
  {
    target: 15,
    suffix: '+',
    labelKey: 'landing.hero.stats.modules',
    size: 'text-5xl sm:text-6xl lg:text-7xl',
    offset: 'lg:-mt-4',
  },
  {
    target: 10,
    suffix: '+',
    labelKey: 'landing.hero.stats.security',
    size: 'text-4xl sm:text-5xl lg:text-6xl',
    offset: 'lg:mt-8',
  },
  {
    target: 4,
    suffix: '+',
    labelKey: 'landing.hero.stats.disciplines',
    size: 'text-5xl sm:text-6xl lg:text-7xl',
    offset: 'lg:-mt-2',
  },
];

export function TrustSection() {
  const { t } = useTranslation();

  return (
    <div data-section className="bg-section-alt">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          {/* Partners */}
          <div
            data-anim="1"
            className="text-center"
            style={{ marginBottom: 'clamp(1.5rem, 4dvh, 2.5rem)' }}
          >
            <p className="mb-3 text-[10px] font-bold tracking-[0.2em] text-primary/90 uppercase sm:text-xs">
              {t('landing.trust.title')}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-8">
              {PARTNERS.map((key) => (
                <span
                  key={key}
                  className="text-base font-semibold text-muted-foreground sm:text-lg lg:text-xl"
                >
                  {t(key)}
                </span>
              ))}
            </div>
          </div>

          {/* Stats — different sizes, offset, staggered */}
          <div
            className="flex flex-wrap items-end justify-center"
            style={{ gap: 'clamp(1.5rem, 5dvh, 5rem)' }}
          >
            {STATS.map(({ target, suffix, labelKey, size, offset }, i) => (
              <div
                key={labelKey}
                data-anim={i + 2}
                className={`text-center ${offset} cursor-default transition-transform duration-300 hover:scale-110`}
              >
                <span className={`${size} block leading-none font-extrabold text-primary`}>
                  <AnimatedCounter target={target} suffix={suffix} duration={2} />
                </span>
                <p className="mt-2 text-[10px] tracking-wider text-muted-foreground/60 uppercase sm:text-xs lg:text-sm">
                  {t(labelKey)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
