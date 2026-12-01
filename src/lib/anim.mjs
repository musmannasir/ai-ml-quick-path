// Concept animations (owner request 2026-12-01, plan in docs/ANIMATIONS_PLAN.md): an "Animated" tab beside a diagram's "Boxes" and "Visual" tabs.
//
// Two kinds:
//  - Auto: a process diagram (flow, loop, layers, fan, merge, lanes) is animated from its own items, so it always agrees with the boxes.
//    Every lesson gets them (Phase 1, 2026-12-01).
//  - Story: a hand-written block placed straight after the diagram (or after its visual block):
//
//      ```anim <Title>
//      actor: Name | short subtitle                       (2 to 6)
//      scenario: Name | one-line description | ok|warn|bad (1 to 5; the first is ok)
//      step: Actor -> Actor | label | detail | warn|bad   (2 to 12 per scenario; the tone is optional, default ok)
//      note: optional sentence under the animation (say here that the example is made up)
//      ```
//
// The build writes the whole picture and an ordered step list into the page, so it can be read without the script and printed.
// public/assets/anim.js only adds the controls, highlights the current step and moves the dot. No inline styles, no inline script.

import { SCENES } from './scenes/index.mjs';
export { SCENES };
export const ANIM_TYPES =new Set(['flow', 'loop', 'layers', 'fan', 'merge', 'lanes']);
// Auto animations are on for every lesson file (src/content/lessons/...).
const TONES = ['ok', 'warn', 'bad'];
const LIMITS = { actors: [2, 6], scenarios: [1, 5], steps: [2, 12], actor: 22, sub: 30, label: 48, detail: 160, scnName: 32, scnDesc: 70 };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = (s) => String(s).replace(/`([^`]+)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
const r1 = (n) => Math.round(n * 10) / 10;
// Rough text width (SVG text cannot be measured at build time): average glyph width as a share of the font size.
const textW = (s, size, bold) => plain(s).length * size * (bold ? 0.6 : 0.54);

