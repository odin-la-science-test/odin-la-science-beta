import { createHash } from 'node:crypto';

import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { SignatureManifest, SignatureMeaning } from '@prisma/client';
import * as argon2 from 'argon2';

import { MfaService } from '../../auth/mfa.service';
import { AuditService } from '../../common/audit/audit.service';
import { PrismaService } from '../../prisma/prisma.service';

export type ReauthMethod = 'totp' | 'password';

export interface ReauthChallenge {
  method: ReauthMethod;
  /** TOTP code, or password — verified at sign time, never stored. */
  credential: string;
}

export interface SignParams {
  signerUserId: bigint;
  /** Owning lab (AgDR-LOCAL-0038) — the manifest survives the signer's departure. */
  organizationId: bigint;
  /** Polymorphic opaque ref (LOCAL-0008/0010): 'NotebookEntry' | 'StandardProcedure' | 'QualityValidation'. */
  recordType: string;
  recordId: bigint;
  /** Canonical serialization of the record AT sign time — hashed (SHA-256) into the manifest. */
  recordContent: string;
  meaning: SignatureMeaning;
  reauth: ReauthChallenge;
}

// AgDR-LOCAL-0039 (applies AgDR-0235) — the regulated e-signature MECHANISM. The
// signer is RE-AUTHENTICATED at sign time (21 CFR Part 11 §11.200(a)(1) — a signature
// is never a silent click), then an immutable SignatureManifest (printed name + UTC
// time + meaning + SHA-256 content hash, §11.50(a)) is persisted and the signing
// event is journaled into the AgDR-0136 immutable log. A failed re-auth aborts with
// NO state change. This is the reusable core the ELN / SOP / validation SIGNED
// transitions (and the AgDR-LOCAL-0043 AI sign-off gate) call — wired in a follow slice.
@Injectable()
export class SignatureService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly mfa: MfaService,
  ) {}

  async sign(params: SignParams): Promise<SignatureManifest> {
    const user = await this.prisma.user.findUnique({
      where: { id: params.signerUserId },
      select: {
        id: true,
        password: true,
        mfaEnabled: true,
        mfaSecret: true,
        firstName: true,
        lastName: true,
      },
    });
    if (!user) throw new UnauthorizedException('Unknown signer');

    const reauthOk = await this.reauthenticate(user, params.reauth);
    if (!reauthOk) {
      // No partial state: the manifest is only written after a passing challenge.
      throw new UnauthorizedException('Re-authentication failed — signature not recorded');
    }

    const signedAtUtc = new Date();
    // §11.50(a)(1) printed name captured AT sign time (tombstone-safe vs later erasure).
    const printedName = `${user.firstName} ${user.lastName}`.trim();
    // Annex 11 §14(b) / eIDAS Art. 26(d): any later change to the record is detectable.
    const recordContentHash = createHash('sha256').update(params.recordContent, 'utf8').digest();

    const manifest = await this.prisma.signatureManifest.create({
      data: {
        organizationId: params.organizationId,
        signerUserId: user.id,
        printedName,
        signedAtUtc,
        meaning: params.meaning,
        recordType: params.recordType,
        recordId: params.recordId,
        recordContentHash,
        reauthMethod: params.reauth.method,
      },
    });

    await this.audit.record({
      actorId: user.id,
      actorType: 'user',
      action: 'record.signed',
      targetType: params.recordType,
      targetId: String(params.recordId),
      payload: {
        manifestId: Number(manifest.id),
        meaning: params.meaning,
        reauthMethod: params.reauth.method,
        recordContentHashHex: recordContentHash.toString('hex'),
      },
      organizationId: params.organizationId,
    });

    return manifest;
  }

  // Re-auth challenge at sign time (Part 11 §11.200(a)(1); AgDR-0185 TOTP). When MFA
  // is enabled the strong factor (replay-protected TOTP) is REQUIRED — password is
  // the §11.200 fallback only when MFA is off, never a downgrade for an MFA user.
  private async reauthenticate(
    user: { id: bigint; password: string | null; mfaEnabled: boolean; mfaSecret: string | null },
    reauth: ReauthChallenge,
  ): Promise<boolean> {
    if (!reauth.credential) return false;

    if (reauth.method === 'totp') {
      if (!user.mfaEnabled) return false;
      return this.mfa.verifyTotpWithReplayProtection(user.id, user, reauth.credential);
    }

    // method === 'password'
    if (user.mfaEnabled) return false; // MFA on → must use the strong factor, no downgrade.
    if (!user.password) return false; // OAuth/CAS account with no password + no MFA → cannot sign.
    try {
      return await argon2.verify(user.password, reauth.credential);
    } catch {
      return false;
    }
  }
}
