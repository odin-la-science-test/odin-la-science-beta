import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import {
  SidebarFormActions,
  SidebarFormBody,
  SidebarFormField,
} from '@/components/modules/shared/sidebar-form-components';
import { Button, Input, Textarea } from '@/components/ui';
import { useDraftForm } from '@/hooks/use-draft-form';
import { toast } from '@/hooks/use-toast';

import { useCreateFungus } from '../hooks';
import { type FungusFormData, fungusFormSchema } from '../schema';
import type { Fungus } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// FUNGUS EDITOR - Create a fungus (org contribution)
// Uses useDraftForm for RHF + Zod validation + auto-draft persistence
// ═══════════════════════════════════════════════════════════════════════════

interface FungusEditorProps {
  onSaved: (fungus: Fungus) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function FungusEditor({ onSaved, onCancel, moduleKey }: Readonly<FungusEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<FungusFormData>({
    moduleKey,
    schema: fungusFormSchema,
    defaults: {
      species: '',
      description: '',
      habitat: '',
      morphology: '',
      pathogenicity: '',
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  const createFungus = useCreateFungus();
  const isPending = createFungus.isPending;

  const onSubmit = async (data: FungusFormData) => {
    try {
      const payload = {
        species: data.species,
        description: data.description || undefined,
        habitat: data.habitat || undefined,
        morphology: data.morphology || undefined,
        pathogenicity: data.pathogenicity || undefined,
      };

      const result = await createFungus.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('mycology.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('mycology.saveError'), variant: 'destructive' });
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
          label={t('scientific.species')}
          error={errors.species?.message ? t(errors.species.message) : undefined}
        >
          <Input
            {...register('species')}
            placeholder={t('mycology.speciesPlaceholder')}
            autoFocus
          />
        </SidebarFormField>

        {/* Morphology */}
        <SidebarFormField label={t('scientific.morphology.label')}>
          <Input {...register('morphology')} placeholder={t('mycology.morphologyPlaceholder')} />
        </SidebarFormField>

        {/* Habitat */}
        <SidebarFormField label={t('scientific.habitat')}>
          <Input {...register('habitat')} placeholder={t('mycology.habitatPlaceholder')} />
        </SidebarFormField>

        {/* Pathogenicity */}
        <SidebarFormField label={t('scientific.pathogenicity')}>
          <Input
            {...register('pathogenicity')}
            placeholder={t('mycology.pathogenicityPlaceholder')}
          />
        </SidebarFormField>

        {/* Description */}
        <SidebarFormField label={t('common.description')}>
          <Textarea
            {...register('description')}
            placeholder={t('mycology.descriptionPlaceholder')}
            rows={4}
          />
        </SidebarFormField>
      </SidebarFormBody>

      {/* Actions */}
      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('mycology.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('mycology.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
