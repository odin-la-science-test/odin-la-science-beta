import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// Canonical preset-avatar catalogue. These ids resolve client-side to a public static
// asset (`/avatars/<id>.svg`); they never reference a user-owned file, so an out-of-set
// value is not an IDOR — but OWASP ASVS V5.1.x (AgDR-0131) requires positive validation
// rather than accepting any `string(≤100)`. Mirrors the frontend `PREDEFINED_AVATARS`
// (apps/web/src/features/profile/components/avatar-picker.tsx) — keep the two in sync.
export const PREDEFINED_AVATAR_IDS = [
  'bottts-microscope',
  'bottts-bacteria',
  'bottts-molecule',
  'bottts-mushroom',
  'bottts-dna',
  'bottts-erlenmeyer',
  'bottts-cell',
  'bottts-neuron',
  'emoji-scientist',
  'emoji-atom',
  'emoji-virus',
  'emoji-chemistry',
  'emoji-petri',
  'emoji-pipette',
] as const;

const PRESET_SET = new Set<string>(PREDEFINED_AVATAR_IDS);

// AgDR-0080 — body of PUT /users/me/avatar. avatarId is nullable: passing null clears the
// avatar (the column is nullable), passing a preset id sets it. Positive validation via a
// runtime refinement (OWASP ASVS V5.1.x / AgDR-0131): membership is enforced, but the field
// stays a plain nullable `string` on the wire so the OpenAPI contract / typed client is
// unchanged (the catalogue lives backend-side; the frontend already constrains the picker).
export const UpdateAvatarSchema = z.strictObject({
  avatarId: z
    .string()
    .max(100)
    .nullable()
    .refine((v) => v === null || PRESET_SET.has(v), {
      message: 'avatarId must be a known preset avatar',
    }),
});

export class UpdateAvatarDto extends createZodDto(UpdateAvatarSchema) {}
