import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { UpdateBudgetDto } from '../../modules/budget/dto/update-budget.dto';
import { UpdateCellCultureDto } from '../../modules/cell-culture/dto/update-cell-culture.dto';
import { UpdateNotebookEntryDto } from '../../modules/notebook/dto/update-notebook-entry.dto';
import { UpdateProjectDto } from '../../modules/project/dto/update-project.dto';
import { UpdateSupplierDto } from '../../modules/supplier/dto/update-supplier.dto';
import { AppValidationPipe } from './app-validation.pipe';

// AgDR-0065 — guards the swagger-PartialType -> createZodDto(CreateSchema.partial())
// migration: these update DTOs must route to Zod (accept a partial body, stay strict),
// NOT fall through to the class-validator pipe (which rejected every key once the base
// create DTOs lost their decorators).
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('PartialType update DTOs migrated to createZodDto(...partial())', () => {
  const cases: [string, Type<object>, Record<string, unknown>][] = [
    ['UpdateBudgetDto', UpdateBudgetDto, { name: 'Q3' }],
    ['UpdateSupplierDto', UpdateSupplierDto, { name: 'Sigma' }],
    ['UpdateProjectDto', UpdateProjectDto, { name: 'Projet X' }],
    ['UpdateCellCultureDto', UpdateCellCultureDto, { name: 'HeLa' }],
    ['UpdateNotebookEntryDto', UpdateNotebookEntryDto, { title: 'Manip' }],
  ];

  it.each(cases)('%s accepts an empty partial body', async (_name, Dto) => {
    await expect(run(Dto, {})).resolves.toEqual({});
  });

  it.each(cases)('%s accepts a partial body', async (_name, Dto, partial) => {
    await expect(run(Dto, partial)).resolves.toMatchObject(partial);
  });

  it.each(cases)('%s still rejects an unknown key (strict)', async (_name, Dto) => {
    await expect(run(Dto, { nope: 1 })).rejects.toBeInstanceOf(BadRequestException);
  });
});
