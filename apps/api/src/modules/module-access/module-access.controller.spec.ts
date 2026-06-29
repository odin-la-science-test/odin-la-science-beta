import { NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { PrismaService } from '../../prisma/prisma.service';
import { ModuleAccessController } from './module-access.controller';
import { ModuleAccessService } from './module-access.service';
import {
  ALL_MODULE_KEYS,
  HUGIN_LAB_COMMON_KEYS,
  HUGIN_LAB_PROFESSIONAL_KEYS,
  SYSTEM_AND_OVERLAY_KEYS,
} from './module-catalogue';

const mockPrisma = {
  organizationMembership: { findFirst: jest.fn() },
};

async function buildController(): Promise<ModuleAccessController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [ModuleAccessController],
    providers: [ModuleAccessService, { provide: PrismaService, useValue: mockPrisma }],
  }).compile();
  return module.get(ModuleAccessController);
}

describe('ModuleAccessController', () => {
  let controller: ModuleAccessController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  describe('getAccessible', () => {
    const mockUser = (role: string) => ({ id: 1n, role, email: 'test@test.com' }) as any;

    it('returns all modules for a PRO-tier user (member of a PRO org)', async () => {
      mockPrisma.organizationMembership.findFirst.mockResolvedValue({ id: 1n });
      const result = await controller.getAccessible(mockUser('USER'));

      expect(result).toContain('bacteriology');
      expect(result).toContain('microplate');
      expect(result).toContain('budget');
    });

    it('excludes PRO lab modules for a FREE-tier registered user', async () => {
      mockPrisma.organizationMembership.findFirst.mockResolvedValue(null);
      const result = await controller.getAccessible(mockUser('USER'));

      expect(result).toContain('bacteriology');
      expect(result).not.toContain('microplate');
      expect(result).not.toContain('cell-culture');
      expect(result).not.toContain('budget');
    });

    it('returns an empty list for a GUEST', async () => {
      const result = await controller.getAccessible(mockUser('GUEST'));

      expect(result).toHaveLength(0);
    });

    it('grants non-product surfaces (system/cross-cutting/shared) to a FREE user — never gated (AgDR-LOCAL-0030)', async () => {
      mockPrisma.organizationMembership.findFirst.mockResolvedValue(null);
      const result = await controller.getAccessible(mockUser('USER'));

      expect(result).toContain('notification'); // system
      expect(result).toContain('annotation'); // cross-cutting
      expect(result).toContain('file-storage'); // shared-service
    });

    it('returns all modules for a SITE_ADMIN (always PRO, no org lookup)', async () => {
      const result = await controller.getAccessible(mockUser('SITE_ADMIN'));

      expect(result).toContain('microplate');
      expect(result).toContain('cell-culture');
      expect(result).toContain('budget');
      expect(mockPrisma.organizationMembership.findFirst).not.toHaveBeenCalled();
    });
  });

  describe('AgDR-LOCAL-0030 de-overload invariants', () => {
    it('keeps non-product keys OUT of the gating keysets (gate = products only)', () => {
      for (const k of SYSTEM_AND_OVERLAY_KEYS) {
        expect(HUGIN_LAB_COMMON_KEYS).not.toContain(k);
        expect(HUGIN_LAB_PROFESSIONAL_KEYS).not.toContain(k);
      }
    });

    it('keeps every non-product key IN the AI-egress allow-list (egress never shrunk)', () => {
      for (const k of SYSTEM_AND_OVERLAY_KEYS) {
        expect(ALL_MODULE_KEYS.has(k)).toBe(true);
      }
    });
  });

  describe('getAll', () => {
    it('returns all modules with expected properties', () => {
      const result = controller.getAll();

      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data.length).toBeGreaterThan(0);
      result.data.forEach((m) => {
        expect(m).toHaveProperty('moduleKey');
        expect(m).toHaveProperty('locked');
        expect(m).toHaveProperty('adminOnly');
        expect(m).toHaveProperty('platform');
      });
    });

    it('contains both MUNIN_ATLAS and HUGIN_LAB modules', () => {
      const result = controller.getAll();

      const platforms = new Set(result.data.map((m) => m.platform));
      expect(platforms).toContain('MUNIN_ATLAS');
      expect(platforms).toContain('HUGIN_LAB');
    });
  });

  describe('getByType', () => {
    it('returns only MUNIN_ATLAS modules', () => {
      const result = controller.getByType('MUNIN_ATLAS');

      expect(result.data.length).toBeGreaterThan(0);
      result.data.forEach((m) => expect(m.platform).toBe('MUNIN_ATLAS'));
    });

    it('returns only HUGIN_LAB modules', () => {
      const result = controller.getByType('HUGIN_LAB');

      expect(result.data.length).toBeGreaterThan(0);
      result.data.forEach((m) => expect(m.platform).toBe('HUGIN_LAB'));
    });
  });

  describe('getByKey', () => {
    it('returns the module matching an existing key', () => {
      const result = controller.getByKey('bacteriology');

      expect(result.moduleKey).toBe('bacteriology');
      expect(result.platform).toBe('MUNIN_ATLAS');
    });

    it('throws NotFoundException for an unknown key', () => {
      expect(() => controller.getByKey('module-inconnu')).toThrow(NotFoundException);
    });
  });
});
