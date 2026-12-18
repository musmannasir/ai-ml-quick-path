// Archive exclusion regression test (SEO-05C): node tests/package.test.mjs (npm run test:package).
// 1. The shared rules in scripts/private-files.mjs keep private reports, Search Console data, credentials and local
//    artefacts out, and keep the files a release needs. 2. The real file list has no such file and no secret-looking text.
// 3. If today's release ZIPs exist (npm run package), their actual entries are checked the same way.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { excludedFromRelease, isPrivate, SECRET_PATTERNS } from '../scripts/private-files.mjs';
import { sourceFiles, scanSecrets } from '../scripts/package.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const problems = []; let checks = 0;
const ok = (name, cond, detail = '') => { checks++; if (!cond) problems.push(`${name}${detail ? ': ' + detail : ''}`); };

const MUST_EXCLUDE = ['docs/audits/SEO-05C_CALCULATOR_REPORT.md', 'docs/audits/SEO-04B_TUTORIALS_REPORT.md', 'docs/audits/GEO-AUDIT-REPORT-2026-11-30.md', 'docs/audits/SEO-02_TECHNICAL_GEO_AUDIT.md', 'docs/audits/SEO-02_M3_PROPOSAL.md', 'docs/audits/private/notes.md',
  'search-console/2026-12-01.json', 'data/search-console/x.csv', '.git/config', 'node_modules/a/index.js', 'dist/index.html', 'release/ai-ml-quick-path-source-2026-12-07.zip', 'release/.list.txt',
  'examples/x/__pycache__/a.pyc', 'examples/mcp-server-python/.venv/Lib/site-packages/mcp/__init__.py', 'examples/x/.venv/pyvenv.cfg', 'examples/x/dotnet/bin/Debug/a.dll', 'examples/x/dotnet/obj/project.assets.json', '.env', '.env.local', 'keys/server.pem', 'cert.pfx', '.claude/settings.local.json', '.claude/launch.json', 'qa/mockups/make-mockups.mjs', 'credentials.json', 'secrets.txt', 'qa/bad.json', 'qa/screenshots/a.png', 'model.npz', 'old/backup.zip'];
const MUST_KEEP = ['package.json', 'README.md', 'CLAUDE.md', 'QA_REPORT.md', 'scripts/build.mjs', 'scripts/package.mjs', 'src/data/calculators.mjs', 'public/assets/calc-logic.js', 'tests/e2e.mjs', 'examples/quickpath/quickpath.py',
  'docs/SEO_AND_GEO.md', 'qa/code-status.json', 'src/content/lessons/ml/ml-evaluation.md'];
for (const f of MUST_EXCLUDE) ok(`rule excludes ${f}`, excludedFromRelease(f));
for (const f of MUST_KEEP) ok(`rule keeps ${f}`, !excludedFromRelease(f));
ok('private report is private (migration snapshot rule)', isPrivate('docs/audits/SEO-05C_CALCULATOR_REPORT.md') && !isPrivate('QA_REPORT.md'));

const secretHit = (t) => SECRET_PATTERNS.some(([re]) => re.test(t));
ok('secret scan: a real-looking AdSense id is caught', secretHit(['ca', 'pub', '9876543210987654'].join('-')));
ok('secret scan: the documented fake test id is allowed', !secretHit('ca-pub-1234567890123456'));
ok('secret scan: private key header is caught', secretHit('-----BEGIN RSA ' + 'PRIVATE KEY-----'));
const files = sourceFiles(), rels = files.map(([, r]) => r), set = new Set(rels);
ok('real list: no excluded file', !rels.some(excludedFromRelease), rels.filter(excludedFromRelease).slice(0, 5).join(', '));
ok('real list: no private report or Search Console file', !rels.some((r) => /_REPORT\.md$/.test(r) && r.startsWith('docs/audits/') || /search-console\//.test(r)));
ok('real list: release files present', ['package.json', 'CLAUDE.md', 'scripts/build.mjs', 'public/assets/app.css', 'src/content/calculators/classification-metrics-calculator.md'].every((f) => set.has(f)));
const secrets = scanSecrets(files); ok('real list: no secret-looking text', !secrets.length, secrets.join('; '));

const date = new Date().toISOString().slice(0, 10);
function entries(zip) {
  if (process.platform === 'win32') {
    const r = spawnSync('powershell', ['-NoProfile', '-Command', `Add-Type -AssemblyName System.IO.Compression.FileSystem; $z=[System.IO.Compression.ZipFile]::OpenRead('${zip}'); $z.Entries | % { $_.FullName }; $z.Dispose()`], { encoding: 'utf8', maxBuffer: 64e6 });
    return r.stdout.split(/\r?\n/).filter(Boolean);
  }
  return spawnSync('unzip', ['-Z1', zip], { encoding: 'utf8', maxBuffer: 64e6 }).stdout.split('\n').filter(Boolean);
}
let inspected = 0;
const srcZip = join(ROOT, 'release', `ai-ml-quick-path-source-${date}.zip`), distZip = join(ROOT, 'release', `ai-ml-quick-path-dist-${date}.zip`);
if (existsSync(srcZip)) {
  const e = entries(srcZip); inspected++;
  ok('source zip: same files as the release list', e.length === rels.length && e.every((x) => set.has(x)), `${e.length} entries, list ${rels.length}`);
  ok('source zip: forward slashes only', !e.some((x) => x.includes(String.fromCharCode(92))));
  ok('source zip: does not contain itself or release/', !e.some((x) => x.startsWith('release/') || x.endsWith('.zip')));
  ok('source zip: no private, credential or local files', !e.some(excludedFromRelease), e.filter(excludedFromRelease).slice(0, 5).join(', '));
  ok('source zip: required files present', ['package.json', 'CLAUDE.md', 'scripts/build.mjs', 'public/assets/calc-logic.js'].every((f) => e.includes(f)));
}
if (existsSync(distZip)) {
  const e = entries(distZip); inspected++;
  ok('dist zip: site files present', ['index.html', 'calculators/classification-metrics-calculator.html', 'assets/app.css', '404.html'].every((f) => e.includes(f)), e.slice(0, 5).join(', '));
  ok('dist zip: no private or local files', !e.some((x) => isPrivate(x) || /\.(zip|pem|key)$|^\.env/.test(x)));
}
if (problems.length) { console.error(`Package checks failed (${problems.length} of ${checks}):\n- ` + problems.join('\n- ')); process.exit(1); }
console.log(`Package checks passed: ${checks} checks; ${rels.length} files in the source list; ${inspected ? inspected + " of today's archives inspected" : 'no archive for today (run npm run package to inspect real archives)'}.`);
