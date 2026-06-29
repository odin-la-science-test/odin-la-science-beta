import { io, type Socket } from 'socket.io-client';

/**
 * Create a socket.io client for one of the app's realtime namespaces (e.g.
 * '/messaging', '/video-call') with the shared connection policy. Single source
 * of truth so the option block isn't copy-pasted per feature (AgDR-0096,
 * AgDR-0154 DRY). `autoConnect` is false — callers call `.connect()` when ready
 * (they defer it slightly to avoid a startup race).
 */
export function createNamespaceSocket(namespace: string): Socket {
  return io(namespace, {
    withCredentials: true,
    transports: ['websocket'],
    autoConnect: false,
    reconnectionDelay: 5_000,
    reconnectionDelayMax: 30_000,
    reconnectionAttempts: 10,
  });
}
