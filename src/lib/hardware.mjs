// "Can I run this on my laptop?" panel (DEV-AI hardware plan, 2026-12-17). A fenced block in any lesson or page text:
//
//   ```hardware Can I run this on my laptop?
//   setup: API client | yes | Python 3.10+ or .NET 10 on a laptop CPU; no GPU | measured
//   setup: NVIDIA GPU (CUDA) | no | Not used by this lesson | not applicable
//   os: Windows 11 | measured | Python and C# examples run 2026-12-17
//   os: macOS | expected | Python 3.10+ and .NET 10 are available there; not run on a Mac
//   tested: Windows 11, Intel Core i5-1135G7, 31.7 GB RAM, no NVIDIA GPU (2026-12-17)
//   note: optional sentence
//   ```
//
// Each `setup:` row is: setup name | needed for this page (yes, no, optional) | what it needs | status.
// Status is one of: measured, estimate, expected, not tested, not measured, not applicable. VRAM and system RAM are never
// merged into one number. Each optional `os:` row is: operating system | measured, expected or not tested | evidence.
// "expected" means the software supports that system but the examples were not run there (DEV-AI-01.4: an OS that was
// not run is never shown as measured). The build fails on an unknown setup, needed value or status, on fewer than two
// rows, when nothing says where the examples ran (`tested:`), when a "measured" operating system is not named in the
// `tested:` line, and on the unsupported phrases "any laptop" and "any CPU".
export const HW_SETUPS = ['API client', 'CPU only', 'NVIDIA GPU (CUDA)', 'Apple silicon (Metal)', 'Adapter fine-tuning', 'Full training'];
const NEEDED = ['yes', 'no', 'optional'];
const STATUS = ['measured', 'estimate', 'expected', 'not tested', 'not measured', 'not applicable'];
const OS_STATUS = ['measured', 'expected', 'not tested'];
const LABEL = { estimate: 'estimated', expected: 'expected compatibility' };
const VAGUE = /\bany (laptop|CPU|computer|machine)\b/i;

export function renderHardware(title, body, inline, ctx, file = 'page') {
  const rows = [], notes = [], systems = [];
  let tested = '';
  for (const raw of body) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^(setup|os|tested|note):\s*(.+)$/);
    if (!m) throw new Error(`${file}: hardware block "${title}": unknown line "${line}"`);
    if (m[1] === 'tested') { tested = m[2]; continue; }
    if (m[1] === 'note') { notes.push(m[2]); continue; }
    if (VAGUE.test(m[2])) throw new Error(`${file}: hardware block "${title}": "${m[2]}" claims "any" hardware; name what was tested or expected instead`);
    const p = m[2].split('|').map((s) => s.trim());
    if (m[1] === 'os') {
      if (p.length !== 3) throw new Error(`${file}: hardware block "${title}": an os row needs 3 parts (system | status | evidence): "${line}"`);
      if (!OS_STATUS.includes(p[1])) throw new Error(`${file}: hardware block "${title}": os status must be ${OS_STATUS.join(', ')}, not "${p[1]}"`);
      systems.push(p);
      continue;
    }
    if (p.length !== 4) throw new Error(`${file}: hardware block "${title}": a setup row needs 4 parts (setup | needed | needs | status): "${line}"`);
    if (!HW_SETUPS.includes(p[0])) throw new Error(`${file}: hardware block "${title}": unknown setup "${p[0]}" (use one of: ${HW_SETUPS.join(', ')})`);
    if (!NEEDED.includes(p[1])) throw new Error(`${file}: hardware block "${title}": needed must be ${NEEDED.join(', ')}, not "${p[1]}"`);
    if (!STATUS.includes(p[3])) throw new Error(`${file}: hardware block "${title}": status must be ${STATUS.join(', ')}, not "${p[3]}"`);
    if (rows.some((r) => r[0] === p[0])) throw new Error(`${file}: hardware block "${title}": setup "${p[0]}" is listed twice`);
    rows.push(p);
  }
  if (rows.length < 2) throw new Error(`${file}: hardware block "${title}": at least two setup rows are needed`);
  if (!tested) throw new Error(`${file}: hardware block "${title}": a "tested:" line must say where the examples ran (or "not run")`);
  for (const [os, st] of systems) if (st === 'measured' && !tested.toLowerCase().includes(os.split(' ')[0].toLowerCase())) throw new Error(`${file}: hardware block "${title}": ${os} is marked measured but the tested: line does not name it`);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const name = title || 'Can I run this on my laptop?';
  const pill = (s) => `<span class="pill${s === 'measured' ? ' pill-ok' : s === 'not applicable' ? '' : ' pill-warn'}">${esc(LABEL[s] || s)}</span>`;
  const osTable = systems.length ? `
<div class="table-wrap stack-on-mobile" tabindex="0" role="region" aria-label="Operating systems for ${esc(name)}"><table><thead><tr><th scope="col">Operating system</th><th scope="col">Status</th><th scope="col">Evidence</th></tr></thead><tbody>${systems.map((r) => `<tr><th scope="row" data-label="Operating system">${esc(r[0])}</th><td data-label="Status">${pill(r[1])}</td><td data-label="Evidence">${inline(r[2], ctx)}</td></tr>`).join('')}</tbody></table></div>` : '';
  return `<section class="hw-panel" aria-label="${esc(name)}"><p class="hw-title">${esc(name)}</p>
<div class="table-wrap stack-on-mobile" tabindex="0" role="region" aria-label="${esc(name)} table"><table><thead><tr><th scope="col">Setup</th><th scope="col">Needed here?</th><th scope="col">What it needs</th><th scope="col">Status</th></tr></thead><tbody>${rows.map((r) => `<tr><th scope="row" data-label="Setup">${esc(r[0])}</th><td data-label="Needed here?">${esc(r[1])}</td><td data-label="What it needs">${inline(r[2], ctx)}</td><td data-label="Status">${pill(r[3])}</td></tr>`).join('')}</tbody></table></div>
${osTable}
<p class="hw-tested"><strong>Where the examples ran:</strong> ${inline(tested, ctx)}</p>${notes.map((n) => `<p class="small">${inline(n, ctx)}</p>`).join('')}
<p class="small muted">Measured: run on the machine named above. Expected compatibility: the software supports it, but the examples were not run there. Not applicable: this page does not use it. System RAM and GPU memory (VRAM) are different things; Apple unified memory is shared by both. CUDA needs an NVIDIA GPU and is not available on macOS. For model sizes, see ${inline('[Hardware for AI](lesson:llm-hardware)', ctx)} and the ${inline('[GPU memory calculator](calculator:llm-vram-calculator)', ctx)}.</p></section>`;
}
