// ═══════════════════════════════════════════════════════════════════════════
// CELL COUNT TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// `CellCount`/`Create…`/`Update…` alias the orval-generated DTOs, so a backend
// contract change surfaces as a TS error here and in every consumer (the
// AgDR-0080 fitness function). `chamberType` is now an enum on the response DTO
// (was a bare `string` — fixed backend-side to match the create/update enum).
// The differential percentages (`neutrophilPct`, …) the hand-written interface
// declared were never returned by the backend; they are derived FE-side in the
// detail panel from the raw counts.
// ═══════════════════════════════════════════════════════════════════════════

import type { CellCountDtoChamberType } from '@/api/generated/schemas';

// The DTO field is nullable, so the generated enum type carries `| null`; the
// label helper only handles the real values, so strip it.
export type ChamberType = NonNullable<CellCountDtoChamberType>;

export type {
  CellCountDto as CellCount,
  CreateCellCountDto as CreateCellCountRequest,
  UpdateCellCountDto as UpdateCellCountRequest,
} from '@/api/generated/schemas';

export function getChamberTypeLabelKey(chamberType: ChamberType): string {
  switch (chamberType) {
    case 'MALASSEZ':
      return 'cellCount.chambers.MALASSEZ';
    case 'THOMA':
      return 'cellCount.chambers.THOMA';
    default: {
      const _exhaustive: never = chamberType;
      return _exhaustive;
    }
  }
}
