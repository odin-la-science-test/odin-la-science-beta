import { ApiProperty } from '@nestjs/swagger';

import { UserDto } from './user.dto';

// AgDR-0080 — response of GET /users/me/export (RGPD Art.20 data dump).
//
// Art.20 requires ALL personal data the subject *provided* — not just the
// profile + preferences. The `data` map carries one key per owner-scoped model
// the user owns (notes, notebooks, projects, contacts, calendar, files
// metadata, lab records, messages sent, …). Each value is the array of that
// user's rows, with BigInt ids serialized to strings and Dates to ISO strings
// (JSON-safe). Auth secrets (password hash, MFA secret, session/reset tokens)
// are never included. The map is open-ended (the contract is regenerated from
// the actual response shape), so it is typed as a string-keyed record.
export class UserDataExportDto {
  @ApiProperty({ type: UserDto })
  user!: UserDto;

  @ApiProperty({ type: Object, nullable: true })
  preferences!: Record<string, unknown> | null;

  @ApiProperty({
    type: Object,
    description:
      'One key per owner-scoped model; value = the array of the user-owned ' +
      'rows. BigInt ids are serialized as strings, Dates as ISO strings.',
  })
  data!: Record<string, unknown[]>;

  @ApiProperty()
  exportedAt!: Date;
}
