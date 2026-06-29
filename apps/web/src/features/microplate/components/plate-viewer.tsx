import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Copy, MousePointerClick, Paintbrush, Plus, X } from 'lucide-react';

import { Button, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';

import { usePlateDetail, useWells } from '../hooks';
import { mergeWellColors, type Well } from '../types';
import { ContentFillDialog } from './content-fill-dialog';
import { CopyToDialog } from './copy-to-dialog';
import { PlateToolbar } from './plate-toolbar';
import { QuickCreateDialog } from './quick-create-dialog';
import { WellDetailPanel } from './well-detail';

// 3D view is heavy (three.js) — load it only when toggled on.
const Plate3D = lazy(() => import('./plate-3d').then((m) => ({ default: m.Plate3D })));

// ═══════════════════════════════════════════════════════════════════════════
// PLATE VIEWER — Full visual grid of a microplate
// • Shows ALL positions based on format (96 → 8×12, etc.)
// • Colors wells by sampleType (auto-palette); empty cells are interactive
// • Click empty cell → quick-create dialog (row+col pre-filled)
// • Click filled cell → detail/edit panel on the right
// • Select mode → multi-select wells + copy to another plate
// ═══════════════════════════════════════════════════════════════════════════

// --- Layout ---

const PLATE_LAYOUTS: Record<string, { rows: string[]; cols: number[] }> = {
  '6': {
    rows: ['A', 'B'],
    cols: [1, 2, 3],
  },
  '12': {
    rows: ['A', 'B', 'C'],
    cols: [1, 2, 3, 4],
  },
  '24': {
    rows: ['A', 'B', 'C', 'D'],
    cols: [1, 2, 3, 4, 5, 6],
  },
  '48': {
    rows: ['A', 'B', 'C', 'D', 'E', 'F'],
    cols: [1, 2, 3, 4, 5, 6, 7, 8],
  },
  '96': {
    rows: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    cols: Array.from({ length: 12 }, (_, i) => i + 1),
  },
  '384': {
    rows: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P'],
    cols: Array.from({ length: 24 }, (_, i) => i + 1),
  },
};

const DEFAULT_LAYOUT: { rows: string[]; cols: number[] } = {
  rows: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
  cols: Array.from({ length: 12 }, (_, i) => i + 1),
};

function getLayout(format: string): { rows: string[]; cols: number[] } {
  // Try exact match first, then numeric prefix
  const key = Object.keys(PLATE_LAYOUTS).find((k) => format === k || format.startsWith(k));
  return (key ? PLATE_LAYOUTS[key] : PLATE_LAYOUTS['96']) ?? DEFAULT_LAYOUT;
}

// --- Color palette for sampleType ---

const SAMPLE_COLORS = [
  { bg: 'bg-blue-500/75 hover:bg-blue-500', hex: '#3B82F6' },
  { bg: 'bg-emerald-500/75 hover:bg-emerald-500', hex: '#10B981' },
  { bg: 'bg-violet-500/75 hover:bg-violet-500', hex: '#8B5CF6' },
  { bg: 'bg-amber-500/75 hover:bg-amber-500', hex: '#F59E0B' },
  { bg: 'bg-rose-500/75 hover:bg-rose-500', hex: '#F43F5E' },
  { bg: 'bg-cyan-500/75 hover:bg-cyan-500', hex: '#06B6D4' },
  { bg: 'bg-orange-500/75 hover:bg-orange-500', hex: '#F97316' },
  { bg: 'bg-pink-500/75 hover:bg-pink-500', hex: '#EC4899' },
  { bg: 'bg-teal-500/75 hover:bg-teal-500', hex: '#14B8A6' },
  { bg: 'bg-indigo-500/75 hover:bg-indigo-500', hex: '#6366F1' },
];

function buildSampleColorMap(wells: Well[]): Map<string, (typeof SAMPLE_COLORS)[number]> {
  const types = [...new Set(wells.map((w) => w.sampleType).filter((t): t is string => Boolean(t)))];
  const map = new Map<string, (typeof SAMPLE_COLORS)[number]>();
  types.forEach((t, i) => {
    map.set(t, SAMPLE_COLORS[i % SAMPLE_COLORS.length]!);
  });
  return map;
}

// --- Well cell sizes by format ---

function cellSize(format: string): string {
  if (format === '384') return 'h-5 w-5 text-[7px]';
  if (format === '96') return 'h-7 w-7 text-[8px]';
  return 'h-9 w-9 text-[9px]';
}

function formatResult(name: string, value: string, unit: string | null | undefined): string {
  const suffix = unit ? ` ${unit}` : '';
  return `${name}=${value}${suffix}`;
}

function getWellRingClass(isDetailSelected: boolean, isMultiSelected: boolean): string {
  if (isDetailSelected) return 'ring-2 ring-[var(--module-accent)] ring-offset-1';
  if (isMultiSelected) return 'ring-2 ring-emerald-500 ring-offset-1';
  return '';
}

// --- Main component ---

interface PlateViewerProps {
  plateId: number;
  format: string;
}

export function PlateViewer({ plateId, format }: Readonly<PlateViewerProps>) {
  const { t } = useTranslation();
  const { data: wells = [], isLoading } = useWells(plateId);
  const { data: plate } = usePlateDetail(plateId);
  const [selected, setSelected] = useState<Well | null>(null);
  const [creating, setCreating] = useState<{ row: string; col: number } | null>(null);
  const [is3D, setIs3D] = useState(false);

  // Multi-select state
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [showCopyDialog, setShowCopyDialog] = useState(false);
  const [showFillDialog, setShowFillDialog] = useState(false);

  if (isLoading) {
    return (
      <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
        {t('common.loading')}
      </div>
    );
  }

  const layout = getLayout(format);
  const wellMap = new Map<string, Well>();
  for (const w of wells) {
    wellMap.set(`${w.row}${w.column}`, w);
  }

  const colorMap = buildSampleColorMap(wells);
  const size = cellSize(format);
  const legendEntries = [...colorMap.entries()];

  // Effective fill colour for a well: the additive blend of its element colours
  // ("les couleurs des éléments fusionnent"); falls back to the sampleType
  // palette, then null (neutral) when the well carries no colour at all.
  function wellColor(well: Well): string | null {
    const merged = mergeWellColors(well.contents.map((c) => c.color));
    if (merged) return merged;
    if (well.sampleType) return colorMap.get(well.sampleType)?.hex ?? null;
    return null;
  }

  const selectedPositions = wells
    .filter((w) => selectedIds.has(w.id))
    .map((w) => ({ row: w.row, column: w.column }));

  function toggleWellSelection(wellId: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(wellId)) next.delete(wellId);
      else next.add(wellId);
      return next;
    });
  }

  function enterSelectMode() {
    setSelectMode(true);
    setSelected(null);
    setCreating(null);
  }

  function exitSelectMode() {
    setSelectMode(false);
    setSelectedIds(new Set());
  }

  const selectedWells = wells.filter((w) => selectedIds.has(w.id));

  return (
    <div className="flex min-h-0 flex-1 gap-4 overflow-auto p-4">
      <div className="min-w-0 flex-1">
        {/* Toolbar: templates, export, 2D/3D toggle */}
        <div className="mb-3">
          <PlateToolbar
            plateId={plateId}
            plateName={plate?.name ?? `plate-${plateId}`}
            format={format}
            is3D={is3D}
            onToggle3D={() => setIs3D((v) => !v)}
          />
        </div>

        {/* Top bar: legend + select toggle */}
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {/* Legend */}
          {legendEntries.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
              <span className="font-medium">{t('microplate.well.legend')} :</span>
              {legendEntries.map(([type, color]) => (
                <span key={type} className="flex items-center gap-1.5">
                  <span
                    className="inline-block h-3 w-3 rounded-full"
                    style={{ backgroundColor: color.hex }}
                  />
                  {type}
                </span>
              ))}
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full border border-dashed border-border/60 bg-muted/20" />
                {t('microplate.well.empty')}
              </span>
            </div>
          )}

          {/* Select mode toggle */}
          <div className="ml-auto">
            {selectMode ? (
              <Button
                variant="outline"
                size="sm"
                onClick={exitSelectMode}
                className="h-7 gap-1.5 text-xs text-muted-foreground"
              >
                <X className="h-3 w-3" />
                {t('microplate.selection.cancel')}
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={enterSelectMode}
                className="h-7 gap-1.5 text-xs"
              >
                <MousePointerClick className="h-3 w-3" />
                {t('microplate.selection.select')}
              </Button>
            )}
          </div>
        </div>

        {/* Select mode hint */}
        {selectMode && (
          <p className="mb-2 text-xs text-muted-foreground italic">
            {t('microplate.selection.hint')}
          </p>
        )}

        {/* 3D view */}
        {is3D && (
          <Suspense
            fallback={
              <div className="flex h-[420px] items-center justify-center text-sm text-muted-foreground">
                {t('common.loading')}
              </div>
            }
          >
            <Plate3D wells={wells} format={format} />
          </Suspense>
        )}

        {/* Grid */}
        {!is3D && (
        <div className="overflow-x-auto">
          <table className="border-collapse">
            <thead>
              <tr>
                <th className="w-6" />
                {layout.cols.map((c) => (
                  <th
                    key={c}
                    className="pb-1 text-center text-[10px] font-medium text-muted-foreground"
                    style={{ minWidth: format === '384' ? 22 : 34 }}
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {layout.rows.map((row) => (
                <tr key={row}>
                  <td className="pr-1 text-right text-[10px] font-medium text-muted-foreground">
                    {row}
                  </td>
                  {layout.cols.map((col) => {
                    const well = wellMap.get(`${row}${col}`);
                    const hex = well ? wellColor(well) : null;
                    const isDetailSelected = !selectMode && selected?.id === well?.id;
                    const isMultiSelected = selectMode && well != null && selectedIds.has(well.id);

                    const ringClass = getWellRingClass(isDetailSelected, isMultiSelected);

                    if (well) {
                      const colorClass = hex ? '' : 'bg-muted/50 hover:bg-muted/70';

                      return (
                        <td key={col} className="p-0.5">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                style={hex ? { backgroundColor: hex } : undefined}
                                onClick={() => {
                                  if (selectMode) {
                                    toggleWellSelection(well.id);
                                  } else {
                                    setSelected(well);
                                    setCreating(null);
                                  }
                                }}
                                className={`relative ${size} rounded-full font-semibold text-white transition-all ${colorClass} ${ringClass}`}
                              >
                                {isMultiSelected && (
                                  <CheckCircle2 className="absolute inset-0 m-auto h-3 w-3 drop-shadow" />
                                )}
                                {!isMultiSelected && format !== '384' && `${row}${col}`}
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="font-medium">
                                {row}
                                {col}
                                {well.sampleType ? ` · ${well.sampleType}` : ''}
                              </p>
                              {well.contents.length > 0 && (
                                <p className="text-xs opacity-75">
                                  {well.contents.map((c) => c.label).join(', ')}
                                </p>
                              )}
                              {well.results.length > 0 && (
                                <p className="text-xs opacity-75">
                                  {well.results
                                    .map((r) => formatResult(r.name, r.value, r.unit))
                                    .join(', ')}
                                </p>
                              )}
                              {well.sampleId && (
                                <p className="text-xs opacity-75">{well.sampleId}</p>
                              )}
                              {well.content && <p className="text-xs opacity-75">{well.content}</p>}
                              {well.concentration != null && (
                                <p className="text-xs opacity-75">
                                  {well.concentration}{' '}
                                  {well.volume == null ? '' : `· ${well.volume} µL`}
                                </p>
                              )}
                              {well.viability != null && (
                                <p className="text-xs opacity-75">
                                  {t('microplate.well.viability')} : {well.viability}%
                                </p>
                              )}
                              {selectMode && (
                                <p className="mt-1 text-xs font-medium text-emerald-400">
                                  {isMultiSelected
                                    ? t('microplate.selection.clickDeselect')
                                    : t('microplate.selection.clickSelect')}
                                </p>
                              )}
                            </TooltipContent>
                          </Tooltip>
                        </td>
                      );
                    }

                    // Empty cell
                    return (
                      <td key={col} className="p-0.5">
                        {selectMode ? (
                          // In select mode, empty cells are inert
                          <div
                            className={`${size} rounded-full border border-dashed border-border/20 bg-muted/5`}
                          />
                        ) : (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelected(null);
                                  setCreating({ row, col });
                                }}
                                className={`${size} rounded-full border border-dashed border-border/40 bg-muted/10 text-muted-foreground/40 transition-all hover:border-[var(--module-accent)]/60 hover:bg-[var(--module-accent)]/10 hover:text-[var(--module-accent)]`}
                              >
                                {format !== '384' && <Plus className="mx-auto h-3 w-3" />}
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>
                                {t('microplate.well.addWell')} {row}
                                {col}
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}

        {/* Stats */}
        <p className="mt-3 text-xs text-muted-foreground">
          {wells.length} / {layout.rows.length * layout.cols.length}{' '}
          {t('microplate.well.wellsUsed')}
        </p>

        {/* Selection toolbar */}
        {selectMode && selectedIds.size > 0 && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3 py-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
            <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
              {t('microplate.selection.wellsSelected', { count: selectedIds.size })}
            </span>
            <Button
              size="sm"
              onClick={() => setShowFillDialog(true)}
              variant="accent"
              className="ml-auto h-7 gap-1.5 text-xs"
            >
              <Paintbrush className="h-3 w-3" />
              {t('microplate.content.fillSelection')}
            </Button>
            <Button
              size="sm"
              onClick={() => setShowCopyDialog(true)}
              variant="success"
              className="h-7 gap-1.5 text-xs"
            >
              <Copy className="h-3 w-3" />
              {t('microplate.selection.copyTo')}
            </Button>
          </div>
        )}
      </div>

      {/* Side detail panel (only in normal mode) */}
      {!selectMode && selected && (
        <div className="w-72 shrink-0 overflow-y-auto rounded-lg border border-border/40 bg-card">
          <WellDetailPanel well={selected} onClose={() => setSelected(null)} />
        </div>
      )}

      {/* Quick create dialog */}
      {creating && (
        <QuickCreateDialog
          plateId={plateId}
          row={creating.row}
          col={creating.col}
          onClose={() => setCreating(null)}
        />
      )}

      {/* Copy-to dialog */}
      {showCopyDialog && (
        <CopyToDialog
          sourcePlateId={plateId}
          selectedWells={selectedWells}
          onClose={() => setShowCopyDialog(false)}
          onDone={() => {
            setShowCopyDialog(false);
            exitSelectMode();
          }}
        />
      )}

      {/* Bulk fill dialog */}
      {showFillDialog && (
        <ContentFillDialog
          plateId={plateId}
          positions={selectedPositions}
          onClose={() => setShowFillDialog(false)}
          onDone={() => {
            setShowFillDialog(false);
            exitSelectMode();
          }}
        />
      )}
    </div>
  );
}
