import { BadRequestException } from '@nestjs/common';

import { IdPipe, PagePipe, ParseBoundedIntPipe, SizePipe } from './parse-bounded-int.pipe';
import { RequiredQueryPipe } from './required-query.pipe';

describe('ParseBoundedIntPipe', () => {
  it('parses a valid integer', () => {
    expect(new ParseBoundedIntPipe().transform('42')).toBe(42);
  });

  it('rejects non-numeric input with 400 (not 500)', () => {
    expect(() => new ParseBoundedIntPipe().transform('abc')).toThrow(BadRequestException);
  });

  it('rejects values outside the safe-integer range', () => {
    expect(() => new ParseBoundedIntPipe().transform('99999999999999999999')).toThrow(
      BadRequestException,
    );
  });

  it('substitutes the default when absent, else throws', () => {
    expect(new ParseBoundedIntPipe({ defaultValue: 7 }).transform(undefined)).toBe(7);
    expect(() => new ParseBoundedIntPipe().transform(undefined)).toThrow(BadRequestException);
  });
});

describe('PagePipe (negative page → 400, never a Postgres negative OFFSET)', () => {
  it('defaults absent page to 0', () => {
    expect(PagePipe.transform(undefined)).toBe(0);
  });
  it('rejects a negative page index', () => {
    expect(() => PagePipe.transform('-1')).toThrow(BadRequestException);
    expect(() => PagePipe.transform('-5')).toThrow(BadRequestException);
  });
});

describe('SizePipe', () => {
  it('defaults absent size to 20 and bounds the maximum', () => {
    expect(SizePipe.transform(undefined)).toBe(20);
    expect(() => SizePipe.transform('0')).toThrow(BadRequestException);
    expect(() => SizePipe.transform('5000')).toThrow(BadRequestException);
  });
});

describe('IdPipe (out-of-range path id → 400, never an int8 overflow)', () => {
  it('accepts a normal id', () => {
    expect(IdPipe.transform('123')).toBe(123);
  });
  it('rejects a long all-digit id beyond the safe range', () => {
    expect(() => IdPipe.transform('99999999999999999999')).toThrow(BadRequestException);
  });
  it('rejects a non-positive id', () => {
    expect(() => IdPipe.transform('0')).toThrow(BadRequestException);
  });
});

describe('RequiredQueryPipe (missing required query → 400, never .slice on undefined)', () => {
  it('returns the value when present', () => {
    expect(RequiredQueryPipe.transform('term')).toBe('term');
  });
  it('rejects absent or blank values', () => {
    expect(() => RequiredQueryPipe.transform(undefined)).toThrow(BadRequestException);
    expect(() => RequiredQueryPipe.transform('   ')).toThrow(BadRequestException);
  });
});
