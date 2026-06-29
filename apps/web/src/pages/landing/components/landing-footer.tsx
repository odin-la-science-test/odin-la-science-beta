import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { Logo, PageFooter } from '@/components/common';
import { APP_VERSION } from '@/lib/app-version';

export function LandingFooter() {
  const { t } = useTranslation();

  return (
    <footer className="relative z-10 flex flex-1 flex-col bg-muted/30" data-testid="landing-footer">
      {/* Footer content */}
      <div className="border-t border-border/30">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-12 lg:px-8">
          <div className="mb-4 grid grid-cols-2 gap-x-8 gap-y-4 sm:mb-12 sm:gap-8 md:grid-cols-4">
            {/* Brand */}
            <div className="col-span-2 md:col-span-1">
              <div className="mb-2 flex items-center gap-2 sm:mb-4">
                <Logo size={24} animate={false} />
                <span className="text-sm font-bold text-foreground">{t('common.appName')}</span>
              </div>
              <p className="text-xs text-muted-foreground/60">v{APP_VERSION}</p>
            </div>

            {/* Product */}
            <div>
              <h4 className="mb-2 text-xs font-bold tracking-widest text-foreground uppercase sm:mb-4">
                {t('landing.footer.product.title')}
              </h4>
              <ul className="space-y-1.5 sm:space-y-2">
                <li>
                  <a
                    href="#security"
                    className="text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    {t('landing.nav.security')}
                  </a>
                </li>
                <li>
                  <a
                    href="#pricing"
                    className="text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    {t('landing.footer.product.pricing')}
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h4 className="mb-2 text-xs font-bold tracking-widest text-foreground uppercase sm:mb-4">
                {t('landing.footer.legal.title')}
              </h4>
              <ul className="space-y-1.5 sm:space-y-2">
                <li>
                  <Link
                    to="/mentions-legales"
                    className="text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    {t('landing.footer.legal.mentions')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className="text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    {t('landing.footer.legal.terms')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/privacy"
                    className="text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    {t('landing.footer.legal.privacy')}
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="border-t border-border/20 pt-4 sm:pt-6">
            <PageFooter showVersion className="py-0" />
          </div>
        </div>
      </div>

      {/* End signature — fills remaining space, centered */}
      <div
        className="pointer-events-none mb-[var(--section-py)] min-h-0 flex-1 opacity-[0.03] select-none"
        style={{
          backgroundImage: 'url(/logo_no_padding.webp)',
          backgroundSize: 'contain',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      />
    </footer>
  );
}
