import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';

import {
  ALLOWED_FILE_EXTENSIONS,
  ALLOWED_FILE_MIME_TYPES,
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_IMAGE_MIME_TYPES,
} from '../allowed-mime-types';
import { type FileValidationPolicy, validateFile, validateFiles } from './file-validation';

const IMAGE_POLICY: FileValidationPolicy = {
  allowedMimeTypes: ALLOWED_IMAGE_MIME_TYPES,
  allowedExtensions: ALLOWED_IMAGE_EXTENSIONS,
  maxBytes: 10 * 1024 * 1024,
};

const FILE_POLICY: FileValidationPolicy = {
  allowedMimeTypes: ALLOWED_FILE_MIME_TYPES,
  allowedExtensions: ALLOWED_FILE_EXTENSIONS,
  maxBytes: 50 * 1024 * 1024,
};

/** Builds a buffer that starts with `head` bytes and is padded to `size`. */
function bytes(head: number[], size = head.length): Buffer {
  const buf = Buffer.alloc(Math.max(size, head.length));
  Buffer.from(head).copy(buf);
  return buf;
}

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_MAGIC = [0xff, 0xd8, 0xff, 0xe0];
const GIF_MAGIC = Array.from('GIF89a', (c) => c.charCodeAt(0));
const PDF_MAGIC = Array.from('%PDF-1.7', (c) => c.charCodeAt(0));
const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04];
const OLE_MAGIC = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const HTML_BYTES = Array.from('<!DOCTYPE html><script>alert(1)</script>', (c) => c.charCodeAt(0));
const WEBP_MAGIC = [
  ...Array.from('RIFF', (c) => c.charCodeAt(0)),
  0x00,
  0x00,
  0x00,
  0x00,
  ...Array.from('WEBP', (c) => c.charCodeAt(0)),
];

describe('validateFile — declared-type / extension / size gates', () => {
  it('passes a genuine PNG declared as image/png', () => {
    expect(() =>
      validateFile(
        {
          originalname: 'photo.png',
          mimetype: 'image/png',
          size: 32,
          buffer: bytes(PNG_MAGIC, 32),
        },
        IMAGE_POLICY,
      ),
    ).not.toThrow();
  });

  it('rejects a disallowed declared MIME type', () => {
    expect(() =>
      validateFile(
        {
          originalname: 'x.exe',
          mimetype: 'application/x-msdownload',
          size: 4,
          buffer: bytes([0x4d, 0x5a]),
        },
        IMAGE_POLICY,
      ),
    ).toThrow(BadRequestException);
  });

  it('rejects a disallowed extension even when the MIME is allowed', () => {
    expect(() =>
      validateFile(
        {
          originalname: 'photo.bmp',
          mimetype: 'image/png',
          size: 8,
          buffer: bytes(PNG_MAGIC),
        },
        IMAGE_POLICY,
      ),
    ).toThrow(BadRequestException);
  });

  it('rejects a file over the size limit', () => {
    expect(() =>
      validateFile(
        {
          originalname: 'photo.png',
          mimetype: 'image/png',
          size: IMAGE_POLICY.maxBytes + 1,
          buffer: bytes(PNG_MAGIC),
        },
        IMAGE_POLICY,
      ),
    ).toThrow(PayloadTooLargeException);
  });
});

