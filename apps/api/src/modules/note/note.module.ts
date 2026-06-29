import { Module } from '@nestjs/common';

import { CollectionAccessModule } from '../../common/collection/collection-access.module';
import { NoteController } from './note.controller';
import { NoteService } from './note.service';

@Module({
  imports: [CollectionAccessModule],
  controllers: [NoteController],
  providers: [NoteService],
  exports: [NoteService],
})
export class NoteModule {}
