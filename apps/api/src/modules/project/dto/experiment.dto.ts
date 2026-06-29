import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ProjectStatus } from '../../../common/enums';

export class ExperimentDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  projectId!: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  milestoneId!: number | null;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  protocol!: string | null;

  @ApiProperty({ enum: ProjectStatus })
  status!: string;

  @ApiProperty({ enum: ['TODO', 'IN_PROGRESS', 'DONE'] })
  kanbanStatus!: string;

  @ApiPropertyOptional({ type: Number, nullable: true })
  assigneeId!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  assigneeName!: string | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  startDate!: Date | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  endDate!: Date | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  notes!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  createdById!: number | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
