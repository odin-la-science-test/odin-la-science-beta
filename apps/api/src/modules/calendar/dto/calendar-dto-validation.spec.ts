import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateCalendarEventDto } from './create-calendar-event.dto';
import { UpdateCalendarEventDto } from './update-calendar-event.dto';

// AgDR-0065 — pins the calendar request-DTO validation contract (Zod), incl. the
// isoDateString helper (faithful @IsDateString) and the color/recurrence enums.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Calendar DTOs (Zod)', () => {
  it('accepts a minimal event (title + startAt ISO)', async () => {
    const body = { title: 'Standup', startAt: '2026-05-22T09:00:00.000Z' };
    await expect(run(CreateCalendarEventDto, body)).resolves.toEqual(body);
  });

  it('accepts a date-only and an offset for startAt (isoDateString)', async () => {
    await expect(
      run(CreateCalendarEventDto, { title: 'x', startAt: '2026-05-22' }),
    ).resolves.toMatchObject({ startAt: '2026-05-22' });
    await expect(
      run(CreateCalendarEventDto, {
        title: 'x',
        startAt: '2026-05-22T09:00:00+02:00',
      }),
    ).resolves.toMatchObject({ startAt: '2026-05-22T09:00:00+02:00' });
  });

  it('rejects an empty / missing title', async () => {
    await expect(
      run(CreateCalendarEventDto, { startAt: '2026-05-22T09:00:00.000Z' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      run(CreateCalendarEventDto, {
        title: '',
        startAt: '2026-05-22T09:00:00.000Z',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a non-ISO startAt', async () => {
    await expect(
      run(CreateCalendarEventDto, { title: 'x', startAt: 'not-a-date' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a color outside the enum', async () => {
    await expect(
      run(CreateCalendarEventDto, {
        title: 'x',
        startAt: '2026-05-22T09:00:00.000Z',
        color: 'TEAL',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('update accepts a partial body and rejects an unknown key', async () => {
    await expect(run(UpdateCalendarEventDto, { allDay: true })).resolves.toEqual({ allDay: true });
    await expect(run(UpdateCalendarEventDto, { nope: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
