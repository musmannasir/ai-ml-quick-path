// Scene animations for Part 1 (the big picture), Part 2 (data) and Part 3 (machine learning). Data in the pictures is made up; wherever a
// picture shows a computed number (k-means, errors, density, the normal equation and so on) the number is computed here from that data.
import { el, card, box, chip, live, dot, line, poly, axes, backdrop, text, esc, scale, cross } from './kit.mjs';

const W = 960, H = 520;
const S = (o) => ({ width: W, height: H, ...o });
const stat = (cls, inner, x, y, o = 1) => el(cls, inner, { 0: { x, y, o } });
const say = (keys, y = 470, x = 30) => el('sc-badge', live('sc-anst'), { 0: { x, y, t: '' }, ...keys });
const barRow = (label, x, y, w, frames, lw = 120) => el('sc-bar-row', `<text class="sc-small" x="${lw - 8}" y="13" text-anchor="end">${esc(label)}</text><rect class="sc-track" x="${lw}" y="2" width="${w}" height="14" rx="3"/><g transform="translate(${lw} 2)"><rect class="sc-bar" x="0" y="0" width="${w}" height="14" rx="3"/></g><text class="sc-score sc-t" x="${lw + w + 8}" y="14"></text>`,
  { ...frames, 0: { x, y, s: 0, t: '', ...(frames[0] || {}) } });
const f2 = (v) => v.toFixed(2);
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
// A row of cards that a token visits in order; returns the token frames.
function stations(els, names, x0, y0, w = 140, gap = 16, perRow = 6) {
  const pos = names.map((n, i) => { const r = Math.floor(i / perRow), c = r % 2 ? perRow - 1 - (i % perRow) : i % perRow; return [x0 + c * (w + gap), y0 + r * 90]; });
  names.forEach((n, i) => els.push(el('sc-card', card({ w, title: n }), { 0: { x: pos[i][0], y: pos[i][1], o: 1 } })));
  return pos;
}

// ======================= Part 1 =======================

export const emailFilter = S({
  backdrop: backdrop([[40, 80, 'Incoming email'], [380, 80, 'Hand-written rules'], [660, 80, 'Learned filter']]),
  scenarios: () => {
    const els = [];
    els.push(stat('sc-frame', box({ w: 240, h: 90, title: 'Rule program', lines: ['if it contains "FREE MONEY"', 'then it is spam'] }), 380, 92));
    els.push(el('sc-frame', box({ w: 240, h: 90, title: 'Machine-learning filter', lines: ['learned from labelled emails', 'retrained every day'] }), { 0: { x: 660, y: 92, o: 0.3 }, 3: { o: 1 } }));
    els.push(el('sc-card', card({ w: 300, title: '"FREE MONEY now!!!"' }), { 0: { x: 40, y: 100, o: 1 }, 1: { x: 40, y: 220, c: 'good' } }));
    els.push(el('sc-card', card({ w: 300, title: '"Fr3e m0ney inside"' }), { 0: { x: 40, y: 150, o: 0 }, 2: { o: 1, x: 40, y: 280, c: 'bad' }, 3: { c: 'good' } }));
    els.push(el('sc-r1', live('sc-anst'), { 0: { x: 380, y: 236, t: '' }, 1: { t: 'Rule matches: spam ✓', c: 'ok' }, 2: { t: 'No rule matches: delivered ✕', c: 'bad' } }));
    els.push(el('sc-r2', live('sc-anst'), { 0: { x: 660, y: 296, t: '' }, 3: { t: 'Spam score 0.93: spam ✓', c: 'ok' }, 4: { t: 'Retrained daily on new tricks', c: null } }));
    els.push(el('sc-card', card({ w: 520, title: 'Long email: summary on top', sub: 'Summary: "Your contract renews on 1 March; reply to cancel."' }), { 0: { x: 380, y: 360, o: 0 }, 5: { o: 1, c: 'on' } }));
    els.push(say({ 1: { t: 'Hand-written rules catch the spam they were written for.' }, 2: { t: 'Spammers change the words, so the rules break.', c: 'bad' }, 3: { t: 'A filter learned from millions of labelled emails catches it.', c: 'ok' }, 4: { t: 'Retrained every day, it keeps up with new tricks.' }, 5: { t: 'A generative model now adds summaries on top.', c: 'ok' } }, 480));
    return [{ steps: 5, els }];
  },
});

function lifeCase(drop) {
  const els = [], names = ['Define the problem', 'Get data', 'Build a baseline', 'Train and evaluate', 'Deploy', 'Monitor'];
  const pos = stations(els, names, 40, 100, 136, 16, 6);
  const notes = ['Churn: who will leave next month? Success: recall at a fixed budget', 'Customer table, checked for gaps', 'Baseline: flag customers with a complaint', 'The model beats the baseline on unseen data', 'Scores go to the retention team daily', drop ? 'Recall falls after a price change' : 'Quality stays steady'];
  const tk = { 0: { x: pos[0][0] + 70, y: pos[0][1] - 14, o: 0, c: 'c3' } };
  names.forEach((_, i) => (tk[i + 1] = { x: pos[i][0] + 68, y: pos[i][1] - 14, o: 1 }));
  if (drop) tk[7] = { x: pos[1][0] + 70, y: pos[1][1] - 14 };
  els.push(el('sc-token', dot(9), tk));
  const k = {}; notes.forEach((n, i) => (k[i + 1] = { t: n, c: i === 5 && drop ? 'bad' : null }));
  if (drop) k[7] = { t: 'Back to "Get data": collect recent data and retrain', c: 'warn' };
  els.push(el('sc-note', live('sc-anst'), { 0: { x: 40, y: 290, t: '' }, ...k }));
  els.push(say(drop ? { 6: { t: 'The world changed, so the model got worse.', c: 'bad' }, 7: { t: 'The loop starts again.', c: 'warn' } } : { 6: { t: 'One full turn of the lifecycle.', c: 'ok' } }, 340, 40));
  return { steps: drop ? 7 : 6, els };
}
export const lifecycle = S({ backdrop: backdrop(), scenarios: () => [lifeCase(false), lifeCase(true)] });

function keyCase(leak) {
  const els = [];
  els.push(stat('sc-frame', box({ w: 260, h: 120, title: leak ? 'Program.cs (in the repository)' : 'Your code', lines: leak ? ['var key = "sk-123…";'] : ['key = read it from the environment'] }), 360, 90));
  els.push(stat('sc-frame', box({ w: 230, h: 120, title: 'Environment or user secrets', lines: ['outside the repository'] }), 40, 260));
  els.push(stat('sc-frame', box({ w: 260, h: 120, title: 'Git repository' }), 680, 90));
  els.push(el('sc-chip', chip('API key', 110), { 0: { x: 40, y: 110, o: 1, c: 'warn' }, 1: leak ? { x: 380, y: 170 } : { x: 60, y: 330 }, 2: leak ? { x: 700, y: 182, c: 'bad' } : { c: 'good' } }));
  els.push(el('sc-git', live('sc-anst'), { 0: { x: 694, y: 150, t: '' }, 2: leak ? { t: '' } : { t: 'No passwords or keys ✓', c: 'ok' }, 3: leak ? { t: 'Anyone with access\nsees the key', c: 'bad' } : { t: 'No passwords or keys ✓', c: 'ok' } }));
  els.push(el('sc-run', live('sc-anst'), { 0: { x: 360, y: 240, t: '' }, 3: leak ? { t: 'Revoke the key and make a new one', c: 'bad' } : { t: 'At run time the code reads the key', c: 'ok' } }));
  els.push(say(leak
    ? { 1: { t: 'The key is pasted into the code.', c: 'warn' }, 2: { t: 'It is committed and pushed with the code.', c: 'bad' }, 3: { t: 'Now it is in the history for good: revoke it.', c: 'bad' } }
    : { 1: { t: 'The key goes into an environment variable or a .NET user secret.' }, 2: { t: 'The repository holds no keys.' }, 3: { t: 'The program reads the key when it runs.', c: 'ok' } }, 430));
  return { steps: 3, els };
}
export const apiKeys = S({ backdrop: backdrop(), scenarios: () => [keyCase(false), keyCase(true)] });

