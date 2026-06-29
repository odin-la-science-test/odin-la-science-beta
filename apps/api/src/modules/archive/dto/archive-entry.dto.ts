import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ArchiveEntryDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  sourceModule!: string;

  @ApiProperty()
  entityId!: number;

  @ApiProperty()
  entityType!: string;

  @ApiProperty()
  entitySnapshot!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  tags!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  notes!: string | null;

  @ApiProperty()
  archivedAt!: Date;

  @ApiProperty()
  createdAt!: Date;
}
