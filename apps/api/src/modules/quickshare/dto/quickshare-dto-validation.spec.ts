import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateFileShareDto } from './create-file-share.dto';
import { CreateTextShareDto } from './create-text-share.dto';

// AgDR-0065 — pins the quickshare DTOs (optional title/email/date, required text).
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Quickshare DTOs (Zod)', () => {
  describe('CreateFileShareDto', () => {
    it('accepts an empty body (all fields optional)', async () => {
      await expect(run(CreateFileShareDto, {})).resolves.toEqual({});
    });

    it('accepts a valid body', async () => {
      const body = {
        title: 'Rapport',
        maxDownloads: 5,
        expiresAt: '2026-06-01T10:00:00Z',
        recipientEmail: 'dest@example.com',
      };
      await expect(run(CreateFileShareDto, body)).resolves.toMatchObject(body);
    });

    it('rejects an unknown key', async () => {
      await expect(run(CreateFileShareDto, { nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an invalid email', async () => {
      await expect(
        run(CreateFileShareDto, { recipientEmail: 'not-an-email' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a non-ISO expiresAt', async () => {
      await expect(run(CreateFileShareDto, { expiresAt: 'soon' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('CreateTextShareDto', () => {
    it('accepts a valid body', async () => {
      const body = { textContent: 'Hello world' };
      await expect(run(CreateTextShareDto, body)).resolves.toMatchObject(body);
    });

    it('rejects a missing required field (textContent)', async () => {
      await expect(run(CreateTextShareDto, {})).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an empty textContent (IsNotEmpty)', async () => {
      await expect(run(CreateTextShareDto, { textContent: '' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(CreateTextShareDto, { textContent: 'x', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
