import { isValidElement } from 'react';

import type { MessageReactionDTO } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// MESSAGE BUBBLE UTILS — Pure utility functions and types
// ═══════════════════════════════════════════════════════════════════════════

export const MENTION_REGEX = /@([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;

/** Splits text into plain strings and highlighted @mention spans */
export function highlightMentions(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const regex = new RegExp(MENTION_REGEX.source, 'g');
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    parts.push(
      <span
        key={match.index}
        className="rounded bg-[var(--module-accent)]/10 px-0.5 font-medium text-[var(--module-accent)]"
      >
        {match[0]}
      </span>,
    );
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

/** Recursively walks React children and highlights @mention patterns in text nodes */
export function highlightMentionsInChildren(children: React.ReactNode): React.ReactNode {
  if (typeof children === 'string') {
    return <>{highlightMentions(children)}</>;
  }
  if (Array.isArray(children)) {
    // Array.isArray widens ReactNode (which includes Iterable) to any[]; re-annotate the element.
    return children.map((child: React.ReactNode, i) => {
      let stableKey: string;
      if (typeof child === 'string') {
        stableKey = `text-${child.slice(0, 8)}-${i}`;
      } else if (isValidElement(child) && child.key != null) {
        stableKey = String(child.key);
      } else {
        stableKey = `node-${i}`;
      }
      return <span key={stableKey}>{highlightMentionsInChildren(child)}</span>;
    });
  }
  return children;
}

export interface GroupedReaction {
  emoji: string;
  count: number;
  hasOwn: boolean;
}

export function groupReactions(
  reactions: MessageReactionDTO[],
  currentUserId?: number,
): GroupedReaction[] {
  const map = new Map<string, { count: number; hasOwn: boolean }>();
  for (const r of reactions) {
    const entry = map.get(r.emoji) ?? { count: 0, hasOwn: false };
    entry.count++;
    if (r.userId === currentUserId) entry.hasOwn = true;
    map.set(r.emoji, entry);
  }
  return Array.from(map.entries()).map(([emoji, { count, hasOwn }]) => ({ emoji, count, hasOwn }));
}

export function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
