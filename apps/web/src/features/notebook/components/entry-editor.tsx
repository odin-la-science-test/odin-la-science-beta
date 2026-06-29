import { type KeyboardEvent, useRef, useState } from 'react';
import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea, ToggleGroup } from '@/components/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useMyProcedures } from '@/features/sop/hooks';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateEntry } from '../hooks';
import { type EntryFormData, entryFormSchema } from '../schema';
import type { AlertPriority, NotebookEntry, NotebookEntryTemplate } from '../types';
import { getAlertPriorityLabelKey, getEntryTemplateLabelKey } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// ENTRY EDITOR - Create a notebook entry
// ═══════════════════════════════════════════════════════════════════════════

const TEMPLATE_OPTIONS: NotebookEntryTemplate[] = ['BLANK', 'PROTOCOL', 'OBSERVATION', 'RESULT'];
const PRIORITY_OPTIONS: AlertPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

// No status picker on create: an entry is born DRAFT (AgDR-LOCAL-0011) — the
// service rejects any non-DRAFT status at creation. IN_REVIEW / SIGNED are
// reached later through the dedicated lifecycle actions (sign / submit), not a
// free dropdown here (which previously offered SIGNED and 400'd on submit).

// Locale-aware scaffolds: an English user must not get French markdown headers
// (#276). Kept in-component (like the prior single-locale version) rather than in
// the locale files, since these are multi-line content scaffolds, not UI strings;
// the template LABELS are already i18n'd via getEntryTemplateLabelKey.
const TEMPLATE_CONTENT: Record<'fr' | 'en', Record<NotebookEntryTemplate, string>> = {
  fr: {
    BLANK: '',
    PROTOCOL: `## Objectif\n\n\n## Matériel\n- \n- \n\n## Procédure\n1. \n2. \n3. \n\n## Précautions\n\n\n## Résultats attendus\n\n`,
    OBSERVATION: `## Conditions\nDate : ${new Date().toLocaleDateString('fr-FR')}\nOpérateur : \nConditions (T°, pH, ...) : \n\n## Observations\n\n\n## Photos / Schémas\n\n\n## Notes\n\n`,
    RESULT: `## Hypothèse\n\n\n## Données brutes\n\n\n## Analyse\n\n\n## Conclusion\n\n\n## Références\n\n`,
  },
  en: {
    BLANK: '',
    PROTOCOL: `## Objective\n\n\n## Materials\n- \n- \n\n## Procedure\n1. \n2. \n3. \n\n## Precautions\n\n\n## Expected results\n\n`,
    OBSERVATION: `## Conditions\nDate: ${new Date().toLocaleDateString('en-GB')}\nOperator: \nConditions (T°, pH, ...): \n\n## Observations\n\n\n## Photos / Diagrams\n\n\n## Notes\n\n`,
    RESULT: `## Hypothesis\n\n\n## Raw data\n\n\n## Analysis\n\n\n## Conclusion\n\n\n## References\n\n`,
  },
};

interface EntryEditorProps {
  onSaved: (entry: NotebookEntry) => void;
  onCancel: () => void;
  moduleKey: string;
  parentId: number;
}

