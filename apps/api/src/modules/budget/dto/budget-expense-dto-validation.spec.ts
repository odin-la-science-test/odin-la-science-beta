import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateBudgetExpenseDto } from './create-budget-expense.dto';

// AgDR-0065 — pins the budget-expense DTO (positive amount, ISO date, length caps).
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Budget expense DTOs (Zod)', () => {
  const valid = {
    amount: 42.5,
    category: 'reagents',
    description: 'Achat de réactifs',
    date: '2026-05-22',
  };

  it('accepts a valid body', async () => {
    await expect(run(CreateBudgetExpenseDto, valid)).resolves.toMatchObject(valid);
  });

  it('rejects a missing required field (description)', async () => {
    const { description: _drop, ...body } = valid;
    await expect(run(CreateBudgetExpenseDto, body)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown key', async () => {
    await expect(run(CreateBudgetExpenseDto, { ...valid, nope: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a non-positive amount (IsPositive)', async () => {
    await expect(run(CreateBudgetExpenseDto, { ...valid, amount: 0 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a non-ISO date (IsDateString)', async () => {
    await expect(
      run(CreateBudgetExpenseDto, { ...valid, date: 'not-a-date' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
