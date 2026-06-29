import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). Full-snapshot update:
// lastVisitDate is required-but-nullable (matches the declared `string | null`);
// entitiesByModule (@IsObject, typed Record<string,number>) -> z.record.
export const UpdateProgressSchema = z.strictObject({
  streak: z.int().min(0),
  // Must be a parseable ISO 8601 date/datetime (or null): the service feeds it to
  // `new Date(dto.lastVisitDate)`, so an unparseable string previously produced an
  // `Invalid Date` written to Postgres → 500 (#729). `isoDateString` is the shared
  // `@IsDateString()` equivalent; `.nullable()` preserves the declared `string | null`.
  lastVisitDate: isoDateString.nullable(),
  entitiesCreated: z.int().min(0),
  identificationsRun: z.int().min(0),
  entitiesByModule: z.record(z.string(), z.number()),
  modulesVisited: z.array(z.string()),
  unlockedBadges: z.array(z.string()),
});

export class UpdateProgressDto extends createZodDto(UpdateProgressSchema) {}
