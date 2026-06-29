import { HttpException, HttpStatus } from '@nestjs/common';

export class AuthProviderConflictException extends HttpException {
  constructor(provider: string) {
    super(
      {
        message: 'Un compte existe déjà avec cet email via un autre fournisseur',
        code: 'auth.provider_conflict',
        params: {
          provider,
        },
      },
      HttpStatus.CONFLICT,
    );
  }
}
