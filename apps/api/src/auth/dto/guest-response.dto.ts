import { ApiProperty } from '@nestjs/swagger';

export class GuestUserDto {
  @ApiProperty() id!: string;
  @ApiProperty() email!: string;
  @ApiProperty() firstName!: string;
  @ApiProperty() lastName!: string;
  @ApiProperty() role!: string;
  @ApiProperty({ type: String, nullable: true }) avatarId!: string | null;
  @ApiProperty() emailVerified!: boolean;
}

export class GuestResponseDto {
  @ApiProperty() expiresIn!: number;
  @ApiProperty({ type: GuestUserDto }) user!: GuestUserDto;
}
