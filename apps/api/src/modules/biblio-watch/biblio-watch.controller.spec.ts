import { Test, type TestingModule } from '@nestjs/testing';

import type { AuthUser } from '../../auth/jwt.strategy';
import { BiblioWatchController } from './biblio-watch.controller';
import { BiblioWatchService } from './biblio-watch.service';
import type { CreateWatchAlertDto } from './dto/create-watch-alert.dto';

const mockUser: AuthUser = {
  id: 1n,
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
  sessionId: 'sess',
};

// The caller's active org passed by @CurrentOrgOptional (AgDR-LOCAL-0023); the
// controller normalises it into the `orgIds` list the service consumes.
const ORG = 10n;

function makeAlert(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(1),
    name: 'Veille mycologie',
    keywords: ['champignon', 'mycose'],
    sources: ['PubMed'],
    frequency: 'WEEKLY',
    lastRunAt: null,
    collectionId: null,
    ownerId: BigInt(1),
    deletedAt: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  };
}

async function buildController() {
  const mockService = {
    findPaged: jest.fn(),
    searchPaged: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    restore: jest.fn(),
  };

  const module: TestingModule = await Test.createTestingModule({
    controllers: [BiblioWatchController],
    providers: [{ provide: BiblioWatchService, useValue: mockService }],
  }).compile();

  return {
    controller: module.get<BiblioWatchController>(BiblioWatchController),
    service: mockService,
  };
}

describe('BiblioWatchController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('returns the paginated list of alerts for the user', async () => {
      const { controller, service } = await buildController();
      service.findPaged.mockResolvedValue({
        content: [makeAlert()],
        totalElements: 1,
      });

      const result = await controller.findAll(mockUser, 0, 20, ORG);

      expect(service.findPaged).toHaveBeenCalledWith(BigInt('1'), [ORG], 0, 20);
      expect(result.meta.totalElements).toBe(1);
      expect(result.data[0]!.name).toBe('Veille mycologie');
    });
  });

  describe('search', () => {
    it('searches for alerts and returns matching results', async () => {
      const { controller, service } = await buildController();
      service.searchPaged.mockResolvedValue({
        content: [makeAlert({ name: 'Veille bacterio' })],
        totalElements: 1,
      });

      const result = await controller.search(mockUser, 'bacterio', 0, 20, ORG);

      expect(service.searchPaged).toHaveBeenCalledWith(BigInt('1'), [ORG], 'bacterio', 0, 20);
      expect(result.data[0]!.name).toBe('Veille bacterio');
    });
  });

  describe('findById', () => {
    it('returns the alert matching the ID', async () => {
      const { controller, service } = await buildController();
      service.findById.mockResolvedValue(makeAlert({ id: BigInt(5), name: 'Veille virologie' }));

      const result = await controller.findById(5, mockUser, ORG);

      expect(service.findById).toHaveBeenCalledWith(BigInt(5), BigInt('1'), [ORG]);
      expect(result.id).toBe(5);
      expect(result.name).toBe('Veille virologie');
    });
  });

  describe('create', () => {
    it('creates a watch alert and returns the created DTO', async () => {
      const { controller, service } = await buildController();
      service.create.mockResolvedValue(makeAlert({ name: 'Nouvelle veille' }));
      const dto: CreateWatchAlertDto = {
        name: 'Nouvelle veille',
        keywords: ['test'],
        sources: ['PubMed'],
        frequency: 'DAILY',
      };

      const result = await controller.create(dto, mockUser, ORG);

      expect(service.create).toHaveBeenCalledWith(dto, BigInt('1'), [ORG]);
      expect(result.name).toBe('Nouvelle veille');
    });
  });

  describe('delete', () => {
    it('calls the delete service with the correct identifiers', async () => {
      const { controller, service } = await buildController();
      service.delete.mockResolvedValue(undefined);

      await controller.delete(3, mockUser, ORG);

      expect(service.delete).toHaveBeenCalledWith(BigInt(3), BigInt('1'), [ORG]);
    });
  });

  describe('restore', () => {
    it('restores a deleted alert and returns the restored DTO', async () => {
      const { controller, service } = await buildController();
      service.restore.mockResolvedValue(makeAlert({ id: BigInt(4), deletedAt: null }));

      const result = await controller.restore(4, mockUser);

      expect(service.restore).toHaveBeenCalledWith(BigInt(4), BigInt('1'));
      expect(result.deletedAt).toBeNull();
    });
  });
});
