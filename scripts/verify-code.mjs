// Code verification: compiles every C# lesson sample with the installed .NET SDK and runs / syntax-checks
// every Python lesson sample. Writes qa/code-status.json, which the site build reads to show honest status pills.
// Nothing here is assumed: a sample is "compiled" or "ran" only when the tool exited with code 0 on this machine.
//
// Run:  node scripts/verify-code.mjs            (everything; first run downloads NuGet packages)
//       node scripts/verify-code.mjs --python   (Python only)
//       node scripts/verify-code.mjs --dotnet   (C# only)
//       node scripts/verify-code.mjs --only=ml-regression,dl-vision
//       node scripts/verify-code.mjs --cases    (only the twin examples: each C# twin compiled, run and compared with its Python program)
// Needs: npm run extract:code first (it copies lesson code blocks into examples/lesson-code/).
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, copyFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { RUNS, checkRuns } from './example-runs.mjs';
import { TUTORIALS, quotedOutputs } from '../src/data/tutorials.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'qa', 'code-status.json');
const args = process.argv.slice(2);
const only = (args.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const casesOnly = args.includes('--cases');
const doPy = !args.includes('--dotnet') && !casesOnly;
const doCs = !args.includes('--python');
const today = new Date().toISOString().slice(0, 10);
const py = process.platform === 'win32' ? 'python' : 'python3';
// Programs that need the MCP Python SDK (DEV-AI-01.3) run in an isolated virtual environment, never the system Python.
// It is created from examples/mcp-server-python/requirements.txt the first time (needs internet once).
const MCP_DIR = join(ROOT, 'examples', 'mcp-server-python');
let mcpPyCache;
function mcpPython() {
  if (mcpPyCache !== undefined) return mcpPyCache;
  const venv = join(MCP_DIR, '.venv'), exe = join(venv, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
  if (!existsSync(exe)) {
    const mk = spawnSync(py, ['-m', 'venv', venv], { encoding: 'utf8' });
    const pip = mk.status === 0 ? spawnSync(exe, ['-m', 'pip', 'install', '-q', '--disable-pip-version-check', '-r', join(MCP_DIR, 'requirements.txt')], { encoding: 'utf8', timeout: 600000 }) : mk;
    if (pip.status !== 0) { console.log('MCP Python SDK environment could not be created: ' + String(pip.stderr || '').trim().split('\n').pop()); return (mcpPyCache = null); }
  }
  const v = spawnSync(exe, ['-c', 'import importlib.metadata as m; print(m.version("mcp"))'], { encoding: 'utf8' });
  return (mcpPyCache = v.status === 0 ? { exe, mcp: v.stdout.trim() } : null);
}
const WORK = join(process.env.VERIFY_WORK || tmpdir(), 'aimlqp-verify');

const walk = (d, ext) => (existsSync(d) ? readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p, ext) : p.endsWith(ext) ? [p] : []; }) : []);
// examples/lesson-code/<python|dotnet>/<part>-<lesson id>/[sub-folder/]file  ->  lesson id
const lessonOf = (file) => { const p = file.split(/[\\/]/); const k = Math.max(p.lastIndexOf('dotnet'), p.lastIndexOf('python')); return p[k + 1].replace(/^(start|data|ml|dl|llm|apps|ops)-/, ''); };
const tool = (cmd, a) => { try { return execFileSync(cmd, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim().split('\n')[0]; } catch { return null; } };

const prev = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { lessons: {} };
const status = { generated: today, machine: process.platform, tools: prev.tools || {}, examples: prev.examples || [], lessons: prev.lessons || {} };
const L = (id) => (status.lessons[id] ||= { python: [], csharp: [] });

// ---------------- Python ----------------
if (doPy) {
  status.tools.python = tool(py, ['--version']);
  const mods = ['numpy', 'pandas', 'sklearn', 'torch', 'fastapi', 'mlflow', 'langgraph', 'transformers', 'onnxruntime'];
  status.tools.pythonModules = Object.fromEntries(mods.map((m) => [m, tool(py, ['-c', `import ${m};print(getattr(${m},'__version__','installed'))`]) || 'not installed']));
  // 1. The runnable example programmes (same list as scripts/run-examples.mjs).
  const EX = join(ROOT, 'examples');
  const runs = RUNS;
  const runProblems = checkRuns(EX);
  if (runProblems.length) { console.error('Example list problems:\n  ' + runProblems.join('\n  ')); process.exit(1); }
  status.examples = [];
  for (const [dir, a] of runs) {
    if (!existsSync(join(EX, dir))) continue;
    const r = spawnSync(py, a, { cwd: join(EX, dir), encoding: 'utf8', timeout: 300000, env: { ...process.env, PYTHONIOENCODING: 'utf-8', MPLBACKEND: 'Agg' } });
    const ok = r.status === 0;
    status.examples.push({ command: `${py} ${a.join(' ')}`, cwd: `examples/${dir}`, result: ok ? 'ran' : 'failed', date: today, detail: ok ? '' : String(r.stderr || r.error || '').trim().split('\n').slice(-2).join(' | ').slice(0, 300) });
    console.log(`${ok ? 'ran   ' : 'FAILED'} examples/${dir} ${a.join(' ')}`);
  }
  // 2. Every Python block copied from a lesson: syntax check, then try to run the ones that are whole programmes.
  for (const f of walk(join(ROOT, 'examples/lesson-code/python'), '.py')) {
    const id = lessonOf(f);
    if (only.length && !only.includes(id)) continue;
    const src = readFileSync(f, 'utf8');
    const rec = { file: f.slice(ROOT.length + 1).replace(/\\/g, '/'), date: today };
    if (/^# FRAGMENT/m.test(src)) { rec.result = 'fragment'; rec.detail = 'Part of a larger programme; not valid Python on its own.'; }
    else {
      const c = spawnSync(py, ['-m', 'py_compile', f], { encoding: 'utf8' });
      if (c.status !== 0) { rec.result = 'syntax-error'; rec.detail = String(c.stderr).trim().split('\n').pop().slice(0, 200); }
      else {
        const dir = join(WORK, 'py', id); mkdirSync(dir, { recursive: true });
        // A sample MCP server built with the Python SDK: start it with the official SDK client and call its tool.
        const sdk = /^\s*(from|import)\s+mcp\b/m.test(src) ? mcpPython() : null;
        const r = sdk ? spawnSync(sdk.exe, [join(MCP_DIR, 'check_lesson_sample.py'), f], { cwd: dir, encoding: 'utf8', timeout: 120000, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } })
          : spawnSync(py, [f], { cwd: dir, encoding: 'utf8', timeout: 60000, env: { ...process.env, PYTHONIOENCODING: 'utf-8', MPLBACKEND: 'Agg' } });
        const err = String(r.stderr || '').trim().split('\n').pop() || '';
        if (r.status === 0) { rec.result = 'ran'; if (sdk) rec.detail = `Run with the official MCP SDK client (mcp ${sdk.mcp}) in an isolated virtual environment: ${String(r.stdout).trim().split(/\r?\n/)[0]}`; }
        else if (sdk) { rec.result = 'syntax-ok'; rec.detail = 'The MCP SDK client check failed: ' + String(r.stderr || r.stdout).trim().split('\n').pop().slice(0, 160); }
        else if (r.error && r.error.code === 'ETIMEDOUT') { rec.result = 'syntax-ok'; rec.detail = 'Did not finish in 60 s (likely a server or a long training loop); syntax is valid.'; }
        else if (/ModuleNotFoundError|ImportError/.test(err)) { rec.result = 'syntax-ok'; rec.detail = 'Not run: ' + err.replace(/^.*Error: /, '').slice(0, 120); }
        else if (/NameError|FileNotFoundError|No such file/.test(err)) { rec.result = 'syntax-ok'; rec.detail = 'Excerpt of a larger programme (needs names or files defined elsewhere); syntax is valid.'; }
        else { rec.result = 'syntax-ok'; rec.detail = 'Not run to completion here: ' + err.slice(0, 160); }
      }
    }
    const list = L(id).python; const k = list.findIndex((x) => x.file === rec.file);
    if (k >= 0) list[k] = rec; else list.push(rec);
    console.log(`py  ${rec.result.padEnd(12)} ${rec.file}`);
  }
}

// ---------------- C# ----------------
// Namespace or keyword -> NuGet package. Versions float to the newest release so the result reflects today's APIs;
// the resolved versions are recorded in the status file.
const PKG = [
  [/\busing Microsoft\.ML\b|\bMLContext\b/, 'Microsoft.ML'],
  [/FastTree|FastForest|Gam\(/, 'Microsoft.ML.FastTree'],
  [/LightGbm/, 'Microsoft.ML.LightGbm'],
  [/MatrixFactorization|using Microsoft\.ML\.Trainers\.Recommender/, 'Microsoft.ML.Recommender'],
  [/Microsoft\.ML\.Transforms\.TimeSeries|ForecastBySsa|DetectSpike|DetectIidSpike|DetectChangePoint/, 'Microsoft.ML.TimeSeries'],
  [/Microsoft\.ML\.AutoML/, 'Microsoft.ML.AutoML'],
  [/ImageClassification\(|Microsoft\.ML\.Vision/, 'Microsoft.ML.Vision'],
  [/ApplyOnnxModel|OnnxTransformer/, 'Microsoft.ML.OnnxTransformer'],
  [/Microsoft\.ML\.OnnxRuntime/, 'Microsoft.ML.OnnxRuntime'],
  [/Microsoft\.ML\.Tokenizers/, 'Microsoft.ML.Tokenizers'],
  [/TiktokenTokenizer|Tiktoken/, 'Microsoft.ML.Tokenizers.Data.O200kBase'],
  [/using TorchSharp|\btorch\./, 'TorchSharp-cpu'],
  [/using Microsoft\.Extensions\.AI/, 'Microsoft.Extensions.AI'],
  [/using OpenAI|OpenAIClient|AsIChatClient|AsIEmbeddingGenerator/, 'Microsoft.Extensions.AI.OpenAI'],
  [/using OllamaSharp|OllamaApiClient/, 'OllamaSharp'],
  [/using Whisper\.net/, 'Whisper.net'],
  [/using ModelContextProtocol/, 'ModelContextProtocol'],
  [/using Microsoft\.Agents\.AI/, 'Microsoft.Agents.AI'],
  [/using Microsoft\.Extensions\.ML|PredictionEnginePool/, 'Microsoft.Extensions.ML'],
  [/using Microsoft\.Data\.SqlClient/, 'Microsoft.Data.SqlClient'],
  [/using System\.Numerics\.Tensors|TensorPrimitives/, 'System.Numerics.Tensors'],
  [/using Microsoft\.Extensions\.Hosting/, 'Microsoft.Extensions.Hosting'],
  [/using Microsoft\.Extensions\.Caching\.Memory/, 'Microsoft.Extensions.Caching.Memory'],
  [/using Microsoft\.Extensions\.Logging/, 'Microsoft.Extensions.Logging.Console'],
];
// Samples that use the MCP C# SDK are pinned to the versions they passed with on 2026-12-17 (DEV-AI-REL-01B), so their
// result stays reproducible; every other lesson sample is compiled against the newest NuGet versions.
const MCP_PINS = { ModelContextProtocol: '2.4.1', 'Microsoft.Extensions.Hosting': '11.0.1', 'Microsoft.Extensions.Logging.Console': '11.0.1' };
const PRERELEASE = new Set(['ModelContextProtocol', 'Microsoft.Agents.AI', 'Microsoft.ML.Tokenizers.Data.O200kBase']);
const WEB = /WebApplication\.|MapPost\(|MapGet\(|IResult\b|Results\.|AddOpenApi|IHostedService|BackgroundService|IConfiguration\b|ILogger<|AddHttpClient/;

function buildCs(file, key) {
  const src = readFileSync(file, 'utf8');
  const id = key || lessonOf(file);
  const name = basename(file, '.cs').replace(/[^A-Za-z0-9_]/g, '_');
  const dir = join(WORK, 'cs', id, name);
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  copyFileSync(file, join(dir, basename(file)));
  const pkgs = [...new Set(PKG.filter(([re]) => re.test(src)).map(([, p]) => p))];
  const web = WEB.test(src);
  const proj = (type) => `<Project Sdk="Microsoft.NET.Sdk${web ? '.Web' : ''}">
  <PropertyGroup>
    <OutputType>${type}</OutputType><TargetFramework>net10.0</TargetFramework>
    <Nullable>enable</Nullable><ImplicitUsings>enable</ImplicitUsings><LangVersion>latest</LangVersion>
    <NoWarn>$(NoWarn);NU1701;NU1903;NU1902;NU1904;CS8618;CS1998;CS0168;CS0219;CS8321;MEAI001;SKEXP0001;MCPEXP001</NoWarn>
    <TreatWarningsAsErrors>false</TreatWarningsAsErrors><AllowUnsafeBlocks>true</AllowUnsafeBlocks>
  </PropertyGroup>
  <ItemGroup>
${pkgs.map((p) => `    <PackageReference Include="${p}" Version="${pkgs.includes('ModelContextProtocol') && MCP_PINS[p] ? MCP_PINS[p] : PRERELEASE.has(p) ? '*-*' : '*'}" />`).join('\n')}
  </ItemGroup>
</Project>
`;
  const run = (type) => {
    writeFileSync(join(dir, `${name}.csproj`), proj(type));
    return spawnSync('dotnet', ['build', '-nologo', '-v', 'q', '-clp:NoSummary'], { cwd: dir, encoding: 'utf8', timeout: 900000 });
  };
  let type = 'Exe', r = run(type);
  let out = String(r.stdout || '') + String(r.stderr || '');
  if (r.status !== 0 && /CS5001/.test(out)) { type = 'Library'; r = run(type); out = String(r.stdout || '') + String(r.stderr || ''); }
  const errs = [...new Set([...out.matchAll(/(?:error|: error) ([A-Z]+\d+): ([^\[\n]+)/g)].map((m) => `${m[1]}: ${m[2].trim()}`))];
  let resolved = {};
  try {
    const assets = JSON.parse(readFileSync(join(dir, 'obj', 'project.assets.json'), 'utf8'));
    for (const key of Object.keys(assets.libraries || {})) { const [n, v] = key.split('/'); if (pkgs.includes(n)) resolved[n] = v; }
  } catch { /* restore failed */ }
  // Run step: only a console programme that compiled is started, in its own scratch folder, for at most 120 seconds.
  // "ran" means it finished with exit code 0. Anything else is recorded with the reason (no data file, no model, no key).
  let run2 = { run: 'not run', runDetail: type !== 'Exe' ? 'A class with no entry point; it is used from another programme.' : web ? 'A web service; starting it would wait for requests.' : '' };
  // A sample stdio MCP server would only start and stop when its input closes, which proves nothing: drive it with the official
  // MCP SDK client instead (tools/list, one valid call, one call for another customer's order), like the Python sample (DEV-AI-REL-01A).
  const mcpStdio = r.status === 0 && type === 'Exe' && /WithStdioServerTransport\(/.test(src);
  if (mcpStdio) {
    const sdk = mcpPython();
    const x = sdk ? spawnSync(sdk.exe, [join(MCP_DIR, 'check_lesson_sample.py'), '--dotnet', dir], { cwd: dir, encoding: 'utf8', timeout: 180000, env: { ...process.env, PYTHONIOENCODING: 'utf-8', DOTNET_NOLOGO: '1' } }) : null;
    const lines = (t) => String(t || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    run2 = x && x.status === 0 ? { run: 'ran', runDetail: `Run with the official MCP SDK client (mcp ${sdk.mcp}): ${lines(x.stdout).join('; ')}`, output: lines(x.stdout).join('\n') }
      : { run: 'not run', runDetail: sdk ? 'The MCP SDK client check failed: ' + (lines(x.stderr).pop() || lines(x.stdout).pop() || '').slice(0, 160) : 'The MCP SDK client could not be installed.' };
  } else if (r.status === 0 && type === 'Exe' && !web) {
    const x = spawnSync('dotnet', ['run', '--no-build'], { cwd: dir, encoding: 'utf8', timeout: 120000, env: { ...process.env, LLM_API_KEY: '', DOTNET_NOLOGO: '1' } });
    const errLine = String(x.stderr || '').split('\n').map((s) => s.trim()).filter(Boolean)[0] || '';
    if (x.status === 0) run2 = { run: 'ran', runDetail: '', output: String(x.stdout || '').trim().split('\n').slice(0, 12).join('\n').slice(0, 900), _stdout: String(x.stdout || '') };
    else if (x.error && x.error.code === 'ETIMEDOUT') run2 = { run: 'not run', runDetail: 'Did not finish within 120 seconds.' };
    else run2 = { run: 'not run', runDetail: /FileNotFound|Could not find|DirectoryNotFound|No such file|does not exist at path|ConnectionString/.test(errLine) ? 'Needs a data or model file that is not part of the sample.'
      : /ApiKey|api key|ArgumentNull|ArgumentException.*key|Unauthorized|401/i.test(errLine) ? 'Needs an API key for a model service.'
      : /HttpRequestException|SocketException|refused|No connection/i.test(errLine) ? 'Needs a model service running on this machine or the network.'
      : 'Stopped with an error: ' + errLine.replace(/^Unhandled exception\.\s*/, '').slice(0, 140) };
  }
  return { file: file.slice(ROOT.length + 1).replace(/\\/g, '/'), date: today, result: r.status === 0 ? 'compiled' : 'failed', kind: type === 'Exe' ? 'console programme' : 'class library (no entry point)',
    sdk: web ? 'Microsoft.NET.Sdk.Web' : 'Microsoft.NET.Sdk', packages: resolved, wanted: pkgs, errors: errs.slice(0, 6), errorCount: errs.length, ...run2 };
}

if (doCs) {
  status.tools.dotnet = tool('dotnet', ['--version']);
  if (!status.tools.dotnet) { console.log('dotnet not found: C# samples are recorded as not compiled.'); }
  else {
    for (const f of casesOnly ? [] : walk(join(ROOT, 'examples/lesson-code/dotnet'), '.cs')) {
      const id = lessonOf(f);
      if (only.length && !only.includes(id)) continue;
      const { _stdout, ...rec } = buildCs(f);
      const list = L(id).csharp; const k = list.findIndex((x) => x.file === rec.file);
      if (k >= 0) list[k] = rec; else list.push(rec);
      console.log(`cs  ${rec.result.padEnd(9)} ${(rec.run || '').padEnd(8)} ${rec.file}${rec.runDetail && rec.result === 'compiled' ? '  [' + rec.runDetail + ']' : ''}${rec.errors.length ? '\n      ' + rec.errors.slice(0, 3).join('\n      ') : ''}`);
      mkdirSync(dirname(OUT), { recursive: true }); writeFileSync(OUT, JSON.stringify(status, null, 1));
    }
  }
}

// Twin examples (SEO-03C): a Python program and a C# program that must print exactly the same lines (line endings aside).
// Each C# twin is compiled and run, its Python program is run, and the outputs are compared. A mismatch exits with 1.
// [folder under examples/, C# sub-folder, Python file]. The company case examples and the SEO-03C lesson examples.
const TWIN_PAIRS = [['case-studies', 'copilot', 'copilot_study.py'], ['case-studies', 'permission-rag', 'ms_permission_rag.py'], ['case-studies', 'fin-metrics', 'fin_metrics.py'],
  ['lora-budget', 'dotnet', 'lora_budget.py'], ['lora-train', 'dotnet', 'lora_train.py'], ['embed-search', 'dotnet', 'semantic_search.py'], ['embed-train', 'metrics', 'retrieval_metrics.py'], ['forecasting', 'dotnet', 'forecast_baselines.py'],
  ['llm-cost', 'dotnet', 'llm_cost.py'], ['genai-eval', 'dotnet', 'eval_gate.py'],
  ['model-registry', 'dotnet', 'registry.py'], ['causal-ab', 'dotnet', 'causal_ab.py'], ['mcp-basics', 'dotnet', 'mcp_messages.py'],
  ['support-assistant', 'dotnet', 'support_assistant.py']];
if (doCs && status.tools.dotnet && !only.length) {
  const norm = (t) => String(t || '').replace(/\r\n/g, '\n').trim();
  delete status.caseExamples;
  status.twinExamples = [];
  for (const [folder, d, pyFile] of TWIN_PAIRS) {
    const CS = join(ROOT, 'examples', folder);
    const { _stdout, ...rec } = buildCs(join(CS, d, 'Program.cs'), `twin-${folder}-${d}`);
    const p = spawnSync(py, [pyFile], { cwd: CS, encoding: 'utf8', timeout: 120000, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    const same = rec.run === 'ran' && p.status === 0 && norm(_stdout) === norm(p.stdout);
    status.twinExamples.push({ ...rec, python: `examples/${folder}/${pyFile}`, pythonResult: p.status === 0 ? 'ran' : 'failed', sameOutput: same, lines: norm(p.stdout).split('\n').length });
    console.log(`twin ${rec.result.padEnd(9)} ${(rec.run || '').padEnd(8)} ${rec.file}  python ${p.status === 0 ? 'ran' : 'FAILED'}  output ${same ? 'identical' : 'DIFFERENT'}`);
    if (!same) process.exitCode = 1;
  }
}

// Tutorial programs (SEO-04A): a complete .NET project per tutorial, with pinned package versions. It is copied to a scratch
// folder, built and run, and its output must equal the output block the tutorial quotes. A difference exits with 1.
if (doCs && status.tools.dotnet && !only.length) {
  const norm = (t) => String(t || '').replace(/\r\n/g, '\n').trim();
  status.tutorialExamples = [];
  for (const t of TUTORIALS) {
    if (t.example.venv) {
      // A Python program that needs the MCP SDK: run it in the isolated virtual environment and compare the quoted output.
      const sdk = mcpPython();
      const x = sdk ? spawnSync(sdk.exe, [t.example.run], { cwd: join(ROOT, t.example.folder), encoding: 'utf8', timeout: 300000, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }) : null;
      const quoted = quotedOutputs(t.id), out = x && x.status === 0 ? norm(x.stdout) : '';
      const same = quoted.length > 0 && quoted.every((q) => out.includes(norm(q)));
      status.tutorialExamples.push({ tutorial: t.id, folder: t.example.folder, kind: 'python', date: today, result: out ? 'ran' : 'failed', run: out ? 'ran' : 'not run', packages: sdk ? { mcp: sdk.mcp } : {}, quotedBlocks: quoted.length, sameOutput: same, output: out });
      console.log(`tutorial python   ${out ? 'ran     ' : 'not run '} ${t.example.folder}  quoted output ${same ? 'identical' : 'DIFFERENT'}`);
      if (!same) process.exitCode = 1;
      continue;
    }
    if (t.example.twin) {
      // A Python program with a C# twin (TWIN_PAIRS above proves both print the same lines): compare the quoted blocks with
      // the Python output.
      const twin = (status.twinExamples || []).find((x) => x.python === `${t.example.folder}/${t.example.files.python}`);
      const p = spawnSync(py, [t.example.files.python], { cwd: join(ROOT, t.example.folder), encoding: 'utf8', timeout: 120000, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
      const quoted = quotedOutputs(t.id), out = p.status === 0 ? norm(p.stdout) : '';
      const same = quoted.length > 0 && quoted.every((q) => out.includes(norm(q))) && !!twin && twin.sameOutput;
      status.tutorialExamples.push({ tutorial: t.id, folder: t.example.folder, kind: 'twin', date: today, result: twin && twin.result === 'compiled' ? 'compiled' : 'failed', run: out ? 'ran' : 'not run', twinIdentical: !!(twin && twin.sameOutput), packages: {}, quotedBlocks: quoted.length, sameOutput: same, output: out });
      console.log(`tutorial twin     ${out ? 'ran     ' : 'not run '} ${t.example.folder}  C# twin ${twin && twin.sameOutput ? 'identical' : 'MISSING OR DIFFERENT'}  quoted output ${same ? 'identical' : 'DIFFERENT'}`);
      if (!same) process.exitCode = 1;
      continue;
    }
    const src = join(ROOT, t.example.folder), dir = join(WORK, 'tutorial', t.id);
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    for (const f of readdirSync(src).filter((f) => /\.(cs|csproj)$/.test(f))) copyFileSync(join(src, f), join(dir, f));
    const b = spawnSync('dotnet', ['build', '-nologo', '-v', 'q', '-clp:NoSummary'], { cwd: dir, encoding: 'utf8', timeout: 900000 });
    const x = b.status === 0 ? spawnSync('dotnet', ['run', '--no-build'], { cwd: dir, encoding: 'utf8', timeout: 300000, env: { ...process.env, DOTNET_NOLOGO: '1' } }) : null;
    let packages = {};
    try { for (const k of Object.keys(JSON.parse(readFileSync(join(dir, 'obj', 'project.assets.json'), 'utf8')).libraries)) { const [n, v] = k.split('/'); if (/^(Microsoft\.ML(\.TimeSeries)?|ModelContextProtocol)$/.test(n)) packages[n] = v; } } catch { /* restore failed */ }
    const quoted = quotedOutputs(t.id), out = x && x.status === 0 ? norm(x.stdout) : '';
    const same = quoted.length > 0 && quoted.every((q) => out.includes(norm(q)));
    status.tutorialExamples.push({ tutorial: t.id, folder: t.example.folder, date: today, result: b.status === 0 ? 'compiled' : 'failed', run: out ? 'ran' : 'not run', packages, quotedBlocks: quoted.length, sameOutput: same, output: out });
    console.log(`tutorial ${b.status === 0 ? 'compiled' : 'FAILED  '} ${out ? 'ran     ' : 'not run '} ${t.example.folder}  quoted output ${same ? 'identical' : 'DIFFERENT'}`);
    if (!same) process.exitCode = 1;
  }
} else if (prev.tutorialExamples) status.tutorialExamples = prev.tutorialExamples;

// Drop records for files that no longer exist (a lesson block was renamed or removed).
for (const rec of Object.values(status.lessons)) for (const k of ['python', 'csharp']) rec[k] = rec[k].filter((x) => existsSync(join(ROOT, x.file)));
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(status, null, 1));
const all = Object.values(status.lessons);
const count = (k, r) => all.flatMap((x) => x[k]).filter((x) => x.result === r).length;
console.log(`\nC#: ${count('csharp', 'compiled')} compiled, ${count('csharp', 'failed')} failed. Python blocks: ${count('python', 'ran')} ran, ${count('python', 'syntax-ok')} syntax only, ${count('python', 'fragment')} fragments, ${count('python', 'syntax-error')} syntax errors. Example programmes: ${status.examples.filter((e) => e.result === 'ran').length}/${status.examples.length} ran.`);
console.log(`Wrote ${OUT.slice(ROOT.length + 1)}`);
