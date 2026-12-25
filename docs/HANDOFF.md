# ZORAN — handoff

Read this first, then `CLAUDE.md` (the working procedure: branch, full check, PR, merge) and `README.md`.

## Saving GitHub minutes and Claude credits

Follow the Cookbook (github.com/Bagaljivko/Cookbook); don't copy its rules here, read them there:

- **GitHub minutes:** `recipes/spend-fewer-github-minutes.md`. The full check (`node tests/provera-aplikacije.js`)
  always runs locally before every push; GitHub's "Provera" is the second gate, never the only one.
- **Claude credits:** `rules/save-credits.md`. Cheapest model that fits the task, subagents for broad searches, no
  re-reading files already in context, `/compact` between phases. Agents in `.claude/agents` carry their own `model:`.
- **Ponytail on `ultra` in every session** (set up in `.claude/settings.json`; see the Ponytail line in `CLAUDE.md`).
- **End of session:** the Cookbook give-back runs on the cheapest model: a `haiku` subagent writes it; whatever it
  can't place goes as one line to the Cookbook's `inbox.md`.
- **Think before coding:** `rules/think-before-coding.md`. Don't guess, change only what the task needs, prove it
  with a check, and "grill me" (question rounds with a recommended answer) before a new project or a bigger change.
- **How well the app is built, and what is still open:** [engineering-report.md](engineering-report.md), from the
  `zoran-engineering` agent. When to run it again: the "Engineering lead" lines in `CLAUDE.md`.
