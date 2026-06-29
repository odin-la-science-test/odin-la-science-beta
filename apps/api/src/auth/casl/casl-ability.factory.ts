import { AbilityBuilder, createMongoAbility, MongoAbility } from '@casl/ability';
import { Injectable } from '@nestjs/common';

import type { AuthUser } from '../jwt.strategy';
import { Action } from './casl-action.enum';
import type { AppSubjects } from './casl-subjects.type';

export type AppAbility = MongoAbility<[Action, AppSubjects]>;

@Injectable()
export class CaslAbilityFactory {
  // AgDR-LOCAL-0001: role is pure access-control (GUEST/USER/SITE_ADMIN). PRO lab
  // modules (Budget/Inventory/StorageLocation/Supplier/…) are gated by
  // module-access TIER (Organization.tier) at the controller level via
  // RequiresProTierGuard (AgDR-LOCAL-0007), NOT by these CASL rules.
  createForUser(user: AuthUser): AppAbility {
    const { can, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

    switch (user.role) {
      case 'SITE_ADMIN':
        can(Action.Manage, 'all');
        break;

      case 'USER':
        // User profile: read + update (deletion = GDPR self-delete only)
        can(Action.Read, 'User');
        can(Action.Update, 'User');
        // Organization CRUD — Manage reserved for SITE_ADMIN (seats, etc.); only
        // PRO-tier members reach org endpoints (RequiresProTierGuard gates them).
        can(Action.Create, 'Organization');
        can(Action.Read, 'Organization');
        can(Action.Update, 'Organization');
        can(Action.Delete, 'Organization');
        // Support tickets: CRUD (ownership filtered at the service level)
        can(Action.Create, 'SupportTicket');
        can(Action.Read, 'SupportTicket');
        can(Action.Update, 'SupportTicket');
        can(Action.Delete, 'SupportTicket');
        break;

      case 'GUEST':
        // Minimal access — read public resources only
        can(Action.Read, 'Organization');
        break;
    }

    return build();
  }
}
