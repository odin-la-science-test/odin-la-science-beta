import type { Readable } from 'node:stream';

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { PdfDocument, Prisma } from '@prisma/client';
import { PDFDocument } from 'pdf-lib';

import { StorageBucket } from '../../common/storage/bucket';
import { PDF_DOCUMENT_POLICY } from '../../common/storage/file-policies';
import { FileStoragePort } from '../../common/storage/file-storage.port';
import { validateFile } from '../../common/storage/file-validation';
import { generateObjectKey } from '../../common/storage/object-key';
import { PrismaService } from '../../prisma/prisma.service';
import { MergePdfDto } from './dto/merge-pdf.dto';
import { SplitPdfDto } from './dto/split-pdf.dto';
import { UpdatePdfDocumentDto } from './dto/update-pdf-document.dto';

/**
 * `pdf-toolkit` module service — owns the `ols-pdf` document library and the
 * v1 manipulation ops (merge + split) via pdf-lib (AgDR-LOCAL-0047). Also the
 * dual SHARED-SERVICE entry point: it is exported so other modules can invoke
 * PDF ops without duplicating the engine.
 */
@Injectable()
export class PdfToolkitService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: FileStoragePort,
  ) {}

  async findAllByOwner(ownerId: bigint): Promise<PdfDocument[]> {
    return this.prisma.pdfDocument.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPagedByOwner(
    ownerId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: PdfDocument[]; totalElements: number }> {
    const where: Prisma.PdfDocumentWhereInput = { ownerId, deletedAt: null };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.pdfDocument.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.pdfDocument.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, ownerId: bigint): Promise<PdfDocument> {
    const doc = await this.prisma.pdfDocument.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (!doc) {
      throw new NotFoundException(`PDF document ${id} not found`);
    }
    return doc;
  }

  async openDownloadStream(storedFilename: string): Promise<Readable> {
    return this.storage.loadStream(StorageBucket.Pdf, storedFilename);
  }

  /** Upload a new PDF document into the owner's library. */
  async create(input: {
    buffer: Buffer;
    originalFilename: string;
    mimeType: string | null;
    ownerId: bigint;
    name?: string;
  }): Promise<PdfDocument> {
    const { buffer, originalFilename, mimeType, ownerId, name } = input;
    validateFile(
      {
        originalname: originalFilename,
        mimetype: mimeType ?? 'application/octet-stream',
        size: buffer.length,
        buffer,
      },
      PDF_DOCUMENT_POLICY,
    );
    const pageCount = (await this.loadPdf(buffer)).getPageCount();
    return this.persist(buffer, name ?? this.stripExt(originalFilename), pageCount, ownerId);
  }

  /** Merge several owned PDFs (in the given order) into one new document. */
  async merge(dto: MergePdfDto, ownerId: bigint): Promise<PdfDocument> {
    const sources = await Promise.all(
      dto.sourceIds.map((id) => this.findById(BigInt(id), ownerId)),
    );
    const out = await PDFDocument.create();
    for (const source of sources) {
      const bytes = await this.storage.load(StorageBucket.Pdf, source.storedFilename);
      const src = await this.loadPdf(bytes);
      const pages = await out.copyPages(src, src.getPageIndices());
      for (const page of pages) {
        out.addPage(page);
      }
    }
    const merged = await out.save();
    return this.persist(Buffer.from(merged), dto.name ?? 'merged', out.getPageCount(), ownerId);
  }

  /**
   * Split an owned PDF into new documents. With explicit ranges, each range
   * (1-based, inclusive) becomes one document; without ranges, every page
   * becomes its own single-page document.
   */
  async split(id: bigint, dto: SplitPdfDto, ownerId: bigint): Promise<PdfDocument[]> {
    const source = await this.findById(id, ownerId);
    const bytes = await this.storage.load(StorageBucket.Pdf, source.storedFilename);
    const src = await this.loadPdf(bytes);
    const total = src.getPageCount();

    const ranges: { start: number; end: number; name?: string }[] =
      dto.ranges ?? Array.from({ length: total }, (_, i) => ({ start: i + 1, end: i + 1 }));
    for (const range of ranges) {
      if (range.start > range.end) {
        throw new BadRequestException(`Invalid range: start ${range.start} > end ${range.end}`);
      }
      if (range.end > total) {
        throw new BadRequestException(`Range end ${range.end} exceeds the page count (${total})`);
      }
    }

    const baseName = this.stripExt(source.name);
    const results: PdfDocument[] = [];
    for (const range of ranges) {
      const out = await PDFDocument.create();
      const indices = Array.from(
        { length: range.end - range.start + 1 },
        (_, k) => range.start - 1 + k,
      );
      const pages = await out.copyPages(src, indices);
      for (const page of pages) {
        out.addPage(page);
      }
      const partBytes = await out.save();
      const label = range.start === range.end ? `p${range.start}` : `p${range.start}-${range.end}`;
      const name = range.name ?? `${baseName} (${label})`;
      results.push(await this.persist(Buffer.from(partBytes), name, out.getPageCount(), ownerId));
    }
    return results;
  }

  async update(id: bigint, dto: UpdatePdfDocumentDto, ownerId: bigint): Promise<PdfDocument> {
    await this.findById(id, ownerId);
    return this.prisma.pdfDocument.update({
      where: { id },
      data: dto.name !== undefined ? { name: dto.name } : {},
    });
  }

  async delete(id: bigint, ownerId: bigint): Promise<void> {
    await this.findById(id, ownerId);
    await this.prisma.pdfDocument.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  formatSize(bytes: bigint): string {
    const n = Number(bytes);
    if (n < 1024) {
      return `${n} B`;
    }
    const units = ['KB', 'MB', 'GB'];
    let value = n / 1024;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
      value /= 1024;
      unit += 1;
    }
    return `${value.toFixed(1)} ${units[unit]}`;
  }

  private async persist(
    buffer: Buffer,
    name: string,
    pageCount: number,
    ownerId: bigint,
  ): Promise<PdfDocument> {
    const cleanName = this.stripExt(name).slice(0, 255) || 'document';
    const storedFilename = generateObjectKey(`${cleanName}.pdf`);
    await this.storage.store(StorageBucket.Pdf, storedFilename, buffer, 'application/pdf');
    return this.prisma.pdfDocument.create({
      data: {
        name: cleanName,
        storedFilename,
        size: BigInt(buffer.length),
        pageCount,
        ownerId,
      },
    });
  }

  private async loadPdf(buffer: Buffer): Promise<PDFDocument> {
    try {
      return await PDFDocument.load(buffer);
    } catch {
      throw new BadRequestException('The file is not a valid, unencrypted PDF');
    }
  }

  private stripExt(name: string): string {
    return name.replace(/\.pdf$/i, '').trim();
  }
}
