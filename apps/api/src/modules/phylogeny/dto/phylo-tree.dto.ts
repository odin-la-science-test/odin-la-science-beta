import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PhyloDrawingModeDto, PhyloMethodDto } from './create-phylo-tree.dto';

export class PhyloTreeDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: PhyloMethodDto })
  method!: string;

  @ApiProperty({ enum: PhyloDrawingModeDto })
  drawingMode!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ description: 'Number of nodes' })
  nodeCount!: number;

  @ApiProperty({ description: 'Owning lab (organisation)' })
  organizationId!: number;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    description: 'Author (user who created the record)',
  })
  createdById!: number | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  deletedAt!: Date | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
