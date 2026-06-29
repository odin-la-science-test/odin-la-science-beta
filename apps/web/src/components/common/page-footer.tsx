import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { APP_VERSION } from '@/lib/app-version';

interface PageFooterProps {
  showVersion?: boolean;
  className?: string;
}

export function PageFooter({ showVersion = false, className }: Readonly<PageFooterProps>) {
  const { t } = useTranslation();
  const year = new Date().getFullYear();

  return (
    <footer className={`py-6 text-center text-xs text-muted-foreground/40 ${className ?? ''}`}>
      <div>
        &copy; {year} {t('common.appName')}
        {showVersion && (
          <>
            {' '}
            &middot; {'v'}
            {APP_VERSION}
          </>
        )}
      </div>
      <div className="mt-2 flex items-center justify-center gap-3">
        <Link to="/mentions-legales" className="transition-colors hover:text-muted-foreground">
          {t('legal.footerMentions')}
        </Link>
        <span>&middot;</span>
        <Link to="/terms" className="transition-colors hover:text-muted-foreground">
          {t('legal.footerTerms')}
        </Link>
        <span>&middot;</span>
        <Link to="/privacy" className="transition-colors hover:text-muted-foreground">
          {t('legal.footerPrivacy')}
        </Link>
      </div>
    </footer>
  );
}
