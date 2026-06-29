import { ApiProperty } from '@nestjs/swagger';

export class ReferenceCollectionDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiProperty({ description: 'Number of references in the collection' })
  itemCount!: number;

  @ApiProperty()
  ownerId!: number;
}

export class ReferenceCollectionItemDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  collectionId!: number;

  @ApiProperty()
  referenceId!: number;

  @ApiProperty()
  addedAt!: Date;
}
