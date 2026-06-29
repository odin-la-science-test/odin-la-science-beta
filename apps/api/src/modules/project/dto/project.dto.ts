import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ProjectStatus } from '../../../common/enums';

export class ProjectDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ enum: ProjectStatus })
  status!: string;

  @ApiPropertyOptional({ type: Date, nullable: true })
  startDate!: Date | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  endDate!: Date | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  collectionId!: number | null;

  @ApiProperty({ description: 'Number of members' })
  memberCount!: number;

  @ApiProperty({ description: 'Number of milestones' })
  milestoneCount!: number;

  @ApiProperty({ description: 'Number of experiments' })
  experimentCount!: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  createdById!: number | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  deletedAt!: Date | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
