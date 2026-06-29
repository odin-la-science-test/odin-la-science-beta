import { useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';

import { getAccentForPath } from '@/lib/accent-colors';
import { cn } from '@/lib/utils';

export function ItemBadge({ count }: Readonly<{ count: number }>) {
  const { pathname } = useLocation();
  const accentColor = getAccentForPath(pathname);

  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0 }}
          className={cn(
            'absolute -top-0.5 -right-0.5 flex items-center justify-center',
            'h-4 min-w-[16px] rounded-full px-1',
            accentColor ? 'text-white' : 'bg-primary text-primary-foreground',
            'text-[9px] leading-none font-bold',
          )}
          style={accentColor ? { backgroundColor: accentColor } : undefined}
        >
          {count > 99 ? '99+' : count}
        </motion.span>
      )}
    </AnimatePresence>
  );
}
