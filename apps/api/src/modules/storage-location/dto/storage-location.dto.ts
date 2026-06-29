import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class StorageLocationDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  code!: string;

  @ApiProperty()
  type!: string;

  @ApiPropertyOptional({ type: Number, nullable: true })
  parentLocationId!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  temperature!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ description: 'Computed full path (parent > child)' })
  fullPath!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
