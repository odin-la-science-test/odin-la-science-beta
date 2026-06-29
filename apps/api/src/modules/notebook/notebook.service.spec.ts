import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { AuditService } from '../../common/audit/audit.service';
import { CollectionAccessResolver } from '../../common/collection/collection-access.resolver';
import { PrismaService } from '../../prisma/prisma.service';
import { SignatureService } from '../signatures/signature.service';
import {
  type CreateNotebookEntryDto,
  NotebookEntryStatusDto,
} from './dto/create-notebook-entry.dto';
import { type UpdateNotebookEntryDto } from './dto/update-notebook-entry.dto';
import { NotebookService } from './notebook.service';

// SignatureService is imported (real class, for the DI token) and transitively pulls in
// MfaService → otplib, whose ESM/TS source jest does not transform (transformIgnorePatterns).
// We inject a mocked SignatureService anyway; stubbing otplib keeps the import graph loadable
// (same pattern as signature.service.spec / auth.service.spec).
jest.mock('otplib', () => ({
  generateSecret: jest.fn(),
  generateURI: jest.fn(),
  verifySync: jest.fn(),
}));

// AgDR-LOCAL-0011 — service-layer enforcement of the ELN NotebookEntry lifecycle
// (DRAFT → IN_REVIEW → SIGNED, reopen IN_REVIEW → DRAFT) + author / counter
// signature stamping, per 21 CFR §11 / ALCOA+. The DTO contract is unchanged;
// the gate is here, so this is exercised against a real DB.
describe('NotebookService — ELN lifecycle (integration)', () => {
  let pg: TestPostgresHandle;
  let service: NotebookService;
  let prisma: PrismaService;

  const ORG = 1n;
  const OTHER_ORG = 2n;
  const OWNER = 1n;
  const REVIEWER = 2n;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotebookService,
        PrismaService,
        // Real resolver against the test DB (AgDR-LOCAL-0023 wiring).
        CollectionAccessResolver,
        { provide: AuditService, useValue: { record: jest.fn() } },
        { provide: SignatureService, useValue: { sign: jest.fn() } },
      ],
    }).compile();

    service = module.get(NotebookService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.notebookEntry.deleteMany();
    await prisma.notebook.deleteMany();
  });

  async function freshNotebook(userId = OWNER): Promise<bigint> {
    const notebook = await service.create({ name: 'Cahier' }, ORG, userId);
    return notebook.id;
  }

  const entryFixture = (extra: Partial<CreateNotebookEntryDto> = {}): CreateNotebookEntryDto => ({
    title: 'Manip du jour',
    entryDate: '2026-06-11',
    ...extra,
  });

  const statusUpdate = (status: NotebookEntryStatusDto): UpdateNotebookEntryDto => ({ status });

  describe('createEntry', () => {
    it('creates an entry as DRAFT', async () => {
      const notebookId = await freshNotebook();
      const entry = await service.createEntry(notebookId, entryFixture(), ORG, OWNER);
      expect(entry.status).toBe('DRAFT');
      expect(entry.signedBy).toBeNull();
      expect(entry.signedAt).toBeNull();
    });

    it('forces DRAFT even when the DTO carries status: DRAFT explicitly', async () => {
      const notebookId = await freshNotebook();
      const entry = await service.createEntry(
        notebookId,
        entryFixture({ status: NotebookEntryStatusDto.DRAFT }),
        ORG,
        OWNER,
      );
      expect(entry.status).toBe('DRAFT');
    });

    it('rejects creating an entry already SIGNED', async () => {
      const notebookId = await freshNotebook();
      await expect(
        service.createEntry(
          notebookId,
          entryFixture({ status: NotebookEntryStatusDto.SIGNED }),
          ORG,
          OWNER,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects creating an entry already IN_REVIEW', async () => {
      const notebookId = await freshNotebook();
      await expect(
        service.createEntry(
          notebookId,
          entryFixture({ status: NotebookEntryStatusDto.IN_REVIEW }),
          ORG,
          OWNER,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('findReviewQueue (#482)', () => {
    it('lists IN_REVIEW + counter-signable entries; excludes DRAFT, own-signed, counter-signed, other-org', async () => {
      const notebookId = await freshNotebook();

      // DRAFT — never in the queue.
      await service.createEntry(notebookId, entryFixture({ title: 'draft' }), ORG, OWNER);

      // IN_REVIEW — awaiting a signature; in the queue for any member.
      const inReview = await service.createEntry(
        notebookId,
        entryFixture({ title: 'in-review' }),
        ORG,
        OWNER,
      );
      await service.updateEntry(
        notebookId,
        inReview.id,
        statusUpdate(NotebookEntryStatusDto.IN_REVIEW),
        ORG,
        OWNER,
      );

      // SIGNED by OWNER, not counter-signed — counter-signable by REVIEWER, not by OWNER.
      const signed = await service.createEntry(
        notebookId,
        entryFixture({ title: 'signed' }),
        ORG,
        OWNER,
      );
      await service.updateEntry(
        notebookId,
        signed.id,
        statusUpdate(NotebookEntryStatusDto.SIGNED),
        ORG,
        OWNER,
      );

      // SIGNED then counter-signed by REVIEWER — terminal, never in the queue.
      const done = await service.createEntry(
        notebookId,
        entryFixture({ title: 'done' }),
        ORG,
        OWNER,
      );
      await service.updateEntry(
        notebookId,
        done.id,
        statusUpdate(NotebookEntryStatusDto.SIGNED),
        ORG,
        OWNER,
      );
      await service.updateEntry(
        notebookId,
        done.id,
        statusUpdate(NotebookEntryStatusDto.SIGNED),
        ORG,
        REVIEWER,
      );

      const forReviewer = await service.findReviewQueue(ORG, REVIEWER);
      expect(forReviewer.map((e) => e.title).sort((a, b) => a.localeCompare(b))).toEqual([
        'in-review',
        'signed',
      ]);

      // OWNER cannot counter-sign their own SIGNED entry → only the IN_REVIEW one.
      const forOwner = await service.findReviewQueue(ORG, OWNER);
      expect(forOwner.map((e) => e.title)).toEqual(['in-review']);

      // Org scoping: nothing leaks to another organisation.
      expect(await service.findReviewQueue(OTHER_ORG, REVIEWER)).toHaveLength(0);
    });
  });

  describe('DRAFT', () => {
    it('is fully editable by the owner', async () => {
      const notebookId = await freshNotebook();
      const entry = await service.createEntry(notebookId, entryFixture(), ORG, OWNER);
      const updated = await service.updateEntry(
        notebookId,
        entry.id,
        { title: 'Nouveau titre', content: 'Observations' },
        ORG,
        OWNER,
      );
      expect(updated.title).toBe('Nouveau titre');
      expect(updated.content).toBe('Observations');
    });

    it('allows DRAFT → IN_REVIEW', async () => {
      const notebookId = await freshNotebook();
      const entry = await service.createEntry(notebookId, entryFixture(), ORG, OWNER);
      const updated = await service.updateEntry(
        notebookId,
        entry.id,
        statusUpdate(NotebookEntryStatusDto.IN_REVIEW),
        ORG,
        OWNER,
      );
      expect(updated.status).toBe('IN_REVIEW');
      expect(updated.signedAt).toBeNull();
    });

    it('allows DRAFT → SIGNED and stamps the author signature', async () => {
      const notebookId = await freshNotebook();
      const entry = await service.createEntry(notebookId, entryFixture(), ORG, OWNER);
      const signed = await service.updateEntry(
        notebookId,
        entry.id,
        statusUpdate(NotebookEntryStatusDto.SIGNED),
        ORG,
        OWNER,
      );
      expect(signed.status).toBe('SIGNED');
      expect(signed.signedBy).toBe(OWNER);
      expect(signed.signedAt).toBeInstanceOf(Date);
    });
  });

  describe('IN_REVIEW', () => {
    async function inReviewEntry(notebookId: bigint): Promise<bigint> {
      const entry = await service.createEntry(notebookId, entryFixture(), ORG, OWNER);
      await service.updateEntry(
        notebookId,
        entry.id,
        statusUpdate(NotebookEntryStatusDto.IN_REVIEW),
        ORG,
        OWNER,
      );
      return entry.id;
    }

    it('is read-only — a content edit is rejected', async () => {
      const notebookId = await freshNotebook();
      const entryId = await inReviewEntry(notebookId);
      await expect(
        service.updateEntry(notebookId, entryId, { content: 'sneaky edit' }, ORG, OWNER),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('allows reopen IN_REVIEW → DRAFT', async () => {
      const notebookId = await freshNotebook();
      const entryId = await inReviewEntry(notebookId);
      const reopened = await service.updateEntry(
        notebookId,
        entryId,
        statusUpdate(NotebookEntryStatusDto.DRAFT),
        ORG,
        OWNER,
      );
      expect(reopened.status).toBe('DRAFT');
    });

    it('allows approve IN_REVIEW → SIGNED with author signature', async () => {
      const notebookId = await freshNotebook();
      const entryId = await inReviewEntry(notebookId);
      const signed = await service.updateEntry(
        notebookId,
        entryId,
        statusUpdate(NotebookEntryStatusDto.SIGNED),
        ORG,
        OWNER,
      );
      expect(signed.status).toBe('SIGNED');
      expect(signed.signedBy).toBe(OWNER);
      expect(signed.signedAt).toBeInstanceOf(Date);
    });
  });

  describe('SIGNED', () => {
    async function signedEntry(notebookId: bigint): Promise<bigint> {
      const entry = await service.createEntry(notebookId, entryFixture(), ORG, OWNER);
      await service.updateEntry(
        notebookId,
        entry.id,
        statusUpdate(NotebookEntryStatusDto.SIGNED),
        ORG,
        OWNER,
      );
      return entry.id;
    }

    it('is immutable — a content edit is rejected', async () => {
      const notebookId = await freshNotebook();
      const entryId = await signedEntry(notebookId);
      await expect(
        service.updateEntry(notebookId, entryId, { content: 'tampering' }, ORG, OWNER),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('cannot be moved back to DRAFT', async () => {
      const notebookId = await freshNotebook();
      const entryId = await signedEntry(notebookId);
      await expect(
        service.updateEntry(
          notebookId,
          entryId,
          statusUpdate(NotebookEntryStatusDto.DRAFT),
          ORG,
          OWNER,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('cannot be moved back to IN_REVIEW', async () => {
      const notebookId = await freshNotebook();
      const entryId = await signedEntry(notebookId);
      await expect(
        service.updateEntry(
          notebookId,
          entryId,
          statusUpdate(NotebookEntryStatusDto.IN_REVIEW),
          ORG,
          OWNER,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('rejects the author counter-signing their own entry (four-eyes)', async () => {
      const notebookId = await freshNotebook();
      const entryId = await signedEntry(notebookId);
      await expect(service.updateEntry(notebookId, entryId, {}, ORG, OWNER)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });

    // The four-eyes counter-signature stamps counterSignedBy/At for a user other
    // than the author. The current honor-system v1 access path is org-scoped
    // (verifyNotebookOwnership scopes by the owning organisation), so within a lab
    // any member reaches the entry — exercise the lifecycle gate
    // (enforceEntryLifecycle) directly to assert the stamping logic for a signer
    // who is not the author (LOCAL-0011 trip-wire, supervisor auto-routing).
    it('stamps counterSignedBy/At for a non-author signer (four-eyes lifecycle gate)', async () => {
      const notebookId = await freshNotebook();
      const entryId = await signedEntry(notebookId);
      const entry = await prisma.notebookEntry.findFirstOrThrow({
        where: { id: entryId },
      });

      const stamp = (
        service as unknown as {
          enforceEntryLifecycle: (
            e: typeof entry,
            dto: UpdateNotebookEntryDto,
            actingUserId: bigint,
          ) => { counterSignedBy?: bigint; counterSignedAt?: Date };
        }
      ).enforceEntryLifecycle(entry, {}, REVIEWER);

      expect(stamp.counterSignedBy).toBe(REVIEWER);
      expect(stamp.counterSignedAt).toBeInstanceOf(Date);
    });

    it('a caller from another org cannot reach the entry through updateEntry (org-scoped access)', async () => {
      const notebookId = await freshNotebook();
      const entryId = await signedEntry(notebookId);
      await expect(
        service.updateEntry(notebookId, entryId, {}, OTHER_ORG, REVIEWER),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });
});
