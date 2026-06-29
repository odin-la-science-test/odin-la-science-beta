import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateBudgetDto } from './create-budget.dto';

// AgDR-0065 — pins the budget DTO (positive totalAmount, record caps).
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('CreateBudgetDto (Zod)', () => {
  it('accepts name + positive totalAmount + caps', async () => {
    const body = {
      name: 'R&D 2026',
      totalAmount: 5000,
      categoryBudgetCaps: { reagents: 2000, consumables: 1000 },
    };
    await expect(run(CreateBudgetDto, body)).resolves.toMatchObject(body);
  });

  it('rejects a totalAmount <= 0 (IsPositive)', async () => {
    await expect(run(CreateBudgetDto, { name: 'x', totalAmount: 0 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a missing name', async () => {
    await expect(run(CreateBudgetDto, { totalAmount: 100 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects categoryBudgetCaps with a non-numeric value', async () => {
    await expect(
      run(CreateBudgetDto, {
        name: 'x',
        totalAmount: 100,
        categoryBudgetCaps: { reagents: 'beaucoup' },
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown key', async () => {
    await expect(
      run(CreateBudgetDto, { name: 'x', totalAmount: 100, nope: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
