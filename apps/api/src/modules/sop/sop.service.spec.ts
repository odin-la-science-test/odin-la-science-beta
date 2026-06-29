import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { AuditService } from '../../common/audit/audit.service';
import { CollectionAccessResolver } from '../../common/collection/collection-access.resolver';
import { SopStatus } from '../../common/enums';
import { PrismaService } from '../../prisma/prisma.service';
import { SignatureService } from '../signatures/signature.service';
import { SopService } from './sop.service';

// SignatureService is imported (real class, for the DI token) and transitively pulls in
// MfaService → otplib, whose ESM/TS source jest does not transform (transformIgnorePatterns).
// We inject a mocked SignatureService anyway; stubbing otplib keeps the import graph loadable
// (same pattern as signature.service.spec / auth.service.spec).
jest.mock('otplib', () => ({
  generateSecret: jest.fn(),
  generateURI: jest.fn(),
  verifySync: jest.fn(),
}));

describe('SopService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: SopService;
  let prisma: PrismaService;

  const OWNER = 1n;
  const OTHER = 2n;
  const APPROVER = 3n;
  // AgDR-LOCAL-0038 — records are owned by an ORG; the user is the author/actor.
  const ORG_A = 100n;
  const ORG_B = 200n;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SopService,
        PrismaService,
        // Real resolver against the test DB — exercises the AgDR-LOCAL-0023
        // collection-inheritance wiring end to end, not a stub.
        CollectionAccessResolver,
        { provide: AuditService, useValue: { record: jest.fn() } },
        { provide: SignatureService, useValue: { sign: jest.fn() } },
      ],
    }).compile();

    service = module.get(SopService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.standardProcedure.deleteMany();
    await prisma.collectionMembership.deleteMany();
    await prisma.collection.deleteMany();
    await prisma.organizationMembership.deleteMany();
    await prisma.organization.deleteMany();
  });

  /**
   * Create an organization and make every given user an ACTIVE member of it.
   * Mirrors collection.service.spec's `makeOrgWithMembers`; used to exercise the
   * shared-org approval boundary on approve() (#247, AgDR-LOCAL-0006).
   */
  const makeOrgWithMembers = async (
    members: bigint[],
    status: 'ACTIVE' | 'INVITED' | 'REMOVED' = 'ACTIVE',
  ): Promise<bigint> => {
    const org = await prisma.organization.create({
      data: { name: 'Lab Org', createdById: members[0]! },
    });
    await prisma.organizationMembership.createMany({
      data: members.map((userId) => ({
        organizationId: org.id,
        userId,
        status,
      })),
    });
    return org.id;
  };

  const fixture = (title = 'SOP 1') => ({
    title,
    version: '1.0',
    status: SopStatus.DRAFT,
  });

  it('creates a SOP and retrieves it by id', async () => {
    const sop = await service.create(fixture(), ORG_A, OWNER);
    const found = await service.findById(sop.id, ORG_A, OWNER);
    expect(found.title).toBe('SOP 1');
    expect(found.status).toBe('DRAFT');
  });

  it('findById throws NotFoundException if wrong org', async () => {
    const sop = await service.create(fixture(), ORG_A, OWNER);
    await expect(service.findById(sop.id, ORG_B, OTHER)).rejects.toThrow(NotFoundException);
  });

  it('findAllByOwner isolates by org', async () => {
    await service.create(fixture('A'), ORG_A, OWNER);
    await service.create(fixture('B'), ORG_B, OTHER);
    const results = await service.findAllByOwner(ORG_A, OWNER);
    expect(results).toHaveLength(1);
    expect(results[0]!.title).toBe('A');
  });

  it('soft delete — excludes the SOP from findAllByOwner', async () => {
    const sop = await service.create(fixture(), ORG_A, OWNER);
    await service.delete(sop.id, ORG_A, OWNER);
    const all = await service.findAllByOwner(ORG_A, OWNER);
    expect(all).toHaveLength(0);
  });

  // --- AgDR-LOCAL-0023: records inherit the access of the collection they are filed into ---

  it('findById falls back to collection-inherited access for a non-owner-org collection member', async () => {
    // ORG_A owns the SOP and files it into one of its collections; OTHER belongs
    // to ORG_B but holds a VIEWER membership on that collection — the record
    // must be reachable through the module endpoint (findById fallback).
    const collection = await prisma.collection.create({
      data: { name: 'Shared SOPs', moduleId: 'sop', organizationId: ORG_A, createdById: OWNER },
    });
    await prisma.collectionMembership.create({
      data: { collectionId: collection.id, userId: OTHER, role: 'VIEWER' },
    });
    const sop = await prisma.standardProcedure.create({
      data: {
        ...fixture(),
        organizationId: ORG_A,
        createdById: OWNER,
        collectionId: collection.id,
      },
    });

    const found = await service.findById(sop.id, ORG_B, OTHER);
    expect(found.id).toBe(sop.id);
    expect(found.title).toBe('SOP 1');

    // Control: without the membership the same cross-org read stays NotFound.
    await prisma.collectionMembership.deleteMany();
    await expect(service.findById(sop.id, ORG_B, OTHER)).rejects.toThrow(NotFoundException);
  });

  it('updateStatus changes the status', async () => {
    const sop = await service.create(fixture(), ORG_A, OWNER);
    const updated = await service.updateStatus(sop.id, { status: SopStatus.ACTIVE }, ORG_A, OWNER);
    expect(updated.status).toBe('ACTIVE');
  });

  // --- #247: approve() is owner- AND shared-org-scoped (cross-tenant BOLA) ---

  it('approve: a same-org approver flips status to ACTIVE and stamps approvedBy/approvedAt', async () => {
    const orgId = await makeOrgWithMembers([OWNER, APPROVER]);
    const sop = await service.create(fixture(), orgId, OWNER);
    const approved = await service.approve(sop.id, { approvedBy: 'Dr. Approver' }, orgId, APPROVER);
    expect(approved.status).toBe('ACTIVE');
    expect(approved.approvedBy).toBe('Dr. Approver');
    expect(approved.approvedAt).toBeInstanceOf(Date);
  });

  it('approve: an approver who is not a member of the owning org throws ForbiddenException', async () => {
    // The SOP is owned by orgId; OTHER is not a member of it.
    const orgId = await makeOrgWithMembers([OWNER]);
    await makeOrgWithMembers([OTHER]);
    const sop = await service.create(fixture(), orgId, OWNER);
    await expect(service.approve(sop.id, { approvedBy: 'Outsider' }, orgId, OTHER)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('approve: the author cannot self-approve (four-eyes ForbiddenException, #458)', async () => {
    // Authorization rule, not a payload-schema error — 403, consistent with the
    // sibling QualityValidation.approve self-approval rejection.
    const orgId = await makeOrgWithMembers([OWNER, APPROVER]);
    const sop = await service.create(fixture(), orgId, OWNER);
    await expect(service.approve(sop.id, { approvedBy: 'Self' }, orgId, OWNER)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('approve: fail-closes with ForbiddenException when the approver has no org membership', async () => {
    // APPROVER is a member of a *different* org than ORG_A, which owns the SOP,
    // so the approver is not an ACTIVE member of the owning org (fail-close).
    await makeOrgWithMembers([APPROVER]);
    const sop = await service.create(fixture(), ORG_A, OWNER);
    await expect(
      service.approve(sop.id, { approvedBy: 'Dr. Approver' }, ORG_A, APPROVER),
    ).rejects.toThrow(ForbiddenException);
  });
});
