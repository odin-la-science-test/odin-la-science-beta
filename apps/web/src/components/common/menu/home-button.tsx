import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { Logo } from '@/components/common/logo';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { cn } from '@/lib/utils';

interface HomeButtonProps {
  isCompact: boolean;
  onClose: () => void;
}

export function HomeButton({ isCompact, onClose }: Readonly<HomeButtonProps>) {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={() => {
            void navigate('/');
            onClose();
          }}
          className={cn(
            'flex items-center justify-center rounded-sm transition-colors',
            'hover:bg-muted/40',
            isCompact ? 'h-5 w-5' : 'h-6 w-6',
          )}
        >
          <Logo size={isCompact ? 14 : 16} animate={false} className="drop-shadow-none" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{t('common.home')}</TooltipContent>
    </Tooltip>
  );
}
