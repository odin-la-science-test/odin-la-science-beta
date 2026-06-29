// ═══════════════════════════════════════════════════════════════════════════
// BUFFER-CALC API — Buffer solution calculator
//
// The available-solutions list goes through the orval-generated client
// (AgDR-0080), wrapped into the `{ data }` shape the hook reads.
// ═══════════════════════════════════════════════════════════════════════════

import { bufferCalcControllerGetAvailableSolutions } from '@/api/generated/buffer-calc/buffer-calc';
import type { ApiResult } from '@/api/module-api-factory';

import type { AvailableSolution } from './types';

export const bufferCalcApi = {
  getAvailableSolutions: (): Promise<ApiResult<AvailableSolution[]>> =>
    bufferCalcControllerGetAvailableSolutions().then((r) => ({ data: r.data })),
};
