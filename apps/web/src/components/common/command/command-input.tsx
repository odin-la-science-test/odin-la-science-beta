import { type RefObject } from 'react';
import { Command } from 'cmdk';
import { type TFunction } from 'i18next';
import { Loader2, Search, X } from 'lucide-react';

import type { ParsedSearch } from '@/hooks';
import { cn } from '@/lib/utils';

// ─── Command Palette Search Input ───

interface CommandInputProps {
  inputRef: RefObject<HTMLInputElement | null>;
  search: string;
  onSearchChange: (value: string) => void;
  placeholderText: string;
  parsed: ParsedSearch;
  isSearching: boolean;
  onClose: () => void;
  t: TFunction;
}

export function CommandInput({
  inputRef,
  search,
  onSearchChange,
  placeholderText,
  parsed,
  isSearching,
  onClose,
  t,
}: Readonly<CommandInputProps>) {
  return (
    <div className="flex items-center gap-3 border-b border-border/50 px-4">
      {isSearching ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
      ) : (
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
      )}
      <Command.Input
        ref={inputRef}
        value={search}
        onValueChange={onSearchChange}
        placeholder={placeholderText}
        className={cn(
          'h-12 flex-1 bg-transparent',
          'text-sm placeholder:text-muted-foreground',
          'border-none outline-none',
        )}
      />
      {/* Mode indicator badge */}
      {parsed.mode !== 'mixed' && search.length > 0 && (
        <span
          className={cn(
            'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium',
            parsed.mode === 'command' && 'bg-violet-500/15 text-violet-400',
            parsed.mode === 'entity' && 'bg-primary/10 text-primary',
            parsed.mode === 'tag' && 'bg-amber-500/15 text-amber-400',
          )}
        >
          {parsed.mode === 'command' && t('commandPalette.modes.command')}
          {parsed.mode === 'entity' && t('commandPalette.modes.entity')}
          {parsed.mode === 'tag' && t('commandPalette.modes.tag')}
        </span>
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label={t('common.close')}
        className="rounded p-1 transition-colors hover:bg-muted/50"
      >
        <X className="h-4 w-4 text-muted-foreground" />
      </button>
    </div>
  );
}

// ─── Command Palette Footer ───

interface CommandFooterProps {
  t: TFunction;
  searchResults: { total: number } | undefined;
  parsed: ParsedSearch;
  entityQuery: string;
}

export function CommandFooter({
  t,
  searchResults,
  parsed,
  entityQuery,
}: Readonly<CommandFooterProps>) {
  return (
    <div className="flex items-center justify-between border-t border-border/30 px-4 py-2 text-[10px] text-muted-foreground/50">
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1">
          <kbd className="rounded bg-muted/30 px-1 py-0.5 text-[9px]">↑↓</kbd>
          {t('commandPalette.navigate')}
        </span>
        <span className="flex items-center gap-1">
          <kbd className="rounded bg-muted/30 px-1 py-0.5 text-[9px]">↵</kbd>
          {t('commandPalette.select')}
        </span>
        <span className="flex items-center gap-1">
          <kbd className="rounded bg-muted/30 px-1 py-0.5 text-[9px]">{'Esc'}</kbd>
          {t('commandPalette.close')}
        </span>
      </div>
      {searchResults &&
        (parsed.mode === 'entity' || parsed.mode === 'tag') &&
        entityQuery.length >= 2 && (
          <span>{t('commandPalette.resultCount', { count: searchResults.total })}</span>
        )}
    </div>
  );
}
