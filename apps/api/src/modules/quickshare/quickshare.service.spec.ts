import { type AuditService } from '../../common/audit/audit.service';
import { type PrismaService } from '../../prisma/prisma.service';
import type { IncomingFile } from './quickshare.service';
import { QuickShareService } from './quickshare.service';
import { type QuickShareStorageService } from './quickshare-storage.service';

// #179 / AgDR-LOCAL-0032: QuickShare is a kind:'product' service, so it extends
// BaseCollectionService and emits an entity-grained audit row on every per-item
// mutation. SharedItem is owner-scoped (orgField override = 'ownerId'), so the
// row is org-less (organizationId null) with the acting user as the audit actor.
describe('QuickShareService — entity-grained audit (#179, AgDR-LOCAL-0032)', () => {
  const sharedItem = { create: jest.fn(), findFirst: jest.fn(), update: jest.fn() };
  const prisma = { sharedItem } as unknown as PrismaService;
  const qsStorage = {
    storeAll: jest.fn(),
    removeFiles: jest.fn(),
    removeQuietly: jest.fn(),
    openStream: jest.fn(),
  } as unknown as QuickShareStorageService;
  const audit = { record: jest.fn() };
  let service: QuickShareService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new QuickShareService(prisma, qsStorage, audit as unknown as AuditService);
  });

  it('records quickshare.create (actor=user, org-less) on createTextShare', async () => {
    sharedItem.create.mockResolvedValue({ id: 42n, files: [] });

    await service.createTextShare({ textContent: 'hello' }, 7n);

    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: 7n,
        actorType: 'user',
        action: 'quickshare.create',
        targetType: 'quickshare',
        targetId: '42',
        organizationId: null,
      }),
    );
  });

  it('records quickshare.create on createFileShare and uploads via the storage collaborator', async () => {
    (qsStorage.storeAll as jest.Mock).mockResolvedValue(['obj-1']);
    sharedItem.create.mockResolvedValue({ id: 99n, files: [] });
    const files: IncomingFile[] = [
      { buffer: Buffer.from('x'), originalFilename: 'a.txt', contentType: 'text/plain' },
    ];

    await service.createFileShare(7n, 'T', undefined, undefined, undefined, files);

    expect(qsStorage.storeAll).toHaveBeenCalledTimes(1);
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'quickshare.create',
        targetType: 'quickshare',
        targetId: '99',
      }),
    );
  });

  it('records quickshare.delete and reclaims the objects on delete', async () => {
    sharedItem.findFirst.mockResolvedValue({
      id: 9n,
      ownerId: 7n,
      files: [{ storedFilename: 'o' }],
    });
    sharedItem.update.mockResolvedValue({});

    await service.delete(9n, 7n);

    expect(qsStorage.removeFiles).toHaveBeenCalledWith([{ storedFilename: 'o' }]);
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: 7n,
        actorType: 'user',
        action: 'quickshare.delete',
        targetType: 'quickshare',
        targetId: '9',
        organizationId: null,
      }),
    );
  });
});
