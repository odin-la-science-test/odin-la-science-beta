/**
 * Single source of truth for allowed upload types. MIME-type allowlists AND the
 * matching file-extension allowlists are both derived from ONE mime→extensions
 * map per category, so the two can never drift apart (they previously lived as
 * separate hand-maintained sets in each module).
 */

type MimeExtensionMap = Readonly<Record<string, readonly string[]>>;

const IMAGE_MIME_EXTENSIONS: MimeExtensionMap = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/gif': ['.gif'],
  'image/webp': ['.webp'],
  // image/svg+xml excluded: SVGs can contain scripts (stored XSS)
};

const DOCUMENT_MIME_EXTENSIONS: MimeExtensionMap = {
  'application/pdf': ['.pdf'],
  'text/plain': ['.txt'],
  'text/csv': ['.csv'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.ms-excel': ['.xls'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'application/vnd.ms-powerpoint': ['.ppt'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
};

const ARCHIVE_MIME_EXTENSIONS: MimeExtensionMap = {
  'application/zip': ['.zip'],
  'application/x-zip-compressed': ['.zip'],
};

function mimeSet(...maps: MimeExtensionMap[]): ReadonlySet<string> {
  return new Set(maps.flatMap((m) => Object.keys(m)));
}

function extensionSet(...maps: MimeExtensionMap[]): ReadonlySet<string> {
  return new Set(maps.flatMap((m) => Object.values(m).flat()));
}

export const ALLOWED_IMAGE_MIME_TYPES = mimeSet(IMAGE_MIME_EXTENSIONS);

export const ALLOWED_FILE_MIME_TYPES = mimeSet(
  IMAGE_MIME_EXTENSIONS,
  DOCUMENT_MIME_EXTENSIONS,
  ARCHIVE_MIME_EXTENSIONS,
);

export const ALLOWED_IMAGE_EXTENSIONS = extensionSet(IMAGE_MIME_EXTENSIONS);

export const ALLOWED_FILE_EXTENSIONS = extensionSet(
  IMAGE_MIME_EXTENSIONS,
  DOCUMENT_MIME_EXTENSIONS,
  ARCHIVE_MIME_EXTENSIONS,
);
