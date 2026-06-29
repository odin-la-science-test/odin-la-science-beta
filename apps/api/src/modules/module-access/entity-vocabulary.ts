import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';
import { z } from 'zod';

import { ALL_MODULE_KEYS } from './module-catalogue';

// Canonical cross-module `entityType` vocabulary — the "morph map" (AgDR-LOCAL-0008).
//
// A lowercase-kebab **entity slug** identifying the TARGET ENTITY of a polymorphic
// `(entityType, entityId)` reference, shared uniformly by annotation / favorites /
// signet. Sibling to `ALL_MODULE_KEYS` (the module catalogue) by design.
//
// Self-maintaining: every public module key is a valid slug by default (a
// single-entity module's slug == its `moduleKey`), so adding a module needs ZERO
// change here. Only entity slugs that DIFFER from their owning module's key are
// listed below. This is the closed allow-list cross-checked at runtime — the same
// mechanism AgDR-0204 prescribes for Labels (`z.string()` + membership check),
// sourced from the registry instead of a user-extensible table.
//
// The frontend derives the same vocabulary through the OpenAPI → orval contract
// pipeline; registered in the Published Language (docs/reference/modules.md,
// AgDR-LOCAL-0012).

// Entity slugs that differ from their owning module's key (the rest default to the
// moduleKey and are covered by ALL_MODULE_KEYS). `shared-item` is a quickshare
// target with no owning module.
export const ENTITY_SPECIFIC_SLUGS = [
  'bacterium', // bacteriology
  'fungus', // mycology
  'viral-strain', // virology — entity is a reference ViralStrain (slug != moduleKey 'virology'), AgDR-LOCAL-0044

  'inventory-item', // inventory
  'sop-procedure', // sop
  'shared-item', // shared quickshare target (no owning module)
  // Sub-entity endpoints for the entity-link edge overlay (AgDR-0232 /
  // AgDR-LOCAL-0037 §2): an edge endpoint must be a registered slug, but the
  // v1 lab edge vocabulary links *sub-entities* (a notebook ENTRY, a project
  // MILESTONE, a phylogeny NODE, a culture PASSAGE) that have no owning module
  // key of their own. They are added here as entity-specific slugs so both
  // `entityTypeSchema` and the EntityOwnershipResolver can carry them.
  'notebook-entry', // notebook (cahier-de-labo) — a single signed/draft entry
  'project-milestone', // project (gestion-projets) — a milestone
  'experiment', // project (gestion-projets) — an experiment
  'phylogeny-node', // phylogeny — a node in a phylo tree
  'cell-culture-passage', // cell-culture (suivi-culture-cell) — a passage
] as const;

// The canonical allow-list: every public module key + the entity-specific slugs.
export const ENTITY_TYPE_SLUGS: readonly string[] = [...ALL_MODULE_KEYS, ...ENTITY_SPECIFIC_SLUGS];

const ENTITY_TYPE_SLUG_SET: ReadonlySet<string> = new Set(ENTITY_TYPE_SLUGS);

/** True if `value` is a registered module key or a declared entity slug. */
export const isEntityType = (value: string): boolean => ENTITY_TYPE_SLUG_SET.has(value);

/**
 * Zod schema for the `entityType` field across annotation / favorites / signet —
 * positive/allow-list validation at runtime (OWASP ASVS 5.1.3, AgDR-0131; Zod per
 * AgDR-0065).
 *
 * Represented in the OpenAPI contract as an OPEN `type: string`, NOT a closed
 * `enum`, per Zalando Rule 112 (AgDR-0076): `entityType` is an EVOLVING vocabulary
 * (every new module adds a slug), and a closed enum breaks generated consumers on
 * each addition — the guideline prefers extensible enums for roll-out
 * compatibility. The hard constraint is the server-side allow-list (`isEntityType`)
 * below. (A closed enum would also force UPPER_SNAKE_CASE per Zalando Rule 240,
 * conflicting with the kebab moduleKey vocabulary.)
 */
export const entityTypeSchema = z
  .string()
  .min(1)
  .refine(isEntityType, {
    message: 'Unknown entityType (not a registered module key or entity slug)',
  })
  .describe('Canonical lowercase-kebab entity slug (AgDR-LOCAL-0008 morph map)');

/** Path-param pipe enforcing the same allow-list on `GET .../:entityType/...`. */
@Injectable()
export class ParseEntityTypePipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!isEntityType(value)) {
      throw new BadRequestException(`Unknown entityType: ${value}`);
    }
    return value;
  }
}
