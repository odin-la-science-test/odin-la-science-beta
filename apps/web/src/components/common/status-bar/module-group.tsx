import { cn } from '@/lib/utils';
import type { StatusBarItem } from '@/stores/status-bar-store';

import { StatusBarSegment } from './status-bar-segment';

// ─── Module group (split mode) ───

interface ModuleGroupProps {
  label: string | null;
  leftItems: StatusBarItem[];
  rightItems: StatusBarItem[];
  accentColor: string | null;
  splitMode?: boolean;
}

export function ModuleGroup({
  label,
  leftItems,
  rightItems,
  accentColor,
  splitMode = false,
}: Readonly<ModuleGroupProps>) {
  const hasContent = Boolean(label) || leftItems.length > 0 || rightItems.length > 0;
  if (!hasContent) return null;
  return (
    <div className="flex min-w-0 items-center gap-0.5">
      {label && (
        <StatusBarSegment
          text={label}
          className={cn(
            'shrink-0 font-medium',
            'text-[var(--module-accent,var(--color-foreground))]',
          )}
          customIcon={
            splitMode ? (
              <span
                className={cn(
                  'inline-block h-1.5 w-1.5 shrink-0 rounded-full',
                  !accentColor && 'system-dot',
                )}
                style={accentColor ? { backgroundColor: accentColor } : undefined}
              />
            ) : undefined
          }
        />
      )}
      {label && leftItems.length > 0 && <span className="mx-0.5 text-muted-foreground/30">|</span>}
      {leftItems.map((item) => (
        <StatusBarSegment
          key={item.id}
          text={item.text}
          icon={item.icon}
          tooltip={item.tooltip}
          onClick={item.onClick}
        />
      ))}
      {rightItems.length > 0 && (Boolean(label) || leftItems.length > 0) && (
        <span className="mx-0.5 text-muted-foreground/20">·</span>
      )}
      {rightItems.map((item) => (
        <StatusBarSegment
          key={item.id}
          text={item.text}
          icon={item.icon}
          tooltip={item.tooltip}
          onClick={item.onClick}
        />
      ))}
    </div>
  );
}
