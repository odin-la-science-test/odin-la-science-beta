// ═══════════════════════════════════════════════════════════════════════════
// PDF TOOLKIT TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// Aliases over the orval-generated DTOs, so a backend contract change surfaces
// as a TS error here and in every consumer. Never hand-maintained.
// ═══════════════════════════════════════════════════════════════════════════

export type {
  MergePdfDto as MergePdfRequest,
  SplitPdfDtoRangesItem as PageRange,
  PdfDocumentDto as PdfDocument,
  SplitPdfDto as SplitPdfRequest,
  UpdatePdfDocumentDto as UpdatePdfDocumentRequest,
} from '@/api/generated/schemas';
