import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { EquipmentStatus } from '../../../common/enums';

export class EquipmentDto {
  @ApiProperty() id!: number;
  @ApiProperty() name!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) type!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) brand!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) model!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) serialNumber!: string | null;
  @ApiProperty({ enum: EquipmentStatus }) status!: string;
  @ApiPropertyOptional({ type: Date, nullable: true })
  nextMaintenanceDate!: Date | null;
  @ApiPropertyOptional({ type: Number, nullable: true }) locationId!: number | null;
  @ApiPropertyOptional({ type: String, nullable: true }) notes!: string | null;
  @ApiPropertyOptional({ type: Number, nullable: true }) collectionId!: number | null;
  @ApiPropertyOptional({ type: String, nullable: true }) fullPath!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) fullPathNames!: string | null;
  @ApiProperty() createdAt!: Date;
  @ApiProperty() updatedAt!: Date;
}
