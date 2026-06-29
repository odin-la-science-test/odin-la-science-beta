import type { InspectionExportBundle } from './inspection.service';
import { renderBundlePdf } from './inspection-pdf';

// #478 — the PDF renderer turns the sealed export bundle into a human-readable,
// non-cryptographic document. The bundle shape is faithfully reproduced; here we
// assert the renderer produces a structurally valid PDF (magic header + EOF).

function makeBundle(): InspectionExportBundle {
  const raw = {
    manifest: {
      format: 'ols-inspection-evidence-bundle/v1',
      generatedAt: new Date('2026-01-01T00:00:00.000Z'),
      organizationId: 1,
      entryCount: 2,
      totalMatched: 2,
      truncated: false,
      verification: {
        algorithm: 'sha256',
        rowHashFormula: 'rowHash = sha256(prevHash + ":" + canonicalJson)',
        canonicalFields: ['occurredAt', 'actorType', 'action'],
        chainVerified: true,
        chainBrokenAtId: null,
      },
      disclaimer: 'Evidence-assist copy — NOT an assertion of accreditation.',
    },
    readiness: {
      score: 75,
      computedAt: new Date('2026-01-01T00:00:00.000Z'),
      axes: [
        {
          key: 'a',
          label: 'Axis A',
          status: 'pass',
          score: 100,
          clauseRefs: ['ISO X'],
          detail: 'ok',
        },
        {
          key: 'b',
          label: 'Axis B',
          status: 'not_measured',
          score: null,
          clauseRefs: ['ISO Y'],
          detail: 'pending instrumentation',
        },
      ],
      disclaimer: 'Internal readiness heuristic — confirm clause coverage.',
    },
    entries: [
      {
        id: 1n,
        occurredAt: new Date('2026-01-01T00:00:00.000Z'),
        actorId: 1n,
        actorType: 'user',
        action: 'create',
        targetType: 'notebook',
        targetId: '5',
        payload: {},
        ipAddress: null,
        userAgent: null,
        prevHash: null,
        rowHash: 'abcdef0123456789abcdef0123456789',
      },
      {
        id: 2n,
        occurredAt: new Date('2026-01-01T01:00:00.000Z'),
        actorId: null,
        actorType: 'AI',
        action: 'suggest',
        targetType: 'notebook',
        targetId: null,
        payload: { aiGenerated: true },
        ipAddress: null,
        userAgent: null,
        prevHash: 'abcdef0123456789abcdef0123456789',
        rowHash: '00112233445566778899aabbccddeeff',
      },
    ],
  };
  return raw as unknown as InspectionExportBundle;
}

describe('renderBundlePdf (#478)', () => {
  it('renders a structurally valid PDF buffer', async () => {
    const pdf = await renderBundlePdf(makeBundle());
    expect(pdf).toBeInstanceOf(Buffer);
    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(pdf.subarray(-6).toString('latin1')).toContain('EOF');
    expect(pdf.length).toBeGreaterThan(800);
  });

  it('renders without error when there are no audit entries', async () => {
    const empty = { ...makeBundle(), entries: [] };
    const pdf = await renderBundlePdf(empty);
    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  });
});
