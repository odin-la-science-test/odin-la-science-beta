import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PageLinksDto, PageMetaDto } from '../../../common/dto/page.dto';

export class MailAttachmentDto {
  @ApiProperty() id!: number;
  @ApiProperty() originalFilename!: string;
  @ApiProperty() mimeType!: string;
  @ApiProperty() size!: number;
  @ApiProperty() createdAt!: Date;
}

export class MailParticipantDto {
  @ApiProperty() id!: number;
  @ApiProperty() firstName!: string;
  @ApiProperty() lastName!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) avatarId?: string | null;
}

export class MailMessageDto {
  @ApiProperty() id!: number;
  @ApiProperty() threadId!: number;
  @ApiProperty() sender!: MailParticipantDto;
  @ApiProperty() body!: string;
  @ApiPropertyOptional({ type: Number, nullable: true }) replyToId!: number | null;
  @ApiProperty({ type: [MailAttachmentDto] }) attachments!: MailAttachmentDto[];
  @ApiProperty() createdAt!: Date;
  @ApiProperty() isRead!: boolean;
}

export class MailThreadSummaryDto {
  @ApiProperty() id!: number;
  @ApiProperty() subject!: string;
  @ApiProperty() lastMessage!: MailMessageDto;
  @ApiProperty() unreadCount!: number;
  @ApiProperty({ type: [MailParticipantDto] })
  participants!: MailParticipantDto[];
  @ApiProperty() updatedAt!: Date;
}

export class MailThreadDetailDto {
  @ApiProperty() id!: number;
  @ApiProperty() subject!: string;
  @ApiProperty({ type: [MailMessageDto] }) mails!: MailMessageDto[];
  @ApiProperty() updatedAt!: Date;
}

export class MailUnreadCountDto {
  @ApiProperty() count!: number;
}

// AgDR-0076 — inbox/sent return the JSON:API paginated envelope.
export class PagedThreadsDto {
  @ApiProperty({ type: [MailThreadSummaryDto] })
  data!: MailThreadSummaryDto[];
  @ApiProperty({ type: PageMetaDto }) meta!: PageMetaDto;
  @ApiProperty({ type: PageLinksDto }) links!: PageLinksDto;
}
