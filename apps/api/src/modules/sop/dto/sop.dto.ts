import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { SopStatus } from '../../../common/enums';

export class StandardProcedureDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  version!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  content!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  category!: string | null;

  @ApiProperty({ enum: SopStatus })
  status!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  approvedBy!: string | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  approvedAt!: Date | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  effectiveDate!: Date | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  reviewDate!: Date | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  tags!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  notes!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  collectionId!: number | null;

  @ApiProperty()
  organizationId!: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  createdById!: number | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
