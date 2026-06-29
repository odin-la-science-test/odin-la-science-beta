import { useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

import type { EditableFieldDescriptor } from '@/lib/module-registry/types';
import { cn } from '@/lib/utils';

// ════════════════════════════════════════════════════════════════════════════
// INLINE FIELD EDITOR (AgDR-0202 in-view editing / AgDR-LOCAL-0021 §3)
//
// The kind-keyed, UNCONTROLLED in-cell editor used by the data views (a table
// cell) — distinct from the react-hook-form-bound `Inline*` primitives the
// detail panel uses. It holds the editing value locally and commits through
// `onCommit` (→ the view's `onPatch` channel); Escape cancels (reverts). The
// optimistic cache update + rollback live in the module's optimistic `useUpdate`
// (createCrudHooks), so this stays a thin native-control input — native controls
// also give keyboard + screen-reader behaviour for free (WCAG 2.1.1 / 2.1.2).
// ════════════════════════════════════════════════════════════════════════════

const EDITOR_CLASS = cn(
  '-mx-1 w-full rounded-md px-1.5 py-0.5 text-sm',
  'border border-border/60 bg-muted/20 ring-1 ring-ring/30 outline-none',
);

export interface InlineFieldEditorProps {
  /** Current persisted field value. */
  value: unknown;
  /** Editability descriptor (kind + options) for this field. */
  descriptor: EditableFieldDescriptor;
  /** Commit the new value (only fired when it actually changed). */
  onCommit: (value: unknown) => void;
  /** Cancel editing without committing (Escape / blur-with-no-change). */
  onCancel?: () => void;
  /** Accessible label for the editor control. */
  ariaLabel?: string;
}

function toText(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) return v.join(', ');
  return '';
}

/** A native `<input type="date">` wants `yyyy-MM-dd`; tolerate ISO datetimes. */
function toDateInput(v: unknown): string {
  const s = toText(v);
  return s.length >= 10 ? s.slice(0, 10) : s;
}

export function InlineFieldEditor({
  value,
  descriptor,
  onCommit,
  onCancel,
  ariaLabel,
}: Readonly<InlineFieldEditorProps>) {
  const { kind, options } = descriptor;

  // ─── Immediate-commit controls (select / checkbox / color): no local state ──
  if (kind === 'select') {
    return (
      <div className="relative">
        <select
          autoFocus
          aria-label={ariaLabel}
          value={toText(value)}
          onChange={(e) => onCommit(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && onCancel?.()}
          onBlur={() => onCancel?.()}
          className={cn(EDITOR_CLASS, 'cursor-pointer appearance-none pr-7')}
        >
          {(options ?? []).map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-1 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      </div>
    );
  }

  if (kind === 'checkbox') {
    return (
      <input
        type="checkbox"
        autoFocus
        aria-label={ariaLabel}
        checked={value === true}
        onChange={(e) => onCommit(e.target.checked)}
        onKeyDown={(e) => e.key === 'Escape' && onCancel?.()}
        className="h-4 w-4 cursor-pointer accent-primary"
      />
    );
  }

  if (kind === 'color') {
    return (
      <input
        type="color"
        autoFocus
        aria-label={ariaLabel}
        value={toText(value) || '#000000'}
        onChange={(e) => onCommit(e.target.value)}
        onBlur={() => onCancel?.()}
        className="h-6 w-10 cursor-pointer rounded border border-border/60 bg-transparent"
      />
    );
  }

  return (
    <TextLikeEditor
      kind={kind}
      value={value}
      onCommit={onCommit}
      onCancel={onCancel}
      ariaLabel={ariaLabel}
    />
  );
}

// ─── Buffered-commit controls (text / number / textarea / date / tags) ────────
// Local draft state; commit on Enter (input) or blur, revert on Escape. Textarea
// keeps Enter for newlines and commits on blur.

interface TextLikeEditorProps {
  kind: EditableFieldDescriptor['kind'];
  value: unknown;
  onCommit: (value: unknown) => void;
  onCancel?: () => void;
  ariaLabel?: string;
}

function TextLikeEditor({
  kind,
  value,
  onCommit,
  onCancel,
  ariaLabel,
}: Readonly<TextLikeEditorProps>) {
  const initial = kind === 'date' ? toDateInput(value) : toText(value);
  const [draft, setDraft] = useState(initial);
  const committedRef = useRef(false);
  // The editor mounts fresh when a cell enters edit mode, so `initial` is captured
  // once; we intentionally do NOT re-sync a mid-edit value change over the draft.

  const parse = (raw: string): unknown => {
    if (kind === 'number') {
      const n = Number(raw);
      return raw.trim() === '' || Number.isNaN(n) ? raw : n;
    }
    if (kind === 'tags') {
      return raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return raw;
  };

  const commit = () => {
    if (committedRef.current) return;
    committedRef.current = true;
    if (draft === initial) {
      onCancel?.();
      return;
    }
    onCommit(parse(draft));
  };

  const cancel = () => {
    committedRef.current = true;
    onCancel?.();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      cancel();
    } else if (e.key === 'Enter' && kind !== 'textarea') {
      e.preventDefault();
      commit();
    }
  };

  if (kind === 'textarea') {
    return (
      <textarea
        autoFocus
        aria-label={ariaLabel}
        value={draft}
        rows={2}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={commit}
        className={cn(EDITOR_CLASS, 'resize-none')}
      />
    );
  }

  let inputType: 'text' | 'number' | 'date' = 'text';
  if (kind === 'number') inputType = 'number';
  else if (kind === 'date') inputType = 'date';

  return (
    <input
      autoFocus
      aria-label={ariaLabel}
      type={inputType}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={onKeyDown}
      onBlur={commit}
      className={EDITOR_CLASS}
    />
  );
}