describe('validateFile — content-based magic-byte gate (OLS #199)', () => {
  it('rejects a .png whose bytes are actually a PDF (declared/byte mismatch)', () => {
    // Generic file policy DOES allow PDF, so this exercises the consistency
    // check rather than the allowlist branch: a PNG-declared PDF is rejected.
    expect(() =>
      validateFile(
        {
          originalname: 'evil.png',
          mimetype: 'image/png',
          size: 32,
          buffer: bytes(PDF_MAGIC, 32),
        },
        FILE_POLICY,
      ),
    ).toThrow(/does not match its declared type/);
  });

  it('rejects a .png whose bytes are actually HTML (no signature)', () => {
    expect(() =>
      validateFile(
        {
          originalname: 'evil.png',
          mimetype: 'image/png',
          size: 64,
          buffer: bytes(HTML_BYTES, 64),
        },
        IMAGE_POLICY,
      ),
    ).toThrow(/could not be verified/);
  });

  it('rejects a JPEG declared as image/png (bytes/declared mismatch)', () => {
    expect(() =>
      validateFile(
        {
          originalname: 'pic.png',
          mimetype: 'image/png',
          size: 32,
          buffer: bytes(JPEG_MAGIC, 32),
        },
        IMAGE_POLICY,
      ),
    ).toThrow(/does not match its declared type/);
  });

  it('rejects content whose real type is not in the policy allowlist', () => {
    // A genuine PDF, but the image-only policy forbids PDFs.
    expect(() =>
      validateFile(
        {
          originalname: 'doc.png',
          mimetype: 'image/png',
          size: 32,
          buffer: bytes(PDF_MAGIC, 32),
        },
        IMAGE_POLICY,
      ),
    ).toThrow(BadRequestException);
  });

  it('passes a genuine JPEG', () => {
    expect(() =>
      validateFile(
        {
          originalname: 'pic.jpg',
          mimetype: 'image/jpeg',
          size: 32,
          buffer: bytes(JPEG_MAGIC, 32),
        },
        IMAGE_POLICY,
      ),
    ).not.toThrow();
  });

  it('passes a genuine GIF', () => {
    expect(() =>
      validateFile(
        {
          originalname: 'anim.gif',
          mimetype: 'image/gif',
          size: 32,
          buffer: bytes(GIF_MAGIC, 32),
        },
        IMAGE_POLICY,
      ),
    ).not.toThrow();
  });

  it('passes a genuine WEBP (RIFF....WEBP)', () => {
    expect(() =>
      validateFile(
        {
          originalname: 'pic.webp',
          mimetype: 'image/webp',
          size: 32,
          buffer: bytes(WEBP_MAGIC, 32),
        },
        IMAGE_POLICY,
      ),
    ).not.toThrow();
  });

  it('passes a genuine PDF under the generic file policy', () => {
    expect(() =>
      validateFile(
        {
          originalname: 'report.pdf',
          mimetype: 'application/pdf',
          size: 32,
          buffer: bytes(PDF_MAGIC, 32),
        },
        FILE_POLICY,
      ),
    ).not.toThrow();
  });

  it('passes a genuine .docx (ZIP container) declared as OOXML', () => {
    expect(() =>
      validateFile(
        {
          originalname: 'memo.docx',
          mimetype: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          size: 32,
          buffer: bytes(ZIP_MAGIC, 32),
        },
        FILE_POLICY,
      ),
    ).not.toThrow();
  });

  it('passes a genuine .zip declared as application/zip', () => {
    expect(() =>
      validateFile(
        {
          originalname: 'bundle.zip',
          mimetype: 'application/zip',
          size: 32,
          buffer: bytes(ZIP_MAGIC, 32),
        },
        FILE_POLICY,
      ),
    ).not.toThrow();
  });

  it('passes a genuine legacy .doc (OLE container)', () => {
    expect(() =>
      validateFile(
        {
          originalname: 'old.doc',
          mimetype: 'application/msword',
          size: 32,
          buffer: bytes(OLE_MAGIC, 32),
        },
        FILE_POLICY,
      ),
    ).not.toThrow();
  });

  it('rejects a .zip whose bytes are actually a PDF', () => {
    expect(() =>
      validateFile(
        {
          originalname: 'bundle.zip',
          mimetype: 'application/zip',
          size: 32,
          buffer: bytes(PDF_MAGIC, 32),
        },
        FILE_POLICY,
      ),
    ).toThrow(/does not match its declared type/);
  });
});

describe('validateFile — text/CSV (no reliable magic) handling', () => {
  it('passes a genuine CSV (text bytes, no NUL)', () => {
    const csv = Array.from('id,name\n1,alice\n2,bob\n', (c) => c.charCodeAt(0));
    expect(() =>
      validateFile(
        {
          originalname: 'rows.csv',
          mimetype: 'text/csv',
          size: csv.length,
          buffer: Buffer.from(csv),
        },
        FILE_POLICY,
      ),
    ).not.toThrow();
  });

  it('passes a genuine plain-text file', () => {
    const txt = Array.from('hello world\n', (c) => c.charCodeAt(0));
    expect(() =>
      validateFile(
        {
          originalname: 'note.txt',
          mimetype: 'text/plain',
          size: txt.length,
          buffer: Buffer.from(txt),
        },
        FILE_POLICY,
      ),
    ).not.toThrow();
  });

  it('rejects a .csv that is really a binary (contains NUL bytes)', () => {
    expect(() =>
      validateFile(
        {
          originalname: 'rows.csv',
          mimetype: 'text/csv',
          size: 8,
          buffer: bytes([0x41, 0x00, 0x42, 0x00], 8),
        },
        FILE_POLICY,
      ),
    ).toThrow(/does not match its declared type/);
  });
});

describe('validateFile — backwards compatibility (no buffer supplied)', () => {
  it('skips the content gate when no buffer is provided', () => {
    expect(() =>
      validateFile({ originalname: 'photo.png', mimetype: 'image/png', size: 8 }, IMAGE_POLICY),
    ).not.toThrow();
  });
});

describe('validateFiles', () => {
  it('rejects when the batch exceeds maxFiles', () => {
    const file = {
      originalname: 'a.png',
      mimetype: 'image/png',
      size: 8,
      buffer: bytes(PNG_MAGIC),
    };
    expect(() => validateFiles([file, file, file], IMAGE_POLICY, 2)).toThrow(BadRequestException);
  });

  it('validates each file content in the batch', () => {
    expect(() =>
      validateFiles(
        [
          {
            originalname: 'ok.png',
            mimetype: 'image/png',
            size: 8,
            buffer: bytes(PNG_MAGIC),
          },
          {
            originalname: 'evil.png',
            mimetype: 'image/png',
            size: 8,
            buffer: bytes(PDF_MAGIC),
          },
        ],
        IMAGE_POLICY,
      ),
    ).toThrow(BadRequestException);
  });
});
