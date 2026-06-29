import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { User } from '@prisma/client';

// AgDR-0080 — entries returned by GET /users/search. Unlike the minimal
// PublicUserDto (profile/listing), the search result includes email: the chat
// mention/compose pickers identify and address people by email. avatarId lets
// those pickers render the shared UserAvatar (image, not initials-only).
export class UserSearchResultDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  firstName!: string;

  @ApiProperty()
  lastName!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  avatarId!: string | null;

  static from(user: User): UserSearchResultDto {
    const dto = new UserSearchResultDto();
    dto.id = Number(user.id);
    dto.email = user.email;
    dto.firstName = user.firstName;
    dto.lastName = user.lastName;
    dto.avatarId = user.avatarId;
    return dto;
  }
}
