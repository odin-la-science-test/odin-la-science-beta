// Force load `@types/multer` so its `declare global { namespace Express.Multer }`
// augmentation is picked up. We don't `import multer` anywhere directly
// (we use the @nestjs/platform-express wrapper) so without this reference
// the `Express.Multer.File` namespace would not resolve at typecheck.
/// <reference types="multer" />

import type { AuthUser } from '../auth/jwt.strategy';

declare global {
  namespace Express {
    // Passport defines `Express.User` as an empty interface that consumers
    // augment with their own auth user shape. `request.user` is typed as
    // `Express.User | undefined`, so augmenting here gives every controller
    // a fully typed `request.user`.
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface User extends AuthUser {}
  }
}

export {};
