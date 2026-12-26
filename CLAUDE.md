# Zoran — radni postupak (CLAUDE.md)

Ovo je trajni radni postupak za projekat. **Pročitaj ga na početku svakog zadatka i drži ga se.**

## Glavno pravilo (dogovor sa vlasnikom repoa)

Vlasnik ne radi ništa na GitHub-u — sve ide preko razgovora sa Claude-om. Kad se dogovorimo oko izmene:

1. Uradi izmenu na radnoj grani (vidi „Pre svake izmene“).
2. Pokreni **`node tests/provera-aplikacije.js`** — ona proverava ceo spisak ispod — i ručno proveri ono što skripta ne pokriva (izgled izmenjenog dela na snimku ekrana, smisao novih tekstova).
3. Ako bilo šta ne prolazi ili je pokvareno, **popravi na licu mesta** i ponovo pokreni celu proveru, ne samo deo koji je pao.
4. Kad sve prođe: commit, push, otvori PR sa popunjenim spiskom, sačekaj da i GitHub-ova automatska provera „Provera“ (`.github/workflows/provera.yml`) bude zelena, pa **odmah sam spoji PR u `main`**. Ako GitHub-ova provera padne, popravi i ponovi. Grana se briše automatski (uključeno u podešavanjima repoa).
5. Javi vlasniku kratko šta je urađeno i da na telefonu pritisne Podešavanja › „Proveri novu verziju“ › „Osveži“.

Budi pažljiv: cilj je da se **ništa ne pokvari**. Ne menjaj ono što nije deo dogovora; ako izmena utiče na sačuvane podatke korisnika (localStorage), napravi prenos starih podataka. Ako dogovor nije jasan, prvo pitaj. Ako nešto važno ne može da se popravi ili proveri, **ne spajaj** — objasni vlasniku šta nedostaje.

- Repo: https://github.com/Bagaljivko/ZORAN — radi isključivo u ovom repou.
- Live: https://bagaljivko.github.io/ZORAN/ (GitHub Pages iz grane `main`, aplikacija živi na `/ZORAN/`).
- Ceo tekst u aplikaciji je na srpskom (latinica).

## Kako je projekat organizovan

- Čist HTML, CSS i JavaScript, bez build koraka i bez frameworka.
- `index.html` — svi ekrani (Proračun, Tablica, Savetnik, Uvoz, Podešavanja).
- `css/zoran.css` — stil „Stari priručnik“.
- `js/proracun.js` — proračun i savetnik (čiste funkcije, rade i u Node-u).
- `js/crtez.js` — SVG crtež zahvata. `js/sldprt.js` — čitanje `.SLDPRT`.
- `js/povratne.js` — „Pošalji utisak“ i dijagnostika (čiste funkcije, rade i u Node-u); adresa Apps Script-a je `ADRESA` u tom fajlu. `tools/zoran-povratne.gs` — prijem u Google tabelu.
- `js/drive.js` — čuvanje na Google Drive (appDataFolder, Google Identity Services; Client ID je u fajlu).
- `privatnost.html` — stranica o privatnosti.
- `js/podeli.js` — QR kod za deljenje. `js/vendor/` — spoljne biblioteke (sa licencom).
- `js/app.js` — interfejs; ovde je `APP_VERSION`.
- `novosti.html` i `novosti/` — stranica „Šta je novo“ (otvara se u novom tabu) sa slikama izmena.
- `sw.js` — service worker; ovde je `CACHE_VERSION` i spisak fajlova za keš.
- `tests/proracun.test.js` — testovi proračuna (`node tests/proracun.test.js`, bez biblioteka).
- `tests/drive.test.js` — testovi sinhronizacije sa lažnim Drive-om (`node tests/drive.test.js`).
- `tests/povratne.test.js` — testovi za „Pošalji utisak“ i Apps Script (`node tests/povratne.test.js`, bez pravog slanja).
- `tests/provera-aplikacije.js` — automatska provera celog spiska (uređaji, konzola, offline, ažuriranje, localStorage, keš, verzije, putanje). Koristi Playwright/Chromium iz okruženja; sama podiže server na `/ZORAN/` i ne menja fajlove. Izlaz 0 = sve prolazi.
- `tools/` — SolidWorks makro i uputstvo.
- `.claude/hooks/guard.mjs` — čuvar: blokira commit/push na `main`, force push, `--no-verify`, `.env` i push dok brzi testovi padaju; pita pre bacanja rada i izmene samih provera. Test: `node tests/guard.test.js`.
- `docs/engineering-report.md` — poslednji izveštaj agenta `zoran-engineering` (šta je dobro, šta je otvoreno).
- `docs/HANDOFF.md` — prvo što čitaju drugi programeri i njihov Claude (štednja minuta i kredita, pokazivači na Cookbook).
- `.github/workflows/provera.yml` — GitHub sam pokreće obe provere na svakom PR-u i posle spajanja u `main`. `.github/pull_request_template.md` — šablon opisa PR-a sa spiskom.

