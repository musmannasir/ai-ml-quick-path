// Scene animation for lessons/app-rag, "The answering path in order". The objects themselves move: document chunks are filtered by access,
// scored, re-sorted past a threshold line, their ids fly into the prompt, the answer is written and its citation is checked.
// All chunks, scores and the threshold are made up for the example (the lesson's note says so).
//
// A scene module exports scenarios(): an array of { steps, els }, where every element gives one state per step plus the starting state
// (index 0 = before step 1). State keys: x, y (move), o (opacity), s (bar length 0-1), c (extra class), t (text; "\n" starts a new line),
// type (write the text letter by letter).

const CHUNKS = [
  { id: 'leave-policy#1', text: 'Full-time staff: 25 days of paid leave' },
  { id: 'leave-policy#2', text: 'Part-time staff: leave in proportion' },
  { id: 'leave-policy#3', text: 'Carry over up to 5 unused days' },
  { id: 'expenses#1', text: 'Submit travel claims within 30 days' },
  { id: 'salary-bands#1', text: 'Pay ranges for each grade', hr: true },
  { id: 'salary-bands#2', text: 'Bonus rules for managers', hr: true },
];
const THRESHOLD = 0.5, TOP = 3;
const CW = 280, CH = 50, GAP = 62, Y0 = 168;
const PILE_X = 22, RANK_X = 334, PROMPT_X = 662;

