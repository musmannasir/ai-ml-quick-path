// Runs the offline Python examples and compiles all others. Requires Python 3.10+ with
// PYTHONIOENCODING=utf-8: the examples print symbols such as Σ and ≈; on Windows a piped run would otherwise fail with cp1252.
// numpy, pandas and scikit-learn. Examples needing torch, langgraph, fastapi or an API key are compiled only.
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const EX = fileURLToPath(new URL('../examples/', import.meta.url));
const py = process.platform === 'win32' ? 'python' : 'python3';
import { RUNS as runs, checkRuns } from './example-runs.mjs';
const runProblems = checkRuns(EX);
if (runProblems.length) { console.error('Example list problems:\n  ' + runProblems.join('\n  ')); process.exit(1); }
let failed = 0;
for (const [dir, args] of runs) {
  try { execFileSync(py, args, { cwd: join(EX, dir), stdio: 'pipe', env: { ...process.env, PYTHONIOENCODING: 'utf-8', MPLBACKEND: 'Agg' } }); console.log(`ran      ${dir}/${args.join(' ')}`); }
  catch (e) { failed++; console.log(`FAILED   ${dir}/${args.join(' ')}\n${e.stderr}`); }
}
const all = (function walk(d) { return readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? (f === '.venv' ? [] : walk(p)) : p.endsWith('.py') ? [p] : []; }); })(EX);
for (const f of all) { try { execFileSync(py, ['-m', 'py_compile', f], { stdio: 'pipe' }); } catch (e) { failed++; console.log(`SYNTAX   ${f}\n${e.stderr}`); } }
console.log(`${runs.length} runs, ${all.length} files compiled, ${failed} failures.`);
process.exit(failed ? 1 : 0);
