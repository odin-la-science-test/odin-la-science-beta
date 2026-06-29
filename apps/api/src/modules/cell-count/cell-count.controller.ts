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
import { CellCountService } from './cell-count.service';
import { CellCountDto } from './dto/cell-count.dto';
import { CreateCellCountDto } from './dto/create-cell-count.dto';
import { UpdateCellCountDto } from './dto/update-cell-count.dto';

type CellCountModel = Awaited<ReturnType<CellCountService['findById']>>;

@ApiTags('CellCounts')
@ApiBearerAuth()
@Controller('cell-counts')
@UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
export class CellCountController {
  constructor(private readonly cellCountService: CellCountService) {}

  @Get()
  @ApiOperation({ summary: 'List my cell counts' })
  @ApiCollectionResponse(CellCountDto)
  async findAll(@CurrentOrg() organizationId: bigint): Promise<Collection<CellCountDto>> {
    const entries = await this.cellCountService.findAllByOwner(organizationId);
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my cell counts (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(CellCountDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Page<CellCountDto>> {
    const result = await this.cellCountService.findPagedByOwner(organizationId, page, size);
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search cell counts' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(CellCountDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Collection<CellCountDto>> {
    const entries = await this.cellCountService.search(organizationId, query);
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/paged')
  @ApiOperation({
    summary: 'Search cell counts (paginated)',
  })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(CellCountDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Page<CellCountDto>> {
    const result = await this.cellCountService.searchPaged(organizationId, query, page, size);
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('export')
  @ApiOperation({ summary: 'Export cell counts as CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportCsv(@Res() reply: Response, @CurrentOrg() organizationId: bigint): Promise<void> {
    const csv = await this.cellCountService.exportCsv(organizationId);
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="cell-counts-export.csv"')
      .send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a cell count by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: CellCountDto })
  @ApiResponse({ status: 404, description: 'Count not found' })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<CellCountDto> {
    const entry = await this.cellCountService.findById(BigInt(id), organizationId);
    return this.toDto(entry);
  }

  @Post()
  @ApiOperation({ summary: 'Create a cell count' })
  @ApiResponse({ status: 201, type: CellCountDto })
  async create(
    @Body() dto: CreateCellCountDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<CellCountDto> {
    const entry = await this.cellCountService.create(dto, organizationId, BigInt(user.id));
    return this.toDto(entry);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a cell count' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: CellCountDto })
  @ApiResponse({ status: 404, description: 'Count not found' })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateCellCountDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<CellCountDto> {
    const entry = await this.cellCountService.update(
      BigInt(id),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toDto(entry);
  }

  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete cell counts in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted cell counts' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.cellCountService.batchDelete(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { deleted };
  }

  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore cell counts in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored cell counts' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.cellCountService.batchRestore(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { restored };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a cell count (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'Count not found' })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.cellCountService.delete(BigInt(id), organizationId, BigInt(user.id));
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted cell count' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: CellCountDto })
  @ApiResponse({ status: 404, description: 'Count not found' })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<CellCountDto> {
    const entry = await this.cellCountService.restore(BigInt(id), organizationId, BigInt(user.id));
    return this.toDto(entry);
  }

  private toDto(entry: CellCountModel): CellCountDto {
    const dto = new CellCountDto();
    dto.id = Number(entry.id);
    dto.date = entry.date;
    dto.sampleId = entry.sampleId;
    dto.totalWbc = entry.totalWbc;
    dto.neutrophils = entry.neutrophils;
    dto.eosinophils = entry.eosinophils;
    dto.basophils = entry.basophils;
    dto.monocytes = entry.monocytes;
    dto.lymphocytes = entry.lymphocytes;
    dto.erythrocytes = entry.erythrocytes == null ? null : Number(entry.erythrocytes);
    dto.platelets = entry.platelets == null ? null : Number(entry.platelets);
    dto.concentration = entry.concentration;
    dto.volume = entry.volume;
    dto.dilutionFactor = entry.dilutionFactor;
    dto.erythrocyteAnomalies = entry.erythrocyteAnomalies;
    dto.leukocyteAnomalies = entry.leukocyteAnomalies;
    dto.notes = entry.notes;
    dto.createdAt = entry.createdAt;
    dto.updatedAt = entry.updatedAt;
    return dto;
  }
}
