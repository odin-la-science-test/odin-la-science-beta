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

import { CurrentOrgOptional, toOrgIds } from '../../auth/current-org.decorator';
import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { BatchIdsDto } from '../../common/collection/batch-ids.dto';
import { toPage } from '../../common/dto/page.dto';
import { IdPipe, PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { BiblioWatchService } from './biblio-watch.service';
import { CreateWatchAlertDto } from './dto/create-watch-alert.dto';
import { UpdateWatchAlertDto } from './dto/update-watch-alert.dto';
import { PagedWatchAlertsDto, WatchAlertDto } from './dto/watch-alert.dto';

type WatchAlertModel = Awaited<ReturnType<BiblioWatchService['findById']>>;

@ApiTags('Biblio Watch')
@ApiBearerAuth()
@Controller('biblio-watch')
@UseGuards(JwtAuthGuard)
export class BiblioWatchController {
  constructor(private readonly biblioWatchService: BiblioWatchService) {}

  @Get()
  @ApiOperation({ summary: 'List watch alerts' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiResponse({ status: 200, type: PagedWatchAlertsDto })
  async findAll(
    @CurrentUser() user: AuthUser,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<PagedWatchAlertsDto> {
    const result = await this.biblioWatchService.findPaged(
      BigInt(user.id),
      toOrgIds(org),
      page,
      size,
    );
    return toPage(
      result.content.map((a) => this.toDto(a)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search alerts' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiResponse({ status: 200, type: PagedWatchAlertsDto })
  async search(
    @CurrentUser() user: AuthUser,
    @Query('query', RequiredQueryPipe) q: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<PagedWatchAlertsDto> {
    const result = await this.biblioWatchService.searchPaged(
      BigInt(user.id),
      toOrgIds(org),
      q,
      page,
      size,
    );
    return toPage(
      result.content.map((a) => this.toDto(a)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a watch alert' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: WatchAlertDto })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<WatchAlertDto> {
    const alert = await this.biblioWatchService.findById(
      BigInt(id),
      BigInt(user.id),
      toOrgIds(org),
    );
    return this.toDto(alert);
  }

  @Post()
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Create a watch alert' })
  @ApiResponse({ status: 201, type: WatchAlertDto })
  async create(
    @Body() dto: CreateWatchAlertDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<WatchAlertDto> {
    const alert = await this.biblioWatchService.create(dto, BigInt(user.id), toOrgIds(org));
    return this.toDto(alert);
  }

  @Put(':id')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Update a watch alert' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: WatchAlertDto })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateWatchAlertDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<WatchAlertDto> {
    const alert = await this.biblioWatchService.update(
      BigInt(id),
      dto,
      BigInt(user.id),
      toOrgIds(org),
    );
    return this.toDto(alert);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete watch alerts in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted alerts' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.biblioWatchService.batchDelete(
      dto.ids.map(BigInt),
      BigInt(user.id),
      BigInt(user.id),
    );
    return { deleted };
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore watch alerts in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored alerts' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.biblioWatchService.batchRestore(
      dto.ids.map(BigInt),
      BigInt(user.id),
      BigInt(user.id),
    );
    return { restored };
  }

  @Delete(':id')
  @UseGuards(DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a watch alert' })
  @ApiParam({ name: 'id', type: Number })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<void> {
    await this.biblioWatchService.delete(BigInt(id), BigInt(user.id), toOrgIds(org));
  }

  @Patch(':id/restore')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Restore a deleted watch alert' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: WatchAlertDto })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<WatchAlertDto> {
    const alert = await this.biblioWatchService.restore(BigInt(id), BigInt(user.id));
    return this.toDto(alert);
  }

  private toDto(alert: WatchAlertModel): WatchAlertDto {
    const dto = new WatchAlertDto();
    dto.id = Number(alert.id);
    dto.name = alert.name;
    dto.keywords = alert.keywords;
    dto.sources = alert.sources;
    dto.frequency = alert.frequency;
    dto.lastRunAt = alert.lastRunAt;
    dto.collectionId = alert.collectionId ? Number(alert.collectionId) : null;
    dto.ownerId = Number(alert.ownerId);
    dto.deletedAt = alert.deletedAt;
    dto.createdAt = alert.createdAt;
    dto.updatedAt = alert.updatedAt;
    return dto;
  }
}
