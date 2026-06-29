import { z } from 'zod';

// Faithful Zod equivalent of class-validator's `@IsDateString()` (validator.js
// `isISO8601`, permissive): accepts ISO 8601 date-only, naive datetime, and
// offset/Z datetimes; rejects garbage and empty strings. Shared across migrated
// module DTOs (AgDR-0065) so the date contract stays consistent.
export const isoDateString = z
  .union([z.iso.datetime({ offset: true }), z.iso.datetime({ local: true }), z.iso.date()])
  .describe('ISO 8601 date or datetime');

// `tags` wire-format: accepted as a string[] OR a string, normalised to a single
// comma-joined string capped at 500 chars (the VarChar(500) storage column).
// One authoritative representation of the rule shared by every tagged DTO
// (sop / reference / archive — AgDR-0080, AgDR-0154 DRY). Call sites add
// `.optional()` / `.describe()` as needed.
export const commaJoinedTags = z.preprocess(
  (v) => (Array.isArray(v) ? v.join(',') : v),
  z.string().max(500),
);
