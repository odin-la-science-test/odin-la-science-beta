import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

import { PrismaService } from '../../prisma/prisma.service';
import { OrganizationService } from '../organization/organization.service';
import { ATLAS_MODULE_KEYS } from './atlas-catalog.constants';
import { CollectionService } from './collection.service';

/**
 * Idempotent startup provisioning of the Atlas reference catalogs (AgDR-LOCAL-0046
 * Stage 1) for EVERY environment — not just dev DBs that run `prisma db seed`. The
 * seed's `seedAtlasSystemCatalogs` covers the dev path; a non-seeded (prod) DB
 * otherwise never gets the platform org + system catalogs. This provider closes that
 * gap and, doing so, WIRES the previously-uncalled `getOrCreateSystemOrg` /
 * `getOrCreateSystemCatalog` helpers (they had no caller but the mirrored seed).
 *
 * It runs `onApplicationBootstrap` (after every module is initialised, so both
 * services are injectable) and is SAFE on every boot, including tests against an
 * empty DB: with no user it logs a warning and SKIPS, provisioning instead on a
 * later boot once a bootstrap user exists. Every step is find-or-create /
 * updateMany-on-still-unfiled-rows, so re-runs never duplicate a catalog nor re-home
 * an org-forked row.
 */
@Injectable()
export class AtlasCatalogBootstrap implements OnApplicationBootstrap {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizations: OrganizationService,
    private readonly collections: CollectionService,
    @InjectPinoLogger(AtlasCatalogBootstrap.name)
    private readonly logger: PinoLogger,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const bootstrapUserId = await this.findBootstrapUserId();
    if (bootstrapUserId === null) {
      // Empty DB (fresh install, or a test container before any user is seeded):
      // there is no owner to stamp on the platform org / catalogs. Skip silently-ish
      // and let a later boot provision once the first user exists. Doing nothing here
      // is the whole point of the empty-DB guard — never throw, never half-provision.
      this.logger.warn('No user found; skipping Atlas catalog provisioning until a user exists');
      return;
    }

    const platformOrg = await this.organizations.getOrCreateSystemOrg(bootstrapUserId);

    for (const moduleId of ATLAS_MODULE_KEYS) {
      const catalog = await this.collections.getOrCreateSystemCatalog(
        moduleId,
        platformOrg.id,
        bootstrapUserId,
      );
      const filed = await this.backfillUnfiledRows(moduleId, catalog.id, platformOrg.id);
      this.logger.info(`atlas catalog '${moduleId}' provisioned (${filed} reference row(s) filed)`);
    }
  }

  /**
   * The user whose id stamps `createdById` on the platform org + catalogs: the
   * earliest SITE_ADMIN, else the earliest user of any role. `null` when the DB has
   * no user at all (the empty-DB skip case).
   */
  private async findBootstrapUserId(): Promise<bigint | null> {
    const admin = await this.prisma.user.findFirst({
      where: { role: 'SITE_ADMIN' },
      orderBy: { id: 'asc' },
      select: { id: true },
    });
    if (admin) return admin.id;
    const anyUser = await this.prisma.user.findFirst({
      orderBy: { id: 'asc' },
      select: { id: true },
    });
    return anyUser?.id ?? null;
  }

  /**
   * File still-unfiled curated reference rows of `moduleId` into the catalog,
   * mirroring `seedAtlasSystemCatalogs`' filing logic. A curated row = `collectionId`
   * still NULL AND `source` NOT starting `'org:'` (the org-fork discriminator), so
   * the update is idempotent (re-runs touch nothing) and never re-homes an org-forked
   * row. Per-table because each catalog is a distinct Prisma model with the same
   * source/collectionId/organizationId shape — dispatched by a module→updater map
   * (the registry pattern) rather than a branch, so a future catalog is one entry.
   */
  private async backfillUnfiledRows(
    moduleId: (typeof ATLAS_MODULE_KEYS)[number],
    collectionId: bigint,
    organizationId: bigint,
  ): Promise<number> {
    const where = { collectionId: null, NOT: { source: { startsWith: 'org:' } } } as const;
    const data = { collectionId, organizationId } as const;
    const updaters: Record<(typeof ATLAS_MODULE_KEYS)[number], () => Promise<{ count: number }>> = {
      bacteriology: () => this.prisma.bacterium.updateMany({ where, data }),
      mycology: () => this.prisma.fungus.updateMany({ where, data }),
      virology: () => this.prisma.viralStrain.updateMany({ where, data }),
    };
    const { count } = await updaters[moduleId]();
    return count;
  }
}
