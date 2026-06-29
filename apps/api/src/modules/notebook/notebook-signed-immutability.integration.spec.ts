import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { PrismaService } from '../../prisma/prisma.service';

// ═══════════════════════════════════════════════════════════════════════════
// SIGNED-entry immutability DB trigger (AgDR-LOCAL-0011 trip-wire a).
//
// The migration 20260612000000_eln_signed_immutability_guard installs a BEFORE
// UPDATE trigger on notebook_entries that RAISEs when a SIGNED row's content /
// identity columns change — so no code path (incl. the generic per-field inline-
// edit PATCH, AgDR-0202 / AgDR-LOCAL-0021 §3) can mutate a signed regulated
// record. Only the counter-signature + soft-delete are allowed post-SIGN.
// 21 CFR Part 11 §11.10(e) / OECD GLP.
// ═══════════════════════════════════════════════════════════════════════════

describe('NotebookEntry SIGNED immutability trigger (integration)', () => {
  let pg: TestPostgresHandle;
  let prisma: PrismaService;
  // Org-ownership schema (AgDR-LOCAL-0038): notebooks/entries are owned by the
  // organization; the authoring user is attribution-only (createdById). Neither
  // column carries a DB-level FK, so plain ids suffice for this trigger test.
  const ORG = 1n;
  const AUTHOR = 1n;

  beforeAll(async () => {
    pg = await startTestPostgres();
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [PrismaService],
    }).compile();
    prisma = moduleRef.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  async function makeEntry(status: 'DRAFT' | 'SIGNED') {
    const notebook = await prisma.notebook.create({
      data: { name: 'NB', organizationId: ORG, createdById: AUTHOR },
    });
    return prisma.notebookEntry.create({
      data: {
        notebookId: notebook.id,
        title: 'Original',
        entryDate: new Date(),
        organizationId: ORG,
        createdById: AUTHOR,
        status,
      },
    });
  }

  it('blocks an UPDATE of a content field on a SIGNED entry', async () => {
    const entry = await makeEntry('SIGNED');
    await expect(
      prisma.notebookEntry.update({
        where: { id: entry.id },
        data: { title: 'Tampered' },
      }),
    ).rejects.toThrow(/immutable/i);
    const reread = await prisma.notebookEntry.findUniqueOrThrow({
      where: { id: entry.id },
    });
    expect(reread.title).toBe('Original');
  });

  it('allows the counter-signature on a SIGNED entry', async () => {
    const entry = await makeEntry('SIGNED');
    const updated = await prisma.notebookEntry.update({
      where: { id: entry.id },
      data: { counterSignedBy: 2n, counterSignedAt: new Date() },
    });
    expect(updated.counterSignedBy).toBe(2n);
  });

  it('allows soft-delete (deletedAt) on a SIGNED entry', async () => {
    const entry = await makeEntry('SIGNED');
    const updated = await prisma.notebookEntry.update({
      where: { id: entry.id },
      data: { deletedAt: new Date() },
    });
    expect(updated.deletedAt).not.toBeNull();
  });

  it('leaves a DRAFT entry fully editable (control)', async () => {
    const entry = await makeEntry('DRAFT');
    const updated = await prisma.notebookEntry.update({
      where: { id: entry.id },
      data: { title: 'Edited freely' },
    });
    expect(updated.title).toBe('Edited freely');
  });
});
