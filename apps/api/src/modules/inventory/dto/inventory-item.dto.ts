import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class InventoryItemDto {
  @ApiProperty() id!: number;
  @ApiProperty() name!: string;
  @ApiProperty() type!: string;
  @ApiProperty() quantity!: number;
  @ApiPropertyOptional({ type: String, nullable: true }) unit!: string | null;
  @ApiPropertyOptional({ type: Number, nullable: true }) minQuantity!: number | null;
  @ApiPropertyOptional({ type: String, nullable: true }) lotNumber!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) supplier!: string | null;
  @ApiPropertyOptional({ type: Date, nullable: true })
  expirationDate!: Date | null;
  @ApiPropertyOptional({ type: Number, nullable: true }) storageLocationId!: number | null;
  @ApiPropertyOptional({ type: String, nullable: true }) notes!: string | null;
  @ApiPropertyOptional({ type: Number, nullable: true }) collectionId!: number | null;
  @ApiPropertyOptional({ type: String, nullable: true }) fullPath!: string | null;
  @ApiProperty({ description: 'Low stock (quantity <= minQuantity)' })
  lowStock!: boolean;
  @ApiProperty() createdAt!: Date;
  @ApiProperty() updatedAt!: Date;
}
