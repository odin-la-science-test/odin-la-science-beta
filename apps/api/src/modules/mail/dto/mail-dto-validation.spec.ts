import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateMailDto } from './create-mail.dto';
import { ReplyMailDto } from './reply-mail.dto';

// AgDR-0065 — pins the mail request-DTO validation contract through the
// production AppValidationPipe after the class-validator → Zod migration.
// recipientIds keeps the @Type(() => Number) element coercion.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Mail DTOs (Zod)', () => {
  describe('CreateMailDto (recipientIds coercion)', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateMailDto, {
          subject: 'Hello',
          body: 'Corps',
          recipientIds: [1, 2],
        }),
      ).resolves.toMatchObject({ subject: 'Hello' });
    });

    it('coerces string recipientIds to numbers', async () => {
      await expect(
        run(CreateMailDto, {
          subject: 'Hello',
          body: 'Corps',
          recipientIds: ['1', '2'],
        }),
      ).resolves.toMatchObject({ recipientIds: [1, 2] });
    });

    it('rejects a missing required subject', async () => {
      await expect(run(CreateMailDto, { body: 'Corps', recipientIds: [1] })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(
        run(CreateMailDto, {
          subject: 'Hello',
          body: 'Corps',
          recipientIds: [1],
          nope: 1,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a recipientId < 1', async () => {
      await expect(
        run(CreateMailDto, {
          subject: 'Hello',
          body: 'Corps',
          recipientIds: [0],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an empty recipientIds array', async () => {
      await expect(
        run(CreateMailDto, {
          subject: 'Hello',
          body: 'Corps',
          recipientIds: [],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('ReplyMailDto', () => {
    it('accepts a valid body (no extra recipients)', async () => {
      await expect(run(ReplyMailDto, { body: 'Ma reponse' })).resolves.toMatchObject({
        body: 'Ma reponse',
      });
    });

    it('coerces string extraRecipientIds to numbers', async () => {
      await expect(
        run(ReplyMailDto, { body: 'Ma reponse', extraRecipientIds: ['3'] }),
      ).resolves.toMatchObject({ extraRecipientIds: [3] });
    });

    it('rejects a missing required body', async () => {
      await expect(run(ReplyMailDto, { extraRecipientIds: [1] })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(ReplyMailDto, { body: 'Ma reponse', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an extraRecipientId < 1', async () => {
      await expect(
        run(ReplyMailDto, { body: 'Ma reponse', extraRecipientIds: [0] }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});
