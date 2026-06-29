// AI API — backed by the orval-generated client (AgDR-0080).
import { aiControllerCorrect, aiControllerResolve } from '@/api/generated/ai/ai';
import type {
  CorrectionDto,
  CorrectionRequestDto,
  CorrectionResponseDto,
  ResolveRequestDto,
  ResolveResponseDto,
} from '@/api/generated/schemas';

import type { ApiResult } from './module-api-factory';

export type CorrectionRequest = CorrectionRequestDto;
export type CorrectionResponse = CorrectionResponseDto;
export type ResolveRequest = ResolveRequestDto;
export type ResolveResponse = ResolveResponseDto;
export type { CorrectionDto };

// Self-hosted CPU inference (mistral-nemo via Ollama, AgDR-0206/0217) answers in
// ~5-15 s warm — well over the 15 s default fetch timeout, and a default retry just
// re-runs the (expensive, non-idempotent) generation. Give the LLM endpoints a
// generous single-shot budget (under the 60 s reverse-proxy ceiling), no auto-retry.
const LLM_REQUEST = { timeout: 45_000, skipErrorTransform: true } as const;

export const aiApi = {
  correctText: (data: CorrectionRequestDto): Promise<ApiResult<CorrectionResponseDto>> =>
    aiControllerCorrect(data, LLM_REQUEST).then((d) => ({ data: d })),
  // AgDR-0217 — Cmd+K `ask`: resolve a natural-language query to one command.
  resolve: (data: ResolveRequestDto): Promise<ApiResult<ResolveResponseDto>> =>
    aiControllerResolve(data, LLM_REQUEST).then((d) => ({ data: d })),
};
