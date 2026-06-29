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
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ReservationDto } from './dto/reservation.dto';
import { UpdateReservationDto } from './dto/update-reservation.dto';
import { ReservationService } from './reservation.service';

const RESERVATION_NOT_FOUND = 'Reservation not found';

type ReservationModel = Awaited<ReturnType<ReservationService['findById']>>;

@ApiTags('Reservations')
@ApiBearerAuth()
@Controller('reservations')
@UseGuards(JwtAuthGuard)
export class ReservationController {
  constructor(private readonly reservationService: ReservationService) {}

  @Get()
  @ApiOperation({ summary: 'List my reservations' })
  @ApiCollectionResponse(ReservationDto)
  async findAll(
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Collection<ReservationDto>> {
    const entries = await this.reservationService.findAllByOwner(BigInt(user.id), toOrgIds(org));
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my reservations (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(ReservationDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Page<ReservationDto>> {
    const result = await this.reservationService.findPagedByOwner(
      BigInt(user.id),
      toOrgIds(org),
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
  @ApiOperation({ summary: 'Search reservations' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(ReservationDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Collection<ReservationDto>> {
    const entries = await this.reservationService.search(BigInt(user.id), toOrgIds(org), query);
    return toCollection(entries.map((e) => this.toDto(e)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/paged')
  @ApiOperation({ summary: 'Search reservations (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(ReservationDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<Page<ReservationDto>> {
    const result = await this.reservationService.searchPaged(
      BigInt(user.id),
      toOrgIds(org),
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
  @ApiOperation({ summary: 'Export reservations as CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportCsv(@Res() reply: Response, @CurrentUser() user: AuthUser): Promise<void> {
    const csv = await this.reservationService.exportCsv(BigInt(user.id));
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="reservations-export.csv"')
      .send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a reservation by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ReservationDto })
  @ApiResponse({ status: 404, description: RESERVATION_NOT_FOUND })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<ReservationDto> {
    const entry = await this.reservationService.findById(
      BigInt(id),
      BigInt(user.id),
      toOrgIds(org),
    );
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post()
  @ApiOperation({ summary: 'Create a reservation' })
  @ApiResponse({ status: 201, type: ReservationDto })
  async create(
    @Body() dto: CreateReservationDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<ReservationDto> {
    const entry = await this.reservationService.create(dto, BigInt(user.id), toOrgIds(org));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Put(':id')
  @ApiOperation({ summary: 'Update a reservation' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ReservationDto })
  @ApiResponse({ status: 404, description: RESERVATION_NOT_FOUND })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateReservationDto,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<ReservationDto> {
    const entry = await this.reservationService.update(
      BigInt(id),
      dto,
      BigInt(user.id),
      toOrgIds(org),
    );
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id/confirm')
  @ApiOperation({ summary: 'Confirm a reservation' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ReservationDto })
  @ApiResponse({ status: 400, description: 'Invalid status transition' })
  @ApiResponse({ status: 404, description: RESERVATION_NOT_FOUND })
  async confirm(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<ReservationDto> {
    const entry = await this.reservationService.confirm(BigInt(id), BigInt(user.id));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel a reservation' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ReservationDto })
  @ApiResponse({ status: 400, description: 'Invalid status transition' })
  @ApiResponse({ status: 404, description: RESERVATION_NOT_FOUND })
  async cancel(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<ReservationDto> {
    const entry = await this.reservationService.cancel(BigInt(id), BigInt(user.id));
    return this.toDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete reservations in bulk (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Number of deleted reservations',
  })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    // Personal module: the base batchDelete scopes by `ownerId` (orgField
    // override), so the "organizationId" slot carries the owner id.
    const deleted = await this.reservationService.batchDelete(
      dto.ids.map(BigInt),
      BigInt(user.id),
      BigInt(user.id),
    );
    return { deleted };
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a reservation (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: RESERVATION_NOT_FOUND })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
    @CurrentOrgOptional() org: bigint | null,
  ): Promise<void> {
    await this.reservationService.delete(BigInt(id), BigInt(user.id), toOrgIds(org));
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted reservation' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: ReservationDto })
  @ApiResponse({ status: 404, description: RESERVATION_NOT_FOUND })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<ReservationDto> {
    const entry = await this.reservationService.restore(BigInt(id), BigInt(user.id));
    return this.toDto(entry);
  }

  private toDto(entry: ReservationModel): ReservationDto {
    const dto = new ReservationDto();
    dto.id = Number(entry.id);
    dto.equipmentId = Number(entry.equipmentId);
    dto.equipmentName = entry.equipmentName;
    dto.startDate = entry.startDate;
    dto.endDate = entry.endDate;
    dto.status = entry.status;
    dto.purpose = entry.purpose;
    dto.notes = entry.notes;
    dto.collectionId = entry.collectionId ? Number(entry.collectionId) : null;
    dto.ownerId = Number(entry.ownerId);
    dto.createdAt = entry.createdAt;
    dto.updatedAt = entry.updatedAt;
    return dto;
  }
}
