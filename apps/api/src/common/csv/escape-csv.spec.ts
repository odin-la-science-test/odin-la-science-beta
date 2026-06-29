import { escapeCsvCell } from './escape-csv';

describe('escapeCsvCell', () => {
  it('passes plain values through unchanged', () => {
    expect(escapeCsvCell('hello')).toBe('hello');
    expect(escapeCsvCell('')).toBe('');
  });

  it('quotes values containing comma, quote or newline (RFC 4180)', () => {
    expect(escapeCsvCell('a,b')).toBe('"a,b"');
    expect(escapeCsvCell('a"b')).toBe('"a""b"');
    expect(escapeCsvCell('a\nb')).toBe('"a\nb"');
  });

  it('neutralises spreadsheet formula injection (OWASP)', () => {
    expect(escapeCsvCell('=HYPERLINK("http://evil")')).toBe('"\'=HYPERLINK(""http://evil"")"');
    expect(escapeCsvCell('+1+2')).toBe("'+1+2");
    expect(escapeCsvCell('-2+3')).toBe("'-2+3");
    expect(escapeCsvCell('@SUM(A1)')).toBe("'@SUM(A1)");
    // Tab is a formula trigger but not a CSV delimiter → prefixed, not quoted.
    expect(escapeCsvCell('\tcmd')).toBe("'\tcmd");
  });

  it('only prefixes when the trigger is the FIRST character', () => {
    expect(escapeCsvCell('a=b')).toBe('a=b');
    expect(escapeCsvCell('a-b')).toBe('a-b');
  });
});
