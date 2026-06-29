import { useCallback } from 'react';
import { useMutation } from '@tanstack/react-query';

import { aiApi, type ResolveResponse } from '@/api/ai-api';
import { AI_ANSWER_TAB_ID } from '@/components/common/ai-answer/ai-answer-tab-bridge';
// Direct module import (not the @/hooks barrel) to avoid a dependency cycle
// command-palette → use-command-ask → @/hooks → … → command-palette.
import { toast } from '@/hooks/use-toast';
import { type AiAnswerResult, useAiAnswerStore } from '@/stores/ai-answer-store';
import { useBottomPanelStore } from '@/stores/bottom-panel-store';

// AgDR-0217 — Cmd+K `ask`: resolve a natural-language query to ONE of the user's
// authorized modules via /ai/resolve (self-host Mistral). The model translates;
// the backend re-enforces the id; navigation runs the existing (authz) code.

interface AskModule {
  readonly moduleKey: string;
  readonly title: string;
  readonly description: string;
  readonly icon: string;
  readonly routePath: string;
}

type Navigate = (path: string, recentInfo?: { title: string; icon: string }) => void;

type Translate = (key: string, opts?: Record<string, unknown>) => string;

interface DispatchContext {
  readonly modules: readonly AskModule[];
  readonly handleNavigate: Navigate;
  readonly setAnswer: (result: AiAnswerResult) => void;
  readonly openAnswerPanel: () => void;
  readonly t: Translate;
}

/**
 * Route one resolution to the right surface: navigate (command), the persistent
 * bottom panel (answer / search / compare — AgDR-0217 §6 / LOCAL-0029 §7), or a
 * status toast (clarify / nothing actionable). The resolver emitted entity
 * names/IDs only; the panel fetches + renders client-side (LOCAL-0045).
 */
/** The bottom-panel result for an answer/search/compare resolution, or null. */
function toPanelResult(r: ResolveResponse, query: string): AiAnswerResult | null {
  if (r.kind === 'answer' && r.answer) {
    return { kind: 'answer', answer: r.answer, query };
  }
  if ((r.kind === 'search' || r.kind === 'compare') && r.terms && r.terms.length > 0) {
    return { kind: r.kind, terms: r.terms, query };
  }
  return null;
}

function dispatchResolution(r: ResolveResponse, query: string, ctx: DispatchContext): void {
  if (r.kind === 'command' && r.commandId) {
    const mod = ctx.modules.find((m) => m.moduleKey === r.commandId);
    if (mod) {
      ctx.handleNavigate(mod.routePath, { title: mod.title, icon: mod.icon });
      return;
    }
  }
  const panelResult = toPanelResult(r, query);
  if (panelResult) {
    ctx.setAnswer(panelResult);
    ctx.openAnswerPanel();
    ctx.handleNavigate('', undefined); // close the palette; no navigation
    return;
  }
  // clarify / nothing actionable — a status toast.
  toast({ title: r.clarification ?? ctx.t('commandPalette.noResults') });
}

export function useCommandAsk(
  modules: readonly AskModule[],
  handleNavigate: Navigate,
  t: Translate,
) {
  const resolve = useMutation({
    mutationFn: (query: string) =>
      aiApi
        .resolve({
          query,
          items: modules.map((m) => ({
            id: m.moduleKey,
            title: m.title,
            description: m.description || undefined,
          })),
        })
        .then((r) => r.data),
  });

  // AgDR-0217 §6 / AgDR-LOCAL-0029 §7 — substantive `ask` output (answer / fiche
  // search / comparison) renders in the PERSISTENT bottom panel, not a toast.
  const setAnswer = useAiAnswerStore((s) => s.setResult);
  const openAnswerPanel = useCallback(() => {
    // Open the bottom panel and focus the AI-answer tab so the result is visible.
    const panel = useBottomPanelStore.getState();
    panel.setVisible(true);
    panel.setActiveTab(AI_ANSWER_TAB_ID);
  }, []);

  const handleAsk = useCallback(
    (query: string) => {
      if (!query.trim()) return;
      resolve.mutate(query, {
        onSuccess: (r) =>
          dispatchResolution(r, query, { modules, handleNavigate, setAnswer, openAnswerPanel, t }),
        // AgDR-0217: ask-specific error — NOT the correction message (`ai.error`).
        onError: () =>
          toast({
            title: t('commandPalette.askError'),
            variant: 'destructive',
          }),
      });
    },
    [resolve, modules, handleNavigate, setAnswer, openAnswerPanel, t],
  );

  return { resolve, handleAsk };
}
