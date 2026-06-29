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
import { SignChallengeDto } from '../signatures/dto/sign-challenge.dto';
import { CreateStandardProcedureDto } from './dto/create-sop.dto';
import { StandardProcedureDto } from './dto/sop.dto';
import {
  ApproveSopDto,
  UpdateSopStatusDto,
  UpdateStandardProcedureDto,
} from './dto/update-sop.dto';
import { SopService } from './sop.service';

type StandardProcedureModel = Awaited<ReturnType<SopService['findById']>>;

const PROCEDURE_NOT_FOUND = 'Procedure not found';

@ApiTags('SOP')
@ApiBearerAuth()
@Controller('sops')
@UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
export class SopController {
  constructor(private readonly sopService: SopService) {}

  @Get()
  @ApiOperation({ summary: 'List my procedures' })
  @ApiCollectionResponse(StandardProcedureDto)
  async findAll(
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<StandardProcedureDto>> {
    const entries = await this.sopService.findAllByOwner(organizationId, BigInt(user.id));
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my procedures (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(StandardProcedureDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<StandardProcedureDto>> {
    const result = await this.sopService.findPagedByOwner(
      organizationId,
      BigInt(user.id),
      page,
      size,
    );
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search procedures' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(StandardProcedureDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<StandardProcedureDto>> {
    const entries = await this.sopService.search(organizationId, BigInt(user.id), query);
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/paged')
  @ApiOperation({ summary: 'Search procedures (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(StandardProcedureDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<StandardProcedureDto>> {
    const result = await this.sopService.searchPaged(
      organizationId,
      BigInt(user.id),
      query,
      page,
      size,
    );
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('export')
  @ApiOperation({ summary: 'Export procedures as CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportCsv(@Res() reply: Response, @CurrentOrg() organizationId: bigint): Promise<void> {
    const csv = await this.sopService.exportCsv(organizationId);
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="sops-export.csv"')
      .send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a procedure by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: StandardProcedureDto })
  @ApiResponse({ status: 404, description: PROCEDURE_NOT_FOUND })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<StandardProcedureDto> {
    const entry = await this.sopService.findById(BigInt(id), organizationId, BigInt(user.id));
    return this.toDto(entry);
  }

  @Post()
  @ApiOperation({ summary: 'Create a procedure' })
  @ApiResponse({ status: 201, type: StandardProcedureDto })
  async create(
    @Body() dto: CreateStandardProcedureDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<StandardProcedureDto> {
    const entry = await this.sopService.create(dto, organizationId, BigInt(user.id));
    return this.toDto(entry);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a procedure' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: StandardProcedureDto })
  @ApiResponse({ status: 404, description: PROCEDURE_NOT_FOUND })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateStandardProcedureDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<StandardProcedureDto> {
    const entry = await this.sopService.update(BigInt(id), dto, organizationId, BigInt(user.id));
    return this.toDto(entry);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: "Update a procedure's status" })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: StandardProcedureDto })
  @ApiResponse({ status: 404, description: PROCEDURE_NOT_FOUND })
  async updateStatus(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateSopStatusDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<StandardProcedureDto> {
    return this.toDto(
      await this.sopService.updateStatus(BigInt(id), dto, organizationId, BigInt(user.id)),
    );
  }

  @Patch(':id/approve')
  @ApiOperation({ summary: 'Approve a procedure' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: StandardProcedureDto })
  @ApiResponse({ status: 404, description: PROCEDURE_NOT_FOUND })
  async approve(
    @Param('id', IdPipe) id: number,
    @Body() dto: ApproveSopDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<StandardProcedureDto> {
    return this.toDto(
      await this.sopService.approve(BigInt(id), dto, organizationId, BigInt(user.id)),
    );
  }

  @Post(':id/sign')
  @ApiOperation({ summary: 'Approve a procedure with re-authentication (21 CFR Part 11, #477)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, type: StandardProcedureDto })
  async sign(
    @Param('id', IdPipe) id: number,
    @Body() dto: SignChallengeDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<StandardProcedureDto> {
    return this.toDto(
      await this.sopService.signProcedure(BigInt(id), organizationId, BigInt(user.id), dto),
    );
  }

  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete procedures in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted procedures' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.sopService.batchDelete(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { deleted };
  }

  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore procedures in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored procedures' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.sopService.batchRestore(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { restored };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a procedure (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: PROCEDURE_NOT_FOUND })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.sopService.delete(BigInt(id), organizationId, BigInt(user.id));
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a procedure' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: StandardProcedureDto })
  @ApiResponse({ status: 404, description: PROCEDURE_NOT_FOUND })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<StandardProcedureDto> {
    const entry = await this.sopService.restore(BigInt(id), organizationId, BigInt(user.id));
    return this.toDto(entry);
  }

  private toDto(entry: StandardProcedureModel): StandardProcedureDto {
    const dto = new StandardProcedureDto();
    dto.id = Number(entry.id);
    dto.title = entry.title;
    dto.version = entry.version;
    dto.content = entry.content;
    dto.category = entry.category;
    dto.status = entry.status;
    dto.approvedBy = entry.approvedBy;
    dto.approvedAt = entry.approvedAt;
    dto.effectiveDate = entry.effectiveDate;
    dto.reviewDate = entry.reviewDate;
    dto.tags = entry.tags;
    dto.notes = entry.notes;
    dto.collectionId = entry.collectionId ? Number(entry.collectionId) : null;
    dto.organizationId = Number(entry.organizationId);
    dto.createdById = entry.createdById !== null ? Number(entry.createdById) : null;
    dto.createdAt = entry.createdAt;
    dto.updatedAt = entry.updatedAt;
    return dto;
  }
}
