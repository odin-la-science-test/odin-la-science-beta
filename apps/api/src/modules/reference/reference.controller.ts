import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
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

import { CurrentOrgOptional, toOrgIds } from '../../auth/current-org.decorator';
import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { BatchIdsDto } from '../../common/collection/batch-ids.dto';
import { DoiLookupService } from '../../common/doi/doi-lookup.service';
import { ResolvedReferenceDto } from '../../common/doi/dto/resolved-reference.dto';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { ApiPageResponse, type Page, toPage } from '../../common/dto/page.dto';
import { IdPipe, PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { CreateReferenceDto } from './dto/create-reference.dto';
import { ReferenceDto } from './dto/reference.dto';
import { UpdateReferenceDto } from './dto/update-reference.dto';
import { ReferenceService } from './reference.service';

@ApiTags('Bibliographic References')
@ApiBearerAuth()
@Controller('references')
@UseGuards(JwtAuthGuard)
export class ReferenceController {
  constructor(
    private readonly referenceService: ReferenceService,
    private readonly doiLookup: DoiLookupService,
  ) {}

  // ──────────────── DOI resolution (AgDR-LOCAL-0019) ────────────────

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('resolve-doi')
  @ApiOperation({ summary: 'Resolve a DOI to a bibliographic reference (Crossref → DataCite)' })
  @ApiQuery({ name: 'doi', required: true, type: String })
  @ApiResponse({ status: 200, type: ResolvedReferenceDto })
  @ApiResponse({ status: 404, description: 'DOI not found in Crossref or DataCite' })
  async resolveDoi(@Query('doi', RequiredQueryPipe) doi: string): Promise<ResolvedReferenceDto> {
    // Backend adapter so the browser never calls api.crossref.org directly (#286).
    const resolved = await this.doiLookup.resolve(doi);
    if (!resolved) {
      throw new NotFoundException('DOI not found in Crossref or DataCite');
    }
    return resolved;
  }

  // ──────────────── Reference CRUD ────────────────

  @Get()
  @ApiOperation({ summary: 'List my references' })
  @ApiCollectionResponse(ReferenceDto)
  async findAll(
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Collection<ReferenceDto>> {
    const refs = await this.referenceService.findAll(BigInt(user.id), toOrgIds(org));
    return toCollection(refs.map((r) => ReferenceDto.from(r)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my references (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(ReferenceDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Page<ReferenceDto>> {
    const result = await this.referenceService.findPaged(
      BigInt(user.id),
      toOrgIds(org),
      page,
      size,
    );
    return toPage(
      result.content.map((r) => ReferenceDto.from(r)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search references' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(ReferenceDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Collection<ReferenceDto>> {
    const refs = await this.referenceService.search(
      BigInt(user.id),
      toOrgIds(org),
      query.slice(0, 100),
    );
    return toCollection(refs.map((r) => ReferenceDto.from(r)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/paged')
  @ApiOperation({ summary: 'Search references (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(ReferenceDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Page<ReferenceDto>> {
    const result = await this.referenceService.searchPaged(
      BigInt(user.id),
      toOrgIds(org),
      query.slice(0, 100),
      page,
      size,
    );
    return toPage(
      result.content.map((r) => ReferenceDto.from(r)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a reference by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ReferenceDto })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<ReferenceDto> {
    const ref = await this.referenceService.findById(BigInt(id), BigInt(user.id), toOrgIds(org));
    return ReferenceDto.from(ref);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post()
  @ApiOperation({ summary: 'Create a bibliographic reference' })
  @ApiResponse({ status: 201, type: ReferenceDto })
  async create(
    @Body() dto: CreateReferenceDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<ReferenceDto> {
    const ref = await this.referenceService.create(dto, BigInt(user.id), toOrgIds(org));
    return ReferenceDto.from(ref);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Put(':id')
  @ApiOperation({ summary: 'Update a reference' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ReferenceDto })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateReferenceDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<ReferenceDto> {
    const ref = await this.referenceService.update(BigInt(id), dto, BigInt(user.id), toOrgIds(org));
    return ReferenceDto.from(ref);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete references in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted references' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.referenceService.batchDelete(
      dto.ids.map(BigInt),
      BigInt(user.id),
      BigInt(user.id),
    );
    return { deleted };
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore references in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored references' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.referenceService.batchRestore(
      dto.ids.map(BigInt),
      BigInt(user.id),
      BigInt(user.id),
    );
    return { restored };
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a reference (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204 })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<void> {
    await this.referenceService.delete(BigInt(id), BigInt(user.id), toOrgIds(org));
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted reference' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ReferenceDto })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<ReferenceDto> {
    const ref = await this.referenceService.restore(BigInt(id), BigInt(user.id));
    return ReferenceDto.from(ref);
  }
}
