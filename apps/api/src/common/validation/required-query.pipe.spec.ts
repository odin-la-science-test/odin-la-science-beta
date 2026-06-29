import { BadRequestException } from '@nestjs/common';

import { RequiredQueryStringPipe } from './required-query.pipe';

describe('RequiredQueryStringPipe', () => {
  const pipe = new RequiredQueryStringPipe();

  it('passes a valid scalar query through unchanged', () => {
    expect(pipe.transform('ethanol')).toBe('ethanol');
  });

  it('rejects an absent query with 400', () => {
    expect(() => pipe.transform(undefined)).toThrow(BadRequestException);
  });

  it('rejects a blank query with 400', () => {
    expect(() => pipe.transform('   ')).toThrow(BadRequestException);
  });

  it('caps an over-long query at 400', () => {
    expect(() => pipe.transform('x'.repeat(101))).toThrow(BadRequestException);
  });

  // #469: Express parses ?query=a&query=b into ['a','b']; the pipe must not
  // call .trim() on the array (which threw a TypeError → HTTP 500).
  it('collapses a repeated (array) query param to its first entry', () => {
    expect(pipe.transform(['alpha', 'beta'])).toBe('alpha');
  });

  it('rejects an empty array (no usable value) with 400, not a 500', () => {
    expect(() => pipe.transform([])).toThrow(BadRequestException);
  });
});
