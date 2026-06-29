import { ApiProperty } from '@nestjs/swagger';

export class CorrectionDto {
  @ApiProperty() offset!: number;
  @ApiProperty() length!: number;
  @ApiProperty() message!: string;
  @ApiProperty({ type: [String] }) replacements!: string[];
  @ApiProperty() original!: string;
}

export class CorrectionResponseDto {
  @ApiProperty() correctedText!: string;
  @ApiProperty({ type: [CorrectionDto] }) corrections!: CorrectionDto[];
  @ApiProperty() correctionCount!: number;
}