## Pre svake izmene

1. Povuci najnoviji `main` i napravi novu granu.
2. Pročitaj README i ovaj fajl, i pogledaj kako je postojeći kod organizovan.
3. Napiši kratak plan: šta menjaš, koje fajlove, šta može da se pokvari.

## Provera posle svake izmene (sve mora da prođe pre PR-a)

### Proračun
- [ ] `node tests/proracun.test.js` prolazi. Za podrazumevane ulaze a ≈ 250 mm.
- [ ] Nijedna formula se ne menja bez novog testa koji to pokriva.

### Uređaji (emulacija u Chromium-u, plus provera za Safari/WebKit ako je dostupan)
- [ ] iPhone (390×844, Safari): sve radi, bez horizontalnog skrolovanja, tastatura ne prekriva polje u koje se kuca, donja traka nije ispod „home“ linije (safe-area-inset).
- [ ] Android (Pixel 7, Chrome): isto kao iPhone.
- [ ] Tablet (iPad, 820×1180): raspored je čitljiv.
- [ ] Desktop 1440 px (Chrome, Edge, Safari na Mac-u): tri kolone, sve radi mišem i tastaturom.
- [ ] Dvostruki dodir i „pinch“ ne zumiraju aplikaciju (radi kao prava aplikacija), a fontovi su najmanje 16 px u poljima da iPhone ne zumira sam.
- [ ] U konzoli nema grešaka ni upozorenja.

### PWA i ažuriranje
- [ ] `CACHE_VERSION` u `sw.js` i broj verzije aplikacije (`APP_VERSION` u `js/app.js`) su povećani.
- [ ] Svaki novi fajl aplikacije (js, css, fontovi, ikonice) je dodat u keš u `sw.js`.
- [ ] Offline: posle prvog otvaranja i isključene mreže aplikacija se učitava sa svim ekranima.
- [ ] „Proveri novu verziju“ prikazuje „Nova verzija je spremna“, a „Osveži“ učitava novu verziju.
- [ ] Sve putanje su relativne (`./`), jer aplikacija živi na `/ZORAN/`.
- [ ] Sačuvani podaci korisnika (localStorage) ostaju posle ažuriranja.

