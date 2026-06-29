import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Filter, type LucideIcon } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { cn } from '@/lib/utils';

import { SlidePanel } from '../shared/slide-panel';
import { useModuleLayout } from './module-layout-context';

// ═══════════════════════════════════════════════════════════════════════════
// MODULE SIDEBAR - Collapsible sidebar with accordion sections
// ═══════════════════════════════════════════════════════════════════════════

interface ModuleSidebarProps {
  readonly children: ReactNode;
  readonly className?: string;
  readonly width?: number;
}

export function ModuleSidebar({ children, className, width = 320 }: ModuleSidebarProps) {
  const { t } = useTranslation();
  const { sidebarOpen, setSidebarOpen } = useModuleLayout();

  return (
    <>
      {/* Mobile: Slide panel from left */}
      <div className="lg:hidden">
        <SlidePanel
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          side="left"
          title={t('common.filters')}
          icon={Filter}
          showOverlay={true}
        >
          <div className="space-y-2 p-4">{children}</div>
        </SlidePanel>
      </div>

      {/* Desktop: Static sidebar */}
      <AnimatePresence mode="wait">
        {sidebarOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className={cn(
              'hidden flex-shrink-0 flex-col lg:flex',
              'surface-high',
              'border-r border-border/50',
              'overflow-hidden',
              className,
            )}
          >
            <div className="flex-1 space-y-2 overflow-y-auto p-4">{children}</div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Sidebar Section (Accordion) ───
interface SidebarSectionProps {
  title: string;
  icon?: LucideIcon;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
}

export function SidebarSection({
  title,
  defaultOpen = true,
  children,
  className,
}: Readonly<SidebarSectionProps>) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className={cn('overflow-hidden rounded-xl', className)}>
      {/* Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className={cn(
          'flex w-full items-center justify-between',
          'rounded-lg px-3 py-2.5',
          'text-sm font-medium text-muted-foreground',
          'transition-colors hover:bg-muted/50',
          'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        )}
      >
        <span>{title}</span>
        <ChevronDown
          className={cn('h-4 w-4 transition-transform duration-200', isOpen && 'rotate-180')}
        />
      </button>

      {/* Content */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="p-2 pt-1">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Attach section to sidebar
ModuleSidebar.Section = SidebarSection;
