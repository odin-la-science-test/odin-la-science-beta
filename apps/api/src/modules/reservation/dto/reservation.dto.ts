import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ReservationStatus } from '../../../common/enums';

export class ReservationDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  equipmentId!: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  equipmentName!: string | null;

  @ApiProperty()
  startDate!: Date;

  @ApiProperty()
  endDate!: Date;

  @ApiProperty({ enum: ReservationStatus })
  status!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  purpose!: string | null;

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
