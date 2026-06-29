import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { EventColor, RecurrenceType } from '../../../common/enums';

export class CalendarEventDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  title!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty()
  startAt!: Date;

  @ApiPropertyOptional({ type: Date, nullable: true })
  endAt!: Date | null;

  @ApiProperty()
  allDay!: boolean;

  @ApiPropertyOptional({ type: String, nullable: true })
  location!: string | null;

  @ApiProperty({ enum: EventColor })
  color!: string;

  @ApiProperty({ enum: RecurrenceType })
  recurrence!: string;

  @ApiProperty()
  ownerId!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
