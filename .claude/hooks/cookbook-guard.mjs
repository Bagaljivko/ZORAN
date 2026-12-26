// Copy unchanged to .claude/hooks/cookbook-guard.mjs in every app (master: the Cookbook's starter/cookbook-guard.mjs).
// PreToolUse / Bash. An app shares lessons straight to the Cookbook's main, but it can only ADD lines and files there:
// it can't change, delete or overwrite what is already in it. Anything else: a branch and a pull request. Exit 2 = blocked.
// shortcut: reads the command as text; a push inside a script, a variable or `gh api` gets past it. The Cookbook's own
// check.mjs (section 6) is the second net.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { resolve } from 'node:path';

let input;
try { input = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch { process.exit(0); }
const text = (input.tool_input?.command || '').replace(/<<-?\s*(["']?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2(?=\n|$)/g, ''); // no heredoc bodies
const bare = text.replace(/(-m|--message)[ =]*("(?:\\.|[^"\\])*"|'[^']*')/g, '');
const pushes = bare.match(/\bgit\b[^\n;&|]*?\spush\b[^\n;&|]*/g);
if (!pushes) process.exit(0);

const git = (dir, ...a) => { const r = spawnSync('git', ['-C', dir, ...a], { encoding: 'utf8', timeout: 20000 }); return { ok: r.status === 0, out: (r.stdout || '').trim() }; };
const isCookbook = (dir) => /[/:]bagaljivko\/cookbook(\.git)?\/?$/i.test(git(dir, 'config', 'remote.origin.url').out);
const block = (why) => { process.stderr.write(`Blocked by .claude/hooks/cookbook-guard.mjs: ${why}\n`); process.exit(2); };
const OPEN = /^((recipes|snippets|learnings|agents|claude-code)\/|(INDEX|CHANGELOG|inbox|usage|wanted|ideas)\.md$)/; // where lessons go
const HOW = 'Add your lesson as new lines and keep the old ones. A better way goes NEXT TO the old way: "Better way: … · Old way: … · Why better: …". Put the removed lines back and push again. If something really must change: push a claude/ branch and open a pull request.';

// Every folder the command names: where it starts, each `cd X` and each `git -C X`
let at = input.cwd || process.cwd();
const dirs = [at];
for (const [, how, q, plain] of bare.matchAll(/(\bcd|\s-C)\s+(?:"([^"]+)"|'?([^\s;&|'"]+))/g)) {
  const d = resolve(at, (q || plain).replace(/^(~|\$HOME|\$\{HOME\})(?=\/|$)/, homedir()));
  if (how === 'cd') at = d;
  dirs.push(d);
}
const dir = dirs.find(isCookbook);
if (!dir) {
  if (/cookbook/i.test(bare) && /(\bcd|\s-C)\s+["']?[^\s;&|]*\$(?!HOME|\{HOME)/.test(bare)) block('write the Cookbook folder out in full, so this can be checked.');
  process.exit(0);
}
if (pushes.some((p) => /\s(--force(-with-lease)?|--mirror|--delete|-[a-zA-Z]*[fd][a-zA-Z]*)(?=[\s=]|$)|\s\+\S|\s:\S/.test(p))) block('a force push or a delete can wipe out what other apps gave. Pull, then push normally.');

const branch = git(dir, 'branch', '--show-current').out;
if (branch !== 'main' && !pushes.some((p) => /\bmain\b|\s--(all|branches)\b/.test(p)) && !/\b(checkout|switch)\b[^\n;&|]*\bmain\b/.test(bare)) process.exit(0);
if (branch === 'main' && pushes.every((p) => /\s\S*(HEAD|main):(refs\/heads\/)?claude\/\S+/.test(p))) process.exit(0);
if (/\bgit\b[^\n;&|]*\s(commit|merge|pull|rebase|cherry-pick|am|checkout|switch)\b/.test(bare)) block('commit and pull first, then push as a separate command, so what goes out can be checked.');

git(dir, 'fetch', '-q', 'origin', 'main');
if (!git(dir, 'merge-base', '--is-ancestor', 'origin/main', 'HEAD').ok) block('someone else pushed first. Run `git pull --rebase origin main`, then push again.');
const wrong = git(dir, '-c', 'core.quotePath=false', 'diff', '--no-renames', '--numstat', 'origin/main', 'HEAD').out.split('\n').filter(Boolean)
  .map((l) => l.split('\t')).filter(([, cut, f]) => cut !== '0' || !OPEN.test(f))
  .map(([, cut, f]) => `- ${f}: ${OPEN.test(f) ? `${cut} existing line(s) changed or removed` : 'protected file'}`);
if (wrong.length) block(`from an app you can add to the Cookbook, not change what is there. This push has:\n${wrong.slice(0, 10).join('\n')}\n${HOW}`);
