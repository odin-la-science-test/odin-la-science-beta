import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { OrganizationType, OrgDiscount, OrgTier } from '../../../common/enums';

export class OrganizationDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  description!: string | null;

  @ApiPropertyOptional({ enum: OrganizationType })
  type!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  website!: string | null;

  @ApiProperty()
  createdById!: number;

  @ApiProperty({ description: 'Creator name' })
  createdByName!: string;

  @ApiProperty({ description: 'Number of active members' })
  memberCount!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Allocated seats (null = unlimited)',
  })
  seatsTotal!: number | null;

  @ApiProperty({ description: 'Currently used seats (active members)' })
  seatsUsed!: number;

  @ApiProperty({ enum: OrgTier, description: 'Access tier (AgDR-LOCAL-0007)' })
  tier!: string;

  @ApiProperty({ enum: OrgDiscount, description: 'Pricing ladder (AgDR-LOCAL-0007)' })
  discount!: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'Paid-through date (AgDR-LOCAL-0042); null = never paid',
  })
  paidUntil!: Date | null;
}
