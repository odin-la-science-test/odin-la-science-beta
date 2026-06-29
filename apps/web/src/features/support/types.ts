// ═══════════════════════════════════════════════════════════════════════════
// SUPPORT TYPES - Domain types for support ticket module
// ═══════════════════════════════════════════════════════════════════════════

import type { TFunction } from 'i18next';

import type { TicketCategory, TicketPriority, TicketStatus } from '@/api/generated/enums';

// Enums support : derives du contrat OpenAPI (schema.ts → enums.ts).
export type { TicketCategory, TicketPriority, TicketStatus } from '@/api/generated/enums';

export function ticketStatusLabel(status: TicketStatus, t: TFunction): string {
  switch (status) {
    case 'OPEN':
      return t('support.statuses.OPEN');
    case 'IN_PROGRESS':
      return t('support.statuses.IN_PROGRESS');
    case 'RESOLVED':
      return t('support.statuses.RESOLVED');
    case 'CLOSED':
      return t('support.statuses.CLOSED');
    case 'REOPENED':
      return t('support.statuses.REOPENED');
  }
}

export function ticketPriorityLabel(priority: TicketPriority, t: TFunction): string {
  switch (priority) {
    case 'LOW':
      return t('support.priorities.LOW');
    case 'MEDIUM':
      return t('support.priorities.MEDIUM');
    case 'HIGH':
      return t('support.priorities.HIGH');
    case 'CRITICAL':
      return t('support.priorities.CRITICAL');
  }
}

export function ticketCategoryLabel(
  category: TicketCategory | null | undefined,
  t: TFunction,
): string {
  switch (category) {
    case 'BUG':
      return t('support.categories.BUG');
    case 'FEATURE_REQUEST':
      return t('support.categories.FEATURE_REQUEST');
    case 'QUESTION':
      return t('support.categories.QUESTION');
    case 'BILLING':
      return t('support.categories.BILLING');
    case 'OTHER':
      return t('support.categories.OTHER');
    default:
      return '';
  }
}

// Domain shapes are the orval-generated contract types (AgDR-0080).
export type {
  CreateTicketDto as CreateTicketRequest,
  CreateTicketMessageDto as SendMessageRequest,
  TicketDto as SupportTicket,
  TicketMessageDto as TicketMessage,
  TicketStatsDto as TicketStats,
  UpdateTicketDto as UpdateTicketRequest,
} from '@/api/generated/schemas';
