import { BadRequestException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { QuickShareController } from './quickshare.controller';
import { QuickShareService } from './quickshare.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

const mockEntry = {
  id: BigInt(5),
  shareCode: 'abc123',
  title: 'Mon partage',
  type: 'TEXT',
  textContent: 'Contenu texte',
  downloadCount: 0,
  maxDownloads: null,
  expiresAt: null,
  recipientEmail: null,
  ownerId: BigInt(1),
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  files: [],
} as any;

async function buildController(): Promise<{
  controller: QuickShareController;
  service: jest.Mocked<QuickShareService>;
}> {
  const service: jest.Mocked<QuickShareService> = {
    findAllByOwner: jest.fn(),
    findPagedByOwner: jest.fn(),
    search: jest.fn(),
    searchPaged: jest.fn(),
    findByShareCode: jest.fn(),
    viewByShareCode: jest.fn(),
    findFileByShareCodeAndId: jest.fn(),
    findById: jest.fn(),
    createTextShare: jest.fn(),
    createFileShare: jest.fn(),
    delete: jest.fn(),
    openFileStream: jest.fn(),
    purgeExpired: jest.fn(),
  } as any;

  const module: TestingModule = await Test.createTestingModule({
    controllers: [QuickShareController],
    providers: [{ provide: QuickShareService, useValue: service }],
  }).compile();

  return { controller: module.get(QuickShareController), service };
}

describe('QuickShareController', () => {
  let controller: QuickShareController;
  let service: jest.Mocked<QuickShareService>;

  beforeEach(async () => {
    jest.clearAllMocks();
    ({ controller, service } = await buildController());
  });

  it('findAll — returns all shares belonging to the user', async () => {
    service.findAllByOwner.mockResolvedValue([mockEntry]);

    const result = await controller.findAll(mockUser);

    expect(service.findAllByOwner).toHaveBeenCalledWith(BigInt('1'));
    expect(result.data).toHaveLength(1);
    expect(result.meta.total).toBe(1);
    expect(result.data[0]!.shareCode).toBe('abc123');
  });

  it('findById — returns a share belonging to the user', async () => {
    service.findById.mockResolvedValue(mockEntry);

    const result = await controller.findById(5, mockUser);

    expect(service.findById).toHaveBeenCalledWith(BigInt(5), BigInt('1'));
    expect(result.id).toBe(5);
    expect(result.type).toBe('TEXT');
  });

  it('findByShareCode — returns the public share with ownerId masked', async () => {
    service.findByShareCode.mockResolvedValue(mockEntry);

    const result = await controller.findByShareCode('abc123');

    expect(service.findByShareCode).toHaveBeenCalledWith('abc123');
    expect(result.ownerId).toBe(0);
    expect(result.recipientEmail).toBeNull();
  });

  it('viewByShareCode — masks owner PII on the public view route (#454 regression)', async () => {
    // A share carrying real PII: the public, unauthenticated POST d/:code/view
    // must mask it exactly like the GET sibling, never leak ownerId/recipient.
    const leakyEntry = {
      ...mockEntry,
      ownerId: BigInt(2),
      recipientEmail: 'victim-pii@example.com',
    };
    service.viewByShareCode.mockResolvedValue(leakyEntry);
    const reply = { send: jest.fn() } as any;

    await controller.viewByShareCode('abc123', reply);

    expect(service.viewByShareCode).toHaveBeenCalledWith('abc123');
    expect(reply.send).toHaveBeenCalledTimes(1);
    const sent = reply.send.mock.calls[0]![0];
    expect(sent.ownerId).toBe(0);
    expect(sent.recipientEmail).toBeNull();
  });

  it("search — searches among the user's shares", async () => {
    service.search.mockResolvedValue([mockEntry]);

    const result = await controller.search('contenu', mockUser);

    expect(service.search).toHaveBeenCalledWith(BigInt('1'), 'contenu');
    expect(result.data).toHaveLength(1);
    expect(result.meta.total).toBe(1);
  });

  it('delete — deletes a share and returns void', async () => {
    service.delete.mockResolvedValue(undefined as any);

    const result = await controller.delete(5, mockUser);

    expect(service.delete).toHaveBeenCalledWith(BigInt(5), BigInt('1'));
    expect(result).toBeUndefined();
  });

  it('createTextShare — creates a text share via validated DTO', async () => {
    service.createTextShare.mockResolvedValue(mockEntry);

    const dto = { title: 'Mon partage', textContent: 'Contenu texte' } as any;

    const result = await controller.createTextShare(dto, mockUser);

    expect(service.createTextShare).toHaveBeenCalledWith(dto, BigInt('1'));
    expect(result.shareCode).toBe('abc123');
  });

  // #732 — on a non-multipart / empty request, AnyFilesInterceptor leaves
  // `uploadedFiles` undefined (not []), so the controller hit `undefined.map(...)`
  // → TypeError → HTTP 500 before any storage call. It must be a 400 instead.
  it('createFileShare — rejects an undefined files array with 400, not a 500 (#732)', async () => {
    await expect(controller.createFileShare(undefined, {}, mockUser)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(service.createFileShare).not.toHaveBeenCalled();
  });

  it('createFileShare — rejects an empty files array with 400 (#732)', async () => {
    await expect(controller.createFileShare([], {}, mockUser)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(service.createFileShare).not.toHaveBeenCalled();
  });
});
