import { ApiProperty } from '@nestjs/swagger';

/**
 * Ephemeral TURN credentials (coturn "TURN REST API" / time-limited long-term
 * credential, draft-uberti-behave-turn-rest). The static-auth-secret stays
 * server-side; only this short-lived derived pair is sent to the browser, so a
 * leaked credential is abusable only until `username`'s embedded expiry — no
 * permanent relay password ships in the SPA bundle (#635, AgDR-LOCAL-0014 trip-wire a).
 */
export class TurnCredentialsDto {
  @ApiProperty({
    description: 'TURN server URLs (turn:/turns:) to add to RTCConfiguration.iceServers',
    example: [
      'turn:turn.ols.example:3478?transport=udp',
      'turns:turn.ols.example:5349?transport=tcp',
    ],
    type: [String],
  })
  urls!: string[];

  @ApiProperty({
    description: 'Ephemeral TURN username: "<unix-expiry>:<userId>"',
    example: '1750300000:42',
  })
  username!: string;

  @ApiProperty({
    description: 'Ephemeral TURN credential: base64(HMAC-SHA1(static-auth-secret, username))',
  })
  credential!: string;
}
