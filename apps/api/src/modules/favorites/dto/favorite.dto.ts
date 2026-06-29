import { ApiProperty } from '@nestjs/swagger';

export class FavoriteDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  entityType!: string;

  @ApiProperty()
  entityId!: number;

  @ApiProperty()
  createdAt!: Date;
}