function runCase(lang, fail) {
  const py = lang === 'py', els = [];
  const code = py ? ['prices = [3, 5, 4]', 'total = sum(prices)', fail ? 'print(totl)' : 'print(total)'] : ['int[] prices = { 3, 5, 4 };', fail ? 'int total = "12";' : 'int total = prices.Sum();', 'Console.WriteLine(total);'];
  els.push(stat('sc-frame', box({ w: 400, h: 150, title: py ? 'shop.py' : 'Program.cs' }), 40, 90));
  code.forEach((c, i) => els.push(el('sc-code', text(0, 0, 'sc-mono', c), { 0: { x: 60, y: 150 + i * 26, o: 1, c: null } })));
  els.push(el('sc-cur', `<rect class="sc-window" x="0" y="0" width="372" height="24" rx="4"/>`, { 0: { x: 54, y: 133, o: 0 }, ...(py ? { 1: { o: 1 }, 2: { y: 159 }, 3: { y: 185 } } : { 2: { o: 1, y: fail ? 159 : 133 } }) }));
  els.push(stat('sc-frame', box({ w: 400, h: 150, title: 'Terminal' }), 500, 90));
  const steps = py ? 3 : (fail ? 2 : 3);
  const cmd = py ? 'python shop.py' : (fail ? 'dotnet build' : 'dotnet build, then dotnet run');
  els.push(el('sc-cmd', live('sc-mono'), { 0: { x: 516, y: 150, t: '' }, 1: { t: '> ' + cmd } }));
  const out = py ? (fail ? 'NameError: name \'totl\' is not defined\n(line 3)' : '12') : (fail ? 'error CS0029: Cannot implicitly convert\ntype \'string\' to \'int\' (line 2)' : 'Build succeeded.\n12');
  els.push(el('sc-out', live('sc-anst'), { 0: { x: 516, y: 180, t: '' }, [steps]: { t: out, c: fail ? 'bad' : 'ok' } }));
  const msgs = py
    ? { 1: { t: 'The interpreter reads the file line by line.' }, 2: { t: 'Line 2 adds up the prices.' }, 3: fail ? { t: 'Line 3 has a typo: the error names the line that failed.', c: 'bad' } : { t: 'The printed output: 12.', c: 'ok' } }
    : fail ? { 1: { t: 'dotnet build: the compiler checks every type.' }, 2: { t: 'A text is put into a number: the build stops, nothing runs.', c: 'bad' } }
      : { 1: { t: 'dotnet build: the compiler checks every type.' }, 2: { t: 'Every type matches.' }, 3: { t: 'dotnet run prints 12, the same as the Python version.', c: 'ok' } };
  els.push(say(msgs, 330, 40));
  return { steps, els };
}
export const pyRun = S({ backdrop: backdrop(), scenarios: () => [runCase('py', false), runCase('py', true)] });
export const csRun = S({ backdrop: backdrop(), scenarios: () => [runCase('cs', false), runCase('cs', true)] });

// ======================= Part 2 =======================

function setsCase(peek) {
  const els = [];
  [['Training set', 40, 'learn from it'], ['Validation set', 360, 'compare ideas'], ['Test set', 680, 'open once, at the end']].forEach(([t, x, s]) => els.push(stat('sc-frame', box({ w: 240, h: 170, title: t, lines: [s] }), x, 160)));
  for (let i = 0; i < 20; i++) {
    const dest = i < 12 ? [60 + (i % 6) * 34, 230 + Math.floor(i / 6) * 34] : i < 16 ? [380 + (i - 12) * 34, 230] : [700 + (i - 16) * 34, 230];
    els.push(el('sc-pt', dot(10), { 0: { x: 60 + i * 42, y: 110, o: 1, c: 'c0' }, 1: { x: dest[0] + 10, y: dest[1] + 10, c: i < 12 ? 'c0' : i < 16 ? 'c1' : 'c2' } }));
  }
  els.push(el('sc-score', live('sc-anst'), { 0: { x: 40, y: 380, t: '' }, 2: { t: 'Model trained on the 12 training rows' }, 3: peek ? { t: 'Ten settings tried, each checked on the test set', c: 'warn' } : { t: 'Three ideas compared on the validation rows' }, 4: peek ? { t: 'Test score 0.91, but it is too good: the test set was used to choose', c: 'bad' } : { t: 'Test score 0.84: an honest final exam', c: 'ok' } }));
  els.push(say({ 1: { t: 'The rows are split once, before any training.' } }, 440, 40));
  return { steps: 4, els };
}
export const threeSets = S({ backdrop: backdrop([[40, 90, '20 rows of data']]), scenarios: () => [setsCase(false), setsCase(true)] });

export const cleanRoutine = S({
  backdrop: backdrop([[40, 80, 'Customer table']]),
  scenarios: () => {
    const rows = [['id', 'city', 'age', 'income'], ['1', 'Paris', '34', '41,000'], ['2', ' paris', '29', '—'], ['2', ' paris', '29', '—'], ['3', 'Lyon', '230', '38,000'], ['4', 'Lille', '45', '52,000']];
    const els = [], CX = [40, 120, 260, 360];
    rows.forEach((r, i) => r.forEach((v, j) => {
      const fr = { 0: { x: CX[j], y: 120 + i * 34, o: 1, t: v, c: i === 0 ? 'head' : null } };
      if (i === 3) fr[2] = { o: 0.2, c: 'bad' };
      if (j === 1 && (i === 2 || i === 3)) fr[3] = { t: 'Paris', c: 'on' };
      if (j === 2 && i === 4) { fr[4] = { c: 'bad' }; fr[5] = { t: '— (flagged)', c: 'warn' }; }
      if (j === 3 && (i === 2 || i === 3)) fr[5] = { t: 'unknown', c: 'warn' };
      els.push(el('sc-cell', `<text class="sc-small sc-t" x="0" y="0"></text>`, fr));
    }));
    els.push(el('sc-sum', live('sc-anst'), { 0: { x: 560, y: 130, t: '' }, 1: { t: '5 rows, 4 columns; 2 missing incomes' }, 6: { t: 'Average age 36 (4 customers)\nParis 2, Lyon 1, Lille 1', c: 'ok' } }));
    els.push(say({ 1: { t: 'Check the basics: size, types and missing values.' }, 2: { t: 'Row 2 appears twice: confirmed, then removed.' }, 3: { t: '" paris" becomes "Paris": one form per category.' }, 4: { t: 'Age 230 is impossible.', c: 'bad' }, 5: { t: 'It is flagged; missing incomes become "unknown", with a reason noted.', c: 'warn' }, 6: { t: 'Now explore: summaries and group comparisons.', c: 'ok' } }, 420, 40));
    return [{ steps: 6, els }];
  },
});

export const labelAgree = S({
  backdrop: backdrop([[40, 80, 'The same tickets, labelled by two agents (10 of the 200 shown)']]),
  scenarios: () => {
    const a = ['bug', 'billing', 'other', 'bug', 'billing', 'billing', 'other', 'bug', 'billing', 'other'];
    const b = ['bug', 'billing', 'other', 'billing', 'billing', 'bug', 'other', 'bug', 'bug', 'other'];
    const els = [];
    a.forEach((v, i) => {
      const dis = v !== b[i];
      els.push(el('sc-chip', chip(v, 80), { 0: { x: 40 + i * 88, y: 110, o: 0 }, 1: { o: 1 }, 3: dis ? { c: 'bad' } : {}, 5: dis ? { c: 'good' } : {} }));
      els.push(el('sc-chip', chip(b[i], 80), { 0: { x: 40 + i * 88, y: 150, o: 0 }, 1: { o: 1 }, 3: dis ? { c: 'bad' } : {}, 5: dis ? { c: 'good' } : {} }));
    });
    els.push(stat('sc-lbl', text(0, 0, 'sc-small', 'Agent 1'), 40, 106));
    els.push(el('sc-agree', live('sc-big'), { 0: { x: 40, y: 240, t: '' }, 2: { t: 'Agreement on all 200: 82.5%' }, 5: { t: 'Agreement after re-labelling: higher', c: 'ok' } }));
    els.push(el('sc-find', live('sc-anst'), { 0: { x: 40, y: 280, t: '' }, 3: { t: 'Most disagreements: billing questions about bugs', c: 'warn' } }));
    els.push(el('sc-card', card({ w: 420, title: 'Labelling guide', sub: '+ 3 examples of billing questions about bugs' }), { 0: { x: 40, y: 310, o: 0 }, 4: { o: 1, c: 'on' } }));
    els.push(say({ 1: { t: 'Two agents label the same 200 tickets.' }, 2: { t: 'Compare the labels.' }, 3: { t: 'Find where they disagree.' }, 4: { t: 'Add three examples to the guide.' }, 5: { t: 'Re-label and measure again.', c: 'ok' } }, 420, 40));
    return [{ steps: 5, els }];
  },
});

