import type { ReactNode } from 'react';

import { ToggleGroup } from '@/components/ui';
import type { ToggleOption } from '@/components/ui/toggle-group';

// ═══════════════════════════════════════════════════════════════════════════
// VIEW TOGGLE LAYOUT - Wrapper for pages with multiple view modes
// Renders a ToggleGroup toolbar above the active view.
// ═══════════════════════════════════════════════════════════════════════════

interface ViewToggleLayoutProps<T extends string> {
  options: ToggleOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  children: ReactNode;
}

export function ViewToggleLayout<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  children,
}: Readonly<ViewToggleLayoutProps<T>>) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex justify-end border-b border-border/30 px-4 py-2">
        <ToggleGroup options={options} value={value} onChange={onChange} aria-label={ariaLabel} />
      </div>
      {children}
    </div>
  );
}
