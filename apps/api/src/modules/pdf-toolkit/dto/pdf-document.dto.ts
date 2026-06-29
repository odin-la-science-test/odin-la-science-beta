import { ApiProperty } from '@nestjs/swagger';

/** API response shape for a PDF document in the owner's `ols-pdf` library. */
export class PdfDocumentDto {
  @ApiProperty() id!: number;
  @ApiProperty() name!: string;
  @ApiProperty({ description: 'Size in bytes' }) size!: number;
  @ApiProperty({ description: 'Human-readable size, e.g. "1.2 MB"' }) formattedSize!: string;
  @ApiProperty({ description: 'Number of pages' }) pageCount!: number;
  @ApiProperty() createdAt!: Date;
  @ApiProperty() updatedAt!: Date;
}
