import type { CorrectionDto } from './dto/correction.dto';

interface Token {
  readonly value: string;
  readonly start: number;
}

interface Change {
  i: number;
  j: number;
  offset: number;
  length: number;
  original: string;
  replacement: string;
}

// Above this token count the O(n*m) LCS table is not worth it for an
// interactive correction; fall back to a single whole-text correction.
const MAX_TOKENS = 2000;

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  const re = /\s+|\S+/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(input)) !== null) {
    tokens.push({ value: match[0], start: match.index });
  }
  return tokens;
}

/** Longest-common-subsequence lookup over token values, as a closure. */
function buildLcsLookup(a: Token[], b: Token[]): (i: number, j: number) => number {
  const n = a.length;
  const m = b.length;
  const width = m + 1;
  const dp = new Int32Array((n + 1) * width);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const same = a[i]!.value === b[j]!.value;
      dp[i * width + j] = same
        ? (dp[(i + 1) * width + (j + 1)] ?? 0) + 1
        : Math.max(dp[(i + 1) * width + j] ?? 0, dp[i * width + (j + 1)] ?? 0);
    }
  }
  return (i, j) => dp[i * width + j] ?? 0;
}

/** Accumulate one contiguous change run (deletions + insertions) from (startI, startJ). */
function collectChange(
  a: Token[],
  b: Token[],
  source: string,
  lcs: (i: number, j: number) => number,
  startI: number,
  startJ: number,
): Change {
  const n = a.length;
  const m = b.length;
  let i = startI;
  let j = startJ;
  const offset = i < n ? a[i]!.start : source.length;
  let end = offset;
  const insertions: string[] = [];

  while (i < n || j < m) {
    const ca = i < n ? a[i]! : null;
    const cb = j < m ? b[j]! : null;
    if (ca && ca.value === cb?.value) break;
    const preferDelete = ca !== null && (cb === null || lcs(i + 1, j) >= lcs(i, j + 1));
    if (preferDelete && ca) {
      end = ca.start + ca.value.length;
      i++;
    } else if (cb) {
      insertions.push(cb.value);
      j++;
    } else {
      break;
    }
  }

  return {
    i,
    j,
    offset,
    length: end - offset,
    original: source.slice(offset, end),
    replacement: insertions.join(''),
  };
}

/**
 * Word-level diff between the user's original text and the model-corrected text,
 * reconstructed into the `CorrectionDto[]` shape the frontend preview consumes
 * (AgDR-0206). Each entry is a changed segment with offsets into `original`, so
 * the existing accept/reject popover renders unchanged while the corrections are
 * produced by the self-hosted LLM.
 */
export function computeCorrections(original: string, corrected: string): CorrectionDto[] {
  if (original === corrected) return [];

  const a = tokenize(original);
  const b = tokenize(corrected);

  if (a.length > MAX_TOKENS || b.length > MAX_TOKENS) {
    return [
      {
        offset: 0,
        length: original.length,
        original,
        replacements: [corrected],
        message: 'Correction',
      },
    ];
  }

  const lcs = buildLcsLookup(a, b);
  const corrections: CorrectionDto[] = [];
  let i = 0;
  let j = 0;

  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i]!.value === b[j]!.value) {
      i++;
      j++;
      continue;
    }
    const change = collectChange(a, b, original, lcs, i, j);
    i = change.i;
    j = change.j;
    if (change.original !== change.replacement) {
      corrections.push({
        offset: change.offset,
        length: change.length,
        original: change.original,
        replacements: [change.replacement],
        message: 'Correction',
      });
    }
  }

  return corrections;
}
