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

import {
  CurrentActor,
  type CurrentActorValue,
  CurrentOrg,
} from '../../auth/current-org.decorator';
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
import { ApplyContentDto } from './dto/apply-content.dto';
import { CreateMicroPlateDto } from './dto/create-micro-plate.dto';
import { CreatePlateTemplateDto } from './dto/create-plate-template.dto';
import { CreateWellDto } from './dto/create-well.dto';
import { CreateWellContentDto } from './dto/create-well-content.dto';
import { CreateWellResultDto } from './dto/create-well-result.dto';
import { MicroPlateDto } from './dto/micro-plate.dto';
import { PlateTemplateDto } from './dto/plate-template.dto';
import { UpdateMicroPlateDto } from './dto/update-micro-plate.dto';
import { UpdateWellDto } from './dto/update-well.dto';
import { WellDto } from './dto/well.dto';
import { WellContentDto } from './dto/well-content.dto';
import { WellResultDto } from './dto/well-result.dto';
import { MicroplateService } from './microplate.service';

type MicroPlateModel = Awaited<ReturnType<MicroplateService['findById']>>;
type WellModel = Awaited<ReturnType<MicroplateService['findWellById']>>;
type TemplateModel = Awaited<ReturnType<MicroplateService['createTemplate']>>;

@ApiTags('Microplates')
@ApiBearerAuth()
@Controller('microplates')
@UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
export class MicroplateController {
  constructor(private readonly microplateService: MicroplateService) {}

  // ──────────────── MicroPlate CRUD ────────────────

