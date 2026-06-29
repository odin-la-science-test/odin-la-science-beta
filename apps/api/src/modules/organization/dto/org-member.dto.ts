import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { MembershipStatus, OrganizationRole } from '../../../common/enums';

// Response shape of GET /organizations/:orgId/members — mirrors the controller's
// projection of OrganizationMembership (cf. organization.controller.ts getMembers).
export class OrgMemberDto {
  @ApiProperty() id!: number;
  @ApiProperty() organizationId!: number;
  @ApiProperty() organizationName!: string;
  @ApiProperty() userId!: number;
  @ApiProperty() userEmail!: string;
  @ApiProperty() userFullName!: string;
  @ApiPropertyOptional({ type: String, nullable: true })
  userAvatarId!: string | null;
  @ApiProperty({ enum: OrganizationRole }) role!: string;
  @ApiProperty({ enum: MembershipStatus }) status!: string;
  @ApiProperty() joinedAt!: Date;
  @ApiProperty() updatedAt!: Date;
}
