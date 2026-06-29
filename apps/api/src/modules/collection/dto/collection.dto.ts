import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CollectionEditPolicy, CollectionRole, CollectionVisibility } from '@prisma/client';

export class CollectionDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  moduleId!: string;

  @ApiProperty({ enum: CollectionVisibility })
  visibility!: string;

  @ApiProperty({ enum: CollectionEditPolicy })
  editPolicy!: string;

  @ApiProperty()
  forkable!: boolean;

  @ApiProperty()
  system!: boolean;

  @ApiProperty()
  defaultCollection!: boolean;

  @ApiPropertyOptional({ type: Number, nullable: true })
  forkedFromId!: number | null;

  @ApiProperty()
  organizationId!: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  createdById!: number | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class CollectionMemberDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  collectionId!: number;

  @ApiProperty()
  userId!: number;

  @ApiProperty({ enum: CollectionRole })
  role!: string;

  @ApiProperty()
  createdAt!: Date;
}