function fitCase(leak) {
  const els = [], m = 50, s = 10, mt = 65, st = 8;
  els.push(stat('sc-frame', box({ w: 400, h: 150, title: 'Training data', lines: ['incomes (thousands): 40, 50, 60, …'] }), 40, 90));
  els.push(stat('sc-frame', box({ w: 400, h: 150, title: leak ? 'Test data' : 'Validation, test and production data', lines: ['a new value: 70'] }), 500, 90));
  els.push(el('sc-fit', live('sc-anst'), { 0: { x: 56, y: 170, t: '' }, 1: { t: `Scaler learns: average ${m}, spread ${s}`, c: 'ok' } }));
  els.push(el('sc-train', live('sc-anst'), { 0: { x: 56, y: 200, t: '' }, 2: { t: 'Model trained on the scaled training data' } }));
  els.push(el('sc-apply', live('sc-anst'), { 0: { x: 516, y: 170, t: '' }, 3: leak ? { t: `Scaler fitted again here: average ${mt}, spread ${st}`, c: 'bad' } : { t: `Same settings: (70 − ${m}) ÷ ${s} = ${(70 - m) / s}`, c: 'ok' } }));
  els.push(el('sc-res', live('sc-anst'), { 0: { x: 516, y: 200, t: '' }, 4: leak ? { t: `70 becomes (70 − ${mt}) ÷ ${st} ≈ ${((70 - mt) / st).toFixed(2)}: the model sees different numbers`, c: 'bad' } : { t: 'Production uses the very same fitted pipeline', c: 'ok' } }));
  els.push(say(leak
    ? { 1: { t: 'Fit on the training data only.' }, 2: { t: 'Train the model.' }, 3: { t: 'Fitting again on the test data leaks its statistics.', c: 'bad' }, 4: { t: 'The same income now means something else to the model.', c: 'bad' } }
    : { 1: { t: 'The pipeline learns its settings from the training data only.' }, 2: { t: 'The model is trained on the transformed training data.' }, 3: { t: 'Other data is transformed with the same settings, unchanged.' }, 4: { t: 'Fit once, apply everywhere.', c: 'ok' } }, 330, 40));
  return { steps: 4, els };
}
export const fitOnce = S({ backdrop: backdrop(), scenarios: () => [fitCase(false), fitCase(true)] });

// ======================= Part 3 =======================

export const bfs = S({
  backdrop: backdrop([[600, 80, 'Queue (oldest first)']]),
  scenarios: () => {
    const M = ['S..#.', '.#...', '...#.', '#.#..', '....G'], C = 70, X0 = 60, Y0 = 80;
    const dist = {}, prev = {}, q = [[0, 0]]; dist['0,0'] = 0;
    while (q.length) { const [r, c] = q.shift(); for (const [dr, dc] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const nr = r + dr, nc = c + dc; if (nr < 0 || nc < 0 || nr > 4 || nc > 4 || M[nr][nc] === '#' || dist[`${nr},${nc}`] != null) continue; dist[`${nr},${nc}`] = dist[`${r},${c}`] + 1; prev[`${nr},${nc}`] = `${r},${c}`; q.push([nr, nc]); } }
    const goalD = dist['4,4'], path = []; for (let p = '4,4'; p; p = prev[p]) path.push(p);
    const ring = (d) => Math.min(6, Math.ceil(d / 2) + 1);
    const els = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
      const v = M[r][c], key = `${r},${c}`, d = dist[key];
      const fr = { 0: { x: X0 + c * C, y: Y0 + r * C, o: 1 } };
      if (v === '#') { els.push(stat('sc-cell', `<rect class="sc-gcell wall" x="0" y="0" width="${C - 4}" height="${C - 4}" rx="6"/>`, X0 + c * C, Y0 + r * C)); continue; }
      if (d != null) { fr[ring(d)] = { c: 'on' }; if (path.includes(key)) fr[7] = { c: 'good' }; }
      els.push(el('sc-cell', `<rect class="sc-gcell" x="0" y="0" width="${C - 4}" height="${C - 4}" rx="6"/><text class="sc-small sc-t" x="${(C - 4) / 2}" y="40" text-anchor="middle"></text>`, { ...fr, 0: { ...fr[0], t: v === 'S' ? 'start' : v === 'G' ? 'goal' : '' }, ...(d != null && v === '.' ? { [ring(d)]: { ...(fr[ring(d)] || {}), t: String(d) } } : {}) }));
    }
    els.push(el('sc-q', live('sc-anst'), { 0: { x: 600, y: 110, t: '' }, 1: { t: 'start' }, 2: { t: 'places 1 and 2 steps away' }, 3: { t: 'places 3 and 4 steps away' }, 4: { t: 'places 5 and 6 steps away' }, 5: { t: 'places 7 and 8 steps away' }, 6: { t: 'the goal comes out of the queue' }, 7: { t: `shortest route: ${goalD} steps`, c: 'ok' } }));
    els.push(say({ 1: { t: 'The start goes into the queue.' }, 2: { t: 'Take the oldest place; add its unvisited neighbours to the back.' }, 3: { t: 'The search spreads one ring at a time.' }, 6: { t: 'Stop when the goal comes out of the queue.' }, 7: { t: 'Breadth-first search found the shortest route.', c: 'ok' } }, 490, 40));
    return [{ steps: 7, els }];
  },
});

export const backtrack = S({
  backdrop: backdrop([[40, 80, 'Colour four regions; neighbours must differ']]),
  scenarios: () => {
    const R = { A: [80, 110, 180, 140], B: [270, 110, 180, 140], C: [80, 260, 180, 140], D: [270, 260, 180, 140] };
    const tries = [['A', 'red', 1], ['B', 'red', 2, true], ['B', 'green', 3], ['C', 'red', 4, true], ['C', 'green', 5, true], ['C', 'blue', 6], ['D', 'red', 7]];
    const els = [];
    Object.entries(R).forEach(([n, [x, y, w, h]]) => {
      const fr = { 0: { x, y, o: 1, c: null } };
      tries.filter((t) => t[0] === n).forEach(([, col, k, bad]) => { fr[k] = { c: `fill-${col}${bad ? ' bad' : ''}` }; if (bad) fr[k + 1] = { c: null }; });
      els.push(el('sc-reg', `<rect class="sc-regbox" x="0" y="0" width="${w}" height="${h}" rx="10"/><text class="sc-big" x="16" y="34">${n}</text>`, fr));
    });
    els.push(stat('sc-lbl', text(0, 0, 'sc-small', 'Neighbours: A–B, A–C, B–C, B–D, C–D'), 80, 430));
    const log = ['A = red', 'B = red: clashes with A, undo', 'B = green', 'C = red: clashes with A, undo', 'C = green: clashes with B, undo', 'C = blue', 'D = red: done'];
    log.forEach((t, i) => els.push(el('sc-hist', text(0, 0, 'sc-small', `${i + 1}. ${t}`), { 0: { x: 520, y: 120 + i * 30, o: 0 }, [i + 1]: { o: 1 } })));
    els.push(say({ 2: { t: 'A broken rule: undo and try the next value.', c: 'warn' }, 5: { t: 'Dead ends are dropped early.', c: 'warn' }, 7: { t: 'Every region has a colour: a solution.', c: 'ok' } }, 470, 520));
    return [{ steps: 7, els }];
  },
});

