import { BadRequestException } from '@nestjs/common';

import { ParseOptionalIsoDatePipe } from './parse-optional-iso-date.pipe';

describe('ParseOptionalIsoDatePipe', () => {
  const pipe = new ParseOptionalIsoDatePipe('from');

  it('returns undefined for an absent param', () => {
    expect(pipe.transform(undefined)).toBeUndefined();
  });

  it('returns undefined for an empty-string param', () => {
    expect(pipe.transform('')).toBeUndefined();
  });

  it('parses a valid ISO date-only into a Date', () => {
    const result = pipe.transform('2026-05-22');
    expect(result).toBeInstanceOf(Date);
    expect(result?.toISOString()).toBe('2026-05-22T00:00:00.000Z');
  });

  it('parses a valid ISO datetime with offset into a Date', () => {
    const result = pipe.transform('2026-05-22T10:30:00Z');
    expect(result).toBeInstanceOf(Date);
    expect(result?.getTime()).toBe(Date.parse('2026-05-22T10:30:00Z'));
  });

  // #735 — an unparseable from/to previously reached `new Date(value)` → Invalid
  // Date → HTTP 500. The pipe must reject it at the boundary with a 400.
  it('rejects an unparseable date with 400 (#735)', () => {
    expect(() => pipe.transform('not-a-date')).toThrow(BadRequestException);
  });

  it('rejects a malformed near-date with 400', () => {
    expect(() => pipe.transform('2026-13-99')).toThrow(BadRequestException);
  });

  it('collapses a repeated (array) param to its first entry', () => {
    const result = pipe.transform(['2026-05-22', '2026-06-01']);
    expect(result?.toISOString()).toBe('2026-05-22T00:00:00.000Z');
  });
});
