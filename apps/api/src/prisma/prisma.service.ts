import { Injectable, OnApplicationShutdown, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnApplicationShutdown {
  constructor() {
    // Architectural exception: PrismaClient must be instantiated before NestJS injection.
    // DATABASE_URL is validated by the Zod schema at app startup (AppModule); the
    // inline guard fails fast with a clear message if the constructor runs before
    // that validation (e.g. in a standalone script) instead of a silent undefined.
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set');
    }
    const adapter = new PrismaPg({ connectionString });
    super({
      adapter,
      log: ['warn', 'error'],
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  // AgDR-0070 §3 — disconnect on OnApplicationShutdown, which NestJS fires AFTER
  // existing connections are closed (onModuleDestroy → beforeApplicationShutdown
  // → connection close → onApplicationShutdown), so the pool is not torn down
  // while in-flight requests are still draining.
  async onApplicationShutdown() {
    await this.$disconnect();
  }
}
