import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ArrowRight, LayoutDashboard } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { useTabsStore } from '@/stores';

// ═══════════════════════════════════════════════════════════════════════════
// RESUME WORKSPACE BUTTON
// Shown on landing pages (/, /atlas, /lab) when the user has open tabs.
// Navigates back to the last active tab.
// ═══════════════════════════════════════════════════════════════════════════

interface ResumeWorkspaceButtonProps {
  className?: string;
}

export function ResumeWorkspaceButton({ className }: Readonly<ResumeWorkspaceButtonProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tabs, activeTabId } = useTabsStore();

  const hasOpenTabs = tabs.length > 0;

  const handleResume = () => {
    const activeTab = tabs.find((tab) => tab.id === activeTabId) ?? tabs[tabs.length - 1];
    if (activeTab) {
      void navigate(activeTab.path);
    }
  };

  // Show only up to 3 tab icons as preview
  const previewTabs = tabs.slice(0, 3);
  const extraCount = tabs.length - 3;

  return (
    <AnimatePresence>
      {hasOpenTabs && (
        <motion.button
          onClick={handleResume}
          aria-label={t('workspace.resume')}
          initial={{ opacity: 0, y: 8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.97 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className={`group flex items-center gap-2 rounded-xl border border-border/40 glass-muted px-3 py-1.5 transition-all duration-200 hover:border-border/70 ${className ?? ''}`}
        >
          {/* Mobile: icon + tab count badge only */}
          <div className="flex items-center gap-1.5 sm:hidden">
            <LayoutDashboard
              className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-foreground"
              strokeWidth={1.5}
            />
            {tabs.length > 0 && (
              <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary/20 px-1 text-[10px] font-semibold text-primary">
                {tabs.length}
              </span>
            )}
          </div>

          {/* Desktop: full preview */}
          <div className="hidden items-center gap-2 sm:flex">
            <LayoutDashboard
              className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-foreground"
              strokeWidth={1.5}
            />
            <div className="flex items-center -space-x-1">
              {previewTabs.map((tab) => (
                <div
                  key={tab.id}
                  className="flex h-5 w-5 items-center justify-center rounded-md border border-border/50 bg-muted/80 ring-1 ring-background"
                >
                  <DynamicIcon name={tab.icon} className="h-3 w-3 text-muted-foreground" />
                </div>
              ))}
              {extraCount > 0 && (
                <div className="flex h-5 w-5 items-center justify-center rounded-md border border-border/50 bg-muted/80 ring-1 ring-background">
                  <span className="text-[9px] font-medium text-muted-foreground">
                    +{extraCount}
                  </span>
                </div>
              )}
            </div>
            <span className="text-xs text-muted-foreground transition-colors group-hover:text-foreground">
              {t('workspace.resume')}
            </span>
            <ArrowRight
              className="h-3.5 w-3.5 text-muted-foreground/60 transition-all group-hover:translate-x-0.5 group-hover:text-foreground"
              strokeWidth={1.5}
            />
          </div>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
