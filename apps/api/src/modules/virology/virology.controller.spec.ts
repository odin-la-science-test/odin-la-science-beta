import { Test, type TestingModule } from '@nestjs/testing';

import type { AuthUser } from '../../auth/jwt.strategy';
import { CacheService } from '../../common/cache/cache.service';
import type { CreateViralStrainDto } from './dto/create-viral-strain.dto';
import type { UpdateViralStrainDto } from './dto/update-viral-strain.dto';
import { VirologyController } from './virology.controller';
import { type ViralStrainWithTaxon, VirologyService } from './virology.service';

// AgDR-LOCAL-0046 Stage 1 — reads are org-OPTIONAL (guestAccess:'read'). Tests assert the
// controller threads `toOrgIds(org)` to the service: `[ORG]` for an org caller, `[]` for an
// org-less (guest) caller. The service is mocked so the resolver is not exercised here.
const USER: AuthUser = {
  id: 1n,
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
  sessionId: 'sess',
};
const ORG = 100n;

const mockStrain: ViralStrainWithTaxon = {
  id: 1n,
  source: 'virodb',
  externalId: 'NC_045512',
  name: 'SARS-CoV-2 Wuhan-Hu-1',
  taxonId: 10n,
  vector: null,
  segmentCount: null,
  hostRange: ['Homo sapiens'],
  genbankAccessions: ['NC_045512'],
  pdbStructureIds: [],
  uniprotAccessions: [],
  organizationId: null,
  collectionId: null,
  deletedAt: null,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  taxon: {
    id: 10n,
    scientificName: 'Severe acute respiratory syndrome-related coronavirus',
    rank: 'SPECIES',
    genomeComposition: 'SS_RNA_POSITIVE',
    realm: 'Riboviria',
    subrealm: null,
    kingdom: 'Orthornavirae',
    subkingdom: null,
    phylum: 'Pisuviricota',
    subphylum: null,
    class: 'Pisoniviricetes',
    subclass: null,
    order: 'Nidovirales',
    suborder: null,
    family: 'Coronaviridae',
    subfamily: null,
    genus: 'Betacoronavirus',
    subgenus: null,
    species: 'SARS-CoV-2',
  },
};

const mockVirologyService = {
  findAll: jest.fn(),
  search: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

async function buildController(): Promise<VirologyController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [VirologyController],
    providers: [
      { provide: VirologyService, useValue: mockVirologyService },
      {
        provide: CacheService,
        useValue: { get: jest.fn(), set: jest.fn(), del: jest.fn(), deleteByPrefix: jest.fn() },
      },
    ],
  }).compile();
  return module.get(VirologyController);
}

describe('VirologyController', () => {
  let controller: VirologyController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  it('findAll returns the list and threads the org as [org]', async () => {
    mockVirologyService.findAll.mockResolvedValue([mockStrain]);
    const result = await controller.findAll(USER, ORG);
    expect(mockVirologyService.findAll).toHaveBeenCalledWith([ORG], USER.id, undefined);
    expect(result.data).toHaveLength(1);
    expect(result.data[0]!.id).toBe(Number(mockStrain.id));
    expect(result.data[0]!.strainName).toBe(mockStrain.name);
    expect(result.data[0]!.scientificName).toBe(mockStrain.taxon.scientificName);
  });

  it('findAll for an org-less (guest) caller threads [] (still sees the reference catalog)', async () => {
    mockVirologyService.findAll.mockResolvedValue([mockStrain]);
    const result = await controller.findAll(USER, null);
    expect(mockVirologyService.findAll).toHaveBeenCalledWith([], USER.id, undefined);
    expect(result.data).toHaveLength(1);
  });

  it('search threads the org and returns matches', async () => {
    mockVirologyService.search.mockResolvedValue([mockStrain]);
    const result = await controller.search('wuhan', USER, ORG);
    expect(mockVirologyService.search).toHaveBeenCalledWith('wuhan', [ORG], USER.id);
    expect(result.data[0]!.strainName).toBe(mockStrain.name);
  });

  it('search for an org-less caller threads []', async () => {
    mockVirologyService.search.mockResolvedValue([]);
    await controller.search('zzz', USER, null);
    expect(mockVirologyService.search).toHaveBeenCalledWith('zzz', [], USER.id);
  });

  it('findById threads the org and maps the DTO', async () => {
    mockVirologyService.findById.mockResolvedValue(mockStrain);
    const result = await controller.findById(1, USER, ORG);
    expect(mockVirologyService.findById).toHaveBeenCalledWith(BigInt(1), [ORG], USER.id);
    expect(result.id).toBe(1);
    expect(result.family).toBe(mockStrain.taxon.family);
  });

  it('findById for an org-less caller threads []', async () => {
    mockVirologyService.findById.mockResolvedValue(mockStrain);
    await controller.findById(1, USER, null);
    expect(mockVirologyService.findById).toHaveBeenCalledWith(BigInt(1), [], USER.id);
  });

  it('create keeps the org REQUIRED (bigint) and delegates to the service', async () => {
    const orgRow: ViralStrainWithTaxon = {
      ...mockStrain,
      name: 'Org strain',
      source: `org:${ORG}`,
    };
    mockVirologyService.create.mockResolvedValue(orgRow);
    const dto: CreateViralStrainDto = {
      externalId: 'X1',
      name: 'Org strain',
      taxonId: 10,
    };
    const result = await controller.create(dto, USER, ORG);
    expect(mockVirologyService.create).toHaveBeenCalledWith(dto, ORG, USER.id);
    expect(result.strainName).toBe('Org strain');
  });

  it('update keeps the org REQUIRED (bigint) and delegates to the service', async () => {
    const orgRow: ViralStrainWithTaxon = { ...mockStrain, source: `org:${ORG}` };
    mockVirologyService.update.mockResolvedValue(orgRow);
    const dto: UpdateViralStrainDto = { name: 'Edited' };
    await controller.update(1, dto, USER, ORG);
    expect(mockVirologyService.update).toHaveBeenCalledWith(BigInt(1), dto, ORG, USER.id);
  });

  it('delete keeps the org REQUIRED (bigint) and delegates to the service', async () => {
    mockVirologyService.delete.mockResolvedValue(undefined);
    await controller.delete(1, USER, ORG);
    expect(mockVirologyService.delete).toHaveBeenCalledWith(BigInt(1), ORG, USER.id);
  });

  it('toDto maps the taxon rank chain onto the flat strain DTO', async () => {
    mockVirologyService.findAll.mockResolvedValue([mockStrain]);
    const dto = (await controller.findAll(USER, ORG)).data[0]!;
    expect(dto.externalId).toBe(mockStrain.externalId);
    expect(dto.rank).toBe(mockStrain.taxon.rank);
    expect(dto.genomeComposition).toBe(mockStrain.taxon.genomeComposition);
    expect(dto.realm).toBe(mockStrain.taxon.realm);
    expect(dto.genus).toBe(mockStrain.taxon.genus);
    expect(dto.hostRange).toEqual(mockStrain.hostRange);
  });
});
