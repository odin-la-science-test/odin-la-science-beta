import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import {
  SidebarFormActions,
  SidebarFormBody,
  SidebarFormField,
} from '@/components/modules/shared/sidebar-form-components';
import { Button, Input } from '@/components/ui';
import { useDraftForm } from '@/hooks/use-draft-form';
import { toast } from '@/hooks/use-toast';

import { useCreateBacterium } from '../hooks';
import { type BacteriumFormData, bacteriumFormSchema } from '../schema';
import type { Bacterium } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// BACTERIUM EDITOR - Create a bacterium (org contribution)
// Uses useDraftForm for RHF + Zod validation + auto-draft persistence
// ═══════════════════════════════════════════════════════════════════════════

interface BacteriumEditorProps {
  onSaved: (bacterium: Bacterium) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function BacteriumEditor({ onSaved, onCancel, moduleKey }: Readonly<BacteriumEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<BacteriumFormData>({
    moduleKey,
    schema: bacteriumFormSchema,
    defaults: {
      species: '',
      strain: '',
      mlst: '',
      pathogenicity: '',
      habitat: '',
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  const createBacterium = useCreateBacterium();
  const isPending = createBacterium.isPending;

  const onSubmit = async (data: BacteriumFormData) => {
    try {
      const payload = {
        species: data.species,
        strain: data.strain || undefined,
        mlst: data.mlst || undefined,
        pathogenicity: data.pathogenicity || undefined,
        habitat: data.habitat || undefined,
      };

      const result = await createBacterium.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('bacteriology.created') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('bacteriology.saveError'),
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
      animate={{ opacity: 1 }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SidebarFormBody>
        {/* Species */}
        <SidebarFormField
          label={t('bacteriology.species')}
          error={errors.species?.message ? t(errors.species.message) : undefined}
        >
          <Input
            {...register('species')}
            placeholder={t('bacteriology.speciesPlaceholder')}
            autoFocus
          />
        </SidebarFormField>

        {/* Strain */}
        <SidebarFormField label={t('bacteriology.strain')}>
          <Input {...register('strain')} placeholder={t('bacteriology.strainPlaceholder')} />
        </SidebarFormField>

        {/* MLST + Pathogenicity row */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField label={t('bacteriology.mlst')}>
            <Input {...register('mlst')} placeholder={t('bacteriology.mlstPlaceholder')} />
          </SidebarFormField>
          <SidebarFormField label={t('bacteriology.pathogenicity')}>
            <Input
              {...register('pathogenicity')}
              placeholder={t('bacteriology.pathogenicityPlaceholder')}
            />
          </SidebarFormField>
        </div>

        {/* Habitat */}
        <SidebarFormField label={t('bacteriology.habitat')}>
          <Input {...register('habitat')} placeholder={t('bacteriology.habitatPlaceholder')} />
        </SidebarFormField>
      </SidebarFormBody>

      {/* Actions */}
      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('bacteriology.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('bacteriology.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
