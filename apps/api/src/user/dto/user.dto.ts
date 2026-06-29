import { ApiProperty } from '@nestjs/swagger';
import type { User } from '@prisma/client';

export class UserDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  firstName!: string;

  @ApiProperty()
  lastName!: string;

  @ApiProperty({ enum: ['GUEST', 'USER', 'SITE_ADMIN'] })
  role!: string;

  @ApiProperty({ type: String, nullable: true })
  avatarId!: string | null;

  @ApiProperty()
  authProvider!: string;

  @ApiProperty()
  emailVerified!: boolean;

  @ApiProperty()
  mustChangePassword!: boolean;

  @ApiProperty()
  createdAt!: Date;

  static from(user: User): UserDto {
    const dto = new UserDto();
    dto.id = Number(user.id);
    dto.email = user.email;
    dto.firstName = user.firstName;
    dto.lastName = user.lastName;
    dto.role = user.role;
    dto.avatarId = user.avatarId;
    dto.authProvider = user.authProvider;
    dto.emailVerified = user.emailVerified;
    dto.mustChangePassword = user.mustChangePassword;
    dto.createdAt = user.createdAt;
    return dto;
  }
}
