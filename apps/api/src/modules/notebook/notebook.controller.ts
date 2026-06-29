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
import {
  MaterialUsageDto,
  NotebookBlockDto,
  NotebookBlockLinkDto,
  NotebookCanvasDto,
} from './dto/canvas.dto';
import { CreateBlockDto } from './dto/create-block.dto';
import { CreateBlockLinkDto } from './dto/create-block-link.dto';
import { CreateMaterialUsageDto } from './dto/create-material-usage.dto';
import { CreateNotebookDto } from './dto/create-notebook.dto';
import { CreateNotebookEntryDto } from './dto/create-notebook-entry.dto';
import { NotebookDto } from './dto/notebook.dto';
import { NotebookEntryDto } from './dto/notebook-entry.dto';
import { SignEntryDto } from './dto/sign-entry.dto';
import { UpdateBlockDto } from './dto/update-block.dto';
import { UpdateNotebookDto } from './dto/update-notebook.dto';
import { UpdateNotebookEntryDto } from './dto/update-notebook-entry.dto';
import { NotebookService } from './notebook.service';
import { NotebookCanvasService } from './notebook-canvas.service';

type NotebookModel = Awaited<ReturnType<NotebookService['findById']>>;
type NotebookEntryModel = Awaited<ReturnType<NotebookService['findEntryById']>>;
type BlockModel = Awaited<ReturnType<NotebookCanvasService['createBlock']>>;
type LinkModel = Awaited<ReturnType<NotebookCanvasService['createLink']>>;

@ApiTags('Lab Notebooks')
@ApiBearerAuth()
@Controller('notebooks')
@UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
export class NotebookController {
  constructor(
    private readonly notebookService: NotebookService,
    private readonly canvasService: NotebookCanvasService,
  ) {}

  // ──────────────── Notebook CRUD ────────────────

