import { ApiProperty } from '@nestjs/swagger';

export class EntityLinkDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  sourceType!: string;

  @ApiProperty()
  sourceId!: number;

  @ApiProperty()
  targetType!: string;

  @ApiProperty()
  targetId!: number;

  @ApiProperty()
  linkType!: string;

  @ApiProperty({
    required: false,
    nullable: true,
    type: Object,
    additionalProperties: true,
    description: 'Optional edge-specific payload',
  })
  metadata?: Record<string, unknown> | null;

  @ApiProperty()
  ownerId!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class CanvasLayoutDto {
  @ApiProperty()
  canvasKey!: string;

  @ApiProperty()
  entityType!: string;

  @ApiProperty()
  entityId!: number;

  @ApiProperty()
  x!: number;

  @ApiProperty()
  y!: number;

  @ApiProperty({ required: false, nullable: true })
  width?: number | null;

  @ApiProperty({ required: false, nullable: true })
  height?: number | null;

  @ApiProperty()
  updatedAt!: Date;
}
