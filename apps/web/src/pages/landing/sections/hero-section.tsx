import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui';
import { useGuestLogin } from '@/hooks';

export function HeroSection() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { mutate: loginAsGuest, isPending: isGuestPending } = useGuestLogin();

  return (
    <div data-section data-testid="hero-section">
      <div data-block className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-left">
          <span
            data-anim="1"
            className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-primary/90 uppercase"
            style={{ marginBottom: 'clamp(0.5rem, 2dvh, 1rem)' }}
          >
            {t('landing.hero.tagline')}
          </span>

          <h1
            data-anim-blur
            className="text-3xl leading-[1.1] font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-7xl"
            style={{ marginBottom: 'clamp(0.75rem, 3dvh, 1.5rem)' }}
          >
            {t('landing.hero.titleStart')}
            <br />
            <span className="gradient-animated">{t('landing.hero.flip.hand')}</span>
          </h1>

          <p
            data-anim="3"
            className="max-w-xl text-left text-sm leading-relaxed text-muted-foreground sm:text-base lg:text-lg"
            style={{ marginBottom: 'clamp(1.5rem, 4dvh, 2.5rem)' }}
          >
            {t('landing.hero.description')}
          </p>

          <div
            data-anim="4"
            className="flex max-w-xs flex-col items-start justify-start gap-3 sm:max-w-none sm:flex-row"
          >
            <Button
              size="lg"
              className="btn-shine w-full rounded-xl sm:w-auto sm:min-w-[180px]"
              onClick={() => void navigate('/register')}
            >
              {t('landing.nav.start')}
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Button>
            <Button
              variant="secondary"
              size="lg"
              className="w-full rounded-xl sm:w-auto sm:min-w-[180px]"
              onClick={() => loginAsGuest()}
              loading={isGuestPending}
            >
              {t('landing.hero.tryGuest')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
