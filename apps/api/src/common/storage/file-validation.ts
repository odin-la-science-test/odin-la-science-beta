import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';

import { isConsistentWith, looksLikeText, sniffMimeType, TEXT_MIME_TYPES } from './magic-bytes';
import { fileExtension } from './object-key';

/**
 * One declarative policy describing what a given feature accepts. Replaces the
 * scattered controller-level MIME guards + service-level extension allowlists,
 * so "what can a user attach here?" has exactly one answer per feature, applied
 * at the service boundary (never bypassable by a non-HTTP caller).
 */
export interface FileValidationPolicy {
  readonly allowedMimeTypes: ReadonlySet<string>;
  /** Optional second gate: the extension must match too (defence in depth). */
  readonly allowedExtensions?: ReadonlySet<string>;
  readonly maxBytes: number;
}

export interface ValidatableFile {
  readonly originalname: string;
  readonly mimetype: string;
  readonly size: number;
  /**
   * Raw file head (multer memoryStorage `file.buffer`). Required for the
   * content-based magic-byte check (ASVS V12.2.1, OLS #199). When omitted the
   * declared-mimetype + extension checks still run, but the byte-level check is
   * skipped — callers MUST pass this for untrusted uploads (every current
   * caller has the buffer in hand at the call site).
   */
  readonly buffer?: Buffer;
}

function formatMegabytes(bytes: number): string {
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

/** Throws BadRequest/PayloadTooLarge if the file violates the policy. */
export function validateFile(file: ValidatableFile, policy: FileValidationPolicy): void {
  if (!policy.allowedMimeTypes.has(file.mimetype)) {
    throw new BadRequestException(`File type not allowed: ${file.mimetype}`);
  }
  if (policy.allowedExtensions) {
    const ext = fileExtension(file.originalname);
    if (!policy.allowedExtensions.has(ext)) {
      throw new BadRequestException(`File extension not allowed: ${ext || '(none)'}`);
    }
  }
  if (file.size > policy.maxBytes) {
    throw new PayloadTooLargeException(
      `File exceeds the maximum size of ${formatMegabytes(policy.maxBytes)}`,
    );
  }
  validateContent(file, policy);
}

/**
 * Content-based gate (ASVS V12.2.1, OLS #199). Sniffs the real type from the
 * file's magic bytes and requires it to be (a) detectable, (b) in the policy
 * allowlist, and (c) consistent with the declared mimetype — so a `.png` whose
 * bytes are actually a PDF / HTML / executable is rejected. Types with no
 * reliable magic (text/plain, text/csv) are validated as text instead. Skipped
 * only when the caller supplied no buffer (already guarded above).
 */
function validateContent(file: ValidatableFile, policy: FileValidationPolicy): void {
  if (file.buffer === undefined) return;

  const sniffed = sniffMimeType(file.buffer);

  if (sniffed === undefined) {
    // No binary signature matched. Only allowed if the declared type is a
    // text type the policy permits AND the bytes look like text (no NUL).
    if (TEXT_MIME_TYPES.has(file.mimetype)) {
      if (!looksLikeText(file.buffer)) {
        throw new BadRequestException(
          `File content does not match its declared type: ${file.mimetype}`,
        );
      }
      return;
    }
    throw new BadRequestException(`File content could not be verified for type: ${file.mimetype}`);
  }

  if (!isAllowedContent(sniffed, policy)) {
    throw new BadRequestException(`File type not allowed: ${file.mimetype}`);
  }

  if (!isConsistentWith(file.mimetype, sniffed)) {
    throw new BadRequestException(
      `File content does not match its declared type: ${file.mimetype}`,
    );
  }
}

/**
 * The sniffed *container* type is allowed when its concrete declared variant is
 * in the policy: a ZIP/OLE container is acceptable iff at least one declared
 * MIME mapping onto it is allowlisted. Falls back to a direct allowlist hit for
 * exact-match types (image/*, application/pdf, …).
 */
function isAllowedContent(sniffed: string, policy: FileValidationPolicy): boolean {
  if (policy.allowedMimeTypes.has(sniffed)) return true;
  for (const allowed of policy.allowedMimeTypes) {
    if (isConsistentWith(allowed, sniffed)) return true;
  }
  return false;
}

/** Validates a batch and enforces an optional max-count. */
export function validateFiles(
  files: readonly ValidatableFile[],
  policy: FileValidationPolicy,
  maxFiles?: number,
): void {
  if (maxFiles !== undefined && files.length > maxFiles) {
    throw new BadRequestException(`At most ${maxFiles} files allowed`);
  }
  for (const file of files) {
    validateFile(file, policy);
  }
}
