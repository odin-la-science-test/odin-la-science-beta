import { Controller, Get, NotFoundException, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { type AccessTier } from '../../auth/access-tier';
import { CurrentUser } from '../../auth/current-user.decorator';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { AppModuleDto, MODULE_TYPES } from './dto/app-module.dto';
import { ModuleAccessService } from './module-access.service';
import {
  HUGIN_LAB_COMMON_KEYS,
  HUGIN_LAB_PROFESSIONAL_KEYS,
  MUNIN_ATLAS_KEYS,
  SYSTEM_AND_OVERLAY_KEYS,
} from './module-catalogue';

const ALL_MODULES: AppModuleDto[] = [
  ...MUNIN_ATLAS_KEYS.map<AppModuleDto>((moduleKey) => ({
    moduleKey,
    price: null,
    locked: false,
    adminOnly: false,
    platform: 'MUNIN_ATLAS',
  })),
  ...HUGIN_LAB_COMMON_KEYS.map<AppModuleDto>((moduleKey) => ({
    moduleKey,
    price: null,
    locked: false,
    adminOnly: false,
    platform: 'HUGIN_LAB',
  })),
  ...HUGIN_LAB_PROFESSIONAL_KEYS.map<AppModuleDto>((moduleKey) => ({
    moduleKey,
    price: null,
    locked: false,
    adminOnly: false,
    platform: 'HUGIN_LAB',
  })),
  // Non-gated system / cross-cutting / shared-service surfaces (AgDR-LOCAL-0030):
  // present in the catalogue (PRO access + getAll + egress + parity) but never
  // tier-gated — granted to every authenticated user via getAccessibleModuleKeys.
  ...SYSTEM_AND_OVERLAY_KEYS.map<AppModuleDto>((moduleKey) => ({
    moduleKey,
    price: null,
    locked: false,
    adminOnly: false,
    platform: 'HUGIN_LAB',
  })),
];

// AgDR-LOCAL-0007 + AgDR-LOCAL-0030: access is tier-driven (Organization.tier),
// not role-driven. GUEST → none (per-module guestAccess handled on the frontend).
// FREE → Atlas + Lab-common PRODUCTS + all non-gated system/cross-cutting/shared
// surfaces (never gated); PRO → all modules incl. PRO lab tools. The de-overload
// keeps the *net accessible set* identical to before — only the gating keysets
// are narrowed to products, with non-products granted unconditionally.
function getAccessibleModuleKeys(role: string, tier: AccessTier): string[] {
  const common = [...MUNIN_ATLAS_KEYS, ...HUGIN_LAB_COMMON_KEYS, ...SYSTEM_AND_OVERLAY_KEYS];
  if (role === 'GUEST') return [];
  if (tier === 'PRO') return ALL_MODULES.map((m) => m.moduleKey);
  return common;
}

@ApiTags('ModuleAccess')
@ApiBearerAuth()
@Controller('modules')
@UseGuards(JwtAuthGuard)
export class ModuleAccessController {
  constructor(private readonly moduleAccessService: ModuleAccessService) {}

  @Get('accessible')
  @ApiOperation({
    summary: 'List accessible modules for the current user',
  })
  @ApiResponse({ status: 200, type: [String] })
  async getAccessible(@CurrentUser() user: AuthUser): Promise<string[]> {
    const tier = await this.moduleAccessService.getEffectiveAccessTier(user);
    return getAccessibleModuleKeys(user.role, tier);
  }

  @Get()
  @ApiOperation({ summary: 'Get all modules from the catalogue' })
  @ApiCollectionResponse(AppModuleDto)
  getAll(): Collection<AppModuleDto> {
    return toCollection(ALL_MODULES);
  }

  @Get('type/:type')
  @ApiOperation({
    summary: 'Get modules by type (MUNIN_ATLAS or HUGIN_LAB)',
  })
  @ApiParam({ name: 'type', enum: MODULE_TYPES })
  @ApiCollectionResponse(AppModuleDto)
  getByType(@Param('type') type: string): Collection<AppModuleDto> {
    return toCollection(ALL_MODULES.filter((m) => m.platform === type));
  }

  @Get(':key')
  @ApiOperation({ summary: 'Get a module by its key' })
  @ApiResponse({ status: 200, type: AppModuleDto })
  getByKey(@Param('key') key: string): AppModuleDto {
    const found = ALL_MODULES.find((m) => m.moduleKey === key);
    if (!found) {
      throw new NotFoundException(`Module '${key}' not found`);
    }
    return found;
  }
}
