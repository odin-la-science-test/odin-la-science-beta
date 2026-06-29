import { Test, type TestingModule } from '@nestjs/testing';

import { CaslAbilityFactory } from '../../auth/casl/casl-ability.factory';
import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { OrganizationController } from './organization.controller';
import { OrganizationService } from './organization.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

function makeOrg(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(1),
    name: 'Labo Bactériologie',
    description: null,
    type: 'INSTITUT',
    website: null,
    createdById: BigInt(1),
    createdByName: 'Test User',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    seatsTotal: 10,
    seatsUsed: 3,
    memberCount: 3,
    tier: 'FREE',
    discount: 'STANDARD',
    paidUntil: null,
    ...overrides,
  };
}

async function buildController() {
  const mockService = {
    findAll: jest.fn(),
    findAllForUser: jest.fn(),
    assertMembership: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    provision: jest.fn(),
    update: jest.fn(),
    updateSeats: jest.fn(),
    getMembers: jest.fn(),
    addMember: jest.fn(),
    removeMember: jest.fn(),
    getSupervisions: jest.fn(),
    createSupervision: jest.fn(),
    deleteSupervision: jest.fn(),
  };

  const module: TestingModule = await Test.createTestingModule({
    controllers: [OrganizationController],
    providers: [{ provide: OrganizationService, useValue: mockService }, CaslAbilityFactory],
  })
    .overrideGuard(RequiresProTierGuard)
    .useValue({ canActivate: () => true })
    .compile();

  return {
    controller: module.get<OrganizationController>(OrganizationController),
    service: mockService,
  };
}

describe('OrganizationController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it("returns the user's organizations as DTOs", async () => {
      const { controller, service } = await buildController();
      service.findAllForUser.mockResolvedValue([makeOrg()]);

      const result = await controller.findAll(mockUser);

      expect(service.findAllForUser).toHaveBeenCalledWith(BigInt('1'));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.name).toBe('Labo Bactériologie');
      expect(result.data[0]!.seatsTotal).toBe(10);
      expect(result.data[0]!.seatsUsed).toBe(3);
    });
  });

  describe('findById', () => {
    it('returns the organization matching the ID (after membership check)', async () => {
      const { controller, service } = await buildController();
      service.assertMembership.mockResolvedValue(undefined);
      service.findById.mockResolvedValue(makeOrg({ id: BigInt(7), name: 'Labo Mycologie' }));

      const result = await controller.findById(7, mockUser);

      expect(service.assertMembership).toHaveBeenCalledWith(BigInt(7), BigInt('1'));
      expect(service.findById).toHaveBeenCalledWith(BigInt(7));
      expect(result.id).toBe(7);
      expect(result.name).toBe('Labo Mycologie');
    });

    // Regression (#69): toDto previously dropped these two required DTO fields,
    // so responses carried `undefined` for them (a silent contract breach hidden
    // by the `!` definite-assignment on the DTO class).
    it('maps the required createdByName and memberCount fields into the DTO', async () => {
      const { controller, service } = await buildController();
      service.assertMembership.mockResolvedValue(undefined);
      service.findById.mockResolvedValue(makeOrg({ createdByName: 'Alice Owner', memberCount: 7 }));

      const result = await controller.findById(1, mockUser);

      expect(result.createdByName).toBe('Alice Owner');
      expect(result.memberCount).toBe(7);
    });
  });

  describe('create', () => {
    it('creates an organization and returns the created DTO', async () => {
      const { controller, service } = await buildController();
      service.create.mockResolvedValue(makeOrg({ name: 'Nouvelle org' }));
      const dto = { name: 'Nouvelle org', type: 'LABORATORY' } as any;

      const result = await controller.create(dto, mockUser);

      expect(service.create).toHaveBeenCalledWith(dto, BigInt('1'));
      expect(result.name).toBe('Nouvelle org');
    });
  });

  describe('provision', () => {
    it('provisions tier/discount/paidUntil (SITE_ADMIN) and maps them into the DTO (#479)', async () => {
      const { controller, service } = await buildController();
      const paid = new Date('2030-01-01');
      service.provision.mockResolvedValue(
        makeOrg({ tier: 'PRO', discount: 'EDUCATION', paidUntil: paid }),
      );
      const dto = {
        tier: 'PRO',
        discount: 'EDUCATION',
        paidUntil: '2030-01-01T00:00:00.000Z',
      } as any;

      const result = await controller.provision(5, dto, mockUser);

      expect(service.provision).toHaveBeenCalledWith(BigInt(5), dto, BigInt('1'));
      expect(result.tier).toBe('PRO');
      expect(result.discount).toBe('EDUCATION');
      expect(result.paidUntil).toEqual(paid);
    });
  });

  describe('update', () => {
    it('updates an organization and returns the updated DTO', async () => {
      const { controller, service } = await buildController();
      service.update.mockResolvedValue(makeOrg({ name: 'Org modifiee' }));
      const dto = { name: 'Org modifiee' } as any;

      const result = await controller.update(1, dto, mockUser);

      expect(service.update).toHaveBeenCalledWith(BigInt(1), dto, BigInt('1'));
      expect(result.name).toBe('Org modifiee');
    });
  });

  describe('getMembers', () => {
    it('returns the organization members for an authenticated member (BigInt serialized as Number)', async () => {
      const { controller, service } = await buildController();
      const rawMember = {
        id: BigInt(5),
        organizationId: BigInt(1),
        userId: BigInt(2),
        role: 'MEMBER',
        status: 'ACTIVE',
        joinedAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };
      service.assertMembership.mockResolvedValue(undefined);
      service.getMembers.mockResolvedValue([rawMember]);

      const result = await controller.getMembers(1, mockUser);

      expect(service.getMembers).toHaveBeenCalledWith(BigInt(1), BigInt('1'));
      expect(result.data).toEqual([
        {
          id: 5,
          organizationId: 1,
          userId: 2,
          role: 'MEMBER',
          status: 'ACTIVE',
          joinedAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
        },
      ]);
      expect(result.meta.total).toBe(1);
    });
  });

  describe('removeMember', () => {
    it('removes a member from the organization', async () => {
      const { controller, service } = await buildController();
      service.removeMember.mockResolvedValue(undefined);

      await controller.removeMember(1, 2, mockUser);

      expect(service.removeMember).toHaveBeenCalledWith(BigInt(1), BigInt(2), BigInt('1'));
    });
  });
});