// ml-learning: a line learns to fit points (good learning rate and too big)
function fitLine(big) {
  const pts = [[1, 2.2], [2, 2.9], [3, 4.1], [4, 4.8], [5, 6.1], [6, 6.9]];
  const X0 = 70, Y0 = 80, PW = 480, PH = 320, X = scale(0, 7, X0, X0 + PW), Y = scale(0, 8, Y0 + PH, Y0);
  const els = [stat('sc-axes', axes(PW, PH, 'size', 'price'), X0, Y0)];
  pts.forEach(([a, b]) => els.push(stat('sc-pt', dot(6), X(a), Y(b))));
  const lossOf = (w) => mean(pts.map(([a, b]) => (w * a - b) ** 2));
  const grad = (w) => mean(pts.map(([a, b]) => 2 * (w * a - b) * a));
  const lr = big ? 0.07 : 0.02, ws = [0.3];
  for (let i = 0; i < 4; i++) ws.push(ws[ws.length - 1] - lr * grad(ws[ws.length - 1]));
  ws.forEach((w, i) => els.push(el('sc-fitline', `<line class="sc-curve" x1="${X(0)}" y1="${Y(0)}" x2="${X(7)}" y2="${Y(Math.max(-1, Math.min(9, 7 * w)))}"/>`, { 0: { x: 0, y: 0, o: i === 0 ? 1 : 0 }, [i + 1]: { o: 1, c: big && i > 0 ? 'bad' : null }, [i + 2]: { o: 0.15, c: 'dim' } })));
  const k = {}; ws.forEach((w, i) => (k[i + 1] = { t: `step ${i}: slope ${w.toFixed(2)}, loss ${lossOf(w).toFixed(2)}`, c: big && i > 1 ? 'bad' : i === 4 && !big ? 'ok' : null }));
  els.push(el('sc-loss', live('sc-anst'), { 0: { x: 600, y: 130, t: '' }, ...k }));
  els.push(stat('sc-lbl', text(0, 0, 'sc-small', `learning rate ${lr}`), 600, 100));
  els.push(say(big
    ? { 1: { t: 'Start with a guess for the slope.' }, 2: { t: 'The step is too big: the line jumps past the best slope.', c: 'warn' }, 4: { t: 'Each step overshoots further; the loss grows.', c: 'bad' }, 5: { t: 'Lower the learning rate.', c: 'bad' } }
    : { 1: { t: 'Start with a guess for the slope.' }, 2: { t: 'Measure the loss and turn the knob a little downhill.' }, 4: { t: 'Each step lowers the loss.' }, 5: { t: 'The line now fits the points.', c: 'ok' } }, 460, 600));
  return { steps: 5, els };
}
export const trainLoop = S({ backdrop: backdrop(), scenarios: () => [fitLine(false), fitLine(true)] });

// ml-regression: a baseline against a straight line, measured on test points
export const regression = S({
  backdrop: backdrop(),
  scenarios: () => {
    const train = [[1, 3], [2, 4], [3, 6], [5, 8], [6, 10]], test = [[4, 7], [7, 11]];
    const X0 = 70, Y0 = 80, PW = 460, PH = 320, X = scale(0, 8, X0, X0 + PW), Y = scale(0, 12, Y0 + PH, Y0);
    const els = [stat('sc-axes', axes(PW, PH, 'outside temperature', 'kWh per day'), X0, Y0)];
    train.forEach(([a, b]) => els.push(el('sc-pt', dot(6), { 0: { x: X(a), y: Y(b), c: 'c0' } })));
    test.forEach(([a, b]) => els.push(el('sc-pt', dot(7), { 0: { x: X(a), y: Y(b), o: 0.3 }, 1: { o: 1, c: 'c1' } })));
    const avg = mean(train.map((p) => p[1]));
    const n = train.length, sx = train.reduce((s, p) => s + p[0], 0), sy = train.reduce((s, p) => s + p[1], 0), sxy = train.reduce((s, p) => s + p[0] * p[1], 0), sxx = train.reduce((s, p) => s + p[0] * p[0], 0);
    const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx), icpt = (sy - slope * sx) / n;
    const maeBase = mean(test.map(([, b]) => Math.abs(b - avg))), maeLin = mean(test.map(([a, b]) => Math.abs(b - (slope * a + icpt))));
    els.push(el('sc-base', `<line class="sc-curve dim" x1="${X(0)}" y1="${Y(avg)}" x2="${X(8)}" y2="${Y(avg)}"/>`, { 0: { x: 0, y: 0, o: 0 }, 2: { o: 1 } }));
    els.push(el('sc-lin', `<line class="sc-curve" x1="${X(0)}" y1="${Y(icpt)}" x2="${X(8)}" y2="${Y(slope * 8 + icpt)}"/>`, { 0: { x: 0, y: 0, o: 0 }, 3: { o: 1 } }));
    els.push(el('sc-m1', live('sc-anst'), { 0: { x: 600, y: 130, t: '' }, 2: { t: `Baseline: always ${avg.toFixed(1)} kWh` }, 4: { t: `Baseline error on test: ${maeBase.toFixed(2)} kWh` } }));
    els.push(el('sc-m2', live('sc-anst'), { 0: { x: 600, y: 170, t: '' }, 3: { t: `Line: ${slope.toFixed(2)} × x + ${icpt.toFixed(2)}` }, 4: { t: `Line error on test: ${maeLin.toFixed(2)} kWh`, c: 'ok' } }));
    els.push(el('sc-pick', live('sc-big'), { 0: { x: 600, y: 230, t: '' }, 5: { t: 'Pick the line', c: 'ok' } }));
    els.push(say({ 1: { t: 'Split: orange points are kept back as the test set.' }, 2: { t: 'Baseline: always predict the training average.' }, 3: { t: 'Train a straight line on the training points.' }, 4: { t: 'Mean absolute error on the test points.' }, 5: { t: 'The simplest model that is clearly best.', c: 'ok' } }, 460, 600));
    return [{ steps: 5, els }];
  },
});

// ml-classification: moving the threshold trades caught spam for false alarms
function thrCase(t2) {
  const probs = [[0.05, 0], [0.15, 0], [0.3, 0], [0.45, 1], [0.55, 0], [0.62, 1], [0.7, 1], [0.78, 0], [0.85, 1], [0.95, 1]];
  const X = scale(0, 1, 80, 800), els = [stat('sc-axis-l', `<line class="sc-axis" x1="0" y1="0" x2="720" y2="0"/>${[0, 0.5, 1].map((v) => text(X(v) - 80, 22, 'sc-small', String(v), 'middle')).join('')}`, 80, 240)];
  probs.forEach(([p, spam], i) => els.push(el('sc-pt', dot(9), { 0: { x: X(p), y: 220 - (i % 2) * 24, o: 0 }, 1: { o: 1, c: spam ? 'bad' : 'c0' } })));
  const count = (t) => ({ caught: probs.filter(([p, s]) => s && p >= t).length, alarms: probs.filter(([p, s]) => !s && p >= t).length });
  const a = count(0.5), b = count(t2);
  els.push(el('sc-thr', `<line class="sc-thr-l" x1="0" y1="-80" x2="0" y2="20"/><text class="sc-thr-t sc-t" x="4" y="-86"></text>`, { 0: { x: X(0.5), y: 240, o: 0, t: '' }, 2: { o: 1, t: 'threshold 0.5' }, 4: { x: X(t2), t: `threshold ${t2}` } }));
  els.push(el('sc-c', live('sc-anst'), { 0: { x: 80, y: 320, t: '' }, 3: { t: `Spam caught: ${a.caught} of 5 · good emails flagged: ${a.alarms}` }, 4: { t: `Spam caught: ${b.caught} of 5 · good emails flagged: ${b.alarms}`, c: 'warn' } }));
  els.push(stat('sc-key', text(0, 0, 'sc-small', 'red: really spam · blue: really a good email · position: the model\'s spam probability'), 80, 120));
  els.push(say({ 1: { t: 'The classifier gives every email a probability of spam.' }, 2: { t: 'Emails at or above the threshold are marked spam.' }, 3: { t: 'At 0.5 some good emails are caught too.' }, 4: { t: t2 > 0.5 ? 'A higher threshold: fewer false alarms, but more spam gets through.' : 'A lower threshold: more spam caught, more false alarms.', c: 'warn' } }, 420, 80));
  return { steps: 4, els };
}
export const threshold = S({ backdrop: backdrop(), scenarios: () => [thrCase(0.8), thrCase(0.4)] });

