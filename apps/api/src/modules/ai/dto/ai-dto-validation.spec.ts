import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CorrectionRequestDto } from './correction-request.dto';

// AgDR-0065 — pins the AI request-DTO validation contract through the
// production AppValidationPipe after the class-validator → Zod migration.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('AI DTOs (Zod)', () => {
  it('accepts a valid correction request', async () => {
    await expect(
      run(CorrectionRequestDto, {
        text: 'Une phrase a corriger',
        language: 'fr',
      }),
    ).resolves.toMatchObject({ text: 'Une phrase a corriger', language: 'fr' });
  });

  it('accepts a request without the optional language', async () => {
    await expect(run(CorrectionRequestDto, { text: 'hello' })).resolves.toMatchObject({
      text: 'hello',
    });
  });

  it('rejects a missing required text', async () => {
    await expect(run(CorrectionRequestDto, { language: 'fr' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an empty text', async () => {
    await expect(run(CorrectionRequestDto, { text: '' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a text > 10000', async () => {
    await expect(run(CorrectionRequestDto, { text: 'a'.repeat(10_001) })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an unknown key (strictObject)', async () => {
    await expect(run(CorrectionRequestDto, { text: 'ok', nope: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
