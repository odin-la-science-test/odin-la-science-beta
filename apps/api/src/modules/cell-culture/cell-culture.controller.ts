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
  Res,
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
import type { Response } from 'express';

import { CurrentOrg } from '../../auth/current-org.decorator';
import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { BatchIdsDto } from '../../common/collection/batch-ids.dto';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { ApiPageResponse, type Page, toPage } from '../../common/dto/page.dto';
import { IdPipe, PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { CellCultureService } from './cell-culture.service';
import { CellCultureDto } from './dto/cell-culture.dto';
import { CreateCellCultureDto } from './dto/create-cell-culture.dto';
import { CreateCryoSampleDto } from './dto/create-cryo-sample.dto';
import { CreateMediumChangeDto } from './dto/create-medium-change.dto';
import { CreatePassageDto } from './dto/create-passage.dto';
import { CryoSampleDto } from './dto/cryo-sample.dto';
import { MediumChangeDto } from './dto/medium-change.dto';
import { PassageDto } from './dto/passage.dto';
import { UpdateCellCultureDto } from './dto/update-cell-culture.dto';
import { UpdateCryoSampleDto } from './dto/update-cryo-sample.dto';
import { UpdateMediumChangeDto } from './dto/update-medium-change.dto';
import { UpdatePassageDto } from './dto/update-passage.dto';

type CellCultureModel = Awaited<ReturnType<CellCultureService['findById']>>;
type CryoSampleModel = Awaited<ReturnType<CellCultureService['findCryoSampleById']>>;
type MediumChangeModel = Awaited<ReturnType<CellCultureService['findMediumChangeById']>>;
type PassageModel = Awaited<ReturnType<CellCultureService['findPassageById']>>;

@ApiTags('Cell Cultures')
@ApiBearerAuth()
@Controller('cell-cultures')
@UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
export class CellCultureController {
  constructor(private readonly cellCultureService: CellCultureService) {}

  // ──────────────── CellCulture CRUD ────────────────

  @Get()
  @ApiOperation({ summary: 'List my cell cultures' })
  @ApiCollectionResponse(CellCultureDto)
  async findAll(
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<CellCultureDto>> {
    const cultures = await this.cellCultureService.findAll(organizationId, BigInt(user.id));
    return toCollection(cultures.map((c) => this.toCultureDto(c)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my cell cultures (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(CellCultureDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<CellCultureDto>> {
    const result = await this.cellCultureService.findPaged(
      organizationId,
      BigInt(user.id),
      page,
      size,
    );
    return toPage(
      result.content.map((c) => this.toCultureDto(c)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search cell cultures' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(CellCultureDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<CellCultureDto>> {
    const cultures = await this.cellCultureService.search(organizationId, BigInt(user.id), query);
    return toCollection(cultures.map((c) => this.toCultureDto(c)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/paged')
  @ApiOperation({ summary: 'Search cell cultures (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(CellCultureDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<CellCultureDto>> {
    const result = await this.cellCultureService.searchPaged(
      organizationId,
      BigInt(user.id),
      query,
      page,
      size,
    );
    return toPage(
      result.content.map((c) => this.toCultureDto(c)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('export')
  @ApiOperation({ summary: 'Export cell cultures as CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportCsv(@Res() reply: Response, @CurrentOrg() organizationId: bigint): Promise<void> {
    const csv = await this.cellCultureService.exportCsv(organizationId);
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="cell-cultures-export.csv"')
      .send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a cell culture by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: CellCultureDto })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<CellCultureDto> {
    const culture = await this.cellCultureService.findById(
      BigInt(id),
      organizationId,
      BigInt(user.id),
    );
    return this.toCultureDto(culture);
  }

  @Post()
  @ApiOperation({ summary: 'Create a cell culture' })
  @ApiResponse({ status: 201, type: CellCultureDto })
  async create(
    @Body() dto: CreateCellCultureDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<CellCultureDto> {
    const culture = await this.cellCultureService.create(dto, organizationId, BigInt(user.id));
    return this.toCultureDto(culture);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a cell culture' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: CellCultureDto })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateCellCultureDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<CellCultureDto> {
    const culture = await this.cellCultureService.update(
      BigInt(id),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toCultureDto(culture);
  }

  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete cultures in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted cultures' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.cellCultureService.batchDelete(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { deleted };
  }

  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore cultures in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored cultures' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.cellCultureService.batchRestore(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { restored };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a cell culture (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204 })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.cellCultureService.delete(BigInt(id), organizationId, BigInt(user.id));
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted cell culture' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: CellCultureDto })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<CellCultureDto> {
    const culture = await this.cellCultureService.restore(
      BigInt(id),
      organizationId,
      BigInt(user.id),
    );
    return this.toCultureDto(culture);
  }

  // ──────────────── CryoSample (nested) ────────────────

  @Get(':cultureId/cryo-samples')
  @ApiOperation({ summary: 'List cryo samples of a culture' })
  @ApiParam({ name: 'cultureId', type: Number })
  @ApiCollectionResponse(CryoSampleDto)
  async findAllCryoSamples(
    @Param('cultureId', IdPipe) cultureId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<CryoSampleDto>> {
    const samples = await this.cellCultureService.findAllCryoSamples(
      BigInt(cultureId),
      organizationId,
      BigInt(user.id),
    );
    return toCollection(samples.map((s) => this.toCryoSampleDto(s)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get(':cultureId/cryo-samples/search')
  @ApiOperation({ summary: 'Search cryo samples' })
  @ApiParam({ name: 'cultureId', type: Number })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(CryoSampleDto)
  async searchCryoSamples(
    @Param('cultureId', IdPipe) cultureId: number,
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<CryoSampleDto>> {
    const samples = await this.cellCultureService.searchCryoSamples(
      BigInt(cultureId),
      organizationId,
      BigInt(user.id),
      query,
    );
    return toCollection(samples.map((s) => this.toCryoSampleDto(s)));
  }

  @Get(':cultureId/cryo-samples/:sampleId')
  @ApiOperation({ summary: 'Get a cryo sample by ID' })
  @ApiParam({ name: 'cultureId', type: Number })
  @ApiParam({ name: 'sampleId', type: Number })
  @ApiResponse({ status: 200, type: CryoSampleDto })
  async findCryoSampleById(
    @Param('cultureId', IdPipe) cultureId: number,
    @Param('sampleId', IdPipe) sampleId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<CryoSampleDto> {
    const sample = await this.cellCultureService.findCryoSampleById(
      BigInt(cultureId),
      BigInt(sampleId),
      organizationId,
      BigInt(user.id),
    );
    return this.toCryoSampleDto(sample);
  }

  @Post(':cultureId/cryo-samples')
  @ApiOperation({ summary: 'Create a cryo sample' })
  @ApiParam({ name: 'cultureId', type: Number })
  @ApiResponse({ status: 201, type: CryoSampleDto })
  async createCryoSample(
    @Param('cultureId', IdPipe) cultureId: number,
    @Body() dto: CreateCryoSampleDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<CryoSampleDto> {
    const sample = await this.cellCultureService.createCryoSample(
      BigInt(cultureId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toCryoSampleDto(sample);
  }

  @Put(':cultureId/cryo-samples/:sampleId')
  @ApiOperation({ summary: 'Update a cryo sample' })
  @ApiParam({ name: 'cultureId', type: Number })
  @ApiParam({ name: 'sampleId', type: Number })
  @ApiResponse({ status: 200, type: CryoSampleDto })
  async updateCryoSample(
    @Param('cultureId', IdPipe) cultureId: number,
    @Param('sampleId', IdPipe) sampleId: number,
    @Body() dto: UpdateCryoSampleDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<CryoSampleDto> {
    const sample = await this.cellCultureService.updateCryoSample(
      BigInt(cultureId),
      BigInt(sampleId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toCryoSampleDto(sample);
  }

  @Delete(':cultureId/cryo-samples/:sampleId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a cryo sample (hard delete)' })
  @ApiParam({ name: 'cultureId', type: Number })
  @ApiParam({ name: 'sampleId', type: Number })
  @ApiResponse({ status: 204 })
  async deleteCryoSample(
    @Param('cultureId', IdPipe) cultureId: number,
    @Param('sampleId', IdPipe) sampleId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.cellCultureService.deleteCryoSample(
      BigInt(cultureId),
      BigInt(sampleId),
      organizationId,
      BigInt(user.id),
    );
  }

  // ──────────────── Passage (nested) ────────────────

  @Get(':cultureId/passages')
  @ApiOperation({ summary: 'List passages of a culture' })
  @ApiParam({ name: 'cultureId', type: Number })
  @ApiCollectionResponse(PassageDto)
  async findAllPassages(
    @Param('cultureId', IdPipe) cultureId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<PassageDto>> {
    const passages = await this.cellCultureService.findAllPassages(
      BigInt(cultureId),
      organizationId,
      BigInt(user.id),
    );
    return toCollection(passages.map((p) => this.toPassageDto(p)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get(':cultureId/passages/search')
  @ApiOperation({ summary: 'Search passages' })
  @ApiParam({ name: 'cultureId', type: Number })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(PassageDto)
  async searchPassages(
    @Param('cultureId', IdPipe) cultureId: number,
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<PassageDto>> {
    const passages = await this.cellCultureService.searchPassages(
      BigInt(cultureId),
      organizationId,
      BigInt(user.id),
      query,
    );
    return toCollection(passages.map((p) => this.toPassageDto(p)));
  }

  @Get(':cultureId/passages/:passageId')
  @ApiOperation({ summary: 'Get a passage by ID' })
  @ApiParam({ name: 'cultureId', type: Number })
  @ApiParam({ name: 'passageId', type: Number })
  @ApiResponse({ status: 200, type: PassageDto })
  async findPassageById(
    @Param('cultureId', IdPipe) cultureId: number,
    @Param('passageId', IdPipe) passageId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<PassageDto> {
    const passage = await this.cellCultureService.findPassageById(
      BigInt(cultureId),
      BigInt(passageId),
      organizationId,
      BigInt(user.id),
    );
    return this.toPassageDto(passage);
  }

  @Post(':cultureId/passages')
  @ApiOperation({ summary: 'Create a passage (auto-increment on the culture)' })
  @ApiParam({ name: 'cultureId', type: Number })
  @ApiResponse({ status: 201, type: PassageDto })
  async createPassage(
    @Param('cultureId', IdPipe) cultureId: number,
    @Body() dto: CreatePassageDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<PassageDto> {
    const passage = await this.cellCultureService.createPassage(
      BigInt(cultureId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toPassageDto(passage);
  }

  @Put(':cultureId/passages/:passageId')
  @ApiOperation({ summary: 'Update a passage' })
  @ApiParam({ name: 'cultureId', type: Number })
  @ApiParam({ name: 'passageId', type: Number })
  @ApiResponse({ status: 200, type: PassageDto })
  async updatePassage(
    @Param('cultureId', IdPipe) cultureId: number,
    @Param('passageId', IdPipe) passageId: number,
    @Body() dto: UpdatePassageDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<PassageDto> {
    const passage = await this.cellCultureService.updatePassage(
      BigInt(cultureId),
      BigInt(passageId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toPassageDto(passage);
  }

  @Delete(':cultureId/passages/:passageId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a passage (hard delete)' })
  @ApiParam({ name: 'cultureId', type: Number })
  @ApiParam({ name: 'passageId', type: Number })
  @ApiResponse({ status: 204 })
  async deletePassage(
    @Param('cultureId', IdPipe) cultureId: number,
    @Param('passageId', IdPipe) passageId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.cellCultureService.deletePassage(
      BigInt(cultureId),
      BigInt(passageId),
      organizationId,
      BigInt(user.id),
    );
  }

  // ──────────────── MediumChange ────────────────

  @Get(':cultureId/medium-changes')
  @ApiOperation({ summary: 'List medium changes' })
  @ApiParam({ name: 'cultureId', type: Number })
  @ApiCollectionResponse(MediumChangeDto)
  async findAllMediumChanges(
    @Param('cultureId', IdPipe) cultureId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<MediumChangeDto>> {
    const changes = await this.cellCultureService.findAllMediumChanges(
      BigInt(cultureId),
      organizationId,
      BigInt(user.id),
    );
    return toCollection(changes.map((c) => this.toMediumChangeDto(c)));
  }

  @Post(':cultureId/medium-changes')
  @ApiOperation({ summary: 'Add a medium change' })
  @ApiParam({ name: 'cultureId', type: Number })
  @ApiResponse({ status: 201, type: MediumChangeDto })
  async createMediumChange(
    @Param('cultureId', IdPipe) cultureId: number,
    @Body() dto: CreateMediumChangeDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<MediumChangeDto> {
    const change = await this.cellCultureService.createMediumChange(
      BigInt(cultureId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toMediumChangeDto(change);
  }

  @Put(':cultureId/medium-changes/:changeId')
  @ApiOperation({ summary: 'Update a medium change' })
  @ApiParam({ name: 'cultureId', type: Number })
  @ApiParam({ name: 'changeId', type: Number })
  @ApiResponse({ status: 200, type: MediumChangeDto })
  async updateMediumChange(
    @Param('cultureId', IdPipe) cultureId: number,
    @Param('changeId', IdPipe) changeId: number,
    @Body() dto: UpdateMediumChangeDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<MediumChangeDto> {
    const change = await this.cellCultureService.updateMediumChange(
      BigInt(cultureId),
      BigInt(changeId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toMediumChangeDto(change);
  }

  @Delete(':cultureId/medium-changes/:changeId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a medium change' })
  @ApiParam({ name: 'cultureId', type: Number })
  @ApiParam({ name: 'changeId', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  async deleteMediumChange(
    @Param('cultureId', IdPipe) cultureId: number,
    @Param('changeId', IdPipe) changeId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.cellCultureService.deleteMediumChange(
      BigInt(cultureId),
      BigInt(changeId),
      organizationId,
      BigInt(user.id),
    );
  }

  // ──────────────── Mappers ────────────────

  private toCultureDto(culture: CellCultureModel): CellCultureDto {
    const dto = new CellCultureDto();
    dto.id = Number(culture.id);
    dto.name = culture.name;
    dto.species = culture.species;
    dto.strain = culture.strain;
    dto.status = culture.status;
    dto.passageNumber = culture.passageNumber;
    dto.origin = culture.origin;
    dto.notes = culture.notes;
    dto.confluencePercent = culture.confluencePercent;
    dto.nextPassageDate = culture.nextPassageDate;
    dto.flaskCount = culture.flaskCount;
    dto.incubatorId = culture.incubatorId ? Number(culture.incubatorId) : null;
    dto.collectionId = culture.collectionId ? Number(culture.collectionId) : null;
    dto.passageCount = culture._count.passages;
    dto.cryoSampleCount = culture._count.cryoSamples;
    dto.organizationId = Number(culture.organizationId);
    dto.createdById = culture.createdById ? Number(culture.createdById) : null;
    dto.deletedAt = culture.deletedAt;
    dto.createdAt = culture.createdAt;
    dto.updatedAt = culture.updatedAt;
    return dto;
  }

  private toCryoSampleDto(sample: CryoSampleModel): CryoSampleDto {
    const dto = new CryoSampleDto();
    dto.id = Number(sample.id);
    dto.cultureId = Number(sample.cultureId);
    dto.cultureName = sample.culture.name;
    dto.storageLocationId = sample.storageLocationId ? Number(sample.storageLocationId) : null;
    dto.storageLocationName = sample.storageLocationName;
    dto.frozenAt = sample.frozenAt;
    dto.frozenBy = sample.frozenBy;
    dto.cellCount = sample.cellCount ? Number(sample.cellCount) : null;
    dto.viability = sample.viability;
    dto.notes = sample.notes;
    dto.organizationId = Number(sample.organizationId);
    dto.createdById = sample.createdById ? Number(sample.createdById) : null;
    dto.createdAt = sample.createdAt;
    dto.updatedAt = sample.updatedAt;
    return dto;
  }

  private toMediumChangeDto(change: MediumChangeModel): MediumChangeDto {
    const dto = new MediumChangeDto();
    dto.id = Number(change.id);
    dto.cultureId = Number(change.cultureId);
    dto.changedAt = change.changedAt;
    dto.mediumType = change.mediumType;
    dto.volume = change.volume;
    dto.performedBy = change.performedBy;
    dto.notes = change.notes;
    dto.organizationId = Number(change.organizationId);
    dto.createdById = change.createdById ? Number(change.createdById) : null;
    dto.createdAt = change.createdAt;
    dto.updatedAt = change.updatedAt;
    return dto;
  }

  private toPassageDto(passage: PassageModel): PassageDto {
    const dto = new PassageDto();
    dto.id = Number(passage.id);
    dto.cultureId = Number(passage.cultureId);
    dto.cultureName = passage.culture.name;
    dto.passageNumber = passage.passageNumber;
    dto.date = passage.date;
    dto.mediumItemId = passage.mediumItemId ? Number(passage.mediumItemId) : null;
    dto.splitRatio = passage.splitRatio;
    dto.notes = passage.notes;
    dto.performedBy = passage.performedBy;
    dto.organizationId = Number(passage.organizationId);
    dto.createdById = passage.createdById ? Number(passage.createdById) : null;
    dto.createdAt = passage.createdAt;
    dto.updatedAt = passage.updatedAt;
    return dto;
  }
}
