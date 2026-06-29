// ═══════════════════════════════════════════════════════════════════════════
// MAIL — Allowed MIME types for attachments
// Mirror of apps/api/src/common/allowed-mime-types.ts
// ═══════════════════════════════════════════════════════════════════════════

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  // image/svg+xml excluded: SVG can contain scripts (stored XSS)
]);

export const ALLOWED_DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);

export const ALLOWED_ARCHIVE_MIME_TYPES = new Set([
  'application/zip',
  'application/x-zip-compressed',
]);

export const ALLOWED_MAIL_ATTACHMENT_MIME_TYPES = new Set([
  ...ALLOWED_IMAGE_MIME_TYPES,
  ...ALLOWED_DOCUMENT_MIME_TYPES,
  ...ALLOWED_ARCHIVE_MIME_TYPES,
]);

export function isAllowedMimeType(mimeType: string): boolean {
  return ALLOWED_MAIL_ATTACHMENT_MIME_TYPES.has(mimeType);
}
