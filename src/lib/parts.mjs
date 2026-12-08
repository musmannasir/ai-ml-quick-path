// Optional markdown parts for data-driven pages (cases and capstones, SEO-03B/03C).
// src/content/<kind>/<id>.md holds parts split by lines "=== name ===". A line "@include <repository path>" copies a
// repository file (an example program) in, so the page always shows the real file. Unknown part names fail the build.
import { readFileSync, existsSync } from 'node:fs';

const ROOT = new URL('../../', import.meta.url);

export function loadParts(kind, id, allowed) {
  const f = new URL(`src/content/${kind}/${id}.md`, ROOT);
  if (!existsSync(f)) return {};
  const text = readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
    .replace(/^@include (\S+)$/gm, (m, p) => readFileSync(new URL(p, ROOT), 'utf8').replace(/\r\n/g, '\n').replace(/\n+$/, ''));
  const bits = text.split(/^=== (\w+) ===$/m), out = {};
  for (let i = 1; i < bits.length; i += 2) {
    if (!allowed.includes(bits[i])) throw new Error(`src/content/${kind}/${id}.md: unknown part ${bits[i]}`);
    out[bits[i]] = bits[i + 1].trim();
  }
  return out;
}
