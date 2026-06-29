import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';

import { isoDateString } from './zod-helpers';

/**
 * Boundary-layer optional ISO-date validation (AgDR-0065 — validate at the edge).
 *
 * Date-range query handlers (`from`/`to`) previously fed the raw param to
 * `new Date(value)` and passed the result on to Prisma. An unparseable string
 * (`?from=not-a-date`) became an `Invalid Date`, which either threw downstream or
 * produced a malformed query — surfacing as HTTP 500 `infra.unexpected` rather
 * than a 400 (#735, inspection audit-review/export/pdf/c2pa). This pipe parses an
 * absent param to `undefined` and rejects a present-but-unparseable param at the
 * controller boundary with a 400 `validation.schema` problem (the `string[]` shape
 * `GlobalExceptionFilter` flattens), matching the declared `ISO date-time` contract.
 *
 * Validation reuses the shared `isoDateString` zod schema (the `@IsDateString()`
 * equivalent) so the accepted date grammar stays identical to every migrated DTO.
 */
@Injectable()
export class ParseOptionalIsoDatePipe implements PipeTransform<
  string | string[] | undefined,
  Date | undefined
> {
  constructor(private readonly paramName = 'date') {}

  transform(value: string | string[] | undefined): Date | undefined {
    // Express collapses a repeated param (?from=a&from=b) into an array; take the
    // first entry so the rest operates on a scalar (mirrors RequiredQueryStringPipe).
    const scalar = Array.isArray(value) ? value[0] : value;
    if (scalar === undefined || scalar === '') return undefined;
    if (!isoDateString.safeParse(scalar).success) {
      throw new BadRequestException([
        `${this.paramName}: must be a valid ISO 8601 date or date-time`,
      ]);
    }
    return new Date(scalar);
  }
}

/** Pre-built instances for the canonical `from`/`to` range params. */
export const FromDatePipe = new ParseOptionalIsoDatePipe('from');
export const ToDatePipe = new ParseOptionalIsoDatePipe('to');
