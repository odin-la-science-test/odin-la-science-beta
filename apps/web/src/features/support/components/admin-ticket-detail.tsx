import { useTranslation } from 'react-i18next';
import { Mail, User } from 'lucide-react';

import { getApiErrorDetail } from '@/api/errors';
import { TICKET_PRIORITIES } from '@/api/generated/enum-values';
import { TicketDtoStatus } from '@/api/generated/schemas';
import { Badge } from '@/components/modules/shared';
import { DetailPanelContent } from '@/components/modules/shared/detail-panel';
import { toast } from '@/hooks';
import { cn } from '@/lib/utils';

import { getPriorityVariant, getStatusVariant } from '../config';
import { useSendAdminMessage, useUpdateTicketPriority, useUpdateTicketStatus } from '../hooks';
import type { SupportTicket, TicketPriority, TicketStatus } from '../types';
import { ticketCategoryLabel, ticketPriorityLabel, ticketStatusLabel } from '../types';
import {
  TicketConversation,
  TicketDescriptionBlock,
  TicketMessageInput,
  TicketTimestamps,
} from './ticket-detail-shared';

// ═══════════════════════════════════════════════════════════════════════════
// ADMIN TICKET DETAIL - Detail panel for admin support ticket management
// Renders content for CollectionLayout's detail portal
// ═══════════════════════════════════════════════════════════════════════════

interface AdminTicketDetailProps {
  ticket: SupportTicket;
  onClose: () => void;
}

export function AdminTicketDetail({ ticket }: Readonly<AdminTicketDetailProps>) {
  return (
    <DetailPanelContent
      title={ticket.subject}
      subtitle={`#${ticket.id}`}
      actions={ticket.status !== 'CLOSED' ? <AdminMessageInput ticketId={ticket.id} /> : undefined}
    >
      <AdminTicketDetailContent ticket={ticket} />
    </DetailPanelContent>
  );
}

// ─── Message Input ───
function AdminMessageInput({ ticketId }: Readonly<{ ticketId: number }>) {
  return (
    <TicketMessageInput
      ticketId={ticketId}
      sendMessage={useSendAdminMessage()}
      placeholderKey="adminSupport.responsePlaceholder"
      sentKey="adminSupport.responseSent"
      errorKey="adminSupport.responseError"
      ariaLabel="adminSupport.responsePlaceholder"
      sendAriaLabel="adminSupport.send"
    />
  );
}

// ─── Content ───
function AdminTicketDetailContent({ ticket }: Readonly<{ ticket: SupportTicket }>) {
  const { t } = useTranslation();
  const statusMutation = useUpdateTicketStatus();
  const priorityMutation = useUpdateTicketPriority();

  const handleStatusChange = async (status: TicketStatus) => {
    try {
      await statusMutation.mutateAsync({ id: ticket.id, status });
      toast({ title: t('adminSupport.statusUpdated') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('adminSupport.statusError'),
        variant: 'destructive',
      });
    }
  };

  const handlePriorityChange = async (priority: TicketPriority) => {
    try {
      await priorityMutation.mutateAsync({ id: ticket.id, priority });
      toast({ title: t('adminSupport.priorityUpdated') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('adminSupport.priorityError'),
        variant: 'destructive',
      });
    }
  };

  // enum-values.ts TICKET_STATUSES is missing REOPENED, so derive the full status
  // set from the generated DTO enum (CONVENTIONS §Types generated from the API).
  const statuses = Object.values(TicketDtoStatus);
  const priorities = TICKET_PRIORITIES;

  return (
    <div className="space-y-4">
      <div className="space-y-2 rounded-lg border border-border/40 bg-card p-3">
        <div className="flex items-center gap-2">
          <User className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-sm font-medium">{ticket.ownerName}</span>
        </div>
        <div className="flex items-center gap-2">
          <Mail className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">{ticket.ownerEmail}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={getStatusVariant(ticket.status)} size="sm">
          {ticketStatusLabel(ticket.status, t)}
        </Badge>
        <Badge variant={getPriorityVariant(ticket.priority)} size="sm">
          {ticketPriorityLabel(ticket.priority, t)}
        </Badge>
        <Badge variant="secondary" size="sm">
          {ticketCategoryLabel(ticket.category, t)}
        </Badge>
      </div>

      <TicketDescriptionBlock
        description={ticket.description}
        header={
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {t('support.description')}
          </p>
        }
      />

      <TicketTimestamps ticket={ticket} />

      <fieldset className="m-0 space-y-1.5 border-0 p-0">
        <legend className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {t('adminSupport.changeStatus')}
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {statuses.map((status) => (
            <button
              key={status}
              onClick={() => void handleStatusChange(status)}
              disabled={statusMutation.isPending || ticket.status === status}
              aria-pressed={ticket.status === status}
              className={cn(
                'chip-base px-3 py-1.5 text-xs',
                ticket.status === status ? 'chip-active' : 'chip-inactive',
              )}
            >
              {ticketStatusLabel(status, t)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="m-0 space-y-1.5 border-0 p-0">
        <legend className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {t('adminSupport.changePriority')}
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {priorities.map((priority) => (
            <button
              key={priority}
              onClick={() => void handlePriorityChange(priority)}
              disabled={priorityMutation.isPending || ticket.priority === priority}
              aria-pressed={ticket.priority === priority}
              className={cn(
                'chip-base px-3 py-1.5 text-xs',
                ticket.priority === priority ? 'chip-active' : 'chip-inactive',
              )}
            >
              {ticketPriorityLabel(priority, t)}
            </button>
          ))}
        </div>
      </fieldset>

      <TicketConversation ticket={ticket} />
    </div>
  );
}
