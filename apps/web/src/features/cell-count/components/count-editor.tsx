import { useState } from 'react';
import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';
import { cn } from '@/lib/utils';

import { useCreateCount } from '../hooks';
import { type CellCountFormData, cellCountFormSchema, CHAMBER_TYPES } from '../schema';
import type { CellCount } from '../types';
import { getChamberTypeLabelKey } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// COUNT EDITOR - Create a cell count
// Sections: leukocytes, red cells, platelets, bacteria (selectable)
// Counting chamber: Malassez or Thoma
// ═══════════════════════════════════════════════════════════════════════════

type CountSection = 'leukocytes' | 'erythrocytes' | 'platelets' | 'bacteria';

interface CountEditorProps {
  onSaved: (item: CellCount) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function CountEditor({ onSaved, onCancel, moduleKey }: Readonly<CountEditorProps>) {
  const { t } = useTranslation();
  const [activeSections, setActiveSections] = useState<CountSection[]>(['leukocytes']);

  const { form, clearDraft } = useDraftForm<CellCountFormData>({
    moduleKey,
    schema: cellCountFormSchema,
    defaults: {
      date: new Date().toISOString().split('T')[0],
      sampleId: '',
      chamberType: undefined,
      totalWbc: '',
      neutrophils: '',
      eosinophils: '',
      basophils: '',
      monocytes: '',
      lymphocytes: '',
      erythrocytes: '',
      platelets: '',
      bacteria: '',
      volume: '',
      dilutionFactor: '',
      erythrocyteAnomalies: '',
      leukocyteAnomalies: '',
      notes: '',
    },
  });

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = form;
  const createCount = useCreateCount();
  const isPending = createCount.isPending;

  const toggleSection = (section: CountSection) => {
    setActiveSections((prev) =>
      prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section],
    );
  };