// ml-algorithms: bagging
export const bagging = S({
  backdrop: backdrop([[40, 80, 'Training rows'], [40, 200, 'Random re-samples (rows can repeat)'], [600, 200, 'Each model\'s answer for a new case']]),
  scenarios: () => {
    const els = [], rows = [1, 2, 3, 4, 5, 6];
    rows.forEach((r, i) => els.push(stat('sc-chip', chip(`row ${r}`, 70), 40 + i * 80, 96)));
    const samples = [[1, 1, 3, 4, 6, 6], [2, 3, 3, 5, 5, 6], [1, 2, 4, 4, 5, 6]];
    const answers = ['yes', 'no', 'yes'];
    samples.forEach((s, j) => {
      s.forEach((r, i) => els.push(el('sc-chip', chip(String(r), 40), { 0: { x: 40 + i * 46, y: 220 + j * 50, o: 0 }, 1: { o: 1 } })));
      els.push(el('sc-card', card({ w: 150, title: `Model ${j + 1}` }), { 0: { x: 360, y: 216 + j * 50, o: 0 }, 2: { o: 1, c: 'on' } }));
      els.push(el('sc-ans', live('sc-anst'), { 0: { x: 600, y: 238 + j * 50, t: '' }, 3: { t: answers[j], c: answers[j] === 'yes' ? 'ok' : 'bad' } }));
    });
    els.push(el('sc-vote', live('sc-big'), { 0: { x: 600, y: 420, t: '' }, 4: { t: 'Vote: yes (2 to 1)', c: 'ok' } }));
    els.push(say({ 1: { t: 'Pick rows at random with replacement, several times.' }, 2: { t: 'Train one model on each sample: each learns slightly different quirks.' }, 3: { t: 'Each model answers; one of them is wrong.' }, 4: { t: 'The vote is still right.', c: 'ok' } }, 480, 40));
    return [{ steps: 4, els }];
  },
});

// ml-bayes: one Kalman filter update, with the numbers
export const kalman = S({
  backdrop: backdrop([[40, 80, 'Where is the robot? (metres along a corridor)']]),
  scenarios: () => {
    const X = scale(0, 20, 60, 900), els = [stat('sc-axis-l', `<line class="sc-axis" x1="0" y1="0" x2="840" y2="0"/>${[0, 5, 10, 15, 20].map((v) => text(X(v) - 60, 22, 'sc-small', String(v), 'middle')).join('')}`, 60, 360)];
    const band = (c, w, cls, label, yy) => `<rect class="${cls}" x="${X(c - w) - X(0)}" y="0" width="${X(c + w) - X(c - w)}" height="26" rx="6"/><line class="sc-axis" x1="${X(c) - X(0)}" y1="-6" x2="${X(c) - X(0)}" y2="32"/><text class="sc-small" x="${X(c + w) - X(0) + 8}" y="18">${esc(label)}</text>`;
    const p = 10, ps = 4, m = 12, ms = 2, g = ps ** 2 / (ps ** 2 + ms ** 2), e = p + g * (m - p), es = Math.sqrt((ps ** 2 * ms ** 2) / (ps ** 2 + ms ** 2));
    els.push(el('sc-b', band(p, ps, 'sc-segw', `estimate ${p} ± ${ps}`), { 0: { x: X(0), y: 140, o: 0 }, 1: { o: 1 }, 4: { o: 0.3 } }));
    els.push(el('sc-b', band(m, ms, 'sc-segc', `measurement ${m} ± ${ms}`), { 0: { x: X(0), y: 200, o: 0 }, 2: { o: 1 }, 4: { o: 0.3 } }));
    els.push(el('sc-b', band(e, es, 'sc-segk', `new estimate ${e.toFixed(1)} ± ${es.toFixed(1)}`), { 0: { x: X(0), y: 270, o: 0 }, 4: { o: 1, c: 'good' } }));
    els.push(el('sc-gain', live('sc-anst'), { 0: { x: 60, y: 420, t: '' }, 3: { t: `Gain = 4² ÷ (4² + 2²) = 16 ÷ 20 = ${g.toFixed(1)}: trust the measurement more` }, 4: { t: `New estimate = 10 + ${g.toFixed(1)} × (12 − 10) = ${e.toFixed(1)}`, c: 'ok' } }));
    els.push(say({ 1: { t: 'Start: we think it is at 10 m, give or take 4 m.' }, 2: { t: 'A sensor says 12 m, give or take 2 m.' }, 3: { t: 'The estimate is vaguer than the sensor, so the gain is big.' }, 4: { t: 'Move towards the measurement; the new estimate is more certain.', c: 'ok' } }, 470, 60));
    return [{ steps: 4, els }];
  },
});

// ml-causal: a confounder (severity) reverses a comparison
export const confounder = S({
  backdrop: backdrop(),
  scenarios: () => {
    const g = { mild: { t: [20, 18], u: [80, 64] }, severe: { t: [80, 40], u: [20, 6] } };
    const pct = (a) => Math.round((a[1] / a[0]) * 100);
    const tAll = [g.mild.t[0] + g.severe.t[0], g.mild.t[1] + g.severe.t[1]], uAll = [g.mild.u[0] + g.severe.u[0], g.mild.u[1] + g.severe.u[1]];
    const els = [];
    els.push(el('sc-card', card({ w: 380, title: 'Hidden factor: how severe the case is', sub: 'severe patients get the treatment more often' }), { 0: { x: 40, y: 90, o: 0 }, 1: { o: 1, c: 'warn' } }));
    els.push(el('sc-n', live('sc-anst'), { 0: { x: 40, y: 180, t: '' }, 2: { t: `Treated: ${g.mild.t[0]} mild, ${g.severe.t[0]} severe · Untreated: ${g.mild.u[0]} mild, ${g.severe.u[0]} severe` } }));
    els.push(barRow('Treated, overall', 40, 230, 420, { 3: { s: pct(tAll) / 100, t: `${pct(tAll)}% recover`, c: 'bad' } }, 170));
    els.push(barRow('Untreated, overall', 40, 260, 420, { 3: { s: pct(uAll) / 100, t: `${pct(uAll)}% recover` } }, 170));
    els.push(barRow('Mild: treated', 40, 320, 420, { 4: { s: pct(g.mild.t) / 100, t: `${pct(g.mild.t)}%`, c: 'ok' } }, 170));
    els.push(barRow('Mild: untreated', 40, 350, 420, { 4: { s: pct(g.mild.u) / 100, t: `${pct(g.mild.u)}%` } }, 170));
    els.push(barRow('Severe: treated', 40, 390, 420, { 4: { s: pct(g.severe.t) / 100, t: `${pct(g.severe.t)}%`, c: 'ok' } }, 170));
    els.push(barRow('Severe: untreated', 40, 420, 420, { 4: { s: pct(g.severe.u) / 100, t: `${pct(g.severe.u)}%` } }, 170));
    els.push(say({ 1: { t: 'Severity affects who gets treated and who recovers.' }, 2: { t: 'So the treated group holds far more severe cases.' }, 3: { t: 'Overall the treatment looks harmful.', c: 'bad' }, 4: { t: 'Compared within each severity group, it helps in both.', c: 'ok' } }, 480, 40));
    return [{ steps: 4, els }];
  },
});

