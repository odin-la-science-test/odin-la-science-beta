import { ApiProperty } from '@nestjs/swagger';

export class StorageStatsDto {
  @ApiProperty({ description: 'Used space in bytes' })
  usedBytes!: number;

  @ApiProperty({ description: 'Total quota in bytes' })
  quotaBytes!: number;

  @ApiProperty({ description: 'Formatted used space (e.g. 124.3 MB)' })
  formattedUsed!: string;

  @ApiProperty({ description: 'Formatted total quota (e.g. 500.0 MB)' })
  formattedQuota!: string;

  @ApiProperty({ description: 'Percentage used (0-100)' })
  percentUsed!: number;
}
