import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateNoteDto } from './create-note.dto';
import { UpdateNoteDto } from './update-note.dto';

// AgDR-0065 — pins the note request-DTO validation contract through the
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

describe('Note DTOs (Zod)', () => {
  it('accepts a valid note', async () => {
    await expect(
      run(CreateNoteDto, {
        title: 'Manip du jour',
        content: 'Observations',
        color: 'BLUE',
        pinned: true,
        tags: ['a', 'b'],
        collectionId: 4,
      }),
    ).resolves.toMatchObject({ title: 'Manip du jour', color: 'BLUE' });
  });

  it('keeps tags as an array (the comma-join now happens in the service)', async () => {
    await expect(run(CreateNoteDto, { title: 'x', tags: ['a', 'b', 'c'] })).resolves.toMatchObject({
      tags: ['a', 'b', 'c'],
    });
  });

  it('rejects a tags array whose joined length exceeds 500 chars', async () => {
    await expect(
      run(CreateNoteDto, { title: 'x', tags: ['a'.repeat(501)] }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a missing required title (create)', async () => {
    await expect(run(CreateNoteDto, { content: 'no title' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an empty title (create)', async () => {
    await expect(run(CreateNoteDto, { title: '' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an invalid color enum', async () => {
    await expect(run(CreateNoteDto, { title: 'x', color: 'TURQUOISE' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an unknown key (strictObject)', async () => {
    await expect(run(CreateNoteDto, { title: 'x', nope: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('accepts a partial update', async () => {
    await expect(run(UpdateNoteDto, { pinned: false })).resolves.toMatchObject({
      pinned: false,
    });
  });

  it('rejects a title > 255 (update)', async () => {
    await expect(run(UpdateNoteDto, { title: 'a'.repeat(256) })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an unknown key on update (strictObject)', async () => {
    await expect(run(UpdateNoteDto, { content: 'x', nope: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
