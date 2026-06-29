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
import { CreateInventoryItemDto } from './dto/create-inventory-item.dto';
import { InventoryItemDto } from './dto/inventory-item.dto';
import { UpdateInventoryItemDto } from './dto/update-inventory-item.dto';
import { InventoryService } from './inventory.service';

type InventoryItemModel = Awaited<ReturnType<InventoryService['findById']>>;

@ApiTags('Inventory')
@ApiBearerAuth()
@Controller('inventory/items')
@UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  @ApiOperation({ summary: 'List my inventory items' })
  @ApiCollectionResponse(InventoryItemDto)
  async findAll(
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<InventoryItemDto>> {
    const items = await this.inventoryService.findAll(organizationId, BigInt(user.id));
    return toCollection(await Promise.all(items.map((e) => this.toDto(e))));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my inventory items (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(InventoryItemDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<InventoryItemDto>> {
    const result = await this.inventoryService.findPaged(
      organizationId,
      BigInt(user.id),
      page,
      size,
    );
    return toPage(await Promise.all(result.content.map((e) => this.toDto(e))), {
      totalElements: result.totalElements,
      page,
      size,
    });
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search inventory items' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(InventoryItemDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<InventoryItemDto>> {
    const items = await this.inventoryService.search(organizationId, BigInt(user.id), query);
    return toCollection(await Promise.all(items.map((e) => this.toDto(e))));
  }

  @Get('export')
  @ApiOperation({ summary: 'Export inventory as CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportCsv(@Res() reply: Response, @CurrentOrg() organizationId: bigint): Promise<void> {
    const csv = await this.inventoryService.exportCsv(organizationId);
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="inventory-export.csv"')
      .send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an inventory item by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: InventoryItemDto })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<InventoryItemDto> {
    const item = await this.inventoryService.findById(BigInt(id), organizationId, BigInt(user.id));
    return this.toDto(item);
  }

  @Post()
  @ApiOperation({ summary: 'Create an inventory item' })
  @ApiResponse({ status: 201, type: InventoryItemDto })
  async create(
    @Body() dto: CreateInventoryItemDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<InventoryItemDto> {
    const item = await this.inventoryService.create(dto, organizationId, BigInt(user.id));
    return this.toDto(item);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update an inventory item' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: InventoryItemDto })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateInventoryItemDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<InventoryItemDto> {
    const item = await this.inventoryService.update(
      BigInt(id),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toDto(item);
  }

  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete inventory items in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted items' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.inventoryService.batchDelete(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { deleted };
  }

  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore inventory items in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored items' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.inventoryService.batchRestore(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { restored };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an inventory item (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'Inventory item not found' })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.inventoryService.delete(BigInt(id), organizationId, BigInt(user.id));
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted inventory item' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: InventoryItemDto })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<InventoryItemDto> {
    const item = await this.inventoryService.restore(BigInt(id), organizationId, BigInt(user.id));
    return this.toDto(item);
  }

  private async toDto(item: InventoryItemModel): Promise<InventoryItemDto> {
    const dto = new InventoryItemDto();
    dto.id = Number(item.id);
    dto.name = item.name;
    dto.type = item.type;
    dto.quantity = item.quantity;
    dto.unit = item.unit;
    dto.minQuantity = item.minQuantity;
    dto.lotNumber = item.lotNumber;
    dto.supplier = item.supplier;
    dto.expirationDate = item.expirationDate;
    dto.storageLocationId = item.storageLocationId ? Number(item.storageLocationId) : null;
    dto.notes = item.notes;
    dto.collectionId = item.collectionId ? Number(item.collectionId) : null;
    dto.fullPath = await this.inventoryService.computeLocationFullPath(
      item.storageLocationId,
      item.organizationId,
    );
    dto.lowStock = item.minQuantity !== null && item.quantity <= item.minQuantity;
    dto.createdAt = item.createdAt;
    dto.updatedAt = item.updatedAt;
    return dto;
  }
}