const CASES = [
  { q: 'How many leave days do I get?', scores: [0.82, 0.71, 0.64, 0.12], answer: 'Full-time staff get 25 days of paid\nleave a year [leave-policy#1].', cite: 0,
    check: ['✓ leave-policy#1 was in the prompt', 'ok'], source: 'Source: Leave policy, section 1' },
  { q: 'Can I bring my dog to the office?', scores: [0.21, 0.15, 0.18, 0.09], answer: "I can't find this; please\ncontact HR.",
    check: ['No model call: best score 0.21 < 0.50', 'warn'], source: '' },
  { q: 'What is the pay range for grade B?', scores: [0.31, 0.22, 0.19, 0.27], answer: "I can't find this; please\ncontact HR.",
    check: ['Salary chunks were removed first,\nso nothing restricted can leak', 'warn'], source: '' },
  { q: 'How many leave days do I get?', scores: [0.82, 0.71, 0.64, 0.12], answer: 'Full-time staff get 25 days of paid\nleave a year [expenses#1].', cite: 3,
    check: ['✕ expenses#1 was not in the prompt:\nthe answer is held back', 'bad'], source: '' },
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function build(cs) {
  const generate = cs.cite != null;             // the two "answer" cases call the model; the others stop at the threshold
  const n = generate ? 8 : 6;
  const S = { q: 1, access: 2, score: 3, rank: 4, decide: 5, prompt: 6, gen: generate ? 7 : 6, check: generate ? 8 : 6 };
  const allowed = CHUNKS.map((c, i) => i).filter((i) => !CHUNKS[i].hr);
  const order = [...allowed].sort((a, b) => cs.scores[b] - cs.scores[a]);
  const kept = order.filter((i) => cs.scores[i] >= THRESHOLD).slice(0, TOP);
  const els = [];
  const at = (k, from) => k >= from;            // k: 0 = start, 1..n = after that step

  // Question bubble
  els.push({ cls: 'sc-q', inner: `<rect class="sc-bubble" x="0" y="0" width="430" height="62" rx="12"/><text class="sc-qt sc-t" x="16" y="26"></text><text class="sc-who" x="16" y="48">Asked by Sam, role: staff</text>`,
    st: (k) => ({ x: 22, y: 58, o: at(k, S.q) ? 1 : 0.35, t: at(k, S.q) ? cs.q : 'Waiting for a question…' }) });
  // Chunk cards
  CHUNKS.forEach((c, i) => {
    const right = c.hr ? `<text class="sc-hr" x="${CW - 10}" y="18" text-anchor="end">HR only</text>` : `<text class="sc-score sc-t" x="${CW - 10}" y="18" text-anchor="end"></text>`;
    els.push({ cls: 'sc-card', inner: `<rect class="sc-cardbg" x="0" y="0" width="${CW}" height="${CH}" rx="8"/><text class="sc-id" x="10" y="18">${esc(c.id)}</text>${right}<text class="sc-ct" x="10" y="35">${esc(c.text)}</text><rect class="sc-track" x="10" y="41" width="${CW - 20}" height="4" rx="2"/><g transform="translate(10 41)"><rect class="sc-bar" x="0" y="0" width="${CW - 20}" height="4" rx="2"/></g>`,
      st: (k) => {
        const ai = allowed.indexOf(i), rank = order.indexOf(i);
        const inRank = at(k, S.rank) && ai >= 0;
        const s = { x: inRank ? RANK_X : PILE_X, y: inRank ? Y0 + rank * GAP : Y0 + i * GAP, o: 1, s: 0, c: '' };
        if (c.hr && at(k, S.access)) { s.o = 0.28; s.c = 'locked'; s.x = PILE_X + 12; }
        if (ai >= 0 && at(k, S.score)) { s.s = cs.scores[i]; s.t = cs.scores[i].toFixed(2); }
        if (ai >= 0 && at(k, S.decide)) { if (kept.includes(i)) s.c = 'kept'; else s.o = 0.4; }
        if (generate && at(k, S.check) && i === cs.cite) s.c = cs.check[1] === 'ok' ? 'kept cited' : 'kept wrong';
        return s;
      } });
  });
  // Threshold line in the ranking column
  const lineY = Y0 + Math.min(kept.length, order.length) * GAP - 7;
  els.push({ cls: 'sc-thr', inner: `<line class="sc-thr-l" x1="-6" y1="0" x2="${CW + 6}" y2="0"/><text class="sc-thr-t" x="-12" y="4" text-anchor="end">threshold ${THRESHOLD.toFixed(2)}${kept.length ? `, keep top ${TOP}` : ''}</text>`,
    st: (k) => ({ x: RANK_X, y: lineY, o: at(k, S.decide) ? 1 : 0 }) });
  // Id chips that fly from the ranking column into the prompt
  CHUNKS.forEach((c, i) => {
    if (c.hr) return;
    const rank = order.indexOf(i), j = kept.indexOf(i);
    els.push({ cls: 'sc-chip', inner: `<rect class="sc-chipbg" x="0" y="0" width="150" height="24" rx="12"/><text class="sc-chipt" x="75" y="16.5" text-anchor="middle">[${esc(c.id)}]</text>`,
      st: (k) => (j >= 0 && generate && at(k, S.prompt) ? { x: PROMPT_X + 12, y: 232 + j * 28, o: 1 } : { x: RANK_X + 120, y: Y0 + rank * GAP + 12, o: 0 }) });
  });
  // Prompt and answer boxes (static frames, drawn first so the chips land on top), answer text, check badge and source line
  els.unshift({ cls: 'sc-frame', inner: `<rect class="sc-box" x="0" y="0" width="290" height="176" rx="10"/><text class="sc-boxh" x="12" y="22">Prompt</text><text class="sc-small" x="12" y="42">Answer only from these chunks.</text><text class="sc-small" x="12" y="58">Cite their ids.</text><text class="sc-small sc-t" x="12" y="160"></text>`,
    st: (k) => ({ x: PROMPT_X, y: 168, o: 1, t: at(k, S.prompt) && generate ? '+ the question' : !generate && at(k, S.decide) ? 'Not built: the evidence is too weak' : '' }) });
  els.unshift({ cls: 'sc-frame', inner: `<rect class="sc-box" x="0" y="0" width="290" height="184" rx="10"/><text class="sc-boxh" x="12" y="22">Answer</text>`, st: () => ({ x: PROMPT_X, y: 356, o: 1 }) });
  els.push({ cls: 'sc-ans', inner: `<text class="sc-anst sc-t" x="0" y="0"></text>`,
    st: (k) => ({ x: PROMPT_X + 12, y: 404, o: 1, t: at(k, S.gen) ? cs.answer : '', type: k === S.gen }) });
  els.push({ cls: 'sc-badge', inner: `<text class="sc-badget sc-t" x="0" y="0"></text>`,
    st: (k) => ({ x: PROMPT_X + 12, y: 466, o: at(k, S.check) && generate ? 1 : !generate && at(k, S.check) ? 1 : 0, t: cs.check[0], c: cs.check[1] }) });
  els.push({ cls: 'sc-src', inner: `<text class="sc-srct sc-t" x="0" y="0"></text>`, st: (k) => ({ x: PROMPT_X + 12, y: 522, o: at(k, S.check) && cs.source ? 1 : 0, t: cs.source }) });
  return { steps: n, els };
}

export const scene = {
  width: 970, height: 560,
  // Fixed drawing behind the moving parts: the step caption and the three column headings.
  backdrop: `<text class="sc-cap" x="22" y="30"></text>
<text class="sc-col" x="22" y="152">1. Your document chunks</text><text class="sc-col" x="334" y="152">2. Ranked by similarity</text><text class="sc-col" x="662" y="152">3. Prompt and answer</text>`,
  scenarios: () => CASES.map(build),
};
