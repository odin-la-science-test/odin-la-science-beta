import {
  supportControllerCreate,
  supportControllerCreateAdminMessage,
  supportControllerCreateMessage,
  supportControllerDelete,
  supportControllerFindAll,
  supportControllerFindAllAdmin,
  supportControllerFindById,
  supportControllerGetStats,
  supportControllerRestore,
  supportControllerSearch,
  supportControllerUpdate,
  supportControllerUpdatePriorityAdmin,
  supportControllerUpdateStatusAdmin,
} from '@/api/generated/support/support';
import { orvalCrudApi } from '@/api/module-api-factory';

import type {
  CreateTicketRequest,
  SendMessageRequest,
  SupportTicket,
  UpdateTicketRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// SUPPORT API — backed by the orval-generated client (AgDR-0080)
//
// Tickets now embed their `messages` (each with `admin` + `authorName`) and the
// `ownerName`/`ownerEmail` of the requester, so the detail panels and admin list
// render directly off the ticket — previously the FE read `ticket.messages`,
// which the backend never sent (messages never displayed). Delete is soft, so
// `restore` backs the undo/redo command resolver (AgDR-0197). Admin
// status/priority are query params. The custom fns return the body (orval unwraps).
// ═══════════════════════════════════════════════════════════════════════════

export const supportApi = orvalCrudApi<SupportTicket, CreateTicketRequest, UpdateTicketRequest>({
  getAll: () => supportControllerFindAll().then((r) => r.data),
  getById: (id) => supportControllerFindById(id),
  search: (query) => supportControllerSearch({ query }).then((r) => r.data),
  create: (data) => supportControllerCreate(data),
  update: (id, data) => supportControllerUpdate(id, data),
  delete: (id) => supportControllerDelete(id),
  restore: (id) => supportControllerRestore(id),
});

// ─── User message endpoint ───

export const sendMessage = (id: number, data: SendMessageRequest) =>
  supportControllerCreateMessage(id, data);

// ─── Admin endpoints (not covered by the CRUD factory) ───

export const getAllTickets = () => supportControllerFindAllAdmin().then((r) => r.data);

export const getStats = () => supportControllerGetStats();

export const sendAdminMessage = (id: number, data: SendMessageRequest) =>
  supportControllerCreateAdminMessage(id, data);

export const updateStatus = (id: number, status: string) =>
  supportControllerUpdateStatusAdmin(id, { status });

export const updatePriority = (id: number, priority: string) =>
  supportControllerUpdatePriorityAdmin(id, { priority });
