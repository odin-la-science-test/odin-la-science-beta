import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { useWorkspaceStore } from '@/stores';

import { BetaBadge } from './beta-badge';
import { Logo } from './logo';
import { ResumeWorkspaceButton } from './resume-workspace-button';
import { UserMenu } from './user-menu';

// ═══════════════════════════════════════════════════════════════════════════
// APP TOP BAR - Shared compact header used on Home, Atlas, Lab pages
//
// Mobile : Logo+Name only (UserMenu + ResumeWorkspace are in bottom bar)
// Desktop: [Logo+Name → /] | [ResumeWorkspace centered] | [UserMenu right]
//
// Hidden on desktop in classic mode (sidebar already provides logo + nav).
// Still visible on mobile in both modes (no sidebar on mobile).
// ═══════════════════════════════════════════════════════════════════════════

interface AppTopBarProps {
  /** Extra class on the outer wrapper (e.g. for z-index override) */
  className?: string;
  /** Max width constraint — defaults to none (full width) */
  maxWidth?: string;
}

export function AppTopBar({ className, maxWidth = '' }: Readonly<AppTopBarProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isClassic = useWorkspaceStore((s) => s.layoutMode === 'classic');

  return (
    <div
      className={`relative z-20 flex items-center gap-2 px-4 py-3 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:px-6 ${maxWidth} mx-auto w-full ${isClassic ? 'lg:hidden' : ''} ${className ?? ''}`}
    >
      {/* Left: Logo + App name — clickable, goes home */}
      <button
        onClick={() => void navigate('/')}
        className="group flex shrink-0 items-center gap-2.5"
        aria-label={t('common.home')}
      >
        <Logo size={28} animate={false} />
        <span className="text-sm font-semibold tracking-tight brand-title transition-colors group-hover:text-foreground/80">
          {t('common.appName')}
        </span>
        <BetaBadge />
      </button>

      {/* Center: Resume workspace — desktop only */}
      <div className="hidden justify-center px-2 sm:flex">
        <ResumeWorkspaceButton />
      </div>

      {/* Right: User menu — desktop only (mobile has bottom bar) */}
      <div className="hidden justify-end sm:flex">
        <UserMenu />
      </div>
    </div>
  );
}
