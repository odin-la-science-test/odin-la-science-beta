import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CultureStatus } from '@prisma/client';

export class CellCultureDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  species!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  strain!: string | null;

  @ApiProperty({ enum: CultureStatus })
  status!: string;

  @ApiProperty()
  passageNumber!: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  origin!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  notes!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  confluencePercent!: number | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  nextPassageDate!: Date | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  flaskCount!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  incubatorId!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  collectionId!: number | null;

  @ApiProperty({ description: 'Number of passages' })
  passageCount!: number;

  @ApiProperty({ description: 'Number of cryo samples' })
  cryoSampleCount!: number;

  @ApiProperty({ description: 'Owning lab (organization) ID' })
  organizationId!: number;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    description: 'Author (user) ID — null after GDPR erasure',
  })
  createdById!: number | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  deletedAt!: Date | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
