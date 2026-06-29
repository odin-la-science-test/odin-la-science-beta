import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Search } from 'lucide-react';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { referenceControllerResolveDoi } from '@/api/generated/bibliographic-references/bibliographic-references';
import {
  LabelSelect,
  SidebarFormActions,
  SidebarFormBody,
  SidebarFormField,
} from '@/components/modules/shared';
import {
  Button,
  Input,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateReference } from '../hooks';
import { type ReferenceFormData, referenceFormSchema } from '../schema';
import type { Reference } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// REFERENCE EDITOR - Create a bibliographic reference
// DOI auto-lookup resolves through the backend adapter (AgDR-LOCAL-0019, #286),
// never api.crossref.org directly from the browser.
//
// TYPE is a label-system field (CONVENTIONS §Labels): the editor uses <LabelSelect>
// (module=references, category=TYPE) — same source of truth as the filter
// (useLabels) — not a hardcoded list. The six common types ship as seeded system
// labels (migration); users can add their own via the '+' affordance. The CrossRef
// DOI lookup maps external types to those same values (#285).
// ═══════════════════════════════════════════════════════════════════════════

interface ReferenceEditorProps {
  onSaved: (item: Reference) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function ReferenceEditor({ onSaved, onCancel, moduleKey }: Readonly<ReferenceEditorProps>) {
  const { t } = useTranslation();
  const [isLookingUp, setIsLookingUp] = useState(false);

  const { form, clearDraft } = useDraftForm<ReferenceFormData>({
    moduleKey,
    schema: referenceFormSchema,
    defaults: {
      title: '',
      authors: '',
      journal: '',
      year: '',
      doi: '',
      abstractText: '',
      type: '',
      tags: '',
      pdfUrl: '',
      notes: '',
    },
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = form;

  const createRef = useCreateReference();
  const isPending = createRef.isPending;

  const handleDoiLookup = async () => {
    const doi = watch('doi')?.trim();
    if (!doi) {
      toast({ title: t('references.doiRequired'), variant: 'destructive' });
      return;
    }
    setIsLookingUp(true);
    try {
      // AgDR-LOCAL-0019 (#286): resolve through the backend adapter (Crossref →
      // DataCite, circuit-breaker + 24h cache) instead of calling api.crossref.org
      // directly from the browser. The server returns the already-extracted CSL
      // subset, so the editor just maps it onto the form.
      const cleanDoi = doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '');
      const resolved = await referenceControllerResolveDoi({ doi: cleanDoi });

      if (resolved.title) setValue('title', resolved.title);
      if (resolved.authors.length) setValue('authors', resolved.authors.join('; '));
      if (resolved.containerTitle) setValue('journal', resolved.containerTitle);
      if (resolved.published != null) setValue('year', resolved.published);
      if (resolved.type) {
        const typeMap: Record<string, string> = {
          'journal-article': 'ARTICLE',
          book: 'BOOK',
          dissertation: 'THESIS',
          report: 'REPORT',
          'posted-content': 'PREPRINT',
          Dataset: 'OTHER',
        };
        const mapped = typeMap[resolved.type];
        if (mapped) setValue('type', mapped);
      }
      toast({ title: t('references.doiFound') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('references.doiNotFound'),
        variant: 'destructive',
      });
    } finally {
      setIsLookingUp(false);
    }
  };

  const onSubmit = async (data: ReferenceFormData) => {
    try {
      const payload = {
        title: data.title,
        authors: data.authors || undefined,
        journal: data.journal || undefined,
        year: data.year !== '' ? Number(data.year) : undefined,
        doi: data.doi || undefined,
        abstractText: data.abstractText || undefined,
        type: data.type || undefined,
        tags: data.tags || undefined,
        pdfUrl: data.pdfUrl || undefined,
        notes: data.notes || undefined,
      };

      const result = await createRef.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('references.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('references.saveError'), variant: 'destructive' });
    }
  };

  const handleCancel = () => {
    clearDraft();
    onCancel();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SidebarFormBody>
        {/* DOI with automatic-lookup button */}
        <SidebarFormField label={t('references.editor.doi')}>
          <div className="flex gap-2">
            <Input {...register('doi')} placeholder="10.1000/example" className="flex-1" />
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleDoiLookup()}
                    disabled={isLookingUp || isPending}
                    className="shrink-0"
                  >
                    <Search className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t('references.doiLookup')}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </SidebarFormField>

        <SidebarFormField
          label={t('references.editor.title')}
          error={errors.title?.message ? t(errors.title.message) : undefined}
        >
          <Input {...register('title')} placeholder={t('references.editor.title')} autoFocus />
        </SidebarFormField>

        <SidebarFormField label={t('references.editor.authors')}>
          <Input {...register('authors')} placeholder={t('references.editor.authorsPlaceholder')} />
        </SidebarFormField>

        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField label={t('references.editor.journal')}>
            <Input {...register('journal')} placeholder={t('references.editor.journal')} />
          </SidebarFormField>
          <SidebarFormField label={t('references.editor.year')}>
            <Input {...register('year')} type="number" min={1800} max={2100} placeholder="2024" />
          </SidebarFormField>
        </div>

        <SidebarFormField label={t('references.editor.type')}>
          <LabelSelect
            module="references"
            category="TYPE"
            value={watch('type') || null}
            onChange={(v) => setValue('type', v)}
            placeholder={t('references.editor.typePlaceholder')}
          />
        </SidebarFormField>

        <SidebarFormField label={t('references.editor.tags')}>
          <Input {...register('tags')} placeholder={t('references.editor.tagsPlaceholder')} />
        </SidebarFormField>

        <SidebarFormField label={t('references.editor.pdfUrl')}>
          <Input {...register('pdfUrl')} placeholder="https://..." />
        </SidebarFormField>

        <SidebarFormField label={t('references.editor.abstract')}>
          <Textarea
            {...register('abstractText')}
            placeholder={t('references.editor.abstractPlaceholder')}
            rows={3}
          />
        </SidebarFormField>

        <SidebarFormField label={t('references.editor.notes')}>
          <Textarea
            {...register('notes')}
            placeholder={t('references.editor.notesPlaceholder')}
            rows={3}
          />
        </SidebarFormField>
      </SidebarFormBody>

      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('common.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('references.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
