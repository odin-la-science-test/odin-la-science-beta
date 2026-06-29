import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';

/**
 * AgDR-0232 §4 / AgDR-LOCAL-0037 §2,§4 — the security core of the entity-link
 * edge overlay.
 *
 * A directed `EntityLink` edge keys two polymorphic endpoints
 * `(sourceType, sourceId) → (targetType, targetId)`. Because the overlay holds
 * **no foreign keys** (the deliberate Karwin antipattern, AgDR-0232 §2), the
 * database cannot enforce that an endpoint exists or who owns it. This resolver
 * moves that obligation app-side: given an endpoint `(slug, id)`, it loads the
 * owning **organisation** id of the referenced entity. Every registered slug is
 * an org-owned lab model (AgDR-LOCAL-0038), so ownership is the owning lab, not
 * the author.
 *
 * The **both-endpoints ownership check** at edge-create (closing OWASP
 * API3:2023 BOPLA, the OLS audit's #464 class) requires the caller's **active
 * organisation** to own **both** endpoints — cross-org links are blocked. A
 * slug that has **no registered resolver** must **FAIL CLOSED** — the edge is
 * rejected, never silently allowed.
 *
 * Only the v1-enabled entity types (AgDR-LOCAL-0037 §1) are registered. Adding
 * a new edge-able entity type is a single map entry here (the per-module enable
 * gate, AgDR-LOCAL-0037 §2) — no change to the edge service.
 */

/** Loads the owning organisation id of one entity by its `BigInt` id, or null if absent. */
export type OrgLoader = (id: bigint) => Promise<bigint | null>;

/** Outcome of resolving an endpoint's owning org — distinguishes the three cases. */
export type OwnershipResolution =
  | { kind: 'owner'; organizationId: bigint } // entity exists; owning org resolved
  | { kind: 'not-found' } // resolver exists but the entity does not
  | { kind: 'unresolvable' }; // no resolver registered for the slug (fail-closed)

@Injectable()
export class EntityOwnershipResolver {
  /**
   * slug → loader. Every loader resolves `organizationId` from the entity's own
   * `organizationId` column (org-ownership per AgDR-LOCAL-0038). A `findFirst`
   * selecting only `organizationId` keeps the lookup cheap and index-served.
   */
  private readonly loaders: ReadonlyMap<string, OrgLoader>;

  constructor(private readonly prisma: PrismaService) {
    const p = this.prisma;
    const org =
      (load: (id: bigint) => Promise<{ organizationId: bigint } | null>): OrgLoader =>
      async (id: bigint) =>
        (await load(id))?.organizationId ?? null;

    this.loaders = new Map<string, OrgLoader>([
      // notebook — a single ELN entry (AgDR-LOCAL-0037 §1; ELN-safe overlay §3)
      [
        'notebook-entry',
        org((id) =>
          p.notebookEntry.findFirst({
            where: { id, deletedAt: null },
            select: { organizationId: true },
          }),
        ),
      ],
      // projects (gestion-projets) — project + milestone + experiment
      [
        'project',
        org((id) =>
          p.project.findFirst({
            where: { id, deletedAt: null },
            select: { organizationId: true },
          }),
        ),
      ],
      [
        'project-milestone',
        org((id) => p.milestone.findFirst({ where: { id }, select: { organizationId: true } })),
      ],
      [
        'experiment',
        org((id) => p.experiment.findFirst({ where: { id }, select: { organizationId: true } })),
      ],
      // phylogeny — the tree + a node within it
      [
        'phylogeny',
        org((id) =>
          p.phyloTree.findFirst({
            where: { id, deletedAt: null },
            select: { organizationId: true },
          }),
        ),
      ],
      [
        'phylogeny-node',
        org((id) => p.phyloNode.findFirst({ where: { id }, select: { organizationId: true } })),
      ],
      // cell-culture (suivi-culture-cell) — the culture + a passage
      [
        'cell-culture',
        org((id) =>
          p.cellCulture.findFirst({
            where: { id, deletedAt: null },
            select: { organizationId: true },
          }),
        ),
      ],
      [
        'cell-culture-passage',
        org((id) => p.passage.findFirst({ where: { id }, select: { organizationId: true } })),
      ],
      // sop — the standard operating procedure (both the module key and the
      // entity-specific slug resolve to the same model)
      [
        'sop',
        org((id) =>
          p.standardProcedure.findFirst({
            where: { id, deletedAt: null },
            select: { organizationId: true },
          }),
        ),
      ],
      [
        'sop-procedure',
        org((id) =>
          p.standardProcedure.findFirst({
            where: { id, deletedAt: null },
            select: { organizationId: true },
          }),
        ),
      ],
      // oos-alert — an out-of-spec alert (the LOCAL-0011 trip-wire (h) target)
      [
        'oos-alert',
        org((id) =>
          p.outOfSpecAlert.findFirst({
            where: { id, deletedAt: null },
            select: { organizationId: true },
          }),
        ),
      ],
    ]);
  }

  /** True if `slug` has a registered resolver (i.e. it can be an edge endpoint). */
  canResolve(slug: string): boolean {
    return this.loaders.has(slug);
  }

  /** The set of slugs with a registered resolver (the v1 edge-able endpoints). */
  resolvableSlugs(): readonly string[] {
    return [...this.loaders.keys()];
  }

  /**
   * Resolve the owning org of one endpoint. Fail-closed: a slug with no
   * registered loader returns `{ kind: 'unresolvable' }`, never an owner.
   */
  async resolve(slug: string, id: bigint): Promise<OwnershipResolution> {
    const loader = this.loaders.get(slug);
    if (!loader) {
      return { kind: 'unresolvable' };
    }
    const organizationId = await loader(id);
    return organizationId === null ? { kind: 'not-found' } : { kind: 'owner', organizationId };
  }
}
