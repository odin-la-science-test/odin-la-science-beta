<#
claude-night.ps1 — run one fully-autonomous Claude Code session with zero permission prompts.

Why: explicit `ask` rules force a prompt even in bypassPermissions mode (by design,
https://code.claude.com/docs/en/permission-modes), and permission rules MERGE across
settings scopes (deny > ask > allow regardless of file), so a local allow can never
override a project ask/deny. The only way to get a prompt-free unattended run is to
remove the `ask` lists for the duration of the session. `deny` rules are deliberately
kept: they never prompt (they just block the call), so they remain the safety floor
while the agent runs unattended.

Usage:
  ./scripts/claude-night.ps1              # strip asks, run `claude --dangerously-skip-permissions`, restore on exit
  ./scripts/claude-night.ps1 -p "..."     # extra args are passed through to claude
  ./scripts/claude-night.ps1 -On          # strip asks only (for a session started elsewhere, e.g. VS Code extension)
  ./scripts/claude-night.ps1 -Off         # restore the original settings (run it in the morning)
#>
[CmdletBinding()]
param(
  [switch]$On,
  [switch]$Off,
  [Parameter(ValueFromRemainingArguments = $true)][string[]]$ClaudeArgs
)

$repo = Split-Path $PSScriptRoot -Parent
$files = @(
  (Join-Path $repo '.claude/settings.json'),
  (Join-Path $repo '.claude/settings.local.json')
)

function Enable-Night {
  foreach ($f in $files) {
    if (-not (Test-Path $f)) { continue }
    $bak = "$f.night-bak"
    # A leftover backup means a previous run did not restore — keep it, it holds the original.
    if (-not (Test-Path $bak)) { Copy-Item $f $bak }
    $json = Get-Content $f -Raw | ConvertFrom-Json
    if ($json.permissions -and $json.permissions.PSObject.Properties['ask']) {
      $json.permissions.ask = @()
      $json | ConvertTo-Json -Depth 32 | Set-Content $f -Encoding utf8
    }
  }
  # Keep the stripped committed file out of any commit the night agent makes.
  git -C $repo update-index --skip-worktree .claude/settings.json
  Write-Host 'night mode ON - ask rules stripped, deny rules kept as safety floor.'
}

function Disable-Night {
  git -C $repo update-index --no-skip-worktree .claude/settings.json
  foreach ($f in $files) {
    $bak = "$f.night-bak"
    if (Test-Path $bak) { Move-Item $bak $f -Force }
  }
  Write-Host 'night mode OFF - original settings restored.'
}

if ($On) { Enable-Night; exit 0 }
if ($Off) { Disable-Night; exit 0 }

Enable-Night
try {
  claude --dangerously-skip-permissions @ClaudeArgs
}
finally {
  Disable-Night
}
