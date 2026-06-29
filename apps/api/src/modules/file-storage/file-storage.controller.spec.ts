import { Test, type TestingModule } from '@nestjs/testing';

import { FileStorageController } from './file-storage.controller';
import { FileStorageService } from './file-storage.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

const mockFile = {
  id: BigInt(10),
  name: 'rapport.pdf',
  originalFilename: 'rapport.pdf',
  path: null,
  size: BigInt(1024),
  storedFilename: 'stored-abc.pdf',
  mimeType: 'application/pdf',
  description: null,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

async function buildController(): Promise<{
  controller: FileStorageController;
  service: jest.Mocked<FileStorageService>;
}> {
  const service: jest.Mocked<FileStorageService> = {
    findAllByOwner: jest.fn(),
    findPagedByOwner: jest.fn(),
    search: jest.fn(),
    findById: jest.fn(),
    openDownloadStream: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    restore: jest.fn(),
    formatSize: jest.fn(),
  } as any;

  const module: TestingModule = await Test.createTestingModule({
    controllers: [FileStorageController],
    providers: [{ provide: FileStorageService, useValue: service }],
  }).compile();

  return { controller: module.get(FileStorageController), service };
}

describe('FileStorageController', () => {
  let controller: FileStorageController;
  let service: jest.Mocked<FileStorageService>;

  beforeEach(async () => {
    jest.clearAllMocks();
    ({ controller, service } = await buildController());
  });

  it('findAll — returns the files of the current user', async () => {
    service.findAllByOwner.mockResolvedValue([mockFile] as any);
    service.formatSize.mockReturnValue('1 KB');

    const result = await controller.findAll(mockUser);

    expect(service.findAllByOwner).toHaveBeenCalledWith(BigInt('1'), undefined);
    expect(result.data).toHaveLength(1);
    expect(result.meta.total).toBe(1);
    expect(result.data[0]!.name).toBe('rapport.pdf');
  });

  it('findAll — filters by path if pathFilter is provided', async () => {
    service.findAllByOwner.mockResolvedValue([] as any);
    service.formatSize.mockReturnValue('0 B');

    await controller.findAll(mockUser, '/docs');

    expect(service.findAllByOwner).toHaveBeenCalledWith(BigInt('1'), '/docs');
  });

  it('findById — returns the DTO of an existing file', async () => {
    service.findById.mockResolvedValue(mockFile as any);
    service.formatSize.mockReturnValue('1 KB');

    const result = await controller.findById(10, mockUser);

    expect(service.findById).toHaveBeenCalledWith(BigInt(10), BigInt('1'));
    expect(result.id).toBe(10);
    expect(result.mimeType).toBe('application/pdf');
  });

  it('search — calls the service with the correct userId and query', async () => {
    service.search.mockResolvedValue([mockFile] as any);
    service.formatSize.mockReturnValue('1 KB');

    const result = await controller.search('pdf', mockUser);

    expect(service.search).toHaveBeenCalledWith(BigInt('1'), 'pdf');
    expect(result.data).toHaveLength(1);
    expect(result.meta.total).toBe(1);
  });

  it('delete — calls the service and returns nothing', async () => {
    service.delete.mockResolvedValue(undefined as any);

    const result = await controller.delete(10, mockUser);

    expect(service.delete).toHaveBeenCalledWith(BigInt(10), BigInt('1'));
    expect(result).toBeUndefined();
  });

  it('restore — returns the restored file', async () => {
    service.restore.mockResolvedValue(mockFile as any);
    service.formatSize.mockReturnValue('1 KB');

    const result = await controller.restore(10, mockUser);

    expect(service.restore).toHaveBeenCalledWith(BigInt(10), BigInt('1'));
    expect(result.id).toBe(10);
  });
});
