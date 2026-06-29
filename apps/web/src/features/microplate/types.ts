// ===============================================================
// MICROPLATE TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// Aliases over the orval-generated DTOs (the AgDR-0080 fitness function).
// `MicroPlate.wellCount` is computed server-side (was declared FE-side but never
// returned). No well `search` type: the backend exposes no wells/search route.
// ===============================================================

export type {
  ApplyContentDto as ApplyContentRequest,
  CreateMicroPlateDto as CreateMicroPlateRequest,
  CreatePlateTemplateDto as CreatePlateTemplateRequest,
  CreateWellContentDto as CreateWellContentRequest,
  CreateWellDto as CreateWellRequest,
  CreateWellResultDto as CreateWellResultRequest,
  MicroPlateDto as MicroPlate,
  PlateTemplateDto as PlateTemplate,
  UpdateMicroPlateDto as UpdateMicroPlateRequest,
  UpdateWellDto as UpdateWellRequest,
  WellDto as Well,
  WellContentDto as WellContent,
  WellResultDto as WellResult,
} from '@/api/generated/schemas';

/**
 * Additive blend of N hex colours into one (user requirement: overlapping
 * elements' colours "fusionnent"). Mirrors the backend `mergeColors`
 * (microplate.service.ts) so the PDF export and the live grid agree. Returns
 * null when no colour is set so the caller can use a neutral fill.
 */
export function mergeWellColors(colors: (string | null | undefined)[]): string | null {
  const valid = colors.filter(
    (c): c is string => !!c && /^#[0-9a-fA-F]{6}/.test(c),
  );
  if (valid.length === 0) return null;
  let r = 0;
  let g = 0;
  let b = 0;
  for (const c of valid) {
    r += parseInt(c.slice(1, 3), 16);
    g += parseInt(c.slice(3, 5), 16);
    b += parseInt(c.slice(5, 7), 16);
  }
  const n = valid.length;
  const hex = (v: number): string =>
    Math.round(v / n)
      .toString(16)
      .padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}
