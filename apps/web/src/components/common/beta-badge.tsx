import { useTranslation } from 'react-i18next';

import { IS_BETA } from '@/lib/app-version';

interface BetaBadgeProps {
  className?: string;
}

export function BetaBadge({ className }: Readonly<BetaBadgeProps>) {
  const { t } = useTranslation();

  if (!IS_BETA) return null;

  return (
    <span
      className={`inline-flex items-center rounded-full border border-warning/20 bg-warning/15 px-1.5 py-0.5 text-[9px] leading-none font-bold tracking-wider text-warning uppercase ${className ?? ''}`}
    >
      {t('beta.badge')}
    </span>
  );
}
