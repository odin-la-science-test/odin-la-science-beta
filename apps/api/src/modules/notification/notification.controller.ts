import {
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  type MessageEvent,
  Param,
  Patch,
  Put,
  Query,
  Sse,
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
import { interval, map, merge, Observable } from 'rxjs';

import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { toPage } from '../../common/dto/page.dto';
import { IdPipe, PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import {
  NotificationDto,
  NotificationUnreadCountDto,
  PagedNotificationsDto,
} from './dto/notification.dto';
import { NotificationOutboxService } from './notification.outbox.service';
import { NotificationService } from './notification.service';

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationController {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly outbox: NotificationOutboxService,
  ) {}

  @Get()
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'List my notifications (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiResponse({ status: 200, type: PagedNotificationsDto })
  async findAll(
    @CurrentUser() user: AuthUser,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
  ): Promise<PagedNotificationsDto> {
    const result = await this.notificationService.findByRecipient(BigInt(user.id), page, size);
    return toPage(
      result.content.map((e) => this.toDto(e)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('unread-count')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'Number of unread notifications' })
  @ApiResponse({ status: 200, type: NotificationUnreadCountDto })
  async unreadCount(@CurrentUser() user: AuthUser): Promise<NotificationUnreadCountDto> {
    const count = await this.notificationService.countUnread(BigInt(user.id));
    return { count };
  }

  @Sse('stream')
  @UseGuards(DenyGuestGuard)
  @ApiOperation({ summary: 'SSE stream of real-time notifications' })
  stream(
    @CurrentUser() user: AuthUser,
    @Headers('last-event-id') lastEventId?: string,
  ): Observable<MessageEvent> {
    // Real notification-row push (#109, AgDR-LOCAL-0013 trip-wire (i)). The
    // recipient-scoped outbox replays everything after `Last-Event-ID` on
    // reconnect (the mandatory AgDR-0096 invariant) then pushes live events;
    // the 30s keep-alive defeats Caddy/intermediary idle timeouts. The user is
    // pinned server-side — a client only ever reads its own stream key.
    const keepAlive$ = interval(30_000).pipe(
      map(
        () =>
          ({
            type: 'keep-alive',
            data: { timestamp: new Date().toISOString() },
          }) satisfies MessageEvent,
      ),
    );
    const notifications$ = this.outbox.streamFor(BigInt(user.id), lastEventId);
    return merge(notifications$, keepAlive$);
  }

  @Patch('read-all')
  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Mark all my notifications as read' })
  @ApiResponse({ status: 204, description: 'All marked as read' })
  async markAllAsRead(@CurrentUser() user: AuthUser): Promise<void> {
    await this.notificationService.markAllAsRead(BigInt(user.id));
  }

  @Put(':id/read')
  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @ApiOperation({ summary: 'Mark a notification as read' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: NotificationDto })
  @ApiResponse({ status: 404, description: 'Notification not found' })
  async markAsRead(
    @Param('id', IdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<NotificationDto> {
    const entry = await this.notificationService.markAsRead(BigInt(id), BigInt(user.id));
    return this.toDto(entry);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, DenyGuestGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a notification' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'Notification not found' })
  async delete(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser): Promise<void> {
    await this.notificationService.delete(BigInt(id), BigInt(user.id));
  }

  private toDto(entry: {
    id: bigint;
    type: string;
    title: string;
    message: string | null;
    read: boolean;
    actionUrl: string | null;
    metadata: string | null;
    recipientId: bigint;
    createdAt: Date;
  }): NotificationDto {
    const dto = new NotificationDto();
    dto.id = Number(entry.id);
    dto.type = entry.type;
    dto.title = entry.title;
    dto.message = entry.message;
    dto.read = entry.read;
    dto.actionUrl = entry.actionUrl;
    dto.metadata = entry.metadata;
    dto.recipientId = Number(entry.recipientId);
    dto.createdAt = entry.createdAt;
    return dto;
  }
}
