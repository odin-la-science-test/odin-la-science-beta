import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateLabelDto } from './create-label.dto';

// AgDR-0065 — pins the label request-DTO validation contract (Zod).
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('CreateLabelDto (Zod)', () => {
  it('accepts value alone (color optional)', async () => {
    await expect(run(CreateLabelDto, { value: 'urgent' })).resolves.toEqual({
      value: 'urgent',
    });
  });

  it('accepts value + color', async () => {
    const body = { value: 'urgent', color: '#FF0000' };
    await expect(run(CreateLabelDto, body)).resolves.toEqual(body);
  });

  it('rejects a missing value', async () => {
    await expect(run(CreateLabelDto, {})).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a value > 255', async () => {
    await expect(run(CreateLabelDto, { value: 'a'.repeat(256) })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a color > 20', async () => {
    await expect(run(CreateLabelDto, { value: 'x', color: 'a'.repeat(21) })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
