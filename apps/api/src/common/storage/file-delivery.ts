import type { Readable } from 'node:stream';

import type { Response } from 'express';

export interface SendFileOptions {
  /** The user-facing download name (UTF-8 allowed). */
  readonly filename: string;
  readonly contentType?: string | null;
  readonly size?: number | bigint;
  /** `true` renders in-browser (Content-Disposition: inline); default attachment. */
  readonly inline?: boolean;
}

/**
 * Builds a Content-Disposition header that is safe against header injection and
 * quoted-string breakout, and correctly carries non-ASCII filenames via RFC 5987
 * `filename*`. This is the single implementation — it replaces five hand-rolled
 * variants, two of which interpolated the raw filename.
 */
export function buildContentDisposition(filename: string, inline = false): string {
  const disposition = inline ? 'inline' : 'attachment';
  // Strip CR/LF + quote + backslash to neutralise header injection and
  // quoted-string breakout.
  const safe = filename.replaceAll(/[\r\n"\\]/g, '_');
  // ASCII fallback for the legacy `filename=` param (printable ASCII only).
  const asciiFallback = safe.replaceAll(/[^\x20-\x7E]/g, '_');
  const utf8 = encodeURIComponent(safe);
  return `${disposition}; filename="${asciiFallback}"; filename*=UTF-8''${utf8}`;
}

/**
 * Streams (or sends) a file to an Express response with safe headers. A Readable
 * source is piped straight through — the object is never fully buffered in the
 * Node heap (the previous proxy path did `Buffer.concat` of the whole object on
 * every download, an OOM/DoS surface). A Buffer source is sent as-is.
 */
export function sendFile(res: Response, source: Readable | Buffer, options: SendFileOptions): void {
  res.setHeader('Content-Type', options.contentType ?? 'application/octet-stream');
  res.setHeader(
    'Content-Disposition',
    buildContentDisposition(options.filename, options.inline ?? false),
  );
  if (options.size !== undefined) {
    res.setHeader('Content-Length', String(Number(options.size)));
  }

  if (Buffer.isBuffer(source)) {
    res.end(source);
    return;
  }

  source.on('error', () => {
    if (!res.headersSent) {
      res.status(500);
    }
    res.end();
  });
  source.pipe(res);
}
