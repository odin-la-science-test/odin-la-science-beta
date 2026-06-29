import { useEffect } from 'react';

import { useBottomPanelStore } from '@/stores/bottom-panel-store';

import { AiAnswerTabContent } from './ai-answer-tab-content';

// ═══════════════════════════════════════════════════════════════════════════
// AI ANSWER TAB BRIDGE — registers the AI-answer bottom tab app-wide
//
// Mounted once in AppShell (like CommandPalette), so the `ask` answer/fiche/
// comparison surface (AgDR-0217 §6 / AgDR-LOCAL-0029 §7) is available from any
// route — it is not tied to a mounted collection module. use-command-ask opens
// the panel + activates this tab when a resolution arrives.
// ═══════════════════════════════════════════════════════════════════════════

export const AI_ANSWER_TAB_ID = 'ai-answer';

export function AiAnswerTabBridge() {
  const registerTab = useBottomPanelStore((s) => s.registerTab);
  const unregisterTab = useBottomPanelStore((s) => s.unregisterTab);

  useEffect(() => {
    registerTab({
      id: AI_ANSWER_TAB_ID,
      labelKey: 'aiAnswer.tab',
      icon: 'sparkles',
      moduleKey: '__ai-answer__',
      component: AiAnswerTabContent,
      priority: 5,
      // Contextual: opened by the `ask` resolution, never listed as a standalone
      // opener (AgDR-LOCAL-0026) — it would otherwise show empty.
      context: 'selection',
    });
    return () => unregisterTab(AI_ANSWER_TAB_ID);
  }, [registerTab, unregisterTab]);

  return null;
}
