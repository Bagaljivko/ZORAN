#!/usr/bin/env bash
# Blocks commits and pushes to main: see "Working alongside other Claudes" in CLAUDE.md.
# shortcut: checks the branch of the project folder only, so `cd other-folder && git commit` is not caught; upgrade if that happens.
cmd=$(sed -E 's/.*"command":[[:space:]]*"(([^"\\]|\\.)*)".*/\1/')
branch=$(git -C "${CLAUDE_PROJECT_DIR:-.}" branch --show-current 2>/dev/null)
if { [ "$branch" = main ] && echo "$cmd" | grep -Eq 'git.*(commit|push)'; } ||
   echo "$cmd" | grep -Eq 'git.*push.*([[:space:]]|:|refs/heads/)(main|master)([[:space:]]|$)'; then
  echo "Blocked: never commit or push to main. Follow 'Working alongside other Claudes' in CLAUDE.md: claim an issue, work on branch claude/<issue>-<name>, merge through a PR." >&2
  exit 2
fi
exit 0
