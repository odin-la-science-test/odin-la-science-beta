import PDFDocument from 'pdfkit';

import type { InspectionExportBundle } from './inspection.types';

// AgDR-LOCAL-0040 (#478) — human-readable PDF rendering of the sealed evidence
// bundle. Pure-JS (pdfkit, no headless browser / native binary). NON-cryptographic
// by design: the mandatory over-claim disclaimer leads the document, and the
// authoritative hash-verifiable artefact stays the JSON bundle. The signed Merkle
// root / standalone verifier / C2PA remain a separate, AgDR-0105-gated slice.

// Cap the row-level table so the document stays human-readable; the full row set
// (capped at 50k, with prevHash/rowHash) lives in the JSON bundle.
const PDF_ROW_CAP = 500;
const CONTENT_WIDTH = 515; // A4 (595pt) minus the 40pt margins

const FONT = 'Helvetica';
const FONT_BOLD = 'Helvetica-Bold';
const FONT_ITALIC = 'Helvetica-Oblique';
const BLACK = 'black';
const AMBER = '#7a3b00';
const GREY = '#555555';

function hashPreview(h: string | null): string {
  if (!h) return '—';
  return h.length <= 18 ? h : `${h.slice(0, 12)}…${h.slice(-4)}`;
}

/** Render the sealed bundle into a single-Buffer PDF. */
export function renderBundlePdf(bundle: InspectionExportBundle): Promise<Buffer> {
  const doc = new PDFDocument({ size: 'A4', margin: 40 });
  const chunks: Buffer[] = [];
  doc.on('data', (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const { manifest, readiness, entries } = bundle;
  const v = manifest.verification;
  const chainStatus = v.chainVerified
    ? 'YES — intact end-to-end'
    : `NO — broken at row ${v.chainBrokenAtId}`;

  // ── Header ──
  doc.font(FONT_BOLD).fontSize(16).fillColor(BLACK).text('Inspection Evidence Bundle');
  doc
    .font(FONT)
    .fontSize(8)
    .fillColor(GREY)
    .text(`${manifest.format} · generated ${manifest.generatedAt.toISOString()}`);

  // ── Mandatory over-claim disclaimer (AgDR-LOCAL-0040 trip-wire) ──
  doc.moveDown(0.6);
  doc.font(FONT_ITALIC).fontSize(8).fillColor(AMBER).text(manifest.disclaimer, {
    width: CONTENT_WIDTH,
  });

  // ── Manifest & verification ──
  doc.moveDown(0.8);
  doc.font(FONT_BOLD).fontSize(11).fillColor(BLACK).text('Manifest & verification');
  doc.font(FONT).fontSize(9).fillColor(BLACK);
  doc.text(`Organization: ${manifest.organizationId}`);
  doc.text(
    `Entries in bundle: ${manifest.entryCount}` +
      (manifest.truncated ? ` (of ${manifest.totalMatched} matched — truncated)` : ''),
  );
  doc.text(`Chain verified: ${chainStatus}`);
  doc.text(`Hash algorithm: ${v.algorithm}`);
  doc.fontSize(7).fillColor(GREY);
  doc.text(`Row-hash recipe: ${v.rowHashFormula}`, { width: CONTENT_WIDTH });
  doc.text(`Canonical fields: ${v.canonicalFields.join(', ')}`, { width: CONTENT_WIDTH });

  // ── Readiness ──
  doc.moveDown(0.8);
  doc
    .font(FONT_BOLD)
    .fontSize(11)
    .fillColor(BLACK)
    .text(`Inspection-readiness score: ${readiness.score}/100`);
  doc
    .font(FONT_ITALIC)
    .fontSize(7)
    .fillColor(AMBER)
    .text(readiness.disclaimer, { width: CONTENT_WIDTH });
  doc.moveDown(0.3);
  for (const ax of readiness.axes) {
    const score = ax.score === null ? '' : ` (${ax.score}%)`;
    doc
      .font(FONT_BOLD)
      .fontSize(9)
      .fillColor(BLACK)
      .text(`${ax.label} — ${ax.status.toUpperCase()}${score}`);
    doc
      .font(FONT)
      .fontSize(8)
      .fillColor(GREY)
      .text(`${ax.detail}  ·  ${ax.clauseRefs.join(', ')}`, { width: CONTENT_WIDTH });
  }

  // ── Audit entries (capped) ──
  doc.moveDown(0.8);
  const shown = entries.slice(0, PDF_ROW_CAP);
  const more =
    entries.length > shown.length ? ` of ${entries.length} — see JSON bundle for the rest` : '';
  doc.font(FONT_BOLD).fontSize(11).fillColor(BLACK).text(`Audit entries (${shown.length}${more})`);
  doc.moveDown(0.2).font(FONT).fontSize(7).fillColor(BLACK);
  for (const e of shown) {
    const ai = e.actorType === 'AI' ? ' [AI]' : '';
    const target = e.targetId ? `${e.targetType}/${e.targetId}` : e.targetType;
    doc.text(
      `#${e.id}  ${e.occurredAt.toISOString()}  ${e.actorType}${ai}  ${e.action}  ${target}  rowHash=${hashPreview(e.rowHash)}`,
      { width: CONTENT_WIDTH },
    );
  }

  doc.end();
  return done;
}
