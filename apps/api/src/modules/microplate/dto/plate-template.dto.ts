import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PlateTemplateDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty()
  format!: string;

  @ApiProperty({
    description: 'Positioned contents: [{ row, column, contents: [...] }]',
    type: 'array',
    items: { type: 'object', additionalProperties: true },
  })
  layout!: unknown;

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
