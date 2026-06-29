import { Module } from '@nestjs/common';

import { InspectionController } from './inspection.controller';
import { InspectionService } from './inspection.service';

// AgDR-LOCAL-0040 (#478) — inspection-evidence layer. PrismaService is global;
// the AuditLog read projection needs no extra imports.
@Module({
  controllers: [InspectionController],
  providers: [InspectionService],
})
export class InspectionModule {}
