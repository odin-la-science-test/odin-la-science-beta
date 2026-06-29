import { Command } from 'cmdk';
import { ChevronRight } from 'lucide-react';

import { DynamicIcon } from '@/components/ui/dynamic-icon';
import type { SearchResult } from '@/hooks';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// SearchResultItem — display of a federated search result
// ═══════════════════════════════════════════════════════════════════════════

export interface SearchResultItemProps {
  result: SearchResult;
  onSelect: () => void;
}

export function SearchResultItem({ result, onSelect }: Readonly<SearchResultItemProps>) {
  return (
    <Command.Item
      onSelect={onSelect}
      value={`${result.moduleId}-${result.id}-${result.title}`}
      keywords={[result.title, result.subtitle ?? '', ...(result.tags ?? [])]}
      className={cn(
        'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5',
        'text-sm text-foreground/90',
        'data-[selected=true]:bg-muted data-[selected=true]:text-foreground',
        'transition-colors duration-150',
      )}
    >
      <span className="text-muted-foreground">
        <DynamicIcon name={result.icon} className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{result.title}</div>
        {result.subtitle && (
          <div className="mt-0.5 truncate text-xs text-muted-foreground">{result.subtitle}</div>
        )}
      </div>
      {result.tags && result.tags.length > 0 && (
        <div className="hidden items-center gap-1 sm:flex">
          {result.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="rounded bg-muted/50 px-1.5 py-0.5 text-[10px] text-muted-foreground"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
      <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground/50" />
    </Command.Item>
  );
}