  @Get()
  @ApiOperation({ summary: 'List my lab notebooks' })
  @ApiCollectionResponse(NotebookDto)
  async findAll(
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<NotebookDto>> {
    const notebooks = await this.notebookService.findAll(organizationId, BigInt(user.id));
    return toCollection(notebooks.map((n) => this.toNotebookDto(n)));
  }

  // Static path — declared before `@Get(':id')` so it is not captured by the
  // numeric-id param route.
  @Get('review-queue')
  @ApiOperation({
    summary: 'Entries across the org awaiting a signature action by the current user (#482)',
  })
  @ApiCollectionResponse(NotebookEntryDto)
  async findReviewQueue(
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<NotebookEntryDto>> {
    const entries = await this.notebookService.findReviewQueue(organizationId, BigInt(user.id));
    return toCollection(entries.map((e) => this.toEntryDto(e)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my lab notebooks (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(NotebookDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<NotebookDto>> {
    const result = await this.notebookService.findPaged(
      organizationId,
      BigInt(user.id),
      page,
      size,
    );
    return toPage(
      result.content.map((n) => this.toNotebookDto(n)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search lab notebooks' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(NotebookDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<NotebookDto>> {
    const notebooks = await this.notebookService.search(organizationId, BigInt(user.id), query);
    return toCollection(notebooks.map((n) => this.toNotebookDto(n)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/paged')
  @ApiOperation({ summary: 'Search lab notebooks (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(NotebookDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<NotebookDto>> {
    const result = await this.notebookService.searchPaged(
      organizationId,
      BigInt(user.id),
      query,
      page,
      size,
    );
    return toPage(
      result.content.map((n) => this.toNotebookDto(n)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('export')
  @ApiOperation({ summary: 'Export lab notebooks as CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportCsv(@Res() reply: Response, @CurrentOrg() organizationId: bigint): Promise<void> {
    const csv = await this.notebookService.exportCsv(organizationId);
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="notebooks-export.csv"')
      .send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a lab notebook by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: NotebookDto })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<NotebookDto> {
    const notebook = await this.notebookService.findById(
      BigInt(id),
      organizationId,
      BigInt(user.id),
    );
    return this.toNotebookDto(notebook);
  }

  @Post()
  @ApiOperation({ summary: 'Create a lab notebook' })
  @ApiResponse({ status: 201, type: NotebookDto })
  async create(
    @Body() dto: CreateNotebookDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<NotebookDto> {
    const notebook = await this.notebookService.create(dto, organizationId, BigInt(user.id));
    return this.toNotebookDto(notebook);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a lab notebook' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: NotebookDto })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateNotebookDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<NotebookDto> {
    const notebook = await this.notebookService.update(
      BigInt(id),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toNotebookDto(notebook);
  }

  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete notebooks in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted notebooks' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.notebookService.batchDelete(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { deleted };
  }

  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore notebooks in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored notebooks' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.notebookService.batchRestore(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { restored };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a lab notebook (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204 })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.notebookService.delete(BigInt(id), organizationId, BigInt(user.id));
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted lab notebook' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: NotebookDto })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<NotebookDto> {
    const notebook = await this.notebookService.restore(
      BigInt(id),
      organizationId,
      BigInt(user.id),
    );
    return this.toNotebookDto(notebook);
  }

  // ──────────────── NotebookEntry (nested) ────────────────

  @Get(':notebookId/entries')
  @ApiOperation({ summary: 'List entries of a lab notebook' })
  @ApiParam({ name: 'notebookId', type: Number })
  @ApiCollectionResponse(NotebookEntryDto)
  async findAllEntries(
    @Param('notebookId', IdPipe) notebookId: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Collection<NotebookEntryDto>> {
    const entries = await this.notebookService.findAllEntries(BigInt(notebookId), organizationId);
    return toCollection(entries.map((e) => this.toEntryDto(e)));
  }

  @Post(':notebookId/entries')
  @ApiOperation({ summary: 'Create an entry in a lab notebook' })
  @ApiParam({ name: 'notebookId', type: Number })
  @ApiResponse({ status: 201, type: NotebookEntryDto })
  async createEntry(
    @Param('notebookId', IdPipe) notebookId: number,
    @Body() dto: CreateNotebookEntryDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<NotebookEntryDto> {
    const entry = await this.notebookService.createEntry(
      BigInt(notebookId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toEntryDto(entry);
  }

  @Get(':notebookId/entries/:entryId')
  @ApiOperation({ summary: 'Get an entry by ID' })
  @ApiParam({ name: 'notebookId', type: Number })
  @ApiParam({ name: 'entryId', type: Number })
  @ApiResponse({ status: 200, type: NotebookEntryDto })
  async findEntryById(
    @Param('notebookId', IdPipe) notebookId: number,
    @Param('entryId', IdPipe) entryId: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<NotebookEntryDto> {
    const entry = await this.notebookService.findEntryById(
      BigInt(notebookId),
      BigInt(entryId),
      organizationId,
    );
    return this.toEntryDto(entry);
  }

  @Put(':notebookId/entries/:entryId')
  @ApiOperation({ summary: 'Update an entry' })
  @ApiParam({ name: 'notebookId', type: Number })
  @ApiParam({ name: 'entryId', type: Number })
  @ApiResponse({ status: 200, type: NotebookEntryDto })
  async updateEntry(
    @Param('notebookId', IdPipe) notebookId: number,
    @Param('entryId', IdPipe) entryId: number,
    @Body() dto: UpdateNotebookEntryDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<NotebookEntryDto> {
    const entry = await this.notebookService.updateEntry(
      BigInt(notebookId),
      BigInt(entryId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toEntryDto(entry);
  }

  @Post(':notebookId/entries/:entryId/sign')
  @ApiOperation({
    summary:
      'Sign or counter-sign an entry — re-authentication at sign time (21 CFR Part 11, #477)',
  })
  @ApiParam({ name: 'notebookId', type: Number })
  @ApiParam({ name: 'entryId', type: Number })
  @ApiResponse({ status: 201, type: NotebookEntryDto })
  async signEntry(
    @Param('notebookId', IdPipe) notebookId: number,
    @Param('entryId', IdPipe) entryId: number,
    @Body() dto: SignEntryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<NotebookEntryDto> {
    // The signer's org + id both come from the authenticated principal; passing `user`
    // (cf. ModuleAccessController → getEffectiveAccessTier) keeps this within the
    // max-params=4 budget (AgDR-0025) without a new suppression.
    const entry = await this.notebookService.signEntry(
      { notebookId: BigInt(notebookId), entryId: BigInt(entryId) },
      user,
      dto,
    );
    return this.toEntryDto(entry);
  }

  @Delete(':notebookId/entries/:entryId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an entry (soft delete)' })
  @ApiParam({ name: 'notebookId', type: Number })
  @ApiParam({ name: 'entryId', type: Number })
  @ApiResponse({ status: 204 })
  async deleteEntry(
    @Param('notebookId', IdPipe) notebookId: number,
    @Param('entryId', IdPipe) entryId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.notebookService.deleteEntry(
      BigInt(notebookId),
      BigInt(entryId),
      organizationId,
      BigInt(user.id),
    );
  }

  @Patch(':notebookId/entries/:entryId/restore')
  @ApiOperation({ summary: 'Restore a deleted entry' })
  @ApiParam({ name: 'notebookId', type: Number })
  @ApiParam({ name: 'entryId', type: Number })
  @ApiResponse({ status: 200, type: NotebookEntryDto })
  async restoreEntry(
    @Param('notebookId', IdPipe) notebookId: number,
    @Param('entryId', IdPipe) entryId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<NotebookEntryDto> {
    const entry = await this.notebookService.restoreEntry(
      BigInt(notebookId),
      BigInt(entryId),
      organizationId,
      BigInt(user.id),
    );
    return this.toEntryDto(entry);
  }

  // ──────────────── Canvas (blocks + links + material usage) ────────────────
  // `:notebookId` stays in the path for REST nesting but is not bound — the
  // service scopes by entryId + org, keeping each handler within the 4-param cap.

  @Get(':notebookId/entries/:entryId/canvas')
  @ApiOperation({ summary: "Get an entry's block canvas" })
  @ApiParam({ name: 'notebookId', type: Number })
  @ApiParam({ name: 'entryId', type: Number })
  @ApiResponse({ status: 200, type: NotebookCanvasDto })
  async getCanvas(
    @Param('entryId', IdPipe) entryId: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<NotebookCanvasDto> {
    const { blocks, links } = await this.canvasService.getCanvas(BigInt(entryId), organizationId);
    return {
      blocks: blocks.map((b) => this.toBlockDto(b)),
      links: links.map((l) => this.toLinkDto(l)),
    };
  }

  @Post(':notebookId/entries/:entryId/blocks')
  @ApiOperation({ summary: 'Add a block to the canvas' })
  @ApiParam({ name: 'notebookId', type: Number })
  @ApiParam({ name: 'entryId', type: Number })
  @ApiResponse({ status: 201, type: NotebookBlockDto })
  async createBlock(
    @Param('entryId', IdPipe) entryId: number,
    @Body() dto: CreateBlockDto,
    @CurrentActor() actor: CurrentActorValue,
  ): Promise<NotebookBlockDto> {
    const block = await this.canvasService.createBlock(BigInt(entryId), dto, actor);
    return this.toBlockDto(block);
  }

  @Put(':notebookId/entries/:entryId/blocks/:blockId')
  @ApiOperation({ summary: 'Update a block (move / resize / edit)' })
  @ApiParam({ name: 'notebookId', type: Number })
  @ApiParam({ name: 'entryId', type: Number })
  @ApiParam({ name: 'blockId', type: Number })
  @ApiResponse({ status: 200, type: NotebookBlockDto })
  async updateBlock(
    @Param('entryId', IdPipe) entryId: number,
    @Param('blockId', IdPipe) blockId: number,
    @Body() dto: UpdateBlockDto,
    @CurrentOrg() organizationId: bigint,
  ): Promise<NotebookBlockDto> {
    const block = await this.canvasService.updateBlock(
      BigInt(entryId),
      BigInt(blockId),
      dto,
      organizationId,
    );
    return this.toBlockDto(block);
  }

  @Delete(':notebookId/entries/:entryId/blocks/:blockId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a block' })
  @ApiParam({ name: 'notebookId', type: Number })
  @ApiParam({ name: 'entryId', type: Number })
  @ApiParam({ name: 'blockId', type: Number })
  @ApiResponse({ status: 204 })
  async deleteBlock(
    @Param('entryId', IdPipe) entryId: number,
    @Param('blockId', IdPipe) blockId: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<void> {
    await this.canvasService.deleteBlock(BigInt(entryId), BigInt(blockId), organizationId);
  }

  @Post(':notebookId/entries/:entryId/links')
  @ApiOperation({ summary: 'Link two blocks' })
  @ApiParam({ name: 'notebookId', type: Number })
  @ApiParam({ name: 'entryId', type: Number })
  @ApiResponse({ status: 201, type: NotebookBlockLinkDto })
  async createLink(
    @Param('entryId', IdPipe) entryId: number,
    @Body() dto: CreateBlockLinkDto,
    @CurrentActor() actor: CurrentActorValue,
  ): Promise<NotebookBlockLinkDto> {
    const link = await this.canvasService.createLink(BigInt(entryId), dto, actor);
    return this.toLinkDto(link);
  }

  @Delete(':notebookId/entries/:entryId/links/:linkId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a link' })
  @ApiParam({ name: 'notebookId', type: Number })
  @ApiParam({ name: 'entryId', type: Number })
  @ApiParam({ name: 'linkId', type: Number })
  @ApiResponse({ status: 204 })
  async deleteLink(
    @Param('entryId', IdPipe) entryId: number,
    @Param('linkId', IdPipe) linkId: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<void> {
    await this.canvasService.deleteLink(BigInt(entryId), BigInt(linkId), organizationId);
  }

  @Post(':notebookId/entries/:entryId/blocks/:blockId/materials')
  @ApiOperation({ summary: 'Record a material usage (decrements inventory)' })
  @ApiParam({ name: 'notebookId', type: Number })
  @ApiParam({ name: 'entryId', type: Number })
  @ApiParam({ name: 'blockId', type: Number })
  @ApiResponse({ status: 201, type: NotebookBlockDto })
  async addMaterialUsage(
    @Param('entryId', IdPipe) entryId: number,
    @Param('blockId', IdPipe) blockId: number,
    @Body() dto: CreateMaterialUsageDto,
    @CurrentActor() actor: CurrentActorValue,
  ): Promise<NotebookBlockDto> {
    const block = await this.canvasService.addMaterialUsage(
      BigInt(entryId),
      BigInt(blockId),
      dto,
      actor,
    );
    return this.toBlockDto(block);
  }

  @Delete(':notebookId/entries/:entryId/blocks/:blockId/materials/:usageId')
  @ApiOperation({ summary: 'Delete a material usage (restocks inventory)' })
  @ApiParam({ name: 'notebookId', type: Number })
  @ApiParam({ name: 'entryId', type: Number })
  @ApiParam({ name: 'blockId', type: Number })
  @ApiParam({ name: 'usageId', type: Number })
  @ApiResponse({ status: 200, type: NotebookBlockDto })
  async deleteMaterialUsage(
    @Param('entryId', IdPipe) entryId: number,
    @Param('blockId', IdPipe) blockId: number,
    @Param('usageId', IdPipe) usageId: number,
    @CurrentActor() actor: CurrentActorValue,
  ): Promise<NotebookBlockDto> {
    const block = await this.canvasService.deleteMaterialUsage(
      BigInt(entryId),
      BigInt(blockId),
      BigInt(usageId),
      actor,
    );
    return this.toBlockDto(block);
  }

  // ──────────────── Mappers ────────────────

  private toBlockDto(block: BlockModel): NotebookBlockDto {
    const dto = new NotebookBlockDto();
    dto.id = Number(block.id);
    dto.entryId = Number(block.entryId);
    dto.type = block.type;
    dto.number = block.number;
    dto.label = block.label;
    dto.content = block.content;
    dto.x = block.x;
    dto.y = block.y;
    dto.width = block.width;
    dto.height = block.height;
    dto.usages = block.usages.map((u) => this.toUsageDto(u));
    dto.createdAt = block.createdAt;
    dto.updatedAt = block.updatedAt;
    return dto;
  }

  private toUsageDto(usage: BlockModel['usages'][number]): MaterialUsageDto {
    const dto = new MaterialUsageDto();
    dto.id = Number(usage.id);
    dto.blockId = Number(usage.blockId);
    dto.inventoryItemId = Number(usage.inventoryItemId);
    dto.itemName = usage.itemName;
    dto.quantity = usage.quantity;
    dto.unit = usage.unit;
    dto.createdAt = usage.createdAt;
    return dto;
  }

  private toLinkDto(link: LinkModel): NotebookBlockLinkDto {
    const dto = new NotebookBlockLinkDto();
    dto.id = Number(link.id);
    dto.entryId = Number(link.entryId);
    dto.sourceBlockId = Number(link.sourceBlockId);
    dto.targetBlockId = Number(link.targetBlockId);
    dto.label = link.label;
    return dto;
  }

  private toNotebookDto(notebook: NotebookModel): NotebookDto {
    const dto = new NotebookDto();
    dto.id = Number(notebook.id);
    dto.name = notebook.name;
    dto.description = notebook.description;
    dto.entryCount = notebook._count.entries;
    dto.collectionId = notebook.collectionId ? Number(notebook.collectionId) : null;
    dto.organizationId = Number(notebook.organizationId);
    dto.createdById = notebook.createdById ? Number(notebook.createdById) : null;
    dto.deletedAt = notebook.deletedAt;
    dto.createdAt = notebook.createdAt;
    dto.updatedAt = notebook.updatedAt;
    return dto;
  }

  private toEntryDto(entry: NotebookEntryModel): NotebookEntryDto {
    const dto = new NotebookEntryDto();
    dto.id = Number(entry.id);
    dto.notebookId = Number(entry.notebookId);
    dto.title = entry.title;
    dto.content = entry.content;
    dto.entryDate = entry.entryDate;
    dto.tags = entry.tags
      ? entry.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [];
    dto.template = entry.template;
    dto.status = entry.status;
    dto.signedBy = entry.signedBy ? Number(entry.signedBy) : null;
    dto.signedAt = entry.signedAt;
    dto.counterSignedBy = entry.counterSignedBy ? Number(entry.counterSignedBy) : null;
    dto.counterSignedAt = entry.counterSignedAt;
    dto.projectId = entry.projectId ? Number(entry.projectId) : null;
    dto.assigneeId = entry.assigneeId ? Number(entry.assigneeId) : null;
    dto.alertPriority = entry.alertPriority;
    dto.dueDate = entry.dueDate;
    dto.linkedEquipmentIds = Array.isArray(entry.linkedEquipmentIds)
      ? (entry.linkedEquipmentIds as number[])
      : null;
    dto.organizationId = Number(entry.organizationId);
    dto.createdById = entry.createdById ? Number(entry.createdById) : null;
    dto.deletedAt = entry.deletedAt;
    dto.createdAt = entry.createdAt;
    dto.updatedAt = entry.updatedAt;
    return dto;
  }
}
