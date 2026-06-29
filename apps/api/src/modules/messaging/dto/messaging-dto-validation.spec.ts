import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../../common/validation/app-validation.pipe';
import {
  AddMembersDto,
  AddReactionDto,
  BlockUserDto,
  CreateChannelDto,
  CreateDirectConversationDto,
  CreateGroupConversationDto,
  EditMessageDto,
  NotificationPreferencesDto,
  SendMessageDto,
  UpdateConversationDto,
  UpdateMemberRoleDto,
} from './messaging.dto';

// AgDR-0065 — pins the messaging request-DTO validation contract through the
// production AppValidationPipe after the class-validator → Zod migration.
// role is the Prisma ConversationMemberRole enum.
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = {
    type: 'body',
    metatype,
    data: undefined,
  };
  return (await pipe.transform(body, metadata)) as T;
}

describe('Messaging DTOs (Zod)', () => {
  describe('CreateDirectConversationDto', () => {
    it('accepts a valid body', async () => {
      await expect(run(CreateDirectConversationDto, { recipientId: 5 })).resolves.toMatchObject({
        recipientId: 5,
      });
    });

    it('rejects a missing required recipientId', async () => {
      await expect(run(CreateDirectConversationDto, {})).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(
        run(CreateDirectConversationDto, { recipientId: 5, nope: 1 }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    // #738 — recipientId is fed to BigInt(...); a fractional value threw a
    // RangeError → 500. It must be rejected at the edge with a 400.
    it('rejects a fractional recipientId (#738)', async () => {
      await expect(run(CreateDirectConversationDto, { recipientId: 1.5 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a non-positive recipientId (#738)', async () => {
      await expect(run(CreateDirectConversationDto, { recipientId: 0 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('CreateGroupConversationDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateGroupConversationDto, { name: 'Team', memberIds: [1, 2] }),
      ).resolves.toMatchObject({ name: 'Team' });
    });

    it('rejects a missing required name', async () => {
      await expect(run(CreateGroupConversationDto, { memberIds: [1] })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(
        run(CreateGroupConversationDto, { name: 'Team', nope: 1 }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('CreateChannelDto', () => {
    it('accepts a valid body', async () => {
      await expect(
        run(CreateChannelDto, { name: 'general', isPublic: true }),
      ).resolves.toMatchObject({ name: 'general' });
    });

    it('rejects a missing required name', async () => {
      await expect(run(CreateChannelDto, { description: 'x' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(CreateChannelDto, { name: 'general', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('SendMessageDto', () => {
    it('accepts a valid body', async () => {
      await expect(run(SendMessageDto, { content: 'Hi', replyToId: 3 })).resolves.toMatchObject({
        content: 'Hi',
      });
    });

    it('rejects an empty content', async () => {
      await expect(run(SendMessageDto, { content: '' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(SendMessageDto, { content: 'Hi', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('EditMessageDto', () => {
    it('accepts a valid body', async () => {
      await expect(run(EditMessageDto, { content: 'Modified' })).resolves.toMatchObject({
        content: 'Modified',
      });
    });

    it('rejects a missing required content', async () => {
      await expect(run(EditMessageDto, {})).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown key', async () => {
      await expect(run(EditMessageDto, { content: 'Modified', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('AddReactionDto', () => {
    it('accepts a valid body', async () => {
      await expect(run(AddReactionDto, { emoji: '👍' })).resolves.toMatchObject({ emoji: '👍' });
    });

    it('rejects an empty emoji', async () => {
      await expect(run(AddReactionDto, { emoji: '' })).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown key', async () => {
      await expect(run(AddReactionDto, { emoji: '👍', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('UpdateConversationDto', () => {
    it('accepts a valid partial body', async () => {
      await expect(run(UpdateConversationDto, { name: 'Renamed' })).resolves.toMatchObject({
        name: 'Renamed',
      });
    });

    it('accepts an empty body (all optional)', async () => {
      await expect(run(UpdateConversationDto, {})).resolves.toMatchObject({});
    });

    it('rejects an unknown key', async () => {
      await expect(run(UpdateConversationDto, { name: 'Renamed', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('NotificationPreferencesDto', () => {
    it('accepts a valid body', async () => {
      await expect(run(NotificationPreferencesDto, { mutedMessages: true })).resolves.toMatchObject(
        { mutedMessages: true },
      );
    });

    it('rejects a non-boolean value', async () => {
      await expect(
        run(NotificationPreferencesDto, { mutedMessages: 'yes' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown key', async () => {
      await expect(
        run(NotificationPreferencesDto, { mutedMessages: true, nope: 1 }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('BlockUserDto', () => {
    it('accepts a valid body', async () => {
      await expect(run(BlockUserDto, { blockedUserId: 7 })).resolves.toMatchObject({
        blockedUserId: 7,
      });
    });

    it('rejects a missing required blockedUserId', async () => {
      await expect(run(BlockUserDto, {})).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a fractional blockedUserId (#738)', async () => {
      await expect(run(BlockUserDto, { blockedUserId: 2.5 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(BlockUserDto, { blockedUserId: 7, nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('AddMembersDto', () => {
    it('accepts a valid body', async () => {
      await expect(run(AddMembersDto, { memberIds: [1, 2] })).resolves.toMatchObject({
        memberIds: [1, 2],
      });
    });

    it('rejects a missing required memberIds', async () => {
      await expect(run(AddMembersDto, {})).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a fractional member id in the array (#738)', async () => {
      await expect(run(AddMembersDto, { memberIds: [1, 2.5] })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(AddMembersDto, { memberIds: [1], nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('UpdateMemberRoleDto (Prisma ConversationMemberRole enum)', () => {
    it('accepts a valid body', async () => {
      await expect(run(UpdateMemberRoleDto, { role: 'ADMIN' })).resolves.toMatchObject({
        role: 'ADMIN',
      });
    });

    it('rejects a missing required role', async () => {
      await expect(run(UpdateMemberRoleDto, {})).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a bad ConversationMemberRole enum value', async () => {
      await expect(run(UpdateMemberRoleDto, { role: 'GUEST' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects an unknown key', async () => {
      await expect(run(UpdateMemberRoleDto, { role: 'ADMIN', nope: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
