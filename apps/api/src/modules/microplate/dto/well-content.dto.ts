import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class WellContentDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  wellId!: number;

  @ApiProperty()
  kind!: string;

  @ApiProperty()
  label!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  color!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  concentration!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  volume!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  notes!: string | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
