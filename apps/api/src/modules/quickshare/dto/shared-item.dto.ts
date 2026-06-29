import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ShareType } from '../../../common/enums';

export class SharedFileDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  originalFilename!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  contentType!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  fileSize!: number | null;
}

export class SharedItemDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  shareCode!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  title!: string | null;

  @ApiProperty({ enum: ShareType })
  type!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  textContent!: string | null;

  @ApiProperty()
  downloadCount!: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  maxDownloads!: number | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  expiresAt!: Date | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  recipientEmail!: string | null;

  @ApiProperty({ type: [SharedFileDto] })
  files!: SharedFileDto[];

  @ApiProperty()
  ownerId!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiProperty({ description: 'expiresAt depasse' })
  expired!: boolean;

  @ApiProperty({ description: 'downloadCount a atteint maxDownloads' })
  downloadLimitReached!: boolean;
}
