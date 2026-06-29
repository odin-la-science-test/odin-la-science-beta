import { ApiProperty } from '@nestjs/swagger';

export class TicketMessageDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  ticketId!: number;

  @ApiProperty()
  content!: string;

  @ApiProperty({ description: 'Message sent by support (vs the requester)' })
  admin!: boolean;

  @ApiProperty({ description: 'Name of the message author' })
  authorName!: string;

  @ApiProperty()
  createdAt!: Date;
}