// ml-clustering: DBSCAN grows a cluster through core points
export const dbscan = S({
  backdrop: backdrop([[40, 80, 'Radius 60; a core point needs 3 neighbours']]),
  scenarios: () => {
    const P = [[150, 200], [190, 170], [200, 230], [240, 200], [280, 240], [320, 210], [360, 250], [600, 160], [640, 330], [180, 400]];
    const R = 60, minN = 3, near = (i) => P.map((_, j) => j).filter((j) => j !== i && Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) <= R);
    const core = P.map((_, i) => near(i).length >= minN);
    const order = [0], seen = new Set([0]); const wave = { 0: 2 };
    for (let k = 0; k < order.length; k++) { const i = order[k]; if (!core[i]) continue; for (const j of near(i)) if (!seen.has(j)) { seen.add(j); order.push(j); wave[j] = Math.min(4, wave[i] + 1); } }
    const els = [];
    els.push(el('sc-rad', `<circle class="sc-ring" cx="0" cy="0" r="${R}"/>`, { 0: { x: P[0][0], y: P[0][1], o: 0 }, 1: { o: 1 }, 3: { o: 0 } }));
    P.forEach(([x, y], i) => { const fr = { 0: { x, y, o: 1, c: null } }; if (seen.has(i)) fr[wave[i]] = { c: core[i] ? 'c0 hot' : 'c0' }; else fr[5] = { c: 'bad' }; els.push(el('sc-pt', dot(9), fr)); });
    const nCl = [...seen].length, noise = P.length - nCl;
    els.push(el('sc-c', live('sc-anst'), { 0: { x: 560, y: 420, t: '' }, 1: { t: `This point has ${near(0).length} neighbours: a core point` }, 4: { t: `The cluster has ${nCl} points` }, 5: { t: `${noise} points are left as noise`, c: 'warn' } }));
    els.push(say({ 1: { t: 'Count the neighbours inside the radius.' }, 2: { t: 'Start a cluster from the core point; its neighbours join.' }, 3: { t: 'Keep spreading through core points.' }, 4: { t: 'The cluster stops at the edge of the crowd.' }, 5: { t: 'Points that were never reached are noise.', c: 'warn' } }, 470, 40));
    return [{ steps: 5, els }];
  },
});

// ml-evaluation: five-fold cross-validation
export const crossVal = S({
  backdrop: backdrop([[40, 80, 'The data, in five parts']]),
  scenarios: () => {
    const scores = [0.81, 0.84, 0.79, 0.83, 0.82], els = [];
    for (let r = 0; r < 5; r++) for (let f = 0; f < 5; f++) els.push(el('sc-fold', `<rect class="sc-segw" x="0" y="0" width="100" height="30" rx="5"/>`, { 0: { x: 40 + f * 106, y: 100 + r * 44, o: r === 0 ? 1 : 0 }, [r + 1]: { o: 1, c: f === r ? 'held' : null } }));
    scores.forEach((s, r) => els.push(el('sc-s', live('sc-anst'), { 0: { x: 590, y: 120 + r * 44, t: '' }, [r + 1]: { t: `round ${r + 1}: held-out part ${r + 1}, score ${f2(s)}` } })));
    const m = mean(scores), lo = Math.min(...scores), hi = Math.max(...scores);
    els.push(el('sc-avg', live('sc-big'), { 0: { x: 40, y: 360, t: '' }, 6: { t: `Average ${m.toFixed(3)} ≈ ${f2(m)}, ranging from ${f2(lo)} to ${f2(hi)}`, c: 'ok' } }));
    els.push(say({ 1: { t: 'Hold out one part; train on the other four; test on the held-out part.' }, 2: { t: 'A different part is held out each round.' }, 5: { t: 'Every row has been tested exactly once.' }, 6: { t: 'Report the average and the spread, not one lucky split.', c: 'ok' } }, 430, 40));
    return [{ steps: 6, els }];
  },
});

// ml-generalisation: reading training and test error
function errCase(tr, te, verdict, fix, tone) {
  const els = [];
  els.push(barRow('Training error', 40, 140, 500, { 1: { s: tr / 40, t: `${tr}%` } }, 150));
  els.push(barRow('Test error', 40, 180, 500, { 2: { s: te / 40, t: `${te}%`, c: tone === 'ok' ? null : 'warn' } }, 150));
  els.push(el('sc-v', live('sc-big'), { 0: { x: 40, y: 270, t: '' }, 3: { t: verdict, c: tone } }));
  els.push(el('sc-f', live('sc-anst'), { 0: { x: 40, y: 310, t: '' }, 3: { t: fix } }));
  els.push(say({ 1: { t: 'Look at the training error first: is it already high?' }, 2: { t: 'Then the test error: is it much higher than training?' } }, 430, 40));
  return { steps: 3, els };
}
export const twoErrors = S({ backdrop: backdrop(), scenarios: () => [errCase(8, 10, 'A good fit', 'Both low and close: keep it', 'ok'), errCase(30, 32, 'Underfitting: high bias', 'High both: try a more flexible model or better features', 'warn'), errCase(2, 25, 'Overfitting: high variance', 'Big gap: a simpler model or more data', 'bad')] });

// ml-improve: tune with cross-validation, touch the test set once
function tuneCase(peek) {
  const els = [], set = [['depth 2', 0.78, 0.79], ['depth 4', 0.83, 0.80], ['depth 8', 0.80, 0.84]];
  set.forEach(([n, cv, te], i) => {
    els.push(el('sc-card', card({ w: 200, title: n, right: '' }), { 0: { x: 40, y: 100 + i * 56, o: 1 }, 2: (peek ? i === 2 : i === 1) ? { c: 'good' } : {} }));
    els.push(el('sc-sc', live('sc-anst'), { 0: { x: 260, y: 122 + i * 56, t: '' }, 1: { t: peek ? `test score ${f2(te)}` : `cross-validation ${f2(cv)}`, c: peek ? 'warn' : null } }));
  });
  els.push(el('sc-test', box({ w: 300, h: 110, title: 'Test set', lines: [peek ? 'used three times to choose' : 'set aside, not used for tuning'] }), { 0: { x: 560, y: 100, o: 1, c: peek ? 'dimbox' : null } }));
  els.push(el('sc-final', live('sc-big'), { 0: { x: 560, y: 260, t: '' }, 3: peek ? { t: 'Reported: 0.84, too optimistic', c: 'bad' } : { t: 'Final honest score: 0.82', c: 'ok' } }));
  els.push(say(peek
    ? { 1: { t: 'Each setting is checked on the test set.', c: 'warn' }, 2: { t: 'The best test score wins: depth 8.', c: 'warn' }, 3: { t: 'The test set helped choose, so its score is no longer honest.', c: 'bad' } }
    : { 1: { t: 'Compare settings with cross-validation on the training data.' }, 2: { t: 'Depth 4 is best; retrain it on all the training data.' }, 3: { t: 'Evaluate once on the test set.', c: 'ok' } }, 400, 40));
  return { steps: 3, els };
}
export const tuneTest = S({ backdrop: backdrop(), scenarios: () => [tuneCase(false), tuneCase(true)] });

// ml-linear-deeper: the normal equation on three points
export const normalEq = S({
  backdrop: backdrop(),
  scenarios: () => {
    const pts = [[1, 3], [2, 5], [3, 7]], n = 3, sx = 6, sxx = 14, sy = 15, sxy = 34;
    const det = sxx * n - sx * sx, slope = (n * sxy - sx * sy) / det, icpt = (sxx * sy - sx * sxy) / det;
    const els = [];
    els.push(el('sc-tab', box({ w: 260, h: 150, title: 'Table X (with a column of ones) and y', lines: ['x   one   y', ...pts.map(([a, b]) => `${a}     1     ${b}`)] }), { 0: { x: 40, y: 90, o: 0 }, 1: { o: 1 } }));
    els.push(el('sc-xtx', box({ w: 260, h: 150, title: 'XtX and Xty', lines: [`XtX: [${sxx}  ${sx}] [${sx}  ${n}]`, `Xty: [${sxy}  ${sy}]`, 'sums of products of the columns'] }), { 0: { x: 340, y: 90, o: 0 }, 2: { o: 1, c: 'on' } }));
    els.push(el('sc-w', box({ w: 260, h: 150, title: 'Solve for w', lines: [`slope ${slope}, intercept ${icpt}`, `check: ${sxx}×${slope} + ${sx}×${icpt} = ${sxx * slope + sx * icpt}`, `check: ${sx}×${slope} + ${n}×${icpt} = ${sx * slope + n * icpt}`] }), { 0: { x: 640, y: 90, o: 0 }, 3: { o: 1, c: 'good' } }));
    els.push(el('sc-p', live('sc-big'), { 0: { x: 40, y: 330, t: '' }, 4: { t: `Predict x = 4: ${slope} × 4 + ${icpt} = ${slope * 4 + icpt}`, c: 'ok' } }));
    els.push(say({ 1: { t: 'Put the features in a table and add a column of ones for the intercept.' }, 2: { t: 'Build two small tables from X and the answers.' }, 3: { t: 'Solve: both checks give back Xty, so slope 2 and intercept 1 are right.' }, 4: { t: 'Use w to predict.', c: 'ok' } }, 430, 40));
    return [{ steps: 4, els }];
  },
});

