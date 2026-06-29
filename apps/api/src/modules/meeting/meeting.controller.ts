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

import { CurrentOrgOptional, toOrgIds } from '../../auth/current-org.decorator';
import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { BatchIdsDto } from '../../common/collection/batch-ids.dto';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { ApiPageResponse, type Page, toPage } from '../../common/dto/page.dto';
import { IdPipe, PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { CreateMeetingDto } from './dto/create-meeting.dto';
import { MeetingDto } from './dto/meeting.dto';
import { UpdateMeetingDto } from './dto/update-meeting.dto';
import { MeetingService } from './meeting.service';

type MeetingModel = Awaited<ReturnType<MeetingService['findById']>>;

@ApiTags('Meetings')
@ApiBearerAuth()
@Controller('meetings')
@UseGuards(JwtAuthGuard)
export class MeetingController {
  constructor(private readonly meetingService: MeetingService) {}

  @Get()
  @ApiOperation({ summary: 'List my meetings' })
  @ApiCollectionResponse(MeetingDto)
  async findAll(
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Collection<MeetingDto>> {
    const entries = await this.meetingService.findAllByOwner(BigInt(user.id), toOrgIds(org));
    return toCollection(await this.toDtoList(entries));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my meetings (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(MeetingDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Page<MeetingDto>> {
    const result = await this.meetingService.findPagedByOwner(
      BigInt(user.id),
      toOrgIds(org),
      page,
      size,
    );
    return toPage(await this.toDtoList(result.content), {
      totalElements: result.totalElements,
      page,
      size,
    });
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search meetings' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(MeetingDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Collection<MeetingDto>> {
    const entries = await this.meetingService.search(BigInt(user.id), toOrgIds(org), query);
    return toCollection(await this.toDtoList(entries));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/paged')
  @ApiOperation({ summary: 'Search meetings (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(MeetingDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Page<MeetingDto>> {
    const result = await this.meetingService.searchPaged(
      BigInt(user.id),
      toOrgIds(org),
      query,
      page,
      size,
    );
    return toPage(await this.toDtoList(result.content), {
      totalElements: result.totalElements,
      page,
      size,
    });
  }

  @Get('export')
  @ApiOperation({ summary: 'Export meetings as CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportCsv(@Res() reply: Response, @CurrentUser() user: AuthUser): Promise<void> {
    const csv = await this.meetingService.exportCsv(BigInt(user.id));
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="meetings-export.csv"')
      .send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a meeting by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: MeetingDto })
  @ApiResponse({ status: 404, description: 'Meeting not found' })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<MeetingDto> {
    const entry = await this.meetingService.findById(BigInt(id), BigInt(user.id), toOrgIds(org));
    return this.toDtoOne(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post()
  @ApiOperation({ summary: 'Create a meeting' })
  @ApiResponse({ status: 201, type: MeetingDto })
  async create(
    @Body() dto: CreateMeetingDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<MeetingDto> {
    const entry = await this.meetingService.create(dto, BigInt(user.id), toOrgIds(org));
    return this.toDtoOne(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Put(':id')
  @ApiOperation({ summary: 'Update a meeting' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: MeetingDto })
  @ApiResponse({ status: 404, description: 'Meeting not found' })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateMeetingDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<MeetingDto> {
    const entry = await this.meetingService.update(BigInt(id), dto, BigInt(user.id), toOrgIds(org));
    return this.toDtoOne(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete meetings in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted meetings' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.meetingService.batchDelete(
      dto.ids.map(BigInt),
      BigInt(user.id),
      BigInt(user.id),
    );
    return { deleted };
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore meetings in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored meetings' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.meetingService.batchRestore(
      dto.ids.map(BigInt),
      BigInt(user.id),
      BigInt(user.id),
    );
    return { restored };
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a meeting (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'Meeting not found' })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<void> {
    await this.meetingService.delete(BigInt(id), BigInt(user.id), toOrgIds(org));
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted meeting' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: MeetingDto })
  @ApiResponse({ status: 404, description: 'Meeting not found' })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<MeetingDto> {
    const entry = await this.meetingService.restore(BigInt(id), BigInt(user.id));
    return this.toDtoOne(entry);
  }

  /** Map a list of meetings, resolving organizer/participant names in one query. */
  private async toDtoList(entries: MeetingModel[]): Promise<MeetingDto[]> {
    const userIds = entries.flatMap((e) => [e.organizerId, ...e.participantIds]);
    const names = await this.meetingService.resolveUserNames(userIds);
    return entries.map((e) => this.toDto(e, names));
  }

  /** Map a single meeting, resolving its organizer/participant names. */
  private async toDtoOne(entry: MeetingModel): Promise<MeetingDto> {
    const names = await this.meetingService.resolveUserNames([
      entry.organizerId,
      ...entry.participantIds,
    ]);
    return this.toDto(entry, names);
  }

  private toDto(entry: MeetingModel, names: Map<string, string>): MeetingDto {
    const dto = new MeetingDto();
    dto.id = Number(entry.id);
    dto.title = entry.title;
    dto.description = entry.description;
    dto.date = entry.date;
    dto.startTime = entry.startTime;
    dto.endTime = entry.endTime;
    dto.duration = entry.duration;
    dto.location = entry.location;
    dto.organizerId = Number(entry.organizerId);
    dto.organizerName = names.get(entry.organizerId.toString()) ?? null;
    dto.participantIds = entry.participantIds.map(Number);
    dto.participantNames = entry.participantIds
      .map((id) => names.get(id.toString()))
      .filter((n): n is string => n !== undefined);
    dto.status = entry.status;
    dto.notes = entry.notes;
    dto.collectionId = entry.collectionId ? Number(entry.collectionId) : null;
    dto.ownerId = Number(entry.ownerId);
    dto.createdAt = entry.createdAt;
    dto.updatedAt = entry.updatedAt;
    return dto;
  }
}
