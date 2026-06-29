import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateSignetDto, CreateSignetItemDto, UpdateSignetDto } from './create-signet.dto';

// AgDR-0065 — pins the signet request-DTO validation contract through the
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

describe('Signet DTOs (Zod)', () => {
  it('accepts a valid signet', async () => {
    await expect(
      run(CreateSignetDto, { name: 'Protocoles', description: 'favoris' }),
    ).resolves.toMatchObject({ name: 'Protocoles' });
  });

  it('rejects a missing required name (create)', async () => {
    await expect(run(CreateSignetDto, { description: 'no name' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an empty name (create)', async () => {
    await expect(run(CreateSignetDto, { name: '' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown key (strictObject)', async () => {
    await expect(run(CreateSignetDto, { name: 'ok', nope: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('accepts a partial signet update', async () => {
    await expect(run(UpdateSignetDto, { description: 'maj' })).resolves.toMatchObject({
      description: 'maj',
    });
  });

  it('accepts a valid signet item', async () => {
    await expect(
      run(CreateSignetItemDto, { entityType: 'note', entityId: 12 }),
    ).resolves.toMatchObject({ entityType: 'note', entityId: 12 });
  });

  it('rejects a non-numeric entityId on item', async () => {
    await expect(
      run(CreateSignetItemDto, { entityType: 'note', entityId: '12' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
