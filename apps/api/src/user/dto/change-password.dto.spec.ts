import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../common/validation/app-validation.pipe';
import { ChangePasswordDto } from './change-password.dto';

// AgDR-0065 — driven through the production AppValidationPipe after the
// class-validator -> Zod migration (was plainToInstance + class-validator validate()).
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('ChangePasswordDto validation', () => {
  it('validates a correct DTO', async () => {
    await expect(
      run(ChangePasswordDto, {
        currentPassword: 'current',
        newPassword: 'newSecurePassword123!',
      }),
    ).resolves.toMatchObject({ currentPassword: 'current' });
  });

  it('rejects if currentPassword is empty', async () => {
    await expect(
      run(ChangePasswordDto, {
        currentPassword: '',
        newPassword: 'newSecurePassword123!',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects if newPassword is too short (< 12 chars)', async () => {
    await expect(
      run(ChangePasswordDto, {
        currentPassword: 'current',
        newPassword: 'short',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects if newPassword exceeds 255 chars', async () => {
    await expect(
      run(ChangePasswordDto, {
        currentPassword: 'current',
        newPassword: 'a'.repeat(256),
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects if currentPassword is absent', async () => {
    await expect(
      run(ChangePasswordDto, { newPassword: 'newSecurePassword123!' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects if newPassword is absent', async () => {
    await expect(run(ChangePasswordDto, { currentPassword: 'current' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
