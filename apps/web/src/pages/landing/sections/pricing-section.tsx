import { useTranslation } from 'react-i18next';
import useEmblaCarousel from 'embla-carousel-react';
import { CheckCircle } from 'lucide-react';

import { Button } from '@/components/ui';

export function PricingSection() {
  const { t } = useTranslation();
  const [emblaRef] = useEmblaCarousel({ align: 'start', containScroll: 'trimSnaps' });

  const betaFeatures = [
    t('landing.pricing.beta.features.modules'),
    t('landing.pricing.beta.features.support'),
    t('landing.pricing.beta.features.influence'),
    t('landing.pricing.beta.features.price'),
  ];

  const publicFeatures = [
    t('landing.pricing.public.features.modules'),
    t('landing.pricing.public.features.support'),
    t('landing.pricing.public.features.university'),
    t('landing.pricing.public.features.invoice'),
  ];

  const privateFeatures = [
    t('landing.pricing.private.features.modules'),
    t('landing.pricing.private.features.support'),
    t('landing.pricing.private.features.sla'),
    t('landing.pricing.private.features.custom'),
  ];

  const contactEmail = import.meta.env.VITE_CONTACT_EMAIL ?? 'contact@odinlascience.fr';

  const handleContact = () => {
    globalThis.location.href = `mailto:${contactEmail}?subject=OLS - Demande de licences`;
  };

  const plans = [
    {
      title: t('landing.pricing.beta.title'),
      price: `${t('landing.pricing.beta.price')}€`,
      period: t('landing.pricing.perSeat'),
      features: betaFeatures,
      cta: t('landing.pricing.ctaContact'),
      featured: false,
      badge: t('landing.pricing.beta.badge'),
      onCta: handleContact,
      variant: 'outline' as const,
    },
    {
      title: t('landing.pricing.public.title'),
      price: `${t('landing.pricing.public.price')}€`,
      period: t('landing.pricing.perSeat'),
      features: publicFeatures,
      cta: t('landing.pricing.ctaContact'),
      featured: true,
      onCta: handleContact,
      variant: 'default' as const,
    },
    {
      title: t('landing.pricing.private.title'),
      price: `${t('landing.pricing.private.price')}€`,
      period: t('landing.pricing.perSeat'),
      features: privateFeatures,
      cta: t('landing.pricing.ctaContact'),
      featured: false,
      onCta: handleContact,
      variant: 'outline' as const,
    },
  ];

  return (
    <div data-section id="pricing" className="bg-section-alt">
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
              style={{ marginBottom: 'clamp(0.125rem, 0.5dvh, 0.25rem)' }}
            >
              {t('landing.pricing.title')}
            </h2>
            <p data-anim="2" className="text-sm text-muted-foreground sm:text-base">
              {t('landing.pricing.subtitle')}
            </p>
          </div>

          {/* Desktop: grid with animations */}
          <div className="hidden gap-4 lg:grid lg:grid-cols-3">
            {plans.map((plan, i) => (
              <PricingCard key={plan.title} plan={plan} animIndex={i + 3} animate />
            ))}
          </div>

          {/* Mobile: embla carousel — no IO animations (cards are off-screen horizontally) */}
          <div className="lg:hidden" ref={emblaRef}>
            <div className="flex gap-3">
              {plans.map((plan, i) => (
                <div key={plan.title} className="min-w-0 flex-[0_0_80%]">
                  <PricingCard plan={plan} animIndex={i + 3} />
                </div>
              ))}
            </div>
          </div>

          <p
            data-anim="6"
            className="mx-auto mt-3 max-w-2xl text-left text-xs font-medium text-muted-foreground italic lg:mt-6 lg:text-sm"
          >
            {t('landing.pricing.discount')}
          </p>
        </div>
      </div>
    </div>
  );
}

interface PricingCardProps {
  plan: {
    title: string;
    price: string;
    period: string;
    features: string[];
    cta: string;
    featured: boolean;
    badge?: string;
    onCta?: () => void;
    variant: 'default' | 'outline';
  };
  animIndex: number;
  animate?: boolean;
}

function PricingCard({ plan, animIndex, animate }: Readonly<PricingCardProps>) {
  return (
    <div
      {...(animate ? { 'data-anim': animIndex } : {})}
      className={`flex h-full flex-col rounded-xl p-4 backdrop-blur-xl transition-all duration-300 lg:p-6 ${
        plan.featured
          ? 'relative border-2 border-primary bg-primary/[0.03] hover:border-primary/80 hover:bg-primary/[0.06]'
          : 'border border-border/30 bg-muted/[0.15] hover:border-primary/30 hover:bg-primary/[0.03]'
      }`}
    >
      {plan.badge && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-primary-foreground uppercase">
          {plan.badge}
        </div>
      )}
      <h3
        {...(animate ? { 'data-anim-fade': '' } : {})}
        className="mb-1 text-base font-bold text-foreground lg:text-lg"
      >
        {plan.title}
      </h3>
      <div
        {...(animate ? { 'data-anim-blur': '' } : {})}
        className="mb-3 text-2xl font-extrabold text-foreground lg:text-3xl"
      >
        {plan.price}
        {plan.period && (
          <span className="ml-1 text-xs font-normal text-muted-foreground lg:text-sm">
            {plan.period}
          </span>
        )}
      </div>
      <ul className="mb-4 flex-grow space-y-1.5">
        {plan.features.map((f, i) => (
          <li
            key={f}
            {...(animate ? { 'data-anim-row': i + 1 } : {})}
            className="flex items-center gap-1.5 text-xs text-muted-foreground lg:text-sm"
          >
            <CheckCircle className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={1.5} />
            {f}
          </li>
        ))}
      </ul>
      <Button
        {...(animate ? { 'data-anim-fade': '', style: { transitionDelay: '0.5s' } } : {})}
        variant={plan.variant}
        className="w-full rounded-xl"
        onClick={plan.onCta}
      >
        {plan.cta}
      </Button>
    </div>
  );
}
