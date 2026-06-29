import { Readable } from 'node:stream';

import { BadRequestException } from '@nestjs/common';
import type { PdfDocument } from '@prisma/client';

import type { AuthUser } from '../../auth/jwt.strategy';
import * as fileDelivery from '../../common/storage/file-delivery';
import { PdfToolkitController } from './pdf-toolkit.controller';
import type { PdfToolkitService } from './pdf-toolkit.service';

jest.mock('../../common/storage/file-delivery', () => ({ sendFile: jest.fn() }));

/** A PdfDocument-shaped row (the service's return type). */
const doc = (id: number): PdfDocument => ({
  id: BigInt(id),
  name: `doc${id}`,
  storedFilename: `key-${id}.pdf`,
  size: BigInt(2048),
  pageCount: 3,
  ownerId: 7n,
  deletedAt: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-02T00:00:00Z'),
});

describe('PdfToolkitController', () => {
  let controller: PdfToolkitController;
  let service: jest.Mocked<PdfToolkitService>;
  const user = { id: '7' } as unknown as AuthUser;

  beforeEach(() => {
    service = {
      findAllByOwner: jest.fn(),
      findPagedByOwner: jest.fn(),
      findById: jest.fn(),
      openDownloadStream: jest.fn(),
      create: jest.fn(),
      merge: jest.fn(),
      split: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      formatSize: jest.fn(() => '2.0 KB'),
    };
    controller = new PdfToolkitController(service);
  });

  it('findAll maps owned docs to a { data, meta } collection', async () => {
    service.findAllByOwner.mockResolvedValue([doc(1), doc(2)]);
    const res = await controller.findAll(user);
    expect(service.findAllByOwner).toHaveBeenCalledWith(7n);
    expect(res.data).toHaveLength(2);
    expect(res.data[0]).toMatchObject({
      id: 1,
      name: 'doc1',
      pageCount: 3,
      formattedSize: '2.0 KB',
    });
  });

  it('findPaged maps the page through the service', async () => {
    service.findPagedByOwner.mockResolvedValue({ content: [doc(1)], totalElements: 1 });
    const res = await controller.findPaged(user, 0, 20);
    expect(service.findPagedByOwner).toHaveBeenCalledWith(7n, 0, 20);
    expect(res.data).toHaveLength(1);
    expect(res.meta.totalElements).toBe(1);
  });

  it('findById returns one mapped doc', async () => {
    service.findById.mockResolvedValue(doc(5));
    const res = await controller.findById(5, user);
    expect(service.findById).toHaveBeenCalledWith(5n, 7n);
    expect(res.id).toBe(5);
  });

  it('download resolves the stream and hands it to sendFile', async () => {
    const stream = Readable.from(Buffer.from('%PDF'));
    service.findById.mockResolvedValue(doc(5));
    service.openDownloadStream.mockResolvedValue(stream);
    const reply = {} as unknown as Parameters<PdfToolkitController['download']>[1];
    await controller.download(5, reply, user);
    expect(service.openDownloadStream).toHaveBeenCalledWith('key-5.pdf');
    expect(fileDelivery.sendFile).toHaveBeenCalledWith(
      reply,
      stream,
      expect.objectContaining({ filename: 'doc5.pdf', contentType: 'application/pdf' }),
    );
  });

  it('upload rejects when no file is provided', async () => {
    const noFile = undefined as unknown as Express.Multer.File;
    await expect(controller.upload(noFile, user)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('upload rejects a name longer than 255 chars', async () => {
    const file = { buffer: Buffer.from('x'), originalname: 'a.pdf', mimetype: 'application/pdf' };
    await expect(
      controller.upload(file as unknown as Express.Multer.File, user, 'x'.repeat(256)),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('upload delegates to the service with the parsed owner', async () => {
    service.create.mockResolvedValue(doc(9));
    const file = {
      buffer: Buffer.from('%PDF'),
      originalname: 'a.pdf',
      mimetype: 'application/pdf',
    };
    const res = await controller.upload(file as unknown as Express.Multer.File, user, 'My Doc');
    expect(service.create).toHaveBeenCalledWith(
      expect.objectContaining({ originalFilename: 'a.pdf', ownerId: 7n, name: 'My Doc' }),
    );
    expect(res.id).toBe(9);
  });

  it('merge delegates to the service', async () => {
    service.merge.mockResolvedValue(doc(3));
    const res = await controller.merge({ sourceIds: [1, 2] }, user);
    expect(service.merge).toHaveBeenCalledWith({ sourceIds: [1, 2] }, 7n);
    expect(res.id).toBe(3);
  });

  it('split delegates and returns a collection', async () => {
    service.split.mockResolvedValue([doc(1), doc(2)]);
    const res = await controller.split(5, {}, user);
    expect(service.split).toHaveBeenCalledWith(5n, {}, 7n);
    expect(res.data).toHaveLength(2);
  });

  it('update renames through the service', async () => {
    service.update.mockResolvedValue(doc(5));
    const res = await controller.update(5, { name: 'new' }, user);
    expect(service.update).toHaveBeenCalledWith(5n, { name: 'new' }, 7n);
    expect(res.id).toBe(5);
  });

  it('delete delegates (soft delete) to the service', async () => {
    service.delete.mockResolvedValue(undefined);
    await controller.delete(5, user);
    expect(service.delete).toHaveBeenCalledWith(5n, 7n);
  });
});
