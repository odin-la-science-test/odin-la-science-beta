# Canonical Forgejo repo-governance OpenTofu module — AgDR-0017 (SSH commit
# signing as canonical) + AgDR-0018 (CODEOWNERS + branch protection as IaC) +
# AgDR-0101 (OpenTofu as IaC) + AgDR-0016 (trunk-based mainline) + AgDR-0108
# (semantic-release). Enforces signed commits and the branch-protection
# invariants the paved road depends on.

terraform {
  required_providers {
    forgejo = {
      source  = "svalabs/forgejo"
      version = "~> 0.4"
    }
  }
}

variable "repos" {
  description = "Map of repo name -> owner managed by the paved road."
  type        = map(object({ owner = string }))
}

resource "forgejo_repository_branch_protection" "main" {
  for_each = var.repos

  repository = each.key
  owner      = each.value.owner
  branch     = "main"

  # AgDR-0017 — SSH commit signing is mandatory.
  require_signed_commits = true

  # AgDR-0155 (PR review process) — at least one approving review.
  required_approvals             = 1
  dismiss_stale_approvals        = true
  require_owners_approval        = true
  block_on_outdated_branch       = true
  block_on_official_review_requests = true
  block_on_rejected_reviews      = true

  # AgDR-0016 — trunk-based: linear history on main, no direct pushes.
  enable_push        = false
  enable_push_whitelist = false
  enable_force_push     = false
  required_status_checks = ["ci", "security", "contract-tests"]

  # AgDR-0108 — semantic-release writes the changelog commit; gated to the bot.
  protected_file_patterns = "CHANGELOG.md;package.json;**/package.json"
}
