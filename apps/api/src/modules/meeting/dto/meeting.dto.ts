import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { MeetingStatus } from '../../../common/enums';

export class MeetingDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  title!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty()
  date!: Date;

  @ApiProperty()
  startTime!: Date;

  @ApiPropertyOptional({ type: Date, nullable: true })
  endTime!: Date | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  duration!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  location!: string | null;

  @ApiProperty()
  organizerId!: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  organizerName!: string | null;

  @ApiPropertyOptional({ type: [Number] })
  participantIds!: number[];

  @ApiProperty({ type: [String] })
  participantNames!: string[];

  @ApiProperty({ enum: MeetingStatus })
  status!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  notes!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  collectionId!: number | null;

  @ApiProperty()
  ownerId!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
