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
import { CreateValidationDto } from './dto/create-validation.dto';
import { UpdateValidationDto } from './dto/update-validation.dto';
import { ValidationDto } from './dto/validation.dto';
import { ValidationDecisionDto } from './dto/validation-decision.dto';
import { ValidationService } from './validation.service';

const VALIDATION_NOT_FOUND = 'Validation not found';

type QualityValidationModel = Awaited<ReturnType<ValidationService['findById']>>;

@ApiTags('Validations')
@ApiBearerAuth()
@Controller('validations')
@UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
export class ValidationController {
  constructor(private readonly validationService: ValidationService) {}

  @Get()
  @ApiOperation({ summary: 'List my quality validations' })
  @ApiCollectionResponse(ValidationDto)
  async findAll(@CurrentOrg() organizationId: bigint): Promise<Collection<ValidationDto>> {
    const entries = await this.validationService.findAllByOwner(organizationId);
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my quality validations (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(ValidationDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Page<ValidationDto>> {
    const result = await this.validationService.findPagedByOwner(organizationId, page, size);
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search quality validations' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(ValidationDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Collection<ValidationDto>> {
    const entries = await this.validationService.search(organizationId, query);
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/paged')
  @ApiOperation({ summary: 'Search quality validations (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(ValidationDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Page<ValidationDto>> {
    const result = await this.validationService.searchPaged(organizationId, query, page, size);
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('export')
  @ApiOperation({ summary: 'Export quality validations as CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportCsv(@Res() reply: Response, @CurrentOrg() organizationId: bigint): Promise<void> {
    const csv = await this.validationService.exportCsv(organizationId);
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="validations-export.csv"')
      .send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a quality validation by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ValidationDto })
  @ApiResponse({ status: 404, description: VALIDATION_NOT_FOUND })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<ValidationDto> {
    const entry = await this.validationService.findById(BigInt(id), organizationId);
    return this.toDto(entry);
  }

  @Post()
  @ApiOperation({ summary: 'Create a quality validation' })
  @ApiResponse({ status: 201, type: ValidationDto })
  async create(
    @Body() dto: CreateValidationDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<ValidationDto> {
    const entry = await this.validationService.create(dto, organizationId, BigInt(user.id));
    return this.toDto(entry);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a quality validation' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ValidationDto })
  @ApiResponse({ status: 404, description: VALIDATION_NOT_FOUND })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateValidationDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<ValidationDto> {
    const entry = await this.validationService.update(
      BigInt(id),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toDto(entry);
  }

  @Patch(':id/approve')
  @ApiOperation({ summary: 'Approve a quality validation' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ValidationDto })
  @ApiResponse({ status: 400, description: 'Invalid status transition' })
  @ApiResponse({ status: 404, description: VALIDATION_NOT_FOUND })
  async approve(
    @Param('id', IdPipe) id: number,
    @Body() body: ValidationDecisionDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<ValidationDto> {
    const entry = await this.validationService.approve(
      BigInt(id),
      organizationId,
      BigInt(user.id),
      body.validatedBy,
      body.comments,
    );
    return this.toDto(entry);
  }

  @Post(':id/sign')
  @ApiOperation({
    summary: 'Approve a quality validation with re-authentication (21 CFR Part 11, #477)',
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, type: ValidationDto })
  async sign(
    @Param('id', IdPipe) id: number,
    @Body() dto: SignChallengeDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<ValidationDto> {
    const entry = await this.validationService.signValidation(
      BigInt(id),
      organizationId,
      BigInt(user.id),
      dto,
    );
    return this.toDto(entry);
  }

  @Patch(':id/reject')
  @ApiOperation({ summary: 'Reject a quality validation' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ValidationDto })
  @ApiResponse({ status: 400, description: 'Invalid status transition' })
  @ApiResponse({ status: 404, description: VALIDATION_NOT_FOUND })
  async reject(
    @Param('id', IdPipe) id: number,
    @Body() body: ValidationDecisionDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<ValidationDto> {
    const entry = await this.validationService.reject(
      BigInt(id),
      organizationId,
      BigInt(user.id),
      body.validatedBy,
      body.comments,
    );
    return this.toDto(entry);
  }

  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete validations in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted validations' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.validationService.batchDelete(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { deleted };
  }

  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore validations in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored validations' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.validationService.batchRestore(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { restored };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a quality validation (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: VALIDATION_NOT_FOUND })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.validationService.delete(BigInt(id), organizationId, BigInt(user.id));
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted quality validation' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ValidationDto })
  @ApiResponse({ status: 404, description: VALIDATION_NOT_FOUND })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<ValidationDto> {
    const entry = await this.validationService.restore(BigInt(id), organizationId, BigInt(user.id));
    return this.toDto(entry);
  }

  private toDto(entry: QualityValidationModel): ValidationDto {
    const dto = new ValidationDto();
    dto.id = Number(entry.id);
    dto.sourceModule = entry.sourceModule;
    dto.entityId = Number(entry.entityId);
    dto.status = entry.status;
    dto.submittedBy = entry.submittedBy;
    dto.validatedBy = entry.validatedBy;
    dto.validatedAt = entry.validatedAt;
    dto.comments = entry.comments;
    dto.createdAt = entry.createdAt;
    dto.updatedAt = entry.updatedAt;
    return dto;
  }
}
