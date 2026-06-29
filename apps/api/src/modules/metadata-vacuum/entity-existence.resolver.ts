import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';

/**
 * Raw cross-module entity-existence check for the metadata-vacuum job
 * (#110, AgDR-LOCAL-0008 trip-wire b).
 *
 * The cross-module metadata layer holds opaque `(entityType, entityId)` refs with
 * **no foreign keys** (AgDR-LOCAL-0008 §A). When a module **hard-deletes** an
 * entity, the metadata rows pointing at it dangle. The vacuum needs to know "does
 * the target ROW still exist at all?" — deliberately **ignoring `deletedAt`**:
 * a *soft-deleted* (tombstoned) entity keeps its ref valid (mitigation a), so
 * only a truly absent row is dangling. This is why we cannot reuse
 * `EntityOwnershipResolver` (it filters `deletedAt: null` and registers only the
 * 11 EntityLink-edge slugs); the metadata scope is the full morph-map vocabulary.
 *
 * Each checker is `findFirst({ where: { id }, select: { id: true } })` — index-
 * served, no `deletedAt` predicate. Slugs with no checker (UI-only / read-model /
 * ephemeral modules: `biotools`, `buffer-calc`, `video-call`, `history`,
 * `inspection`) resolve to `unresolvable` and the vacuum **skips them fail-closed**
 * (never deletes metadata it cannot prove orphaned). The slug→model map is the
 * morph-map mapping (sibling to `entity-vocabulary.ts`); adding an annotatable
 * module adds an entry here — the same single-map-entry contract
 * `EntityOwnershipResolver` documents.
 */
export type ExistenceResult = 'exists' | 'gone' | 'unresolvable';

type ExistenceChecker = (id: bigint) => Promise<{ id: bigint } | null>;

const BY_ID = { select: { id: true } } as const;

/** Munin atlas (shared reference data) + Hugin common modules. */
function referenceAndCommonCheckers(p: PrismaService): [string, ExistenceChecker][] {
  return [
    // Munin atlas — shared scientific reference data (no org / no soft-delete).
    ['bacteriology', (id) => p.bacterium.findFirst({ where: { id }, ...BY_ID })],
    ['bacterium', (id) => p.bacterium.findFirst({ where: { id }, ...BY_ID })],
    ['mycology', (id) => p.fungus.findFirst({ where: { id }, ...BY_ID })],
    ['fungus', (id) => p.fungus.findFirst({ where: { id }, ...BY_ID })],
    ['virology', (id) => p.viralStrain.findFirst({ where: { id }, ...BY_ID })],
    ['viral-strain', (id) => p.viralStrain.findFirst({ where: { id }, ...BY_ID })],
    // Hugin lab — common.
    ['biblio-watch', (id) => p.watchAlert.findFirst({ where: { id }, ...BY_ID })],
    ['calendar', (id) => p.calendarEvent.findFirst({ where: { id }, ...BY_ID })],
    ['contact', (id) => p.contact.findFirst({ where: { id }, ...BY_ID })],
    ['mail', (id) => p.internalMail.findFirst({ where: { id }, ...BY_ID })],
    ['meeting', (id) => p.meeting.findFirst({ where: { id }, ...BY_ID })],
    ['messaging', (id) => p.conversation.findFirst({ where: { id }, ...BY_ID })],
    ['note', (id) => p.note.findFirst({ where: { id }, ...BY_ID })],
    ['quickshare', (id) => p.sharedItem.findFirst({ where: { id }, ...BY_ID })],
    ['shared-item', (id) => p.sharedItem.findFirst({ where: { id }, ...BY_ID })],
    ['reference', (id) => p.biblioReference.findFirst({ where: { id }, ...BY_ID })],
    ['reservation', (id) => p.reservation.findFirst({ where: { id }, ...BY_ID })],
    ['support', (id) => p.supportTicket.findFirst({ where: { id }, ...BY_ID })],
  ];
}

