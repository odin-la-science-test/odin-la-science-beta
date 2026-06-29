import { create } from 'zustand';

// ═══════════════════════════════════════════════════════════════════════════
// AI ANSWER STORE — last `ask` resolution rendered in the bottom panel
//
// AgDR-0217 §6 / AgDR-LOCAL-0029 §7 require substantive `ask` output (an answer,
// a fiche/search, a comparison) to render in the persistent bottom panel with
// source links — NOT an ephemeral toast. AgDR-LOCAL-0045: the resolver emits
// entity names/IDs only; the application fetches the records and drives the
// existing detail panel / comparison UI client-side, so catalogue content never
// entered the LLM prompt. This store decouples use-command-ask (which receives
// the resolution) from the AI-answer bottom tab (which renders it).
// ═══════════════════════════════════════════════════════════════════════════

/** A resolution worth showing in the bottom panel (command/clarify excluded). */
export interface AiAnswerResult {
  /** Q&A answer text — set iff kind='answer'. */
  answer?: string;
  /** Entity names/IDs to look up — set iff kind='search' | 'compare'. */
  terms?: string[];
  /** Whether this is a fiche lookup ('search') or a comparison ('compare'). */
  kind: 'answer' | 'search' | 'compare';
  /** The original natural-language query, for context in the panel header. */
  query: string;
}

interface AiAnswerState {
  /** The most recent resolution to display, or null when nothing has resolved. */
  result: AiAnswerResult | null;
  /** Replace the displayed resolution. */
  setResult: (result: AiAnswerResult) => void;
  /** Clear the panel. */
  clear: () => void;
}

export const useAiAnswerStore = create<AiAnswerState>()((set) => ({
  result: null,
  setResult: (result) => set({ result }),
  clear: () => set({ result: null }),
}));