export function EntryEditor({
  onSaved,
  onCancel,
  moduleKey,
  parentId,
}: Readonly<EntryEditorProps>) {
  const { t, i18n } = useTranslation();

  const { form, clearDraft } = useDraftForm<EntryFormData>({
    moduleKey,
    schema: entryFormSchema,
    defaults: {
      title: '',
      content: '',
      entryDate: new Date().toISOString().split('T')[0],
      tags: [],
      template: 'BLANK',
      status: 'DRAFT',
      alertPriority: '',
      dueDate: '',
    },
  });

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const currentTemplate = watch('template');
  const currentPriority = watch('alertPriority');

  const lastAutoFilledRef = useRef<string>('');

  const handleTemplateChange = (val: string) => {
    const newTemplate = TEMPLATE_OPTIONS.find((opt) => opt === val);
    if (!newTemplate) return;
    setValue('template', newTemplate);
    const currentContent = form.getValues('content');
    if (currentContent === '' || currentContent === lastAutoFilledRef.current) {
      const lang = i18n.language.toLowerCase().startsWith('en') ? 'en' : 'fr';
      const templateContent = TEMPLATE_CONTENT[lang][newTemplate];
      setValue('content', templateContent);
      lastAutoFilledRef.current = templateContent;
    }
  };

  const templateOptions = TEMPLATE_OPTIONS.map((v) => ({
    value: v,
    label: t(getEntryTemplateLabelKey(v)),
  }));
  const priorityOptions = PRIORITY_OPTIONS.map((v) => ({
    value: v,
    label: t(getAlertPriorityLabelKey(v)),
  }));
  const [tagInput, setTagInput] = useState('');
  const { data: procedures } = useMyProcedures();

  const createEntry = useCreateEntry(parentId);
  const isPending = createEntry.isPending;

  const onSubmit = async (data: EntryFormData) => {
    try {
      const result = await createEntry.mutateAsync({
        ...data,
        alertPriority: PRIORITY_OPTIONS.find((p) => p === data.alertPriority),
        dueDate: data.dueDate || undefined,
        sopId: data.sopId ?? undefined,
      });
      clearDraft();
      onSaved(result);
      toast({ title: t('notebook.entry.created') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('notebook.entry.saveError'),
        variant: 'destructive',
      });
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
        <SidebarFormField
          label={t('notebook.entry.title')}
          error={errors.title?.message ? t(errors.title.message) : undefined}
        >
          <Input
            {...register('title')}
            placeholder={t('notebook.entry.titlePlaceholder')}
            className="text-base font-semibold"
            autoFocus
          />
        </SidebarFormField>

        <SidebarFormField
          label={t('notebook.entry.entryDate')}
          error={errors.entryDate?.message ? t(errors.entryDate.message) : undefined}
        >
          <Input type="date" {...register('entryDate')} />
        </SidebarFormField>

        {/* Linked SOP protocol */}
        <SidebarFormField label={t('notebook.entry.linkedSop')}>
          <Controller
            name="sopId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value ? String(field.value) : ''}
                onValueChange={(v) => field.onChange(v === '__none__' ? undefined : Number(v))}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('notebook.entry.linkedSopPlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">{t('notebook.entry.noSop')}</SelectItem>
                  {(procedures ?? []).map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      <span className="font-medium">{p.title}</span>
                      {/* eslint-disable-next-line i18next/no-literal-string -- "v" prefix is a universal software version convention, not translatable text */}
                      <span className="ml-1 text-xs text-muted-foreground">v{p.version}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </SidebarFormField>

        <SidebarFormField label={t('notebook.entry.template')}>
          <ToggleGroup
            value={currentTemplate}
            onChange={handleTemplateChange}
            options={templateOptions}
            aria-label={t('notebook.entry.template')}
          />
        </SidebarFormField>

        <SidebarFormField label={t('notebook.entry.alertPriority')}>
          <ToggleGroup
            value={currentPriority || ''}
            onChange={(val) => setValue('alertPriority', val)}
            options={priorityOptions}
            aria-label={t('notebook.entry.alertPriority')}
          />
        </SidebarFormField>

        <SidebarFormField label={t('notebook.entry.dueDate')}>
          <Input type="date" {...register('dueDate')} />
        </SidebarFormField>

        <SidebarFormField label={t('notebook.entry.content')}>
          <Textarea
            {...register('content')}
            placeholder={t('notebook.entry.contentPlaceholder')}
            rows={6}
          />
        </SidebarFormField>

        <SidebarFormField label={t('notebook.entry.tags')}>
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
                        onClick={() => field.onChange(field.value.filter((v: string) => v !== tag))}
                        className="transition-colors hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <Input
                  placeholder={t('notebook.entry.tagPlaceholder')}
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

      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('notebook.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('notebook.entry.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
