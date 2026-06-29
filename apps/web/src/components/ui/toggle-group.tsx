// SHADCN_VERSION_AT_COPY: n/a — not shadcn-derived (hand-written, AgDR-0047)
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// TOGGLE GROUP - Segmented control for switching between options
// ═══════════════════════════════════════════════════════════════════════════

export interface ToggleOption<T extends string> {
  value: T;
  label: string;
  /** Optional Lucide icon name — shown beside the label, or alone in `iconOnly`. */
  icon?: string;
}

interface ToggleGroupProps<T extends string> {
  options: ToggleOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'default';
  className?: string;
  /** Accessible label for the group (required for accessibility) */
  'aria-label': string;
  /** Compact mode: render icons only; the label becomes the tooltip + a11y name. */
  iconOnly?: boolean;
}

export function ToggleGroup<T extends string>({
  options,
  value,
  onChange,
  size = 'default',
  className,
  'aria-label': ariaLabel,
  iconOnly = false,
}: Readonly<ToggleGroupProps<T>>) {
  const sm = size === 'sm';
  const iconSize = sm ? 'h-3.5 w-3.5' : 'h-4 w-4';

  // APG radiogroup keyboard contract (#335): this is a hand-rolled radiogroup
  // (no Radix/Base primitive is imported here), so it must own the contract.
  // Arrow keys move selection + focus with wraparound; combined with the roving
  // tabIndex below (checked radio = 0, others = -1) the whole group is a single
  // Tab stop and every option is arrow-reachable.
  const handleKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    const NEXT = ['ArrowRight', 'ArrowDown'];
    const PREV = ['ArrowLeft', 'ArrowUp'];
    if (![...NEXT, ...PREV].includes(e.key)) return;
    e.preventDefault();
    const delta = NEXT.includes(e.key) ? 1 : -1;
    const nextIndex = (index + delta + options.length) % options.length;
    const nextOption = options[nextIndex];
    if (!nextOption) return;
    onChange(nextOption.value);
    const buttons =
      e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    buttons?.[nextIndex]?.focus();
  };
  let sizingClass: string;
  if (iconOnly) {
    sizingClass = sm ? 'p-1.5' : 'p-2';
  } else {
    sizingClass = sm ? 'px-3 py-1 text-xs' : 'px-4 py-1.5 text-sm';
  }
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center rounded-lg',
        // The grey "track" (bg-muted/50) is the segmented-control rail for the
        // labelled variant. In iconOnly mode the active button's own bg is enough,
        // so the redundant rail is dropped — just a small gap between icons.
        iconOnly ? 'gap-0.5' : 'bg-muted/50 p-1',
        className,
      )}
    >
      {options.map((option, index) => {
        const button = (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            tabIndex={value === option.value ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            aria-label={iconOnly ? option.label : undefined}
            className={cn(
              'relative inline-flex items-center gap-1.5 rounded-md font-medium transition-all duration-200',
              sizingClass,
              value === option.value
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {option.icon && <DynamicIcon name={option.icon} className={iconSize} />}
            {!iconOnly && option.label}
          </button>
        );

        // iconOnly segments show their label via the shared Tooltip primitive
        // (HTML title= is forbidden). asChild keeps the button as the radiogroup's
        // direct child, so the roving-tabindex / arrow-key contract still works.
        return iconOnly ? (
          <Tooltip key={option.value}>
            <TooltipTrigger asChild>{button}</TooltipTrigger>
            <TooltipContent>{option.label}</TooltipContent>
          </Tooltip>
        ) : (
          button
        );
      })}
    </div>
  );
}
