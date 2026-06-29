import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, Plus, X } from 'lucide-react';

import { Button, Input } from '@/components/ui';
import { useCreateLabel, useLabels } from '@/hooks/use-labels';
import { cn } from '@/lib/utils';

interface LabelSelectProps {
  /** Module name (e.g. 'inventory', 'storage') */
  module: string;
  /** Category within the module (e.g. 'ITEM_TYPE', 'UNIT') */
  category: string;
  /** Currently selected value */
  value: string | null;
  /** Callback when selection changes */
  onChange: (value: string) => void;
  /** Placeholder text */
  placeholder?: string;
  /** Additional CSS classes */
  className?: string;
  /** Disable the select */
  disabled?: boolean;
}

export function LabelSelect({
  module,
  category,
  value,
  onChange,
  placeholder,
  className,
  disabled,
}: Readonly<LabelSelectProps>) {
  const { t } = useTranslation();
  const { data: labels, isLoading } = useLabels(module, category);
  const createLabel = useCreateLabel(module, category);
  const [isAdding, setIsAdding] = useState(false);
  const [newValue, setNewValue] = useState('');

  const handleAdd = () => {
    if (!newValue.trim()) return;
    createLabel.mutate(
      { value: newValue.trim() },
      {
        onSuccess: (created) => {
          onChange(created.value);
          setNewValue('');
          setIsAdding(false);
        },
      },
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
    if (e.key === 'Escape') {
      setIsAdding(false);
      setNewValue('');
    }
  };

  if (isLoading) {
    return (
      <div className={cn('flex items-center gap-2 text-xs text-muted-foreground', className)}>
        <Loader2 className="h-3 w-3 animate-spin" />
        {t('common.loading')}
      </div>
    );
  }

  return (
    <div className={cn('space-y-1.5', className)}>
      {/* Select from existing labels */}
      <div className="flex gap-1.5">
        <select
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className="h-9 flex-1 rounded-md border border-border bg-field px-3 text-sm ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        >
          <option value="">{placeholder ?? t('common.select')}</option>
          {labels?.map((label) => (
            <option key={label.id} value={label.value}>
              {label.value}
            </option>
          ))}
        </select>

        {/* Add button */}
        {!disabled && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setIsAdding(!isAdding)}
            className="h-9 w-9 shrink-0"
          >
            {isAdding ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          </Button>
        )}
      </div>

      {/* Inline add form */}
      {isAdding && (
        <div className="flex gap-1.5">
          <Input
            type="text"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('labels.newValuePlaceholder')}
            className="h-8 text-sm"
            autoFocus
          />
          <Button
            type="button"
            size="sm"
            onClick={handleAdd}
            disabled={!newValue.trim() || createLabel.isPending}
            className="h-8 shrink-0"
          >
            {createLabel.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : t('common.add')}
          </Button>
        </div>
      )}
    </div>
  );
}
