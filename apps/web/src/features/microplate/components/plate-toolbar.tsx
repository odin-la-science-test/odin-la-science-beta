import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Boxes, Download, FileSpreadsheet, LayoutTemplate, Save } from 'lucide-react';

import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks';
import { triggerDownload } from '@/lib/export';

import { exportApi } from '../api';
import { useApplyTemplate, useCreateTemplate, useTemplates } from '../hooks';
import type { PlateTemplate } from '../types';

// ===============================================================
// PLATE TOOLBAR — save the plate as a reusable template, apply an existing
// template onto it, toggle the 3D view, and export the plan (PDF) or the wells
// + results table (Excel).
// ===============================================================

interface PlateToolbarProps {
  readonly plateId: number;
  readonly plateName: string;
  readonly format: string;
  readonly is3D: boolean;
  readonly onToggle3D: () => void;
}

function useSaveTemplate(format: string, plateId: number, onDone: () => void) {
  const { t } = useTranslation();
  const createTemplate = useCreateTemplate();
  const save = async (name: string) => {
    if (!name.trim()) return;
    try {
      await createTemplate.mutateAsync({ name: name.trim(), format, fromPlateId: plateId });
      toast({ title: t('microplate.template.saved') });
      onDone();
    } catch {
      toast({ title: t('microplate.template.saveError'), variant: 'destructive' });
    }
  };
  return { save, pending: createTemplate.isPending };
}

function SaveTemplateDialog({
  open,
  onOpenChange,
  format,
  plateId,
}: Readonly<{
  open: boolean;
  onOpenChange: (v: boolean) => void;
  format: string;
  plateId: number;
}>) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const { save, pending } = useSaveTemplate(format, plateId, () => {
    onOpenChange(false);
    setName('');
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('microplate.template.saveTitle')}</DialogTitle>
        </DialogHeader>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('microplate.template.namePlaceholder')}
          autoFocus
          onKeyDown={(e) => e.key === 'Enter' && void save(name)}
        />
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            {t('microplate.cancel')}
          </Button>
          <Button
            size="sm"
            variant="accent"
            disabled={!name.trim() || pending}
            onClick={() => void save(name)}
          >
            {t('microplate.template.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TemplateApplySelect({
  plateId,
  templates,
}: Readonly<{ plateId: number; templates: PlateTemplate[] }>) {
  const { t } = useTranslation();
  const applyTemplate = useApplyTemplate(plateId);

  const handleApply = async (templateId: string) => {
    try {
      await applyTemplate.mutateAsync(Number(templateId));
      toast({ title: t('microplate.template.applied') });
    } catch {
      toast({ title: t('microplate.template.applyError'), variant: 'destructive' });
    }
  };

  return (
    <div className="flex items-center gap-1">
      <LayoutTemplate className="h-3.5 w-3.5 text-muted-foreground" />
      <Select onValueChange={(v) => void handleApply(String(v))}>
        <SelectTrigger className="h-7 w-40 text-xs">
          <SelectValue placeholder={t('microplate.template.apply')} />
        </SelectTrigger>
        <SelectContent>
          {templates.map((tpl) => (
            <SelectItem key={tpl.id} value={String(tpl.id)}>
              {tpl.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function ExportButtons({
  plateId,
  plateName,
}: Readonly<{ plateId: number; plateName: string }>) {
  const { t } = useTranslation();
  const [exporting, setExporting] = useState(false);

  const handleExport = async (kind: 'xlsx' | 'pdf') => {
    setExporting(true);
    try {
      const blob = kind === 'xlsx' ? await exportApi.xlsx(plateId) : await exportApi.pdf(plateId);
      const safe = plateName.replace(/[^\w.-]+/g, '_') || `plate-${plateId}`;
      triggerDownload(blob, `${safe}.${kind}`);
    } catch {
      toast({ title: t('microplate.export.error'), variant: 'destructive' });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="ml-auto flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        className="h-7 gap-1.5 text-xs"
        disabled={exporting}
        onClick={() => void handleExport('pdf')}
      >
        <Download className="h-3.5 w-3.5" />
        {t('microplate.export.pdf')}
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="h-7 gap-1.5 text-xs"
        disabled={exporting}
        onClick={() => void handleExport('xlsx')}
      >
        <FileSpreadsheet className="h-3.5 w-3.5" />
        {t('microplate.export.excel')}
      </Button>
    </div>
  );
}

export function PlateToolbar({ plateId, plateName, format, is3D, onToggle3D }: PlateToolbarProps) {
  const { t } = useTranslation();
  const { data: templates = [] } = useTemplates();
  const [saveOpen, setSaveOpen] = useState(false);
  const compatible = templates.filter((tpl) => tpl.format === format);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" className="h-7 gap-1.5 text-xs" onClick={onToggle3D}>
        <Boxes className="h-3.5 w-3.5" />
        {is3D ? t('microplate.view.grid') : t('microplate.view.threeD')}
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="h-7 gap-1.5 text-xs"
        onClick={() => setSaveOpen(true)}
      >
        <Save className="h-3.5 w-3.5" />
        {t('microplate.template.save')}
      </Button>
      {compatible.length > 0 && <TemplateApplySelect plateId={plateId} templates={compatible} />}
      <ExportButtons plateId={plateId} plateName={plateName} />
      <SaveTemplateDialog
        open={saveOpen}
        onOpenChange={setSaveOpen}
        format={format}
        plateId={plateId}
      />
    </div>
  );
}
