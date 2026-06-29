import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FileDown, FileText } from 'lucide-react';

import { Badge } from '@/components/modules/shared/badge';
import { DataTable } from '@/components/modules/shared/data-table';
import { Pagination } from '@/components/modules/shared/pagination';
import type { ColumnDef } from '@/components/modules/types';
import { Button, Input } from '@/components/ui';
// Leaf imports: the `@/hooks` barrel transitively reaches the module-registry, which
// would re-introduce the no-circular cycle through this feature's definition→page.
import { toast } from '@/hooks/use-toast';
import { triggerDownload } from '@/lib/export';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';

import { useAuditReview, useExportBundle, useExportPdf } from '../hooks';
import {
  ACTOR_TYPE_FACETS,
  type ActorTypeFacet,
  actorTypeLabelKey,
  type AuditEntry,
  type ExportParams,
} from '../types';

const PAGE_SIZE = 25;

// Compose the target cell without a nested ternary / nested template (sonarjs).
function formatTarget(row: AuditEntry): string {
  if (!row.targetType) return '—';
  return row.targetId ? `${row.targetType} #${row.targetId}` : row.targetType;
}

export function AuditReviewTable() {
  const { t } = useTranslation();

  const [page, setPage] = useState(0);
  const [actorType, setActorType] = useState<ActorTypeFacet | null>(null);
  const [actionInput, setActionInput] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  // Debounce the free-text action filter so a request does not fire per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setAction(actionInput.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [actionInput]);

  const { data, isLoading, isPlaceholderData } = useAuditReview({
    page,
    size: PAGE_SIZE,
    ...(actorType ? { actorType } : {}),
    ...(action ? { action } : {}),
    ...(from ? { from: `${from}T00:00:00` } : {}),
    ...(to ? { to: `${to}T23:59:59` } : {}),
  });

  const exportMutation = useExportBundle();
  const pdfMutation = useExportPdf();

  // The export covers the SAME filtered segment the inspector is viewing.
  const buildExportParams = (): ExportParams => ({
    ...(actorType ? { actorType } : {}),
    ...(action ? { action } : {}),
    ...(from ? { from: `${from}T00:00:00` } : {}),
    ...(to ? { to: `${to}T23:59:59` } : {}),
  });

  const handleExport = () => {
    exportMutation.mutate(buildExportParams(), {
      onSuccess: (bundle) => {
        const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
        const date = String(bundle.manifest.generatedAt).slice(0, 10);
        triggerDownload(blob, `inspection-evidence-${bundle.manifest.organizationId}-${date}.json`);
        toast({
          title: t('inspection.export.success'),
          description: t('inspection.export.successDesc', { count: bundle.manifest.entryCount }),
        });
      },
      onError: () => toast({ title: t('inspection.export.error'), variant: 'destructive' }),
    });
  };

  const handleExportPdf = () => {
    pdfMutation.mutate(buildExportParams(), {
      onSuccess: (blob) => {
        const date = new Date().toISOString().slice(0, 10);
        triggerDownload(blob, `inspection-evidence-${date}.pdf`);
        toast({ title: t('inspection.export.success') });
      },
      onError: () => toast({ title: t('inspection.export.error'), variant: 'destructive' }),
    });
  };

  const columns = useMemo<ColumnDef<AuditEntry>[]>(
    () => [
      {
        key: 'occurredAt',
        header: t('inspection.audit.columns.occurredAt'),
        width: '12rem',
        render: (_v, row) => (
          <span className="text-muted-foreground tabular-nums">
            {formatDateTime(row.occurredAt)}
          </span>
        ),
      },
      {
        key: 'actorType',
        header: t('inspection.audit.columns.actor'),
        width: '8rem',
        render: (_v, row) => (
          <div className="flex items-center gap-1.5">
            <Badge variant="outline" size="sm">
              {row.actorType}
            </Badge>
            {row.actorId !== null && row.actorId !== undefined && (
              <span className="text-xs text-muted-foreground">#{row.actorId}</span>
            )}
          </div>
        ),
      },
      { key: 'action', header: t('inspection.audit.columns.action') },
      {
        key: 'targetType',
        header: t('inspection.audit.columns.target'),
        render: (_v, row) => formatTarget(row),
      },
      {
        key: 'ipAddress',
        header: t('inspection.audit.columns.ip'),
        width: '10rem',
        render: (_v, row) => (
          <span className="text-muted-foreground tabular-nums">{row.ipAddress ?? '—'}</span>
        ),
      },
    ],
    [t],
  );

  const rows = data?.data ?? [];
  const meta = data?.meta;

  return (
    <div className="space-y-3">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setActorType(null);
              setPage(0);
            }}
            className={cn(
              'chip-base px-2.5 py-1 text-xs',
              actorType === null ? 'chip-active' : 'chip-inactive',
            )}
          >
            {t('inspection.audit.filters.allActors')}
          </button>
          {ACTOR_TYPE_FACETS.map((facet) => (
            <button
              key={facet}
              type="button"
              onClick={() => {
                setActorType(facet);
                setPage(0);
              }}
              className={cn(
                'chip-base px-2.5 py-1 text-xs',
                actorType === facet ? 'chip-active' : 'chip-inactive',
              )}
            >
              {t(actorTypeLabelKey(facet))}
            </button>
          ))}
        </div>
        <Input
          value={actionInput}
          onChange={(e) => setActionInput(e.target.value)}
          placeholder={t('inspection.audit.filters.actionPlaceholder')}
          aria-label={t('inspection.audit.columns.action')}
          className="h-8 max-w-xs flex-1"
        />
        <div className="flex items-center gap-1.5">
          <Input
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(0);
            }}
            aria-label={t('inspection.audit.filters.from')}
            className="h-8 w-auto"
          />
          <span className="text-xs text-muted-foreground">→</span>
          <Input
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(0);
            }}
            aria-label={t('inspection.audit.filters.to')}
            className="h-8 w-auto"
          />
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportPdf}
            disabled={pdfMutation.isPending}
            className="h-8"
          >
            <FileText className="h-4 w-4" strokeWidth={1.5} />
            {t('inspection.export.pdfButton')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            disabled={exportMutation.isPending}
            className="h-8"
          >
            <FileDown className="h-4 w-4" strokeWidth={1.5} />
            {t('inspection.export.button')}
          </Button>
        </div>
      </div>

      <div className={cn(isPlaceholderData && 'opacity-60 transition-opacity')}>
        <DataTable
          data={rows}
          columns={columns}
          isLoading={isLoading}
          emptyMessage={t('inspection.audit.empty')}
        />
      </div>

      {meta && meta.totalElements > 0 && (
        <Pagination
          currentPage={meta.page + 1}
          totalPages={meta.totalPages}
          totalItems={meta.totalElements}
          pageSize={meta.size}
          onPageChange={(p) => setPage(p - 1)}
        />
      )}
    </div>
  );
}
