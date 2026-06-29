import { type KeyboardEvent, useState } from 'react';
import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Check, X } from 'lucide-react';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';
import { cn } from '@/lib/utils';

import { useCreateNote } from '../hooks';
import { type NoteFormData, noteFormSchema } from '../schema';
import type { Note, NoteColor } from '../types';
import { noteColorLabel } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// NOTE EDITOR - Create a note
// Uses useDraftForm for RHF + Zod validation + auto-draft persistence
// ═══════════════════════════════════════════════════════════════════════════

const COLORS: { key: NoteColor; class: string }[] = [
  { key: 'BLUE', class: 'bg-blue-500' },
  { key: 'RED', class: 'bg-red-500' },
  { key: 'GREEN', class: 'bg-green-500' },
  { key: 'YELLOW', class: 'bg-yellow-500' },
  { key: 'PURPLE', class: 'bg-purple-500' },
  { key: 'ORANGE', class: 'bg-orange-500' },
];

interface NoteEditorProps {
  onSaved: (note: Note) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function NoteEditor({ onSaved, onCancel, moduleKey }: Readonly<NoteEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<NoteFormData>({
    moduleKey,
    schema: noteFormSchema,
    defaults: { title: '', content: '', color: null, tags: [] },
  });

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = form;
  const [tagInput, setTagInput] = useState('');

  const createNote = useCreateNote();
  const isPending = createNote.isPending;

  const onSubmit = async (data: NoteFormData) => {
    try {
      // The form models "no color" as null; the create contract omits it (optional).
      const result = await createNote.mutateAsync({ ...data, color: data.color ?? undefined });
      clearDraft();
      onSaved(result);
      toast({ title: t('notes.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('notes.saveError'), variant: 'destructive' });
    }
  };

  const handleCancel = () => {
    clearDraft();
    onCancel();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SidebarFormBody>
        {/* Title */}
        <SidebarFormField
          label={t('notes.titleLabel')}
          error={errors.title?.message ? t(errors.title.message) : undefined}
        >
          <Input
            {...register('title')}
            placeholder={t('notes.titlePlaceholder')}
            className="text-base font-semibold"
            autoFocus
          />
        </SidebarFormField>

        {/* Content */}
        <Textarea {...register('content')} placeholder={t('notes.contentPlaceholder')} rows={10} />

        {/* Color picker */}
        <SidebarFormField label={t('notes.colorLabel')}>
          <Controller
            name="color"
            control={control}
            render={({ field }) => (
              <div className="flex items-center gap-2">
                {/* None option */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => field.onChange(null)}
                      className={cn(
                        'flex h-7 w-7 items-center justify-center rounded-lg border-2 transition-all',
                        'bg-card',
                        field.value === null
                          ? 'scale-110 border-foreground/50'
                          : 'border-border/40 hover:border-border/80',
                      )}
                    >
                      {field.value === null && <Check className="h-3.5 w-3.5 text-foreground" />}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">{t('notes.noColor')}</TooltipContent>
                </Tooltip>
                {COLORS.map((c) => (
                  <Tooltip key={c.key}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => field.onChange(c.key)}
                        className={cn(
                          'flex h-7 w-7 items-center justify-center rounded-lg transition-all',
                          c.class,
                          field.value === c.key ? 'scale-110 shadow-md' : 'hover:scale-105',
                        )}
                      >
                        {field.value === c.key && (
                          <Check className="h-3.5 w-3.5 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]" />
                        )}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">{noteColorLabel(c.key, t)}</TooltipContent>
                  </Tooltip>
                ))}
              </div>
            )}
          />
        </SidebarFormField>

        {/* Tags */}
        <SidebarFormField label={t('notes.tagsLabel')}>
          <Controller
            name="tags"
            control={control}
            render={({ field }) => (
              <>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {field.value.map((tag: string) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-2 py-0.5 text-xs"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => field.onChange(field.value.filter((t: string) => t !== tag))}
                        className="transition-colors hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <Input
                  placeholder={t('notes.tagPlaceholder')}
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e: KeyboardEvent) => {
                    if (e.key === 'Enter' && tagInput.trim()) {
                      e.preventDefault();
                      const newTag = tagInput.trim().toLowerCase();
                      if (!field.value.includes(newTag)) {
                        field.onChange([...field.value, newTag]);
                      }
                      setTagInput('');
                    }
                  }}
                  className="h-8 text-xs"
                />
              </>
            )}
          />
        </SidebarFormField>
      </SidebarFormBody>

      {/* Actions */}
      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('notes.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('notes.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
