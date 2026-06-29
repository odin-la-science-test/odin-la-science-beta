import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { entityTypeSchema } from '../../module-access/entity-vocabulary';

// AgDR-0232 §1 / AgDR-LOCAL-0037 §5 — the closed, generated `linkType`
// allow-list. An edge *type* is validated by membership, not a free string —
// the same closed-world-allow-list posture (OWASP ASVS V5.1.3, AgDR-0204) the
// `entityType` slug uses. The first five are the generic relation kinds; the
// rest are the OLS lab specifics (realizing LOCAL-0011 trip-wire (h) +
// project/phylogeny lineage).
export const LINK_TYPE_SLUGS = [
  'relates-to',
  'derived-from',
  'cites',
  'parent-of',
  'duplicates',
  'notebook-entry-sop',
  'notebook-entry-oos-alert',
  'strain-phylogeny-node',
  'project-milestone-experiment',
] as const;

const LINK_TYPE_SLUG_SET: ReadonlySet<string> = new Set(LINK_TYPE_SLUGS);

/** True if `value` is a registered edge `linkType` slug. */
export const isLinkType = (value: string): boolean => LINK_TYPE_SLUG_SET.has(value);

/**
 * Zod schema for `linkType` — positive/allow-list validation (OWASP ASVS
 * V5.1.3, AgDR-0131). Represented as an OPEN `type: string` in the OpenAPI
 * contract (Zalando Rule 112 / AgDR-0076), like `entityType`: the vocabulary
 * evolves, and a closed enum breaks generated consumers on every addition. The
 * hard constraint is the server-side allow-list (`isLinkType`).
 */
export const linkTypeSchema = z
  .string()
  .min(1)
  .refine(isLinkType, {
    message: 'Unknown linkType (not a registered edge-type slug)',
  })
  .describe('Canonical lowercase-kebab edge-type slug (AgDR-LOCAL-0037 §5)');

// AgDR-0065 — Zod DTO. Both endpoints key on the canonical morph-map slug
// (AgDR-0231), validated against the shared allow-list; `linkType` is validated
// against the closed edge-type allow-list. `metadata` is optional edge payload.
export const CreateEntityLinkSchema = z.strictObject({
  sourceType: entityTypeSchema.describe('Source endpoint entity slug'),
  sourceId: z.number().int().describe('ID of the source entity'),
  targetType: entityTypeSchema.describe('Target endpoint entity slug'),
  targetId: z.number().int().describe('ID of the target entity'),
  linkType: linkTypeSchema,
  metadata: z
    .record(z.string(), z.unknown())
    .optional()
    .describe('Optional edge-specific payload (JSON object)'),
});

export class CreateEntityLinkDto extends createZodDto(CreateEntityLinkSchema) {}
