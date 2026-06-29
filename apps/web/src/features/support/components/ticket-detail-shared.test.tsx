import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const toastMock = vi.fn();
vi.mock('@/hooks/use-toast', () => ({ toast: (...args: unknown[]) => toastMock(...args) }));

// The shared <Textarea> embeds an AiCorrectionButton that calls useMutation, so
// the message-input cases need a QueryClient in context.
function withQueryClient(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{ui}</QueryClientProvider>;
}

import type { SupportTicket } from '../types';
import {
  formatTicketDate,
  TicketConversation,
  TicketDescriptionBlock,
  TicketMessageInput,
  TicketTimestamps,
} from './ticket-detail-shared';

function makeTicket(overrides: Partial<SupportTicket> = {}): SupportTicket {
  const base: SupportTicket = {
    id: 1,
    subject: 'Subject',
    description: 'A description',
    priority: 'MEDIUM',
    status: 'OPEN',
    ownerId: 7,
    ownerName: 'Ada',
    ownerEmail: 'ada@example.com',
    messages: [],
    createdAt: '2026-01-02T10:00:00.000Z',
    updatedAt: '2026-01-03T11:00:00.000Z',
  };
  return { ...base, ...overrides };
}

describe('formatTicketDate', () => {
  it('produces a non-empty localized string', () => {
    expect(formatTicketDate('2026-01-02T10:00:00.000Z')).toMatch(/2026/);
  });
});

describe('TicketConversation', () => {
  it('shows the empty state when there are no messages', () => {
    render(<TicketConversation ticket={makeTicket({ messages: [] })} />);
    expect(screen.getByText('support.noMessages')).toBeInTheDocument();
  });

  it('renders each message with its author and content', () => {
    const ticket = makeTicket({
      messages: [
        {
          id: 1,
          ticketId: 1,
          content: 'Hello there',
          admin: false,
          authorName: 'Ada',
          createdAt: '2026-01-02T10:00:00.000Z',
        },
        {
          id: 2,
          ticketId: 1,
          content: 'Admin reply',
          admin: true,
          authorName: 'Support',
          createdAt: '2026-01-02T12:00:00.000Z',
        },
      ],
    });
    render(<TicketConversation ticket={ticket} />);

    expect(screen.getByText('Hello there')).toBeInTheDocument();
    expect(screen.getByText('Admin reply')).toBeInTheDocument();
    expect(screen.getByText('Support')).toBeInTheDocument();
  });
});

describe('TicketTimestamps', () => {
  it('renders the created and updated rows', () => {
    render(<TicketTimestamps ticket={makeTicket()} />);
    expect(screen.getByText('support.createdAt')).toBeInTheDocument();
    expect(screen.getByText('support.updatedAt')).toBeInTheDocument();
  });
});

describe('TicketDescriptionBlock', () => {
  it('renders the header slot and the description body', () => {
    render(<TicketDescriptionBlock description="My description" header={<span>Header</span>} />);
    expect(screen.getByText('Header')).toBeInTheDocument();
    expect(screen.getByText('My description')).toBeInTheDocument();
  });
});

describe('TicketMessageInput', () => {
  it('sends the trimmed message and toasts on success', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    render(
      withQueryClient(
        <TicketMessageInput
          ticketId={42}
          sendMessage={{ mutateAsync, isPending: false }}
          placeholderKey="support.messagePlaceholder"
          sentKey="support.messageSent"
          errorKey="support.messageError"
        />,
      ),
    );

    const textarea = screen.getByPlaceholderText('support.messagePlaceholder');
    fireEvent.change(textarea, { target: { value: '  hi  ' } });
    fireEvent.keyDown(textarea, { key: 'Enter' });

    await waitFor(() =>
      expect(mutateAsync).toHaveBeenCalledWith({ id: 42, data: { content: 'hi' } }),
    );
    expect(toastMock).toHaveBeenCalledWith({ title: 'support.messageSent' });
  });

  it('does not send when the message is blank', () => {
    const mutateAsync = vi.fn();
    render(
      withQueryClient(
        <TicketMessageInput
          ticketId={1}
          sendMessage={{ mutateAsync, isPending: false }}
          placeholderKey="support.messagePlaceholder"
          sentKey="support.messageSent"
          errorKey="support.messageError"
        />,
      ),
    );

    const textarea = screen.getByPlaceholderText('support.messagePlaceholder');
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(mutateAsync).not.toHaveBeenCalled();
  });
});
