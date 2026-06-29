// ═══════════════════════════════════════════════════════════════════════════
// CHAT ATTACHMENTS — client-side limits + MIME allowlist
//
// Mirrors the backend limits enforced on
// POST /messaging/conversations/:id/messages/attachments so the composer can
// give friendly inline feedback BEFORE the upload round-trip. The allowlist
// mirrors apps/api's allowed-mime-types (images + documents + zip).
// ═══════════════════════════════════════════════════════════════════════════

export const MAX_ATTACHMENTS_PER_MESSAGE = 10;
export const MAX_ATTACHMENT_SIZE = 25 * 1024 * 1024; // 25 MB per file

export const ALLOWED_CHAT_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
]);

const ALLOWED_CHAT_DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/zip',
  'application/x-zip-compressed',
]);

export const ALLOWED_CHAT_ATTACHMENT_MIME_TYPES = new Set([
  ...ALLOWED_CHAT_IMAGE_MIME_TYPES,
  ...ALLOWED_CHAT_DOCUMENT_MIME_TYPES,
]);

/** The `accept` attribute for the file picker — images + the allowed documents. */
export const CHAT_ATTACHMENT_ACCEPT = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  '.pdf',
  '.txt',
  '.csv',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.zip',
].join(',');

export function isAllowedChatMimeType(mimeType: string): boolean {
  return ALLOWED_CHAT_ATTACHMENT_MIME_TYPES.has(mimeType);
}

export function isImageMimeType(mimeType: string): boolean {
  return ALLOWED_CHAT_IMAGE_MIME_TYPES.has(mimeType);
}

/** Reason a candidate file was rejected, for friendly inline messaging. */
export type AttachmentRejection = 'count' | 'size' | 'type';

export interface AttachmentValidationResult {
  accepted: File[];
  rejected: { file: File; reason: AttachmentRejection }[];
}

/**
 * Validates a batch of candidate files against the per-message limits, given the
 * files already staged. Pure + synchronous so the composer can surface inline
 * errors without losing the user's typed text.
 */
export function validateAttachments(
  existing: readonly File[],
  candidates: readonly File[],
): AttachmentValidationResult {
  const accepted: File[] = [];
  const rejected: { file: File; reason: AttachmentRejection }[] = [];
  let runningCount = existing.length;

  for (const file of candidates) {
    if (!isAllowedChatMimeType(file.type)) {
      rejected.push({ file, reason: 'type' });
      continue;
    }
    if (file.size > MAX_ATTACHMENT_SIZE) {
      rejected.push({ file, reason: 'size' });
      continue;
    }
    if (runningCount >= MAX_ATTACHMENTS_PER_MESSAGE) {
      rejected.push({ file, reason: 'count' });
      continue;
    }
    accepted.push(file);
    runningCount += 1;
  }

  return { accepted, rejected };
}
