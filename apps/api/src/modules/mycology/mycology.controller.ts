import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { CurrentOrg, CurrentOrgOptional, toOrgIds } from '../../auth/current-org.decorator';
import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { CacheService } from '../../common/cache/cache.service';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { isRecord } from '../../common/type-guards';
import { IdPipe, OptionalIdPipe } from '../../common/validation/parse-bounded-int.pipe';
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { CreateFungusDto } from './dto/create-fungus.dto';
import { FungusApiCodeDto, FungusDto } from './dto/fungus.dto';
import { IdentifyFungusDto } from './dto/identify-fungus.dto';
import { UpdateFungusDto } from './dto/update-fungus.dto';
import { MycologyService } from './mycology.service';

type FungusModel = Awaited<ReturnType<MycologyService['findById']>>;

// AgDR-0092 — cache-aside for the fungi list. The list is now org+user scoped (it
// unions the caller org's forked rows with the read-widened reference catalog), so the
// key MUST be per-(org,user): a global key would serve one org's list — incl. its
// private contributed rows — to every other org (cross-tenant leak). The 1h TTL is a
// safety net; create/update/delete invalidate the caller's key eagerly.
// AgDR-LOCAL-0046 Stage 1: reads are org-OPTIONAL (guestAccess:'read'), so an org-less
// caller derives a stable `org:none` segment — still correct, an org-less reader sees
// only the system catalog (identical across callers) plus their own memberships.
const FUNGI_LIST_TTL_MS = 60 * 60 * 1000; // 1 hour
function fungiListCacheKey(
  organizationId: bigint | null,
  userId: bigint,
  collectionId?: bigint | null,
): string {
  return `fungi-list:org:${organizationId ?? 'none'}:user:${userId}:col:${collectionId ?? 'all'}`;
}

// Every write must purge ALL per-collection list entries for the (org,user) — the
// list cache key carries a `:col:<id>` segment, so deleting only the `:col:all`
// key would leave the active-collection-scoped variants stale. This is the shared
// prefix of those keys; `cache.deleteByPrefix` SCAN+UNLINKs the whole family.
function fungiListCachePrefix(organizationId: bigint | null, userId: bigint): string {
  return `fungi-list:org:${organizationId ?? 'none'}:user:${userId}:`;
}

