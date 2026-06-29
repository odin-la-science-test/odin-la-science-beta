import { ApiProperty } from '@nestjs/swagger';

export const MODULE_TYPES = ['MUNIN_ATLAS', 'HUGIN_LAB'] as const;
export type ModuleType = (typeof MODULE_TYPES)[number];

// AgDR-0080 — shape of the module-catalog entries returned by /modules.
export class AppModuleDto {
  @ApiProperty()
  moduleKey!: string;

  @ApiProperty({ type: Number, nullable: true })
  price!: number | null;

  @ApiProperty()
  locked!: boolean;

  // Reserved for strictly-ADMIN modules (super-admin panels). The professional
  // modules (HUGIN_LAB_PROFESSIONAL_KEYS) are NOT adminOnly — they are accessible to PROFESSIONAL+.
  // Role-based access is handled by getAccessibleModuleKeys(), not by this field.
  @ApiProperty()
  adminOnly!: boolean;

  @ApiProperty({ enum: MODULE_TYPES })
  platform!: ModuleType;
}
