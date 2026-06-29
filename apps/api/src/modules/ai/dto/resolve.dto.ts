import { ApiProperty } from '@nestjs/swagger';

// AgDR-0217 / AgDR-LOCAL-0045 — strict resolution output. `kind` is a closed set;
// the model is a translator (it never emits a free-form action, and never any
// catalogue/fiche content). On `command`, `commandId` is guaranteed by the
// service to be one of the request's `items` (re-enforced server-side); on
// `search`/`compare` the model emits ONLY entity names/IDs in `terms` — the
// application fetches the records through the normal authorized data path and
// renders the fiche / field-by-field comparison client-side, so proprietary
// curated catalogue content never enters the LLM prompt (AgDR-LOCAL-0029 §3).
// Otherwise the service downgrades to `clarify`.
export type ResolveKind = 'command' | 'answer' | 'clarify' | 'search' | 'compare';

export class ResolveResponseDto {
  @ApiProperty({ enum: ['command', 'answer', 'clarify', 'search', 'compare'] })
  kind!: ResolveKind;

  /** Set iff kind=command — an id from the request's `items`. */
  @ApiProperty({ required: false })
  commandId?: string;

  /** Set iff kind=answer — a short grounded answer. */
  @ApiProperty({ required: false })
  answer?: string;

  /** Set iff kind=clarify — a follow-up question (never fabricate parameters). */
  @ApiProperty({ required: false })
  clarification?: string;

  /**
   * Set iff kind=search|compare — the entity names/IDs the model resolved the
   * query to (e.g. ["E. coli"] for a fiche, ["S. aureus", "S. epidermidis"] for
   * a comparison). The app fetches these via the existing federated search /
   * findById and drives the existing detail panel / comparison UI; the model
   * NEVER emits catalogue content, only names/IDs (AgDR-LOCAL-0045 / LOCAL-0029 §3).
   */
  @ApiProperty({ required: false, type: [String] })
  terms?: string[];
}
