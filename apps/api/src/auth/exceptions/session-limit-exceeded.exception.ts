import { HttpException, HttpStatus } from '@nestjs/common';

import { type SessionDto } from '../dto/session.dto';

export class SessionLimitExceededException extends HttpException {
  constructor(activeSessions: SessionDto[], maxSessions: number) {
    super(
      {
        message: 'Session limit exceeded',
        code: 'auth.session_limit_exceeded',
        // Flat (NOT nested under `params`): the GlobalExceptionFilter spreads
        // non-reserved members to the problem+json body root, so the login
        // SessionLimitDialog can narrow on `activeSessions` at the top level —
        // mirroring the MFA `mfaRequired` flag. Nesting under `params` left
        // `activeSessions` at `body.params.activeSessions`, the dialog never
        // opened, and the user was locked out on a silent 409.
        activeSessions,
        maxSessions,
      },
      HttpStatus.CONFLICT,
    );
  }
}
