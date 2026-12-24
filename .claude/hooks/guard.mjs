// PreToolUse čuvar za ZORAN (Cookbook: recipes/claude-code-guard-hooks.md, standard od 2026-12-24).
// Izlaz 2 = blokirano (razlog na stderr); "ask" = vlasnik potvrđuje; bez ispisa = dozvoljeno.
// Čita stvarne git komande (reči po reči), a ne tekst, pa ga poruka commit-a ili sadržaj fajla ne zbunjuju.
// Granica: komanda sakrivena u promenljivoj, skripti ili `bash -c` prolazi. Ovo je pojas, ne zid.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { relative, resolve } from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const block = (why) => { process.stderr.write(`Blocked by .claude/hooks/guard.mjs: ${why}\n`.slice(0, 4000)); process.exit(2); };
let askWhy = '';
const ask = (why) => { askWhy ||= why; };

// brze provere pre svakog push-a (sekunde); ceo spisak u pregledaču ide po CLAUDE.md
const CHECKS = ['tests/proracun.test.js', 'tests/povratne.test.js', 'tests/drive.test.js'];
const PROTECTED = /^(\.github\/workflows\/|\.claude\/(hooks\/|settings\.json$)|tests\/guard\.test\.js$)/;
const SECRET = /(^|\/)\.env(\.[\w.-]+)?$/;
const isSecret = (p) => SECRET.test(p) && !p.endsWith('.example');
const isMain = (b) => b === 'main' || b === 'master';

let input;
try { input = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch { process.exit(0); }
const args = input.tool_input || {};

/** Deli komandu na pojedinačne komande (nizove reči); tekst pod navodnicima je jedna reč, heredoc se preskače. */
function split(src) {
  const out = [];
  let words = [], w = '', has = false, q = '', docs = [];
  const word = () => { if (has) words.push(w); w = ''; has = false; };
  const end = () => { word(); if (words.length) out.push(words); words = []; };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === q) q = '';
      else if (c === '\\' && q === '"' && i + 1 < src.length) w += src[++i];
      else w += c;
    } else if (c === "'" || c === '"') { q = c; has = true; }
    else if (c === '\\') { if (src[i + 1] !== '\n') { w += src[i + 1] || ''; has = true; } i++; }
    else if (c === '#' && !has) { while (i + 1 < src.length && src[i + 1] !== '\n') i++; }
    else if (src.startsWith('<<<', i)) i += 2;
    else if (src.startsWith('<<', i)) {
      const m = /^<<(-?)\s*(["']?)([\w.-]+)\2/.exec(src.slice(i));
      if (m) { docs.push(m[3]); i += m[0].length - 1; }
    } else if (c === '\n') {
      end();
      for (const d of docs) {
        for (;;) {
          const e = src.indexOf('\n', i + 1);
          const line = src.slice(i + 1, e < 0 ? src.length : e);
          i = e < 0 ? src.length : e;
          if (line.trim() === d || e < 0) break;
        }
      }
      docs = [];
    } else if (';|&()`'.includes(c)) {
      if (c === '&' && (src[i - 1] === '>' || src[i + 1] === '>')) continue; // 2>&1, &>
      end();
    } else if (/\s/.test(c)) word();
    else { w += c; has = true; }
  }
  end();
  return out;
}

