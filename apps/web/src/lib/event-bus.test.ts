import { createEventBus } from './event-bus';

describe('createEventBus', () => {
  it('calls handler when event is emitted', () => {
    const bus = createEventBus<{ test: { value: number } }>();
    const handler = vi.fn();

    bus.on('test', handler);
    bus.emit('test', { value: 42 });

    expect(handler).toHaveBeenCalledWith({ value: 42 });
  });

  it('supports multiple handlers for same event', () => {
    const bus = createEventBus<{ test: string }>();
    const handler1 = vi.fn();
    const handler2 = vi.fn();

    bus.on('test', handler1);
    bus.on('test', handler2);
    bus.emit('test', 'hello');

    expect(handler1).toHaveBeenCalledWith('hello');
    expect(handler2).toHaveBeenCalledWith('hello');
  });

  it('returns unsubscribe function from on()', () => {
    const bus = createEventBus<{ test: undefined }>();
    const handler = vi.fn();

    const unsub = bus.on('test', handler);
    unsub();
    bus.emit('test', undefined);

    expect(handler).not.toHaveBeenCalled();
  });

  it('removes handler with off()', () => {
    const bus = createEventBus<{ test: undefined }>();
    const handler = vi.fn();

    bus.on('test', handler);
    bus.off('test', handler);
    bus.emit('test', undefined);

    expect(handler).not.toHaveBeenCalled();
  });

  it('clears all listeners', () => {
    const bus = createEventBus<{ a: undefined; b: undefined }>();
    const handlerA = vi.fn();
    const handlerB = vi.fn();

    bus.on('a', handlerA);
    bus.on('b', handlerB);
    bus.clear();
    bus.emit('a', undefined);
    bus.emit('b', undefined);

    expect(handlerA).not.toHaveBeenCalled();
    expect(handlerB).not.toHaveBeenCalled();
  });

  it('does not throw when emitting event with no listeners', () => {
    const bus = createEventBus<{ test: undefined }>();
    expect(() => bus.emit('test', undefined)).not.toThrow();
  });

  it('does not affect other handlers when one is removed', () => {
    const bus = createEventBus<{ test: undefined }>();
    const handler1 = vi.fn();
    const handler2 = vi.fn();

    bus.on('test', handler1);
    bus.on('test', handler2);
    bus.off('test', handler1);
    bus.emit('test', undefined);

    expect(handler1).not.toHaveBeenCalled();
    expect(handler2).toHaveBeenCalled();
  });
});
