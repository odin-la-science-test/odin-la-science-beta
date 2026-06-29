import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';

/**
 * Boundary-layer required-string validation (AgDR-0065 — validate at the edge).
 *
 * Search handlers declared `@ApiQuery({ name: 'query', required: true })` but
 * applied no server-side enforcement, so an absent `query` reached
 * `query.slice(0, 100)` as `undefined` → `TypeError` → HTTP 500. This pipe
 * rejects an absent/blank required query param at the controller boundary with a
 * 400 `validation.schema` problem (the `string[]` shape `GlobalExceptionFilter`
 * flattens), matching the declared contract. It also caps the length (ASVS 5.1.3
 * positive validation — bound the input rather than let an unbounded `contains`
 * filter through).
 */
const MAX_QUERY_LENGTH = 100;

@Injectable()
export class RequiredQueryStringPipe implements PipeTransform<
  string | string[] | undefined,
  string
> {
  transform(value: string | string[] | undefined): string {
    // Express parses a repeated param (?query=a&query=b) into an array; collapse
    // to the first entry so the rest of the pipe operates on a scalar. Without
    // this, `value.trim()` on the array threw a TypeError → HTTP 500 (#469). The
    // pipe is shared by ~30 search handlers, so the array case is fixed once here.
    const scalar = Array.isArray(value) ? value[0] : value;
    if (scalar === undefined || scalar.trim() === '') {
      throw new BadRequestException([
        'query: a required query parameter must be a non-empty string',
      ]);
    }
    if (scalar.length > MAX_QUERY_LENGTH) {
      throw new BadRequestException([`query: must be at most ${MAX_QUERY_LENGTH} characters`]);
    }
    return scalar;
  }
}

export const RequiredQueryPipe = new RequiredQueryStringPipe();
