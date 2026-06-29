// AgDR-0221 — skill/command authoring discipline fitness function.
// Mirrors run-agents-md-authoring-discipline.ts (AgDR-0159). Mechanically flags the
// detectable smells (rules 2/4: all-caps imperative walls, hardcoded URLs/ports, size
// budget); the principled rules (1 concise, 3 discovery-invariant, 6 tested) stay
// reviewer judgement per fragments/checklists/skill-authoring-discipline.md.
//
// Findings are WARNINGS by default (the corpus is mid-slim) — set SKILL_STRICT=1 to
// turn the size budget into a hard fail once skills are within budget. Node 22+ / tsx.

import { existsSync, globSync, readFileSync } from 'node:fs';

const RED = '\x1b[0;31m';
const YEL = '\x1b[1;33m';
const GRN = '\x1b[0;32m';
const NC = '\x1b[0m';

const IGNORE = [
  '**/node_modules/**',
  '**/.git/**',
  '**/dist/**',
  '**/build/**',
  '**/.turbo/**',
  '**/coverage/**',
];
const BUDGET = Number(process.env.SKILL_BUDGET ?? 200); // soft per-skill line budget (AgDR-0221 ⊃ AgDR-0159)
const STRICT = process.env.SKILL_STRICT === '1'; // turn the budget into a hard fail
const IMPERATIVE_CAP = 8; // all-caps MUST/NEVER/ALWAYS density before it reads as a "rule wall"

function resolveTargets(): string[] {
  const single = process.env.SKILL_MD;
  if (single) return existsSync(single) ? [single] : [];
  // Both OpenCode (.opencode/skills) and Claude-Code (.claude/skills) layouts live under
  // DOT-directories. node:fs globSync does NOT descend into dot-dirs behind a leading `**`
  // (the `dot` option is silently ignored), so the old `**/skills/*/SKILL.md` default
  // matched ZERO of the 21 SKILL.md files — the verifier inspected nothing in any
  // invocation (#428). Glob the two roots explicitly instead.
  const pattern = process.env.SKILL_MD_GLOB ?? [
    '.opencode/skills/*/SKILL.md',
    '.claude/skills/*/SKILL.md',
  ];
  const matches = globSync(pattern, { exclude: IGNORE });
  if (matches.length === 0) {
    // Zero match is a FAIL, not an info-skip: the guard AgDR-0221 declares in its
    // `verifications:` frontmatter must inspect ≥1 skill, else it is dead weight that
    // silently green-lights everything (#428 / AgDR-0231 corollary — "a guard that
    // never runs is not a guard"). A glob matching nothing means the layout moved or
    // the pattern rotted; fail loudly so it is fixed, not ignored.
    console.error(
      `${RED}FAIL${NC}: no SKILL.md matched ${JSON.stringify(pattern)} — the skill layout moved or the glob rotted; this verifier must inspect ≥1 skill (#428 / AgDR-0221 / AgDR-0231).`,
    );
    process.exit(1);
  }
  return matches.sort();
}

function checkFile(path: string): boolean {
  const lines = readFileSync(path, 'utf8').split(/\r?\n/);
  let hardFail = false;
  const warns: string[] = [];

  // Rule: size budget (soft by default; hard under SKILL_STRICT).
  if (lines.length > BUDGET) {
    const msg = `${path} has ${lines.length} lines, budget ${BUDGET} (AgDR-0221 rule 1 / 5 — slim or use progressive disclosure)`;
    if (STRICT) {
      console.error(`${RED}FAIL${NC}: ${msg}`);
      hardFail = true;
    } else warns.push(msg);
  }

  // Rule 2: all-caps imperative wall (yellow flag — give reasoning, don't pile up MUST/NEVER).
  const imperatives = (
    readFileSync(path, 'utf8').match(/\b(MUST|NEVER|ALWAYS|DO NOT|DON'T)\b/g) ?? []
  ).length;
  if (imperatives > IMPERATIVE_CAP)
    warns.push(
      `${imperatives} all-caps imperatives (cap ${IMPERATIVE_CAP}) — state the rule + the "why" instead (AgDR-0221 rule 2)`,
    );

  // Rule 4: hardcoded localhost ports / absolute URLs OUTSIDE fenced/example blocks (rot risk).
  let inFence = false;
  lines.forEach((line, idx) => {
    if (line.trimStart().startsWith('```')) {
      inFence = !inFence;
      return;
    }
    if (inFence) return;
    const m = line.match(/https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?|http:\/\/localhost:\d+/);
    if (m && !/e\.g\.|example|illustrative|current/i.test(line))
      warns.push(
        `${path}:${idx + 1}: hardcoded URL '${m[0]}' outside an example — derive at runtime / label as illustrative (AgDR-0221 rule 4)`,
      );
  });

  for (const w of warns) console.warn(`${YEL}WARN${NC}: ${w}`);
  if (!hardFail && warns.length === 0)
    console.log(
      `${GRN}ok${NC}: ${path} (${lines.length}/${BUDGET} lines) — mechanical checks pass (AgDR-0221; principled rules are reviewer judgement)`,
    );
  return !hardFail;
}

const targets = resolveTargets();
if (targets.length === 0) process.exit(0);
let anyFail = false;
for (const t of targets) if (!checkFile(t)) anyFail = true;
process.exit(anyFail ? 1 : 0);
