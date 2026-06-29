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
import { CalendarService } from './calendar.service';
import { CalendarEventDto } from './dto/calendar-event.dto';
import { CreateCalendarEventDto } from './dto/create-calendar-event.dto';
import { UpdateCalendarEventDto } from './dto/update-calendar-event.dto';

type CalendarEventModel = Awaited<ReturnType<CalendarService['findById']>>;

@ApiTags('Calendar')
@ApiBearerAuth()
@Controller('calendar/events')
@UseGuards(JwtAuthGuard)
export class CalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  @Get()
  @ApiOperation({ summary: 'List my events' })
  @ApiCollectionResponse(CalendarEventDto)
  async findAll(@CurrentUser() user: AuthUser): Promise<Collection<CalendarEventDto>> {
    const entries = await this.calendarService.findAllByOwner(BigInt(user.id));
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my events (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(CalendarEventDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<CalendarEventDto>> {
    const result = await this.calendarService.findPagedByOwner(BigInt(user.id), page, size);
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('range')
  @ApiOperation({ summary: 'Events within a date range' })
  @ApiQuery({
    name: 'start',
    required: true,
    type: String,
    description: 'Date ISO 8601 (ex: 2026-01-01T00:00:00Z)',
  })
  @ApiQuery({
    name: 'end',
    required: true,
    type: String,
    description: 'Date ISO 8601 (ex: 2026-01-31T23:59:59Z)',
  })
  @ApiCollectionResponse(CalendarEventDto)
  @ApiResponse({ status: 400, description: 'Invalid date' })
  async findByRange(
    @Query('start') start: string,
    @Query('end') end: string,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<CalendarEventDto>> {
    if (!start || !/^\d{4}-\d{2}-\d{2}/.test(start) || Number.isNaN(Date.parse(start))) {
      throw new BadRequestException('The "start" parameter must be a valid ISO 8601 date');
    }
    if (!end || !/^\d{4}-\d{2}-\d{2}/.test(end) || Number.isNaN(Date.parse(end))) {
      throw new BadRequestException('The "end" parameter must be a valid ISO 8601 date');
    }
    const startDate = new Date(start);
    const endDate = new Date(end);
    if (startDate > endDate) {
      throw new BadRequestException('The "start" parameter must not be after "end"');
    }
    const entries = await this.calendarService.findByRange(BigInt(user.id), startDate, endDate);
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search events' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(CalendarEventDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<CalendarEventDto>> {
    const entries = await this.calendarService.search(BigInt(user.id), query);
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/paged')
  @ApiOperation({ summary: 'Search events (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(CalendarEventDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<CalendarEventDto>> {
    const result = await this.calendarService.searchPaged(BigInt(user.id), query, page, size);
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an event by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: CalendarEventDto })
  @ApiResponse({ status: 404, description: 'Event not found' })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<CalendarEventDto> {
    const entry = await this.calendarService.findById(BigInt(id), BigInt(user.id));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post()
  @ApiOperation({ summary: 'Create an event' })
  @ApiResponse({ status: 201, type: CalendarEventDto })
  async create(
    @Body() dto: CreateCalendarEventDto,
    @CurrentUser() user: AuthUser,
  ): Promise<CalendarEventDto> {
    const entry = await this.calendarService.create(dto, BigInt(user.id));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Put(':id')
  @ApiOperation({ summary: 'Update an event' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: CalendarEventDto })
  @ApiResponse({ status: 404, description: 'Event not found' })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateCalendarEventDto,
    @CurrentUser() user: AuthUser,
  ): Promise<CalendarEventDto> {
    const entry = await this.calendarService.update(BigInt(id), dto, BigInt(user.id));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete events in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted events' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.calendarService.batchDelete(
      dto.ids.map(BigInt),
      BigInt(user.id),
      BigInt(user.id),
    );
    return { deleted };
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore events in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored events' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.calendarService.batchRestore(
      dto.ids.map(BigInt),
      BigInt(user.id),
      BigInt(user.id),
    );
    return { restored };
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an event (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'Event not found' })
  async delete(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser): Promise<void> {
    await this.calendarService.delete(BigInt(id), BigInt(user.id));
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted event' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: CalendarEventDto })
  @ApiResponse({ status: 404, description: 'Event not found' })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<CalendarEventDto> {
    const entry = await this.calendarService.restore(BigInt(id), BigInt(user.id));
    return this.toDto(entry);
  }

  private toDto(entry: CalendarEventModel): CalendarEventDto {
    const dto = new CalendarEventDto();
    dto.id = Number(entry.id);
    dto.title = entry.title;
    dto.description = entry.description;
    dto.startAt = entry.startAt;
    dto.endAt = entry.endAt;
    dto.allDay = entry.allDay;
    dto.location = entry.location;
    dto.color = entry.color;
    dto.recurrence = entry.recurrence;
    dto.ownerId = Number(entry.ownerId);
    dto.createdAt = entry.createdAt;
    dto.updatedAt = entry.updatedAt;
    return dto;
  }
}
