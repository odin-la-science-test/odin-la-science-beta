import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SignetItemDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  signetId!: number;

  @ApiProperty()
  entityType!: string;

  @ApiProperty()
  entityId!: number;

  @ApiProperty()
  addedAt!: Date;
}

export class SignetDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ type: [SignetItemDto] })
  items!: SignetItemDto[];

  @ApiProperty()
  ownerId!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
