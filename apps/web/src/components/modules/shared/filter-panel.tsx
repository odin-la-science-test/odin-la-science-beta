import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

import type { ActiveFilter, FilterConfig, FilterOption } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// FILTER PANEL - Dynamic filter controls
// ═══════════════════════════════════════════════════════════════════════════

interface FilterPanelProps {
  readonly filters: FilterConfig[];
  readonly activeFilters: ActiveFilter[];
  readonly onChange: (filters: ActiveFilter[]) => void;
  readonly className?: string;
}

export function FilterPanel({ filters, activeFilters, onChange, className }: FilterPanelProps) {
  const { t } = useTranslation();

  const getActiveValue = (key: string) => {
    return activeFilters.find((f) => f.key === key)?.value;
  };

  const setFilter = (key: string, value: string | boolean | null) => {
    if (value === null || value === '') {
      // Remove filter
      onChange(activeFilters.filter((f) => f.key !== key));
    } else {
      // Update or add filter
      const exists = activeFilters.find((f) => f.key === key);
      if (exists) {
        onChange(activeFilters.map((f) => (f.key === key ? { ...f, value } : f)));
      } else {
        onChange([...activeFilters, { key, value }]);
      }
    }
  };

  // multi-select (issue #270): the active value is an ARRAY of selected option
  // values; toggling an option adds/removes it. The array lives directly on the
  // ActiveFilter (its `value` already permits `string[]`) so it persists with
  // the rest of the filter state. An empty result removes the filter entirely
  // (= no filter / matches all), keeping the active-filter count honest.
  const toggleMultiValue = (key: string, optionValue: string) => {
    const current = activeFilters.find((f) => f.key === key)?.value;
    const selected = Array.isArray(current) ? current.map(String) : [];
    const next = selected.includes(optionValue)
      ? selected.filter((v) => v !== optionValue)
      : [...selected, optionValue];
    if (next.length === 0) {
      onChange(activeFilters.filter((f) => f.key !== key));
    } else if (activeFilters.some((f) => f.key === key)) {
      onChange(activeFilters.map((f) => (f.key === key ? { ...f, value: next } : f)));
    } else {
      onChange([...activeFilters, { key, value: next }]);
    }
  };

  const clearAll = () => {
    onChange([]);
  };

  return (
    <div data-tour="filter-panel" className={cn('space-y-0', className)}>
      {filters.map((filter, i) => (
        <div
          key={filter.key}
          className={cn('py-3 first:pt-0 last:pb-0', i > 0 && 'border-t border-foreground/25')}
        >
          <FilterControl
            filter={filter}
            value={getActiveValue(filter.key)}
            onChange={(value) => setFilter(filter.key, value)}
            onToggleMulti={(optionValue) => toggleMultiValue(filter.key, optionValue)}
          />
        </div>
      ))}

      {activeFilters.length > 0 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={clearAll}
          className="w-full text-muted-foreground hover:text-foreground"
        >
          <X className="mr-2 h-3 w-3" />
          {t('modules.clearFilters')}
        </Button>
      )}
    </div>
  );
}

// ─── Single Filter Control ───
interface FilterControlProps {
  filter: FilterConfig;
  value: string | string[] | boolean | [number, number] | undefined;
  onChange: (value: string | boolean | null) => void;
  /** Toggle one option in a multi-select filter (additive — issue #270). */
  onToggleMulti: (optionValue: string) => void;
}

function FilterControl({ filter, value, onChange, onToggleMulti }: Readonly<FilterControlProps>) {
  const { t } = useTranslation();

  if (filter.type === 'multi-select' && filter.options) {
    const selected = Array.isArray(value) ? value.map(String) : [];
    return (
      <fieldset className="space-y-1.5 border-0 p-0">
        <legend className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {filter.label}
        </legend>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={filter.label}>
          {filter.options.map((option) => (
            <FilterChip
              key={option.value}
              option={option}
              selected={selected.includes(option.value)}
              onClick={() => onToggleMulti(option.value)}
            />
          ))}
        </div>
      </fieldset>
    );
  }

  if (filter.type === 'select' && filter.options) {
    return (
      <fieldset className="space-y-1.5 border-0 p-0">
        <legend className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {filter.label}
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {filter.options.map((option) => (
            <FilterChip
              key={option.value}
              option={option}
              selected={value === option.value}
              onClick={() => onChange(value === option.value ? null : option.value)}
            />
          ))}
        </div>
      </fieldset>
    );
  }

  if (filter.type === 'favorite') {
    return (
      <fieldset className="space-y-1.5 border-0 p-0">
        <legend className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {filter.label}
        </legend>
        <FilterChip
          option={{ value: 'true', label: t('common.favoritesOnly') }}
          selected={value === true}
          onClick={() => onChange(value === true ? null : true)}
        />
      </fieldset>
    );
  }

  if (filter.type === 'boolean') {
    const yesLabel = t('common.yes');
    const noLabel = t('common.no');

    return (
      <fieldset className="space-y-1.5 border-0 p-0">
        <legend className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {filter.label}
        </legend>
        <div className="flex gap-1.5">
          <FilterChip
            option={{ value: 'true', label: yesLabel }}
            selected={value === true}
            onClick={() => onChange(value === true ? null : true)}
          />
          <FilterChip
            option={{ value: 'false', label: noLabel }}
            selected={value === false}
            onClick={() => onChange(value === false ? null : false)}
          />
        </div>
      </fieldset>
    );
  }

  return null;
}

// ─── Filter Chip ───
interface FilterChipProps {
  option: FilterOption;
  selected: boolean;
  onClick: () => void;
}

function FilterChip({ option, selected, onClick }: Readonly<FilterChipProps>) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'chip-base gap-1.5 px-2.5 py-1 text-xs',
        selected ? 'chip-active' : 'chip-inactive',
      )}
    >
      <span>{option.label}</span>
      {option.count !== undefined && (
        <span className="text-[10px] opacity-70">({option.count})</span>
      )}
    </button>
  );
}
