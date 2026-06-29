import { type PrismaService } from '../../prisma/prisma.service';
import { EntityExistenceResolver } from './entity-existence.resolver';

describe('EntityExistenceResolver', () => {
  let bacterium: { findFirst: jest.Mock };
  let resolver: EntityExistenceResolver;

  beforeEach(() => {
    bacterium = { findFirst: jest.fn() };
    // Closures capture `p` lazily, so only the delegates actually exercised need
    // to exist on the mock.
    const prisma = { bacterium } as unknown as PrismaService;
    resolver = new EntityExistenceResolver(prisma);
  });

  it("returns 'exists' when the target row is present", async () => {
    bacterium.findFirst.mockResolvedValue({ id: 1n });
    await expect(resolver.check('bacterium', 1n)).resolves.toBe('exists');
    expect(bacterium.findFirst).toHaveBeenCalledWith({ where: { id: 1n }, select: { id: true } });
  });

  it("returns 'gone' when the target row is absent (hard-deleted)", async () => {
    bacterium.findFirst.mockResolvedValue(null);
    await expect(resolver.check('bacterium', 2n)).resolves.toBe('gone');
  });

  it("returns 'unresolvable' (fail-closed) for an unmapped slug — never queries", async () => {
    await expect(resolver.check('history', 1n)).resolves.toBe('unresolvable');
    await expect(resolver.check('biotools', 1n)).resolves.toBe('unresolvable');
    expect(bacterium.findFirst).not.toHaveBeenCalled();
  });

  it('maps the moduleKey and the entity-specific slug to the same model', async () => {
    bacterium.findFirst.mockResolvedValue(null);
    await resolver.check('bacteriology', 5n); // moduleKey
    await resolver.check('bacterium', 5n); // entity-specific slug
    expect(bacterium.findFirst).toHaveBeenCalledTimes(2);
  });

  it('canResolve reflects the registered set', () => {
    expect(resolver.canResolve('bacterium')).toBe(true);
    expect(resolver.canResolve('microplate')).toBe(true);
    expect(resolver.canResolve('history')).toBe(false);
  });
});