function wrap(s, max) {
  const words = plain(s).split(/\s+/), lines = [];
  let cur = '';
  for (const w of words) {
    if (cur && (cur + ' ' + w).length > max) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------- parsing a story block ----------
export function parseAnim(title, bodyLines, where) {
  const fail = (m) => { throw new Error(`${where} (anim "${title}"): ${m}`); };
  if (!title) fail('needs a title: ```anim <Title>');
  const a = { title, actors: [], scenarios: [], note: '', scene: '' };
  let scn = null;
  for (const raw of bodyLines) {
    const line = raw.trim();
    if (!line) continue;
    let m;
    if ((m = line.match(/^actor:\s*(.+)$/))) {
      const [n, s = ''] = m[1].split('|').map((x) => x.trim());
      if (!n || n.length > LIMITS.actor) fail(`actor name must be 1 to ${LIMITS.actor} characters: "${n}"`);
      if (s.length > LIMITS.sub) fail(`actor subtitle longer than ${LIMITS.sub} characters: "${s}"`);
      if (a.actors.some((x) => x.n === n)) fail(`actor "${n}" is listed twice`);
      a.actors.push({ n, s }); continue;
    }
    if ((m = line.match(/^scenario:\s*(.+)$/))) {
      const [n, d = '', tone = 'ok'] = m[1].split('|').map((x) => x.trim());
      if (!n || n.length > LIMITS.scnName) fail(`scenario name must be 1 to ${LIMITS.scnName} characters: "${n}"`);
      if (d.length > LIMITS.scnDesc) fail(`scenario description longer than ${LIMITS.scnDesc} characters: "${d}"`);
      if (!TONES.includes(tone)) fail(`scenario tone must be ${TONES.join(', ')}: "${tone}"`);
      scn = { name: n, desc: d, tone, steps: [] }; a.scenarios.push(scn); continue;
    }
    if ((m = line.match(/^step:\s*(.+?)\s*->\s*(.+?)\s*\|\s*(.+)$/))) {
      if (!scn) fail('a step must come after a scenario line');
      const [label, detail = '', tone = 'ok'] = m[3].split('|').map((x) => x.trim());
      const f = a.actors.findIndex((x) => x.n === m[1]), t = a.actors.findIndex((x) => x.n === m[2]);
      if (f < 0) fail(`step names an unknown actor "${m[1]}"`);
      if (t < 0) fail(`step names an unknown actor "${m[2]}"`);
      if (!label || label.length > LIMITS.label) fail(`step label must be 1 to ${LIMITS.label} characters: "${label}"`);
      if (!detail || detail.length > LIMITS.detail) fail(`step detail must be 1 to ${LIMITS.detail} characters: "${label}"`);
      if (!TONES.includes(tone)) fail(`step tone must be ${TONES.join(', ')}: "${tone}"`);
      scn.steps.push({ f, t, label, detail, tone }); continue;
    }
    // A scene animation (src/lib/scenes/<name>.mjs) has no actors; its steps are "step: label | detail | tone".
    if ((m = line.match(/^scene:\s*([a-z0-9-]+)$/))) { a.scene = m[1]; continue; }
    if (a.scene && (m = line.match(/^step:\s*([^>]+)$/))) {
      if (!scn) fail('a step must come after a scenario line');
      const [label, detail = '', tone = 'ok'] = m[1].split('|').map((x) => x.trim());
      if (!label || label.length > LIMITS.label) fail(`step label must be 1 to ${LIMITS.label} characters: "${label}"`);
      if (!detail || detail.length > LIMITS.detail) fail(`step detail must be 1 to ${LIMITS.detail} characters: "${label}"`);
      if (!TONES.includes(tone)) fail(`step tone must be ${TONES.join(', ')}: "${tone}"`);
      scn.steps.push({ label, detail, tone }); continue;
    }
    if ((m = line.match(/^note:\s*(.+)$/))) { a.note = m[1]; continue; }
    fail(`cannot read line "${line}" (use actor:, scenario:, step: A -> B | label | detail, note:)`);
  }
  const between = (n, [lo, hi]) => n >= lo && n <= hi;
  if (!a.scene && !between(a.actors.length, LIMITS.actors)) fail(`needs ${LIMITS.actors.join(' to ')} actors`);
  if (!between(a.scenarios.length, LIMITS.scenarios)) fail(`needs ${LIMITS.scenarios.join(' to ')} scenarios`);
  if (a.scenarios.length > 1 && a.scenarios[0].tone !== 'ok') fail('with several scenarios, the first must be the normal path (tone ok)');
  for (const s of a.scenarios) if (!between(s.steps.length, LIMITS.steps)) fail(`scenario "${s.name}" needs ${LIMITS.steps.join(' to ')} steps`);
  return a;
}

// ---------- SVG helpers ----------
const marker = (id, tone) => `<marker id="${id}-m-${tone}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="an-head t-${tone}" d="M0 0 L10 5 L0 10 z"/></marker>`;
const defs = (id) => `<defs>${TONES.map((t) => marker(id, t)).join('')}</defs>`;
const text = (x, y, cls, s, anchor = 'middle', extra = '') => `<text x="${r1(x)}" y="${r1(y)}" class="${cls}" text-anchor="${anchor}"${extra}>${esc(plain(s))}</text>`;

// Sequence picture for a story scenario: actors as columns, one numbered arrow per row.
function seqSvg(a, s, id, title) {
  const n = a.actors.length, COLW = n <= 3 ? 240 : n === 4 ? 210 : 180, W = n * COLW;
  const X = (i) => COLW / 2 + i * COLW, TOP = 96, ROW = 56, H = TOP + s.steps.length * ROW + 18;
  let g = '';
  a.actors.forEach((ac, i) => {
    const bw = COLW - 22;
    g += `<line class="an-life" x1="${X(i)}" y1="66" x2="${X(i)}" y2="${H - 8}"/>`;
    g += `<rect class="an-actor" data-n="${i}" x="${r1(X(i) - bw / 2)}" y="8" width="${bw}" height="${ac.s ? 54 : 44}" rx="10"/>`;
    g += text(X(i), ac.s ? 32 : 36, 'an-at', ac.n) + (ac.s ? text(X(i), 51, 'an-as', ac.s) : '');
  });
  const steps = s.steps.map((st, i) => {
    const y = TOP + i * ROW + 26;
    let shape, cx, pts;
    if (st.f === st.t) {
      const dir = st.f === n - 1 ? -1 : 1, w = 44, x = X(st.f);
      shape = `<path class="an-arrow t-${st.tone}" data-s="${i}" d="M${x} ${y - 10} h${dir * w} v20 h${-dir * w}" marker-end="url(#${id}-m-${st.tone})"/>`;
      cx = x + dir * (w + 15); pts = [x, y];
    } else {
      const dir = st.t > st.f ? 1 : -1, x1 = X(st.f) + dir * 6, x2 = X(st.t) - dir * 8;
      shape = `<line class="an-arrow t-${st.tone}" data-s="${i}" x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" marker-end="url(#${id}-m-${st.tone})"/>`;
      cx = (x1 + x2) / 2; pts = [x1, y, x2, y];
    }
    const lw = textW(st.label, 14, true), lx = Math.max(lw / 2 + 6, Math.min(W - lw / 2 - 6, st.f === st.t ? X(st.f) + (st.f === n - 1 ? -60 : 60) : cx));
    g += `<g class="an-row">${shape}<circle class="an-chip t-${st.tone}" data-s="${i}" cx="${r1(cx)}" cy="${y}" r="11"/>${text(cx, y + 4.5, 'an-chip-t', String(i + 1))}${text(lx, y - 16, 'an-lab', st.label, 'middle', ` data-s="${i}"`)}</g>`;
    return { ...st, pts, nodes: [...new Set([st.f, st.t])], route: st.f === st.t ? `${a.actors[st.f].n} (inside)` : `${a.actors[st.f].n} → ${a.actors[st.t].n}` };
  });
  const svg = `<svg class="an-svg" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${id}-t">${`<title id="${id}-t">${esc(plain(title))}</title>`}${defs(id)}${g}<circle class="an-dot" cx="0" cy="0" r="7"/></svg>`;
  return { svg, steps, minW: Math.min(W, n * 130) };
}

// Path picture for an auto animation: the diagram's boxes laid out again, the dot travels from box to box.
function pathSvg(d, id, title) {
  const BW = 210, GX = 84, GY = 64, PAD = 34, LINE = 16, MAXC = 24;
  const nodes = [], steps = [];
  const cols = (k) => (k <= 4 ? k : k <= 6 ? 3 : 4);
  const allItems = d.type === 'lanes' ? d.groups.flatMap((g) => g.items) : d.items;
  const lines = Math.max(...allItems.map((it) => wrap(it.label, MAXC).length));
  const BH = 26 + lines * LINE;
  let extra = '', W = 0, H = 0;
  const add = (it, x, y, w = BW) => { nodes.push({ it, x, y, w, h: BH }); return nodes.length - 1; };
  const c = (k) => ({ x: nodes[k].x + nodes[k].w / 2, y: nodes[k].y + BH / 2 });
  // Edge points between two boxes: side to side on one row, bottom to top between rows, centre to centre otherwise.
  const edge = (a, b) => {
    const A = nodes[a], B = nodes[b];
    if (Math.abs(A.y - B.y) < 1) { const dir = B.x > A.x ? 1 : -1; return [dir > 0 ? A.x + A.w : A.x, A.y + BH / 2, dir > 0 ? B.x - 6 : B.x + B.w + 6, B.y + BH / 2]; }
    if (Math.abs(c(a).x - c(b).x) < 1) { const dir = B.y > A.y ? 1 : -1; return [c(a).x, dir > 0 ? A.y + BH : A.y, c(b).x, dir > 0 ? B.y - 6 : B.y + BH + 6]; }
    return [A.x + A.w, A.y + BH / 2, B.x - 6, B.y + BH / 2];
  };
  const step = (k, from, label, detail, route, pts) => steps.push({ label, detail, tone: nodes[k].it.kind === 'bad' ? 'bad' : nodes[k].it.kind === 'warn' ? 'warn' : 'ok', nodes: from == null ? [k] : [from, k], route, pts: pts || (from == null ? [c(k).x, c(k).y] : edge(from, k)), from });
  const snake = (items, x0, y0) => {
    const k = cols(items.length), ids = [];
    items.forEach((it, i) => { const r = Math.floor(i / k), cc = r % 2 ? k - 1 - (i % k) : i % k; ids.push(add(it, x0 + cc * (BW + GX), y0 + r * (BH + GY))); });
    return { ids, w: k * BW + (k - 1) * GX, h: Math.ceil(items.length / k) * (BH + GY) - GY };
  };
  const seq = (ids, prefix = '') => ids.forEach((k, i) => step(k, i ? ids[i - 1] : null, nodes[k].it.label, nodes[k].it.detail, (prefix ? prefix + ': ' : '') + (i ? `${plain(nodes[ids[i - 1]].it.label)} → ${plain(nodes[k].it.label)}` : 'start')));
  if (d.type === 'flow' || d.type === 'loop') {
    const s = snake(d.items, PAD + (d.type === 'loop' ? 16 : 0), PAD);
    seq(s.ids);
    W = s.w + 2 * PAD + (d.type === 'loop' ? 16 : 0); H = s.h + 2 * PAD;
    if (d.type === 'loop') {
      const first = s.ids[0], last = s.ids[s.ids.length - 1], yb = H - 6, xl = PAD - 2;
      const pts = [c(last).x, nodes[last].y + BH, c(last).x, yb, xl, yb, xl, c(first).y, nodes[first].x - 6, c(first).y];
      H += 26;
      const label = d.loop || 'Repeat';
      extra = text(Math.max(PAD + textW(label, 12.5, false) / 2, (c(last).x + xl) / 2), yb + 20, 'an-loop-t', '↺ ' + label);
      steps.push({ label: '↺ ' + label, detail: `Back to "${plain(nodes[first].it.label)}" for the next round.`, tone: 'ok', nodes: [last, first], route: `${plain(nodes[last].it.label)} → ${plain(nodes[first].it.label)}`, pts, from: last, loopBack: true });
    }
  } else if (d.type === 'layers') {
    const w = 460; d.items.forEach((it, i) => add(it, PAD, PAD + i * (BH + 30), w));
    seq(nodes.map((_, k) => k));
    W = w + 2 * PAD; H = d.items.length * (BH + 30) - 30 + 2 * PAD;
  } else if (d.type === 'fan' || d.type === 'merge') {
    const many = d.items.slice(1), gy = 18, colH = many.length * (BH + gy) - gy;
    const one = d.type === 'fan' ? PAD : PAD + BW + 150, manyX = d.type === 'fan' ? PAD + BW + 150 : PAD;
    const src = add(d.items[0], one, PAD + colH / 2 - BH / 2);
    const outs = many.map((it, i) => add(it, manyX, PAD + i * (BH + gy)));
    const link = (a, b) => [nodes[a].x + nodes[a].w, c(a).y, nodes[b].x - 6, c(b).y];
    if (d.type === 'fan') { step(src, null, nodes[src].it.label, nodes[src].it.detail, 'start'); outs.forEach((k) => step(k, src, nodes[k].it.label, nodes[k].it.detail, `${plain(nodes[src].it.label)} → ${plain(nodes[k].it.label)}`, link(src, k))); }
    else { outs.forEach((k) => step(src, k, nodes[k].it.label, nodes[k].it.detail, `${plain(nodes[k].it.label)} → ${plain(nodes[src].it.label)}`, link(k, src))); steps.forEach((s) => (s.tone = nodes[s.from].it.kind === 'bad' ? 'bad' : nodes[s.from].it.kind === 'warn' ? 'warn' : 'ok')); step(src, null, nodes[src].it.label, nodes[src].it.detail, 'result'); }
    W = 2 * BW + 150 + 2 * PAD; H = colH + 2 * PAD;
  } else if (d.type === 'lanes') {
    let y = PAD;
    for (const g of d.groups) {
      extra += text(PAD, y + 14, 'an-lane-t', g.title, 'start');
      const s = snake(g.items, PAD, y + 28);
      extra = `<rect class="an-lane" x="${PAD - 14}" y="${y - 8}" width="${s.w + 28}" height="${s.h + 50}" rx="12"/>` + extra;
      seq(s.ids, plain(g.title));
      W = Math.max(W, s.w + 2 * PAD); y += s.h + 28 + 40;
    }
    H = y - 40 + PAD;
  }
  let g = extra;
  nodes.forEach((nd, k) => {
    const ls = wrap(nd.it.label, Math.round(MAXC * nd.w / BW));
    g += `<rect class="an-node k-${nd.it.kind}" data-n="${k}" x="${r1(nd.x)}" y="${r1(nd.y)}" width="${nd.w}" height="${BH}" rx="10"/>`;
    const y0 = nd.y + BH / 2 - ((ls.length - 1) * LINE) / 2 + 4.5;
    ls.forEach((l, j) => (g += text(nd.x + nd.w / 2, y0 + j * LINE, 'an-nt', l)));
  });
  steps.forEach((st, i) => {
    if (st.from == null) return;
    const p = st.pts, d2 = p.reduce((s, v, j) => s + (j % 2 ? ' ' + r1(v) : (j ? ' L' : 'M') + r1(v)), '');
    g += `<path class="an-arrow t-${st.tone}" data-s="${i}" d="${d2}" marker-end="url(#${id}-m-${st.tone})"/>`;
    const mx = (p[0] + p[p.length - 2]) / 2, my = (p[1] + p[p.length - 1]) / 2;
    if (!st.loopBack) g += `<circle class="an-chip t-${st.tone}" data-s="${i}" cx="${r1(mx)}" cy="${r1(my)}" r="11"/>${text(mx, my + 4.5, 'an-chip-t', String(i + 1))}`;
  });
  // Start steps (no arrow) get their number on the box corner.
  steps.forEach((st, i) => { if (st.from != null) return; const nd = nodes[st.nodes[0]]; g += `<circle class="an-chip t-${st.tone}" data-s="${i}" cx="${r1(nd.x + 4)}" cy="${r1(nd.y + 4)}" r="11"/>${text(nd.x + 4, nd.y + 8.5, 'an-chip-t', String(i + 1))}`; });
  const svg = `<svg class="an-svg" viewBox="0 0 ${r1(W)} ${r1(H)}" role="img" aria-labelledby="${id}-t"><title id="${id}-t">${esc(plain(title))}</title>${defs(id)}${g}<circle class="an-dot" cx="0" cy="0" r="7"/></svg>`;
  return { svg, steps, minW: Math.min(W, 640) };
}

// ---------- panel markup ----------
function panel(id, title, kind, cases, note, inl) {
  const multi = cases.length > 1;
  const scn = multi ? `<div class="an-scn" role="group" aria-label="Choose a scenario" hidden>${cases.map((c, k) => `<button type="button" class="an-scn-b t-${c.tone}" data-an-scn="${k}" aria-pressed="${k === 0}"><span class="an-scn-n">${c.tone === 'ok' ? '✓' : c.tone === 'warn' ? '⚠' : '✕'} ${esc(c.name)}</span>${c.desc ? `<span class="an-scn-d">${esc(c.desc)}</span>` : ''}</button>`).join('')}</div>` : '';
  const body = cases.map((c, k) => `<div class="an-case" data-an-case="${k}">${multi ? `<p class="an-case-title"><strong>Scenario ${k + 1}: ${esc(c.name)}</strong>${c.desc ? ` (${esc(c.desc)})` : ''}</p>` : ''}
<div class="an-body"><div class="an-stage" role="region" tabindex="0" aria-label="Animated picture${multi ? ': ' + esc(c.name) : ''}">${c.svg}</div>
<ol class="an-steps">${c.steps.map((st, i) => `<li class="an-step t-${st.tone}" data-s="${i}" data-nodes="${st.nodes.join(' ')}" data-p="${st.pts.map(r1).join(' ')}"><span class="an-ix" aria-hidden="true">${i + 1}</span><span class="an-st"><span class="an-route">${esc(st.route)}</span><strong class="an-sl">${st.tone === 'bad' ? '✕ ' : st.tone === 'warn' ? '⚠ ' : ''}${inl(st.label)}</strong>${st.detail ? `<span class="an-sd">${inl(st.detail)}</span>` : ''}</span></li>`).join('')}</ol></div></div>`).join('\n');
  return `<div class="an" data-anim id="${id}" data-kind="${kind}">
<p class="an-head"><span class="dg-kicker">${kind === 'auto' ? 'Animated diagram' : 'Animation'}</span> ${inl(title)}</p>
<p class="an-help">Press <strong>Play</strong>, or step through with the arrow buttons. The numbered list says the same as the picture.</p>
${scn}${body}
<div class="an-ctl" hidden><button type="button" class="btn btn-small an-prev" aria-label="Previous step">◀</button><button type="button" class="btn btn-small btn-primary an-play" aria-label="Play">▶ Play</button><button type="button" class="btn btn-small an-next" aria-label="Next step">▶</button><button type="button" class="btn btn-small an-rst" aria-label="Back to the start">↺</button><progress class="an-prog" max="1" value="0" aria-label="Progress"></progress><span class="an-count" aria-hidden="true">0 / 0</span><label class="an-spd">Speed <select class="an-speed"><option value="2600">Slow</option><option value="1700" selected>Normal</option><option value="1000">Fast</option></select></label></div>
<p class="an-say" aria-live="polite"></p>
${note ? `<p class="an-note">${inl(note)}</p>` : ''}
</div>`;
}

// Scene picture: elements drawn by a scene module, each carrying its state for every step (data-k). The page shows the final state, so
// without the script the picture still shows how the scenario ends; assets/anim.js moves the elements from state to state.
function textNodes(t) {
  const lines = String(t || '').split('\n');
  return lines.length < 2 ? esc(lines[0]) : lines.map((l, j) => `<tspan x="0" dy="${j ? 17 : 0}">${esc(l)}</tspan>`).join('');
}
function sceneSvg(sc, data, id, title) {
  let g = '';
  for (const el of data.els) {
    const states = Array.from({ length: data.steps + 1 }, (_, k) => el.st(k));
    const f = states[data.steps];
    let inner = el.inner.replace(/(<text [^>]*class="[^"]*\bsc-t\b[^"]*"[^>]*>)(<\/text>)/, (_, a, b) => a + textNodes(f.t) + b);
    if (f.s != null) inner = inner.replace('<rect class="sc-bar"', `<rect class="sc-bar" transform="scale(${f.s} 1)"`);
    g += `<g class="sc-el ${el.cls}${f.c ? ' ' + f.c : ''}" data-k="${esc(JSON.stringify(states))}" transform="translate(${f.x || 0} ${f.y || 0})" opacity="${f.o ?? 1}">${inner}</g>`;
  }
  return `<svg class="an-svg an-scene" viewBox="0 0 ${sc.width} ${sc.height}" role="img" aria-labelledby="${id}-t"><title id="${id}-t">${esc(plain(title))}</title>${sc.backdrop}${g}</svg>`;
}

export function renderStory(title, bodyLines, inl, id, where) {
  const a = parseAnim(title, bodyLines, where);
  if (a.scene) {
    const sc = SCENES[a.scene];
    if (!sc) throw new Error(`${where} (anim "${title}"): unknown scene "${a.scene}" (known: ${Object.keys(SCENES).join(', ')})`);
    const datas = sc.scenarios();
    if (datas.length !== a.scenarios.length) throw new Error(`${where} (anim "${title}"): the scene has ${datas.length} scenarios, the block has ${a.scenarios.length}`);
    const cases = a.scenarios.map((s, k) => {
      if (datas[k].steps !== s.steps.length) throw new Error(`${where} (anim "${title}"): scenario "${s.name}" has ${s.steps.length} steps, the scene draws ${datas[k].steps}`);
      return { ...s, svg: sceneSvg(sc, datas[k], `${id}-${k}`, `${title}. Scenario: ${s.name}.`), steps: s.steps.map((st) => ({ ...st, nodes: [], route: '', pts: [] })) };
    });
    return panel(id, title, 'scene', cases, a.note, inl);
  }
  const cases = a.scenarios.map((s, k) => ({ ...s, ...seqSvg(a, s, `${id}-${k}`, `${title}. Scenario: ${s.name}. ${a.actors.map((x) => x.n).join(', ')}.`) }));
  return panel(id, title, 'story', cases, a.note, inl);
}

export function renderAuto(d, inl, id) {
  const p = pathSvg(d, `${id}-0`, `Animated version of the diagram "${d.title}": ${d.type === 'lanes' ? d.groups.map((g) => g.title).join(', ') : d.items.map((i) => i.label).join(', ')}.`);
  return panel(id, d.title, 'auto', [{ name: d.title, desc: '', tone: 'ok', ...p }], '', inl);
}

export function autoOn(ctx) {
  return /content[\\/]lessons[\\/][a-z]+[\\/][a-z0-9-]+\.md$/.test(String(ctx.file || ''));
}
