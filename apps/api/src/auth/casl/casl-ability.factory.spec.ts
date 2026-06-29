import type { AuthUser } from '../jwt.strategy';
import { CaslAbilityFactory } from './casl-ability.factory';
import { Action } from './casl-action.enum';

function makeUser(role: string, id = 1n): AuthUser {
  return {
    id,
    email: 'test@ols.fr',
    role,
    sessionId: 'sess-test',
    isGuest: role === 'GUEST',
  };
}

describe('CaslAbilityFactory', () => {
  let factory: CaslAbilityFactory;

  beforeEach(() => {
    factory = new CaslAbilityFactory();
  });

  // ─── SITE_ADMIN (OLS staff) ───────────────────────────────────────────────

  describe('SITE_ADMIN', () => {
    it('can do everything (manage all)', () => {
      const ability = factory.createForUser(makeUser('SITE_ADMIN'));
      expect(ability.can(Action.Manage, 'all')).toBe(true);
    });

    it('can manage users and organizations', () => {
      const ability = factory.createForUser(makeUser('SITE_ADMIN'));
      expect(ability.can(Action.Manage, 'User')).toBe(true);
      expect(ability.can(Action.Manage, 'Organization')).toBe(true);
    });
  });

  // ─── USER (registered) ────────────────────────────────────────────────────

  describe('USER', () => {
    it('can CRUD an Organization but not Manage it (seats = SITE_ADMIN)', () => {
      const ability = factory.createForUser(makeUser('USER'));
      expect(ability.can(Action.Create, 'Organization')).toBe(true);
      expect(ability.can(Action.Read, 'Organization')).toBe(true);
      expect(ability.can(Action.Update, 'Organization')).toBe(true);
      expect(ability.can(Action.Delete, 'Organization')).toBe(true);
      expect(ability.can(Action.Manage, 'Organization')).toBe(false);
    });

    it('can read + update User and CRUD SupportTicket', () => {
      const ability = factory.createForUser(makeUser('USER'));
      expect(ability.can(Action.Read, 'User')).toBe(true);
      expect(ability.can(Action.Update, 'User')).toBe(true);
      expect(ability.can(Action.Create, 'SupportTicket')).toBe(true);
      expect(ability.can(Action.Delete, 'SupportTicket')).toBe(true);
    });

    it('cannot delete other users (Manage all is SITE_ADMIN-only)', () => {
      const ability = factory.createForUser(makeUser('USER'));
      expect(ability.can(Action.Delete, 'User')).toBe(false);
    });

    // PRO lab subjects (Budget/Inventory/StorageLocation/Supplier) are gated at
    // the controller level by RequiresProTierGuard (Organization.tier,
    // AgDR-LOCAL-0007), NOT by CASL — so they are not granted here.
    it('is not granted PRO lab subjects via CASL (tier-gated elsewhere)', () => {
      const ability = factory.createForUser(makeUser('USER'));
      expect(ability.can(Action.Manage, 'Budget')).toBe(false);
      expect(ability.can(Action.Manage, 'InventoryItem')).toBe(false);
      expect(ability.can(Action.Manage, 'StorageLocation')).toBe(false);
      expect(ability.can(Action.Manage, 'Supplier')).toBe(false);
    });
  });

  // ─── GUEST (anonymous) ────────────────────────────────────────────────────

  describe('GUEST', () => {
    it('can read an Organization', () => {
      const ability = factory.createForUser(makeUser('GUEST'));
      expect(ability.can(Action.Read, 'Organization')).toBe(true);
    });

    it('cannot create or delete anything', () => {
      const ability = factory.createForUser(makeUser('GUEST'));
      expect(ability.can(Action.Create, 'Budget')).toBe(false);
      expect(ability.can(Action.Create, 'SupportTicket')).toBe(false);
      expect(ability.can(Action.Create, 'Organization')).toBe(false);
      expect(ability.can(Action.Delete, 'User')).toBe(false);
      expect(ability.can(Action.Delete, 'Organization')).toBe(false);
    });
  });
});
