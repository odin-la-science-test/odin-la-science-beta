import { useTranslation } from 'react-i18next';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { Home, RefreshCw } from 'lucide-react';

import { ErrorPageLayout } from '@/components/common';
import { Button } from '@/components/ui';
import { logger } from '@/lib/logger';

export function ErrorPage() {
  const { t } = useTranslation();
  const error = useRouteError();

  // Log for debugging — never show raw details to users
  logger.error('[ErrorPage]', error);

  let heading: string;
  let description: string;

  if (isRouteErrorResponse(error)) {
    if (error.status === 404) {
      heading = t('errors.pageNotFound');
      description = t('errors.pageNotFoundDesc');
    } else {
      heading = t('errors.serverError');
      description = t('errors.generic');
    }
  } else {
    heading = t('errors.unexpected');
    description = t('errors.generic');
  }

  return (
    <ErrorPageLayout
      bigText={t('errors.oops')}
      bigTextClassName="mb-6 text-6xl sm:text-8xl"
      heading={heading}
      headingClassName="text-destructive"
      description={description}
      actions={
        <>
          <Button asChild variant="default" size="lg">
            <Link to="/">
              <Home className="mr-2 h-4 w-4" />
              {t('common.home')}
            </Link>
          </Button>

          <Button variant="outline" size="lg" onClick={() => window.location.reload()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            {t('common.retry')}
          </Button>
        </>
      }
    />
  );
}
