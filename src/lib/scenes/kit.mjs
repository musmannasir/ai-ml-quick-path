// Scene toolkit: small builders so each scene file is mostly data.
//
// A scene element is { cls, inner, st(k) }: `inner` is SVG drawn at the element's own origin, and st(k) gives its state after step k
// (k = 0 is the start, before step 1). States: x, y (move), o (opacity), s (length of a .sc-bar, 0-1), c (extra classes), t (text of
// the .sc-t child; "\n" starts a new line), type (write the text letter by letter).
//
// track(keys) turns sparse key frames into st(k): keys = { 0: {x, y}, 3: {o: 0.3}, 5: {x: 400} } means "from step 3 on, opacity 0.3"
// and so on; every key frame changes only the values it names. Use null to clear a value (for example c: null).

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function track(keys) {
  const ks = Object.keys(keys).map(Number).sort((a, b) => a - b);
  return (k) => {
    const s = {};
    for (const f of ks) { if (f > k) break; for (const [n, v] of Object.entries(keys[f])) { if (v === null) delete s[n]; else s[n] = v; } }
    if (!(keys[k] && keys[k].type)) delete s.type;   // typing happens only on the step that sets it
    return s;
  };
}

export const el = (cls, inner, keys) => ({ cls, inner, st: typeof keys === 'function' ? keys : track(keys) });

// ---- shapes (all drawn at 0,0) ----
const T = (x, y, cls, text, anchor = 'start') => `<text class="${cls}" x="${x}" y="${y}"${anchor !== 'start' ? ` text-anchor="${anchor}"` : ''}>${esc(text)}</text>`;
export const text = T;

// A card: title, optional second line, optional right-hand text (changeable when right === 'live'), optional score bar along the bottom.
export function card({ w = 220, h, title, sub = '', right = '', live = false, bar = false, cls = 'sc-cardbg', size = 12.5 }) {
  const hh = h || (sub ? (bar ? 50 : 46) : 34);
  let s = `<rect class="${cls}" x="0" y="0" width="${w}" height="${hh}" rx="8"/>`;
  s += T(10, sub ? 18 : 22, 'sc-id', title);
  if (right) s += T(w - 10, sub ? 18 : 22, 'sc-score', right, 'end');
  if (live) s += `<text class="sc-score sc-t" x="${w - 10}" y="${sub ? 18 : 22}" text-anchor="end"></text>`;
  if (sub) s += T(10, 35, 'sc-ct', sub);
  if (bar) s += `<rect class="sc-track" x="10" y="${hh - 9}" width="${w - 20}" height="4" rx="2"/><g transform="translate(10 ${hh - 9})"><rect class="sc-bar" x="0" y="0" width="${w - 20}" height="4" rx="2"/></g>`;
  return s;
}
// A box with a heading and room for lines of small text (static), used as a zone or a container.
export function box({ w, h, title = '', lines = [], cls = 'sc-box' }) {
  let s = `<rect class="${cls}" x="0" y="0" width="${w}" height="${h}" rx="10"/>`;
  if (title) s += T(12, 22, 'sc-boxh', title);
  lines.forEach((l, i) => (s += T(12, 42 + i * 16, 'sc-small', l)));
  return s;
}
// A rounded chip with centred text.
export const chip = (label, w = 130, cls = 'sc-chipbg') => `<rect class="${cls}" x="0" y="0" width="${w}" height="24" rx="12"/>${T(w / 2, 16.5, 'sc-chipt', label, 'middle')}`;
// A changeable text line (starts empty; its words come from the t state).
export const live = (cls = 'sc-anst', anchor = 'start') => `<text class="${cls} sc-t" x="0" y="0"${anchor !== 'start' ? ` text-anchor="${anchor}"` : ''}></text>`;
// A data point: a circle whose colour class comes from the c state (c0 to c3, bad, dim).
export const dot = (r = 7, label = '') => `<circle class="sc-pt" cx="0" cy="0" r="${r}"/>${label ? T(0, 4, 'sc-ptl', label, 'middle') : ''}`;
// A cross marking a centre or a prototype.
export const cross = (r = 9) => `<path class="sc-cross" d="M${-r} 0 H${r} M0 ${-r} V${r}"/><circle class="sc-ring" cx="0" cy="0" r="${r}"/>`;
// A horizontal bar of full length `w` (scaled by the s state) with a label to its left and a live value to its right.
export const hbar = (label, w = 200, lw = 110) => `${T(lw - 8, 12, 'sc-small', label, 'end')}<rect class="sc-track" x="${lw}" y="4" width="${w}" height="10" rx="3"/><g transform="translate(${lw} 4)"><rect class="sc-bar" x="0" y="0" width="${w}" height="10" rx="3"/></g><text class="sc-score sc-t" x="${lw + w + 8}" y="13"></text>`;
// A static line or arrow-less connector; draw it in and out with the o state.
export const line = (x1, y1, x2, y2, cls = 'sc-link') => `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
// A polyline through points [[x, y], ...].
export const poly = (pts, cls = 'sc-curve') => `<polyline class="${cls}" points="${pts.map((p) => p.map((v) => Math.round(v * 10) / 10).join(',')).join(' ')}"/>`;
// Axes for a small plot area of size w x h with optional labels.
export const axes = (w, h, xl = '', yl = '') => `<line class="sc-axis" x1="0" y1="${h}" x2="${w}" y2="${h}"/><line class="sc-axis" x1="0" y1="0" x2="0" y2="${h}"/>${xl ? T(w, h + 18, 'sc-small', xl, 'end') : ''}${yl ? T(4, -6, 'sc-small', yl) : ''}`;

// Column headings and the step caption as a backdrop.
export const backdrop = (cols = []) => `<text class="sc-cap" x="22" y="30"></text>${cols.map(([x, y, t]) => T(x, y, 'sc-col', t)).join('')}`;

// Map a value range onto pixels.
export const scale = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
