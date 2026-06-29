import { useTranslation } from 'react-i18next';

import { getApiErrorDetail } from '@/api/errors';
import { WatchAlertDtoFrequency } from '@/api/generated/schemas';
import {
  SidebarFormActions,
  SidebarFormBody,
  SidebarFormContainer,
  SidebarFormField,
} from '@/components/modules/shared';
import { Button, Input, Textarea, ToggleGroup } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateWatchAlert } from '../hooks';
import { type WatchAlertFormData, watchAlertFormSchema } from '../schema';
import type { WatchAlert, WatchFrequency } from '../types';
import { getFrequencyLabelKey } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// WATCH ALERT EDITOR - Create a watch alert
// ═══════════════════════════════════════════════════════════════════════════

const FREQUENCY_OPTIONS: WatchFrequency[] = Object.values(WatchAlertDtoFrequency);

interface WatchAlertEditorProps {
  onSaved: (alert: WatchAlert) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function WatchAlertEditor({
  onSaved,
  onCancel,
  moduleKey,
}: Readonly<WatchAlertEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<WatchAlertFormData>({
    moduleKey,
    schema: watchAlertFormSchema,
    defaults: { name: '', keywords: '', sources: '', frequency: 'WEEKLY' },
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = form;
  const createWatchAlert = useCreateWatchAlert();
  const isPending = createWatchAlert.isPending;

  const currentFrequency = watch('frequency');
  const frequencyOptions = FREQUENCY_OPTIONS.map((v) => ({
    value: v,
    label: t(getFrequencyLabelKey(v)),
  }));

  const parseList = (raw: string): string[] =>
    raw
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

  const onSubmit = async (data: WatchAlertFormData) => {
    try {
      const result = await createWatchAlert.mutateAsync({
        name: data.name,
        keywords: parseList(data.keywords),
        sources: parseList(data.sources),
        frequency: data.frequency,
      });
      clearDraft();
      onSaved(result);
      toast({ title: t('biblioWatch.created') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('biblioWatch.saveError'),
        variant: 'destructive',
      });
    }
  };

  const handleCancel = () => {
    clearDraft();
    onCancel();
  };

  return (
    <SidebarFormContainer>
      <SidebarFormBody>
        <SidebarFormField
          label={t('biblioWatch.name')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
        >
          <Input
            {...register('name')}
            placeholder={t('biblioWatch.namePlaceholder')}
            className="text-base font-semibold"
            autoFocus
          />
        </SidebarFormField>

        <SidebarFormField label={t('biblioWatch.frequency')}>
          <ToggleGroup
            value={currentFrequency}
            onChange={(v) => setValue('frequency', v)}
            options={frequencyOptions}
            aria-label={t('biblioWatch.frequency')}
          />
        </SidebarFormField>

        <SidebarFormField label={t('biblioWatch.keywordsLabel')}>
          <Textarea
            {...register('keywords')}
            placeholder={t('biblioWatch.keywordsPlaceholder')}
            rows={3}
          />
        </SidebarFormField>

        <SidebarFormField label={t('biblioWatch.sourcesLabel')}>
          <Textarea
            {...register('sources')}
            placeholder={t('biblioWatch.sourcesPlaceholder')}
            rows={2}
          />
        </SidebarFormField>
      </SidebarFormBody>

      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('biblioWatch.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('biblioWatch.create')}
        </Button>
      </SidebarFormActions>
    </SidebarFormContainer>
  );
}
