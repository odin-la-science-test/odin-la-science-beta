import { ApiProperty } from '@nestjs/swagger';
import type { User } from '@prisma/client';

export class PublicUserDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  firstName!: string;

  @ApiProperty()
  lastName!: string;

  @ApiProperty({ type: String, nullable: true })
  avatarId!: string | null;

  static from(user: User): PublicUserDto {
    const dto = new PublicUserDto();
    dto.id = Number(user.id);
    dto.firstName = user.firstName;
    dto.lastName = user.lastName;
    dto.avatarId = user.avatarId;
    return dto;
  }
}
