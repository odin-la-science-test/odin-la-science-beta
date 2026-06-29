import { type KeyboardEvent, type ReactNode } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { EditableFieldDescriptor } from '@/lib/module-registry/types';
import { cn } from '@/lib/utils';

import { InlineFieldEditor } from './inline-fields/inline-field-editor';

// ════════════════════════════════════════════════════════════════════════════
// DATA TABLE CELL (AgDR-LOCAL-0021 §3 / AgDR-0202) — one `<td>`, read or edit.
//
// Extracted from data-table.tsx so the in-cell editing branch lives in its own
// unit (keeps renderRow flat). When `edit` is supplied the cell is editable:
// double-click or Enter/F2 enters the InlineFieldEditor; Escape cancels. Without
// `edit` it is a plain read-only cell.
// ════════════════════════════════════════════════════════════════════════════

/** Editing wiring for one cell — present only when the column is editable for this row. */
export interface CellEdit {
  descriptor: EditableFieldDescriptor;
  value: unknown;
  isEditing: boolean;
  onStart: () => void;
  onCommit: (value: unknown) => void;
  onCancel: () => void;
  ariaLabel: string;
}

interface DataTableCellProps {
  content: ReactNode;
  /** `<td>` classes (padding + alignment + row background). */
  className: string;
  /** Inner wrap class (truncate / line-clamp / free). */
  innerClassName?: string;
  maxWidth?: string;
  title?: string;
  edit?: CellEdit;
}

export function DataTableCell({
  content,
  className,
  innerClassName,
  maxWidth,
  title,
  edit,
}: Readonly<DataTableCellProps>) {
  if (edit?.isEditing) {
    return (
      <td className={className}>
        {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- wrapper only stops the row click so editing doesn't select/open the row; the editor control inside is fully keyboard-operable */}
        <div onClick={(e) => e.stopPropagation()}>
          <InlineFieldEditor
            value={edit.value}
            descriptor={edit.descriptor}
            ariaLabel={edit.ariaLabel}
            onCommit={edit.onCommit}
            onCancel={edit.onCancel}
          />
        </div>
      </td>
    );
  }

  const onKeyDown = edit
    ? (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === 'F2' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          edit.onStart();
        }
      }
    : undefined;

  const inner = (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- accessible button-like cell when editing: role="button" + tabIndex={0} + onClick + onKeyDown (Enter/Space); not a native <button> because it wraps inline-editable cell content
    <div
      className={cn(
        innerClassName,
        edit &&
          'cursor-text rounded-sm px-1 ring-1 ring-transparent hover:ring-border/40 focus-visible:ring-ring/50 focus-visible:outline-none',
      )}
      style={maxWidth ? { maxWidth } : undefined}
      // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- empty-string title must coerce to undefined (omit aria-label); ?? would keep the '' and emit aria-label=""
      aria-label={title || undefined}
      role={edit ? 'button' : undefined}
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the cell is tabbable only when editing, where it also carries role="button" (the rule can't see the conditional role)
      tabIndex={edit ? 0 : undefined}
      onClick={
        edit
          ? (e) => {
              // Activate the editor; stop the row click so it doesn't also open
              // the detail panel (which would steal focus and cancel the edit).
              e.stopPropagation();
              edit.onStart();
            }
          : undefined
      }
      onKeyDown={onKeyDown}
    >
      {content}
    </div>
  );

  // Full value stays reachable via an accessible Tooltip (replaces the forbidden
  // native `title=`, #323). `asChild` keeps the editable cell's button semantics.
  return (
    <td className={className}>
      {title ? (
        <Tooltip>
          <TooltipTrigger asChild>{inner}</TooltipTrigger>
          <TooltipContent side="top">{title}</TooltipContent>
        </Tooltip>
      ) : (
        inner
      )}
    </td>
  );
}
