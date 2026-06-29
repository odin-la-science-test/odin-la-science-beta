import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { TicketCategory, TicketPriority, TicketStatus } from '../../../common/enums';
import { TicketMessageDto } from './ticket-message.dto';

export class TicketDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  subject!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiPropertyOptional({ enum: TicketCategory })
  category!: string | null;

  @ApiProperty({ enum: TicketPriority })
  priority!: string;

  @ApiProperty({ enum: TicketStatus })
  status!: string;

  @ApiProperty()
  ownerId!: number;

  @ApiProperty({ description: 'Requester name' })
  ownerName!: string;

  @ApiProperty({ description: 'Requester email' })
  ownerEmail!: string;

  @ApiProperty({ type: [TicketMessageDto] })
  messages!: TicketMessageDto[];

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class TicketStatsDto {
  @ApiProperty()
  total!: number;

  @ApiProperty()
  open!: number;

  @ApiProperty()
  inProgress!: number;

  @ApiProperty()
  resolved!: number;

  @ApiProperty()
  closed!: number;
}
