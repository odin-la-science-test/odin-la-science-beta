import { ApiProperty } from '@nestjs/swagger';

export class PresenceDto {
  @ApiProperty()
  userId!: number;

  @ApiProperty()
  lastSeen!: Date;
}
