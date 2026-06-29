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

import { useUploadPdf } from '../hooks';
import type { PdfDocument } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// PDF UPLOAD FORM — upload a PDF into the owner's library (rendered as the editor)
// ═══════════════════════════════════════════════════════════════════════════

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB — mirrors the backend PDF_DOCUMENT_POLICY

interface PdfUploadProps {
  onSaved: (item: PdfDocument) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function PdfUpload({ onSaved, onCancel }: Readonly<PdfUploadProps>) {
  const { t } = useTranslation();
  const uploadMutation = useUploadPdf();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [name, setName] = useState('');

  const isPending = uploadMutation.isPending;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (file && file.size > MAX_FILE_SIZE) {
      toast({ title: t('pdfToolkit.fileTooLarge'), variant: 'destructive' });
      e.target.value = '';
      return;
    }
    if (file && file.type !== 'application/pdf') {
      toast({ title: t('pdfToolkit.notPdf'), variant: 'destructive' });
      e.target.value = '';
      return;
    }
    setSelectedFile(file);
    if (file && !name) {
      setName(file.name.replace(/\.pdf$/i, ''));
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile || !name.trim()) return;
    try {
      const result = await uploadMutation.mutateAsync({ file: selectedFile, name: name.trim() });
      onSaved(result);
      toast({ title: t('pdfToolkit.uploaded') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('pdfToolkit.uploadError'),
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
        <SidebarFormField label={t('pdfToolkit.editor.file')}>
          <FileDropzoneButton
            inputRef={fileInputRef}
            selectedFile={selectedFile}
            onFileChange={handleFileChange}
            dropzoneLabel={t('pdfToolkit.editor.dropzone')}
            hintLabel={t('pdfToolkit.maxSize')}
            accept="application/pdf"
          />
        </SidebarFormField>

        <SidebarFormField label={t('pdfToolkit.editor.name')}>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('pdfToolkit.editor.name')}
            autoFocus
          />
        </SidebarFormField>
      </SidebarFormBody>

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
          {isPending ? t('common.uploading') : t('pdfToolkit.upload')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