/** Hugin professional modules + system/overlay + sub-entity slugs. */
function professionalAndOverlayCheckers(p: PrismaService): [string, ExistenceChecker][] {
  return [
    // Hugin lab — professional.
    ['budget', (id) => p.budget.findFirst({ where: { id }, ...BY_ID })],
    ['cell-count', (id) => p.cellCount.findFirst({ where: { id }, ...BY_ID })],
    ['cell-culture', (id) => p.cellCulture.findFirst({ where: { id }, ...BY_ID })],
    ['cell-culture-passage', (id) => p.passage.findFirst({ where: { id }, ...BY_ID })],
    ['equipment', (id) => p.equipment.findFirst({ where: { id }, ...BY_ID })],
    ['inventory', (id) => p.inventoryItem.findFirst({ where: { id }, ...BY_ID })],
    ['inventory-item', (id) => p.inventoryItem.findFirst({ where: { id }, ...BY_ID })],
    ['microplate', (id) => p.microPlate.findFirst({ where: { id }, ...BY_ID })],
    ['notebook', (id) => p.notebook.findFirst({ where: { id }, ...BY_ID })],
    ['notebook-entry', (id) => p.notebookEntry.findFirst({ where: { id }, ...BY_ID })],
    ['oos-alert', (id) => p.outOfSpecAlert.findFirst({ where: { id }, ...BY_ID })],
    ['organization', (id) => p.organization.findFirst({ where: { id }, ...BY_ID })],
    ['phylogeny', (id) => p.phyloTree.findFirst({ where: { id }, ...BY_ID })],
    ['phylogeny-node', (id) => p.phyloNode.findFirst({ where: { id }, ...BY_ID })],
    ['project', (id) => p.project.findFirst({ where: { id }, ...BY_ID })],
    ['project-milestone', (id) => p.milestone.findFirst({ where: { id }, ...BY_ID })],
    ['experiment', (id) => p.experiment.findFirst({ where: { id }, ...BY_ID })],
    ['sop', (id) => p.standardProcedure.findFirst({ where: { id }, ...BY_ID })],
    ['sop-procedure', (id) => p.standardProcedure.findFirst({ where: { id }, ...BY_ID })],
    ['storage-location', (id) => p.storageLocation.findFirst({ where: { id }, ...BY_ID })],
    ['supplier', (id) => p.supplier.findFirst({ where: { id }, ...BY_ID })],
    ['validation', (id) => p.qualityValidation.findFirst({ where: { id }, ...BY_ID })],
    // System / overlay.
    ['annotation', (id) => p.annotation.findFirst({ where: { id }, ...BY_ID })],
    ['archive', (id) => p.archiveEntry.findFirst({ where: { id }, ...BY_ID })],
    ['collection', (id) => p.collection.findFirst({ where: { id }, ...BY_ID })],
    ['favorites', (id) => p.userFavorite.findFirst({ where: { id }, ...BY_ID })],
    ['notification', (id) => p.notification.findFirst({ where: { id }, ...BY_ID })],
    ['signet', (id) => p.signet.findFirst({ where: { id }, ...BY_ID })],
    ['file-storage', (id) => p.storedFile.findFirst({ where: { id }, ...BY_ID })],
  ];
}

@Injectable()
export class EntityExistenceResolver {
  private readonly checkers: ReadonlyMap<string, ExistenceChecker>;

  constructor(prisma: PrismaService) {
    this.checkers = new Map<string, ExistenceChecker>([
      ...referenceAndCommonCheckers(prisma),
      ...professionalAndOverlayCheckers(prisma),
    ]);
  }

  /** True if `entityType` has a registered existence checker. */
  canResolve(entityType: string): boolean {
    return this.checkers.has(entityType);
  }

  /**
   * Raw existence of one entity. Fail-closed: an unmapped slug returns
   * `'unresolvable'`, never `'gone'`, so the vacuum never deletes metadata it
   * cannot prove orphaned.
   */
  async check(entityType: string, id: bigint): Promise<ExistenceResult> {
    const checker = this.checkers.get(entityType);
    if (!checker) {
      return 'unresolvable';
    }
    const row = await checker(id);
    return row === null ? 'gone' : 'exists';
  }
}
