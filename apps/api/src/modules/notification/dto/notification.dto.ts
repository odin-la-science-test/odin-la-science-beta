import { ApiProperty } from '@nestjs/swagger';

import { PageLinksDto, PageMetaDto } from '../../../common/dto/page.dto';

export class NotificationDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  type!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ type: String, nullable: true })
  message!: string | null;

  @ApiProperty()
  read!: boolean;

  @ApiProperty({ type: String, nullable: true })
  actionUrl!: string | null;

  @ApiProperty({ type: String, nullable: true })
  metadata!: string | null;

  @ApiProperty()
  recipientId!: number;

  @ApiProperty()
  createdAt!: Date;
}

// Renamed from UnreadCountDto: the messaging module also exports an
// `UnreadCountDto`, and identical class names collide into one OpenAPI schema.
export class NotificationUnreadCountDto {
  @ApiProperty()
  count!: number;
}

// AgDR-0080 — `findAll` returns a paginated envelope, not a bare array.
export class PagedNotificationsDto {
  @ApiProperty({ type: [NotificationDto] })
  data!: NotificationDto[];

  @ApiProperty({ type: PageMetaDto })
  meta!: PageMetaDto;

  @ApiProperty({ type: PageLinksDto })
  links!: PageLinksDto;
}
