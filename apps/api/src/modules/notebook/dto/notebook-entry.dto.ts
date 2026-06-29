import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  AlertPriorityDto,
  NotebookEntryStatusDto,
  NotebookEntryTemplateDto,
} from './create-notebook-entry.dto';

export class NotebookEntryDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  notebookId!: number;

  @ApiProperty()
  title!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  content!: string | null;

  @ApiProperty()
  entryDate!: Date;

  @ApiPropertyOptional({ type: [String] })
  tags!: string[];

  @ApiProperty({ enum: NotebookEntryTemplateDto })
  template!: string;

  @ApiProperty({ enum: NotebookEntryStatusDto })
  status!: string;

  @ApiPropertyOptional({ type: Number, nullable: true })
  signedBy!: number | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  signedAt!: Date | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  counterSignedBy!: number | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  counterSignedAt!: Date | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  projectId!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  assigneeId!: number | null;

  @ApiPropertyOptional({ enum: AlertPriorityDto, nullable: true })
  alertPriority!: string | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  dueDate!: Date | null;

  @ApiPropertyOptional({ type: [Number], nullable: true })
  linkedEquipmentIds!: number[] | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  sopId!: number | null;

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
