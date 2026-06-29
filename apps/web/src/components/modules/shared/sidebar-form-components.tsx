import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useId,
} from 'react';
import { motion } from 'motion/react';

import { useDensity } from '@/hooks/use-density';
import type { SaveStatus } from '@/hooks/use-inline-auto-save';
import { cn } from '@/lib/utils';

import { SaveIndicator } from './inline-fields/save-indicator';

// ═══════════════════════════════════════════════════════════════════════════
// SIDEBAR FORM COMPONENTS — Building blocks for forms in the sidebar
//
// Ensure visual consistency across all forms rendered in the
// SecondarySidebar (via CollectionLayout or DetailPanel).
//
// Usage:
//   <div className="flex flex-col flex-1 min-h-0">
//     <SidebarFormBody>
//       <SidebarFormField label="Title">
//         <Input value={...} onChange={...} />
//       </SidebarFormField>
//     </SidebarFormBody>
//     <SidebarFormActions>
//       <Button variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
//       <Button size="sm" onClick={onSubmit}>Create</Button>
//     </SidebarFormActions>
//   </div>
// ═══════════════════════════════════════════════════════════════════════════

// ── SidebarFormContainer — animated wrapper for sidebar forms ──

interface SidebarFormContainerProps {
  children: ReactNode;
}

export function SidebarFormContainer({ children }: Readonly<SidebarFormContainerProps>) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex min-h-0 flex-1 flex-col"
    >
      {children}
    </motion.div>
  );
}

// ── SidebarFormBody — zone scrollable density-aware ──

interface SidebarFormBodyProps {
  children: ReactNode;
  className?: string;
}

export function SidebarFormBody({ children, className }: Readonly<SidebarFormBodyProps>) {
  const d = useDensity();
  return (
    <div className={cn('flex-1 overflow-y-auto', d.detailPadding, className)}>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

// ── SidebarFormField — label + children ──

interface SidebarFormFieldProps {
  label: string;
  children: ReactNode;
  className?: string;
  error?: string;
  /** Auto-save feedback next to the label (AgDR-0202 apply-direct surfaces) */
  saveStatus?: SaveStatus;
}

export function SidebarFormField({
  label,
  children,
  className,
  error,
  saveStatus,
}: Readonly<SidebarFormFieldProps>) {
  // WCAG 2.2 SC 3.3.1 (Error Identification) + 4.1.3 (Status Messages): the
  // visible error text must be programmatically associated with the control.
  // The control is passed as `children`, so wire the ARIA once here — when the
  // field is a single element, clone it to set `aria-invalid` +
  // `aria-describedby` pointing at the error node, which carries a stable id and
  // `role="alert"` (live region). Fields with multiple/non-element children are
  // passed through unchanged (no single control to target).
  const errorId = useId();
  const childArray = Children.toArray(children);
  const onlyChild = childArray.length === 1 ? childArray[0] : null;
  const control =
    error && onlyChild && isValidElement(onlyChild)
      ? cloneElement(onlyChild as ReactElement<Record<string, unknown>>, {
          'aria-invalid': true,
          'aria-describedby': errorId,
        })
      : children;

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">{label}</label>
        {saveStatus && <SaveIndicator status={saveStatus} />}
      </div>
      {control}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

// ── SidebarFormActions — footer sticky ──

interface SidebarFormActionsProps {
  children: ReactNode;
  className?: string;
}

export function SidebarFormActions({ children, className }: Readonly<SidebarFormActionsProps>) {
  const d = useDensity();
  return (
    <div
      className={cn('shrink-0 border-t border-border/50 bg-muted/20', d.detailPadding, className)}
    >
      <div className="flex items-center justify-end gap-2">{children}</div>
    </div>
  );
}
