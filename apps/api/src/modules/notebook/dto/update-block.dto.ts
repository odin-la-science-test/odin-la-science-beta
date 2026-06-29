import { createZodDto } from 'nestjs-zod';

import { CreateBlockSchema } from './create-block.dto';

// Partial of create — type is also patchable but usually only position/size/
// content/number/label move. Strict, all optional.
export const UpdateBlockSchema = CreateBlockSchema.partial();
export class UpdateBlockDto extends createZodDto(UpdateBlockSchema) {}
