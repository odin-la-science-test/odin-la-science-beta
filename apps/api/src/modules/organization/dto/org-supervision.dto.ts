import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// Response shape of the supervision endpoints — supervisor/supervisee display
// names + avatars are resolved by the service (the model has no user relation).
export class OrgSupervisionDto {
  @ApiProperty() id!: number;
  @ApiProperty() supervisorId!: number;
  @ApiProperty() supervisorName!: string;
  @ApiPropertyOptional({ type: String, nullable: true })
  supervisorAvatarId!: string | null;
  @ApiProperty() superviseeId!: number;
  @ApiProperty() superviseeName!: string;
  @ApiPropertyOptional({ type: String, nullable: true })
  superviseeAvatarId!: string | null;
  @ApiProperty() organizationId!: number;
  @ApiProperty() createdAt!: Date;
}
