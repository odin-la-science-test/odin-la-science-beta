import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProjectMemberDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  projectId!: number;

  @ApiProperty()
  userId!: number;

  @ApiProperty({ enum: ['OWNER', 'LEAD', 'CONTRIBUTOR', 'OBSERVER'] })
  role!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  userName!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  userEmail!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  userAvatarId!: string | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
