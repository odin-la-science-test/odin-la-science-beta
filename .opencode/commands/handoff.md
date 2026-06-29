---
description: Save session state to `.agent-session/` + commit, then end the turn so the user can /clear + "continue" for a fresh-context resume (AgDR-0168 revised).
agent: build
---

The user (or you, autonomously, when sensing context fill) is invoking a session handoff. Per AgDR-0168 (revised Phase B design), execute these steps in order and **do not add any prose after step 4**:

1. **Distill** the current task progress into:
   - `.agent-session/features.json` — machine-parseable task list (`status` ∈ todo / in_progress / blocked / done; one entry per concrete sub-task).
   - `.agent-session/state.md` — prose with the sections **Done**, **Decisions** (link AgDRs), **Critical files**, **Next**, **Blockers**.
   - **Do NOT dump the conversation transcript.** Distill: what was decided, what's left, where to pick up. The next session reads these and resumes from them.

2. **Commit** (with the mandatory AgDR-0166 AI-provenance trailer — `<agent-id>` is your orchestrator id, sentinel domain literal):

   ```sh
   git add .agent-session/ && git commit \
     -m "chore(session): handoff before fresh-context resume" \
     -m "Co-Authored-By: <agent-id> <noreply@paved-road.local>"
   ```

3. **Push a notification** to ntfy so the user gets a phone alert that a fresh-context resume is ready:

   ```sh
   [ -n "$NTFY_URL" ] && [ -n "$NTFY_TOPIC" ] && curl -sf -X POST "$NTFY_URL/$NTFY_TOPIC" \
     -H "Title: handoff ready" \
     -H "Priority: high" \
     ${NTFY_TOKEN:+-H "Authorization: Bearer $NTFY_TOKEN"} \
     -d "Task state saved to .agent-session/. Type /clear then \"continue\" to resume in a fresh context." >/dev/null 2>&1 || true
   ```

4. **End the turn** with this exact final line and nothing after it:

   > Handoff ready. Type `/clear`, then send `continue` (or anything) to resume from `.agent-session/` in a fresh context.

The reason for the manual /clear: CC and opencode don't currently expose a public "fresh-context-with-state-resume" primitive that an agent can self-invoke. The user's 2 manual taps (/clear + send a message) are accepted as the boring cost of staying out of fragile process-management hacks. Re-evaluate when either agent ships such a primitive.
