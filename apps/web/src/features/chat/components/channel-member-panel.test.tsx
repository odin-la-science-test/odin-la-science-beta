import { renderWithProviders } from '@/test/test-utils';

import type { Conversation } from '../types';
import { ChannelMemberPanel } from './channel-member-panel';

// Minimal channel conversation fixture (orval ConversationDto shape).
const conversation: Conversation = {
  id: 1,
  type: 'CHANNEL',
  name: 'general',
  members: [
    {
      userId: 1,
      fullName: 'Alice Owner',
      email: 'alice@test.fr',
      role: 'OWNER',
      mutedMessages: false,
      mutedMentions: false,
    },
  ],
  unreadCount: 0,
  mentionCount: 0,
  updatedAt: new Date().toISOString(),
};

describe('ChannelMemberPanel', () => {
  // WCAG 2.2 SC 4.1.2 (Name, Role, Value) — #726: the icon-only close button
  // must expose an accessible name via an i18n aria-label.
  it('exposes an accessible name on the close button (#726)', () => {
    const { container } = renderWithProviders(
      <ChannelMemberPanel conversation={conversation} open onClose={() => {}} />,
    );

    const closeButton = container.querySelector<HTMLButtonElement>('button[aria-label]');
    expect(closeButton).not.toBeNull();
    const name = closeButton?.getAttribute('aria-label') ?? '';
    expect(name.length).toBeGreaterThan(0);
    expect(name).not.toBe('common.close');
  });
});
