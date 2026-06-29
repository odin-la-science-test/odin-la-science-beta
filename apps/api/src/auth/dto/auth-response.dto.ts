import { ApiProperty } from '@nestjs/swagger';

import { UserDto } from '../../user/dto/user.dto';

export class AuthResponseDto {
  @ApiProperty({ description: 'Access token expiration in seconds' })
  expiresIn!: number;

  @ApiProperty({ type: UserDto })
  user!: UserDto;
}
