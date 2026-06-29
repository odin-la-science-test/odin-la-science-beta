import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PassageDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  cultureId!: number;

  @ApiProperty({ description: 'Name of the parent culture' })
  cultureName!: string;

  @ApiProperty()
  passageNumber!: number;

  @ApiProperty()
  date!: Date;

  @ApiPropertyOptional({ type: Number, nullable: true })
  mediumItemId!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  splitRatio!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  notes!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  performedBy!: string | null;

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
