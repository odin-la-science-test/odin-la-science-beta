import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ArrowLeft, Home } from 'lucide-react';

import { ErrorPageLayout } from '@/components/common';
import { Button } from '@/components/ui';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <ErrorPageLayout
      bigText="404"
      bigTextClassName="mb-4 text-[10rem] sm:text-[12rem]"
      heading={t('errors.pageNotFound')}
      description={t('errors.pageNotFoundDesc')}
      actions={
        <>
          <Button asChild variant="default" size="lg">
            <Link to="/">
              <Home className="h-4 w-4" />
              {t('errors.goHome')}
            </Link>
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={() => window.history.back()}>
            <ArrowLeft className="h-4 w-4" />
            {t('common.back')}
          </Button>
        </>
      }
    />
  );
}
