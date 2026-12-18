// "Can I run this on my laptop?" panel (DEV-AI hardware plan, 2026-12-17). A fenced block in any lesson or page text:
//
//   ```hardware Can I run this on my laptop?
//   setup: API client | yes | Any laptop that runs Python 3.10+ or .NET 10; no GPU | measured
//   setup: NVIDIA GPU (CUDA) | no | Not used by this lesson | not applicable
//   tested: Windows 11, Intel Core i5-1135G7, 31.7 GB RAM, no NVIDIA GPU (2026-12-17)
//   note: optional sentence
//   ```
//
// Each `setup:` row is: setup name | needed for this page (yes, no, optional) | what it needs | status.
// Status is one of: measured, estimate, not measured, not applicable. VRAM and system RAM are never merged into one number.
// The build fails on an unknown setup, needed value or status, on fewer than two rows, or when nothing says where the
// examples ran (`tested:`). A "measured" row without `tested:` would be a claim with no evidence.
export const HW_SETUPS = ['API client', 'CPU only', 'NVIDIA GPU (CUDA)', 'Apple silicon (Metal)', 'Adapter fine-tuning', 'Full training'];
const NEEDED = ['yes', 'no', 'optional'];
const STATUS = ['measured', 'estimate', 'not measured', 'not applicable'];

export function renderHardware(title, body, inline, ctx, file = 'page') {
  const rows = [], notes = [];
  let tested = '';
  for (const raw of body) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^(setup|tested|note):\s*(.+)$/);
    if (!m) throw new Error(`${file}: hardware block "${title}": unknown line "${line}"`);
    if (m[1] === 'tested') { tested = m[2]; continue; }
    if (m[1] === 'note') { notes.push(m[2]); continue; }
    const p = m[2].split('|').map((s) => s.trim());
    if (p.length !== 4) throw new Error(`${file}: hardware block "${title}": a setup row needs 4 parts (setup | needed | needs | status): "${line}"`);
    if (!HW_SETUPS.includes(p[0])) throw new Error(`${file}: hardware block "${title}": unknown setup "${p[0]}" (use one of: ${HW_SETUPS.join(', ')})`);
    if (!NEEDED.includes(p[1])) throw new Error(`${file}: hardware block "${title}": needed must be ${NEEDED.join(', ')}, not "${p[1]}"`);
    if (!STATUS.includes(p[3])) throw new Error(`${file}: hardware block "${title}": status must be ${STATUS.join(', ')}, not "${p[3]}"`);
    if (rows.some((r) => r[0] === p[0])) throw new Error(`${file}: hardware block "${title}": setup "${p[0]}" is listed twice`);
    rows.push(p);
  }
  if (rows.length < 2) throw new Error(`${file}: hardware block "${title}": at least two setup rows are needed`);
  if (!tested) throw new Error(`${file}: hardware block "${title}": a "tested:" line must say where the examples ran (or "not run")`);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const name = title || 'Can I run this on my laptop?';
  const pill = (s) => `<span class="pill${s === 'measured' ? ' pill-ok' : s === 'estimate' || s === 'not measured' ? ' pill-warn' : ''}">${esc(s)}</span>`;
  return `<section class="hw-panel" aria-label="${esc(name)}"><p class="hw-title">${esc(name)}</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="${esc(name)} table"><table><thead><tr><th scope="col">Setup</th><th scope="col">Needed here?</th><th scope="col">What it needs</th><th scope="col">Status</th></tr></thead><tbody>${rows.map((r) => `<tr><th scope="row" data-label="Setup">${esc(r[0])}</th><td data-label="Needed here?">${esc(r[1])}</td><td data-label="What it needs">${inline(r[2], ctx)}</td><td data-label="Status">${pill(r[3])}</td></tr>`).join('')}</tbody></table></div>
<p class="hw-tested"><strong>Where the examples ran:</strong> ${inline(tested, ctx)}</p>${notes.map((n) => `<p class="small">${inline(n, ctx)}</p>`).join('')}
<p class="small muted">System RAM and GPU memory (VRAM) are different things; Apple unified memory is shared by both. CUDA needs an NVIDIA GPU and is not available on macOS. For model sizes, see ${inline('[Hardware for AI](lesson:llm-hardware)', ctx)} and the ${inline('[GPU memory calculator](calculator:llm-vram-calculator)', ctx)}.</p></section>`;
}
