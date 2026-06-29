/**
 * Content-based (magic-byte) MIME sniffing — the trust anchor for upload
 * validation (ASVS V12.2.1, OLS #199). The client-declared multer
 * `Content-Type` and the filename extension are both attacker-controlled, so
 * an allowlist of either alone lets any payload through by simply declaring
 * `image/png`. This module inspects the actual bytes of the file head instead.
 *
 * Signatures are hand-rolled (no dependency): `file-type` is ESM-only and
 * awkward inside CommonJS NestJS. The map only needs to cover the types the
 * upload policies actually allow (see `allowed-mime-types.ts`).
 */

/** Bytes inspected from the head of the buffer; the longest signature fits. */
const SNIFF_WINDOW_BYTES = 16;

/** Canonical ZIP container MIME — shared by every PKZIP signature entry. */
const APPLICATION_ZIP = 'application/zip';

interface Signature {
  /** Byte offset at which `bytes` must appear. */
  readonly offset: number;
  /** Expected byte sequence. */
  readonly bytes: readonly number[];
  /** Canonical MIME type these bytes map to. */
  readonly mime: string;
  /**
   * Optional second sequence that must appear at `extraOffset` (containers
   * like WEBP/RIFF that share a leading marker with siblings).
   */
  readonly extraOffset?: number;
  readonly extraBytes?: readonly number[];
}

const ASCII = (s: string): number[] => Array.from(s, (c) => c.charCodeAt(0));

/**
 * Order matters only for readability — `matches` requires the full sequence,
 * so there is no ambiguity between entries. ZIP-based Office formats (docx,
 * xlsx, pptx) and plain `.zip` all share the PKZIP `50 4B 03 04` header, so
 * the deepest the bytes can resolve is `application/zip`; the consistency
 * check below treats those OOXML MIME types as zip-compatible.
 */
const SIGNATURES: readonly Signature[] = [
  // Images
  {
    offset: 0,
    bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    mime: 'image/png',
  },
  { offset: 0, bytes: [0xff, 0xd8, 0xff], mime: 'image/jpeg' },
  { offset: 0, bytes: ASCII('GIF87a'), mime: 'image/gif' },
  { offset: 0, bytes: ASCII('GIF89a'), mime: 'image/gif' },
  // WEBP: "RIFF" .... "WEBP"
  {
    offset: 0,
    bytes: ASCII('RIFF'),
    extraOffset: 8,
    extraBytes: ASCII('WEBP'),
    mime: 'image/webp',
  },
  // Documents
  { offset: 0, bytes: ASCII('%PDF-'), mime: 'application/pdf' },
  // OLE Compound File — legacy Office (.doc/.xls/.ppt)
  {
    offset: 0,
    bytes: [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1],
    mime: 'application/x-ole-storage',
  },
  // ZIP / OOXML (.docx/.xlsx/.pptx) / .zip — PKZIP local file header.
  { offset: 0, bytes: [0x50, 0x4b, 0x03, 0x04], mime: APPLICATION_ZIP },
  // Empty-archive / spanned-archive ZIP markers (still a valid zip container).
  { offset: 0, bytes: [0x50, 0x4b, 0x05, 0x06], mime: APPLICATION_ZIP },
  { offset: 0, bytes: [0x50, 0x4b, 0x07, 0x08], mime: APPLICATION_ZIP },
];

function matches(head: Buffer, sig: Signature): boolean {
  if (head.length < sig.offset + sig.bytes.length) return false;
  for (let i = 0; i < sig.bytes.length; i++) {
    if (head[sig.offset + i] !== sig.bytes[i]) return false;
  }
  if (sig.extraBytes) {
    const at = sig.extraOffset ?? 0;
    if (head.length < at + sig.extraBytes.length) return false;
    for (let i = 0; i < sig.extraBytes.length; i++) {
      if (head[at + i] !== sig.extraBytes[i]) return false;
    }
  }
  return true;
}

/**
 * Returns the canonical MIME type detected from the buffer's magic bytes, or
 * `undefined` when no known binary signature matches (e.g. text files, which
 * have no reliable magic — see `looksLikeText`).
 *
 * The returned MIME is the *container* type: ZIP-based Office documents all
 * resolve to `application/zip`, and legacy Office documents to
 * `application/x-ole-storage`. `isConsistentWith` maps declared OOXML / legacy
 * MIME types onto these container types.
 */
export function sniffMimeType(buffer: Buffer): string | undefined {
  const head = buffer.subarray(0, SNIFF_WINDOW_BYTES);
  for (const sig of SIGNATURES) {
    if (matches(head, sig)) return sig.mime;
  }
  return undefined;
}

/** Declared MIME types whose real container signature is ZIP (OOXML + zip). */
const ZIP_CONTAINER_MIMES: ReadonlySet<string> = new Set([
  APPLICATION_ZIP,
  'application/x-zip-compressed',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);

/** Declared MIME types whose real container signature is OLE (legacy Office). */
const OLE_CONTAINER_MIMES: ReadonlySet<string> = new Set([
  'application/msword',
  'application/vnd.ms-excel',
  'application/vnd.ms-powerpoint',
]);

/**
 * True when the `declared` MIME type is consistent with the `sniffed` container
 * type. Exact match is the common case; OOXML and legacy Office types collapse
 * onto their `application/zip` / `application/x-ole-storage` containers because
 * magic bytes cannot distinguish a `.docx` from a `.xlsx` (both are zips).
 */
export function isConsistentWith(declared: string, sniffed: string): boolean {
  if (declared === sniffed) return true;
  if (sniffed === APPLICATION_ZIP) return ZIP_CONTAINER_MIMES.has(declared);
  if (sniffed === 'application/x-ole-storage') {
    return OLE_CONTAINER_MIMES.has(declared);
  }
  return false;
}

/** MIME types with no reliable magic signature — validated as text instead. */
export const TEXT_MIME_TYPES: ReadonlySet<string> = new Set(['text/plain', 'text/csv']);

/**
 * Conservative text guard for types with no magic signature (`text/plain`,
 * `text/csv`). We cannot magic-byte these, so instead we reject buffers that
 * carry a NUL byte (a strong binary indicator) anywhere in the sniffed head.
 * This blocks the easy "rename a binary to .csv" attack without rejecting any
 * legitimate UTF-8 / ASCII text upload. A UTF-8 BOM is tolerated.
 */
export function looksLikeText(buffer: Buffer): boolean {
  const head = buffer.subarray(0, Math.min(buffer.length, 8192));
  return !head.includes(0x00);
}
