import { Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { StorageBucket } from '../storage/bucket';
import { FileStoragePort } from '../storage/file-storage.port';

/**
 * AgDR-0133 — GDPR Article 17 (right to erasure).
 *
 * Identity-erasure layer: irreversibly anonymizes the subject's direct PII
 * (email, name, auth identifiers, MFA secrets) and purges their per-user,
 * non-shared, no-retention-basis artifacts (sessions, MFA codes, verification
 * and password-reset tokens, preferences, presence, learning progress), and
 * dissociates their product-analytics events (event_log actor → null). The
 * User row is kept as an anonymized tombstone so referential integrity holds
 * for owner-scoped and shared records (chat threads others see, immutable audit
 * entries kept under their own legitimate-interest retention). The erasure
 * itself is recorded in the immutable audit log (AgDR-0136).
 *
 * Grounded in `docs/conformite/rgpd/registre-traitements.md` (Traitements 1/2/8
 * = full anonymisation + session purge after account deletion).
 *
 * Content layer (AgDR-0133): the subject's purely-personal owned rows
 * (favourites, block list, received-mail inbox, conversation + project
 * memberships) are deleted; shared content (sent messages, sent mail) is kept
 * with the anonymized tombstone author, per other participants' legitimate
 * interest. Lab/academic records are project/org-scoped (not user-owned), so an
 * individual's erasure does not touch the lab's data — there is no per-user
 * delete-vs-keep decision to make for them.
 */
@Injectable()
export class ErasureService {
  constructor(
    @InjectPinoLogger(ErasureService.name)
    private readonly logger: PinoLogger,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly storage: FileStoragePort,
  ) {}

  /**
   * Erase a user's identity: anonymize direct PII + purge per-user auth and
   * settings artifacts, in a single transaction, then record the erasure.
   */
  async eraseUser(userId: bigint): Promise<void> {
    const removed = await this.prisma.$transaction(async (tx) => {
      // Purge per-user, non-shared, no-retention-basis artifacts. (They have
      // onDelete: Cascade, but we anonymize rather than delete the User row,
      // so the cascade does not fire — delete them explicitly.)
      await tx.userSession.deleteMany({ where: { userId } });
      await tx.mfaRecoveryCode.deleteMany({ where: { userId } });
      await tx.emailVerificationToken.deleteMany({ where: { userId } });
      await tx.passwordResetToken.deleteMany({ where: { userId } });
      await tx.userPreferences.deleteMany({ where: { userId } });
      await tx.userPresence.deleteMany({ where: { userId } });
      await tx.userProgress.deleteMany({ where: { userId } });

      // Content layer (AgDR-0133): purge the subject's PURELY-PERSONAL owned
      // content — rows no other user depends on. Favourites, block list (both
      // directions), the subject's received-mail inbox, and memberships
      // (conversation + project) are the erased user's own data and carry no
      // other party's legitimate interest, so they are deleted. SHARED content
      // is deliberately NOT deleted here: sent chat messages + sent internal
      // mail belong to conversations/recipients who retain a legitimate interest,
      // and already surface the anonymized tombstone author ([erased]) via the
      // User row above. Lab/academic records (bacteriology, cell-culture,
      // microplate, phylogeny, archive, budget, …) are project/org-scoped, NOT
      // user-owned, so an individual's erasure leaves the lab's data intact.
      await tx.userFavorite.deleteMany({ where: { userId } });
      await tx.userBlock.deleteMany({
        where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
      });
      await tx.internalMailRecipient.deleteMany({
        where: { recipientId: userId },
      });
      await tx.conversationMember.deleteMany({ where: { userId } });
      await tx.projectMember.deleteMany({ where: { userId } });

      // GDPR Art 17 + AgDR-LOCAL-0018(h): erase the subject's purely-personal
      // file objects across buckets. Collect the keys + delete the rows here;
      // the objects are removed after the tx commits (object storage is not
      // transactional). SHARED attachments (sent mail, sent chat) and ELN note
      // images carry their own retention basis (recipients' legitimate interest;
      // AgDR-LOCAL-0011 ELN audit) and are deliberately NOT erased here, mirroring
      // the shared-vs-personal split applied to the DB rows above.
      const driveKeys = (
        await tx.storedFile.findMany({
          where: { ownerId: userId },
          select: { storedFilename: true },
        })
      ).map((f) => f.storedFilename);
      const shareKeys = (
        await tx.sharedFile.findMany({
          where: { sharedItem: { ownerId: userId } },
          select: { storedFilename: true },
        })
      ).map((f) => f.storedFilename);
      await tx.storedFile.deleteMany({ where: { ownerId: userId } });
      await tx.sharedItem.deleteMany({ where: { ownerId: userId } });

      // Dissociate product-analytics events from the subject (AgDR-0149 event_log):
      // anonymize rather than delete — the events stay for aggregate analysis
      // (legitimate interest), but lose the personal identifier (actor_id → null).
      await tx.eventLog.updateMany({
        where: { actorId: userId },
        data: { actorId: null },
      });

      // Irreversibly anonymize the subject's direct PII. The email stays unique
      // (keyed on the id) so the column constraint holds.
      await tx.user.update({
        where: { id: userId },
        data: {
          email: `erased-${userId}@erased.invalid`,
          firstName: '[erased]',
          lastName: '[erased]',
          password: null,
          avatarId: null,
          externalId: null,
          mfaEnabled: false,
          mfaSecret: null,
          emailVerified: false,
          mustChangePassword: false,
        },
      });

      return { driveKeys, shareKeys };
    });

    // Remove the file objects after the DB transaction has committed (object
    // storage is not transactional). A removal failure is logged, not retried —
    // the rows are already gone, so any residue is an orphan, not surviving PII
    // pointed at by a live row.
    await this.storage
      .removeMany(StorageBucket.Files, removed.driveKeys)
      .catch((err: unknown) =>
        this.logger.error({ err, userId: String(userId) }, 'erasure_drive_objects_remove_failed'),
      );
    await this.storage
      .removeMany(StorageBucket.Quickshare, removed.shareKeys)
      .catch((err: unknown) =>
        this.logger.error({ err, userId: String(userId) }, 'erasure_share_objects_remove_failed'),
      );
    const objectsRemoved = removed.driveKeys.length + removed.shareKeys.length;

    // Record the erasure in the immutable audit log (AgDR-0136). Awaited (not
    // fire-and-forget): an erasure must leave a tamper-evident trace. A failure
    // here is logged but does not roll back the completed erasure.
    try {
      await this.audit.record({
        actorId: userId,
        actorType: 'user',
        action: 'gdpr.user_erased',
        targetType: 'user',
        targetId: String(userId),
        payload: { article: 17, layer: 'identity', objectsRemoved },
      });
    } catch (err: unknown) {
      this.logger.error({ err, userId: String(userId) }, 'audit_erasure_failed');
    }
  }
}
