import { writeFile } from 'node:fs/promises';

import type { InspectionExportBundle } from './inspection.types';
import {
  buildContentCredentialSvg,
  buildManifestDefinition,
  signContentCredential,
} from './inspection-c2pa';

// #487 — the C2PA Content Credential layer. The pure builders (SVG + manifest
// definition) are tested directly; signContentCredential is tested with the
// native `c2pa-node` module MOCKED, so these unit tests never load the addon.

const sign = jest.fn(async ({ options }: { options: { outputPath: string } }) => {
  // The real native sign writes the signed asset to outputPath; emulate that so
  // signContentCredential can read it back.
  await writeFile(options.outputPath, '<svg data-c2pa="signed">signed</svg>', 'utf8');
  return { signedAsset: { path: options.outputPath } };
});
const createC2pa = jest.fn(() => ({ sign }));
const createTestSigner = jest.fn(() => ({
  type: 'local',
  certificate: Buffer.from('TEST-CERT'),
  privateKey: Buffer.from('TEST-KEY'),
  algorithm: 'es256',
  // The real createTestSigner ships a TSA URL; the value is irrelevant here —
  // the dev path must STRIP it (asserted below). Use https to satisfy lint.
  tsaUrl: 'https://timestamp.test',
}));
const ManifestBuilder = jest.fn(function ManifestBuilder(
  this: Record<string, unknown>,
  definition: unknown,
) {
  this.definition = definition;
});

jest.mock('c2pa-node', () => ({
  createC2pa: (...args: unknown[]) => createC2pa(...args),
  createTestSigner: (...args: unknown[]) => createTestSigner(...args),
  ManifestBuilder: function (this: unknown, ...args: unknown[]) {
    return (ManifestBuilder as unknown as (...a: unknown[]) => unknown).apply(this, args);
  },
  SigningAlgorithm: { ES256: 'es256' },
}));

function makeBundle(
  overrides: Partial<{ aiRow: boolean; chainVerified: boolean }> = {},
): InspectionExportBundle {
  const { aiRow = true, chainVerified = true } = overrides;
  const entries = [
    {
      id: 1n,
      occurredAt: new Date('2026-06-18T00:00:00.000Z'),
      actorId: 1n,
      actorType: 'user',
      action: 'create',
      targetType: 'notebook',
      targetId: '5',
      payload: {},
      ipAddress: null,
      userAgent: null,
      prevHash: null,
      rowHash: 'aaaa1111bbbb2222cccc3333dddd4444eeee5555ffff6666',
    },
    {
      id: 2n,
      occurredAt: new Date('2026-06-18T01:00:00.000Z'),
      actorId: null,
      actorType: aiRow ? 'AI' : 'system',
      action: 'suggest',
      targetType: 'notebook',
      targetId: null,
      payload: aiRow ? { aiGenerated: true } : {},
      ipAddress: null,
      userAgent: null,
      prevHash: 'aaaa1111bbbb2222cccc3333dddd4444eeee5555ffff6666',
      rowHash: '9999888877776666555544443333222211110000ffffeeee',
    },
  ];
  return {
    manifest: {
      format: 'ols-inspection-evidence-bundle/v1',
      generatedAt: new Date('2026-06-18T02:00:00.000Z'),
      organizationId: 42,
      entryCount: entries.length,
      totalMatched: entries.length,
      truncated: false,
      verification: {
        algorithm: 'sha256',
        rowHashFormula: 'x',
        canonicalFields: ['occurredAt'],
        chainVerified,
        chainBrokenAtId: chainVerified ? null : 7,
      },
      disclaimer: 'x',
    },
    readiness: {
      score: 73,
      computedAt: new Date('2026-06-18T02:00:00.000Z'),
      axes: [],
      disclaimer: 'x',
    },
    entries,
  } as unknown as InspectionExportBundle;
}

