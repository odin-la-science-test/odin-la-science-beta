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
import { AnnotationService } from './annotation.service';
import { AnnotationDto } from './dto/annotation.dto';
import { CreateAnnotationDto } from './dto/create-annotation.dto';
import { UpdateAnnotationDto } from './dto/update-annotation.dto';

type AnnotationModel = Awaited<ReturnType<AnnotationService['findById']>>;

@ApiTags('Annotations')
@ApiBearerAuth()
@Controller('annotations')
@UseGuards(JwtAuthGuard)
export class AnnotationController {
  constructor(private readonly annotationService: AnnotationService) {}

  @Get()
  @ApiOperation({ summary: 'List my annotations' })
  @ApiCollectionResponse(AnnotationDto)
  async findAll(@CurrentUser() user: AuthUser): Promise<Collection<AnnotationDto>> {
    const entries = await this.annotationService.findAllByOwner(BigInt(user.id));
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my annotations (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(AnnotationDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<AnnotationDto>> {
    const result = await this.annotationService.findPagedByOwner(BigInt(user.id), page, size);
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('search')
  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Search annotations' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(AnnotationDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<AnnotationDto>> {
    const entries = await this.annotationService.search(BigInt(user.id), query.slice(0, 100));
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('search/paged')
  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Search annotations (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(AnnotationDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<AnnotationDto>> {
    const result = await this.annotationService.searchPaged(
      BigInt(user.id),
      query.slice(0, 100),
      page,
      size,
    );
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('entity/:entityType/:entityId')
  @ApiOperation({ summary: 'Annotations for a specific entity' })
  @ApiParam({ name: 'entityType', type: 'string' })
  @ApiParam({ name: 'entityId', type: Number })
  @ApiCollectionResponse(AnnotationDto)
  async findByEntity(
    @Param('entityType', ParseEntityTypePipe) entityType: string,
    @Param('entityId', IdPipe) entityId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<AnnotationDto>> {
    const entries = await this.annotationService.findByEntity(
      entityType,
      BigInt(entityId),
      BigInt(user.id),
    );
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an annotation by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: AnnotationDto })
  @ApiResponse({ status: 404, description: 'Annotation not found' })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<AnnotationDto> {
    const entry = await this.annotationService.findById(BigInt(id), BigInt(user.id));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post()
  @ApiOperation({ summary: 'Create an annotation' })
  @ApiResponse({ status: 201, type: AnnotationDto })
  async create(
    @Body() dto: CreateAnnotationDto,
    @CurrentUser() user: AuthUser,
  ): Promise<AnnotationDto> {
    const entry = await this.annotationService.create(dto, BigInt(user.id));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Put(':id')
  @ApiOperation({ summary: 'Update an annotation' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: AnnotationDto })
  @ApiResponse({ status: 404, description: 'Annotation not found' })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateAnnotationDto,
    @CurrentUser() user: AuthUser,
  ): Promise<AnnotationDto> {
    const entry = await this.annotationService.update(BigInt(id), dto, BigInt(user.id));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an annotation (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'Annotation not found' })
  async delete(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser): Promise<void> {
    await this.annotationService.delete(BigInt(id), BigInt(user.id));
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore an annotation' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: AnnotationDto })
  @ApiResponse({ status: 404, description: 'Annotation not found' })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<AnnotationDto> {
    const entry = await this.annotationService.restore(BigInt(id), BigInt(user.id));
    return this.toDto(entry);
  }

  private toDto(entry: AnnotationModel): AnnotationDto {
    const dto = new AnnotationDto();
    dto.id = Number(entry.id);
    dto.entityType = entry.entityType;
    dto.entityId = Number(entry.entityId);
    dto.content = entry.content;
    dto.color = entry.color;
    dto.ownerId = Number(entry.ownerId);
    dto.createdAt = entry.createdAt;
    dto.updatedAt = entry.updatedAt;
    return dto;
  }
}
