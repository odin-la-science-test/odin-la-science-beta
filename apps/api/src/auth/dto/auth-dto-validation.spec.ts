import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../common/validation/app-validation.pipe';
import { ForgotPasswordDto } from './forgot-password.dto';
import { LoginDto } from './login.dto';
import { MfaDisableDto } from './mfa-disable.dto';
import { MfaVerifyDto } from './mfa-verify.dto';
import { RegisterDto } from './register.dto';
import { ResetPasswordDto } from './reset-password.dto';

// Auth-DTO validation contract, now driven through the production AppValidationPipe
// after the class-validator → Zod migration (AgDR-0065). The Zod schemas reproduce the
// field-level contract that the class-validator baseline pinned (which fields are
// required, password floors, exact-length codes, email handling, unknown-key rejection)
// AND the error contract GlobalExceptionFilter flattens (400 BadRequest, message: string[]).
// The noted footguns (no password complexity, empty token accepted, asymmetric password
// floors) are deliberately preserved. One intentional behavior change vs class-validator:
// the pipe now returns the validated PLAIN object, not a `new DTO()` class instance
// (Zod parses, it does not re-instantiate) — pinned explicitly below.

const pipe = new AppValidationPipe();

// async so the Zod path's *synchronous* throw surfaces as a promise rejection
// (NestJS itself catches sync pipe throws in production); class-validator returns
// a Promise, which the await resolves.
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('auth DTO validation (Zod via AppValidationPipe)', () => {
  describe('LoginDto', () => {
    it('accepts email + password alone (mfaCode/recoveryCode optional)', async () => {
      const dto = await run(LoginDto, {
        email: 'user@example.com',
        password: 'whatever',
      });
      expect(dto).toEqual({ email: 'user@example.com', password: 'whatever' });
      expect(dto.mfaCode).toBeUndefined();
      expect(dto.recoveryCode).toBeUndefined();
    });

    it('accepts a 6-character mfaCode', async () => {
      const dto = await run(LoginDto, {
        email: 'user@example.com',
        password: 'whatever',
        mfaCode: '123456',
      });
      expect(dto.mfaCode).toBe('123456');
    });

    it('accepts a 16-character recoveryCode', async () => {
      const dto = await run(LoginDto, {
        email: 'user@example.com',
        password: 'whatever',
        recoveryCode: 'a1b2c3d4e5f6a1b2',
      });
      expect(dto.recoveryCode).toBe('a1b2c3d4e5f6a1b2');
    });

    it('rejects an invalid email', async () => {
      await expect(
        run(LoginDto, { email: 'not-an-email', password: 'whatever' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an empty password', async () => {
      await expect(
        run(LoginDto, { email: 'user@example.com', password: '' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a mfaCode with length ≠ 6', async () => {
      await expect(
        run(LoginDto, {
          email: 'user@example.com',
          password: 'whatever',
          mfaCode: '12345',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a recoveryCode with length ≠ 16', async () => {
      await expect(
        run(LoginDto, {
          email: 'user@example.com',
          password: 'whatever',
          recoveryCode: 'tooshort',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('RegisterDto', () => {
    const valid = {
      email: 'user@example.com',
      password: 'a-very-strong-password',
      firstName: 'First',
      lastName: 'Last',
    };

    it('accepts a complete valid DTO', async () => {
      const dto = await run(RegisterDto, valid);
      expect(dto).toEqual(valid);
    });

    it('rejects a password shorter than 12 characters', async () => {
      await expect(run(RegisterDto, { ...valid, password: 'short' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('accepts a password of exactly 12 characters', async () => {
      const dto = await run(RegisterDto, {
        ...valid,
        password: 'a'.repeat(12),
      });
      expect(dto.password).toHaveLength(12);
    });

    it('rejects an email longer than 255 characters', async () => {
      const longEmail = `${'a'.repeat(250)}@example.com`;
      await expect(run(RegisterDto, { ...valid, email: longEmail })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an empty firstName', async () => {
      await expect(run(RegisterDto, { ...valid, firstName: '' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects when lastName is absent', async () => {
      const { lastName: _omitted, ...withoutLastName } = valid;
      await expect(run(RegisterDto, withoutLastName)).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('ResetPasswordDto', () => {
    it('accepts token + newPassword ≥ 12', async () => {
      const dto = await run(ResetPasswordDto, {
        token: 'reset-token',
        newPassword: 'a'.repeat(12),
      });
      expect(dto).toEqual({
        token: 'reset-token',
        newPassword: 'a'.repeat(12),
      });
    });

    it('rejects a newPassword shorter than 12 characters', async () => {
      await expect(
        run(ResetPasswordDto, { token: 'reset-token', newPassword: 'short' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('ForgotPasswordDto', () => {
    it('accepts a valid email', async () => {
      const dto = await run(ForgotPasswordDto, { email: 'user@example.com' });
      expect(dto).toEqual({ email: 'user@example.com' });
    });

    it('rejects an invalid email', async () => {
      await expect(run(ForgotPasswordDto, { email: 'nope' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('MfaVerifyDto', () => {
    it('accepts a token of exactly 6 characters', async () => {
      const dto = await run(MfaVerifyDto, { token: '123456' });
      expect(dto.token).toBe('123456');
    });

    it('rejects a token with length ≠ 6', async () => {
      await expect(run(MfaVerifyDto, { token: '1234567' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('MfaDisableDto', () => {
    it('accepts currentPassword ≥ 8 + token of 6 characters', async () => {
      const dto = await run(MfaDisableDto, {
        currentPassword: 'eightch8',
        token: '123456',
      });
      expect(dto).toEqual({ currentPassword: 'eightch8', token: '123456' });
    });

    it('rejects a currentPassword shorter than 8 characters', async () => {
      await expect(
        run(MfaDisableDto, { currentPassword: 'short', token: '123456' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('production pipe semantics (strict object + message string[])', () => {
    it('Zod returns the validated object (not a DTO class instance)', async () => {
      const dto = await run(LoginDto, {
        email: 'user@example.com',
        password: 'whatever',
      });
      // Intentional change vs class-validator transform:true — Zod parses, it does
      // not re-instantiate the DTO class. Downstream code reads fields, not the proto.
      expect(dto).not.toBeInstanceOf(LoginDto);
      expect(dto).toEqual({ email: 'user@example.com', password: 'whatever' });
    });

    it('strictObject → rejects an unknown property (does not strip it)', async () => {
      await expect(
        run(LoginDto, {
          email: 'user@example.com',
          password: 'whatever',
          unexpected: 'field',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('the error message is a string[] (shape that GlobalExceptionFilter flattens)', async () => {
      expect.assertions(2);
      try {
        await run(LoginDto, { email: 'bad', password: '' });
      } catch (err) {
        expect(err).toBeInstanceOf(BadRequestException);
        const response = (err as BadRequestException).getResponse();
        expect(Array.isArray((response as { message: unknown }).message)).toBe(true);
      }
    });

    it('does not lowercase or trim emails (no transformation)', async () => {
      const dto = await run(LoginDto, {
        email: 'User@Example.com',
        password: 'whatever',
      });
      expect(dto.email).toBe('User@Example.com');
    });
  });

  // Documented footguns: current behaviours a naive Zod port could inadvertently
  // tighten. Pinned to force an explicit decision, not because they are ideal.
  // The Zod port deliberately preserved them.
  describe('footguns preserved at the Zod migration', () => {
    it('register/reset require password ≥ 12 but mfa-disable only requires ≥ 8 (asymmetric floors)', async () => {
      // currentPassword of 8 chars passes here…
      await expect(
        run(MfaDisableDto, { currentPassword: 'eightch8', token: '123456' }),
      ).resolves.toEqual({ currentPassword: 'eightch8', token: '123456' });
      // …but the same password is too short for a register.
      await expect(
        run(RegisterDto, {
          email: 'user@example.com',
          password: 'eightch8',
          firstName: 'First',
          lastName: 'Last',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('no complexity requirement: 12 identical characters pass', async () => {
      const dto = await run(RegisterDto, {
        email: 'user@example.com',
        password: 'aaaaaaaaaaaa',
        firstName: 'First',
        lastName: 'Last',
      });
      expect(dto.password).toBe('aaaaaaaaaaaa');
    });

    it('ResetPasswordDto.token has no format constraint: an empty token passes the DTO (validated at lookup, not here)', async () => {
      const dto = await run(ResetPasswordDto, {
        token: '',
        newPassword: 'a'.repeat(12),
      });
      expect(dto.token).toBe('');
    });
  });
});
