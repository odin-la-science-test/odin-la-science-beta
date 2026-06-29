import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PhyloNodeDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  treeId!: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  label!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  parentNodeId!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  branchLength!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  linkedSpeciesModule!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  linkedSpeciesId!: number | null;

  @ApiProperty({ description: 'Number of direct child nodes' })
  childCount!: number;

  @ApiProperty({ description: 'Owning lab (organisation)' })
  organizationId!: number;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    description: 'Author (user who created the record)',
  })
  createdById!: number | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
