import { Reflector } from '@nestjs/core';
import { Test, type TestingModule } from '@nestjs/testing';

import type { AuthUser } from '../../auth/jwt.strategy';
import { CacheService } from '../../common/cache/cache.service';
import type { CreateFungusDto } from './dto/create-fungus.dto';
import { MycologyController } from './mycology.controller';
import { MycologyService } from './mycology.service';

// AgDR-LOCAL-0046 Stage 1 — endpoints are org+user scoped. Tests pass a stub caller
// and org; the service is mocked so the resolver is not exercised here.
const USER: AuthUser = {
  id: 1n,
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
  sessionId: 'sess',
};
const ORG = 100n;

function makeFungus(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(1),
    species: 'Candida albicans',
    type: 'LEVURES',
    category: 'PATHOGENES',
    description: null,
    habitat: null,
    morphology: null,
    optimalTemperature: null,
    maximalTemperature: null,
    applications: null,
    metabolism: null,
    pathogenicity: null,
    cultureMedium: null,
    aerobic: null,
    dimorphic: null,
    encapsulated: null,
    melaninProducer: null,
    reproduction: null,
    toxins: null,
    allergens: null,
    secondaryMetabolites: [],
    enzymes: [],
    degradableSubstrates: [],
    hosts: [],
    apiCodes: [],
    ...overrides,
  };
}

async function buildController() {
  const mockService = {
    findAll: jest.fn(),
    search: jest.fn(),
    identifyByProfile: jest.fn(),
    identifyByApiCode: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
  };

  const module: TestingModule = await Test.createTestingModule({
    controllers: [MycologyController],
    providers: [
      { provide: MycologyService, useValue: mockService },
      {
        provide: CacheService,
        useValue: { get: jest.fn(), set: jest.fn(), del: jest.fn(), deleteByPrefix: jest.fn() },
      },
      Reflector,
    ],
  }).compile();

  return {
    controller: module.get<MycologyController>(MycologyController),
    service: mockService,
  };
}

describe('MycologyController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('returns the list of all fungi and threads the org as [org]', async () => {
      const { controller, service } = await buildController();
      const fungus = makeFungus();
      service.findAll.mockResolvedValue([fungus]);

      const result = await controller.findAll(USER, ORG);

      expect(service.findAll).toHaveBeenCalledWith([ORG], USER.id, undefined);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.id).toBe(1);
      expect(result.data[0]!.species).toBe('Candida albicans');
    });

    it('threads [] for an org-less (guest) caller — still sees the reference catalog', async () => {
      const { controller, service } = await buildController();
      service.findAll.mockResolvedValue([makeFungus()]);

      await controller.findAll(USER, null);

      expect(service.findAll).toHaveBeenCalledWith([], USER.id, undefined);
    });
  });

  describe('search', () => {
    it('returns the fungi matching the query', async () => {
      const { controller, service } = await buildController();
      service.search.mockResolvedValue([makeFungus()]);

      const result = await controller.search('candida', USER, ORG);

      expect(service.search).toHaveBeenCalledWith('candida', [ORG], USER.id);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });

    it('returns an empty array if no results', async () => {
      const { controller, service } = await buildController();
      service.search.mockResolvedValue([]);

      const result = await controller.search('zzz', USER, ORG);

      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
    });
  });

  describe('identify', () => {
    it('returns the candidates sorted by score', async () => {
      const { controller, service } = await buildController();
      const fungus = makeFungus();
      service.identifyByProfile.mockResolvedValue([{ fungus, score: 0.95 }]);

      const dto = { aerobic: true } as any;
      const result = await controller.identify(dto, USER, ORG);

      expect(service.identifyByProfile).toHaveBeenCalledWith(dto, [ORG], USER.id);
      // identify now returns flat FungusDto[] with confidenceScore set.
      expect(result.data[0]!.confidenceScore).toBe(0.95);
      expect(result.data[0]!.species).toBe('Candida albicans');
    });
  });

  describe('identifyByApiCode', () => {
    it('returns the fungi associated with the API code', async () => {
      const { controller, service } = await buildController();
      service.identifyByApiCode.mockResolvedValue([makeFungus()]);

      const result = await controller.identifyByApiCode('ABC123', USER, ORG);

      expect(service.identifyByApiCode).toHaveBeenCalledWith('ABC123', [ORG], USER.id);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });
  });

  describe('findById', () => {
    it('returns the fungus matching the ID', async () => {
      const { controller, service } = await buildController();
      service.findById.mockResolvedValue(
        makeFungus({ id: BigInt(42), species: 'Aspergillus niger' }),
      );

      const result = await controller.findById(42, USER, ORG);

      expect(service.findById).toHaveBeenCalledWith(BigInt(42), [ORG], USER.id);
      expect(result.id).toBe(42);
      expect(result.species).toBe('Aspergillus niger');
    });

    it('threads [] for an org-less caller', async () => {
      const { controller, service } = await buildController();
      service.findById.mockResolvedValue(makeFungus());

      await controller.findById(1, USER, null);

      expect(service.findById).toHaveBeenCalledWith(BigInt(1), [], USER.id);
    });
  });

  describe('create (write — org REQUIRED)', () => {
    it('keeps the org as a required bigint and delegates to the service', async () => {
      const { controller, service } = await buildController();
      service.create.mockResolvedValue(makeFungus({ source: `org:${ORG}` }));

      const dto: CreateFungusDto = { species: 'Org fungus' };
      await controller.create(dto, USER, ORG);

      expect(service.create).toHaveBeenCalledWith(dto, ORG, USER.id);
    });
  });
});
