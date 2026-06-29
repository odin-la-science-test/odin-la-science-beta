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
import { CreateOosAlertDto } from './dto/create-oos-alert.dto';
import { InvestigateOosAlertDto } from './dto/investigate-oos-alert.dto';
import { OosAlertDto } from './dto/oos-alert.dto';
import { ResolveOosAlertDto } from './dto/resolve-oos-alert.dto';
import { UpdateOosAlertDto } from './dto/update-oos-alert.dto';
import { OosAlertService } from './oos-alert.service';

const ALERT_NOT_FOUND = 'Alert not found';

type OosAlertModel = Awaited<ReturnType<OosAlertService['findById']>>;

@ApiTags('OosAlerts')
@ApiBearerAuth()
@Controller('oos-alerts')
@UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
export class OosAlertController {
  constructor(private readonly oosAlertService: OosAlertService) {}

  @Get()
  @ApiOperation({ summary: 'List my OOS alerts' })
  @ApiCollectionResponse(OosAlertDto)
  async findAll(@CurrentOrg() organizationId: bigint): Promise<Collection<OosAlertDto>> {
    const entries = await this.oosAlertService.findAllByOwner(organizationId);
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my OOS alerts (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(OosAlertDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Page<OosAlertDto>> {
    const result = await this.oosAlertService.findPagedByOwner(organizationId, page, size);
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search OOS alerts' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(OosAlertDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Collection<OosAlertDto>> {
    const entries = await this.oosAlertService.search(organizationId, query);
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/paged')
  @ApiOperation({ summary: 'Search OOS alerts (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(OosAlertDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Page<OosAlertDto>> {
    const result = await this.oosAlertService.searchPaged(organizationId, query, page, size);
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('export')
  @ApiOperation({ summary: 'Export OOS alerts as CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportCsv(@Res() reply: Response, @CurrentOrg() organizationId: bigint): Promise<void> {
    const csv = await this.oosAlertService.exportCsv(organizationId);
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="oos-alerts-export.csv"')
      .send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an OOS alert by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: OosAlertDto })
  @ApiResponse({ status: 404, description: ALERT_NOT_FOUND })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<OosAlertDto> {
    const entry = await this.oosAlertService.findById(BigInt(id), organizationId);
    return this.toDto(entry);
  }

  @Post()
  @ApiOperation({ summary: 'Create an OOS alert' })
  @ApiResponse({ status: 201, type: OosAlertDto })
  async create(
    @Body() dto: CreateOosAlertDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<OosAlertDto> {
    const entry = await this.oosAlertService.create(dto, organizationId, BigInt(user.id));
    return this.toDto(entry);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update an OOS alert' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: OosAlertDto })
  @ApiResponse({ status: 404, description: ALERT_NOT_FOUND })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateOosAlertDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<OosAlertDto> {
    const entry = await this.oosAlertService.update(
      BigInt(id),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toDto(entry);
  }

  @Patch(':id/investigate')
  @ApiOperation({ summary: 'Set an OOS alert to investigating status' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: OosAlertDto })
  @ApiResponse({ status: 400, description: 'Invalid status transition' })
  @ApiResponse({ status: 404, description: ALERT_NOT_FOUND })
  async investigate(
    @Param('id', IdPipe) id: number,
    @Body() body: InvestigateOosAlertDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<OosAlertDto> {
    const entry = await this.oosAlertService.investigate(
      BigInt(id),
      organizationId,
      BigInt(user.id),
      body.notes,
    );
    return this.toDto(entry);
  }

  @Patch(':id/resolve')
  @ApiOperation({ summary: 'Resolve an OOS alert' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: OosAlertDto })
  @ApiResponse({ status: 400, description: 'Invalid status transition' })
  @ApiResponse({ status: 404, description: ALERT_NOT_FOUND })
  async resolve(
    @Param('id', IdPipe) id: number,
    @Body() body: ResolveOosAlertDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<OosAlertDto> {
    const entry = await this.oosAlertService.resolve(
      BigInt(id),
      organizationId,
      BigInt(user.id),
      body.resolvedBy,
      body.notes,
    );
    return this.toDto(entry);
  }

  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete OOS alerts in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted OOS alerts' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.oosAlertService.batchDelete(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { deleted };
  }

  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore OOS alerts in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored OOS alerts' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.oosAlertService.batchRestore(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { restored };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an OOS alert (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: ALERT_NOT_FOUND })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.oosAlertService.delete(BigInt(id), organizationId, BigInt(user.id));
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted OOS alert' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: OosAlertDto })
  @ApiResponse({ status: 404, description: ALERT_NOT_FOUND })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<OosAlertDto> {
    const entry = await this.oosAlertService.restore(BigInt(id), organizationId, BigInt(user.id));
    return this.toDto(entry);
  }

  private toDto(entry: OosAlertModel): OosAlertDto {
    const dto = new OosAlertDto();
    dto.id = Number(entry.id);
    dto.sourceModule = entry.sourceModule;
    dto.entityId = Number(entry.entityId);
    dto.parameter = entry.parameter;
    dto.expectedMin = entry.expectedMin;
    dto.expectedMax = entry.expectedMax;
    dto.actualValue = entry.actualValue;
    dto.status = entry.status;
    dto.investigationNotes = entry.investigationNotes;
    dto.resolvedBy = entry.resolvedBy;
    dto.resolvedAt = entry.resolvedAt;
    dto.detectedAt = entry.detectedAt;
    dto.createdAt = entry.createdAt;
    dto.updatedAt = entry.updatedAt;
    return dto;
  }
}
