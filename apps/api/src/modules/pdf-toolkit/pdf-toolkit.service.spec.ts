import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PDFDocument } from 'pdf-lib';

import { PdfToolkitService } from './pdf-toolkit.service';

/** Build a valid N-page PDF buffer (real pdf-lib output, so the magic-byte gate passes). */
async function makePdf(pages: number): Promise<Buffer> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i += 1) {
    doc.addPage([200, 200]);
  }
  return Buffer.from(await doc.save());
}

describe('PdfToolkitService', () => {
  let service: PdfToolkitService;
  let rows: { id: bigint; ownerId: bigint; storedFilename: string; deletedAt: Date | null }[];
  let store: Map<string, Buffer>;
  let nextId: bigint;

  beforeEach(() => {
    rows = [];
    store = new Map();
    nextId = 1n;

    const prisma = {
      pdfDocument: {
        create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
          const row = {
            id: nextId,
            ...data,
            deletedAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          nextId += 1n;
          rows.push(row as never);
          return row;
        }),
        findFirst: jest.fn(({ where }: { where: { id: bigint; ownerId: bigint } }) =>
          rows.find(
            (r) => r.id === where.id && r.ownerId === where.ownerId && r.deletedAt === null,
          ),
        ),
        findMany: jest.fn(() => rows),
        count: jest.fn(() => rows.length),
        update: jest.fn(
          ({ where, data }: { where: { id: bigint }; data: Record<string, unknown> }) => {
            const row = rows.find((r) => r.id === where.id);
            Object.assign(row as object, data);
            return row;
          },
        ),
      },
      $transaction: jest.fn((ops: unknown[]) => Promise.all(ops)),
    };

    const storage = {
      store: jest.fn((_bucket: string, key: string, data: Buffer) => {
        store.set(key, data);
      }),
      load: jest.fn((_bucket: string, key: string) => store.get(key)),
      loadStream: jest.fn(),
      remove: jest.fn(),
      removeMany: jest.fn(),
      exists: jest.fn(),
      presignedUrl: jest.fn(),
    };

    service = new PdfToolkitService(prisma as never, storage);
  });

  const upload = (buffer: Buffer, originalFilename: string, ownerId: bigint): Promise<unknown> =>
    service.create({ buffer, originalFilename, mimeType: 'application/pdf', ownerId });

  it('uploads a valid PDF and records its page count', async () => {
    const doc = (await upload(await makePdf(3), 'report.pdf', 7n)) as {
      pageCount: number;
      name: string;
    };
    expect(doc.pageCount).toBe(3);
    expect(doc.name).toBe('report');
  });

  it('rejects a non-PDF upload', async () => {
    await expect(upload(Buffer.from('definitely not a pdf'), 'x.pdf', 7n)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('merges two owned PDFs into one with summed pages', async () => {
    const a = (await upload(await makePdf(2), 'a.pdf', 7n)) as { id: bigint };
    const b = (await upload(await makePdf(3), 'b.pdf', 7n)) as { id: bigint };
    const merged = await service.merge({ sourceIds: [Number(a.id), Number(b.id)] }, 7n);
    expect(merged.pageCount).toBe(5);
  });

  it('splits a PDF by explicit ranges', async () => {
    const src = (await upload(await makePdf(4), 'doc.pdf', 7n)) as { id: bigint };
    const parts = await service.split(
      src.id,
      {
        ranges: [
          { start: 1, end: 2 },
          { start: 3, end: 4 },
        ],
      },
      7n,
    );
    expect(parts).toHaveLength(2);
    expect(parts.map((p) => p.pageCount)).toEqual([2, 2]);
  });

  it('splits per page when no ranges are given', async () => {
    const src = (await upload(await makePdf(3), 'doc.pdf', 7n)) as { id: bigint };
    const parts = await service.split(src.id, {}, 7n);
    expect(parts).toHaveLength(3);
    expect(parts.every((p) => p.pageCount === 1)).toBe(true);
  });

  it('rejects a split range beyond the page count', async () => {
    const src = (await upload(await makePdf(2), 'doc.pdf', 7n)) as { id: bigint };
    await expect(
      service.split(src.id, { ranges: [{ start: 1, end: 5 }] }, 7n),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('throws NotFound for a document owned by someone else', async () => {
    await upload(await makePdf(1), 'mine.pdf', 7n);
    await expect(service.findById(1n, 999n)).rejects.toBeInstanceOf(NotFoundException);
  });

  it("lists all of an owner's documents", async () => {
    await upload(await makePdf(1), 'a.pdf', 7n);
    await upload(await makePdf(1), 'b.pdf', 7n);
    expect(await service.findAllByOwner(7n)).toHaveLength(2);
  });

  it('returns a page with its total count', async () => {
    await upload(await makePdf(1), 'a.pdf', 7n);
    const { content, totalElements } = await service.findPagedByOwner(7n, 0, 20);
    expect(content).toHaveLength(1);
    expect(totalElements).toBe(1);
  });

  it('opens a download stream for a stored file', async () => {
    const doc = (await upload(await makePdf(1), 'd.pdf', 7n)) as { storedFilename: string };
    await expect(service.openDownloadStream(doc.storedFilename)).resolves.toBeUndefined();
  });

  it('renames a document', async () => {
    const doc = (await upload(await makePdf(1), 'old.pdf', 7n)) as { id: bigint };
    const renamed = (await service.update(doc.id, { name: 'new name' }, 7n)) as { name: string };
    expect(renamed.name).toBe('new name');
  });

  it('treats an update with no name as a no-op', async () => {
    const doc = (await upload(await makePdf(1), 'keep.pdf', 7n)) as { id: bigint };
    const same = (await service.update(doc.id, {}, 7n)) as { name: string };
    expect(same.name).toBe('keep');
  });

  it('soft-deletes a document so it is no longer found', async () => {
    const doc = (await upload(await makePdf(1), 'gone.pdf', 7n)) as { id: bigint };
    await service.delete(doc.id, 7n);
    await expect(service.findById(doc.id, 7n)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('formats sizes in human units', () => {
    expect(service.formatSize(500n)).toBe('500 B');
    expect(service.formatSize(2048n)).toBe('2.0 KB');
    expect(service.formatSize(5n * 1024n * 1024n)).toBe('5.0 MB');
    expect(service.formatSize(3n * 1024n * 1024n * 1024n)).toBe('3.0 GB');
  });
});
