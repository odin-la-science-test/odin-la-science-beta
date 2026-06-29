import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class NotebookDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ description: 'Number of entries' })
  entryCount!: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  collectionId!: number | null;

  @ApiProperty({ description: 'Owning lab (organisation)' })
  organizationId!: number;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    description: 'Authoring user (attribution only)',
  })
  createdById!: number | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  deletedAt!: Date | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
