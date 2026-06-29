import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import { CreateMeetingDto } from './create-meeting.dto';
import { UpdateMeetingDto } from './update-meeting.dto';

// AgDR-0065 — pins the meeting request-DTO validation contract through the
// production AppValidationPipe after the class-validator → Zod migration.
// status is the Prisma MeetingStatus enum.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Meeting DTOs (Zod)', () => {
  describe('CreateMeetingDto (Prisma MeetingStatus enum)', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateMeetingDto, {
          title: 'Meeting',
          date: '2026-05-22',
          startTime: '2026-05-22T09:00:00Z',
          status: 'SCHEDULED',
          participantIds: [1, 2],
        }),
      ).resolves.toMatchObject({ title: 'Meeting' });
    });

    it('rejects a missing required title', async () => {
      await expect(
        run(CreateMeetingDto, {
          date: '2026-05-22',
          startTime: '2026-05-22T09:00:00Z',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown key', async () => {
      await expect(
        run(CreateMeetingDto, {
          title: 'Meeting',
          date: '2026-05-22',
          startTime: '2026-05-22T09:00:00Z',
          nope: 1,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a bad MeetingStatus enum value', async () => {
      await expect(
        run(CreateMeetingDto, {
          title: 'Meeting',
          date: '2026-05-22',
          startTime: '2026-05-22T09:00:00Z',
          status: 'PENDING',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a non-int participantId', async () => {
      await expect(
        run(CreateMeetingDto, {
          title: 'Meeting',
          date: '2026-05-22',
          startTime: '2026-05-22T09:00:00Z',
          participantIds: [1.5],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    // #738 — collectionId is fed to BigInt(...); a fractional value threw a
    // RangeError → 500. Reject it (and 0/negatives) at the edge with a 400.
    it('rejects a fractional collectionId (#738)', async () => {
      await expect(
        run(CreateMeetingDto, {
          title: 'Meeting',
          date: '2026-05-22',
          startTime: '2026-05-22T09:00:00Z',
          collectionId: 2.5,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a fractional duration bound for the Int column (#738)', async () => {
      await expect(
        run(CreateMeetingDto, {
          title: 'Meeting',
          date: '2026-05-22',
          startTime: '2026-05-22T09:00:00Z',
          duration: 30.5,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('UpdateMeetingDto', () => {
    it('accepts a valid partial body', async () => {
      await expect(
        run(UpdateMeetingDto, { title: 'Update', status: 'COMPLETED' }),
      ).resolves.toMatchObject({ title: 'Update' });
    });

    it('accepts an empty body (all optional)', async () => {
      await expect(run(UpdateMeetingDto, {})).resolves.toMatchObject({});
    });

    it('rejects an unknown key', async () => {
      await expect(run(UpdateMeetingDto, { title: 'Update', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a bad MeetingStatus enum value', async () => {
      await expect(run(UpdateMeetingDto, { status: 'PENDING' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a fractional organizerId (#738)', async () => {
      await expect(run(UpdateMeetingDto, { organizerId: 1.5 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
