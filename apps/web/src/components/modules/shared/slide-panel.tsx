import { type ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { type LucideIcon, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// SLIDE PANEL - Reusable slide-in overlay panel
//
// Used for mobile sidebars (module-sidebar) and full-screen editors
// (calendar-event-editor). For app-level sidebar panels, prefer
// the panel-registry-store system instead.
// ═══════════════════════════════════════════════════════════════════════════

interface SlidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  side?: 'left' | 'right';
  title?: string;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
  showHeader?: boolean;
  showOverlay?: boolean;
}

export function SlidePanel({
  isOpen,
  onClose,
  side = 'right',
  title,
  icon: Icon,
  children,
  className,
  showHeader = true,
  showOverlay = false,
}: Readonly<SlidePanelProps>) {
  const { t } = useTranslation();
  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  const xAnimation = side === 'left' ? '-100%' : '100%';

  return (
    <>
      {/* Overlay (optional) */}
      {showOverlay && (
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-background/80"
              onClick={onClose}
            />
          )}
        </AnimatePresence>
      )}

      {/* Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ x: xAnimation, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: xAnimation, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className={cn(
              'fixed top-0 bottom-0 z-50',
              side === 'left' ? 'left-0' : 'right-0',
              'w-full max-w-md',
              'glass-overlay',
              side === 'left' ? 'border-r' : 'border-l',
              'border-border/50',
              'shadow-2xl',
              'flex flex-col',
              className,
            )}
          >
            {/* Header */}
            {showHeader && (
              <div className="flex items-center justify-between gap-4 border-b border-border/50 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  {Icon && (
                    <div className="shrink-0 rounded-lg bg-primary/10 p-2">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                  )}
                  {title && <h2 className="truncate text-lg font-semibold">{title}</h2>}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  aria-label={t('common.close')}
                  className="shrink-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}

            {/* Content */}
            <div className="flex-1 overflow-y-auto">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
