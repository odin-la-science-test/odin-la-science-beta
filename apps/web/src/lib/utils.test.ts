import { cn, exportToCSV } from './utils';

vi.mock('@/lib/logger', () => ({
  logger: { warn: vi.fn() },
}));

describe('cn', () => {
  it('merges class names', () => {
    expect(cn('foo', 'bar')).toBe('foo bar');
  });

  it('handles conditional classes', () => {
    const isHidden = false;
    expect(cn('base', isHidden && 'hidden', 'visible')).toBe('base visible');
  });

  it('merges Tailwind conflicts (last wins)', () => {
    expect(cn('p-4', 'p-2')).toBe('p-2');
  });

  it('merges complex Tailwind conflicts', () => {
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500');
  });

  it('handles undefined and null', () => {
    expect(cn('foo', undefined, null, 'bar')).toBe('foo bar');
  });

  it('handles empty string', () => {
    expect(cn('foo', '', 'bar')).toBe('foo bar');
  });

  it('returns empty string for no inputs', () => {
    expect(cn()).toBe('');
  });
});

describe('exportToCSV — formula injection (CWE-1236, collection-export path)', () => {
  let createObjectURLSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.spyOn(document, 'createElement').mockReturnValue({
      click: vi.fn(),
      set href(_: string) {},
      set download(_: string) {},
    } as unknown as HTMLElement);
    createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  it('neutralises a leading "=" value so a spreadsheet treats it as text', async () => {
    const data = [{ name: '=HYPERLINK("http://evil","x")' }];
    exportToCSV(data, 'contacts', [{ key: 'name', header: 'Name' }]);

    const blob = createObjectURLSpy.mock.calls[0]![0] as Blob;
    const text = await blob.text();
    // The payload contains a comma, so it is also quoted — the ' must sit inside.
    expect(text).toContain('"\'=HYPERLINK');
    expect(text).not.toMatch(/(^|\n)=HYPERLINK/);
  });
});
