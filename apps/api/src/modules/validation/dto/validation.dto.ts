import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ValidationDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  sourceModule!: string;

  @ApiProperty()
  entityId!: number;

  @ApiProperty({ enum: ['PENDING', 'APPROVED', 'REJECTED'] })
  status!: 'PENDING' | 'APPROVED' | 'REJECTED';

  @ApiProperty()
  submittedBy!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  validatedBy!: string | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  validatedAt!: Date | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  comments!: string | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
