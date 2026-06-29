import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CryoSampleDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  cultureId!: number;

  @ApiProperty({ description: 'Name of the parent culture' })
  cultureName!: string;

  @ApiPropertyOptional({ type: Number, nullable: true })
  storageLocationId!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  storageLocationName!: string | null;

  @ApiProperty()
  frozenAt!: Date;

  @ApiPropertyOptional({ type: String, nullable: true })
  frozenBy!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  cellCount!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  viability!: number | null;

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
