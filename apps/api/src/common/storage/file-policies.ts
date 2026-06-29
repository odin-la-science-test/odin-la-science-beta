import {
  ALLOWED_FILE_EXTENSIONS,
  ALLOWED_FILE_MIME_TYPES,
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_IMAGE_MIME_TYPES,
} from '../allowed-mime-types';
import type { FileValidationPolicy } from './file-validation';

const MB = 1024 * 1024;

export const MAX_GENERIC_FILE_BYTES = 50 * MB;
export const MAX_MAIL_ATTACHMENT_BYTES = 25 * MB;
export const MAX_MAIL_ATTACHMENTS_PER_MAIL = 10;
export const MAX_QUICKSHARE_FILE_BYTES = 50 * MB;
export const MAX_QUICKSHARE_FILES_PER_SHARE = 10;
export const MAX_CHAT_ATTACHMENT_BYTES = 25 * MB;
export const MAX_CHAT_ATTACHMENTS_PER_MESSAGE = 10;
export const MAX_NOTE_IMAGE_BYTES = 10 * MB;

/** file-storage module — generic per-user drive. */
export const GENERIC_FILE_POLICY: FileValidationPolicy = {
  allowedMimeTypes: ALLOWED_FILE_MIME_TYPES,
  allowedExtensions: ALLOWED_FILE_EXTENSIONS,
  maxBytes: MAX_GENERIC_FILE_BYTES,
};

/** mail module — internal-mail attachments. */
export const MAIL_ATTACHMENT_POLICY: FileValidationPolicy = {
  allowedMimeTypes: ALLOWED_FILE_MIME_TYPES,
  allowedExtensions: ALLOWED_FILE_EXTENSIONS,
  maxBytes: MAX_MAIL_ATTACHMENT_BYTES,
};

/** quickshare module — temporary share-and-expire uploads. */
export const QUICKSHARE_FILE_POLICY: FileValidationPolicy = {
  allowedMimeTypes: ALLOWED_FILE_MIME_TYPES,
  allowedExtensions: ALLOWED_FILE_EXTENSIONS,
  maxBytes: MAX_QUICKSHARE_FILE_BYTES,
};

/** messaging module — chat attachments. */
export const CHAT_ATTACHMENT_POLICY: FileValidationPolicy = {
  allowedMimeTypes: ALLOWED_FILE_MIME_TYPES,
  allowedExtensions: ALLOWED_FILE_EXTENSIONS,
  maxBytes: MAX_CHAT_ATTACHMENT_BYTES,
};

/** note module — ELN note images (images only). */
export const NOTE_IMAGE_POLICY: FileValidationPolicy = {
  allowedMimeTypes: ALLOWED_IMAGE_MIME_TYPES,
  allowedExtensions: ALLOWED_IMAGE_EXTENSIONS,
  maxBytes: MAX_NOTE_IMAGE_BYTES,
};

export const MAX_PDF_DOCUMENT_BYTES = 50 * MB;

/** pdf-toolkit module — owned PDF document library; PDFs only (AgDR-LOCAL-0047). */
export const PDF_DOCUMENT_POLICY: FileValidationPolicy = {
  allowedMimeTypes: new Set(['application/pdf']),
  allowedExtensions: new Set(['.pdf']),
  maxBytes: MAX_PDF_DOCUMENT_BYTES,
};
