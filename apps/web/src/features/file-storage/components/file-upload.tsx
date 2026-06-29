import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import {
  FileDropzoneButton,
  SidebarFormActions,
  SidebarFormBody,
  SidebarFormField,
} from '@/components/modules/shared';
import { Button, Input } from '@/components/ui';
import { toast } from '@/hooks';

import { useStorageStats, useUploadFile } from '../hooks';
import type { StoredFile } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// FILE UPLOAD FORM - Upload a file with name and optional path
// ═══════════════════════════════════════════════════════════════════════════

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB — mirrors backend @fastify/multipart limit

interface FileUploadProps {
  onSaved: (item: StoredFile) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function FileUpload({ onSaved, onCancel }: Readonly<FileUploadProps>) {
  const { t } = useTranslation();
  const uploadMutation = useUploadFile();
  const { data: stats } = useStorageStats();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [path, setPath] = useState('');

  const isPending = uploadMutation.isPending;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (file && file.size > MAX_FILE_SIZE) {
      toast({ title: t('fileStorage.fileTooLarge'), variant: 'destructive' });
      e.target.value = '';
      return;
    }
    setSelectedFile(file);
    if (file && !name) {
      setName(file.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile || !name.trim()) return;

    if (stats && stats.usedBytes + selectedFile.size > stats.quotaBytes) {
      toast({
        title: t('fileStorage.quotaExceeded', { quota: stats.formattedQuota }),
        variant: 'destructive',
      });
      return;
    }

    try {
      const result = await uploadMutation.mutateAsync({
        file: selectedFile,
        name: name.trim(),
        path: path.trim() || undefined,
      });
      onSaved(result);
      toast({ title: t('fileStorage.uploaded') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('fileStorage.uploadError'),
        variant: 'destructive',
      });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SidebarFormBody>
        {/* Storage quota */}
        {stats && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{t('fileStorage.storageUsed')}</span>
              <span>
                {stats.formattedUsed} / {stats.formattedQuota}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${stats.percentUsed}%`,
                  backgroundColor:
                    stats.percentUsed >= 90 ? 'var(--destructive)' : 'var(--module-accent)',
                }}
              />
            </div>
          </div>
        )}

        {/* File input */}
        <SidebarFormField label={t('fileStorage.editor.file')}>
          <FileDropzoneButton
            inputRef={fileInputRef}
            selectedFile={selectedFile}
            onFileChange={handleFileChange}
            dropzoneLabel={t('fileStorage.editor.dropzone')}
            hintLabel={t('fileStorage.maxSize')}
          />
        </SidebarFormField>

        {/* Display name */}
        <SidebarFormField label={t('fileStorage.editor.name')}>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('fileStorage.editor.name')}
            autoFocus
          />
        </SidebarFormField>

        {/* Path */}
        <SidebarFormField label={t('fileStorage.editor.path')}>
          <Input
            value={path}
            onChange={(e) => setPath(e.target.value)}
            placeholder={t('fileStorage.editor.pathPlaceholder')}
          />
        </SidebarFormField>
      </SidebarFormBody>

      {/* Actions */}
      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={onCancel} disabled={isPending}>
          {t('common.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={() => void handleSubmit()}
          disabled={isPending || !selectedFile || !name.trim()}
          variant="accent"
        >
          {isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
          {isPending ? t('common.uploading') : t('fileStorage.upload')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
