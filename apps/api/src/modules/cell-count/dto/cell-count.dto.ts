import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CellCountDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  date!: Date;

  @ApiPropertyOptional({ type: String, nullable: true })
  sampleId!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  totalWbc!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  neutrophils!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  eosinophils!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  basophils!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  monocytes!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  lymphocytes!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  erythrocytes!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  platelets!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  concentration!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  volume!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  dilutionFactor!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  erythrocyteAnomalies!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  leukocyteAnomalies!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  bacteria!: number | null;

  @ApiPropertyOptional({ enum: ['MALASSEZ', 'THOMA'], nullable: true })
  chamberType!: 'MALASSEZ' | 'THOMA' | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  notes!: string | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
