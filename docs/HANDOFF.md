# ZORAN — handoff

Read this first, then `CLAUDE.md` (the working procedure: branch, full check, PR, merge) and `README.md` (every
feature). Last checked against the code: 2026-12-24.

## What it is
A free calculator for cylindrical involute gears (spur and helical), styled like an old engineering handbook. All app
text is Serbian (Latin script). An offline web app that installs to the phone; no accounts.

- Live: https://bagaljivko.github.io/ZORAN/ (GitHub Pages, from `main`: merging is releasing). The app lives under
  `/ZORAN/`, so every path must be relative.
- The repo is public: no personal data, no secrets.

## Run, test, release
- Run: `python3 -m http.server 8765` in the folder **above** the repo, then open http://127.0.0.1:8765/ZORAN/ (the
  folder must be named `ZORAN`). There is no build step.
- Quick tests, no browser: `node tests/proracun.test.js`, `node tests/drive.test.js`, `node tests/povratne.test.js`.
- Full check before every PR: `node tests/provera-aplikacije.js` (about 2 minutes, needs Playwright with Chromium).
- Release: raise `CACHE_VERSION` (`sw.js`) and `APP_VERSION` (`js/app.js`) and add an entry to `novosti.html`. The full
  list, and when Claude may merge by itself, is in `CLAUDE.md`.

## Where things are
The file map is in `CLAUDE.md`, "Kako je projekat organizovan". Most used: `js/proracun.js` (all the maths, pure
functions), `js/app.js` (interface), `js/drive.js` (Drive sync), `js/povratne.js` (feedback).

## Be careful with
- **Formulas:** engineers rely on the results. No formula changes without a new test that covers it.
- **Saved calculations** live in the user's browser and their own Google Drive. Changing the format needs a migration.

## Access
- GitHub: write access to this repo, from the owner.
- Google sign-in (Drive sync) uses an OAuth client in the owner's Google Cloud. Only the owner can change it.
- Feedback goes through an Apps Script to a Google Sheet in the owner's account. The script's source is
  `tools/zoran-povratne.gs`; a change there works only after the owner deploys it again
  (`tools/POVRATNE-UPUTSTVO.md`).

## Working on it together
- Rules: "Working alongside other Claudes" in `CLAUDE.md`. In short: one GitHub issue per piece of work, claim it
  before you start, your own branch and an early draft PR, never straight to `main`, check the other open PRs first.
- GitHub has no branch protection on `main`, so these rules and the hooks in `.claude/` are the only protection.
- What is being worked on right now: the open issues labelled `in-progress` and the open PRs.
- Stopping halfway: push your branch and write on the issue what is done, what is left and what you did not test.
- When something below changes, update this file in the same PR. If it disagrees with the code, the code is right.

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
