import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). Same as create but date optional.
export const UpdateCellCountSchema = z.strictObject({
  date: isoDateString.optional().describe('Count date'),
  sampleId: z.string().max(100).optional(),
  totalWbc: z.int().optional(),
  neutrophils: z.int().optional(),
  eosinophils: z.int().optional(),
  basophils: z.int().optional(),
  monocytes: z.int().optional(),
  lymphocytes: z.int().optional(),
  // BigInt columns — must reject floats: BigInt(4.5) throws RangeError, turning a
  // contract-valid value into a 500. Use z.int() (volume/dilutionFactor stay
  // z.number() as they are genuine decimals). Mirrors create-cell-count.dto.ts.
  erythrocytes: z.int().optional(),
  platelets: z.int().optional(),
  volume: z.number().optional(),
  dilutionFactor: z.number().optional(),
  erythrocyteAnomalies: z.string().optional(),
  leukocyteAnomalies: z.string().optional(),
  bacteria: z.int().optional(),
  chamberType: z.enum(['MALASSEZ', 'THOMA']).optional(),
  notes: z.string().optional(),
});

export class UpdateCellCountDto extends createZodDto(UpdateCellCountSchema) {}
