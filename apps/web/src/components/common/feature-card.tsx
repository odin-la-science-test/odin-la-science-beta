import { type MouseEvent, type ReactNode, useState } from 'react';
import { Link } from 'react-router';
import { ArrowUpRight, Lock } from 'lucide-react';
import { motion } from 'motion/react';

import { cn } from '@/lib/utils';

interface FeatureCardProps {
  title: string;
  description?: string;
  icon: ReactNode;
  accentColor: string;
  to?: string;
  onClick?: (e: MouseEvent) => void;
  isLocked?: boolean;
  delay?: number;
  className?: string;
  /** Enable 3D rotation hover effect */
  hover3D?: boolean;
  /** Direction for 3D effect: 'left' rotates toward right, 'right' rotates toward left */
  hover3DDirection?: 'left' | 'right';
  /** Enable colored background on hover */
  hoverColoredBg?: boolean;
  /** Compact horizontal layout (icon + title + description on one row) */
  compact?: boolean;
  /** Override the icon wrapper className (default: 'flex h-6 w-6 items-center justify-center') */
  iconWrapperClassName?: string;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function resolveIconColor(isLocked: boolean, showColoredBg: boolean, accentColor: string): string {
  if (isLocked) return 'hsl(var(--muted-foreground))';
  if (showColoredBg) return 'white';
  return accentColor;
}

function resolveArrowClasses(
  isLocked: boolean,
  showColoredBg: boolean,
): { opacity: string; vert: string } {
  if (isLocked || showColoredBg) {
    return { opacity: 'opacity-100', vert: 'opacity-100' };
  }
  return {
    opacity: 'opacity-0 group-hover:opacity-100',
    vert: 'translate-x-1 -translate-y-1 opacity-0 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100',
  };
}

function resolveInnerCardClass(isLocked: boolean): string {
  const base =
    'relative h-full overflow-hidden rounded-2xl bg-card transition-all duration-300 ease-out';
  if (isLocked) return cn(base, 'opacity-60');
  return base;
}

function buildCardAnimate(
  hover3D: boolean,
  isHovered: boolean,
  rotateY: number,
): Record<string, number> | undefined {
  if (!hover3D) return undefined;
  return {
    rotateY: isHovered ? rotateY : 0,
    rotateX: isHovered ? -2 : 0,
    scale: isHovered ? 1.02 : 1,
  };
}

function buildIconAnimate(
  hover3D: boolean,
  isHovered: boolean,
  rotateIcon: number,
): Record<string, number> | undefined {
  if (!hover3D) return undefined;
  return { scale: isHovered ? 1.1 : 1, rotate: isHovered ? rotateIcon : 0 };
}

// ── Sub-components ────────────────────────────────────────────────────────────

interface CompactContentProps {
  icon: ReactNode;
  iconColor: string;
  title: string;
  description?: string;
  showColoredBg: boolean;
  arrowOpacityClass: string;
  isLocked: boolean;
  arrowColor: string;
}

function CompactCardContent({
  icon,
  iconColor,
  title,
  description,
  showColoredBg,
  arrowOpacityClass,
  isLocked,
  arrowColor,
}: Readonly<CompactContentProps>) {
  return (
    <>
      <div className="shrink-0 transition-colors duration-300" style={{ color: iconColor }}>
        <div className="flex h-5 w-5 items-center justify-center">{icon}</div>
      </div>
      <div className="min-w-0 flex-1">
        <span
          className={cn(
            'text-sm font-semibold transition-colors',
            !showColoredBg && 'text-foreground',
          )}
          style={showColoredBg ? { color: 'white' } : undefined}
        >
          {title}
        </span>
        {description && (
          <span
            className={cn('ml-2 text-xs', !showColoredBg && 'text-muted-foreground')}
            style={showColoredBg ? { color: 'rgba(255, 255, 255, 0.92)' } : undefined}
          >
            {description}
          </span>
        )}
      </div>
      <div className={cn('shrink-0 transition-all duration-300', arrowOpacityClass)}>
        {isLocked ? (
          <Lock className="h-3.5 w-3.5 text-muted-foreground" />
        ) : (
          <ArrowUpRight className="h-3.5 w-3.5" style={{ color: arrowColor }} />
        )}
      </div>
    </>
  );
}

interface DefaultContentProps {
  icon: ReactNode;
  iconWrapperClassName: string;
  title: string;
  description?: string;
  showColoredBg: boolean;
  arrowOpacityClassVert: string;
  isLocked: boolean;
  arrowColor: string;
  hover3D: boolean;
  isHovered: boolean;
  rotateIcon: number;
  accentColor: string;
}

function DefaultCardContent({
  icon,
  iconWrapperClassName,
  title,
  description,
  showColoredBg,
  arrowOpacityClassVert,
  isLocked,
  arrowColor,
  hover3D,
  isHovered,
  rotateIcon,
  accentColor,
}: Readonly<DefaultContentProps>) {
  return (
    <>
      <div className="mb-4 flex items-start justify-between">
        <motion.div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-300"
          style={{
            backgroundColor: showColoredBg ? 'rgba(255,255,255,0.15)' : `${accentColor}18`,
          }}
          animate={buildIconAnimate(hover3D, isHovered, rotateIcon)}
          transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
        >
          <div className={iconWrapperClassName}>{icon}</div>
        </motion.div>

        <div className={cn('shrink-0 transition-all duration-200 ease-out', arrowOpacityClassVert)}>
          {isLocked ? (
            <Lock className="h-3.5 w-3.5 text-muted-foreground" />
          ) : (
            <ArrowUpRight className="h-3.5 w-3.5" style={{ color: arrowColor }} />
          )}
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <h3
          className={cn(
            'mb-1.5 truncate text-sm font-semibold tracking-tight transition-colors',
            !showColoredBg && 'text-foreground/90',
          )}
          style={showColoredBg ? { color: 'white' } : undefined}
        >
          {title}
        </h3>
        {description && (
          <p
            className={cn(
              'line-clamp-2 text-xs leading-relaxed',
              !showColoredBg && 'text-muted-foreground/60',
            )}
            style={showColoredBg ? { color: 'rgba(255, 255, 255, 0.92)' } : undefined}
          >
            {description}
          </p>
        )}
      </div>
    </>
  );
}

// ── Inner component (manages hover state, wires up motion) ────────────────────

interface FeatureCardInnerProps {
  title: string;
  description?: string;
  icon: ReactNode;
  accentColor: string;
  isLocked: boolean;
  delay: number;
  className?: string;
  hover3D: boolean;
  hover3DDirection: 'left' | 'right';
  hoverColoredBg: boolean;
  compact: boolean;
  iconWrapperClassName: string;
}

function FeatureCardInner({
  title,
  description,
  icon,
  accentColor,
  isLocked,
  delay,
  className,
  hover3D,
  hover3DDirection,
  hoverColoredBg,
  compact,
  iconWrapperClassName,
}: Readonly<FeatureCardInnerProps>) {
  const [isHovered, setIsHovered] = useState(false);

  const rotateY = hover3DDirection === 'left' ? 8 : -8;
  const rotateIcon = hover3DDirection === 'left' ? 5 : -5;
  const showColoredBg = hoverColoredBg && isHovered && !isLocked;
  const transformStyle = hover3D ? ('preserve-3d' as const) : undefined;

  const iconColor = resolveIconColor(isLocked, showColoredBg, accentColor);
  const arrowColor = showColoredBg ? 'white' : accentColor;
  const { opacity: arrowOpacityClass, vert: arrowOpacityClassVert } = resolveArrowClasses(
    isLocked,
    showColoredBg,
  );

  const outerStyle = hover3D
    ? { transformStyle: 'preserve-3d' as const, perspective: '1000px' }
    : undefined;
  const hoveredStyle = {
    transformStyle,
    borderColor: `${accentColor}38`,
    boxShadow: `0 0 0 1px ${accentColor}18, 0 8px 28px ${accentColor}10`,
  };
  const hoverOrPlain = isHovered && !isLocked ? hoveredStyle : { transformStyle };
  // WCAG 1.4.3: the raw accentColor (Hugin emerald hsl(160 65% 45%)) under the
  // forced white title/desc/icon is only ~2.4:1. Darken the hover fill toward
  // black via color-mix so white text reaches ≥4.5:1 (60% accent + 40% black
  // ≈ 5.3:1) while staying visibly emerald.
  const coloredBg = `color-mix(in srgb, ${accentColor} 60%, black)`;
  const innerStyle = showColoredBg
    ? { transformStyle, background: coloredBg, borderColor: 'transparent' }
    : hoverOrPlain;

  const onMouseEnter = () => {
    if (!isLocked) setIsHovered(true);
  };
  const onMouseLeave = () => setIsHovered(false);

  const sharedProps = {
    icon,
    iconColor,
    iconWrapperClassName,
    title,
    description,
    showColoredBg,
    isLocked,
    arrowColor,
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: [0.25, 0.1, 0.25, 1] }}
      className={cn('relative h-full', className)}
      style={outerStyle}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <motion.div
        className={resolveInnerCardClass(isLocked)}
        animate={buildCardAnimate(hover3D, isHovered, rotateY)}
        transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
        style={innerStyle}
      >
        <div
          className={cn(
            'relative z-10 flex h-full',
            compact ? 'flex-row items-center gap-3 p-3.5 sm:p-4' : 'flex-col p-4 sm:p-5',
          )}
        >
          {compact ? (
            <CompactCardContent {...sharedProps} arrowOpacityClass={arrowOpacityClass} />
          ) : (
            <DefaultCardContent
              icon={icon}
              iconWrapperClassName={iconWrapperClassName}
              title={title}
              description={description}
              showColoredBg={showColoredBg}
              isLocked={isLocked}
              arrowColor={arrowColor}
              arrowOpacityClassVert={arrowOpacityClassVert}
              hover3D={hover3D}
              isHovered={isHovered}
              rotateIcon={rotateIcon}
              accentColor={accentColor}
            />
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Public export ─────────────────────────────────────────────────────────────

const wrapperClass =
  'group block h-full outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-2xl text-left';

export function FeatureCard({
  title,
  description,
  icon,
  accentColor,
  to,
  onClick,
  isLocked = false,
  delay = 0,
  className,
  hover3D = false,
  hover3DDirection = 'left',
  hoverColoredBg = false,
  compact = false,
  iconWrapperClassName = 'flex h-6 w-6 items-center justify-center',
}: Readonly<FeatureCardProps>) {
  const innerContent = (
    <FeatureCardInner
      title={title}
      description={description}
      icon={icon}
      accentColor={accentColor}
      isLocked={isLocked}
      delay={delay}
      className={className}
      hover3D={hover3D}
      hover3DDirection={hover3DDirection}
      hoverColoredBg={hoverColoredBg}
      compact={compact}
      iconWrapperClassName={iconWrapperClassName}
    />
  );

  if (isLocked || !to) {
    if (onClick) {
      return (
        <button type="button" onClick={onClick} className={cn(wrapperClass, 'cursor-pointer')}>
          {innerContent}
        </button>
      );
    }
    return <div className={cn(wrapperClass, 'cursor-default')}>{innerContent}</div>;
  }

  return (
    <Link to={to} className={wrapperClass}>
      {innerContent}
    </Link>
  );
}
