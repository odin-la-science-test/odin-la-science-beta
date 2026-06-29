import { keepPreviousData, useMutation } from '@tanstack/react-query';

import {
  inspectionControllerExport,
  useInspectionControllerAuditReview,
  useInspectionControllerReadiness,
} from '@/api/generated/inspection/inspection';
import api from '@/api/http';

import type { AuditReviewParams, ExportParams } from './types';

// AgDR-LOCAL-0040 (#478) — read-only hooks over the inspection-evidence endpoints.
// The audit log is immutable (AgDR-0136); there is no write surface here.

/** Always-on inspection-readiness score + per-axis breakdown. */
export function useReadiness() {
  return useInspectionControllerReadiness();
}

/**
 * Org-scoped, server-paged audit-review projection over the immutable AuditLog.
 * `keepPreviousData` holds the current page visible while the next page loads, so
 * paging/filtering does not flash an empty table.
 */
export function useAuditReview(params: AuditReviewParams) {
  return useInspectionControllerAuditReview(params, {
    query: { placeholderData: keepPreviousData },
  });
}

/**
 * Build the sealed, hash-chain-verifiable evidence bundle (AgDR-LOCAL-0040). A
 * MUTATION, not a query: the export is an evidence-bearing action the backend
 * journals into the immutable log, so it must fire on demand (one click), never
 * auto-refetch. (orval mis-types the POST as a query — we wrap the raw fn.)
 */
export function useExportBundle() {
  return useMutation({
    mutationFn: (params: ExportParams) => inspectionControllerExport(params),
  });
}

/**
 * Render the SAME sealed bundle as a human-readable PDF (#478). Goes through the
 * raw `api` client with `responseType: 'blob'` rather than the orval method — the
 * endpoint streams `application/pdf` (orval mis-types the POST as a JSON query),
 * and like the JSON export it is a journaled, on-demand action (a MUTATION).
 */
export function useExportPdf() {
  return useMutation({
    mutationFn: async (params: ExportParams) => {
      const res = await api.post<Blob>('/inspection/export/pdf', undefined, {
        params: params,
        responseType: 'blob',
      });
      return res.data;
    },
  });
}
