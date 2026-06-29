import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';

import { Label, Slider } from '@/components/ui';
import { cn } from '@/lib/utils';

import type { ImageFilter } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// IMAGE VIEWER CONTROLS — Collapsible panel with brightness/contrast/gamma
// sliders, threshold slider, grayscale & invert toggles
// ═══════════════════════════════════════════════════════════════════════════

interface ImageViewerControlsProps {
  readonly filter: ImageFilter;
  readonly onChange: (filter: ImageFilter) => void;
  readonly visible: boolean;
}

function FilterSlider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: Readonly<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}>) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <Label className="text-[10px] text-muted-foreground">{label}</Label>
        <span className="w-8 text-right text-[10px] text-muted-foreground tabular-nums">
          {Number.isInteger(step) ? value : value.toFixed(1)}
        </span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => onChange(typeof v === 'number' ? v : v[0]!)}
      />
    </div>
  );
}

function FilterToggle({
  label,
  checked,
  onChange,
}: Readonly<{
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}>) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        'rounded-md px-2.5 py-1 text-[10px] font-medium transition-all',
        checked ? 'chip-active' : 'chip-inactive',
      )}
    >
      {label}
    </button>
  );
}

export function ImageViewerControls({ filter, onChange, visible }: ImageViewerControlsProps) {
  const { t } = useTranslation();
  const update = (patch: Partial<ImageFilter>) => onChange({ ...filter, ...patch });

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2 }}
          className="overflow-hidden"
        >
          <div className="space-y-3 rounded-lg border border-border/30 glass-popover-dense p-3">
            <FilterSlider
              label={t('imageViewer.brightness')}
              value={filter.brightness}
              min={0}
              max={200}
              step={1}
              onChange={(v) => update({ brightness: v })}
            />
            <FilterSlider
              label={t('imageViewer.contrast')}
              value={filter.contrast}
              min={0}
              max={200}
              step={1}
              onChange={(v) => update({ contrast: v })}
            />
            <FilterSlider
              label={t('imageViewer.gamma')}
              value={filter.gamma}
              min={0.1}
              max={3}
              step={0.1}
              onChange={(v) => update({ gamma: v })}
            />

            {/* Threshold with enable toggle */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label className="text-[10px] text-muted-foreground">
                  {t('imageViewer.threshold')}
                </Label>
                <FilterToggle
                  label={t('imageViewer.thresholdEnable')}
                  checked={filter.threshold !== null}
                  onChange={(on) => update({ threshold: on ? 128 : null })}
                />
              </div>
              {filter.threshold !== null && (
                <Slider
                  value={[filter.threshold]}
                  min={0}
                  max={255}
                  step={1}
                  onValueChange={(v) => update({ threshold: typeof v === 'number' ? v : v[0]! })}
                />
              )}
            </div>

            {/* Toggles */}
            <div className="flex items-center gap-1.5 pt-1">
              <FilterToggle
                label={t('imageViewer.grayscale')}
                checked={filter.grayscale}
                onChange={(v) => update({ grayscale: v })}
              />
              <FilterToggle
                label={t('imageViewer.invert')}
                checked={filter.invert}
                onChange={(v) => update({ invert: v })}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
