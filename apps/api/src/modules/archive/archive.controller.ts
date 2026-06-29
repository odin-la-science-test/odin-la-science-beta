import {
  BadRequestException,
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
import { ArchiveService } from './archive.service';
import { ArchiveEntryDto } from './dto/archive-entry.dto';
import { CreateArchiveEntryDto } from './dto/create-archive.dto';
import { UpdateArchiveEntryDto } from './dto/update-archive.dto';

type ArchiveEntryModel = Awaited<ReturnType<ArchiveService['findById']>>;

@ApiTags('Archives')
@ApiBearerAuth()
@Controller('archives')
@UseGuards(JwtAuthGuard)
export class ArchiveController {
  constructor(private readonly archiveService: ArchiveService) {}

  @Get()
  @ApiOperation({ summary: 'List my archives' })
  @ApiCollectionResponse(ArchiveEntryDto)
  async findAll(@CurrentUser() user: AuthUser): Promise<Collection<ArchiveEntryDto>> {
    const entries = await this.archiveService.findAllByOwner(BigInt(user.id));
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my archives (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(ArchiveEntryDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<ArchiveEntryDto>> {
    const result = await this.archiveService.findPagedByOwner(BigInt(user.id), page, size);
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('search')
  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Search archives' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(ArchiveEntryDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<ArchiveEntryDto>> {
    const entries = await this.archiveService.search(BigInt(user.id), query.slice(0, 100));
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('search/paged')
  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Search archives (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(ArchiveEntryDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<ArchiveEntryDto>> {
    const result = await this.archiveService.searchPaged(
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

  @Get('export')
  @ApiOperation({ summary: 'Export archives as CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportCsv(@Res() reply: Response, @CurrentUser() user: AuthUser): Promise<void> {
    const csv = await this.archiveService.exportCsv(BigInt(user.id));
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="archives-export.csv"')
      .send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an archive by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ArchiveEntryDto })
  @ApiResponse({ status: 404, description: 'Archive not found' })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<ArchiveEntryDto> {
    const entry = await this.archiveService.findById(BigInt(id), BigInt(user.id));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post()
  @ApiOperation({ summary: 'Create an archive' })
  @ApiResponse({ status: 201, type: ArchiveEntryDto })
  async create(
    @Body() dto: CreateArchiveEntryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ArchiveEntryDto> {
    const entry = await this.archiveService.create(dto, BigInt(user.id));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Put(':id')
  @ApiOperation({ summary: 'Update an archive' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ArchiveEntryDto })
  @ApiResponse({ status: 404, description: 'Archive not found' })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateArchiveEntryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ArchiveEntryDto> {
    const entry = await this.archiveService.update(BigInt(id), dto, BigInt(user.id));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete('batch')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete archives in bulk' })
  @ApiQuery({
    name: 'ids',
    required: true,
    type: String,
    description: 'Comma-separated IDs',
  })
  @ApiResponse({ status: 204, description: 'Archives deleted' })
  async batchDelete(
    @Query('ids') ids: string | undefined,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    // Reject the absent/empty `ids` param at the boundary (#730): the param is
    // declared `required: true`, but without this guard an omitted `?ids=` reached
    // `ids.split(',')` as `undefined` → TypeError → HTTP 500 instead of a 400.
    if (ids === undefined || ids.trim() === '') {
      throw new BadRequestException(['ids: a non-empty comma-separated list of IDs is required']);
    }
    const idList = ids.split(',');
    for (const id of idList) {
      if (!/^\d+$/.test(id.trim())) {
        throw new BadRequestException([`ids: invalid ID "${id.trim()}"`]);
      }
    }
    const bigIntIds = idList.map((id) => BigInt(id.trim()));
    await this.archiveService.batchDelete(bigIntIds, BigInt(user.id));
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an archive' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'Archive not found' })
  async delete(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser): Promise<void> {
    await this.archiveService.delete(BigInt(id), BigInt(user.id));
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a soft-deleted archive (undo delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ArchiveEntryDto })
  @ApiResponse({ status: 404, description: 'Archive not found' })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<ArchiveEntryDto> {
    const entry = await this.archiveService.restore(BigInt(id), BigInt(user.id));
    return this.toDto(entry);
  }

  private toDto(entry: ArchiveEntryModel): ArchiveEntryDto {
    const dto = new ArchiveEntryDto();
    dto.id = Number(entry.id);
    dto.sourceModule = entry.sourceModule;
    dto.entityId = Number(entry.entityId);
    dto.entityType = entry.entityType;
    dto.entitySnapshot = entry.entitySnapshot;
    dto.tags = entry.tags;
    dto.notes = entry.notes;
    dto.archivedAt = entry.archivedAt;
    dto.createdAt = entry.createdAt;
    return dto;
  }
}
