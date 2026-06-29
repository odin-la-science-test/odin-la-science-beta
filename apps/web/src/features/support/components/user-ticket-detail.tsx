import { useTranslation } from 'react-i18next';
import { Tag, Trash2 } from 'lucide-react';

import { Badge } from '@/components/modules/shared';
import { DetailPanelContent } from '@/components/modules/shared/detail-panel';
import { Button } from '@/components/ui';
import { toast } from '@/hooks';

import { getStatusVariant } from '../config';
import { useDeleteTicket, useSendMessage } from '../hooks';
import type { SupportTicket } from '../types';
import { ticketCategoryLabel, ticketStatusLabel } from '../types';
import {
  TicketConversation,
  TicketDescriptionBlock,
  TicketMessageInput,
  TicketTimestamps,
} from './ticket-detail-shared';

// ═══════════════════════════════════════════════════════════════════════════
// USER TICKET DETAIL - Detail panel for user support tickets
// Renders content for CollectionLayout's detail portal
// ═══════════════════════════════════════════════════════════════════════════

interface UserTicketDetailProps {
  ticket: SupportTicket;
  onClose: () => void;
}

export function UserTicketDetail({ ticket, onClose }: Readonly<UserTicketDetailProps>) {
  return (
    <DetailPanelContent
      title={ticket.subject}
      subtitle={`#${ticket.id}`}
      actions={ticket.status !== 'CLOSED' ? <UserMessageInput ticketId={ticket.id} /> : undefined}
    >
      <UserTicketDetailContent ticket={ticket} onClose={onClose} />
    </DetailPanelContent>
  );
}

// ─── Message Input (rendered in DetailPanelContent actions slot) ───
function UserMessageInput({ ticketId }: Readonly<{ ticketId: number }>) {
  return (
    <TicketMessageInput
      ticketId={ticketId}
      sendMessage={useSendMessage()}
      placeholderKey="support.messagePlaceholder"
      sentKey="support.messageSent"
      errorKey="support.messageError"
    />
  );
}

// ─── Content ───
function UserTicketDetailContent({
  ticket,
  onClose,
}: Readonly<{
  ticket: SupportTicket;
  onClose: () => void;
}>) {
  const { t } = useTranslation();
  const deleteMutation = useDeleteTicket();

  const handleDelete = () => {
    deleteMutation.mutate(ticket.id, {
      onSuccess: () => {
        toast({ title: t('support.deleted') });
        onClose();
      },
    });
  };

  return (
    <div className="space-y-4">
      {ticket.status === 'OPEN' && (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleDelete()}
            disabled={deleteMutation.isPending}
            className="gap-1.5 text-destructive hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('support.delete')}
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={getStatusVariant(ticket.status)} size="sm">
          {ticketStatusLabel(ticket.status, t)}
        </Badge>
        <Badge variant="secondary" size="sm">
          {ticketCategoryLabel(ticket.category, t)}
        </Badge>
      </div>

      <TicketDescriptionBlock
        description={ticket.description}
        header={
          <label className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            <Tag className="h-3 w-3" />
            {t('support.description')}
          </label>
        }
      />

      <TicketTimestamps ticket={ticket} />

      <TicketConversation ticket={ticket} />
    </div>
  );
}
