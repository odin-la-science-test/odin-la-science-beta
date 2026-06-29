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
import { CreateStorageLocationDto } from './dto/create-storage-location.dto';
import { StorageLocationDto } from './dto/storage-location.dto';
import { UpdateStorageLocationDto } from './dto/update-storage-location.dto';
import { StorageLocationService } from './storage-location.service';

type StorageLocationModel = Awaited<ReturnType<StorageLocationService['findById']>>;

@ApiTags('Storage Locations')
@ApiBearerAuth()
@Controller('storage-locations')
@UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
export class StorageLocationController {
  constructor(private readonly storageLocationService: StorageLocationService) {}

  @Get()
  @ApiOperation({ summary: 'List my storage locations' })
  @ApiCollectionResponse(StorageLocationDto)
  async findAll(@CurrentOrg() organizationId: bigint): Promise<Collection<StorageLocationDto>> {
    const entries = await this.storageLocationService.findAllByOwner(organizationId);
    return toCollection(await Promise.all(entries.map((e) => this.toDto(e, organizationId))));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my storage locations (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(StorageLocationDto)
  async findPaged(
    @CurrentOrg() organizationId: bigint,
    @Query('page', PagePipe) page = 0,
    @Query('size', SizePipe) size = 20,
  ): Promise<Page<StorageLocationDto>> {
    const result = await this.storageLocationService.findPagedByOwner(organizationId, page, size);
    return toPage(await Promise.all(result.content.map((e) => this.toDto(e, organizationId))), {
      totalElements: result.totalElements,
      page,
      size,
    });
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search storage locations' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(StorageLocationDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Collection<StorageLocationDto>> {
    const entries = await this.storageLocationService.search(organizationId, query);
    return toCollection(await Promise.all(entries.map((e) => this.toDto(e, organizationId))));
  }

  @Get('export')
  @ApiOperation({ summary: 'Export storage locations as CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportCsv(@Res() reply: Response, @CurrentOrg() organizationId: bigint): Promise<void> {
    const csv = await this.storageLocationService.exportCsv(organizationId);
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="storage-locations-export.csv"')
      .send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a storage location by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: StorageLocationDto })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<StorageLocationDto> {
    const entry = await this.storageLocationService.findById(BigInt(id), organizationId);
    return this.toDto(entry, organizationId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a storage location' })
  @ApiResponse({ status: 201, type: StorageLocationDto })
  async create(
    @Body() dto: CreateStorageLocationDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<StorageLocationDto> {
    const entry = await this.storageLocationService.create(dto, organizationId, BigInt(user.id));
    return this.toDto(entry, organizationId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a storage location' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: StorageLocationDto })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateStorageLocationDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<StorageLocationDto> {
    const entry = await this.storageLocationService.update(
      BigInt(id),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toDto(entry, organizationId);
  }

  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete storage locations in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted locations' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.storageLocationService.batchDelete(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { deleted };
  }

  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore storage locations in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored locations' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.storageLocationService.batchRestore(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { restored };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a storage location (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.storageLocationService.delete(BigInt(id), organizationId, BigInt(user.id));
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted storage location' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: StorageLocationDto })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<StorageLocationDto> {
    const entry = await this.storageLocationService.restore(
      BigInt(id),
      organizationId,
      BigInt(user.id),
    );
    return this.toDto(entry, organizationId);
  }

  private async toDto(
    entry: StorageLocationModel,
    organizationId: bigint,
  ): Promise<StorageLocationDto> {
    const dto = new StorageLocationDto();
    dto.id = Number(entry.id);
    dto.name = entry.name;
    dto.code = entry.code;
    dto.type = entry.type;
    dto.parentLocationId = entry.parentLocationId ? Number(entry.parentLocationId) : null;
    dto.temperature = entry.temperature;
    dto.description = entry.description;
    dto.fullPath = await this.storageLocationService.computeFullPath(entry, organizationId);
    dto.createdAt = entry.createdAt;
    dto.updatedAt = entry.updatedAt;
    return dto;
  }
}
