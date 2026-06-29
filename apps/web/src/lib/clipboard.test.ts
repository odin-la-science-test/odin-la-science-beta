import { clipboard } from './clipboard';

vi.mock('@/lib/logger', () => ({
  logger: { warn: vi.fn() },
}));

function mockNavigatorClipboard(overrides: Partial<Clipboard>) {
  Object.defineProperty(navigator, 'clipboard', {
    value: overrides,
    writable: true,
    configurable: true,
  });
}

describe('clipboard.copy', () => {
  it('returns true on success', async () => {
    mockNavigatorClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });

    const result = await clipboard.copy('hello');
    expect(result).toBe(true);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('hello');
  });

  it('returns false on failure', async () => {
    mockNavigatorClipboard({ writeText: vi.fn().mockRejectedValue(new Error('denied')) });

    const result = await clipboard.copy('hello');
    expect(result).toBe(false);
  });
});

describe('clipboard.copyRich', () => {
  it('returns true on success', async () => {
    const writeMock = vi.fn().mockResolvedValue(undefined);
    mockNavigatorClipboard({ write: writeMock, writeText: vi.fn() });

    const result = await clipboard.copyRich('<b>bold</b>', 'bold');
    expect(result).toBe(true);
    expect(writeMock).toHaveBeenCalled();
  });

  it('falls back to plain text on failure', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    mockNavigatorClipboard({
      write: vi.fn().mockRejectedValue(new Error('not supported')),
      writeText: writeTextMock,
    });

    const result = await clipboard.copyRich('<b>bold</b>', 'bold');
    expect(result).toBe(true);
    expect(writeTextMock).toHaveBeenCalledWith('bold');
  });
});
