import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseEnumPipe,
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

import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { ApiPageResponse, type Page, toPage } from '../../common/dto/page.dto';
import { TicketPriority, TicketStatus, UserRole } from '../../common/enums';
import { IdPipe, PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { CreateTicketMessageDto } from './dto/create-ticket-message.dto';
import { TicketDto, TicketStatsDto } from './dto/ticket.dto';
import { TicketMessageDto } from './dto/ticket-message.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { UpdateTicketStatusDto } from './dto/update-ticket-status.dto';
import { SupportService } from './support.service';

type SupportTicketModel = Awaited<ReturnType<SupportService['findById']>>;
type TicketMessageModel = Awaited<ReturnType<SupportService['createMessage']>>;

@ApiTags('Support')
@ApiBearerAuth()
@Controller('support')
@UseGuards(JwtAuthGuard)
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Get()
  @ApiOperation({ summary: 'List my tickets' })
  @ApiCollectionResponse(TicketDto)
  async findAll(@CurrentUser() user: AuthUser): Promise<Collection<TicketDto>> {
    const entries = await this.supportService.findAllByOwner(BigInt(user.id));
    return toCollection(entries.map((e) => this.toTicketDto(e)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my tickets (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(TicketDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<TicketDto>> {
    const result = await this.supportService.findPagedByOwner(BigInt(user.id), page, size);
    return toPage(
      result.content.map((e) => this.toTicketDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  // ── Admin endpoints ─────────────────────────────────────────────────────
  // Static 'admin' and 'admin/...' routes declared BEFORE ':id' to prevent
  // NestJS from routing /admin to @Get(':id') with id='admin' → 400.

  @Get('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SITE_ADMIN)
  @ApiOperation({ summary: 'List all tickets (admin)' })
  @ApiCollectionResponse(TicketDto)
  async findAllAdmin(): Promise<Collection<TicketDto>> {
    const entries = await this.supportService.findAllAdmin();
    return toCollection(entries.map((e) => this.toTicketDto(e)));
  }

  @Get('admin/stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SITE_ADMIN)
  @ApiOperation({ summary: 'Ticket statistics (admin)' })
  @ApiResponse({ status: 200, type: TicketStatsDto })
  async getStats(): Promise<TicketStatsDto> {
    return this.supportService.getStats();
  }

  @Patch('admin/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SITE_ADMIN)
  @ApiOperation({ summary: "Change a ticket's status (admin)" })
  @ApiParam({ name: 'id', type: Number })
  @ApiQuery({ name: 'status', required: true, type: String })
  @ApiResponse({ status: 200, type: TicketDto })
  async updateStatusAdmin(
    @Param('id', IdPipe) id: number,
    @Query('status', new ParseEnumPipe(TicketStatus)) status: TicketStatus,
  ): Promise<TicketDto> {
    const entry = await this.supportService.updateStatusAdmin(BigInt(id), status);
    return this.toTicketDto(entry);
  }

  @Patch('admin/:id/priority')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SITE_ADMIN)
  @ApiOperation({ summary: "Change a ticket's priority (admin)" })
  @ApiParam({ name: 'id', type: Number })
  @ApiQuery({ name: 'priority', required: true, type: String })
  @ApiResponse({ status: 200, type: TicketDto })
  async updatePriorityAdmin(
    @Param('id', IdPipe) id: number,
    @Query('priority', new ParseEnumPipe(TicketPriority))
    priority: TicketPriority,
  ): Promise<TicketDto> {
    const entry = await this.supportService.updatePriorityAdmin(BigInt(id), priority);
    return this.toTicketDto(entry);
  }

  @Post('admin/:id/messages')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SITE_ADMIN)
  @ApiOperation({ summary: 'Send an admin message in a ticket' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, type: TicketMessageDto })
  async createAdminMessage(
    @Param('id', IdPipe) id: number,
    @Body() dto: CreateTicketMessageDto,
    @CurrentUser() user: AuthUser,
  ): Promise<TicketMessageDto> {
    const entry = await this.supportService.createAdminMessage(BigInt(id), dto, BigInt(user.id));
    return this.toMessageDto(entry);
  }

  // ── Standard user endpoints ──────────────────────────────────────────────

  @Get('search')
  @ApiOperation({ summary: 'Search tickets' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(TicketDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<TicketDto>> {
    const entries = await this.supportService.search(BigInt(user.id), query ?? '');
    return toCollection(entries.map((e) => this.toTicketDto(e)));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a ticket by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: TicketDto })
  @ApiResponse({ status: 404, description: 'Ticket not found' })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<TicketDto> {
    const entry = await this.supportService.findById(BigInt(id), BigInt(user.id));
    return this.toTicketDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post()
  @ApiOperation({ summary: 'Create a ticket' })
  @ApiResponse({ status: 201, type: TicketDto })
  async create(@Body() dto: CreateTicketDto, @CurrentUser() user: AuthUser): Promise<TicketDto> {
    const entry = await this.supportService.create(dto, BigInt(user.id));
    return this.toTicketDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Put(':id')
  @ApiOperation({ summary: 'Update a ticket' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: TicketDto })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateTicketDto,
    @CurrentUser() user: AuthUser,
  ): Promise<TicketDto> {
    const entry = await this.supportService.update(BigInt(id), dto, BigInt(user.id));
    return this.toTicketDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id/status')
  @ApiOperation({ summary: "Change a ticket's status" })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: TicketDto })
  async updateStatus(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateTicketStatusDto,
    @CurrentUser() user: AuthUser,
  ): Promise<TicketDto> {
    const entry = await this.supportService.updateStatus(BigInt(id), dto.status, BigInt(user.id));
    return this.toTicketDto(entry);
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a ticket (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  async delete(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser): Promise<void> {
    await this.supportService.delete(BigInt(id), BigInt(user.id));
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a soft-deleted ticket (undo delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: TicketDto })
  @ApiResponse({ status: 404, description: 'Ticket not found' })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<TicketDto> {
    const entry = await this.supportService.restore(BigInt(id), BigInt(user.id));
    return this.toTicketDto(entry);
  }

  // ── Messages ────────────────────────────────

  @Get(':ticketId/messages')
  @ApiOperation({ summary: 'List messages of a ticket' })
  @ApiParam({ name: 'ticketId', type: Number })
  @ApiCollectionResponse(TicketMessageDto)
  async getMessages(
    @Param('ticketId', IdPipe) ticketId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<TicketMessageDto>> {
    const entries = await this.supportService.getMessages(BigInt(ticketId), BigInt(user.id));
    return toCollection(entries.map((e) => this.toMessageDto(e)));
  }

  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @Post(':ticketId/messages')
  @ApiOperation({ summary: 'Add a message to a ticket' })
  @ApiParam({ name: 'ticketId', type: Number })
  @ApiResponse({ status: 201, type: TicketMessageDto })
  async createMessage(
    @Param('ticketId', IdPipe) ticketId: number,
    @Body() dto: CreateTicketMessageDto,
    @CurrentUser() user: AuthUser,
  ): Promise<TicketMessageDto> {
    const isFromSupport = user.role === UserRole.SITE_ADMIN;
    const entry = await this.supportService.createMessage(
      BigInt(ticketId),
      dto,
      BigInt(user.id),
      isFromSupport,
    );
    return this.toMessageDto(entry);
  }

  private toTicketDto(entry: SupportTicketModel): TicketDto {
    const dto = new TicketDto();
    dto.id = Number(entry.id);
    dto.subject = entry.subject;
    dto.description = entry.description;
    dto.category = entry.category;
    dto.priority = entry.priority;
    dto.status = entry.status;
    dto.ownerId = Number(entry.ownerId);
    dto.ownerName = entry.ownerName;
    dto.ownerEmail = entry.ownerEmail;
    dto.messages = entry.messages.map((m) => this.toMessageDto(m));
    dto.createdAt = entry.createdAt;
    dto.updatedAt = entry.updatedAt;
    return dto;
  }

  private toMessageDto(entry: TicketMessageModel): TicketMessageDto {
    const dto = new TicketMessageDto();
    dto.id = Number(entry.id);
    dto.ticketId = Number(entry.ticketId);
    dto.content = entry.content;
    dto.admin = entry.isFromSupport;
    dto.authorName = entry.authorName;
    dto.createdAt = entry.createdAt;
    return dto;
  }
}