  const onSubmit = async (data: CellCountFormData) => {
    try {
      const toNum = (v: string | number) => (v !== '' && v != null ? Number(v) : undefined);
      const payload = {
        date: data.date,
        sampleId: data.sampleId || undefined,
        chamberType: data.chamberType,
        totalWbc: toNum(data.totalWbc),
        neutrophils: toNum(data.neutrophils),
        eosinophils: toNum(data.eosinophils),
        basophils: toNum(data.basophils),
        monocytes: toNum(data.monocytes),
        lymphocytes: toNum(data.lymphocytes),
        erythrocytes: toNum(data.erythrocytes),
        platelets: toNum(data.platelets),
        bacteria: toNum(data.bacteria),
        volume: toNum(data.volume),
        dilutionFactor: toNum(data.dilutionFactor),
        erythrocyteAnomalies: data.erythrocyteAnomalies || undefined,
        leukocyteAnomalies: data.leukocyteAnomalies || undefined,
        notes: data.notes || undefined,
      };

      const result = await createCount.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('cellCount.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('cellCount.saveError'), variant: 'destructive' });
    }
  };

  const handleCancel = () => {
    clearDraft();
    onCancel();
  };

  const sectionOptions: { value: CountSection; label: string }[] = [
    { value: 'leukocytes', label: t('cellCount.sections.leukocytes') },
    { value: 'erythrocytes', label: t('cellCount.sections.erythrocytesShort') },
    { value: 'platelets', label: t('cellCount.sections.platelets') },
    { value: 'bacteria', label: t('cellCount.sections.bacteria') },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SidebarFormBody>
        {/* Echantillon + Date */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField label={t('cellCount.editor.sampleId')}>
            <Input
              {...register('sampleId')}
              placeholder={t('cellCount.editor.sampleId')}
              autoFocus
            />
          </SidebarFormField>
          <SidebarFormField
            label={t('cellCount.editor.date')}
            error={errors.date?.message ? t(errors.date.message) : undefined}
          >
            <Input {...register('date')} type="date" />
          </SidebarFormField>
        </div>

        {/* Chambre de comptage */}
        <SidebarFormField label={t('cellCount.editor.chamberType')}>
          <Controller
            name="chamberType"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value ?? ''}
                onValueChange={(v) => field.onChange(CHAMBER_TYPES.find((ct) => ct === v))}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('cellCount.editor.chamberPlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">{t('cellCount.editor.noChamber')}</SelectItem>
                  {CHAMBER_TYPES.map((ct) => (
                    <SelectItem key={ct} value={ct}>
                      {t(getChamberTypeLabelKey(ct))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </SidebarFormField>

        {/* Parameters */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField label={t('cellCount.editor.volume')}>
            <Input {...register('volume')} type="number" min={0} step="any" placeholder="10" />
          </SidebarFormField>
          <SidebarFormField label={t('cellCount.editor.dilutionFactor')}>
            <Input
              {...register('dilutionFactor')}
              type="number"
              min={0}
              step="any"
              placeholder="20"
            />
          </SidebarFormField>
        </div>

        {/* Section selection */}
        <SidebarFormField label={t('cellCount.editor.countSections')}>
          <div className="flex flex-wrap gap-2">
            {sectionOptions.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => toggleSection(value)}
                className={cn(
                  'chip-base px-3 py-1 text-xs',
                  activeSections.includes(value) ? 'chip-active' : 'chip-inactive',
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </SidebarFormField>

        {/* Leucocytes */}
        {activeSections.includes('leukocytes') && (
          <div className="space-y-3 rounded-md border border-border/30 p-3">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {t('cellCount.sections.leukocytes')}
            </p>
            <SidebarFormField label={t('cellCount.editor.totalWbc')}>
              <Input {...register('totalWbc')} type="number" min={0} placeholder="7500" />
            </SidebarFormField>
            <div className="grid grid-cols-2 gap-3">
              <SidebarFormField label={t('cellCount.editor.neutrophils')}>
                <Input {...register('neutrophils')} type="number" min={0} placeholder="4200" />
              </SidebarFormField>
              <SidebarFormField label={t('cellCount.editor.lymphocytes')}>
                <Input {...register('lymphocytes')} type="number" min={0} placeholder="2600" />
              </SidebarFormField>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <SidebarFormField label={t('cellCount.editor.eosinophils')}>
                <Input {...register('eosinophils')} type="number" min={0} placeholder="150" />
              </SidebarFormField>
              <SidebarFormField label={t('cellCount.editor.basophils')}>
                <Input {...register('basophils')} type="number" min={0} placeholder="50" />
              </SidebarFormField>
              <SidebarFormField label={t('cellCount.editor.monocytes')}>
                <Input {...register('monocytes')} type="number" min={0} placeholder="500" />
              </SidebarFormField>
            </div>
            <SidebarFormField label={t('cellCount.detail.leukocyteAnomalies')}>
              <Textarea
                {...register('leukocyteAnomalies')}
                placeholder={t('cellCount.editor.leukocyteAnomalies')}
                rows={2}
              />
            </SidebarFormField>
          </div>
        )}

        {/* Red blood cells */}
        {activeSections.includes('erythrocytes') && (
          <div className="space-y-3 rounded-md border border-border/30 p-3">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {t('cellCount.sections.erythrocytes')}
            </p>
            <SidebarFormField label={t('cellCount.editor.erythrocytes')}>
              <Input {...register('erythrocytes')} type="number" min={0} placeholder="4800000" />
            </SidebarFormField>
            <SidebarFormField label={t('cellCount.detail.erythrocyteAnomalies')}>
              <Textarea
                {...register('erythrocyteAnomalies')}
                placeholder={t('cellCount.editor.erythrocyteAnomalies')}
                rows={2}
              />
            </SidebarFormField>
          </div>
        )}

        {/* Plaquettes */}
        {activeSections.includes('platelets') && (
          <div className="space-y-3 rounded-md border border-border/30 p-3">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {t('cellCount.sections.platelets')}
            </p>
            <SidebarFormField label={t('cellCount.editor.platelets')}>
              <Input {...register('platelets')} type="number" min={0} placeholder="250000" />
            </SidebarFormField>
          </div>
        )}

        {/* Bacteria */}
        {activeSections.includes('bacteria') && (
          <div className="space-y-3 rounded-md border border-border/30 p-3">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {t('cellCount.sections.bacteria')}
            </p>
            <SidebarFormField label={t('cellCount.editor.bacteria')}>
              <Input {...register('bacteria')} type="number" min={0} placeholder="0" />
            </SidebarFormField>
          </div>
        )}

        {/* Notes */}
        <SidebarFormField label={t('cellCount.detail.notes')}>
          <Textarea {...register('notes')} placeholder={t('cellCount.editor.notes')} rows={3} />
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
          {isPending ? t('common.loading') : t('cellCount.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
