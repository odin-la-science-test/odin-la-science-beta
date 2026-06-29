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
import { BacteriologyService } from './bacteriology.service';
import { ApiCodeDto, BacteriumDto } from './dto/bacterium.dto';
import { CreateBacteriumDto } from './dto/create-bacterium.dto';
import { IdentifyBacteriumDto } from './dto/identify-bacterium.dto';
import { UpdateBacteriumDto } from './dto/update-bacterium.dto';

type BacteriumModel = Awaited<ReturnType<BacteriologyService['findById']>>;

// AgDR-0092 — cache-aside for the bacteria list. The list is now org+user scoped (it
// unions the caller org's forked rows with the read-widened reference catalog), so the
// key MUST be per-(org,user): a global key would serve one org's list — incl. its
// private contributed rows — to every other org (cross-tenant leak). The 1h TTL is a
// safety net; create/update/delete invalidate the caller's key eagerly.
// AgDR-LOCAL-0046 Stage 1: reads are org-OPTIONAL (guestAccess:'read'), so an org-less
// caller derives a stable `org:none` segment — still correct, an org-less reader sees
// only the system catalog (identical across callers) plus their own memberships.
const BACTERIA_LIST_TTL_MS = 60 * 60 * 1000; // 1 hour
function bacteriaListCacheKey(
  organizationId: bigint | null,
  userId: bigint,
  collectionId?: bigint | null,
): string {
  return `bacteria-list:org:${organizationId ?? 'none'}:user:${userId}:col:${collectionId ?? 'all'}`;
}

// Every write must purge ALL per-collection list entries for the (org,user) — the
// list cache key carries a `:col:<id>` segment, so deleting only the `:col:all`
// key would leave the active-collection-scoped variants stale. This is the shared
// prefix of those keys; `cache.deleteByPrefix` SCAN+UNLINKs the whole family.
function bacteriaListCachePrefix(organizationId: bigint | null, userId: bigint): string {
  return `bacteria-list:org:${organizationId ?? 'none'}:user:${userId}:`;
}

