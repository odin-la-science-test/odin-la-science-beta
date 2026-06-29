import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui';
import { useGuestLogin } from '@/hooks';

/** 1 block — simple centered CTA */
export function CtaSection() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { mutate: loginAsGuest, isPending: isGuestPending } = useGuestLogin();

  return (
    <div data-section data-testid="cta-section">
      <div data-block className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-left">
          <h2
            data-anim-blur
            className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl lg:text-4xl"
            style={{ marginBottom: 'clamp(0.5rem, 2dvh, 1rem)' }}
          >
            {t('landing.cta.title')}
          </h2>
          <p
            data-anim="2"
            className="max-w-md text-left text-sm text-muted-foreground sm:text-base"
            style={{ marginBottom: 'clamp(1.5rem, 4dvh, 2rem)' }}
          >
            {t('landing.cta.subtitle')}
          </p>
          <div data-anim="3" className="flex flex-col items-start justify-start gap-3 sm:flex-row">
            <Button
              size="lg"
              className="btn-shine w-full rounded-xl sm:w-auto"
              onClick={() => void navigate('/register')}
            >
              {t('landing.cta.button')}
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Button>
            <Button
              variant="ghost"
              size="lg"
              className="w-full sm:w-auto"
              onClick={() => loginAsGuest()}
              loading={isGuestPending}
            >
              {t('landing.cta.tryGuest')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
