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

import { CurrentOrg } from '../../auth/current-org.decorator';
import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { ApiPageResponse, type Page, toPage } from '../../common/dto/page.dto';
import { IdPipe, PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { ParseEntityTypePipe } from '../module-access/entity-vocabulary';
import { CanvasLayoutService } from './canvas-layout.service';
import { CreateEntityLinkDto } from './dto/create-entity-link.dto';
import { CanvasLayoutDto, EntityLinkDto } from './dto/entity-link.dto';
import { UpsertCanvasLayoutDto } from './dto/query-entity-link.dto';
import { EntityLinkService } from './entity-link.service';

// Model types derived from the service return types — avoids a direct
// `@prisma/client` import in the controller (no-controller-to-prisma, AgDR-0023);
// the same pattern AnnotationController uses.
type EntityLinkModel = Awaited<ReturnType<EntityLinkService['findById']>>;
type CanvasLayoutModel = Awaited<ReturnType<CanvasLayoutService['upsert']>>;

@ApiTags('Entity Links')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard)
export class EntityLinkController {
  constructor(
    private readonly entityLinkService: EntityLinkService,
    private readonly canvasLayoutService: CanvasLayoutService,
  ) {}

  @Get('entity-links')
  @ApiOperation({ summary: 'List my entity-link edges' })
  @ApiCollectionResponse(EntityLinkDto)
  async findAll(@CurrentUser() user: AuthUser): Promise<Collection<EntityLinkDto>> {
    const edges = await this.entityLinkService.findAllByOwner(BigInt(user.id));
    return toCollection(edges.map((e) => this.toDto(e)));
  }

  @Get('entity-links/paged')
  @ApiOperation({ summary: 'List my entity-link edges (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(EntityLinkDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<EntityLinkDto>> {
    const result = await this.entityLinkService.findPagedByOwner(BigInt(user.id), page, size);
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('entity-links/search')
  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Search entity-link edges' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(EntityLinkDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<EntityLinkDto>> {
    const edges = await this.entityLinkService.search(BigInt(user.id), query.slice(0, 100));
    return toCollection(edges.map((e) => this.toDto(e)));
  }

  @Get('entity-links/by-entity/:entityType/:entityId')
  @ApiOperation({
    summary: 'Edges touching a specific entity (both directions)',
  })
  @ApiParam({ name: 'entityType', type: 'string' })
  @ApiParam({ name: 'entityId', type: Number })
  @ApiCollectionResponse(EntityLinkDto)
  async findByEntity(
    @Param('entityType', ParseEntityTypePipe) entityType: string,
    @Param('entityId', IdPipe) entityId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<EntityLinkDto>> {
    const edges = await this.entityLinkService.findByEntity(
      entityType,
      BigInt(entityId),
      BigInt(user.id),
    );
    return toCollection(edges.map((e) => this.toDto(e)));
  }

  @Get('entity-links/:id')
  @ApiOperation({ summary: 'Get an entity-link edge by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: EntityLinkDto })
  @ApiResponse({ status: 404, description: 'EntityLink not found' })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<EntityLinkDto> {
    const edge = await this.entityLinkService.findById(BigInt(id), BigInt(user.id));
    return this.toDto(edge);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post('entity-links')
  @ApiOperation({
    summary: 'Create a directed edge (both-endpoints ownership enforced)',
  })
  @ApiResponse({ status: 201, type: EntityLinkDto })
  @ApiResponse({
    status: 403,
    description: 'Caller does not own one or both endpoints',
  })
  async create(
    @Body() dto: CreateEntityLinkDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrg() orgId: bigint,
  ): Promise<EntityLinkDto> {
    const edge = await this.entityLinkService.create(dto, BigInt(user.id), orgId);
    return this.toDto(edge);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete('entity-links/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an entity-link edge (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'EntityLink not found' })
  async delete(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser): Promise<void> {
    await this.entityLinkService.delete(BigInt(id), BigInt(user.id));
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch('entity-links/:id/restore')
  @ApiOperation({ summary: 'Restore a soft-deleted entity-link edge' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: EntityLinkDto })
  @ApiResponse({ status: 404, description: 'EntityLink not found' })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<EntityLinkDto> {
    const edge = await this.entityLinkService.restore(BigInt(id), BigInt(user.id));
    return this.toDto(edge);
  }

  @Get('canvas-layouts/:canvasKey')
  @ApiOperation({ summary: 'My node positions for a canvas' })
  @ApiParam({ name: 'canvasKey', type: 'string' })
  @ApiCollectionResponse(CanvasLayoutDto)
  async findCanvasLayout(
    @Param('canvasKey') canvasKey: string,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<CanvasLayoutDto>> {
    const layouts = await this.canvasLayoutService.findByCanvas(BigInt(user.id), canvasKey);
    return toCollection(layouts.map((l) => this.toLayoutDto(l)));
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Put('canvas-layouts')
  @ApiOperation({ summary: 'Upsert a node position (per-user view state)' })
  @ApiResponse({ status: 200, type: CanvasLayoutDto })
  async upsertCanvasLayout(
    @Body() dto: UpsertCanvasLayoutDto,
    @CurrentUser() user: AuthUser,
  ): Promise<CanvasLayoutDto> {
    const layout = await this.canvasLayoutService.upsert(dto, BigInt(user.id));
    return this.toLayoutDto(layout);
  }

  private toDto(edge: EntityLinkModel): EntityLinkDto {
    const dto = new EntityLinkDto();
    dto.id = Number(edge.id);
    dto.sourceType = edge.sourceType;
    dto.sourceId = Number(edge.sourceId);
    dto.targetType = edge.targetType;
    dto.targetId = Number(edge.targetId);
    dto.linkType = edge.linkType;
    dto.metadata = (edge.metadata as Record<string, unknown> | null) ?? null;
    dto.ownerId = Number(edge.ownerId);
    dto.createdAt = edge.createdAt;
    dto.updatedAt = edge.updatedAt;
    return dto;
  }

  private toLayoutDto(layout: CanvasLayoutModel): CanvasLayoutDto {
    const dto = new CanvasLayoutDto();
    dto.canvasKey = layout.canvasKey;
    dto.entityType = layout.entityType;
    dto.entityId = Number(layout.entityId);
    dto.x = layout.x;
    dto.y = layout.y;
    dto.width = layout.width;
    dto.height = layout.height;
    dto.updatedAt = layout.updatedAt;
    return dto;
  }
}