// ml-model-compare: paired differences
export const pairedCompare = S({
  backdrop: backdrop([[40, 80, 'Scores on the same six cases']]),
  scenarios: () => {
    const A = [0.80, 0.75, 0.90, 0.70, 0.85, 0.78], B = [0.78, 0.74, 0.86, 0.71, 0.82, 0.75];
    const d = A.map((v, i) => +(v - B[i]).toFixed(2)), m = mean(d), s = sd(d);
    const els = [];
    A.forEach((v, i) => {
      els.push(el('sc-row', live('sc-anst'), { 0: { x: 40, y: 120 + i * 34, t: `case ${i + 1}:  A ${f2(v)}   B ${f2(B[i])}` }, 1: {} }));
      els.push(el('sc-d', live('sc-anst'), { 0: { x: 330, y: 120 + i * 34, t: '' }, 2: { t: `difference ${d[i] >= 0 ? '+' : ''}${f2(d[i])}`, c: d[i] >= 0 ? 'ok' : 'bad' } }));
    });
    els.push(el('sc-sum', live('sc-anst'), { 0: { x: 580, y: 150, t: '' }, 3: { t: `average difference ${m.toFixed(3)}\nspread (standard deviation) ${s.toFixed(3)}` }, 4: { t: `average difference ${m.toFixed(3)}\nspread (standard deviation) ${s.toFixed(3)}\nA wins on 5 of 6 cases; test whether\nthe gap is bigger than chance`, c: 'ok' } }));
    els.push(say({ 1: { t: 'Score both models on the same cases.' }, 2: { t: 'Subtract case by case.' }, 3: { t: 'Average the differences and measure their spread.' }, 4: { t: 'Compare the average with its spread before declaring a winner.', c: 'ok' } }, 430, 40));
    return [{ steps: 4, els }];
  },
});

// ml-patterns: a kernel density estimate, and a rare point
export const kde = S({
  backdrop: backdrop([[40, 80, 'Transaction amounts']]),
  scenarios: () => {
    const data = [20, 24, 26, 30, 31, 35], bw = 4, rare = 70;
    const X = scale(0, 80, 60, 900), Y = scale(0, 0.12, 400, 120);
    const k = (x, c) => Math.exp(-0.5 * ((x - c) / bw) ** 2) / (bw * Math.sqrt(2 * Math.PI));
    const xs = Array.from({ length: 81 }, (_, i) => i);
    const els = [stat('sc-axis-l', `<line class="sc-axis" x1="0" y1="0" x2="840" y2="0"/>${[0, 20, 40, 60, 80].map((v) => text(X(v) - 60, 22, 'sc-small', String(v), 'middle')).join('')}`, 60, 400)];
    data.forEach((c) => els.push(el('sc-pt', dot(6), { 0: { x: X(c), y: 400, o: 1, c: 'c0' } })));
    data.forEach((c, i) => els.push(el('sc-bump', poly(xs.filter((x) => Math.abs(x - c) < 14).map((x) => [X(x), Y(k(x, c) / data.length)]), 'sc-curve dim'), { 0: { x: 0, y: 0, o: 0 }, 1: { o: 1 }, 2: { o: 0.25 } })));
    const dens = (x) => data.reduce((s, c) => s + k(x, c), 0) / data.length;
    els.push(el('sc-sum', poly(xs.map((x) => [X(x), Y(dens(x))])), { 0: { x: 0, y: 0, o: 0 }, 2: { o: 1 } }));
    els.push(el('sc-pt', dot(8), { 0: { x: X(rare), y: 400, o: 0, c: 'bad' }, 3: { o: 1 } }));
    els.push(el('sc-r', live('sc-anst'), { 0: { x: 600, y: 160, t: '' }, 3: { t: `Height at 30: ${dens(30).toFixed(3)} (crowded)\nHeight at 70: ${dens(rare).toFixed(3)} (rare)`, c: 'warn' } }));
    els.push(say({ 1: { t: 'Put a small bell-shaped bump on every value (bandwidth 4).' }, 2: { t: 'Add the bumps: crowded places pile up.' }, 3: { t: 'A new amount of 70 sits where the height is almost zero: a likely anomaly.', c: 'warn' } }, 470, 40));
    return [{ steps: 3, els }];
  },
});

// ml-recommenders: taste numbers fill the empty cells
export const recommend = S({
  backdrop: backdrop([[40, 80, 'Ratings (empty = not seen)']]),
  scenarios: () => {
    const users = [['Ana', [1.0, 0.2]], ['Ben', [0.9, 0.4]], ['Chen', [0.1, 1.0]]], items = [['Space film', [4.5, 0.5]], ['Robot film', [4.0, 1.0]], ['Love story', [0.5, 4.5]], ['Drama', [1.0, 4.0]]];
    const known = { '0,0': 5, '0,2': 1, '1,0': 4, '1,1': 4, '2,2': 5, '2,3': 4 };
    const pred = (u, i) => users[u][1][0] * items[i][1][0] + users[u][1][1] * items[i][1][1];
    const els = [];
    items.forEach(([n], i) => els.push(stat('sc-h', text(0, 0, 'sc-small', n, 'middle'), 230 + i * 110, 116)));
    users.forEach(([n, f], u) => {
      els.push(stat('sc-h', text(0, 0, 'sc-id', n), 40, 152 + u * 50));
      els.push(el('sc-tn', live('sc-small'), { 0: { x: 90, y: 152 + u * 50, t: '' }, 2: { t: `(${f[0]}, ${f[1]})` } }));
      items.forEach((_, i) => {
        const kv = known[`${u},${i}`];
        els.push(el('sc-qcell', `<rect class="sc-cardbg" x="0" y="0" width="96" height="40" rx="8"/><text class="sc-score sc-t" x="48" y="25" text-anchor="middle"></text>`,
          { 0: { x: 182 + i * 110, y: 128 + u * 50, t: kv != null ? String(kv) : '' }, ...(kv == null ? { 3: { t: pred(u, i).toFixed(1), c: 'on' } } : {}) }));
      });
    });
    els.push(el('sc-top', live('sc-anst'), { 0: { x: 640, y: 360, t: '' }, 4: { t: `For Ben: "Drama" ${pred(1, 3).toFixed(1)} first,\nthen "Love story" ${pred(1, 2).toFixed(1)}`, c: 'ok' } }));
    els.push(say({ 1: { t: 'Most of the table is empty: people see few items.' }, 2: { t: 'Training learns two taste numbers per person and per item (action, romance).' }, 3: { t: 'A predicted score is the two pairs multiplied and added.' }, 4: { t: 'Rank each person\'s unseen items by predicted score.', c: 'ok' } }, 470, 40));
    return [{ steps: 4, els }];
  },
});

// ml-see-data: the neighbour-preservation score for one point
export const neighbourCheck = S({
  backdrop: backdrop([[40, 80, 'Nearest neighbours of point P']]),
  scenarios: () => {
    const orig = ['A', 'B', 'C'], pic = ['A', 'C', 'D'], both = orig.filter((x) => pic.includes(x));
    const els = [];
    els.push(stat('sc-frame', box({ w: 260, h: 170, title: 'In the original data' }), 40, 100));
    els.push(stat('sc-frame', box({ w: 260, h: 170, title: 'In the 2-D picture' }), 340, 100));
    orig.forEach((n, i) => els.push(el('sc-chip', chip(n, 60), { 0: { x: 60 + i * 76, y: 160, o: 0 }, 1: { o: 1 }, 3: both.includes(n) ? { c: 'good' } : {} })));
    pic.forEach((n, i) => els.push(el('sc-chip', chip(n, 60), { 0: { x: 360 + i * 76, y: 160, o: 0 }, 2: { o: 1 }, 3: both.includes(n) ? { c: 'good' } : { c: 'bad' } })));
    els.push(el('sc-s', live('sc-big'), { 0: { x: 40, y: 330, t: '' }, 3: { t: `In both lists: ${both.length} of 3 = ${(both.length / 3).toFixed(2)}`, c: 'warn' } }));
    els.push(say({ 1: { t: 'Find P\'s true nearest neighbours in the original space.' }, 2: { t: 'Find its nearest neighbours in the picture.' }, 3: { t: 'One true neighbour was lost; treat closeness in the picture with care.', c: 'warn' } }, 430, 40));
    return [{ steps: 3, els }];
  },
});

