// Release archives (SEO-05C): release/ai-ml-quick-path-source-<date>.zip and release/ai-ml-quick-path-dist-<date>.zip.
// No extra software: on Windows the archives are written by .NET's System.IO.Compression through PowerShell (entry names
// use forward slashes, as the ZIP format requires); elsewhere the standard `zip` command reads the file list from stdin.
// The file list comes from scripts/private-files.mjs, so private reports, Search Console data, credentials, build output,
// local artefacts and release/ itself (an archive can never contain itself) are left out. Before writing, every text file
// is scanned for secret-looking strings; a match stops the run. Usage: npm run package [-- --no-build]
import { execSync, spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { excludedFromRelease, SECRET_PATTERNS } from './private-files.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const date = new Date().toISOString().slice(0, 10);
const REL = join(ROOT, 'release');

function walk(dir, base, out = []) {
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name), rel = relative(base, abs).split(sep).join('/'), st = statSync(abs);
    if (st.isDirectory()) { if (!excludedFromRelease(rel + '/')) walk(abs, base, out); }
    else if (!excludedFromRelease(rel)) out.push([abs, rel]);
  }
  return out;
}
export function sourceFiles() { return walk(ROOT, ROOT); }

const TEXT = /\.(md|mjs|js|json|cs|csproj|py|txt|html|css|yml|yaml|ps1|sh|svg|xml|toml|ini|cfg|config)$/i;
export function scanSecrets(files) {
  const hits = [];
  for (const [abs, rel] of files) {
    if (!TEXT.test(rel) || statSync(abs).size > 2e6) continue;
    const text = readFileSync(abs, 'utf8');
    for (const [re, what] of SECRET_PATTERNS) if (re.test(text)) hits.push(`${rel}: looks like a ${what}`);
  }
  return hits;
}

function writeZip(zip, files, cwd) {
  rmSync(zip, { force: true });
  if (process.platform === 'win32') {
    const list = join(REL, '.list.txt');
    writeFileSync(list, files.map(([abs, rel]) => `${abs}\t${rel}`).join('\n'), 'utf8');
    const ps = `$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem;
$z = [System.IO.Compression.ZipFile]::Open('${zip.replace(/'/g, "''")}', 'Create');
try { foreach ($line in [System.IO.File]::ReadAllLines('${list.replace(/'/g, "''")}')) { $p = $line.Split([char]9); [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($z, $p[0], $p[1], 'Optimal') } } finally { $z.Dispose() }`;
    const r = spawnSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', ps], { encoding: 'utf8' });
    rmSync(list, { force: true });
    if (r.status !== 0) throw new Error(`PowerShell could not write ${zip}: ${r.stderr || r.stdout}`);
  } else {
    const r = spawnSync('zip', ['-q', '-X', zip, '-@'], { cwd, input: files.map(([, rel]) => rel).join('\n'), encoding: 'utf8' });
    if (r.error || r.status !== 0) throw new Error(`zip could not write ${zip} (is the zip command installed?): ${r.error || r.stderr}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (!process.argv.includes('--no-build')) execSync('node scripts/build.mjs', { cwd: ROOT, stdio: 'inherit' });
  mkdirSync(REL, { recursive: true });
  const src = sourceFiles();
  const hits = scanSecrets(src);
  if (hits.length) { console.error('Packaging stopped: possible secrets found:\n- ' + hits.join('\n- ')); process.exit(1); }
  const dist = walk(join(ROOT, 'dist'), join(ROOT, 'dist'));
  const out = [[`ai-ml-quick-path-source-${date}.zip`, src, ROOT], [`ai-ml-quick-path-dist-${date}.zip`, dist, join(ROOT, 'dist')]];
  for (const [name, files, cwd] of out) writeZip(join(REL, name), files, cwd);
  console.log(`Created release/${out[0][0]} (${src.length} files) and release/${out[1][0]} (${dist.length} files). Check them with: npm run test:package`);
}