const git = (dir, ...a) => (spawnSync('git', ['-C', dir, ...a], { encoding: 'utf8' }).stdout || '').trim();
const origin = (dir) => git(dir, 'remote', 'get-url', 'origin').toLowerCase().replace(/(\.git)?\/*$/, '').split(/[/:]/).slice(-2).join('/');

function checkGit(words, dir, moved) {
  let i = 1;
  while (i < words.length && words[i].startsWith('-')) {
    if (words[i] === '-C') { dir = resolve(dir, words[i + 1] || '.'); i += 2; } else i += words[i] === '-c' ? 2 : 1;
  }
  const sub = words[i], rest = words.slice(i + 1);
  const flags = rest.filter((x) => x.startsWith('-')), plain = rest.filter((x) => !x.startsWith('-'));
  const short = (l) => flags.some((x) => new RegExp(`^-[a-zA-Z]*${l}`).test(x));

  if (flags.includes('--no-verify') || (sub === 'commit' && flags.some((x) => /^-[aqsv]*n/.test(x)))) block('skips git hooks; fix what the hook found instead');
  if (sub === 'add' && plain.some(isSecret)) block('.env holds secrets and must not be committed');
  if ((sub === 'reset' && flags.includes('--hard')) || (sub === 'clean' && (short('f') || flags.includes('--force'))) ||
      (['checkout', 'restore'].includes(sub) && plain.includes('.'))) ask('throws away uncommitted work');
  if ((sub === 'checkout' || sub === 'switch') && plain.length === 1 && isMain(plain[0])) moved.set(dir, plain[0]);
  if (sub !== 'commit' && sub !== 'push') return;

  const top = git(dir, 'rev-parse', '--show-toplevel');
  // nepoznat folder (npr. promenljiva u putanji) računa se kao ZORAN, da greška bude na sigurnu stranu
  const mine = !top || origin(dir) === origin(root);
  const here = top || root;
  const branch = moved.get(dir) || git(here, 'branch', '--show-current');
  const noMain = "never commit or push to main. Follow 'Working alongside other Claudes' in CLAUDE.md: claim an issue, work on branch claude/<issue>-<name>, merge through a PR.";
  if (sub === 'commit') { if (mine && isMain(branch)) block(noMain); return; }

  const refs = plain.slice(1);
  if (flags.includes('--force') || short('f') || refs.some((r) => r.startsWith('+')) || flags.includes('--mirror')) block('force push rewrites shared history');
  if (!mine) return;
  const target = (refs.length ? refs : ['HEAD']).map((r) => r.split(':').pop().replace(/^refs\/heads\//, '')).map((r) => (r === 'HEAD' || r === '@' ? branch : r));
  if (target.some(isMain) || flags.includes('--all') || flags.includes('--branches')) block(noMain);
  for (const t of CHECKS) {
    const r = spawnSync(process.execPath, [t], { cwd: here, encoding: 'utf8' });
    if (r.status !== 0) block(`${t} fails. Fix it, then push.\n${((r.stdout || '') + (r.stderr || '')).slice(-3000)}`);
  }
}

if (typeof args.command === 'string') {
  let dir = input.cwd || root;
  const moved = new Map();
  for (const words of split(args.command)) {
    // preskoči dodele i reči ispred prave komande (if, then, sudo, timeout 60 …)
    const at = words.findIndex((x) => /(^|\/)(git|rm|cd)$/.test(x));
    if (at < 0 || !words.slice(0, at).every((x) => /^(\w+=.*|if|then|else|do|while|until|!|\{|sudo|env|time|timeout|nice|exec|command|xargs|-\S*|\d+\w?)$/.test(x))) continue;
    const cmd = words.slice(at), name = cmd[0].split('/').pop();
    if (name === 'cd') dir = resolve(dir, (cmd[1] || '~').replace(/^~(?=\/|$)/, homedir()));
    else if (name === 'git') checkGit(cmd, dir, moved);
    else if (cmd.some((x) => /^-[a-zA-Z]*[rR]|^--recursive$/.test(x)) && cmd.slice(1).some((x) => /^(\/|~|\.|\$HOME|\$\{HOME\}|\/root|\/home\/user)?\/?\*?$/.test(x) && x)) block('recursive delete of /, ~, . or *');
  }
}

const file = args.file_path || args.notebook_path;
if (file) {
  const rel = relative(root, resolve(root, file)).replaceAll('\\', '/');
  if (input.tool_name !== 'Read' && isSecret(rel)) block(`${rel} holds secrets; the owner edits it`);
  if (input.tool_name !== 'Read' && PROTECTED.test(rel)) ask(`${rel} is a check: fix the code instead, or confirm the check must change`);
}

if (askWhy) {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: askWhy } }));
}
