import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { cn } from '@/lib/utils';
import { useThemeStore } from '@/stores';

interface LogoProps {
  size?: number;
  className?: string;
  animate?: boolean;
}

export function Logo({ size = 100, className, animate = true }: Readonly<LogoProps>) {
  const { t } = useTranslation();
  const theme = useThemeStore((state) => state.theme);
  const logoSrc = theme === 'light' ? '/logo2_no_padding.webp' : '/logo_no_padding.webp';

  const Component = animate ? motion.img : 'img';

  return (
    <Component
      src={logoSrc}
      alt={t('common.logoAlt', { name: t('common.appName') })}
      width={size}
      height={size}
      className={cn('object-contain drop-shadow-2xl', className)}
      {...(animate && {
        initial: { scale: 0.8, opacity: 0 },
        animate: { scale: 1, opacity: 1 },
        transition: { duration: 0.5, ease: 'easeOut' },
      })}
    />
  );
}
