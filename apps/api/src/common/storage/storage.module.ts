import { Global, Module } from '@nestjs/common';

import { MinioModule } from '../minio/minio.module';
import { FileStoragePort } from './file-storage.port';
import { S3StorageAdapter } from './s3-storage.adapter';

/**
 * Provides the backend-neutral {@link FileStoragePort} (AgDR-LOCAL-0018),
 * bound to the {@link S3StorageAdapter}. `@Global` so every file-touching
 * module can inject the port without re-importing.
 */
@Global()
@Module({
  imports: [MinioModule],
  providers: [{ provide: FileStoragePort, useClass: S3StorageAdapter }],
  exports: [FileStoragePort],
})
export class StorageModule {}
