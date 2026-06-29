import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';

import type { UserSearchResult } from '@/api/endpoints/users';
import { usersApi } from '@/api/endpoints/users';

// ═══════════════════════════════════════════════════════════════════════════
// MENTION AUTOCOMPLETE — Dropdown triggered by @ in message input
// ═══════════════════════════════════════════════════════════════════════════

interface MentionAutocompleteProps {
  /** The full text content of the input */
  inputValue: string;
  /** Current cursor position in the input */
  cursorPosition: number;
  /** Whether the autocomplete is active */
  active: boolean;
  /** Called when a user is selected — parent should insert the name at the right position */
  onSelect: (user: UserSearchResult, mentionStart: number) => void;
  /** Called when autocomplete should close */
  onClose: () => void;
  /** Ref to the textarea for positioning */
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  /** ID exposed to the parent so it can set aria-controls on the trigger */
  listboxId?: string;
}

function useSearchUsers(query: string) {
  return useQuery({
    queryKey: ['users', 'search', query],
    queryFn: () => usersApi.search(query).then((r) => r.data),
    enabled: query.length >= 1,
  });
}

/**
 * Extract the mention query from the input text at the cursor position.
 * Returns the text after the last `@` before cursor, or null if no active mention.
 */
export function extractMentionQuery(
  text: string,
  cursorPos: number,
): { query: string; startIndex: number } | null {
  // Look backwards from cursor for @
  const textBeforeCursor = text.slice(0, cursorPos);
  const lastAtIndex = textBeforeCursor.lastIndexOf('@');

  if (lastAtIndex === -1) return null;

  // The @ must be at start of text or preceded by whitespace
  if (lastAtIndex > 0 && !/\s/.test(textBeforeCursor[lastAtIndex - 1]!)) return null;

  const query = textBeforeCursor.slice(lastAtIndex + 1);

  // If query contains newline, the mention was abandoned
  if (query.includes('\n')) return null;

  return { query, startIndex: lastAtIndex };
}

export function MentionAutocomplete({
  inputValue,
  cursorPosition,
  active,
  onSelect,
  onClose,
  textareaRef,
  listboxId,
}: Readonly<MentionAutocompleteProps>) {
  const { t } = useTranslation();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const generatedId = useId();
  const resolvedListboxId = listboxId ?? `mention-listbox-${generatedId}`;

  const mentionInfo = active ? extractMentionQuery(inputValue, cursorPosition) : null;
  const searchQuery = mentionInfo?.query ?? '';

  const { data: users } = useSearchUsers(searchQuery);
  const filteredUsers = useMemo(() => users ?? [], [users]);

  // Reset selection when results change
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resetting index on result list change is intentional derived state, not a side effect
    setSelectedIndex(0);
  }, [filteredUsers.length]);

  const handleSelect = useCallback(
    (user: UserSearchResult) => {
      if (mentionInfo) {
        onSelect(user, mentionInfo.startIndex);
      }
    },
    [mentionInfo, onSelect],
  );

  // Keyboard navigation
  useEffect(() => {
    if (!active || filteredUsers.length === 0) return;

    const textarea = textareaRef.current;
    if (!textarea) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % filteredUsers.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredUsers.length) % filteredUsers.length);
      } else if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        e.stopPropagation();
        handleSelect(filteredUsers[selectedIndex]!);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    textarea.addEventListener('keydown', handleKeyDown);
    return () => textarea.removeEventListener('keydown', handleKeyDown);
  }, [active, filteredUsers, selectedIndex, handleSelect, onClose, textareaRef]);

  if (!active || !mentionInfo || filteredUsers.length === 0) return null;

  return (
    <div
      ref={dropdownRef}
      id={resolvedListboxId}
      role={'listbox' /* NOSONAR — custom combobox pattern, native <select> non viable */}
      aria-label={t('chat.mentionsLabel')}
      className="absolute bottom-full left-0 z-50 mb-1 max-h-48 w-72 animate-in overflow-y-auto rounded-md border glass-popover py-1 shadow-md fade-in-0 zoom-in-95"
    >
      {filteredUsers.map((user, index) => (
        <div
          key={user.id}
          role="option"
          tabIndex={-1}
          aria-selected={index === selectedIndex}
          className={`flex w-full flex-col px-3 py-1.5 text-left transition-colors ${
            index === selectedIndex ? 'bg-muted' : 'hover:bg-muted/50'
          }`}
          onMouseDown={(e) => {
            e.preventDefault(); // Prevent textarea blur
            handleSelect(user);
          }}
          onMouseEnter={() => setSelectedIndex(index)}
        >
          <span className="text-sm font-medium">
            {user.firstName} {user.lastName}
          </span>
          <span className="text-xs text-muted-foreground">{user.email}</span>
        </div>
      ))}
    </div>
  );
}
