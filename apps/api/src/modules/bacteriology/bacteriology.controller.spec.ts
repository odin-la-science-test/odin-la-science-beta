import { Test, type TestingModule } from '@nestjs/testing';
import type { Bacterium } from '@prisma/client';

import type { AuthUser } from '../../auth/jwt.strategy';
import { CacheService } from '../../common/cache/cache.service';
import { BacteriologyController } from './bacteriology.controller';
import { BacteriologyService } from './bacteriology.service';
import type { CreateBacteriumDto } from './dto/create-bacterium.dto';
import type { IdentifyBacteriumDto } from './dto/identify-bacterium.dto';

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

const mockBacterium: Bacterium = {
  id: 1n,
  species: 'Staphylococcus aureus',
  strain: 'ATCC 29213',
  gram: 'POSITIVE',
  morpho: 'COCCI',
  genomeSize: 2.8,
  mlst: 'ST8',
  pathogenicity: 'OPPORTUNISTIC',
  habitat: 'skin',
  maldiProfile: null,
  catalase: true,
  oxydase: false,
  coagulase: true,
  lactose: false,
  indole: false,
  mannitol: true,
  mobilite: false,
  hemolyse: 'BETA',
  plasmids: [],
  snpSignature: [],
  resistanceGenes: [],
  virulenceFactors: [],
  apiCodes: [],
  source: 'curated',
  organizationId: null,
  collectionId: null,
  deletedAt: null,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

const mockBacteriologyService = {
  findAll: jest.fn(),
  search: jest.fn(),
  identifyByProfile: jest.fn(),
  identifyByApiCode: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
};

async function buildController(): Promise<BacteriologyController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [BacteriologyController],
    providers: [
      { provide: BacteriologyService, useValue: mockBacteriologyService },
      {
        provide: CacheService,
        useValue: { get: jest.fn(), set: jest.fn(), del: jest.fn(), deleteByPrefix: jest.fn() },
      },
    ],
  }).compile();
  return module.get(BacteriologyController);
}

describe('BacteriologyController', () => {
  let controller: BacteriologyController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  it('findAll returns the list of all bacteria and threads the org as [org]', async () => {
    mockBacteriologyService.findAll.mockResolvedValue([mockBacterium]);
    const result = await controller.findAll(USER, ORG);
    expect(mockBacteriologyService.findAll).toHaveBeenCalledWith([ORG], USER.id, undefined);
    expect(result.data).toHaveLength(1);
    expect(result.meta.total).toBe(1);
    expect(result.data[0]!.id).toBe(Number(mockBacterium.id));
    expect(result.data[0]!.species).toBe(mockBacterium.species);
  });

  it('findAll for an org-less (guest) caller threads [] (still sees the reference catalog)', async () => {
    mockBacteriologyService.findAll.mockResolvedValue([mockBacterium]);
    await controller.findAll(USER, null);
    expect(mockBacteriologyService.findAll).toHaveBeenCalledWith([], USER.id, undefined);
  });

  it('search returns bacteria matching the query', async () => {
    mockBacteriologyService.search.mockResolvedValue([mockBacterium]);
    const result = await controller.search('staph', USER, ORG);
    expect(mockBacteriologyService.search).toHaveBeenCalledWith('staph', [ORG], USER.id);
    expect(result.data).toHaveLength(1);
    expect(result.meta.total).toBe(1);
    expect(result.data[0]!.species).toBe(mockBacterium.species);
  });

  it('identify returns results sorted by descending score', async () => {
    const identifyResults = [
      { bacterium: mockBacterium, score: 0.95 },
      {
        bacterium: { ...mockBacterium, id: 2n, species: 'E. coli' },
        score: 0.42,
      },
    ];
    mockBacteriologyService.identifyByProfile.mockResolvedValue(identifyResults);
    const dto: IdentifyBacteriumDto = {
      catalase: true,
      oxydase: false,
      coagulase: true,
    };
    const result = await controller.identify(dto, USER, ORG);
    expect(mockBacteriologyService.identifyByProfile).toHaveBeenCalledWith(dto, [ORG], USER.id);
    expect(result.data).toHaveLength(2);
    expect(result.meta.total).toBe(2);
    // identify now returns flat BacteriumDto[] with confidenceScore set.
    expect(result.data[0]!.confidenceScore).toBe(0.95);
    expect(result.data[0]!.species).toBe(mockBacterium.species);
  });

  it('identifyByApiCode returns bacteria matching the API code', async () => {
    mockBacteriologyService.identifyByApiCode.mockResolvedValue([mockBacterium]);
    const result = await controller.identifyByApiCode('6714552', USER, ORG);
    expect(mockBacteriologyService.identifyByApiCode).toHaveBeenCalledWith(
      '6714552',
      [ORG],
      USER.id,
    );
    expect(result.data).toHaveLength(1);
    expect(result.meta.total).toBe(1);
    expect(result.data[0]!.species).toBe(mockBacterium.species);
  });

  it('findById returns a BacteriumDto for the given ID', async () => {
    mockBacteriologyService.findById.mockResolvedValue(mockBacterium);
    const result = await controller.findById(1, USER, ORG);
    expect(mockBacteriologyService.findById).toHaveBeenCalledWith(BigInt(1), [ORG], USER.id);
    expect(result.id).toBe(1);
    expect(result.gram).toBe(mockBacterium.gram);
    expect(result.catalase).toBe(mockBacterium.catalase);
  });

  it('findById for an org-less caller threads []', async () => {
    mockBacteriologyService.findById.mockResolvedValue(mockBacterium);
    await controller.findById(1, USER, null);
    expect(mockBacteriologyService.findById).toHaveBeenCalledWith(BigInt(1), [], USER.id);
  });

  it('create keeps the org REQUIRED (bigint) — writes are not org-optional', async () => {
    const created = { ...mockBacterium, source: `org:${ORG}` };
    mockBacteriologyService.create.mockResolvedValue(created);
    const dto: CreateBacteriumDto = { species: 'Org bacterium' };
    await controller.create(dto, USER, ORG);
    expect(mockBacteriologyService.create).toHaveBeenCalledWith(dto, ORG, USER.id);
  });

  it('toDto correctly maps all bacterium fields', async () => {
    mockBacteriologyService.findAll.mockResolvedValue([mockBacterium]);
    const dto = (await controller.findAll(USER, ORG)).data[0]!;
    expect(dto.id).toBe(Number(mockBacterium.id));
    expect(dto.species).toBe(mockBacterium.species);
    expect(dto.strain).toBe(mockBacterium.strain);
    expect(dto.gram).toBe(mockBacterium.gram);
    expect(dto.morpho).toBe(mockBacterium.morpho);
    expect(dto.coagulase).toBe(mockBacterium.coagulase);
    expect(dto.apiCodes).toEqual([]);
  });
});
