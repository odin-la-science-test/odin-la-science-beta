import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class MediumChangeDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  cultureId!: number;

  @ApiProperty()
  changedAt!: Date;

  @ApiPropertyOptional({ type: String, nullable: true })
  mediumType!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  volume!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  performedBy!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  notes!: string | null;

  @ApiProperty({ description: 'Owning lab (organization) ID' })
  organizationId!: number;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    description: 'Author (user) ID — null after GDPR erasure',
  })
  createdById!: number | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
