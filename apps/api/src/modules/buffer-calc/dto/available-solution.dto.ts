import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// AgDR-0080 — shape of GET /buffer-calculator/available-solutions entries.
// Currently the service returns an empty list (inventory link is pending via SPI),
// but the contract declares the shape the FE renders so the client is typed.
export class AvailableSolutionDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  type!: string;

  @ApiProperty()
  quantity!: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  unit!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  storageLocationName!: string | null;
}
