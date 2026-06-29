import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { User } from '@prisma/client';
import * as argon2 from 'argon2';

import { ARGON2_OPTIONS } from '../auth/util/argon2-options';
import { assertPasswordNotBreached } from '../auth/util/hibp';
import { ErasureService } from '../common/erasure/erasure.service';
import { toJsonSafe } from '../common/json-bigint';
import { isRecord } from '../common/type-guards';
import { EmailQueueService } from '../email/email-queue.service';
import { PrismaService } from '../prisma/prisma.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserDto } from './dto/user.dto';

// Parse a persisted JSON string to an object, tolerating malformed input.
function parseRecord(json: string): Record<string, unknown> {
  try {
    const raw: unknown = JSON.parse(json);
    return isRecord(raw) ? raw : {};
  } catch {
    return {};
  }
}

// Metadata-only projection of a StoredFile row for the GDPR export: filename,
// size, mime, path/key and timestamps — NEVER the binary blob (which is not in
// the DB anyway; it lives in object storage keyed by `storedFilename`).
const STORED_FILE_EXPORT_SELECT = {
  id: true,
  name: true,
  originalFilename: true,
  storedFilename: true,
  path: true,
  size: true,
  mimeType: true,
  description: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly erasure: ErasureService,
    private readonly emailQueue: EmailQueueService,
  ) {}

  async findById(id: bigint): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
  }

  async findPaged(page: number, size: number): Promise<{ content: User[]; totalElements: number }> {
    const cappedSize = Math.min(size, 100);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        skip: page * cappedSize,
        take: cappedSize,
      }),
      this.prisma.user.count(),
    ]);
    return { content, totalElements };
  }

  async search(query: string): Promise<User[]> {
    return this.prisma.user.findMany({
      where: {
        OR: [
          { email: { contains: query, mode: 'insensitive' } },
          { firstName: { contains: query, mode: 'insensitive' } },
          { lastName: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async update(id: bigint, dto: UpdateUserDto): Promise<User> {
    await this.findById(id);
    return this.prisma.user.update({
      where: { id },
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
      },
    });
  }

  async updateAvatar(id: bigint, avatarId: string | null): Promise<User> {
    await this.findById(id);
    return this.prisma.user.update({
      where: { id },
      data: { avatarId },
    });
  }

  async changePassword(id: bigint, dto: ChangePasswordDto): Promise<void> {
    const user = await this.findById(id);
    if (!user.password) {
      throw new BadRequestException("Ce compte n'utilise pas de mot de passe local");
    }
    const ok = await argon2.verify(user.password, dto.currentPassword);
    if (!ok) {
      // 400, not 401: the caller IS authenticated — a wrong *current* password is
      // an operation validation error. A 401 here trips the client's global
      // session-expiry handler, ejecting the user to /login and destroying the
      // form (#461).
      throw new BadRequestException('Current password is incorrect');
    }
    // HIBP breach check on change, matching register + reset (ASVS 2.1.7,
    // NIST SP 800-63B §5.1.1.2 — applies to "establish AND change").
    await assertPasswordNotBreached(dto.newPassword);
    const newHash = await argon2.hash(dto.newPassword, ARGON2_OPTIONS);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id },
        data: { password: newHash, mustChangePassword: false },
      }),
      // Revoke all active sessions (logout from all devices) after a password
      // change, like the reset path — a stolen session/refresh token must not
      // survive a password change (ASVS 3.3.3, AgDR-0186 soft-revoke).
      this.prisma.userSession.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    // ASVS 2.2.3: notify the account holder out-of-band after a credential
    // change, so a victim whose session was hijacked gets a signal. Mirrors the
    // reset path (password-reset.service.ts) which already sends this template.
    await this.emailQueue.enqueue({
      to: user.email,
      subject: 'Votre mot de passe a ete modifie',
      template: 'password-changed',
      context: { firstName: user.firstName },
    });
  }

  async getPreferences(userId: bigint): Promise<Record<string, unknown>> {
    const DEFAULTS = {
      themePreset: 'default',
      theme: {
        theme: 'system',
        themePreset: 'default',
        density: 'comfortable',
        fontSize: 16,
      },
      language: { language: 'fr' },
      keybindings: { bindings: [] },
      dashboard: { widgets: [], customShortcuts: [], widgetSettings: {} },
      profiles: { profiles: [], activeProfileId: null },
      tour: { completedTours: [], dismissedTips: [] },
    };

    const prefs = await this.prisma.userPreferences.findUnique({
      where: { userId },
    });
    if (!prefs) {
      return {
        ...DEFAULTS,
        preferencesJson: JSON.stringify(DEFAULTS),
        lastModified: new Date(),
        version: 0,
      };
    }

    const parsed = parseRecord(prefs.preferencesJson);

    const theme = parsed.theme;
    const themePreset =
      isRecord(theme) && typeof theme.themePreset === 'string'
        ? theme.themePreset
        : DEFAULTS.themePreset;

    return {
      ...DEFAULTS,
      ...parsed,
      themePreset,
      preferencesJson: prefs.preferencesJson,
      lastModified: prefs.lastModified,
      version: prefs.version,
    };
  }

  /**
   * GDPR Art.20 (data portability) — export EVERY piece of personal data the
   * subject provided / owns, not just the profile + preferences (#207).
   *
   * Strategy: read-only aggregation of every owner-scoped model, filtered by the
   * requesting user's ownership FK (`ownerId` / `userId` / `recipientId` /
   * `senderId` / `authorId` / `createdById` / `blockerId`, or the parent
   * relation for the few child tables that carry no own owner FK). All reads run
   * in parallel (`Promise.all`). The whole aggregate is then passed through
   * `toJsonSafe` so the BigInt ids become strings and Dates become ISO strings.
   *
   * Strictly scoped to the requesting user's rows — no other user's data is
   * read. Auth secrets are never exported: `UserDto.from` drops the password
   * hash + MFA secret, files are metadata-only (no blob), and the auth-artifact
   * tables (sessions, MFA recovery codes, email-verification / password-reset
   * tokens) and ephemeral presence + internal idempotency cache are
   * deliberately excluded — they hold tokens/secrets or are not subject-provided
   * data.
   */
  async exportData(id: bigint): Promise<{
    user: UserDto;
    preferences: Record<string, unknown> | null;
    data: Record<string, unknown[]>;
    exportedAt: Date;
  }> {
    const user = await this.findById(id);

    // One declarative entry per owner-scoped model: [exportKey, () => query].
    // Keeping it as a list lets every read fire in a single Promise.all and
    // makes the owner-scoping predicate auditable per row.
    const byOwner = { where: { ownerId: id } };
    const byUser = { where: { userId: id } };
    // AgDR-LOCAL-0038: org-owned lab models no longer carry `ownerId` (the lab
    // owns the record); the user's Art.20 portability scope is the records they
    // AUTHORED, keyed by `createdById`.
    const byCreator = { where: { createdById: id } };

    const queries = {
      // ── Profile-adjacent / memberships / social ──────────────────────────
      preferences: () => this.prisma.userPreferences.findMany({ where: { userId: id } }),
      progress: () => this.prisma.userProgress.findMany(byUser),
      affiliations: () => this.prisma.userAffiliation.findMany(byUser),
      favorites: () => this.prisma.userFavorite.findMany(byUser),
      canvasLayouts: () => this.prisma.canvasLayout.findMany(byUser),
      collectionMemberships: () => this.prisma.collectionMembership.findMany(byUser),
      organizationMemberships: () => this.prisma.organizationMembership.findMany(byUser),
      projectMemberships: () => this.prisma.projectMember.findMany(byUser),
      organizationsCreated: () => this.prisma.organization.findMany({ where: { createdById: id } }),
      blocks: () => this.prisma.userBlock.findMany({ where: { blockerId: id } }),
      notifications: () => this.prisma.notification.findMany({ where: { recipientId: id } }),

      // ── Messaging (sent content the subject authored) ────────────────────
      sentMessages: () => this.prisma.message.findMany({ where: { senderId: id } }),
      messageReactions: () => this.prisma.messageReaction.findMany(byUser),
      sentInternalMails: () => this.prisma.internalMail.findMany({ where: { senderId: id } }),
      receivedInternalMails: () =>
        this.prisma.internalMailRecipient.findMany({
          where: { recipientId: id },
        }),

      // ── Productivity / personal ──────────────────────────────────────────
      notes: () => this.prisma.note.findMany(byOwner),
      contacts: () => this.prisma.contact.findMany(byOwner),
      calendarEvents: () => this.prisma.calendarEvent.findMany(byOwner),
      meetings: () => this.prisma.meeting.findMany(byOwner),
      reservations: () => this.prisma.reservation.findMany(byOwner),
      // Collections are org-owned since AgDR-LOCAL-0023 — export the ones the
      // subject AUTHORED (`createdById`), same Art.20 scope as the 0038 models.
      collections: () => this.prisma.collection.findMany(byCreator),
      signets: () => this.prisma.signet.findMany(byOwner),
      signetItems: () => this.prisma.signetItem.findMany({ where: { signet: { ownerId: id } } }),
      entityLinks: () => this.prisma.entityLink.findMany(byOwner),
      annotations: () => this.prisma.annotation.findMany(byOwner),
      labels: () => this.prisma.label.findMany(byOwner),
      supportTickets: () => this.prisma.supportTicket.findMany(byOwner),
      ticketMessages: () => this.prisma.ticketMessage.findMany({ where: { authorId: id } }),

      // ── ELN / notebooks ──────────────────────────────────────────────────
      notebooks: () => this.prisma.notebook.findMany(byCreator),
      notebookEntries: () => this.prisma.notebookEntry.findMany(byCreator),
      standardProcedures: () => this.prisma.standardProcedure.findMany(byCreator),

      // ── Projects ─────────────────────────────────────────────────────────
      projects: () => this.prisma.project.findMany(byCreator),
      milestones: () => this.prisma.milestone.findMany(byCreator),
      experiments: () => this.prisma.experiment.findMany(byCreator),

      // ── Bibliography / watch ─────────────────────────────────────────────
      biblioReferences: () => this.prisma.biblioReference.findMany(byOwner),
      referenceCollections: () => this.prisma.referenceCollection.findMany(byOwner),
      referenceCollectionItems: () =>
        this.prisma.referenceCollectionItem.findMany({
          where: { collection: { ownerId: id } },
        }),
      watchAlerts: () => this.prisma.watchAlert.findMany(byOwner),

      // ── Finance ──────────────────────────────────────────────────────────
      budgets: () => this.prisma.budget.findMany(byCreator),
      budgetExpenses: () => this.prisma.budgetExpense.findMany(byCreator),

      // ── Inventory / equipment / storage / suppliers ──────────────────────
      inventoryItems: () => this.prisma.inventoryItem.findMany(byCreator),
      equipment: () => this.prisma.equipment.findMany(byCreator),
      storageLocations: () => this.prisma.storageLocation.findMany(byCreator),
      suppliers: () => this.prisma.supplier.findMany(byCreator),
      supplierContacts: () => this.prisma.supplierContact.findMany(byCreator),

      // ── Files (metadata only — never the binary blob) + sharing ──────────
      storedFiles: () =>
        this.prisma.storedFile.findMany({
          where: { ownerId: id },
          select: STORED_FILE_EXPORT_SELECT,
        }),
      sharedItems: () => this.prisma.sharedItem.findMany(byOwner),
      sharedFiles: () =>
        this.prisma.sharedFile.findMany({
          where: { sharedItem: { ownerId: id } },
        }),

      // ── Lab — microplates / cell-culture / cell-count / QC ───────────────
      microPlates: () => this.prisma.microPlate.findMany(byCreator),
      wells: () => this.prisma.well.findMany(byCreator),
      cellCounts: () => this.prisma.cellCount.findMany(byCreator),
      cellCultures: () => this.prisma.cellCulture.findMany(byCreator),
      cryoSamples: () => this.prisma.cryoSample.findMany(byCreator),
      passages: () => this.prisma.passage.findMany(byCreator),
      mediumChanges: () => this.prisma.mediumChange.findMany(byCreator),
      outOfSpecAlerts: () => this.prisma.outOfSpecAlert.findMany(byCreator),
      qualityValidations: () => this.prisma.qualityValidation.findMany(byCreator),

      // ── Lab — phylogeny / archive ────────────────────────────────────────
      phyloTrees: () => this.prisma.phyloTree.findMany(byCreator),
      phyloNodes: () => this.prisma.phyloNode.findMany(byCreator),
      characterTraits: () => this.prisma.characterTrait.findMany(byCreator),
      nodeTraits: () => this.prisma.nodeTrait.findMany(byCreator),
      archiveEntries: () => this.prisma.archiveEntry.findMany(byOwner),
    } satisfies Record<string, () => Promise<unknown[]>>;

    const entries = Object.entries(queries) as [
      keyof typeof queries,
      (typeof queries)[keyof typeof queries],
    ][];
    const data: Record<string, unknown[]> = Object.fromEntries(
      await Promise.all(entries.map(async ([key, run]) => [key, await run()] as const)),
    );

    // The `preferences` top-level field keeps the parsed-settings shape callers
    // already rely on; the raw row also lives under data.preferences for
    // completeness. Both are owner-scoped.
    const prefsRow = (data.preferences?.[0] ?? null) as {
      preferencesJson: string;
    } | null;

    return {
      user: UserDto.from(user),
      preferences: prefsRow ? parseRecord(prefsRow.preferencesJson) : null,
      data: toJsonSafe(data),
      exportedAt: new Date(),
    };
  }

  async deleteAccount(id: bigint): Promise<void> {
    await this.findById(id);
    // GDPR Art.17 (AgDR-0133): anonymize identity + purge auth artifacts +
    // audit, instead of a bare hard-delete (which left no trace and orphaned
    // the owner-scoped rows that have no FK cascade).
    await this.erasure.eraseUser(id);
  }

  async updatePreferences(
    userId: bigint,
    dto: { preferencesJson: string; version: number },
  ): Promise<{ preferencesJson: string; lastModified: Date; version: number }> {
    const existing = await this.prisma.userPreferences.findUnique({
      where: { userId },
    });
    if (existing && dto.version < existing.version) {
      throw new ConflictException({
        message: 'Version conflict on user preferences',
        current: {
          preferencesJson: existing.preferencesJson,
          lastModified: existing.lastModified,
          version: existing.version,
        },
      });
    }
    const saved = await this.prisma.userPreferences.upsert({
      where: { userId },
      create: {
        userId,
        preferencesJson: dto.preferencesJson,
        version: (existing?.version ?? 0) + 1,
      },
      update: {
        preferencesJson: dto.preferencesJson,
        version: { increment: 1 },
      },
    });
    return {
      preferencesJson: saved.preferencesJson,
      lastModified: saved.lastModified,
      version: saved.version,
    };
  }
}