// ml-timeseries: walk-forward validation against a random split
function walkCase(random) {
  const els = [], N = 12;
  for (let m = 0; m < N; m++) els.push(stat('sc-h', text(0, 0, 'sc-small', ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'][m], 'middle'), 80 + m * 64, 100));
  const rounds = random ? [[[0, 2, 3, 5, 6, 8, 10, 11], [1, 4, 7, 9]]] : [[[0, 1, 2, 3, 4, 5, 6, 7, 8], [9]], [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [10]], [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [11]]];
  const maes = [12, 14, 11];
  rounds.forEach(([tr, te], r) => {
    for (let m = 0; m < N; m++) {
      const cls = tr.includes(m) ? 'sc-segw' : te.includes(m) ? 'sc-segc' : 'sc-track';
      els.push(el('sc-mo', `<rect class="${cls}" x="0" y="0" width="58" height="30" rx="5"/>`, { 0: { x: 50 + m * 64, y: 120 + r * 50, o: 0 }, [r + 1]: { o: 1 } }));
    }
    if (!random) els.push(el('sc-mae', live('sc-anst'), { 0: { x: 50, y: 300 + r * 28, t: '' }, [r + 1]: { t: `cut-off end of ${['September', 'October', 'November'][r]}: forecast error (MAE) ${maes[r]} units` } }));
  });
  els.push(stat('sc-key', text(0, 0, 'sc-small', 'blue: training months · orange: months forecast'), 50, 280));
  if (random) els.push(el('sc-bad', live('sc-anst'), { 0: { x: 50, y: 300, t: '' }, 2: { t: 'February is "forecast" after training on March to December: the model saw the future', c: 'bad' } }));
  else els.push(el('sc-avg', live('sc-big'), { 0: { x: 50, y: 410, t: '' }, 4: { t: `Average MAE ${(mean(maes)).toFixed(1)}, next to the baselines`, c: 'ok' } }));
  els.push(say(random ? { 1: { t: 'A random split mixes past and future months.', c: 'warn' }, 2: { t: 'The score is too good to be true.', c: 'bad' } } : { 1: { t: 'Train only on data before the cut-off; forecast the next month.' }, 2: { t: 'Move the cut-off later and repeat.' }, 3: { t: 'Each forecast is checked against what really happened.' }, 4: { t: 'Average the errors over the rounds.', c: 'ok' } }, 470, 50));
  return { steps: random ? 2 : 4, els };
}
export const walkForward = S({ backdrop: backdrop(), scenarios: () => [walkCase(false), walkCase(true)] });

// ml-trees-more: AdaBoost re-weights its mistakes (weights computed)
export const adaboost = S({
  backdrop: backdrop([[40, 80, 'Six examples on a line: + and −']]),
  scenarios: () => {
    const xs = [1, 2, 3, 4, 5, 6], ys = [1, 1, -1, 1, -1, -1], X = (v) => 60 + v * 110;
    let w = xs.map(() => 1 / 6);
    const rule1 = (x) => (x <= 2.5 ? 1 : -1), mis1 = xs.map((x, i) => rule1(x) !== ys[i]);
    const e1 = w.reduce((s, v, i) => s + (mis1[i] ? v : 0), 0), a1 = 0.5 * Math.log((1 - e1) / e1);
    let w2 = w.map((v, i) => v * Math.exp(mis1[i] ? a1 : -a1)); const z = w2.reduce((s, v) => s + v, 0); w2 = w2.map((v) => v / z);
    const els = [];
    xs.forEach((x, i) => {
      els.push(el('sc-pt', dot(13, ys[i] > 0 ? '+' : '−'), { 0: { x: X(x), y: 200, c: ys[i] > 0 ? 'c0' : 'c1' }, 3: mis1[i] ? { c: (ys[i] > 0 ? 'c0' : 'c1') + ' hot' } : {} }));
      els.push(el('sc-w', live('sc-small', 'middle'), { 0: { x: X(x), y: 240, t: `w ${f2(w[i])}` }, 3: { t: `w ${f2(w2[i])}`, c: mis1[i] ? 'warn' : null } }));
    });
    els.push(el('sc-rule', `<line class="sc-thr-l" x1="0" y1="-50" x2="0" y2="70"/><text class="sc-thr-t" x="6" y="-56">rule 1: + if x ≤ 2.5</text>`, { 0: { x: X(2.5), y: 200, o: 0 }, 1: { o: 1 } }));
    els.push(el('sc-e', live('sc-anst'), { 0: { x: 60, y: 320, t: '' }, 1: { t: `Rule 1 gets ${mis1.filter(Boolean).length} of 6 wrong: weighted error ${f2(e1)}` }, 2: { t: `Vote size ½ × ln((1 − ${f2(e1)}) ÷ ${f2(e1)}) ≈ ${f2(a1)}` }, 3: { t: 'Its mistake now carries half of all the weight', c: 'warn' }, 4: { t: 'Rule 2 must get that example right; the votes are added', c: 'ok' } }));
    els.push(say({ 1: { t: 'Find the simple rule with the smallest weighted error.' }, 2: { t: 'Accurate rules get big votes.' }, 3: { t: 'Raise the weights of its mistakes.', c: 'warn' }, 4: { t: 'Add the rule to the team and repeat.', c: 'ok' } }, 430, 60));
    return [{ steps: 4, els }];
  },
});

// ml-unsupervised: k-means, computed round by round
export const kmeans = S({
  backdrop: backdrop([[40, 80, 'Customers: spending against visits']]) + `<rect class="sc-box" x="30" y="90" width="620" height="380" rx="10"/>`,
  scenarios: () => {
    const P = [[100, 150], [140, 190], [120, 230], [170, 160], [420, 160], [460, 200], [500, 150], [470, 240], [300, 400], [340, 380], [270, 420], [330, 440]];
    let C = [[160, 400], [200, 180], [560, 300]];
    const frames = [];
    for (let round = 0; round < 3; round++) {
      const lab = P.map((p) => { let b = 0, bd = 1e9; C.forEach((c, j) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); if (d < bd) { bd = d; b = j; } }); return b; });
      const next = C.map((c, j) => { const mine = P.filter((_, i) => lab[i] === j); return mine.length ? [mean(mine.map((p) => p[0])), mean(mine.map((p) => p[1]))] : c; });
      frames.push({ lab, C: C.map((c) => [...c]), next }); C = next;
    }
    const els = [];
    P.forEach((p, i) => { const fr = { 0: { x: p[0], y: p[1], c: null } }; frames.forEach((f, r) => (fr[2 + r * 2] = { c: `c${f.lab[i]}` })); els.push(el('sc-pt', dot(9), fr)); });
    [0, 1, 2].forEach((j) => { const fr = { 0: { x: frames[0].C[j][0], y: frames[0].C[j][1], o: 0, c: `c${j}` }, 1: { o: 1 } }; frames.forEach((f, r) => (fr[3 + r * 2] = { x: Math.round(f.next[j][0]), y: Math.round(f.next[j][1]) })); els.push(el('sc-centre', cross(12), fr)); });
    const moved = frames.map((f) => Math.max(...f.next.map((c, j) => Math.hypot(c[0] - f.C[j][0], c[1] - f.C[j][1]))));
    els.push(el('sc-r', live('sc-anst'), { 0: { x: 680, y: 130, t: '' }, 1: { t: 'k = 3 centres, placed at random' }, 2: { t: 'Round 1: each customer joins\nthe nearest centre' }, 3: { t: `Centres move to the middle\n(largest move ${Math.round(moved[0])} px)` }, 5: { t: `Round 2: largest move ${Math.round(moved[1])} px` }, 7: { t: `Round 3: largest move ${Math.round(moved[2])} px:\nthe centres have stopped`, c: 'ok' } }));
    els.push(say({ 1: { t: 'Pick k centres.' }, 2: { t: 'Assign each item to its nearest centre.' }, 3: { t: 'Move each centre to the middle of its items.' }, 4: { t: 'Assign again with the new centres.' }, 6: { t: 'Repeat.' }, 7: { t: 'Stop when the centres no longer move.', c: 'ok' } }, 500, 40));
    return [{ steps: 7, els }];
  },
});
