import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { GitCompareArrows, Search, Sparkles } from 'lucide-react';

import { DynamicIcon } from '@/components/ui/dynamic-icon';
// Direct import (not the @/hooks barrel) — the barrel transitively pulls
// module-registry back into the command/ai-answer tree, creating an import
// cycle (no-circular). #632.
import { type SearchResult, useGlobalSearch } from '@/hooks/use-global-search';
import { cn } from '@/lib/utils';
import { useAiAnswerStore } from '@/stores/ai-answer-store';

// ═══════════════════════════════════════════════════════════════════════════
// AI ANSWER TAB CONTENT — renders the last `ask` resolution in the bottom panel
//
// AgDR-0217 §6 / AgDR-LOCAL-0029 §7: substantive `ask` output renders here (a
// persistent, link-carrying surface), NOT a toast. AgDR-LOCAL-0045: the resolver
// emitted entity names/IDs only; this tab fetches the matching records through
// the EXISTING federated search (client-side, authorized data path) and lists
// them as source links into the detail panel — catalogue content never went near
// the LLM. For a `compare` the same surface lets the user open each entity and
// drive the existing client-side comparison (the rich, config-derived diff is
// gated on the BacDive migration #10 / virology module LOCAL-0044).
// ═══════════════════════════════════════════════════════════════════════════

const ICON_FOR: Record<string, typeof Search> = {
  answer: Sparkles,
  compare: GitCompareArrows,
  search: Search,
};
const HEADING_KEY_FOR: Record<string, string> = {
  answer: 'aiAnswer.answerTitle',
  compare: 'aiAnswer.compareTitle',
  search: 'aiAnswer.searchTitle',
};

/** One federated-search hit rendered as a navigable source link. */
function ResultButton({
  result,
  onOpen,
}: Readonly<{ result: SearchResult; onOpen: (r: SearchResult) => void }>) {
  return (
    <button
      type="button"
      onClick={() => onOpen(result)}
      className={cn(
        'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm',
        'text-foreground/90 transition-colors hover:bg-muted',
      )}
    >
      <span className="text-muted-foreground">
        <DynamicIcon name={result.icon} className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{result.title}</span>
        {result.subtitle && (
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {result.subtitle}
          </span>
        )}
      </span>
    </button>
  );
}

function ResolvedResults({ terms }: Readonly<{ terms: string[] }>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // The resolver emits entity names; we fetch via the existing federated search
  // (authorized, client-side) over the joined terms — no catalogue content was
  // ever sent to the model.
  const query = terms.join(' ');
  const { data, isFetching } = useGlobalSearch(query, 'entity');
  const hasResults = (data?.total ?? 0) > 0;

  if (isFetching) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        {t('aiAnswer.searching')}
      </div>
    );
  }
  if (!hasResults) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        {t('aiAnswer.noEntities', { terms: terms.join(', ') })}
      </div>
    );
  }

  const open = (r: SearchResult) => void navigate(r.path);

  return (
    <div className="space-y-4">
      {data!.groups.map((group) => (
        <div key={group.moduleId} className="space-y-1">
          <h3 className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {t(group.typeLabel)}
          </h3>
          {group.results.map((r) => (
            <ResultButton key={`${group.moduleId}-${r.id}`} result={r} onOpen={open} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function AiAnswerTabContent() {
  const { t } = useTranslation();
  const result = useAiAnswerStore((s) => s.result);

  if (!result) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        {t('aiAnswer.empty')}
      </div>
    );
  }

  const isCompare = result.kind === 'compare';
  const Icon = ICON_FOR[result.kind] ?? Search;
  const headingKey = HEADING_KEY_FOR[result.kind] ?? 'aiAnswer.searchTitle';

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex shrink-0 items-center gap-2 border-b border-border/30 px-4 py-2">
        <Icon className="h-4 w-4 shrink-0 text-primary" />
        <span className="truncate text-sm font-medium">{t(headingKey)}</span>
        <span className="truncate text-xs text-muted-foreground">{result.query}</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {result.kind === 'answer' ? (
          <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
            {result.answer}
          </p>
        ) : (
          <>
            {isCompare && (
              <p className="mb-3 text-xs text-muted-foreground">{t('aiAnswer.compareHint')}</p>
            )}
            <ResolvedResults terms={result.terms ?? []} />
          </>
        )}
      </div>
    </div>
  );
}
