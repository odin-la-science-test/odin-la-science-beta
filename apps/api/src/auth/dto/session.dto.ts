import { ApiProperty } from '@nestjs/swagger';
import type { UserSession } from '@prisma/client';

export class SessionDto {
  @ApiProperty() id!: string;
  @ApiProperty() deviceInfo!: string;
  @ApiProperty() ipAddress!: string;
  @ApiProperty() lastActiveAt!: Date;
  @ApiProperty() createdAt!: Date;
  @ApiProperty() current!: boolean;

  /**
   * Project a UserSession row to its API DTO — the single source of the session
   * row→DTO mapping (mirrors UserDto.from). `current` is true only for the caller's
   * own session; omit `currentSessionId` (e.g. the session-limit dialog list) to get
   * an all-false projection.
   */
  static from(
    session: Pick<UserSession, 'id' | 'deviceInfo' | 'ipAddress' | 'lastActiveAt' | 'createdAt'>,
    currentSessionId?: string,
  ): SessionDto {
    const dto = new SessionDto();
    dto.id = session.id;
    dto.deviceInfo = session.deviceInfo;
    dto.ipAddress = session.ipAddress;
    dto.lastActiveAt = session.lastActiveAt;
    dto.createdAt = session.createdAt;
    dto.current = session.id === currentSessionId;
    return dto;
  }
}
