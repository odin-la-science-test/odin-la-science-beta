import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { NotebookBlockTypeValues } from './create-block.dto';

export class MaterialUsageDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  blockId!: number;

  @ApiProperty()
  inventoryItemId!: number;

  @ApiProperty()
  itemName!: string;

  @ApiProperty()
  quantity!: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  unit!: string | null;

  @ApiProperty()
  createdAt!: Date;
}

export class NotebookBlockDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  entryId!: number;

  @ApiProperty({ enum: NotebookBlockTypeValues })
  type!: (typeof NotebookBlockTypeValues)[number];

  @ApiProperty()
  number!: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  label!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  content!: string | null;

  @ApiProperty()
  x!: number;

  @ApiProperty()
  y!: number;

  @ApiProperty()
  width!: number;

  @ApiProperty()
  height!: number;

  @ApiProperty({ type: [MaterialUsageDto] })
  usages!: MaterialUsageDto[];

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class NotebookBlockLinkDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  entryId!: number;

  @ApiProperty()
  sourceBlockId!: number;

  @ApiProperty()
  targetBlockId!: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  label!: string | null;
}

export class NotebookCanvasDto {
  @ApiProperty({ type: [NotebookBlockDto] })
  blocks!: NotebookBlockDto[];

  @ApiProperty({ type: [NotebookBlockLinkDto] })
  links!: NotebookBlockLinkDto[];
}
