# Engineering report

First checkup · 2026-12-25 · code at a43cf8d · by the `zoran-engineering` agent, then checked in the code by the main
session. How and when to run it again: the "Engineering lead" lines in `CLAUDE.md`. Each new report replaces this one.
Security matters that are still open are not written here (public repo); the owner is told directly.

**In one sentence:** well built for a small app without a server; the weakest part is what happens to the user's data
and messages when two devices or an outside service are involved.

| Practice | Result | Proof, or what is missing |
|---|---|---|
| 1 Clear goal | SMALL | Plan step and checklist in `CLAUDE.md`; features have no written acceptance checks |
| 2 Structure | SMALL | One module per job; `js/app.js` is 2,406 lines, so parallel sessions can collide in it |
| 3 Tests | SMALL | Unit, fake-Drive and real-browser tests (`tests/`), run on every PR; no time limits (#46), no Safari engine |
| 4 Data | **SERIOUS** | Problem 1; also #39 and #40 |
| 5 Changes | OK | Branches, PRs, full check on GitHub, `.claude/hooks/guard.mjs` with its own test |
| 6 Security | OK | No secrets in the code (the two hits in `tests/povratne.test.js` are fakes); input escaped, formula guard in the sheet script |
| 7 Failures | **SERIOUS** | Problem 2 |
| 8 Release | SMALL | One path to live; no check of the live app afterwards and no written way back (#45) |
| 9 Handover | OK | Spot checks of the docs were true |
| 10 Learning | SMALL | No list of bugs that reached users and why the tests missed them |

## Fix first
1. **SERIOUS, reproduced: sync deletes newer data without asking (#38, being fixed in another session).** A device on a
   version older than 1.13/1.14 uploads a copy without the drawing and strength inputs. The next sync on a newer
   device removes them (`primeni`, `js/drive.js`), with no question and no undo. `tests/drive.test.js` expects this
   deletion, so the tests could not catch it.
2. **SERIOUS, app side reproduced: "Hvala — poslato" even when saving failed (#41).** The app cannot read the
   answer (`no-cors`, `isprazniRed` in `js/povratne.js`), drops the message and tells nobody. Whether the live script
   has ever failed this way is not known.
3. **Reproduced: an edit made while a Drive copy downloads is lost (#39).** Found by the main session. Short window,
   longer on a slow connection.

## The rest (SMALL)
- #40 a copy in a newer format is overwritten; harmless until a second format exists, must be fixed before that.
- #42 the cleanup of old rows skips the survey sheet, though the privacy page promises deletion after 2 years.
- #43 the privacy page does not mention the survey.
- #44 switching mm/inch does not convert the lengths in "Korak 0"; the 5–500 mm limit catches most cases.
- No issue: saved variants have no backup file; without Drive they exist in one browser only (needs the owner's decision).

## Not checked
The live site, the live feedback script with its sheet and monthly cleanup, a real Google sign-in, a real iPhone or
Safari, whether a restore from Drive was ever tried on real devices, and the formulas beyond what the tests cover.
