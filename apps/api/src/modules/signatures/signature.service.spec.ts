import { createHash } from 'node:crypto';

import { UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';

import type { MfaService } from '../../auth/mfa.service';
import type { AuditService } from '../../common/audit/audit.service';
import type { PrismaService } from '../../prisma/prisma.service';
import { SignatureService } from './signature.service';

jest.mock('argon2');
// MfaService (imported transitively for DI typing) pulls in otplib, whose ESM/TS
// source jest does not transform (transformIgnorePatterns). We inject a mocked
// MfaService anyway, so a lightweight factory is enough to keep the import graph loadable.
jest.mock('otplib', () => ({
  generateSecret: jest.fn(),
  generateURI: jest.fn(),
  verifySync: jest.fn(),
}));

const HUMAN = {
  id: 7n,
  password: 'argon-hash',
  mfaEnabled: false,
  mfaSecret: null,
  firstName: 'Ada',
  lastName: 'Lovelace',
};
const MFA_USER = {
  id: 8n,
  password: 'argon-hash',
  mfaEnabled: true,
  mfaSecret: 'enc-secret',
  firstName: 'Alan',
  lastName: 'Turing',
};

function build() {
  const prisma = {
    user: { findUnique: jest.fn() },
    signatureManifest: { create: jest.fn().mockResolvedValue({ id: 100n }) },
  };
  const audit = { record: jest.fn() };
  const mfa = { verifyTotpWithReplayProtection: jest.fn() };
  const service = new SignatureService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
    mfa as unknown as MfaService,
  );
  return { service, prisma, audit, mfa };
}

const baseParams = {
  signerUserId: 7n,
  organizationId: 1n,
  recordType: 'NotebookEntry',
  recordId: 42n,
  recordContent: '{"title":"Run 1","body":"..."}',
  meaning: 'AUTHORED' as const,
};

describe('SignatureService (AgDR-LOCAL-0039)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('writes the manifest + journals record.signed after a passing PASSWORD re-auth (MFA off)', async () => {
    const { service, prisma, audit } = build();
    prisma.user.findUnique.mockResolvedValue(HUMAN);
    (argon2.verify as jest.Mock).mockResolvedValue(true);

    const manifest = await service.sign({
      ...baseParams,
      reauth: { method: 'password', credential: 'correct-horse' },
    });

    expect(manifest.id).toBe(100n);
    const created = prisma.signatureManifest.create.mock.calls[0]![0].data;
    expect(created.printedName).toBe('Ada Lovelace');
    expect(created.reauthMethod).toBe('password');
    expect(created.meaning).toBe('AUTHORED');
    // The stored hash is SHA-256 of the canonical content (tamper-detection).
    expect(
      (created.recordContentHash as Buffer).equals(
        createHash('sha256').update(baseParams.recordContent).digest(),
      ),
    ).toBe(true);
    // The signing is itself journaled into the immutable log.
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'record.signed',
        targetType: 'NotebookEntry',
        targetId: '42',
        organizationId: 1n,
      }),
    );
  });

  it('rejects a wrong password — no manifest, no audit (no partial state)', async () => {
    const { service, prisma, audit } = build();
    prisma.user.findUnique.mockResolvedValue(HUMAN);
    (argon2.verify as jest.Mock).mockResolvedValue(false);

    await expect(
      service.sign({ ...baseParams, reauth: { method: 'password', credential: 'wrong' } }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(prisma.signatureManifest.create).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('verifies a replay-protected TOTP when MFA is enabled', async () => {
    const { service, prisma, mfa } = build();
    prisma.user.findUnique.mockResolvedValue(MFA_USER);
    mfa.verifyTotpWithReplayProtection.mockResolvedValue(true);

    await service.sign({
      ...baseParams,
      signerUserId: 8n,
      reauth: { method: 'totp', credential: '123456' },
    });

    expect(mfa.verifyTotpWithReplayProtection).toHaveBeenCalledWith(8n, MFA_USER, '123456');
    expect(prisma.signatureManifest.create).toHaveBeenCalled();
  });

  it('refuses a PASSWORD downgrade when the signer has MFA enabled', async () => {
    const { service, prisma } = build();
    prisma.user.findUnique.mockResolvedValue(MFA_USER);
    (argon2.verify as jest.Mock).mockResolvedValue(true);

    await expect(
      service.sign({
        ...baseParams,
        signerUserId: 8n,
        reauth: { method: 'password', credential: 'pw' },
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.signatureManifest.create).not.toHaveBeenCalled();
    expect(argon2.verify).not.toHaveBeenCalled();
  });

  it('rejects an unknown signer', async () => {
    const { service, prisma } = build();
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.sign({ ...baseParams, reauth: { method: 'password', credential: 'x' } }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
