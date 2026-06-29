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
import { IdPipe, OptionalIdPipe } from '../../common/validation/parse-bounded-int.pipe';
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { CreateViralStrainDto } from './dto/create-viral-strain.dto';
import { UpdateViralStrainDto } from './dto/update-viral-strain.dto';
import { ViralStrainDto } from './dto/viral-strain.dto';
import { type ViralStrainWithTaxon, VirologyService } from './virology.service';

// AgDR-0092 — cache-aside for the strain list. The list is now org+user scoped
// (it unions the caller org's forked rows with the read-widened reference catalog),
// so the key MUST be per-(org,user): a global key would serve one org's list — incl.
// its private contributed rows — to every other org (cross-tenant leak). The 1h TTL
// is a safety net; create/update/delete invalidate the caller's key eagerly.
// AgDR-LOCAL-0046 Stage 1: reads are org-OPTIONAL (guestAccess:'read'), so an org-less
// caller derives a stable `org:none` segment — still correct, an org-less reader sees
// only the system catalog (identical across callers) plus their own memberships.
const STRAIN_LIST_TTL_MS = 60 * 60 * 1000; // 1 hour
function strainListCacheKey(
  organizationId: bigint | null,
  userId: bigint,
  collectionId?: bigint | null,
): string {
  return `viral-strains-list:org:${organizationId ?? 'none'}:user:${userId}:col:${collectionId ?? 'all'}`;
}

// Every write must purge ALL per-collection list entries for the (org,user) — the
// list cache key carries a `:col:<id>` segment, so deleting only the `:col:all`
// key would leave the active-collection-scoped variants stale. This is the shared
// prefix of those keys; `cache.deleteByPrefix` SCAN+UNLINKs the whole family.
function strainListCachePrefix(organizationId: bigint | null, userId: bigint): string {
  return `viral-strains-list:org:${organizationId ?? 'none'}:user:${userId}:`;
}

@ApiTags('Virology')
@ApiBearerAuth()
@ApiResponse({ status: 401, description: 'Not authenticated' })
@UseGuards(JwtAuthGuard)
@Controller('viral-strains')
export class VirologyController {
  constructor(
    private readonly virologyService: VirologyService,
    private readonly cache: CacheService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all viral strains' })
  @ApiQuery({ name: 'collectionId', required: false, type: Number })
  @ApiCollectionResponse(ViralStrainDto)
  async findAll(
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
    @Query('collectionId', OptionalIdPipe) collectionId: number,
  ): Promise<Collection<ViralStrainDto>> {
    const colId = collectionId > 0 ? BigInt(collectionId) : undefined;
    const key = strainListCacheKey(org, user.id, colId);
    const cached = await this.cache.get<Collection<ViralStrainDto>>(key);
    if (cached && Array.isArray((cached as { data?: unknown }).data)) return cached;
    const strains = await this.virologyService.findAll(toOrgIds(org), user.id, colId);
    const result = toCollection(strains.map((s) => this.toDto(s)));
    await this.cache.set(key, result, STRAIN_LIST_TTL_MS);
    return result;
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search viral strains by name or scientific name' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(ViralStrainDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Collection<ViralStrainDto>> {
    const strains = await this.virologyService.search(query, toOrgIds(org), user.id);
    return toCollection(strains.map((s) => this.toDto(s)));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a viral strain by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ViralStrainDto })
  @ApiResponse({ status: 404, description: 'ViralStrain not found' })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<ViralStrainDto> {
    const strain = await this.virologyService.findById(BigInt(id), toOrgIds(org), user.id);
    return this.toDto(strain);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post()
  @Throttle({ 'user-post': { limit: 100, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Create a viral strain (org contribution)' })
  @ApiResponse({ status: 201, type: ViralStrainDto })
  async create(
    @Body() dto: CreateViralStrainDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() org: bigint,
  ): Promise<ViralStrainDto> {
    const strain = await this.virologyService.create(dto, org, user.id);
    await this.cache.deleteByPrefix(strainListCachePrefix(org, user.id));
    return this.toDto(strain);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Put(':id')
  @Throttle({ 'user-post': { limit: 100, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Update a viral strain (PUT)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ViralStrainDto })
  @ApiResponse({ status: 404, description: 'ViralStrain not found' })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateViralStrainDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() org: bigint,
  ): Promise<ViralStrainDto> {
    const strain = await this.virologyService.update(BigInt(id), dto, org, user.id);
    await this.cache.deleteByPrefix(strainListCachePrefix(org, user.id));
    return this.toDto(strain);
  }

  // @Put and @Patch must live on SEPARATE handlers — stacking both decorators on
  // one method only registers the last-applied route. Both delegate to update().
  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id')
  @Throttle({ 'user-post': { limit: 100, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Update a viral strain (PATCH)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ViralStrainDto })
  @ApiResponse({ status: 404, description: 'ViralStrain not found' })
  async patch(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateViralStrainDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() org: bigint,
  ): Promise<ViralStrainDto> {
    return this.update(id, dto, user, org);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a viral strain (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'ViralStrain not found' })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() org: bigint,
  ): Promise<void> {
    await this.virologyService.delete(BigInt(id), org, user.id);
    await this.cache.deleteByPrefix(strainListCachePrefix(org, user.id));
  }

  // The taxon rank chain is hoisted onto the strain (flat DTO) — see viral-strain.dto.ts.
  private toDto(s: ViralStrainWithTaxon): ViralStrainDto {
    const dto = new ViralStrainDto();
    dto.id = Number(s.id);
    dto.externalId = s.externalId;
    dto.strainName = s.name;
    dto.vector = s.vector;
    dto.segmentCount = s.segmentCount;
    dto.hostRange = s.hostRange;
    dto.genbankAccessions = s.genbankAccessions;
    dto.pdbStructureIds = s.pdbStructureIds;
    dto.uniprotAccessions = s.uniprotAccessions;
    dto.scientificName = s.taxon.scientificName;
    dto.rank = s.taxon.rank;
    dto.genomeComposition = s.taxon.genomeComposition;
    dto.realm = s.taxon.realm;
    dto.kingdom = s.taxon.kingdom;
    dto.phylum = s.taxon.phylum;
    dto.class = s.taxon.class;
    dto.order = s.taxon.order;
    dto.family = s.taxon.family;
    dto.genus = s.taxon.genus;
    dto.species = s.taxon.species;
    return dto;
  }
}