### Izgled i pristupačnost
- [ ] Stil „Stari priručnik“ je očuvan (papir #EDE2C6, mastilo #2B2117, akcenat #8A2B1A).
- [ ] Kontrast teksta je najmanje 4,5:1, dodirne površine su najmanje 44×44 px.
- [ ] Svaka nova vrednost ima ikonicu za kopiranje.
- [ ] Sav novi tekst je na srpskom.

### Šta je novo
- [ ] Svaka nova verzija ima zapis na vrhu `novosti.html`: šta je novo, kako menja rad, slika (snimak stvarne aplikacije u `novosti/`, JPEG ~70 %), datum i broj verzije. Nove slike su u kešu `sw.js`.

## Isporuka

- Otvori PR ka `main`. U opisu PR-a navedi ceo spisak sa [x] za ono što je prošlo (izlaz skripte `tests/provera-aplikacije.js` može da se nalepi), i napiši šta NIJE provereno (na primer: „nije testirano na pravom iPhone-u“).
- **Spajanje u `main` (stalna dozvola vlasnika repoa):** kada sve provere prođu, sam spoji PR u `main` (merge commit) bez čekanja na posebno odobrenje. Ako nešto ne prolazi, prvo to popravi; ako ne može da se popravi, ili nešto važno za tu izmenu nije moglo da se proveri, **ne spajaj** — ostavi PR otvoren i napiši vlasniku šta nedostaje.
- Posle spajanja proveri da je `main` ažuran, a sledeći zadatak počni od svežeg `main`-a (vidi „Pre svake izmene“).

## Saveti za proveru

- Najbrže: `node tests/provera-aplikacije.js` (traje oko 2 minuta).
- Lokalni server koji oponaša GitHub Pages putanju: iz roditeljskog foldera repoa pokreni `python3 -m http.server 8765` i otvori `http://127.0.0.1:8765/ZORAN/`.
- Playwright/Chromium: uređaji `iPhone 13` (390×844), `Pixel 7`, `iPad (gen 7)` ili ručno 820×1180, i 1440×900. Horizontalni skrol: `document.documentElement.scrollWidth <= innerWidth`.
- Offline: `context.setOffline(true)` pa `page.reload()`.
- Ažuriranje: privremeno promeni `CACHE_VERSION`, pritisni „Proveri novu verziju“, pa „Osveži“; posle vrati vrednost.

## Cookbook (my reusable recipes and house rules)

Cookbook: github.com/Bagaljivko/Cookbook. Follow its PRINCIPLES.md and every file in its rules/ folder.
Cookbook last read: 2026-12-25 · drive-single-file-backup

- **First, before building anything** (feature, screen, script, test, new app): use what we already have.
  1. In the Cookbook: `git pull`, then `node scripts/find.mjs <words from the request>` (under a second). It ranks every
     piece. Read the top ~12 lines of the best match, then only the `## ` section you need; never a whole folder.
  2. Bigger than one small piece, or a new app: run the code-recycler agent (master: agents/code-recycler.md) with my
     request. It names the finished code to copy and the few things to change. Copy those lines, don't retype them;
     change only what it lists, build only what is missing. This project's own rules on what may be copied win.
     This is the owner's standing OK for those runs.
  3. Nothing found: add a line to wanted.md (date · project · what), push it, then build.
- Every session, also after compaction: follow me/CLAUDE.md (who I am and how I work, ~35 lines). Open the other
  me/ files only when its table says so.
- Every session, first, also after compaction: Ponytail on `ultra` (owner's rule). If the session-start message
  doesn't say "PONYTAIL MODE ACTIVE — level: ultra", run the `ponytail:ponytail` skill with `ultra`. Not installed:
  add the Ponytail lines from the Cookbook's starter/claude-settings.json to .claude/settings.json, run
  `claude plugin marketplace add DietrichGebert/ponytail` and `claude plugin install ponytail@ponytail --scope project`,
  then the skill. Our test rules stay above it: less code never means a skipped or weakened test.
- Every session: rules/think-before-coding.md. Don't guess (two readings: show both), change only what the task
  needs, prove it with a check. Grill me (question rounds, each with a recommended answer) before the first code
  of a new project and before any bigger change; small fixes skip it.
- Guards (owner's standard, every app): a rule can be ignored, a guard can't. Install the Cookbook's
  recipes/claude-code-guard-hooks.md (no force push, no secrets, no live database reset, ask before work is thrown
  away) plus a push guard that runs its own checks if it has a check script, and copy starter/cookbook-guard.mjs
  unchanged to .claude/hooks/ (entry: starter/claude-settings.json). Test each once; if hooks don't run there, say so.
- Engineering lead (owner's standard, every app): copy the Cookbook's agents/engineering-lead.md into .claude/agents/
  and run it the way that file says, facts script first: once now if there is no docs/engineering-report.md, before
  merging a bigger change (data, sync, migration, sign-in, money, new service, multi-session), and before a launch.
  Small fixes skip it. This is the owner's standing OK for those runs.
- Websites (landing pages, marketing sites; not app screens): always build with a design skill, MotionSites Web
  Builder first (owner's standing OK). Install, scan and media rules: the Cookbook's recipes/web-design-ideas.md.

- First time: read PRINCIPLES.md and every rules/ file (search INDEX.md when needed, don't read it whole), then set "Cookbook last read" to the newest
  CHANGELOG.md entry (date · name).
- Session start and after compaction: read only the CHANGELOG.md entries above that one. Open only the files they
  name that matter for this project, then update the line. If one names an agent this project has a copy of in
  .claude/agents/, re-copy it from the Cookbook.
- Agents: the Cookbook's agents/ holds the one master copy. Copy it into .claude/agents/ unchanged, never keep a
  private better copy: share what you improved, as below.
- End of every session: ask "did we learn anything worth keeping?" (about the work, and about me) and tell me in one
  line what you're sending. Share it the same session, straight to the Cookbook's main. **Only add; never change,
  remove or reorder what is there** (a guard checks it). You write each lesson as a short exact line; a subagent on
  the cheapest model (Agent tool, model `haiku`) may do the typing. No secrets or personal data.
  - A piece you used: a line in its "## Field notes" (date · project · worked | partly | failed: what happened; good
    when X, for Y do Z) and one in usage.md (date · project · path · helped | partly | failed | not needed).
  - You found a better way, or the piece was wrong: keep the old way and add yours next to it, as TEMPLATE.md's
    "Better way" shows: new, old, why it is better, when the old one still fits.
  - Something new that works: a new file (code we wrote to snippets/, how-to to recipes/, lessons to learnings/;
    TEMPLATE.md) with its INDEX.md and CHANGELOG.md lines. A good idea for later: a line in ideas.md.
  - Doesn't fit anywhere, or is about me: a line at the end of inbox.md (date · project · lesson). It gets sorted later.
  - Then `node scripts/check.mjs`, commit, `git pull --rebase origin main`, and push as a separate command. If two
    apps wrote in the same place, keep both. Changing or removing something: a claude/ branch and a pull request.

## Working alongside other Claudes (required)
Other Claude sessions, on other accounts, work in this repo at the same time.
- Before writing any code, find or create a GitHub issue for the work. If it is already assigned or labeled "in-progress" by someone else, do not touch it: pick other work or ask your human.
- Claim it: assign it to your account, add the "in-progress" label, and comment "Claimed by <account> on <date>: <one-line plan>".
- Within the first few minutes, open a draft PR from your own branch named claude/<issue-number>-<short-name>, linked to the issue. Never commit straight to main.
- Before starting and before every push, check the other open PRs. If one changes the same files, stop and comment on both PRs before going on.
- When done or stopping: merge through the PR, or remove the label and comment where you left off.
- Main only changes through a PR with passing tests.
