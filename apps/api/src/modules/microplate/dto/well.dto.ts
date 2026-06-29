import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { WellContentDto } from './well-content.dto';
import { WellResultDto } from './well-result.dto';

export class WellDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  plateId!: number;

  @ApiProperty()
  row!: string;

  @ApiProperty()
  column!: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  sampleType!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  sampleId!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  content!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  concentration!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  volume!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  viability!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  condition!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  notes!: string | null;

  @ApiProperty()
  organizationId!: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  createdById!: number | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiProperty({ type: [WellContentDto] })
  contents!: WellContentDto[];

  @ApiProperty({ type: [WellResultDto] })
  results!: WellResultDto[];
}