@ApiTags('Bacteriology')
@ApiBearerAuth()
@ApiResponse({ status: 401, description: 'Not authenticated' })
@UseGuards(JwtAuthGuard)
@Controller('bacteria')
export class BacteriologyController {
  constructor(
    private readonly bacteriologyService: BacteriologyService,
    private readonly cache: CacheService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all bacteria' })
  @ApiQuery({ name: 'collectionId', required: false, type: Number })
  @ApiCollectionResponse(BacteriumDto)
  async findAll(
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
    @Query('collectionId', OptionalIdPipe) collectionId: number,
  ): Promise<Collection<BacteriumDto>> {
    const colId = collectionId > 0 ? BigInt(collectionId) : undefined;
    const key = bacteriaListCacheKey(org, user.id, colId);
    const cached = await this.cache.get<Collection<BacteriumDto>>(key);
    // Only trust a well-formed collection — a stale entry from a previous cache
    // shape (e.g. a `{ value: [...] }` wrapper) must be ignored and recomputed,
    // else the client receives `data: undefined` and the list view hangs.
    if (cached && Array.isArray((cached as { data?: unknown }).data)) return cached;
    const bacteria = await this.bacteriologyService.findAll(toOrgIds(org), user.id, colId);
    const result = toCollection(bacteria.map((b) => this.toDto(b)));
    await this.cache.set(key, result, BACTERIA_LIST_TTL_MS);
    return result;
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search bacteria by species' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(BacteriumDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Collection<BacteriumDto>> {
    const bacteria = await this.bacteriologyService.search(query, toOrgIds(org), user.id);
    return toCollection(bacteria.map((b) => this.toDto(b)));
  }

  @Post('identify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Identify a bacterium by biochemical profile' })
  @ApiCollectionResponse(BacteriumDto)
  async identify(
    @Body() dto: IdentifyBacteriumDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Collection<BacteriumDto>> {
    const results = await this.bacteriologyService.identifyByProfile(dto, toOrgIds(org), user.id);
    return toCollection(
      results.map((r) => {
        const bacterium = this.toDto(r.bacterium);
        bacterium.confidenceScore = r.score;
        return bacterium;
      }),
    );
  }

  @Get('identify/api/:code')
  @ApiOperation({ summary: 'Identify by API code' })
  @ApiParam({ name: 'code', type: String })
  @ApiCollectionResponse(BacteriumDto)
  async identifyByApiCode(
    @Param('code') code: string,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Collection<BacteriumDto>> {
    const bacteria = await this.bacteriologyService.identifyByApiCode(code, toOrgIds(org), user.id);
    return toCollection(bacteria.map((b) => this.toDto(b)));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a bacterium by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: BacteriumDto })
  @ApiResponse({ status: 404, description: 'Bacterium not found' })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<BacteriumDto> {
    const bacterium = await this.bacteriologyService.findById(BigInt(id), toOrgIds(org), user.id);
    return this.toDto(bacterium);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post()
  @Throttle({ 'user-post': { limit: 100, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Create a bacterium (org contribution)' })
  @ApiResponse({ status: 201, type: BacteriumDto })
  async create(
    @Body() dto: CreateBacteriumDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() org: bigint,
  ): Promise<BacteriumDto> {
    const bacterium = await this.bacteriologyService.create(dto, org, user.id);
    await this.cache.deleteByPrefix(bacteriaListCachePrefix(org, user.id));
    return this.toDto(bacterium);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Put(':id')
  @Throttle({ 'user-post': { limit: 100, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Update a bacterium (PUT)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: BacteriumDto })
  @ApiResponse({ status: 404, description: 'Bacterium not found' })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateBacteriumDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() org: bigint,
  ): Promise<BacteriumDto> {
    const bacterium = await this.bacteriologyService.update(BigInt(id), dto, org, user.id);
    await this.cache.deleteByPrefix(bacteriaListCachePrefix(org, user.id));
    return this.toDto(bacterium);
  }

  // @Put and @Patch must live on SEPARATE handlers — stacking both decorators on one
  // method only registers the last-applied route. Both delegate to update().
  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id')
  @Throttle({ 'user-post': { limit: 100, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Update a bacterium (PATCH)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: BacteriumDto })
  @ApiResponse({ status: 404, description: 'Bacterium not found' })
  async patch(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateBacteriumDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() org: bigint,
  ): Promise<BacteriumDto> {
    return this.update(id, dto, user, org);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a bacterium (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'Bacterium not found' })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() org: bigint,
  ): Promise<void> {
    await this.bacteriologyService.delete(BigInt(id), org, user.id);
    await this.cache.deleteByPrefix(bacteriaListCachePrefix(org, user.id));
  }

  private toDto(b: BacteriumModel): BacteriumDto {
    const dto = new BacteriumDto();
    dto.id = Number(b.id);
    dto.species = b.species;
    dto.strain = b.strain;
    dto.gram = b.gram;
    dto.morpho = b.morpho;
    dto.genomeSize = b.genomeSize;
    dto.mlst = b.mlst;
    dto.pathogenicity = b.pathogenicity;
    dto.habitat = b.habitat;
    dto.maldiProfile = b.maldiProfile;
    dto.catalase = b.catalase;
    dto.oxydase = b.oxydase;
    dto.coagulase = b.coagulase;
    dto.lactose = b.lactose;
    dto.indole = b.indole;
    dto.mannitol = b.mannitol;
    dto.mobilite = b.mobilite;
    dto.hemolyse = b.hemolyse;
    dto.plasmids = b.plasmids;
    dto.snpSignature = b.snpSignature;
    dto.resistanceGenes = b.resistanceGenes;
    dto.virulenceFactors = b.virulenceFactors;
    dto.apiCodes = Array.isArray(b.apiCodes)
      ? b.apiCodes.flatMap((item) => {
          if (!isRecord(item)) return [];
          const ac = new ApiCodeDto();
          ac.gallery = typeof item.gallery === 'string' ? item.gallery : '';
          ac.code = typeof item.code === 'string' ? item.code : '';
          return [ac];
        })
      : [];
    return dto;
  }
}
