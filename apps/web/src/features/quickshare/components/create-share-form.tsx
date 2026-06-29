import { useState } from 'react';
import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FileUp, Loader2, Type } from 'lucide-react';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';
import { cn } from '@/lib/utils';

import { useCreateFileShare, useCreateTextShare } from '../hooks';
import { type ShareFormData, shareFormSchema } from '../schema';
import type { SharedItem } from '../types';
import { RecipientPicker } from './recipient-picker';
import { UploadZone } from './upload-zone';

// ═══════════════════════════════════════════════════════════════════════════
// CREATE SHARE DIALOG - Inline form for creating text or file shares
// Uses useDraftForm for RHF + Zod validation + auto-draft persistence
// ═══════════════════════════════════════════════════════════════════════════

interface CreateShareFormProps {
  onCreated: (item: SharedItem) => void;
  onCancel: () => void;
  moduleKey: string;
}

type ExpirationPreset = '1h' | '24h' | '7d' | 'never';

function getExpirationDate(preset: ExpirationPreset): string | null {
  const now = new Date();
  switch (preset) {
    case '1h':
      return new Date(now.getTime() + 60 * 60 * 1000).toISOString();
    case '24h':
      return new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
    case '7d':
      return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
    case 'never':
      return null;
  }
}

export function CreateShareForm({
  onCreated,
  onCancel,
  moduleKey,
}: Readonly<CreateShareFormProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<ShareFormData>({
    moduleKey,
    schema: shareFormSchema,
    defaults: {
      mode: 'text',
      title: '',
      textContent: '',
      expiration: 'never',
      maxDownloads: '',
      recipientEmail: '',
    },
  });

  const { register, control, handleSubmit, watch } = form;
  const mode = watch('mode');
  const recipientEmail = watch('recipientEmail');

  // Non-serializable state — stays local
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const createText = useCreateTextShare();
  const createFile = useCreateFileShare();
  const isPending = createText.isPending || createFile.isPending;

  const canSubmit =
    mode === 'text' ? (watch('textContent') ?? '').trim().length > 0 : selectedFiles.length > 0;

  const onSubmit = async (data: ShareFormData) => {
    try {
      const expiresAt = getExpirationDate(data.expiration);
      const maxDl = data.maxDownloads ? parseInt(data.maxDownloads, 10) : null;
      const resolvedRecipient = recipientEmail || undefined;

      if (data.mode === 'text') {
        const result = await createText.mutateAsync({
          title: data.title || undefined,
          textContent: data.textContent,
          maxDownloads: maxDl,
          expiresAt,
          recipientEmail: resolvedRecipient,
        });
        clearDraft();
        onCreated(result);
        toast({ title: t('quickshare.created') });
      } else if (selectedFiles.length > 0) {
        const result = await createFile.mutateAsync({
          files: selectedFiles,
          title: data.title || undefined,
          maxDownloads: maxDl,
          expiresAt,
          recipientEmail: resolvedRecipient,
        });
        clearDraft();
        onCreated(result);
        toast({ title: t('quickshare.created') });
      }
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('quickshare.createError'),
        variant: 'destructive',
      });
    }
  };

  const handleCancel = () => {
    clearDraft();
    onCancel();
  };

  const expirationOptions: { key: ExpirationPreset; label: string }[] = [
    { key: '1h', label: t('quickshare.expiration1h') },
    { key: '24h', label: t('quickshare.expiration24h') },
    { key: '7d', label: t('quickshare.expiration7d') },
    { key: 'never', label: t('quickshare.expirationNever') },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SidebarFormBody>
        {/* Mode tabs */}
        <Controller
          name="mode"
          control={control}
          render={({ field }) => (
            <div className="flex gap-1 rounded-lg border border-border/40 bg-muted/50 p-1">
              <button
                type="button"
                onClick={() => field.onChange('text')}
                className={cn(
                  'flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-all',
                  field.value === 'text'
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Type className="h-4 w-4" strokeWidth={1.5} />
                {t('quickshare.modeText')}
              </button>
              <button
                type="button"
                onClick={() => field.onChange('file')}
                className={cn(
                  'flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-all',
                  field.value === 'file'
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <FileUp className="h-4 w-4" strokeWidth={1.5} />
                {t('quickshare.modeFile')}
              </button>
            </div>
          )}
        />

        {/* Title */}
        <Input {...register('title')} placeholder={t('quickshare.titlePlaceholder')} />

        {/* Content area */}
        {mode === 'text' ? (
          <Textarea
            {...register('textContent')}
            placeholder={t('quickshare.textPlaceholder')}
            rows={6}
            className="font-mono"
          />
        ) : (
          <UploadZone
            onFilesChange={setSelectedFiles}
            selectedFiles={selectedFiles}
            disabled={isPending}
          />
        )}

        {/* Options row */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <SidebarFormField label={t('quickshare.expiresLabel')} className="flex-1">
            <Controller
              name="expiration"
              control={control}
              render={({ field }) => (
                <div className="flex gap-1">
                  {expirationOptions.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => field.onChange(opt.key)}
                      className={cn(
                        'chip-base flex-1 justify-center px-2 py-1.5 text-xs',
                        field.value === opt.key ? 'chip-active' : 'chip-inactive',
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            />
          </SidebarFormField>

          <SidebarFormField label={t('quickshare.maxDownloadsLabel')} className="w-full sm:w-32">
            <Controller
              name="maxDownloads"
              control={control}
              render={({ field }) => (
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  min="1"
                  placeholder="∞"
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value.replace(/\D/g, ''))}
                  className="h-8 text-xs"
                />
              )}
            />
          </SidebarFormField>
        </div>

        {/* Recipient contact picker */}
        <Controller
          name="recipientEmail"
          control={control}
          render={({ field }) => <RecipientPicker value={field.value} onChange={field.onChange} />}
        />
      </SidebarFormBody>

      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('quickshare.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={!canSubmit || isPending}
          variant="accent"
        >
          {isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
          {isPending ? t('common.loading') : t('quickshare.share')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
