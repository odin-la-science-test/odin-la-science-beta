import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateValidationDto } from './create-validation.dto';
import { UpdateValidationDto } from './update-validation.dto';
import { ValidationDecisionDto } from './validation-decision.dto';

// AgDR-0065 — pins the validation module DTOs.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Validation DTOs (Zod)', () => {
  describe('CreateValidationDto', () => {
    const valid = {
      sourceModule: 'budget',
      entityId: 7,
      submittedBy: 'alice',
    };

    it('accepts a valid body', async () => {
      await expect(run(CreateValidationDto, valid)).resolves.toMatchObject(valid);
    });

    it('rejects a missing required field (entityId)', async () => {
      const { entityId: _drop, ...body } = valid;
      await expect(run(CreateValidationDto, body)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a non-numeric entityId', async () => {
      await expect(
        run(CreateValidationDto, { ...valid, entityId: 'seven' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown key', async () => {
      await expect(run(CreateValidationDto, { ...valid, nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('UpdateValidationDto', () => {
    it('accepts an empty body (all fields optional)', async () => {
      await expect(run(UpdateValidationDto, {})).resolves.toEqual({});
    });

    it('rejects an unknown key', async () => {
      await expect(run(UpdateValidationDto, { nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('ValidationDecisionDto', () => {
    const valid = { validatedBy: 'bob' };

    it('accepts a valid body', async () => {
      await expect(run(ValidationDecisionDto, valid)).resolves.toMatchObject(valid);
    });

    it('rejects a missing required field (validatedBy)', async () => {
      await expect(run(ValidationDecisionDto, {})).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects comments over the max length', async () => {
      await expect(
        run(ValidationDecisionDto, {
          validatedBy: 'bob',
          comments: 'x'.repeat(1001),
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown key', async () => {
      await expect(run(ValidationDecisionDto, { ...valid, nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
