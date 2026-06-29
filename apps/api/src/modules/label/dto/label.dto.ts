import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Label } from '@prisma/client';

export class LabelDto {
  @ApiProperty() id!: number;
  @ApiProperty() module!: string;
  @ApiProperty() category!: string;
  @ApiProperty() value!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) color!: string | null;
  @ApiProperty() isSystem!: boolean;
  @ApiProperty() sortOrder!: number;
}

export function toLabelDto(label: Label): LabelDto {
  const dto = new LabelDto();
  dto.id = Number(label.id);
  dto.module = label.module;
  dto.category = label.category;
  dto.value = label.value;
  dto.color = label.color;
  dto.isSystem = label.isSystem;
  dto.sortOrder = label.sortOrder;
  return dto;
}
