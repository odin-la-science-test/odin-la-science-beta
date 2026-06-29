import { type ArgumentMetadata, BadRequestException, type Type } from '@nestjs/common';

import { AppValidationPipe } from '../../common/validation/app-validation.pipe';
import { PREDEFINED_AVATAR_IDS, UpdateAvatarDto } from './update-avatar.dto';
import { UpdatePreferencesDto } from './update-preferences.dto';

// AgDR-0065 — driven through the production AppValidationPipe (Zod). Covers the two
// positive-validation hardenings from #727 (OWASP ASVS V5.1.x / AgDR-0131):
//   - update-avatar: avatarId must be a known preset id (or null), not any string(≤100)
//   - update-preferences: preferencesJson is capped at 10 KB (DoS surface)
const pipe = new AppValidationPipe();
async function run<T extends object>(metatype: Type<T>, body: unknown): Promise<T> {
  const metadata: ArgumentMetadata = { type: 'body', metatype, data: undefined };
  return (await pipe.transform(body, metadata)) as T;
}

describe('UpdateAvatarDto validation (#727 — positive validation)', () => {
  it('accepts a known preset avatar id', async () => {
    await expect(
      run(UpdateAvatarDto, { avatarId: PREDEFINED_AVATAR_IDS[0] }),
    ).resolves.toMatchObject({ avatarId: PREDEFINED_AVATAR_IDS[0] });
  });

  it('accepts null (clears the avatar)', async () => {
    await expect(run(UpdateAvatarDto, { avatarId: null })).resolves.toMatchObject({
      avatarId: null,
    });
  });

  it('rejects an id outside the preset catalogue', async () => {
    await expect(run(UpdateAvatarDto, { avatarId: 'not-a-preset' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an arbitrary path-shaped value (no longer any string ≤100)', async () => {
    await expect(run(UpdateAvatarDto, { avatarId: '../../etc/passwd' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});

describe('UpdatePreferencesDto validation (#727 — bounded JSON)', () => {
  it('accepts a small preferences blob', async () => {
    await expect(
      run(UpdatePreferencesDto, { preferencesJson: '{"theme":"dark"}', version: 1 }),
    ).resolves.toMatchObject({ version: 1 });
  });

  it('accepts a blob at the 10 KB ceiling', async () => {
    const atCap = 'x'.repeat(10_000); // exactly the max — still a string, .max() is inclusive
    expect(atCap.length).toBe(10_000);
    await expect(
      run(UpdatePreferencesDto, { preferencesJson: atCap, version: 1 }),
    ).resolves.toMatchObject({ version: 1 });
  });

  it('rejects a blob over the 10 KB cap (DoS surface)', async () => {
    await expect(
      run(UpdatePreferencesDto, { preferencesJson: 'x'.repeat(10_001), version: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
