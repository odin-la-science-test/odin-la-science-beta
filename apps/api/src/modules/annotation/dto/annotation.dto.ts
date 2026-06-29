import { ApiProperty } from '@nestjs/swagger';

import { AnnotationColor } from '../../../common/enums';

export class AnnotationDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  entityType!: string;

  @ApiProperty()
  entityId!: number;

  @ApiProperty()
  content!: string;

  @ApiProperty({ enum: AnnotationColor })
  color!: string;

  @ApiProperty()
  ownerId!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
