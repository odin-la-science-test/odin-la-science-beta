import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class WellResultDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  wellId!: number;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  value!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  unit!: string | null;

  @ApiProperty()
  recordedAt!: Date;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
