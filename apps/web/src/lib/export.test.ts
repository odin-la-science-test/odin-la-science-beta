import { exportToCsv, exportToJson, neutralizeCSVFormula } from './export';

vi.mock('@/lib/logger', () => ({
  logger: { warn: vi.fn() },
}));

describe('exportToCsv', () => {
  let clickSpy: ReturnType<typeof vi.fn>;
  let createElementSpy: ReturnType<typeof vi.spyOn>;
  let createObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let revokeObjectURLSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    clickSpy = vi.fn();
    createElementSpy = vi.spyOn(document, 'createElement');
    createElementSpy.mockReturnValue({
      click: clickSpy,
      set href(_: string) {},
      set download(_: string) {},
    });
    createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  it('creates a CSV file and triggers download', () => {
    const data = [
      { name: 'Alice', age: 30 },
      { name: 'Bob', age: 25 },
    ];

    exportToCsv(data, 'users');

    expect(createElementSpy).toHaveBeenCalledWith('a');
    expect(clickSpy).toHaveBeenCalled();
    expect(createObjectURLSpy).toHaveBeenCalled();
    expect(revokeObjectURLSpy).toHaveBeenCalled();
  });

  it('does nothing for empty data', () => {
    exportToCsv([], 'empty');
    expect(createElementSpy).not.toHaveBeenCalled();
  });

  it('neutralises a formula-injection payload in the exported CSV (CWE-1236)', async () => {
    const data = [{ note: "=cmd|'/c calc'!A1" }];
    exportToCsv(data, 'notes');
    const blob = createObjectURLSpy.mock.calls[0]![0] as Blob;
    const text = await blob.text();
    // The dangerous cell is prefixed with ' so a spreadsheet treats it as text…
    expect(text).toContain("'=cmd");
    // …and no row begins with a raw formula trigger.
    expect(text).not.toMatch(/(^|\n)=cmd/);
  });

  it('appends .csv extension if missing', () => {
    const data = [{ a: 1 }];
    let downloadAttr = '';
    createElementSpy.mockReturnValue({
      click: clickSpy,
      set href(_: string) {},
      set download(v: string) {
        downloadAttr = v;
      },
      get download() {
        return downloadAttr;
      },
    });

    exportToCsv(data, 'test');
    expect(downloadAttr).toBe('test.csv');
  });

  it('does not double .csv extension', () => {
    const data = [{ a: 1 }];
    let downloadAttr = '';
    createElementSpy.mockReturnValue({
      click: clickSpy,
      set href(_: string) {},
      set download(v: string) {
        downloadAttr = v;
      },
      get download() {
        return downloadAttr;
      },
    });

    exportToCsv(data, 'test.csv');
    expect(downloadAttr).toBe('test.csv');
  });
});

describe('neutralizeCSVFormula (CSV injection defence, CWE-1236)', () => {
  it.each(['=', '+', '-', '@', '\t', '\r'])(
    'prefixes a value starting with %j with a single quote',
    (trigger) => {
      const payload = `${trigger}HYPERLINK("http://evil","x")`;
      expect(neutralizeCSVFormula(payload)).toBe(`'${payload}`);
    },
  );

  it('leaves benign values (and the empty string) untouched', () => {
    expect(neutralizeCSVFormula('Alice')).toBe('Alice');
    expect(neutralizeCSVFormula('note: 5pH')).toBe('note: 5pH');
    expect(neutralizeCSVFormula('123')).toBe('123');
    expect(neutralizeCSVFormula('')).toBe('');
  });
});

describe('exportToJson', () => {
  let clickSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    clickSpy = vi.fn();
    const createElementSpy: ReturnType<typeof vi.spyOn> = vi.spyOn(document, 'createElement');
    createElementSpy.mockReturnValue({
      click: clickSpy,
      set href(_: string) {},
      set download(_: string) {},
    });
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  it('creates a JSON file and triggers download', () => {
    exportToJson([{ id: 1 }], 'data');
    expect(clickSpy).toHaveBeenCalled();
  });
});