  @Get()
  @ApiOperation({ summary: 'List my microplates' })
  @ApiCollectionResponse(MicroPlateDto)
  async findAll(
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<MicroPlateDto>> {
    const plates = await this.microplateService.findAll(organizationId, BigInt(user.id));
    return toCollection(plates.map((p) => this.toPlateDto(p)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my microplates (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(MicroPlateDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<MicroPlateDto>> {
    const result = await this.microplateService.findPaged(
      organizationId,
      BigInt(user.id),
      page,
      size,
    );
    return toPage(
      result.content.map((p) => this.toPlateDto(p)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search microplates' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(MicroPlateDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<MicroPlateDto>> {
    const plates = await this.microplateService.search(organizationId, BigInt(user.id), query);
    return toCollection(plates.map((p) => this.toPlateDto(p)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/paged')
  @ApiOperation({ summary: 'Search microplates (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(MicroPlateDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<MicroPlateDto>> {
    const result = await this.microplateService.searchPaged(
      organizationId,
      BigInt(user.id),
      query,
      page,
      size,
    );
    return toPage(
      result.content.map((p) => this.toPlateDto(p)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('export')
  @ApiOperation({ summary: 'Export microplates as CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportCsv(@Res() reply: Response, @CurrentOrg() organizationId: bigint): Promise<void> {
    const csv = await this.microplateService.exportCsv(organizationId);
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="microplates-export.csv"')
      .send(csv);
  }

  // ──────────────── Plate templates ────────────────
  // Declared BEFORE the `:id` routes so "templates" is not captured as an id.

  @Get('templates')
  @ApiOperation({ summary: 'List plate templates' })
  @ApiCollectionResponse(PlateTemplateDto)
  async listTemplates(
    @CurrentOrg() organizationId: bigint,
  ): Promise<Collection<PlateTemplateDto>> {
    const templates = await this.microplateService.listTemplates(organizationId);
    return toCollection(templates.map((t) => this.toTemplateDto(t)));
  }

  @Post('templates')
  @ApiOperation({ summary: 'Create a plate template (from layout or from a plate)' })
  @ApiResponse({ status: 201, type: PlateTemplateDto })
  async createTemplate(
    @Body() dto: CreatePlateTemplateDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<PlateTemplateDto> {
    const tpl = await this.microplateService.createTemplate(dto, organizationId, BigInt(user.id));
    return this.toTemplateDto(tpl);
  }

  @Delete('templates/:templateId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a plate template' })
  @ApiParam({ name: 'templateId', type: Number })
  @ApiResponse({ status: 204 })
  async deleteTemplate(
    @Param('templateId', IdPipe) templateId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.microplateService.deleteTemplate(BigInt(templateId), organizationId, BigInt(user.id));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a microplate by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: MicroPlateDto })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<MicroPlateDto> {
    const plate = await this.microplateService.findById(
      BigInt(id),
      organizationId,
      BigInt(user.id),
    );
    return this.toPlateDto(plate);
  }

  @Post()
  @ApiOperation({ summary: 'Create a microplate' })
  @ApiResponse({ status: 201, type: MicroPlateDto })
  async create(
    @Body() dto: CreateMicroPlateDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<MicroPlateDto> {
    const plate = await this.microplateService.create(dto, organizationId, BigInt(user.id));
    return this.toPlateDto(plate);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a microplate' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: MicroPlateDto })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateMicroPlateDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<MicroPlateDto> {
    const plate = await this.microplateService.update(
      BigInt(id),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toPlateDto(plate);
  }

  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete plates in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted plates' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.microplateService.batchDelete(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { deleted };
  }

  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore plates in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored plates' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.microplateService.batchRestore(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { restored };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a microplate (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204 })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.microplateService.delete(BigInt(id), organizationId, BigInt(user.id));
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted microplate' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: MicroPlateDto })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<MicroPlateDto> {
    const plate = await this.microplateService.restore(BigInt(id), organizationId, BigInt(user.id));
    return this.toPlateDto(plate);
  }

  // ──────────────── Well (nested) ────────────────

  @Get(':plateId/wells')
  @ApiOperation({ summary: 'List wells of a microplate' })
  @ApiParam({ name: 'plateId', type: Number })
  @ApiCollectionResponse(WellDto)
  async findAllWells(
    @Param('plateId', IdPipe) plateId: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Collection<WellDto>> {
    const wells = await this.microplateService.findAllWells(BigInt(plateId), organizationId);
    return toCollection(wells.map((w) => this.toWellDto(w)));
  }

  @Post(':plateId/wells')
  @ApiOperation({ summary: 'Create a well in a microplate' })
  @ApiParam({ name: 'plateId', type: Number })
  @ApiResponse({ status: 201, type: WellDto })
  async createWell(
    @Param('plateId', IdPipe) plateId: number,
    @Body() dto: CreateWellDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<WellDto> {
    const well = await this.microplateService.createWell(
      BigInt(plateId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toWellDto(well);
  }

  @Get(':plateId/wells/:wellId')
  @ApiOperation({ summary: 'Get a well by ID' })
  @ApiParam({ name: 'plateId', type: Number })
  @ApiParam({ name: 'wellId', type: Number })
  @ApiResponse({ status: 200, type: WellDto })
  async findWellById(
    @Param('plateId', IdPipe) plateId: number,
    @Param('wellId', IdPipe) wellId: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<WellDto> {
    const well = await this.microplateService.findWellById(
      BigInt(plateId),
      BigInt(wellId),
      organizationId,
    );
    return this.toWellDto(well);
  }

  @Put(':plateId/wells/:wellId')
  @ApiOperation({ summary: 'Update a well' })
  @ApiParam({ name: 'plateId', type: Number })
  @ApiParam({ name: 'wellId', type: Number })
  @ApiResponse({ status: 200, type: WellDto })
  async updateWell(
    @Param('plateId', IdPipe) plateId: number,
    @Param('wellId', IdPipe) wellId: number,
    @Body() dto: UpdateWellDto,
    @CurrentOrg() organizationId: bigint,
  ): Promise<WellDto> {
    const well = await this.microplateService.updateWell(
      BigInt(plateId),
      BigInt(wellId),
      dto,
      organizationId,
    );
    return this.toWellDto(well);
  }

  @Delete(':plateId/wells/:wellId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a well (hard delete)' })
  @ApiParam({ name: 'plateId', type: Number })
  @ApiParam({ name: 'wellId', type: Number })
  @ApiResponse({ status: 204 })
  async deleteWell(
    @Param('plateId', IdPipe) plateId: number,
    @Param('wellId', IdPipe) wellId: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<void> {
    await this.microplateService.deleteWell(BigInt(plateId), BigInt(wellId), organizationId);
  }

  // ──────────────── Well contents (multi-element + colour merge) ────────────────

  @Post(':plateId/wells/contents/bulk')
  @ApiOperation({ summary: 'Apply a content to a selection of positions' })
  @ApiParam({ name: 'plateId', type: Number })
  @ApiCollectionResponse(WellDto)
  async applyContent(
    @Param('plateId', IdPipe) plateId: number,
    @Body() dto: ApplyContentDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<WellDto>> {
    const wells = await this.microplateService.applyContentToPositions(
      BigInt(plateId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return toCollection(wells.map((w) => this.toWellDto(w)));
  }

  @Post(':plateId/wells/:wellId/contents')
  @ApiOperation({ summary: 'Add a content to a well' })
  @ApiParam({ name: 'plateId', type: Number })
  @ApiParam({ name: 'wellId', type: Number })
  @ApiResponse({ status: 201, type: WellDto })
  async addWellContent(
    @Param('plateId', IdPipe) plateId: number,
    @Param('wellId', IdPipe) wellId: number,
    @Body() dto: CreateWellContentDto,
    @CurrentActor() actor: CurrentActorValue,
  ): Promise<WellDto> {
    const well = await this.microplateService.addWellContent(
      BigInt(plateId),
      BigInt(wellId),
      dto,
      actor,
    );
    return this.toWellDto(well);
  }

  @Delete(':plateId/wells/:wellId/contents/:contentId')
  @ApiOperation({ summary: 'Remove a content from a well' })
  @ApiParam({ name: 'plateId', type: Number })
  @ApiParam({ name: 'wellId', type: Number })
  @ApiParam({ name: 'contentId', type: Number })
  @ApiResponse({ status: 200, type: WellDto })
  async deleteWellContent(
    @Param('plateId', IdPipe) plateId: number,
    @Param('wellId', IdPipe) wellId: number,
    @Param('contentId', IdPipe) contentId: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<WellDto> {
    const well = await this.microplateService.deleteWellContent(
      BigInt(plateId),
      BigInt(wellId),
      BigInt(contentId),
      organizationId,
    );
    return this.toWellDto(well);
  }

  // ──────────────── Well results ────────────────

  @Post(':plateId/wells/:wellId/results')
  @ApiOperation({ summary: 'Record a result on a well' })
  @ApiParam({ name: 'plateId', type: Number })
  @ApiParam({ name: 'wellId', type: Number })
  @ApiResponse({ status: 201, type: WellDto })
  async addWellResult(
    @Param('plateId', IdPipe) plateId: number,
    @Param('wellId', IdPipe) wellId: number,
    @Body() dto: CreateWellResultDto,
    @CurrentActor() actor: CurrentActorValue,
  ): Promise<WellDto> {
    const well = await this.microplateService.addWellResult(
      BigInt(plateId),
      BigInt(wellId),
      dto,
      actor,
    );
    return this.toWellDto(well);
  }

  @Delete(':plateId/wells/:wellId/results/:resultId')
  @ApiOperation({ summary: 'Delete a result from a well' })
  @ApiParam({ name: 'plateId', type: Number })
  @ApiParam({ name: 'wellId', type: Number })
  @ApiParam({ name: 'resultId', type: Number })
  @ApiResponse({ status: 200, type: WellDto })
  async deleteWellResult(
    @Param('plateId', IdPipe) plateId: number,
    @Param('wellId', IdPipe) wellId: number,
    @Param('resultId', IdPipe) resultId: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<WellDto> {
    const well = await this.microplateService.deleteWellResult(
      BigInt(plateId),
      BigInt(wellId),
      BigInt(resultId),
      organizationId,
    );
    return this.toWellDto(well);
  }

  // ──────────────── Apply template + exports ────────────────

  @Post(':plateId/apply-template/:templateId')
  @ApiOperation({ summary: 'Apply a template layout onto a plate' })
  @ApiParam({ name: 'plateId', type: Number })
  @ApiParam({ name: 'templateId', type: Number })
  @ApiCollectionResponse(WellDto)
  async applyTemplate(
    @Param('plateId', IdPipe) plateId: number,
    @Param('templateId', IdPipe) templateId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<WellDto>> {
    const wells = await this.microplateService.applyTemplate(
      BigInt(plateId),
      BigInt(templateId),
      organizationId,
      BigInt(user.id),
    );
    return toCollection(wells.map((w) => this.toWellDto(w)));
  }

  @Get(':plateId/export/xlsx')
  @ApiOperation({ summary: 'Export a plate (wells + results) as Excel' })
  @ApiParam({ name: 'plateId', type: Number })
  @ApiResponse({ status: 200, description: 'XLSX file' })
  async exportXlsx(
    @Param('plateId', IdPipe) plateId: number,
    @Res() reply: Response,
    @CurrentOrg() organizationId: bigint,
  ): Promise<void> {
    const buffer = await this.microplateService.exportPlateXlsx(BigInt(plateId), organizationId);
    reply
      .header(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      )
      .header('Content-Disposition', `attachment; filename="plate-${plateId}.xlsx"`)
      .send(buffer);
  }

  @Get(':plateId/export/pdf')
  @ApiOperation({ summary: 'Export a plate map as PDF' })
  @ApiParam({ name: 'plateId', type: Number })
  @ApiResponse({ status: 200, description: 'PDF file' })
  async exportPdf(
    @Param('plateId', IdPipe) plateId: number,
    @Res() reply: Response,
    @CurrentOrg() organizationId: bigint,
  ): Promise<void> {
    const buffer = await this.microplateService.exportPlatePdf(BigInt(plateId), organizationId);
    reply
      .header('Content-Type', 'application/pdf')
      .header('Content-Disposition', `attachment; filename="plate-${plateId}.pdf"`)
      .send(buffer);
  }

  // ──────────────── Mappers ────────────────

  private toPlateDto(plate: MicroPlateModel): MicroPlateDto {
    const dto = new MicroPlateDto();
    dto.id = Number(plate.id);
    dto.name = plate.name;
    dto.format = plate.format;
    dto.description = plate.description;
    dto.wellCount = plate._count.wells;
    dto.collectionId = plate.collectionId ? Number(plate.collectionId) : null;
    dto.organizationId = Number(plate.organizationId);
    dto.createdById = plate.createdById !== null ? Number(plate.createdById) : null;
    dto.deletedAt = plate.deletedAt;
    dto.createdAt = plate.createdAt;
    dto.updatedAt = plate.updatedAt;
    return dto;
  }

  private toWellDto(well: WellModel): WellDto {
    const dto = new WellDto();
    dto.id = Number(well.id);
    dto.plateId = Number(well.plateId);
    dto.row = well.row;
    dto.column = well.column;
    dto.sampleType = well.sampleType;
    dto.sampleId = well.sampleId;
    dto.content = well.content;
    dto.concentration = well.concentration;
    dto.volume = well.volume;
    dto.notes = well.notes;
    dto.organizationId = Number(well.organizationId);
    dto.createdById = well.createdById !== null ? Number(well.createdById) : null;
    dto.createdAt = well.createdAt;
    dto.updatedAt = well.updatedAt;
    dto.contents = well.contents.map((c) => this.toWellContentDto(c));
    dto.results = well.results.map((r) => this.toWellResultDto(r));
    return dto;
  }

  private toWellContentDto(content: WellModel['contents'][number]): WellContentDto {
    const dto = new WellContentDto();
    dto.id = Number(content.id);
    dto.wellId = Number(content.wellId);
    dto.kind = content.kind;
    dto.label = content.label;
    dto.color = content.color;
    dto.concentration = content.concentration;
    dto.volume = content.volume;
    dto.notes = content.notes;
    dto.createdAt = content.createdAt;
    dto.updatedAt = content.updatedAt;
    return dto;
  }

  private toWellResultDto(result: WellModel['results'][number]): WellResultDto {
    const dto = new WellResultDto();
    dto.id = Number(result.id);
    dto.wellId = Number(result.wellId);
    dto.name = result.name;
    dto.value = result.value;
    dto.unit = result.unit;
    dto.recordedAt = result.recordedAt;
    dto.createdAt = result.createdAt;
    dto.updatedAt = result.updatedAt;
    return dto;
  }

  private toTemplateDto(tpl: TemplateModel): PlateTemplateDto {
    const dto = new PlateTemplateDto();
    dto.id = Number(tpl.id);
    dto.name = tpl.name;
    dto.description = tpl.description;
    dto.format = tpl.format;
    dto.layout = tpl.layout;
    dto.collectionId = tpl.collectionId ? Number(tpl.collectionId) : null;
    dto.organizationId = Number(tpl.organizationId);
    dto.createdById = tpl.createdById !== null ? Number(tpl.createdById) : null;
    dto.createdAt = tpl.createdAt;
    dto.updatedAt = tpl.updatedAt;
    return dto;
  }
}
