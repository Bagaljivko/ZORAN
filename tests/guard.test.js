/* Testovi za .claude/hooks/guard.mjs — šalju mu probne pozive; ništa se stvarno ne izvršava. node tests/guard.test.js */
'use strict';
var fs = require('fs'), os = require('os'), path = require('path');
var spawnSync = require('child_process').spawnSync;
var GUARD = path.join(__dirname, '..', '.claude', 'hooks', 'guard.mjs');
var TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'zoran-guard-'));

function repo(ime, adresa, grana) {
  var d = path.join(TMP, ime);
  fs.mkdirSync(path.join(d, 'tests'), { recursive: true });
  [['init', '-q', '-b', grana], ['remote', 'add', 'origin', adresa]].forEach(function (a) { spawnSync('git', a, { cwd: d }); });
  ['proracun', 'povratne', 'drive'].forEach(function (t) { fs.writeFileSync(path.join(d, 'tests', t + '.test.js'), ''); });
  return d;
}
var naMain = repo('main', 'https://github.com/Bagaljivko/ZORAN.git', 'main');
var naGrani = repo('grana', 'https://github.com/Bagaljivko/ZORAN', 'claude/1-proba');
var cookbook = repo('cookbook', 'https://github.com/Bagaljivko/Cookbook.git', 'main');
var pokvaren = repo('pokvaren', 'https://github.com/Bagaljivko/ZORAN', 'claude/2-proba');
fs.writeFileSync(path.join(pokvaren, 'tests', 'drive.test.js'), 'console.log("pao test"); process.exit(1)');

function pozovi(koren, ulaz, alat) {
  var r = spawnSync(process.execPath, [GUARD], { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: koren }),
    input: JSON.stringify({ tool_name: alat || 'Bash', cwd: koren, tool_input: ulaz }) });
  return r.status === 2 ? 'blok' : r.status !== 0 ? 'greška ' + r.stderr : /"ask"/.test(r.stdout) ? 'pitaj' : r.stdout ? 'ispis' : 'ok';
}
var proslo = 0, palo = 0;
function t(ocekivano, koren, komanda) {
  var d = pozovi(koren, { command: komanda });
  if (d === ocekivano) proslo++; else { palo++; console.log('PAO: očekivano ' + ocekivano + ', dobijeno ' + d + ': ' + komanda); }
}
function f(ocekivano, fajl, alat) {
  var d = pozovi(naGrani, { file_path: path.join(naGrani, fajl) }, alat || 'Edit');
  if (d === ocekivano) proslo++; else { palo++; console.log('PAO: očekivano ' + ocekivano + ', dobijeno ' + d + ': ' + fajl); }
}

// main se ne dira direktno
t('blok', naMain, 'git add -A && git commit -m "x"');
t('blok', naMain, 'git push');
t('blok', naMain, 'git push -u origin HEAD');
t('blok', naGrani, 'git push origin main');
t('blok', naGrani, 'git push origin HEAD:refs/heads/main');
t('blok', naGrani, 'git push origin "main"');
t('blok', naGrani, 'git push --all origin');
t('blok', naGrani, 'git checkout -q main && git commit -m x');
t('blok', naGrani, 'cd ' + naMain + ' && git commit -m x');
t('blok', naGrani, 'git -C ' + naMain + ' commit -m x');
t('blok', naMain, 'X=1 git commit -m x');
t('blok', naMain, 'if true; then git commit -m x; fi');
t('blok', naMain, 'cd "$NEPOZNATO" && git commit -m x');
t('ok', naGrani, 'git commit -m x && git push -u origin claude/1-proba 2>&1 | tail -2');
t('ok', naMain, 'git pull -q --ff-only origin main');
// drugi repo (Cookbook) ima svoja pravila
t('ok', naMain, 'cd ' + cookbook + ' && git commit -m x && git push origin main');
t('blok', naMain, 'cd ' + cookbook + ' && git push --force origin main');
// tekst koji samo pominje push i main nije push (greške starog čuvara)
t('ok', naGrani, 'git commit -F - <<\'EOF\'\nposle git push u main se preskače\ngit push origin main\nEOF\ngit status');
t('blok', naGrani, 'cat <<EOF\ntekst\nEOF\ngit push origin main');
t('ok', naGrani, 'python3 - <<\'EOF\'\n# github\non = "push: branches: [main]"\nEOF');
t('ok', naGrani, 'git commit -m "ne radi: git push --force origin main"');
t('ok', naGrani, 'grep -rn "git push origin main" docs');
// force push i preskakanje hook-ova
t('blok', naGrani, 'git push --force origin claude/1-proba');
t('blok', naGrani, 'git push -fu origin claude/1-proba');
t('blok', naGrani, 'git push origin +claude/1-proba');
t('blok', naGrani, 'git commit --no-verify -m x');
t('blok', naGrani, 'git commit -nm x');
t('ok', naGrani, 'git push --force-with-lease origin claude/1-proba');
t('ok', naGrani, 'git push origin claude/1-proba\nrm -f /tmp/x');
// bacanje rada: pitaj
t('pitaj', naGrani, 'git reset --hard HEAD~1');
t('pitaj', naGrani, 'git clean -fd');
t('pitaj', naGrani, 'git checkout -- .');
t('ok', naGrani, 'git reset --soft HEAD~1');
t('blok', naGrani, 'rm -rf ~/');
t('blok', naGrani, 'rm -rf *');
t('ok', naGrani, 'rm -rf node_modules /tmp/proba');
// tajne i fajlovi koji su provere
t('blok', naGrani, 'git add .env');
f('blok', '.env'); f('blok', 'a/.env.local', 'Write'); f('ok', '.env.example');
f('pitaj', '.github/workflows/provera.yml'); f('pitaj', '.claude/hooks/guard.mjs'); f('ok', 'js/app.js'); f('ok', 'tests/provera-aplikacije.js');
// push guard: brze provere moraju da prođu, i to u repou koji se šalje
t('blok', pokvaren, 'git push origin claude/2-proba');
t('blok', naGrani, 'cd ' + pokvaren + ' && git push');
t('ok', pokvaren, 'git commit -m x');
t('ok', naGrani, 'npm test');

fs.rmSync(TMP, { recursive: true, force: true });
console.log('Ukupno: ' + proslo + ' prošlo, ' + palo + ' palo.');
process.exit(palo ? 1 : 0);