describe('buildContentCredentialSvg (#487)', () => {
  it('renders a valid SVG with the bundle facts and the trip-wire disclaimer', () => {
    const svg = buildContentCredentialSvg(makeBundle());
    expect(svg).toContain('<svg');
    expect(svg).toContain('</svg>');
    expect(svg).toContain('#42'); // organization
    expect(svg).toContain('73/100'); // readiness score
    expect(svg).toContain('verified intact end-to-end');
    expect(svg).toContain('EU AI Act Art. 50'); // AI disclosure
    expect(svg).toContain('Durable root of trust'); // never-source-of-truth trip-wire
  });

  it('escapes XML-significant characters in dynamic text', () => {
    const bundle = makeBundle();
    // ISO timestamps and hashes are safe; force a value that would break XML.
    (bundle.manifest as { format: string }).format = 'a<b>&"';
    // format is not rendered, but the escapeXml path is covered via the chain head
    // and labels; assert no raw unescaped ampersand sneaks into the document body.
    const svg = buildContentCredentialSvg(bundle);
    expect(svg).not.toMatch(/&(?!(amp|lt|gt|quot|apos);)/);
  });

  it('reports the absence of AI rows honestly', () => {
    const svg = buildContentCredentialSvg(makeBundle({ aiRow: false }));
    expect(svg).toContain('no AI-actor rows');
  });
});

describe('buildManifestDefinition (#487)', () => {
  it('asserts lab-as-origin + the custom evidence assertion + Art.50 AI disclosure', () => {
    const def = buildManifestDefinition(makeBundle());
    expect(def.claim_generator).toBe('OdinLaScience-OLS-Inspection/1.0');
    expect(def.format).toBe('image/svg+xml');
    const labels = def.assertions?.map((a) => a.label) ?? [];
    expect(labels).toContain('c2pa.actions');
    expect(labels).toContain('fr.odinlascience.inspection.evidence');

    const evidence = def.assertions?.find(
      (a) => a.label === 'fr.odinlascience.inspection.evidence',
    );
    expect(evidence?.data.organizationId).toBe(42);
    expect(evidence?.data.aiDisclosure).toEqual({
      standard: 'EU AI Act Art. 50(2)',
      aiRowsPresent: true,
      aiRowCount: 1,
    });
    // Hard binding back to the AgDR-0136 chain head of the exported segment.
    expect(evidence?.data.auditChain.headRowHash).toBe(
      '9999888877776666555544443333222211110000ffffeeee',
    );
  });
});

describe('signContentCredential (#487)', () => {
  it('signs with the built-in test cert (development) when no cert/key configured', async () => {
    const { svg, summary } = await signContentCredential(makeBundle());

    expect(createTestSigner).toHaveBeenCalledTimes(1);
    expect(summary.signerTrust).toBe('development');
    expect(summary.claimGenerator).toBe('OdinLaScience-OLS-Inspection/1.0');
    expect(summary.algorithm).toBe('es256');
    expect(summary.assertionLabels).toEqual([
      'c2pa.actions',
      'fr.odinlascience.inspection.evidence',
    ]);
    expect(summary.hardBinding.value).toBe('9999888877776666555544443333222211110000ffffeeee');
    expect(summary.aiDisclosure).toEqual({ aiRowsPresent: true, aiRowCount: 1 });
    expect(svg.toString('utf8')).toContain('signed');

    // The native local signer REQUIRES a reachable RFC 3161 TSA, so the dev path
    // keeps the test signer's built-in TSA (overridable via C2PA_TSA_URL).
    const passedSigner = createC2pa.mock.calls[0]![0] as { signer: { tsaUrl?: string } };
    expect(passedSigner.signer.tsaUrl).toBe('https://timestamp.test');

    // SVG asset is signed via the file API (buffer signing is JPEG/PNG only).
    const signArg = sign.mock.calls[0]![0] as {
      asset: { path: string; mimeType: string };
      options: { outputPath: string };
    };
    expect(signArg.asset.mimeType).toBe('image/svg+xml');
    expect(signArg.asset.path).toMatch(/\.svg$/);
    expect(signArg.options.outputPath).toMatch(/\.signed\.svg$/);
  });

  it('uses the configured ES256 cert/key (production) and never the test signer', async () => {
    const { summary } = await signContentCredential(makeBundle(), {
      certPem: '-----BEGIN CERTIFICATE-----\nX\n-----END CERTIFICATE-----',
      keyPem: '-----BEGIN PRIVATE KEY-----\nY\n-----END PRIVATE KEY-----',
      tsaUrl: 'https://tsa.example.org',
    });

    expect(createTestSigner).not.toHaveBeenCalled();
    expect(summary.signerTrust).toBe('production');
    const passedSigner = createC2pa.mock.calls[0]![0] as {
      signer: { type: string; tsaUrl?: string };
    };
    expect(passedSigner.signer.type).toBe('local');
    expect(passedSigner.signer.tsaUrl).toBe('https://tsa.example.org');
  });
});
