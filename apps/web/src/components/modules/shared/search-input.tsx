import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, X } from 'lucide-react';

import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// SEARCH INPUT - Debounced search with clear button
// ═══════════════════════════════════════════════════════════════════════════

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  debounceMs?: number;
  className?: string;
  autoFocus?: boolean;
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  debounceMs = 300,
  className,
  autoFocus = false,
}: Readonly<SearchInputProps>) {
  const { t } = useTranslation();
  const [localValue, setLocalValue] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  const effectivePlaceholder = placeholder ?? t('common.searchPlaceholder');

  // Debounce the onChange callback
  useEffect(() => {
    const timer = setTimeout(() => {
      if (localValue !== value) {
        onChange(localValue);
      }
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [localValue, debounceMs, onChange, value]);

  // Sync external value changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync external value prop to local debounced state
    setLocalValue(value);
  }, [value]);

  const handleClear = () => {
    setLocalValue('');
    onChange('');
    inputRef.current?.focus();
  };

  return (
    <div data-tour="search-input" className={cn('relative', className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={inputRef}
        type="text"
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        placeholder={effectivePlaceholder}
        autoFocus={autoFocus}
        className={cn('pr-9 pl-9', 'placeholder:text-muted-foreground/70')}
      />
      {localValue && (
        <button
          type="button"
          onClick={handleClear}
          aria-label={t('common.clearSearch')}
          className="absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
