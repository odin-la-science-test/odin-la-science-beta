import { useCallback, useEffect, useRef } from 'react';
import {
  type DefaultValues,
  type FieldValues,
  type Path,
  type Resolver,
  useForm,
  type UseFormReturn,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ZodType } from 'zod';

import { useWorkspaceStore } from '@/stores';

// ═══════════════════════════════════════════════════════════════════════════
// USE DRAFT FORM — React Hook Form + Zod + workspace draft persistence
//
// Replaces the manual useState + useFormDraft pattern.
// - Auto-restore draft from the workspace store on mount
// - Auto-save draft on unmount (navigating away)
// - Explicit clear on submit/cancel via clearDraft()
// - Type-safe: the Zod schema drives both validation and typing
//
// Usage :
//   const { form, clearDraft } = useDraftForm<NoteFormData>({
//     moduleKey: 'notes',
//     schema: noteFormSchema,
//     defaults: { title: '', content: '', color: null, tags: [] },
//     entityValues: note ? { title: note.title, ... } : undefined,
//   });
//   const { register, control, handleSubmit, formState: { errors } } = form;
// ═══════════════════════════════════════════════════════════════════════════

export interface UseDraftFormOptions<T extends FieldValues> {
  /** Module key for workspace persistence (e.g. 'notes') */
  moduleKey: string;
  /** Zod schema for validation */
  schema: ZodType<T>;
  /** Default values for creation (no entity, no draft) */
  defaults: DefaultValues<T>;
  /** Values of an existing entity being edited (overrides defaults, overridden by draft) */
  entityValues?: Partial<T>;
  /** Fields to exclude from the draft (e.g. non-serialisable files) */
  transientFields?: Path<T>[];
}

export interface UseDraftFormReturn<T extends FieldValues> {
  /** Full RHF object — register(), control, formState, etc. */
  form: UseFormReturn<T>;
  /** Clears the persisted draft (call on submit or cancel) */
  clearDraft: () => void;
}

export function useDraftForm<T extends FieldValues>({
  moduleKey,
  schema,
  defaults,
  entityValues,
  transientFields = [],
}: UseDraftFormOptions<T>): UseDraftFormReturn<T> {
  // generic-erasure at the workspace-store boundary: formDraft is persisted as
  // an opaque value; T is the caller's form shape and is unrecoverable from JSON
  // without a runtime validator, so the narrowing is the hook's contract.
  const restoredDraft = useWorkspaceStore.getState().getModuleContext(moduleKey)?.formDraft as
    | Partial<T>
    | undefined;
  // eslint-disable-next-line react-hooks/refs -- reads store once at mount for draft restoration, safe lazy init
  const savedDraft = useRef(restoredDraft).current;

  // Priority: defaults < entityValues < savedDraft (draft wins if the user was mid-edit)
  const mergedDefaults: DefaultValues<T> = {
    ...defaults,
    ...(entityValues ?? {}),
    ...(savedDraft ?? {}),
  };

  const form = useForm<T>({
    resolver: zodResolver(schema as never) as Resolver<T>,
    defaultValues: mergedDefaults,
    mode: 'onBlur',
  });

  // Track whether the draft was cleared (submit/cancel) to skip saving on unmount
  const draftClearedRef = useRef(false);

  const clearDraft = useCallback(() => {
    draftClearedRef.current = true;
    useWorkspaceStore.getState().saveModuleContext(moduleKey, {
      formDraft: undefined,
    });
  }, [moduleKey]);

  // Auto-save on unmount (navigating away without submit/cancel)
  useEffect(() => {
    return () => {
      if (draftClearedRef.current) return;

      const currentValues = form.getValues();
      const draftToSave = { ...currentValues };

      // Remove transient fields (non-serialisable)
      for (const field of transientFields) {
        delete draftToSave[field];
      }

      // Only save if there is meaningful content
      const hasContent = Object.values(draftToSave).some(
        (v) => v !== '' && v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0),
      );

      useWorkspaceStore.getState().saveModuleContext(moduleKey, {
        formDraft: hasContent ? draftToSave : undefined,
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- unmount save only needs moduleKey; capturing form ref avoids stale closure on the whole form object
  }, [moduleKey]);

  return { form, clearDraft };
}
