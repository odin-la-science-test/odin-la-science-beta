import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateNotebookEntryDto, NotebookEntryStatusDto } from './create-notebook-entry.dto';

// AgDR-0065 — pins the notebook-entry DTO (native enums, @Transform tags via
// preprocess, number[] linkedEquipmentIds, required ISO entryDate).
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('CreateNotebookEntryDto (Zod)', () => {
  it('accepts title + entryDate', async () => {
    await expect(
      run(CreateNotebookEntryDto, { title: 'Manip', entryDate: '2026-05-22' }),
    ).resolves.toMatchObject({ title: 'Manip', entryDate: '2026-05-22' });
  });

  it('rejects missing entryDate', async () => {
    await expect(run(CreateNotebookEntryDto, { title: 'x' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  // The DTO still PARSES any valid status enum — the API contract is unchanged
  // (status stays an optional enum field). The AgDR-LOCAL-0011 rule "an entry is
  // born DRAFT" is enforced at the SERVICE layer (NotebookService.createEntry
  // rejects a non-DRAFT status), not in this Zod schema. DRAFT is the only status
  // a well-behaved client sends at create time.
  it('keeps tags as array (contract-truth) + accepts the create-time DRAFT status', async () => {
    await expect(
      run(CreateNotebookEntryDto, {
        title: 'x',
        entryDate: '2026-05-22',
        tags: ['a', 'b'],
        status: NotebookEntryStatusDto.DRAFT,
      }),
    ).resolves.toMatchObject({ tags: ['a', 'b'], status: 'DRAFT' });
  });

  it('still parses a SIGNED status at the DTO level (contract unchanged) — the service rejects it at create', async () => {
    // Guards against a regression where someone "fixes" the create rule by
    // narrowing the DTO enum: that would be a contract change. The lifecycle
    // gate lives in the service, so the DTO must keep accepting the full enum.
    await expect(
      run(CreateNotebookEntryDto, {
        title: 'x',
        entryDate: '2026-05-22',
        status: NotebookEntryStatusDto.SIGNED,
      }),
    ).resolves.toMatchObject({ status: 'SIGNED' });
  });

  it('accepts linkedEquipmentIds as numbers, rejects a status outside the enum', async () => {
    await expect(
      run(CreateNotebookEntryDto, {
        title: 'x',
        entryDate: '2026-05-22',
        linkedEquipmentIds: [1, 2],
      }),
    ).resolves.toMatchObject({ linkedEquipmentIds: [1, 2] });
    await expect(
      run(CreateNotebookEntryDto, {
        title: 'x',
        entryDate: '2026-05-22',
        status: 'NOPE',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown key', async () => {
    await expect(
      run(CreateNotebookEntryDto, {
        title: 'x',
        entryDate: '2026-05-22',
        nope: 1,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
