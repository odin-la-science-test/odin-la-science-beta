import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { OosStatus } from '../../../common/enums';

export class OosAlertDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  sourceModule!: string;

  @ApiProperty()
  entityId!: number;

  @ApiProperty()
  parameter!: string;

  @ApiPropertyOptional({ type: Number, nullable: true })
  expectedMin!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  expectedMax!: number | null;

  @ApiProperty()
  actualValue!: number;

  @ApiProperty({ enum: OosStatus })
  status!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  investigationNotes!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  resolvedBy!: string | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  resolvedAt!: Date | null;

  @ApiProperty()
  detectedAt!: Date;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
