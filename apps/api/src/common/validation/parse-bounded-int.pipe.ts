import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';

/**
 * Boundary-layer numeric validation (AgDR-0065 — validate at the edge).
 *
 * Raw `@Query`/`@Param` primitives previously used `ParseIntPipe` (no bound) and
 * `DefaultValuePipe`, so a negative `page` reached Prisma as a negative `OFFSET`
 * and an out-of-range path id overflowed Postgres `int8` — both surfaced as
 * HTTP 500 `infra.unexpected` instead of a 400. This pipe rejects out-of-range
 * input at the controller boundary with a `BadRequestException` carrying a
 * `string[]` message — the exact shape `GlobalExceptionFilter` flattens to a
 * 400 `validation.schema` RFC 9457 problem (same contract as `AppValidationPipe`).
 */
export interface BoundedIntOptions {
  /** Inclusive lower bound. Defaults to `Number.MIN_SAFE_INTEGER`. */
  min?: number;
  /** Inclusive upper bound. Defaults to `Number.MAX_SAFE_INTEGER`. */
  max?: number;
  /** Value substituted when the param is absent/empty. When omitted, absent → 400. */
  defaultValue?: number;
}

@Injectable()
export class ParseBoundedIntPipe implements PipeTransform<string | undefined, number> {
  private readonly min: number;
  private readonly max: number;
  private readonly defaultValue?: number;

  constructor(options: BoundedIntOptions = {}) {
    this.min = options.min ?? Number.MIN_SAFE_INTEGER;
    this.max = options.max ?? Number.MAX_SAFE_INTEGER;
    this.defaultValue = options.defaultValue;
  }

  transform(value: string | undefined): number {
    if (value === undefined || value === '') {
      if (this.defaultValue !== undefined) return this.defaultValue;
      throw new BadRequestException(['value: required numeric parameter is missing']);
    }
    if (!/^[+-]?\d+$/.test(value)) {
      throw new BadRequestException([`value: '${value}' is not a valid integer`]);
    }
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < this.min || parsed > this.max) {
      throw new BadRequestException([
        `value: must be an integer within [${this.min}, ${this.max}]`,
      ]);
    }
    return parsed;
  }
}

/** Page index: zero-based, never negative, defaults to 0. */
export const PagePipe = new ParseBoundedIntPipe({ min: 0, defaultValue: 0 });

/** Page size: 1..200, defaults to 20 (bounds the work a single request can demand). */
export const SizePipe = new ParseBoundedIntPipe({
  min: 1,
  max: 200,
  defaultValue: 20,
});

/**
 * Numeric path id: positive, capped at `Number.MAX_SAFE_INTEGER` (below Postgres
 * `int8` max, so `BigInt(id)` can never overflow the column). Required (no default).
 */
export const IdPipe = new ParseBoundedIntPipe({
  min: 1,
  max: Number.MAX_SAFE_INTEGER,
});

/** Optional active-collection id: absent/empty/0 → 0 ("no active collection"). */
export const OptionalIdPipe = new ParseBoundedIntPipe({
  min: 0,
  max: Number.MAX_SAFE_INTEGER,
  defaultValue: 0,
});
