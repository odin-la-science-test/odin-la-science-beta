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
import { CreateEquipmentDto } from './dto/create-equipment.dto';
import { EquipmentDto } from './dto/equipment.dto';
import { UpdateEquipmentDto } from './dto/update-equipment.dto';
import { EquipmentService } from './equipment.service';

type EquipmentModel = Awaited<ReturnType<EquipmentService['findById']>>;

@ApiTags('Equipment')
@ApiBearerAuth()
@Controller('equipment')
@UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
export class EquipmentController {
  constructor(private readonly equipmentService: EquipmentService) {}

  @Get()
  @ApiOperation({ summary: 'List my equipment' })
  @ApiCollectionResponse(EquipmentDto)
  async findAll(
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<EquipmentDto>> {
    const items = await this.equipmentService.findAll(organizationId, BigInt(user.id));
    return toCollection(await Promise.all(items.map((e) => this.toDto(e, organizationId))));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my equipment (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(EquipmentDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<EquipmentDto>> {
    const result = await this.equipmentService.findPaged(
      organizationId,
      BigInt(user.id),
      page,
      size,
    );
    return toPage(await Promise.all(result.content.map((e) => this.toDto(e, organizationId))), {
      totalElements: result.totalElements,
      page,
      size,
    });
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search equipment' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(EquipmentDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<EquipmentDto>> {
    const items = await this.equipmentService.search(organizationId, BigInt(user.id), query);
    return toCollection(await Promise.all(items.map((e) => this.toDto(e, organizationId))));
  }

  @Get('export')
  @ApiOperation({ summary: 'Export equipment as CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportCsv(@Res() reply: Response, @CurrentOrg() organizationId: bigint): Promise<void> {
    const csv = await this.equipmentService.exportCsv(organizationId);
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="equipment-export.csv"')
      .send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an equipment by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: EquipmentDto })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<EquipmentDto> {
    const item = await this.equipmentService.findById(BigInt(id), organizationId, BigInt(user.id));
    return this.toDto(item, organizationId);
  }

  @Post()
  @ApiOperation({ summary: 'Create an equipment' })
  @ApiResponse({ status: 201, type: EquipmentDto })
  async create(
    @Body() dto: CreateEquipmentDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<EquipmentDto> {
    const item = await this.equipmentService.create(dto, organizationId, BigInt(user.id));
    return this.toDto(item, organizationId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update an equipment' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: EquipmentDto })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateEquipmentDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<EquipmentDto> {
    const item = await this.equipmentService.update(
      BigInt(id),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toDto(item, organizationId);
  }

  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete equipment in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted equipment' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.equipmentService.batchDelete(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { deleted };
  }

  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore equipment in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored equipment' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.equipmentService.batchRestore(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { restored };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an equipment (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.equipmentService.delete(BigInt(id), organizationId, BigInt(user.id));
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted equipment' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: EquipmentDto })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<EquipmentDto> {
    const item = await this.equipmentService.restore(BigInt(id), organizationId, BigInt(user.id));
    return this.toDto(item, organizationId);
  }

  private async toDto(item: EquipmentModel, organizationId: bigint): Promise<EquipmentDto> {
    const dto = new EquipmentDto();
    dto.id = Number(item.id);
    dto.name = item.name;
    dto.type = item.type;
    dto.brand = item.brand;
    dto.model = item.model;
    dto.serialNumber = item.serialNumber;
    dto.status = item.status;
    dto.nextMaintenanceDate = item.nextMaintenanceDate;
    dto.locationId = item.locationId ? Number(item.locationId) : null;
    dto.notes = item.notes;
    dto.collectionId = item.collectionId ? Number(item.collectionId) : null;
    const paths = await this.equipmentService.computeLocationFullPath(
      item.locationId,
      organizationId,
    );
    dto.fullPath = paths.fullPath;
    dto.fullPathNames = paths.fullPathNames;
    dto.createdAt = item.createdAt;
    dto.updatedAt = item.updatedAt;
    return dto;
  }
}