@ApiTags('Mycology')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('fungi')
export class MycologyController {
  constructor(
    private readonly mycologyService: MycologyService,
    private readonly cache: CacheService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all fungi' })
  @ApiQuery({ name: 'collectionId', required: false, type: Number })
  @ApiCollectionResponse(FungusDto)
  async findAll(
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
    @Query('collectionId', OptionalIdPipe) collectionId: number,
  ): Promise<Collection<FungusDto>> {
    const colId = collectionId > 0 ? BigInt(collectionId) : undefined;
    const key = fungiListCacheKey(org, user.id, colId);
    const cached = await this.cache.get<Collection<FungusDto>>(key);
    // Only trust a well-formed collection — a stale entry from a previous cache
    // shape (e.g. a `{ value: [...] }` wrapper) must be ignored and recomputed,
    // else the client receives `data: undefined` and the list view hangs.
    if (cached && Array.isArray((cached as { data?: unknown }).data)) return cached;
    const fungi = await this.mycologyService.findAll(toOrgIds(org), user.id, colId);
    const result = toCollection(fungi.map((f) => this.toDto(f)));
    await this.cache.set(key, result, FUNGI_LIST_TTL_MS);
    return result;
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search fungi by species' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(FungusDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Collection<FungusDto>> {
    const fungi = await this.mycologyService.search(query, toOrgIds(org), user.id);
    return toCollection(fungi.map((f) => this.toDto(f)));
  }

  @Post('identify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Identify a fungus by profile' })
  @ApiCollectionResponse(FungusDto)
  async identify(
    @Body() dto: IdentifyFungusDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Collection<FungusDto>> {
    const results = await this.mycologyService.identifyByProfile(dto, toOrgIds(org), user.id);
    return toCollection(
      results.map((r) => {
        const fungus = this.toDto(r.fungus);
        fungus.confidenceScore = r.score;
        return fungus;
      }),
    );
  }

  @Get('identify/api/:code')
  @ApiOperation({ summary: 'Identify by API code' })
  @ApiParam({ name: 'code', type: String })
  @ApiCollectionResponse(FungusDto)
  async identifyByApiCode(
    @Param('code') code: string,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Collection<FungusDto>> {
    const fungi = await this.mycologyService.identifyByApiCode(code, toOrgIds(org), user.id);
    return toCollection(fungi.map((f) => this.toDto(f)));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a fungus by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: FungusDto })
  @ApiResponse({ status: 404, description: 'Fungus not found' })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<FungusDto> {
    const fungus = await this.mycologyService.findById(BigInt(id), toOrgIds(org), user.id);
    return this.toDto(fungus);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post()
  @Throttle({ 'user-post': { limit: 100, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Create a fungus (org contribution)' })
  @ApiResponse({ status: 201, type: FungusDto })
  async create(
    @Body() dto: CreateFungusDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() org: bigint,
  ): Promise<FungusDto> {
    const fungus = await this.mycologyService.create(dto, org, user.id);
    await this.cache.deleteByPrefix(fungiListCachePrefix(org, user.id));
    return this.toDto(fungus);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Put(':id')
  @Throttle({ 'user-post': { limit: 100, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Update a fungus (PUT)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: FungusDto })
  @ApiResponse({ status: 404, description: 'Fungus not found' })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateFungusDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() org: bigint,
  ): Promise<FungusDto> {
    const fungus = await this.mycologyService.update(BigInt(id), dto, org, user.id);
    await this.cache.deleteByPrefix(fungiListCachePrefix(org, user.id));
    return this.toDto(fungus);
  }

  // @Put and @Patch must live on SEPARATE handlers — stacking both decorators on one
  // method only registers the last-applied route. Both delegate to update().
  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id')
  @Throttle({ 'user-post': { limit: 100, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Update a fungus (PATCH)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: FungusDto })
  @ApiResponse({ status: 404, description: 'Fungus not found' })
  async patch(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateFungusDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() org: bigint,
  ): Promise<FungusDto> {
    return this.update(id, dto, user, org);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a fungus (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'Fungus not found' })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() org: bigint,
  ): Promise<void> {
    await this.mycologyService.delete(BigInt(id), org, user.id);
    await this.cache.deleteByPrefix(fungiListCachePrefix(org, user.id));
  }

  private toDto(f: FungusModel): FungusDto {
    const dto = new FungusDto();
    dto.id = Number(f.id);
    dto.species = f.species;
    dto.type = f.type;
    dto.category = f.category;
    dto.description = f.description;
    dto.habitat = f.habitat;
    dto.morphology = f.morphology;
    dto.optimalTemperature = f.optimalTemperature;
    dto.maximalTemperature = f.maximalTemperature;
    dto.applications = f.applications;
    dto.metabolism = f.metabolism;
    dto.pathogenicity = f.pathogenicity;
    dto.cultureMedium = f.cultureMedium;
    dto.aerobic = f.aerobic;
    dto.dimorphic = f.dimorphic;
    dto.encapsulated = f.encapsulated;
    dto.melaninProducer = f.melaninProducer;
    dto.reproduction = f.reproduction;
    dto.toxins = f.toxins;
    dto.allergens = f.allergens;
    dto.secondaryMetabolites = f.secondaryMetabolites;
    dto.enzymes = f.enzymes;
    dto.degradableSubstrates = f.degradableSubstrates;
    dto.hosts = f.hosts;
    dto.apiCodes = Array.isArray(f.apiCodes)
      ? f.apiCodes.flatMap((item) => {
          if (!isRecord(item)) return [];
          const ac = new FungusApiCodeDto();
          ac.gallery = typeof item.gallery === 'string' ? item.gallery : '';
          ac.code = typeof item.code === 'string' ? item.code : '';
          return [ac];
        })
      : [];
    return dto;
  }
}
