import { Module } from '@nestjs/common';

import { AuthModule } from '../../auth/auth.module';
import { SignatureService } from './signature.service';

// AgDR-LOCAL-0039 (applies AgDR-0235) — the regulated e-signature mechanism.
// Imports AuthModule for the re-auth factor (MfaService); PrismaService + AuditService
// are global. Exported so the ELN / SOP / validation SIGNED transitions consume it.
@Module({
  imports: [AuthModule],
  providers: [SignatureService],
  exports: [SignatureService],
})
export class SignaturesModule {}
