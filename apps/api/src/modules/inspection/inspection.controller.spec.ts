import { StreamableFile } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { InspectionController } from './inspection.controller';
import { InspectionService } from './inspection.service';

const ORG = 1n;

const mockRow = {
  id: 42n,
  occurredAt: new Date('2026-06-13T10:00:00Z'),
  actorId: 7n,
  actorType: 'user',
  action: 'notebook.delete',
  targetType: 'notebook',
  targetId: '99',
  payload: { ids: ['99'] },
  ipAddress: '203.0.113.5',
  userAgent: 'jest',
  organizationId: 1n,
  prevHash: 'a'.repeat(64),
  rowHash: 'b'.repeat(64),
};

async function buildController() {
  const mockService = {
    auditReview: jest.fn(),
    readiness: jest.fn(),
    exportBundle: jest.fn(),
    renderContentCredential: jest.fn(),
  };
  const module: TestingModule = await Test.createTestingModule({
    controllers: [InspectionController],
    providers: [{ provide: InspectionService, useValue: mockService }],
  }).compile();
  return {
    controller: module.get<InspectionController>(InspectionController),
    service: mockService,
  };
}

describe('InspectionController', () => {
  describe('auditReview', () => {
    it('delegates org-scoped + filters to the service and maps rows to the DTO (#478)', async () => {
      const { controller, service } = await buildController();
      service.auditReview.mockResolvedValue({ content: [mockRow], totalElements: 1 });

      // from/to arrive already parsed to Date by FromDatePipe/ToDatePipe (#735);
      // the controller forwards them unchanged.
      const result = await controller.auditReview(
        ORG,
        0,
        20,
        'user',
        'delete',
        'notebook',
        new Date('2026-06-01T00:00:00Z'),
        new Date('2026-06-30T00:00:00Z'),
      );

      expect(service.auditReview).toHaveBeenCalledWith(
        ORG,
        {
          actorType: 'user',
          action: 'delete',
          targetType: 'notebook',
          from: new Date('2026-06-01T00:00:00Z'),
          to: new Date('2026-06-30T00:00:00Z'),
        },
        0,
        20,
      );
      expect(result.meta.totalElements).toBe(1);
      expect(result.data[0]!.id).toBe(42);
      expect(result.data[0]!.actorId).toBe(7);
      expect(result.data[0]!.action).toBe('notebook.delete');
      expect(result.data[0]!.payload).toEqual({ ids: ['99'] });
      // The hash-chain columns are NOT projected into the inspection DTO.
      expect((result.data[0] as Record<string, unknown>).rowHash).toBeUndefined();
    });

    it('passes undefined filters through (no filter args)', async () => {
      const { controller, service } = await buildController();
      service.auditReview.mockResolvedValue({ content: [], totalElements: 0 });

      await controller.auditReview(ORG, 0, 20);

      expect(service.auditReview).toHaveBeenCalledWith(
        ORG,
        {
          actorType: undefined,
          action: undefined,
          targetType: undefined,
          from: undefined,
          to: undefined,
        },
        0,
        20,
      );
    });
  });

  describe('export', () => {
    it('delegates org + actor + filters and maps the chain hashes into the bundle (#478)', async () => {
      const { controller, service } = await buildController();
      const bundle = {
        manifest: {
          format: 'ols-inspection-evidence-bundle/v1',
          generatedAt: new Date('2026-06-13T10:00:00Z'),
          organizationId: 1,
          entryCount: 1,
          totalMatched: 1,
          truncated: false,
          verification: {
            algorithm: 'sha256',
            rowHashFormula: 'rowHash = sha256(prevHash + ":" + canonicalJson)',
            canonicalFields: ['occurredAt'],
            chainVerified: true,
            chainBrokenAtId: null,
          },
          disclaimer: 'evidence-assist, NOT an assertion of accreditation',
        },
        readiness: {
          score: 67,
          computedAt: new Date('2026-06-13T10:00:00Z'),
          axes: [],
          disclaimer: 'x',
        },
        entries: [mockRow],
      };
      service.exportBundle.mockResolvedValue(bundle);

      const user = { id: 7n } as unknown as Parameters<typeof controller.export>[1];
      const result = await controller.export(
        ORG,
        user,
        'AI',
        undefined,
        undefined,
        new Date('2026-06-01T00:00:00Z'),
      );

      expect(service.exportBundle).toHaveBeenCalledWith(ORG, 7n, {
        actorType: 'AI',
        action: undefined,
        targetType: undefined,
        from: new Date('2026-06-01T00:00:00Z'),
        to: undefined,
      });
      // The export DTO DOES carry the chain hashes (unlike the review projection).
      expect(result.entries[0]!.rowHash).toBe('b'.repeat(64));
      expect(result.entries[0]!.prevHash).toBe('a'.repeat(64));
      expect(result.entries[0]!.id).toBe(42);
      expect(result.manifest.verification.chainVerified).toBe(true);
      expect(result.manifest.truncated).toBe(false);
      // EU AI Act Art.50 marking: a non-AI ('user') row is not AI-generated.
      expect(result.entries[0]!.aiGenerated).toBe(false);
    });

    it('marks an actorType=AI row aiGenerated=true in the export (Art.50, #489)', async () => {
      const { controller, service } = await buildController();
      service.exportBundle.mockResolvedValue({
        manifest: {
          format: 'ols-inspection-evidence-bundle/v1',
          generatedAt: new Date('2026-06-13T10:00:00Z'),
          organizationId: 1,
          entryCount: 1,
          totalMatched: 1,
          truncated: false,
          verification: {
            algorithm: 'sha256',
            rowHashFormula: 'x',
            canonicalFields: ['occurredAt'],
            chainVerified: true,
            chainBrokenAtId: null,
          },
          disclaimer: 'x',
        },
        readiness: {
          score: 0,
          computedAt: new Date('2026-06-13T10:00:00Z'),
          axes: [],
          disclaimer: 'x',
        },
        entries: [
          {
            ...mockRow,
            actorType: 'AI',
            actorId: null,
            action: 'ai.ask.proposed',
            payload: { aiGenerated: true, surface: 'ask' },
          },
        ],
      });

      const user = { id: 7n } as unknown as Parameters<typeof controller.export>[1];
      const result = await controller.export(ORG, user);

      expect(result.entries[0]!.aiGenerated).toBe(true);
      expect(result.entries[0]!.actorType).toBe('AI');
    });
  });

  describe('exportContentCredential', () => {
    it('delegates org + actor + filters and streams the signed SVG Content Credential (#487)', async () => {
      const { controller, service } = await buildController();
      const svg = Buffer.from('<svg data-c2pa="signed"></svg>', 'utf8');
      service.renderContentCredential.mockResolvedValue({
        svg,
        summary: {
          format: 'c2pa-content-credential/svg+v1',
          claimGenerator: 'OdinLaScience-OLS-Inspection/1.0',
          signerTrust: 'development',
          algorithm: 'es256',
          assertionLabels: ['c2pa.actions', 'fr.odinlascience.inspection.evidence'],
          hardBinding: { type: 'ols-audit-chain-head', algorithm: 'sha256', value: 'b'.repeat(48) },
          aiDisclosure: { aiRowsPresent: false, aiRowCount: 0 },
          generatedAt: new Date('2026-06-18T02:00:00Z'),
          disclaimer: 'x',
        },
      });

      const user = { id: 7n } as unknown as Parameters<
        typeof controller.exportContentCredential
      >[1];
      const result = await controller.exportContentCredential(
        ORG,
        user,
        'AI',
        undefined,
        undefined,
        new Date('2026-06-01T00:00:00Z'),
      );

      expect(service.renderContentCredential).toHaveBeenCalledWith(ORG, 7n, {
        actorType: 'AI',
        action: undefined,
        targetType: undefined,
        from: new Date('2026-06-01T00:00:00Z'),
        to: undefined,
      });
      expect(result).toBeInstanceOf(StreamableFile);
    });
  });

  describe('readiness', () => {
    it('delegates org-scoped readiness to the service and returns the score envelope (#478)', async () => {
      const { controller, service } = await buildController();
      const envelope = {
        score: 67,
        computedAt: new Date('2026-06-13T10:00:00Z'),
        axes: [
          {
            key: 'audit_chain_integrity',
            label: 'Audit-trail hash-chain integrity',
            status: 'pass',
            score: 100,
            clauseRefs: ['21 CFR §11.10(e)'],
            detail: 'Chain verified intact end-to-end.',
          },
        ],
        disclaimer:
          'Internal evidence-assist readiness heuristic — NOT an assertion of accreditation.',
      };
      service.readiness.mockResolvedValue(envelope);

      const result = await controller.readiness(ORG);

      expect(service.readiness).toHaveBeenCalledWith(ORG);
      expect(result.score).toBe(67);
      expect(result.axes[0]!.status).toBe('pass');
      expect(result.disclaimer).toContain('NOT an assertion of accreditation');
    });
  });
});
