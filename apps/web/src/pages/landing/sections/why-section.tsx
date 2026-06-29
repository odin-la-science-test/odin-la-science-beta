import { useTranslation } from 'react-i18next';
import { Check, X } from 'lucide-react';

const COMPARISONS = [
  {
    beforeKey: 'landing.why.comparisons.tools.before',
    afterKey: 'landing.why.comparisons.tools.after',
  },
  {
    beforeKey: 'landing.why.comparisons.data.before',
    afterKey: 'landing.why.comparisons.data.after',
  },
  {
    beforeKey: 'landing.why.comparisons.knowledge.before',
    afterKey: 'landing.why.comparisons.knowledge.after',
  },
  {
    beforeKey: 'landing.why.comparisons.tracking.before',
    afterKey: 'landing.why.comparisons.tracking.after',
  },
  {
    beforeKey: 'landing.why.comparisons.aiTrust.before',
    afterKey: 'landing.why.comparisons.aiTrust.after',
  },
  {
    beforeKey: 'landing.why.comparisons.sovereignty.before',
    afterKey: 'landing.why.comparisons.sovereignty.after',
  },
];

export function WhySection() {
  const { t } = useTranslation();

  return (
    <div data-section className="bg-section-alt">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          {/* Title */}
          <div
            className="mx-auto max-w-2xl text-left"
            style={{ marginBottom: 'clamp(0.5rem, 2dvh, 2.5rem)' }}
          >
            <h2
              data-anim="1"
              className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl"
              style={{ marginBottom: 'clamp(0.25rem, 1dvh, 0.5rem)' }}
            >
              {t('landing.why.title')}
            </h2>
            <p data-anim="2" className="text-sm text-muted-foreground sm:text-base">
              {t('landing.why.subtitle')}
            </p>
          </div>

          {/* Before / After side by side */}
          <div
            className="grid grid-cols-1 items-stretch lg:grid-cols-2"
            style={{ gap: 'clamp(0.5rem, 2dvh, 1.5rem)' }}
          >
            {/* Before */}
            <div
              data-anim-scale
              className="relative overflow-hidden rounded-2xl border border-destructive/10 bg-destructive/[0.03] backdrop-blur-xl lg:-rotate-1"
              style={{ padding: 'clamp(0.625rem, 2dvh, 1.5rem)' }}
            >
              <div className="absolute top-0 right-0 h-32 w-32 [transform:translateZ(0)] rounded-full bg-destructive/5 blur-[60px]" />
              <div className="relative">
                <div
                  className="flex items-center gap-2"
                  style={{ marginBottom: 'clamp(0.375rem, 1.2dvh, 1.25rem)' }}
                >
                  <X className="h-4 w-4 text-destructive/40" strokeWidth={2} />
                  <span className="text-xs font-bold tracking-wider text-destructive/40 uppercase">
                    {t('landing.why.before')}
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'clamp(0.25rem, 1dvh, 0.5rem)',
                  }}
                >
                  {COMPARISONS.map(({ beforeKey }, i) => (
                    <div
                      key={beforeKey}
                      data-anim-row={i + 1}
                      className="flex items-center gap-2 rounded-lg border border-destructive/8 bg-destructive/5 transition-all duration-200 hover:-translate-y-0.5 hover:bg-destructive/8"
                      style={{ padding: 'clamp(0.375rem, 1.2dvh, 0.625rem)' }}
                    >
                      <X className="h-3 w-3 shrink-0 text-destructive/25" strokeWidth={2} />
                      <span className="text-xs text-muted-foreground/50 line-through sm:text-sm">
                        {t(beforeKey)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* After */}
            <div
              data-anim-scale
              className="relative overflow-hidden rounded-2xl border border-primary/15 bg-primary/[0.03] backdrop-blur-xl lg:rotate-1"
              style={{ padding: 'clamp(0.625rem, 2dvh, 1.5rem)', transitionDelay: '0.15s' }}
            >
              <div className="absolute bottom-0 left-0 h-32 w-32 [transform:translateZ(0)] rounded-full bg-primary/5 blur-[60px]" />
              <div className="relative">
                <div
                  className="flex items-center gap-2"
                  style={{ marginBottom: 'clamp(0.375rem, 1.2dvh, 1.25rem)' }}
                >
                  <Check className="h-4 w-4 text-primary/60" strokeWidth={2} />
                  <span className="text-xs font-bold tracking-wider text-primary/50 uppercase">
                    {t('landing.why.after')}
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'clamp(0.25rem, 1dvh, 0.5rem)',
                  }}
                >
                  {COMPARISONS.map(({ afterKey }, i) => (
                    <div
                      key={afterKey}
                      data-anim-row={i + 1}
                      className="flex items-center gap-2 rounded-lg border border-primary/10 bg-primary/5 transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary/8"
                      style={{ padding: 'clamp(0.375rem, 1.2dvh, 0.625rem)' }}
                    >
                      <Check className="h-3 w-3 shrink-0 text-primary/40" strokeWidth={2} />
                      <span className="text-xs font-medium text-foreground sm:text-sm">
                        {t(afterKey)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
