import { Module } from '@nestjs/common';

import { CaslAbilityFactory } from '../../auth/casl/casl-ability.factory';
import { PoliciesGuard } from '../../auth/casl/policies.guard';
import { RolesGuard } from '../../auth/roles.guard';
import { OrganizationController } from './organization.controller';
import { OrganizationService } from './organization.service';

@Module({
  controllers: [OrganizationController],
  providers: [OrganizationService, RolesGuard, CaslAbilityFactory, PoliciesGuard],
  exports: [OrganizationService],
})
export class OrganizationModule {}
