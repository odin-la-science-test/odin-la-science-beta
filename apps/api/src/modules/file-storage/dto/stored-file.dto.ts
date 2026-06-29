import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class StoredFileDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  originalFilename!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  path!: string | null;

  @ApiProperty()
  size!: number;

  @ApiProperty({ description: 'Formatted size (e.g. 1.5 MB)' })
  formattedSize!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  mimeType!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
