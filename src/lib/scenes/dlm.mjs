// Scene animations for Part 4 (deep learning) and Part 5 (large language models). Numbers in the pictures are made up for the example
// unless the lesson gives them, and every calculation shown is worked out correctly; each lesson's anim block says what is made up.
import { el, card, box, chip, live, dot, line, poly, axes, backdrop, text, esc, scale } from './kit.mjs';

const W = 960, H = 520;
const S = (o) => ({ width: W, height: H, ...o });
const stat = (cls, inner, x, y, o = 1) => el(cls, inner, { 0: { x, y, o } });
const say = (keys, y = 470, x = 30) => el('sc-badge', live('sc-anst'), { 0: { x, y, t: '' }, ...keys });
// A labelled horizontal bar (value 0-1 of full width w) whose length and number change by step.
const barRow = (label, x, y, w, frames, lw = 120) => el('sc-bar-row', `<text class="sc-small" x="${lw - 8}" y="13" text-anchor="end">${esc(label)}</text><rect class="sc-track" x="${lw}" y="2" width="${w}" height="14" rx="3"/><g transform="translate(${lw} 2)"><rect class="sc-bar" x="0" y="0" width="${w}" height="14" rx="3"/></g><text class="sc-score sc-t" x="${lw + w + 8}" y="14"></text>`,
  { ...frames, 0: { x, y, s: 0, t: '', ...(frames[0] || {}) } });
// A plot: points and line segments revealed at given steps.
function series(els, pts, X, Y, reveal, cls = null) {
  for (let i = 0; i < pts.length; i++) {
    if (i) els.push(el('sc-seg', poly([[X(i - 1), Y(pts[i - 1])], [X(i), Y(pts[i])]]), { 0: { x: 0, y: 0, o: 0 }, [reveal[i]]: { o: 1, c: cls } }));
    els.push(el('sc-pt-w', dot(4.5), { 0: { x: X(i), y: Y(pts[i]), o: 0 }, [reveal[i]]: { o: 1, c: cls === 'warn' ? 'c1' : 'c0' } }));
  }
}

// ======================= Part 4: deep learning =======================

// dl-neural-nets: one training step on a tiny network
export const nnStep = S({
  backdrop: backdrop([[80, 80, 'Inputs'], [300, 80, 'Hidden layer'], [520, 80, 'Output']]),
  scenarios: () => {
    const IN = [[120, 180], [120, 340]], HID = [[340, 140], [340, 260], [340, 380]], OUT = [560, 260];
    const els = [];
    for (const a of IN) for (const b of HID) els.push(el('sc-lk', line(a[0], a[1], b[0], b[1]), { 0: { x: 0, y: 0, o: 1 }, 1: { c: 'on' }, 3: { c: 'warn' }, 4: { c: 'on' } }));
    for (const b of HID) els.push(el('sc-lk', line(b[0], b[1], OUT[0], OUT[1]), { 0: { x: 0, y: 0, o: 1 }, 1: { c: 'on' }, 3: { c: 'warn' }, 4: { c: 'on' } }));
    [...IN, ...HID].forEach(([x, y]) => els.push(stat('sc-node', dot(14), x, y)));
    els.push(el('sc-node', dot(16), { 0: { x: OUT[0], y: OUT[1], c: 'c0' } }));
    els.push(el('sc-pred', live('sc-big'), { 0: { x: 600, y: 268, t: '' }, 1: { t: '0.30' }, 5: { t: '0.45' } }));
    els.push(stat('sc-target', text(0, 0, 'sc-id', 'Right answer: 1.0'), 600, 310));
    els.push(barRow('Loss', 600, 360, 220, { 2: { s: 0.49, t: '0.49' }, 5: { s: 0.30, t: '0.30' } }, 50));
    els.push(el('sc-nudge', live('sc-small'), { 0: { x: 200, y: 450, t: '' }, 4: { t: 'every weight moves a little, in the direction that lowers the loss' } }));
    els.push(say({ 1: { t: 'Forward pass: the inputs flow through the layers to a prediction.' }, 2: { t: 'Loss: (1.0 − 0.30)² = 0.49, so the prediction is far off.', c: 'warn' }, 3: { t: 'Backpropagation: blame flows back to every weight.', c: null }, 4: { t: 'The optimiser nudges the weights.' }, 5: { t: 'Next step: 0.45, and the loss falls to (1.0 − 0.45)² ≈ 0.30.', c: 'ok' } }, 490));
    return [{ steps: 5, els }];
  },
});

// dl-backprop: values go forward, blame goes back; and vanishing gradients
function bpChain() {
  const els = [], X = [40, 230, 420, 610, 800];
  const names = ['Input 2', 'Times weight 0.5', 'Plus bias 0.5', 'Squash (sigmoid)', 'Loss'];
  const fwd = ['2', '1.0', '1.5', '0.82', '0.033'];
  names.forEach((n, i) => {
    els.push(stat('sc-card', card({ w: 150, title: n }), X[i], 130));
    els.push(el('sc-fv', live('sc-big'), { 0: { x: X[i] + 10, y: 210, t: '' }, [Math.min(i + 1, 2)]: { t: fwd[i] } }));
    if (i < 4) els.push(stat('sc-lk', line(X[i] + 150, 147, X[i + 1], 147), 0, 0));
  });
  // step 1: forward values appear, step 2 forward done, 3: gradient 1 at loss, 4: through the squash, 5: back to the weight
  [[4, 3, '1, then × −0.36'], [3, 4, '× 0.15 → −0.054'], [2, 4, '× 1 → −0.054'], [1, 5, '× 2 → −0.11']].forEach(([i, k, t]) =>
    els.push(el('sc-bv', live('sc-anst'), { 0: { x: X[i] + 4, y: 270, t: '' }, [k]: { t, c: 'warn' } })));
  els.push(stat('sc-lbl', text(0, 0, 'sc-col', 'Forward values'), 40, 182));
  els.push(stat('sc-lbl', text(0, 0, 'sc-col', 'Gradients going back (the chain rule)'), 40, 252));
  els.push(say({ 1: { t: 'Forward: each step computes its value and remembers it.' }, 2: { t: 'Prediction 0.82 against the answer 1: loss (1 − 0.82)² ≈ 0.033.' }, 3: { t: 'Backward starts with gradient 1 at the loss; its slope there is −0.36.' }, 4: { t: 'Multiply by each step\'s slope going back.' }, 5: { t: 'The weight gets its gradient: −0.11. Now it can be updated.', c: 'ok' } }, 400));
  return { steps: 5, els };
}
function bpVanish() {
  const els = [], vals = [1, 0.25, 0.0625, 0.0156, 0.0039, 0.001];
  vals.forEach((v, i) => els.push(barRow(i === 0 ? 'At the loss' : `Layer ${6 - i}`, 40, 110 + i * 46, 600, { [Math.max(1, i)]: { s: v, t: String(v), c: i > 2 ? 'bad' : i ? 'warn' : null } }, 120)));
  els.push(say({ 1: { t: 'The loss sends back a gradient of strength 1.' }, 2: { t: 'Each sigmoid layer scales it by at most a quarter.', c: 'warn' }, 3: { t: 'After three layers only about 0.016 is left.', c: 'warn' }, 5: { t: 'The early layers barely learn: the gradient has vanished.', c: 'bad' } }, 420));
  return { steps: 5, els };
}
export const backprop = S({ backdrop: backdrop(), scenarios: () => [bpChain(), bpVanish()] });

// dl-training: early stopping, and gradient clipping
function earlyStop() {
  const train = [2.0, 1.4, 1.0, 0.8, 0.65, 0.55, 0.48, 0.42], val = [2.1, 1.5, 1.15, 1.0, 0.95, 0.99, 1.04, 1.1];
  const X0 = 70, Y0 = 80, PW = 540, PH = 300, X = (i) => X0 + (i / 7) * PW, Y = (v) => Y0 + PH - (v / 2.2) * PH;
  const els = [stat('sc-axes', axes(PW, PH, 'epoch', 'loss'), X0, Y0)];
  const reveal = [1, 1, 1, 2, 2, 3, 3, 4];
  series(els, train, X, Y, reveal);
  series(els, val, X, Y, reveal, 'warn');
  els.push(stat('sc-key', text(0, 0, 'sc-small', 'blue: training loss · orange: validation loss'), 70, 410));
  els.push(el('sc-ckpt', card({ w: 230, title: 'Checkpoint saved', sub: 'epoch 5, validation 0.95' }), { 0: { x: 680, y: 90, o: 0 }, 2: { o: 1, c: 'on' }, 5: { c: 'good' } }));
  els.push(el('sc-wait', live('sc-big'), { 0: { x: 680, y: 210, t: '' }, 3: { t: 'no better: 2 epochs' }, 4: { t: 'no better: 3 epochs', c: 'warn' } }));
  els.push(say({ 1: { t: 'Both losses fall in the first epochs.' }, 2: { t: 'Validation is best at epoch 5, so a checkpoint is saved.' }, 3: { t: 'Training loss still falls, but validation rises: overfitting starts.', c: 'warn' }, 4: { t: 'Three epochs without improvement: stop.', c: 'warn' }, 5: { t: 'Load the epoch 5 checkpoint, the best model seen.', c: 'ok' } }, 450));
  return { steps: 5, els };
}
function clipping() {
  const els = [];
  els.push(barRow('Gradient length', 60, 140, 560, { 1: { s: 0.3, t: '3' }, 3: { s: 1, t: '10', c: 'bad' }, 4: { s: 0.5, t: '5', c: 'warn' } }, 150));
  els.push(stat('sc-thr', `<line class="sc-thr-l" x1="0" y1="-14" x2="0" y2="40"/><text class="sc-thr-t" x="6" y="-4">limit 5</text>`, 210 + 280, 140));
  els.push(say({ 1: { t: 'A normal batch: the gradient has length 3.' }, 2: { t: 'Below the limit of 5: update as usual.', c: 'ok' }, 3: { t: 'A bad batch: length 10, far too big a push.', c: 'bad' }, 4: { t: 'Shrink it to length 5; the direction stays the same.', c: 'warn' }, 5: { t: 'The update is safe; one bad batch cannot break training.', c: 'ok' } }, 300));
  return { steps: 5, els };
}
export const earlyStopping = S({ backdrop: backdrop(), scenarios: () => [earlyStop(), clipping()] });

// dl-vision: a filter slides over pixels; and duplicate boxes are removed
const GRID = ['000000', '011110', '010010', '010010', '011110', '000000'];
function cnnCase() {
  const els = [], C = 34, X0 = 40, Y0 = 90;
  GRID.forEach((row, r) => [...row].forEach((v, c) => els.push(stat('sc-px', `<rect class="sc-pix ${v === '1' ? 'on' : ''}" x="0" y="0" width="${C - 2}" height="${C - 2}" rx="3"/>`, X0 + c * C, Y0 + r * C))));
  els.push(el('sc-win', `<rect class="sc-window" x="0" y="0" width="${3 * C}" height="${3 * C}" rx="4"/>`, { 0: { x: X0, y: Y0, o: 0 }, 2: { o: 1 }, 3: { x: X0 + 3 * C }, 4: { x: X0 + 3 * C, y: Y0 + 3 * C } }));
  const E0 = 340;
  GRID.forEach((row, r) => [...row].forEach((v, c) => {
    const edge = v === '1';
    const when = c < 3 && r < 3 ? 2 : r < 3 ? 3 : 4;
    els.push(el('sc-px', `<rect class="sc-pix edge" x="0" y="0" width="${C - 2}" height="${C - 2}" rx="3"/>`, { 0: { x: E0 + c * C, y: Y0 + r * C, o: 0 }, [when]: { o: edge ? 1 : 0.15 } }));
  }));
  els.push(el('sc-card', card({ w: 200, title: 'Later filters', sub: 'four edges make a square' }), { 0: { x: 620, y: 110, o: 0 }, 5: { o: 1, c: 'on' } }));
  els.push(el('sc-ans', live('sc-big'), { 0: { x: 620, y: 220, t: '' }, 6: { t: 'Answer: "square"', c: 'ok' } }));
  els.push(stat('sc-lbl', text(0, 0, 'sc-col', 'Pixels'), 40, 80));
  els.push(stat('sc-lbl', text(0, 0, 'sc-col', 'Edge map'), 340, 80));
  els.push(say({ 1: { t: 'An image is a grid of numbers: bright or dark per square.' }, 2: { t: 'An early filter slides across and lights up where it finds edges.' }, 4: { t: 'The edge map is complete.' }, 5: { t: 'Later filters combine edges into shapes.' }, 6: { t: 'The final layer gives the answer.', c: 'ok' } }, 430));
  return { steps: 6, els };
}
function nmsCase() {
  const els = [];
  const boxR = (w, h, label) => `<rect class="sc-detbox" x="0" y="0" width="${w}" height="${h}" rx="4"/><text class="sc-id" x="6" y="-6">${esc(label)}</text>`;
  els.push(stat('sc-obj', `<rect class="sc-carbody" x="0" y="0" width="220" height="140" rx="20"/>`, 120, 160));
  els.push(el('sc-det', boxR(240, 160, 'cat 0.90'), { 0: { x: 110, y: 150, o: 1, c: 'on' }, 2: { c: 'good' } }));
  els.push(el('sc-det', boxR(250, 170, 'cat 0.80'), { 0: { x: 130, y: 170, o: 1 }, 2: { c: 'bad', o: 0.25 } }));
  els.push(el('sc-det', boxR(120, 90, 'cat 0.30'), { 0: { x: 480, y: 120, o: 1 }, 1: { o: 0.25 } }));
  els.push(el('sc-true', `<rect class="sc-truebox" x="0" y="0" width="230" height="150" rx="4"/>`, { 0: { x: 115, y: 155, o: 0 }, 3: { o: 1 } }));
  els.push(say({ 1: { t: 'Three boxes; the 0.30 box is below the score cut and is dropped.' }, 2: { t: 'Non-maximum suppression keeps 0.90 and removes the box that overlaps it.', c: 'ok' }, 3: { t: 'IoU: the kept box overlaps the true box (dashed) almost completely.', c: 'ok' } }, 420));
  return { steps: 3, els };
}
export const cnn = S({ backdrop: backdrop(), scenarios: () => [cnnCase(), nmsCase()] });

// dl-vision-more: metric learning pulls a match in and pushes a non-match out
export const metric = S({
  backdrop: backdrop([[40, 66, 'Embedding space']]) + `<rect class="sc-box" x="30" y="76" width="600" height="400" rx="10"/>`,
  scenarios: () => {
    const A = [260, 270];
    const els = [];
    const pos = { 0: { x: 420, y: 140, o: 0, c: 'c0' }, 1: { o: 1 }, 4: { x: 330, y: 230 } };
    const neg = { 0: { x: 320, y: 330, o: 0, c: 'bad' }, 1: { o: 1 }, 4: { x: 140, y: 420 } };
    els.push(el('sc-pt-l', dot(10) + text(16, 5, 'sc-id', 'Positive: same cat, new photo'), pos));
    els.push(el('sc-pt-l', dot(10) + text(16, 5, 'sc-id', 'Negative: a dog'), neg));
    els.push(el('sc-pt-l', dot(11) + text(16, 5, 'sc-id', 'Anchor: cat photo'), { 0: { x: A[0], y: A[1], o: 0, c: 'c2' }, 1: { o: 1 } }));
    els.push(el('sc-d', live('sc-anst'), { 0: { x: 660, y: 120, t: '' }, 2: { t: 'Distance to positive: 2.9\nDistance to negative: 0.9', c: 'bad' }, 4: { t: 'Distance to positive: 0.8\nDistance to negative: 2.4', c: 'ok' } }));
    els.push(el('sc-rule', live('sc-small'), { 0: { x: 660, y: 200, t: '' }, 3: { t: 'The order is wrong: pull the positive in,\npush the negative out.' } }));
    els.push(say({ 1: { t: 'Pick an anchor, a positive and a negative image.' }, 2: { t: 'Each becomes a short list of numbers; the positive is too far away.', c: 'warn' }, 3: { t: 'The positive should be closer by a margin.' }, 4: { t: 'After the update, similar images sit close together.', c: 'ok' } }, 500));
    return [{ steps: 4, els }];
  },
});

// dl-sequences: a recurrent network reads one token at a time
export const rnn = S({
  backdrop: backdrop([[40, 80, 'Tokens'], [40, 240, 'Hidden state (the running memory)']]),
  scenarios: () => {
    const toks = ['the', 'movie', 'was', 'great'], els = [];
    toks.forEach((t, i) => els.push(el('sc-chip', chip(t, 110), { 0: { x: 40 + i * 130, y: 96, o: 0.4 }, [i + 1]: { o: 1, c: 'on' }, [i + 2]: { c: null } })));
    const mem = [['tone', [0, 0.1, 0.1, 0.15, 0.85]], ['about a film', [0, 0.1, 0.7, 0.65, 0.6]], ['past tense', [0, 0, 0, 0.6, 0.5]]];
    mem.forEach(([lab, v], r) => {
      const fr = {}; for (let k = 1; k <= 4; k++) fr[k] = { s: v[k], t: v[k].toFixed(2) };
      els.push(barRow(lab, 40, 262 + r * 34, 360, fr, 130));
    });
    els.push(el('sc-out', live('sc-big'), { 0: { x: 620, y: 300, t: '' }, 5: { t: 'Positive review', c: 'ok' } }));
    els.push(say({ 1: { t: 'Read "the": the state hardly changes.' }, 2: { t: '"movie": the state now notes the topic.' }, 3: { t: '"was": the state is passed on and updated again.' }, 4: { t: '"great": the tone jumps up.' }, 5: { t: 'The final state is used to predict: a positive review.', c: 'ok' } }, 440));
    return [{ steps: 5, els }];
  },
});

// dl-nlp-classic: a sentence goes through the classic pipeline
export const textPipe = S({
  backdrop: backdrop(),
  scenarios: () => {
    const stages = [
      ['The', 'Cats', 'were', 'RUNNING', '!'],
      ['the', 'cats', 'were', 'running', ''],
      ['', 'cats', '', 'running', ''],
      ['', 'cat', '', 'run', ''],
    ];
    const els = [];
    stages[0].forEach((_, i) => {
      const fr = { 0: { x: 60 + i * 150, y: 160, o: 0, t: '' } };
      stages.forEach((st, k) => { fr[k + 1] = st[i] ? { o: 1, t: st[i], c: k === 3 && st[i] !== stages[2][i] ? 'on' : null } : { o: 0.15, t: stages[Math.max(0, k - 1)][i] || stages[0][i], c: 'bad' }; });
      els.push(el('sc-chip', `<rect class="sc-chipbg" x="0" y="0" width="130" height="40" rx="12"/><text class="sc-chipt sc-t" x="65" y="25" text-anchor="middle"></text>`, fr));
    });
    els.push(say({ 1: { t: 'Split the text into tokens: words and punctuation.' }, 2: { t: 'Lower-case everything and strip the punctuation.' }, 3: { t: 'Remove stop words such as "the" and "were".' }, 4: { t: 'Stem: "cats" becomes "cat", "running" becomes "run".', c: 'ok' } }, 300, 60));
    return [{ steps: 4, els }];
  },
});

// dl-speech: sound to text, then measure the word error rate
function speechCase(noisy) {
  const els = [];
  const wave = [];
  for (let i = 0; i <= 60; i++) wave.push([i * 4, 40 + Math.sin(i * 0.9) * (noisy ? 22 : 16) * Math.sin(i * 0.12 + 0.5) + (noisy ? ((i * 7919) % 11) - 5 : 0)]);
  els.push(stat('sc-wave', poly(wave, 'sc-curve'), 40, 90));
  els.push(stat('sc-lbl', text(0, 0, 'sc-col', noisy ? 'Audio, with street noise' : 'Audio, mono, 16 kHz'), 40, 80));
  for (let c = 0; c < 10; c++) for (let r = 0; r < 5; r++) {
    const on = ((c * 3 + r * 5 + (noisy ? c : 0)) % 7) < 3;
    els.push(el('sc-px', `<rect class="sc-pix ${on ? 'on' : ''}" x="0" y="0" width="22" height="16" rx="2"/>`, { 0: { x: 330 + c * 24, y: 96 + r * 18, o: 0 }, 2: { o: 1 } }));
  }
  els.push(stat('sc-lbl', text(0, 0, 'sc-col', 'Log-mel spectrogram'), 330, 80));
  els.push(el('sc-card', card({ w: 220, title: 'Encoder reads, decoder writes' }), { 0: { x: 640, y: 110, o: 0.3 }, 3: { o: 1, c: 'on' } }));
  els.push(el('sc-hyp', live('sc-big'), { 0: { x: 40, y: 270, t: '' }, 3: { t: noisy ? '"turn on the flights"' : '"turn on the lights"', type: true } }));
  els.push(stat('sc-ref', text(0, 0, 'sc-small', 'What was said: "turn on the lights"'), 40, 300));
  els.push(el('sc-wer', live('sc-anst'), { 0: { x: 40, y: 350, t: '' }, 4: noisy ? { t: 'Word error rate: 1 wrong word of 4 = 0.25, and it is the key word', c: 'bad' } : { t: 'Word error rate: 0 wrong words of 4 = 0', c: 'ok' } }));
  els.push(say({ 1: { t: 'The audio is loaded at the model\'s sample rate.' }, 2: { t: 'It is split into short frames and turned into a spectrogram.' }, 3: { t: 'The encoder reads the spectrogram; the decoder writes text.' }, 4: noisy ? { t: 'Test on realistic recordings: noise can change a key word.', c: 'warn' } : { t: 'Measured against what was really said.', c: 'ok' } }, 430));
  return { steps: 4, els };
}
export const speech = S({ backdrop: backdrop(), scenarios: () => [speechCase(false), speechCase(true)] });

// dl-transformers: attention for "it", and one transformer block
const SENT = ['The', 'cat', 'sat', 'because', 'it', 'was', 'tired'];
export const attention = S({
  backdrop: backdrop(),
  scenarios: () => {
    const els = [], X = (i) => 50 + i * 125, Y = 300;
    const wts = { 1: '0.75', 2: '0.25' };
    SENT.forEach((w, i) => {
      if (i !== 4) els.push(el('sc-lk', `<path class="sc-arc" d="M${X(4) + 50} ${Y} Q ${(X(4) + X(i)) / 2 + 50} ${Y - 60 - Math.abs(4 - i) * 30} ${X(i) + 50} ${Y}"/>`,
        { 0: { x: 0, y: 0, o: 0 }, 3: { o: 1, c: null }, 4: i > 4 ? { o: 0 } : {}, 5: wts[i] ? { c: i === 1 ? 'on strong' : 'on' } : { o: i > 4 ? 0 : 0.2 } }));
      els.push(el('sc-chip', chip(w, 100), { 0: { x: X(i), y: Y, o: 1, c: i === 4 ? 'on' : null }, 4: i > 4 ? { o: 0.3, c: 'bad' } : {} }));
      els.push(el('sc-qkv', text(50, 0, 'sc-small', 'query · key · value', 'middle'), { 0: { x: X(i), y: Y + 46, o: 0 }, 2: { o: 1 } }));
      els.push(el('sc-w', live('sc-anst', 'middle'), { 0: { x: X(i) + 50, y: Y + 74, t: '' }, 5: i < 5 ? { t: wts[i] || '0' } : { t: 'hidden', c: 'bad' } }));
    });
    els.push(el('sc-pos', live('sc-small'), { 0: { x: 50, y: Y + 46, t: '' }, 1: { t: 'each word becomes numbers, plus its position' }, 2: { t: '' } }));
    els.push(el('sc-mix', card({ w: 380, title: 'New meaning of "it"', sub: '0.75 of "cat" + 0.25 of "sat"' }), { 0: { x: 50, y: 90, o: 0 }, 6: { o: 1, c: 'good' } }));
    els.push(say({ 1: { t: 'Words become vectors, with their position added.' }, 2: { t: 'Each word computes a query, a key and a value.' }, 3: { t: '"it" compares its query with every key.' }, 4: { t: 'The causal mask hides later words: "was" and "tired".', c: 'warn' }, 5: { t: 'Scores become weights that add up to 1.' }, 6: { t: '"it" takes a weighted mix of the values: it now means mostly "cat".', c: 'ok' } }, 480));
    return [{ steps: 6, els }];
  },
});
export const tfBlock = S({
  backdrop: backdrop(),
  scenarios: () => {
    const L = [['Attention', 'each token looks at the others'], ['Add and normalise', 'shortcut around attention'], ['Small neural network', 'works on each position'], ['Add and normalise', 'shortcut around the network']];
    const els = [], X = 260, Y = (i) => 380 - i * 80;
    L.forEach(([t, s], i) => els.push(el('sc-card', card({ w: 300, title: t, sub: s }), { 0: { x: X, y: Y(i), o: 1 }, [i + 1]: { c: 'on' }, [i + 2]: { c: null } })));
    [[0, 1], [2, 3]].forEach(([a, b], j) => els.push(el('sc-lk', `<path class="sc-bypass" d="M${X + 300} ${Y(a) + 46} C ${X + 380} ${Y(a) + 40} ${X + 380} ${Y(b) + 10} ${X + 300} ${Y(b) + 23}"/>`, { 0: { x: 0, y: 0, o: 0.3 }, [b + 1]: { o: 1, c: 'on' } })));
    els.push(el('sc-token', dot(10), { 0: { x: X - 30, y: 460, o: 1, c: 'c3' }, 1: { y: Y(0) + 23 }, 2: { y: Y(1) + 23 }, 3: { y: Y(2) + 23 }, 4: { y: Y(3) + 23 }, 5: { y: 80 } }));
    els.push(stat('sc-lbl', text(0, 0, 'sc-small', 'token vector in'), 60, 465));
    els.push(el('sc-out', text(0, 0, 'sc-small', 'to the next block'), { 0: { x: 60, y: 85, o: 0 }, 5: { o: 1 } }));
    els.push(say({ 1: { t: 'Attention: the token gathers information from the others.' }, 2: { t: 'A shortcut adds the input back, then the result is normalised.' }, 3: { t: 'A small network processes this position on its own.' }, 4: { t: 'Another shortcut and normalisation keep deep stacks trainable.' }, 5: { t: 'The vector moves on to the next of many identical blocks.', c: 'ok' } }, 505, 40));
    return [{ steps: 5, els }];
  },
});

// dl-generative: a GAN round by round, and diffusion
function ganCase(collapse) {
  const els = [];
  els.push(stat('sc-frame', box({ w: 200, h: 80, title: 'Generator', lines: ['makes fakes'] }), 40, 90));
  els.push(stat('sc-frame', box({ w: 200, h: 80, title: 'Discriminator', lines: ['real or fake?'] }), 380, 90));
  const kinds = collapse ? ['1', '1', '1'] : ['3', '7', '2'];
  kinds.forEach((d, i) => els.push(el('sc-fake', `<rect class="sc-cardbg" x="0" y="0" width="60" height="60" rx="8"/><text class="sc-big" x="30" y="40" text-anchor="middle">${d}</text>`, { 0: { x: 60 + i * 70, y: 220, o: 0 }, 1: { o: 0.45 }, 3: { o: collapse ? 1 : 0.8 }, 4: { o: 1 } })));
  els.push(barRow('Fakes look real', 40, 330, 300, { 1: { s: 0.15, t: 'poor' }, 3: { s: 0.55, t: 'better' }, 4: { s: 0.9, t: collapse ? 'real, but all the same' : 'convincing', c: collapse ? 'bad' : null } }, 150));
  els.push(barRow('Spots the fakes', 40, 370, 300, { 2: { s: 0.95, t: 'almost always' }, 3: { s: 0.7, t: 'often' }, 4: { s: 0.5, t: 'a coin toss' } }, 150));
  els.push(el('sc-token', dot(9), { 0: { x: 140, y: 175, o: 0, c: 'c3' }, 1: { o: 1 }, 2: { x: 480, y: 175 }, 3: { x: 140, y: 175 }, 4: { x: 480, y: 175 } }));
  els.push(say(collapse
    ? { 1: { t: 'The generator makes fakes from random noise.' }, 2: { t: 'The discriminator spots them easily.' }, 3: { t: 'The generator finds one kind of output that fools it.', c: 'warn' }, 4: { t: 'Mode collapse: every fake is the same digit.', c: 'bad' } }
    : { 1: { t: 'The generator makes fakes from random noise.' }, 2: { t: 'The discriminator compares them with real images and spots them.' }, 3: { t: 'Both improve: each one pushes the other.' }, 4: { t: 'The fakes look real; the discriminator can only guess.', c: 'ok' } }, 450));
  return { steps: 4, els };
}
export const gan = S({ backdrop: backdrop(), scenarios: () => [ganCase(false), ganCase(true)] });

const SHAPE = ['00000000', '00111100', '01111110', '01111110', '01111110', '01111110', '00111100', '00000000'];
const noiseAt = (r, c, level) => (((r * 31 + c * 17) % 10) / 10) < level;
function diffCase(gen) {
  const els = [], C = 22, X0 = 60, Y0 = 110;
  const levels = gen ? [1, 0.75, 0.4, 0] : [0, 0.4, 0.75, 1];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const fr = {};
    levels.forEach((lv, k) => { const base = SHAPE[r][c] === '1'; const flip = noiseAt(r, c, lv); fr[k + 1] = { c: (flip ? !base : base) ? 'on' : null, o: 1 }; });
    fr[0] = { x: X0 + c * C, y: Y0 + r * C, o: gen ? 0.2 : 1, c: gen ? null : (SHAPE[r][c] === '1' ? 'on' : null) };
    els.push(el('sc-px', `<rect class="sc-pix" x="0" y="0" width="${C - 2}" height="${C - 2}" rx="2"/>`, fr));
  }
  els.push(el('sc-lev', live('sc-big'), { 0: { x: 300, y: 160, t: '' }, 1: { t: gen ? 'pure noise' : 'a clean image' }, 2: { t: gen ? 'less noise' : 'a little noise' }, 3: { t: gen ? 'almost clean' : 'more noise' }, 4: { t: gen ? 'a red circle' : 'pure noise', c: gen ? 'ok' : 'warn' } }));
  els.push(stat('sc-lbl', text(0, 0, 'sc-small', gen ? 'Prompt: "a red circle" guides every step' : 'The model learns to undo each small step'), 300, 200));
  els.push(say(gen
    ? { 1: { t: 'Start from pure noise.' }, 2: { t: 'The model removes a little noise, guided by the prompt.' }, 3: { t: 'Step by step, a shape appears.' }, 4: { t: 'The result matches the prompt.', c: 'ok' } }
    : { 1: { t: 'Training starts from a real image.' }, 2: { t: 'Add a little noise.' }, 3: { t: 'Add more; the model practises undoing each small step.' }, 4: { t: 'In the end it is pure noise.' } }, 330, 300));
  return { steps: 4, els };
}
export const diffusion = S({ backdrop: backdrop(), scenarios: () => [diffCase(true), diffCase(false)] });

// dl-gen-more: why GAN training can fail, and how fixes help
function ganLoss(fixed) {
  const g = fixed ? [2.0, 1.6, 1.3, 1.1, 1.0, 0.95, 0.9] : [2.0, 0.6, 2.4, 0.4, 2.6, 0.3, 2.8], d = fixed ? [0.4, 0.6, 0.75, 0.85, 0.9, 0.92, 0.93] : [0.4, 1.9, 0.3, 2.1, 0.2, 2.3, 0.1];
  const X0 = 70, Y0 = 80, PW = 520, PH = 300, X = (i) => X0 + (i / 6) * PW, Y = (v) => Y0 + PH - (v / 3) * PH;
  const els = [stat('sc-axes', axes(PW, PH, 'training rounds', 'loss'), X0, Y0)];
  series(els, g, X, Y, [1, 1, 2, 2, 3, 3, 3], fixed ? null : 'bad');
  series(els, d, X, Y, [1, 1, 2, 2, 3, 3, 3], 'warn');
  els.push(stat('sc-key', text(0, 0, 'sc-small', 'blue or red: generator loss · orange: discriminator loss'), 70, 410));
  els.push(say(fixed
    ? { 1: { t: 'With a Wasserstein loss and a gradient penalty...' }, 2: { t: '...and careful learning rates,' }, 3: { t: 'the two losses settle into a balance.', c: 'ok' } }
    : { 1: { t: 'The two losses swing against each other.', c: 'warn' }, 2: { t: 'One network wins, then the other.', c: 'warn' }, 3: { t: 'Unstable training: no balance is reached.', c: 'bad' } }, 450));
  return { steps: 3, els };
}
export const ganFail = S({ backdrop: backdrop(), scenarios: () => [ganLoss(true), ganLoss(false)] });

// dl-graphs: message passing over two layers
export const msgPass = S({
  backdrop: backdrop(),
  scenarios: () => {
    const N = { X: [330, 260, 'Node X'], A: [130, 150, 'A'], B: [130, 380, 'B'], C: [-1, -1, ''], D: [560, 400, 'C (two hops away)'] };
    N.D = [560, 400, 'C: two hops away'];
    const els = [];
    [['X', 'A'], ['X', 'B'], ['B', 'D']].forEach(([a, b]) => els.push(stat('sc-lk', line(N[a][0], N[a][1], N[b][0], N[b][1]), 0, 0)));
    els[2] = el('sc-lk', line(N.B[0], N.B[1], N.D[0], N.D[1]), { 0: { x: 0, y: 0, o: 1 }, 3: { c: 'on' } });
    els.push(el('sc-pt-l', dot(18) + text(26, 6, 'sc-id', 'A'), { 0: { x: N.A[0], y: N.A[1], c: 'c0' } }));
    els.push(el('sc-pt-l', dot(18) + text(26, 6, 'sc-id', 'B'), { 0: { x: N.B[0], y: N.B[1], c: 'c1' }, 3: { c: 'c1 hot' } }));
    els.push(el('sc-pt-l', dot(18) + text(26, 6, 'sc-id', 'C: two hops away'), { 0: { x: N.D[0], y: N.D[1], c: 'c2' } }));
    els.push(el('sc-pt-l', dot(22) + text(30, 6, 'sc-id', 'Node X'), { 0: { x: N.X[0], y: N.X[1], c: null }, 2: { c: 'c3 hot' } }));
    els.push(el('sc-msg', chip('from A', 80), { 0: { x: 90, y: 110, o: 0 }, 1: { o: 1, x: 250, y: 190 }, 2: { o: 0 } }));
    els.push(el('sc-msg', chip('from B', 80), { 0: { x: 90, y: 400, o: 0 }, 1: { o: 1, x: 250, y: 300 }, 2: { o: 0 } }));
    els.push(el('sc-msg', chip('from C', 80), { 0: { x: 520, y: 360, o: 0 }, 3: { o: 1, x: 150, y: 330 }, 4: { o: 1, x: 250, y: 300 }, 5: { o: 0 } }));
    els.push(el('sc-know', live('sc-anst'), { 0: { x: 640, y: 150, t: 'X knows: itself' }, 2: { t: 'X knows: itself, A, B' }, 5: { t: 'X knows: itself, A, B, and C', c: 'ok' } }));
    els.push(el('sc-layer', live('sc-big'), { 0: { x: 640, y: 110, t: '' }, 1: { t: 'Layer 1' }, 3: { t: 'Layer 2' } }));
    els.push(say({ 1: { t: 'Layer 1: each neighbour sends its information to X.' }, 2: { t: 'X combines its own details with what A and B sent.' }, 3: { t: 'Layer 2: B already carries news from C.' }, 4: { t: 'B passes it on to X.' }, 5: { t: 'After two layers, X knows about nodes two hops away.', c: 'ok' } }, 480));
    return [{ steps: 5, els }];
  },
});

// dl-rl: the agent-environment loop in a small grid world
function rlCase(learned) {
  const els = [], C = 80, X0 = 60, Y0 = 100;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const goal = r === 0 && c === 3, pit = r === 1 && c === 3, wall = r === 1 && c === 1;
    els.push(stat('sc-cell', `<rect class="sc-gcell ${goal ? 'goal' : pit ? 'pit' : wall ? 'wall' : ''}" x="0" y="0" width="${C - 4}" height="${C - 4}" rx="6"/>${goal ? text(38, 44, 'sc-id', 'goal +1', 'middle') : pit ? text(38, 44, 'sc-id', 'pit −1', 'middle') : wall ? text(38, 44, 'sc-small', 'wall', 'middle') : ''}`, X0 + c * C, Y0 + r * C));
  }
  const P = (c, r) => ({ x: X0 + c * C + 38, y: Y0 + r * C + 22 });
  const path = learned ? [[0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [3, 0]] : [[0, 2], [1, 2], [2, 2], [2, 1], [3, 1]];
  const fr = { 0: { ...P(...path[0]), o: 1, c: 'c3' } };
  path.slice(1).forEach((p, i) => (fr[i + 1] = P(...p)));
  els.push(el('sc-agent', dot(11), fr));
  const n = path.length - 1;
  els.push(el('sc-total', live('sc-big'), { 0: { x: 440, y: 150, t: 'total reward: 0' }, [n]: { t: learned ? 'total reward: +1' : 'total reward: −1', c: learned ? 'ok' : 'bad' } }));
  els.push(stat('sc-lbl', text(0, 0, 'sc-small', learned ? 'After many episodes: it has learned which moves pay off' : 'Early episode: actions are mostly random tries'), 440, 190));
  const msgs = learned
    ? ['State: bottom left. Action: up.', 'New state; no reward yet. Action: up.', 'Action: right, along the top.', 'Action: right again.', 'Reaches the goal: reward +1.']
    : ['State: bottom left. Action: right (random).', 'No reward yet. Action: right.', 'Action: up.', 'Action: right, into the pit: reward −1.'];
  const k = {}; msgs.forEach((m, i) => (k[i + 1] = { t: m, c: i === msgs.length - 1 ? (learned ? 'ok' : 'bad') : null }));
  els.push(say(k, 400, 440));
  return { steps: n, els };
}
export const rlGrid = S({ backdrop: backdrop(), scenarios: () => [rlCase(true), rlCase(false)] });

// dl-rl-value: one Q-learning update, with the numbers
export const qStep = S({
  backdrop: backdrop([[40, 80, 'Q-table: expected total reward for each action']]),
  scenarios: () => {
    const els = [], rows = ['State 1', 'State 2'], cols = ['left', 'right'];
    const vals = [['0.20', '0.50'], ['0.30', '0.80']];
    cols.forEach((c, j) => els.push(stat('sc-h', text(0, 0, 'sc-id', c, 'middle'), 220 + j * 140, 110)));
    rows.forEach((r, i) => {
      els.push(stat('sc-h', text(0, 0, 'sc-id', r), 40, 150 + i * 60));
      cols.forEach((_, j) => {
        const cell = i === 0 && j === 1;
        els.push(el('sc-qcell', `<rect class="sc-cardbg" x="0" y="0" width="120" height="44" rx="8"/><text class="sc-big sc-t" x="60" y="30" text-anchor="middle"></text>`,
          { 0: { x: 160 + j * 140, y: 125 + i * 60, t: vals[i][j] }, ...(cell ? { 1: { c: 'on' }, 5: { t: '0.61', c: 'good' } } : i === 1 && j === 1 ? { 2: { c: 'on' }, 3: { c: null } } : {}) }));
      });
    });
    const lines = ['In state 1, pick "right" (the best value, 0.50).', 'Reward 0; next is state 2, whose best value is 0.80.', 'Estimate: 0 + 0.9 × 0.80 = 0.72 (0.9 is the discount).', 'Error: 0.72 − 0.50 = 0.22, so "right" was worth more than expected.', 'Nudge by the learning rate 0.5: 0.50 + 0.5 × 0.22 = 0.61.'];
    lines.forEach((t, i) => els.push(el('sc-hist', text(0, 0, 'sc-small', `${i + 1}. ${t}`), { 0: { x: 470, y: 140 + i * 32, o: 0 }, [i + 1]: { o: 1 } })));
    els.push(say({ 5: { t: 'One small step towards a better estimate; repeat for every step of every episode.', c: 'ok' } }, 420, 40));
    return [{ steps: 5, els }];
  },
});

// dl-rl-policy: advantages with and without a baseline
function pgCase(base) {
  const els = [], ret = [8, 6, 1], acts = ['Action A', 'Action B', 'Action C'], mean = 5;
  const prob0 = [0.33, 0.33, 0.34], prob1 = base ? [0.45, 0.36, 0.19] : [0.37, 0.35, 0.28];
  acts.forEach((a, i) => {
    els.push(el('sc-card', card({ w: 200, title: a, right: `return ${ret[i]}` }), { 0: { x: 40, y: 100 + i * 60, o: 0 }, 1: { o: 1 } }));
    const adv = base ? ret[i] - mean : ret[i];
    els.push(el('sc-adv', live('sc-anst'), { 0: { x: 260, y: 122 + i * 60, t: '' }, 2: { t: base ? `advantage ${adv > 0 ? '+' : ''}${adv}` : `signal +${adv}`, c: adv > 0 ? 'ok' : 'bad' } }));
    els.push(barRow(`chance of ${a.slice(-1)}`, 450, 108 + i * 60, 260, { 0: { s: prob0[i], t: prob0[i].toFixed(2) }, 3: { s: prob1[i], t: prob1[i].toFixed(2) } }, 110));
  });
  els.push(say(base
    ? { 1: { t: 'Run the policy: three actions with returns 8, 6 and 1.' }, 2: { t: 'Subtract the average return, 5: good actions are positive, poor ones negative.' }, 3: { t: 'Raise the chance of A and B, lower C.' }, 4: { t: 'A clearer signal: faster learning with the improved policy.', c: 'ok' } }
    : { 1: { t: 'Run the policy: three actions with returns 8, 6 and 1.' }, 2: { t: 'Raw returns are all positive: every action looks good.', c: 'warn' }, 3: { t: 'All chances move only a little; even C is pushed up at first.', c: 'warn' }, 4: { t: 'A noisy signal: learning is slow.', c: 'warn' } }, 360));
  return { steps: 4, els };
}
export const policyGrad = S({ backdrop: backdrop([[450, 90, 'Policy: chance of each action']]), scenarios: () => [pgCase(true), pgCase(false)] });

// ======================= Part 5: large language models =======================

// llm-how: writing one token at a time; and the context window filling up
function tokenLoop() {
  const els = [], words = ['The', 'capital', 'of', 'France', 'is'];
  words.forEach((w, i) => els.push(stat('sc-chip', chip(w, 100), 40 + i * 110, 100)));
  els.push(el('sc-chip', chip('Paris', 100), { 0: { x: 590, y: 100, o: 0 }, 3: { o: 1, c: 'on' }, 4: { c: null } }));
  els.push(el('sc-chip', chip('.', 60), { 0: { x: 700, y: 100, o: 0 }, 5: { o: 1, c: 'on' }, 6: { c: null } }));
  els.push(el('sc-chip', chip('[stop]', 90), { 0: { x: 770, y: 100, o: 0 }, 6: { o: 1, c: 'good' } }));
  const cand = [['Paris', 0.82, '.', 0.90, '[stop]', 0.95], ['a', 0.06, ',', 0.05, 'It', 0.02], ['the', 0.04, '!', 0.02, 'The', 0.01]];
  cand.forEach((c, i) => els.push(barRow('', 140, 210 + i * 40, 320, { 2: { s: c[1], t: `${c[0]}  ${c[1]}` }, 4: { s: c[3], t: `${c[2]}  ${c[3]}` }, 6: { s: c[5], t: `${c[4]}  ${c[5]}` } }, 20)));
  els.push(stat('sc-lbl', text(0, 0, 'sc-col', 'Likelihood of each possible next token (top 3 shown)'), 160, 196));
  els.push(say({ 1: { t: 'The text so far is the prompt.' }, 2: { t: 'The model gives a likelihood for every possible next token.' }, 3: { t: '"Paris" is picked and joins the text.' }, 4: { t: 'The longer text goes back in; now "." is most likely.' }, 5: { t: '"." is added.' }, 6: { t: 'A stop token ends the reply.', c: 'ok' } }, 400));
  return { steps: 6, els };
}
function contextFull() {
  const els = [], LIMIT = 8;
  els.push(stat('sc-frame', box({ w: 880, h: 70, title: `Context window: room for ${LIMIT} blocks of text` }), 40, 90));
  const turns = ['System rules', 'User 1', 'Reply 1', 'User 2', 'Reply 2', 'User 3', 'Reply 3', 'User 4', 'Reply 4', 'User 5'];
  const placeAt = (k) => { const vis = Math.min(turns.length, [0, 4, 7, 8, 10][k]); return vis; };
  turns.forEach((t, i) => {
    const fr = {};
    for (let k = 0; k <= 4; k++) {
      const shown = placeAt(k), drop = Math.max(0, shown - LIMIT);
      if (i >= shown) fr[k] = { x: 52 + Math.min(i, 7) * 108, y: 122, o: 0 };
      else if (i > 0 && i <= drop) fr[k] = { x: 52 + (i - 1) * 108, y: 200, o: 0.35, c: 'bad' };
      else { const pos = i === 0 ? 0 : i - drop; fr[k] = { x: 52 + pos * 108, y: 122, o: 1, c: i === 0 ? 'on' : null }; }
    }
    els.push(el('sc-card', card({ w: 100, title: t }), fr));
  });
  els.push(say({ 1: { t: 'A chat fills the window turn by turn; everything is counted in tokens.' }, 2: { t: 'Near the limit.' }, 3: { t: 'Full: one more turn would not fit.', c: 'warn' }, 4: { t: 'The oldest turns are cut (bottom left); the model never sees them.', c: 'bad' } }, 320));
  return { steps: 4, els };
}
export const tokenByToken = S({ backdrop: backdrop(), scenarios: () => [tokenLoop(), contextFull()] });

export const prefillDecode = S({
  backdrop: backdrop([[40, 80, 'Prompt tokens'], [40, 240, 'Cache (kept between passes)'], [520, 80, 'Reply']]),
  scenarios: () => {
    const els = [];
    for (let i = 0; i < 12; i++) {
      els.push(el('sc-px', `<rect class="sc-pix" x="0" y="0" width="30" height="30" rx="4"/>`, { 0: { x: 40 + i * 36, y: 96, o: 1 }, 2: { c: 'on' }, 3: { c: null } }));
      els.push(el('sc-px', `<rect class="sc-pix edge" x="0" y="0" width="30" height="30" rx="4"/>`, { 0: { x: 40 + i * 36, y: 256, o: 0 }, 2: { o: 1 } }));
    }
    for (let j = 0; j < 3; j++) {
      els.push(el('sc-px', `<rect class="sc-pix edge" x="0" y="0" width="30" height="30" rx="4"/>`, { 0: { x: 40 + (12 + j) * 36 - 432, y: 292, o: 0 }, [j + 4]: { o: 1 } }));
      els.push(el('sc-chip', chip(['It', 'arrives', 'tomorrow'][j], 110), { 0: { x: 520 + j * 120, y: 96, o: 0 }, [j + 3]: { o: 1, c: 'on' }, [j + 4]: { c: null } }));
    }
    els.push(el('sc-ttft', live('sc-anst'), { 0: { x: 520, y: 160, t: '' }, 3: { t: 'Time to first token ends here' } }));
    els.push(el('sc-phase', live('sc-big'), { 0: { x: 520, y: 220, t: '' }, 2: { t: 'Prefill: all at once' }, 4: { t: 'Decode: one per pass' }, 6: { t: 'Reply complete', c: 'ok' } }));
    els.push(say({ 1: { t: 'The prompt arrives: system message, history and question.' }, 2: { t: 'Prefill reads every prompt token in one go and builds the cache; limited by arithmetic speed.' }, 3: { t: 'The first token appears.' }, 4: { t: 'Decode writes one token per pass, reusing the cache; limited by memory speed.' }, 5: { t: 'Each new token adds one entry to the cache.' }, 6: { t: 'It stops at an end-of-text token or the length limit.', c: 'ok' } }, 420));
    return [{ steps: 6, els }];
  },
});

// llm-tokens: byte-pair encoding merges, and sampling with temperature
export const bpe = S({
  backdrop: backdrop([[40, 80, 'Each word as tokens (_ marks the end of a word)']]),
  scenarios: () => {
    const words = { low: [['l', 'o', 'w', '_'], ['lo', 'w', '_'], ['low', '_'], ['low', '_'], ['low', '_'], ['low', '_']],
      lower: [['l', 'o', 'w', 'e', 'r', '_'], ['lo', 'w', 'e', 'r', '_'], ['low', 'e', 'r', '_'], ['low', 'e', 'r', '_'], ['low', 'e', 'r', '_'], ['low', 'e', 'r', '_']],
      newest: [['n', 'e', 'w', 'e', 's', 't', '_'], ['n', 'e', 'w', 'e', 's', 't', '_'], ['n', 'e', 'w', 'e', 's', 't', '_'], ['n', 'e', 'w', 'es', 't', '_'], ['n', 'e', 'w', 'est', '_'], ['n', 'e', 'w', 'est_']],
      widest: [['w', 'i', 'd', 'e', 's', 't', '_'], ['w', 'i', 'd', 'e', 's', 't', '_'], ['w', 'i', 'd', 'e', 's', 't', '_'], ['w', 'i', 'd', 'es', 't', '_'], ['w', 'i', 'd', 'est', '_'], ['w', 'i', 'd', 'est_']] };
    const els = [];
    Object.entries(words).forEach(([, st], r) => {
      for (let slot = 0; slot < 7; slot++) {
        const fr = {};
        st.forEach((toks, k) => {
          let x = 40; for (let j = 0; j < slot && j < toks.length; j++) x += (toks[j].length + 2) * 8 + 12;
          const prev = k ? st[k - 1] : toks;
          fr[k + 1 > 1 ? k : 0] = slot < toks.length ? { x, y: 100 + r * 56, o: 1, t: `[${toks[slot]}]`, c: k && toks[slot] !== prev[slot] && toks[slot].length > 1 ? 'on' : null } : { x: 40, y: 100 + r * 56, o: 0, t: '' };
        });
        els.push(el('sc-tok', `<rect class="sc-chipbg" x="0" y="0" width="0" height="0"/><text class="sc-mono sc-t" x="0" y="20"></text>`, fr));
      }
    });
    els.push(el('sc-merge', live('sc-big'), { 0: { x: 560, y: 140, t: '' }, 1: { t: 'merge l + o → lo' }, 2: { t: 'merge lo + w → low' }, 3: { t: 'merge e + s → es' }, 4: { t: 'merge es + t → est' }, 5: { t: 'merge est + _ → est_', c: 'ok' } }));
    els.push(say({ 1: { t: '"l o" is the most frequent neighbouring pair, so it becomes one token.' }, 2: { t: 'Merged tokens can merge again: lo plus w became low.' }, 3: { t: 'Next most frequent pair: e and s.' }, 4: { t: 'es and t merge.' }, 5: { t: '"newest" now needs four tokens instead of seven.', c: 'ok' } }, 360, 40));
    return [{ steps: 5, els }];
  },
});
function sampleCase(hot) {
  const toks = ['blue', 'grey', 'clear', 'green'], scores = [3.0, 2.0, 1.0, 0.5];
  const p = hot ? [0.51, 0.26, 0.13, 0.10] : [0.86, 0.12, 0.02, 0.01];
  const keep = hot ? 3 : 2;
  const els = [stat('sc-ctx', text(0, 0, 'sc-big', '"The sky today is ___"'), 40, 110)];
  toks.forEach((t, i) => els.push(barRow(t, 40, 150 + i * 44, 400, { 1: { s: scores[i] / 3.5, t: `score ${scores[i].toFixed(1)}` }, 2: { s: p[i], t: p[i].toFixed(2) }, 3: i < keep ? { c: null } : { c: 'bad', s: p[i] }, 4: i === (hot ? 2 : 0) ? { c: 'ok' } : {} }, 100)));
  els.push(el('sc-pick', live('sc-big'), { 0: { x: 640, y: 210, t: '' }, 4: { t: `picked: "${hot ? 'clear' : 'blue'}"`, c: 'ok' } }));
  els.push(say({ 1: { t: 'The model gives one score per token in the vocabulary.' }, 2: { t: hot ? 'Temperature 1.5 flattens the choices: 0.51, 0.26, 0.13, 0.10.' : 'Temperature 0.5 sharpens the choices: 0.86 for "blue".' },
    3: { t: hot ? 'Top-p 0.9: keep tokens until they add up to 0.9 (three here).' : 'Top-p 0.9: two tokens already add up to more than 0.9.' }, 4: { t: hot ? 'A less likely token can win: more varied text.' : 'Almost always "blue": predictable text.', c: 'ok' } }, 420));
  return { steps: 4, els };
}
export const sampling = S({ backdrop: backdrop(), scenarios: () => [sampleCase(false), sampleCase(true)] });

// llm-design: the design workflow fills a decision sheet
export const designFlow = S({
  backdrop: backdrop(),
  scenarios: () => {
    const st = [['Fix constraints', 'one laptop GPU, 1 week, 100 MB of text'], ['Tokeniser', 'chosen; your text counts as about 25 million tokens'], ['Pick settings', 'width, depth, heads, context'], ['Estimate memory', 'for training and for use'], ['Plan training tokens', 'about 20 per parameter to start'], ['Run experiments', 'one change at a time; record results']];
    const els = [];
    st.forEach(([t], i) => els.push(el('sc-card', card({ w: 200, title: t }), { 0: { x: 40, y: 90 + i * 56, o: 0.35 }, [i + 1]: { o: 1, c: 'on' }, [i + 2]: { c: 'good' } })));
    els.push(stat('sc-frame', box({ w: 560, h: 360, title: 'Design sheet' }), 360, 80));
    st.forEach(([t, s], i) => els.push(el('sc-hist', text(0, 0, 'sc-small', `${t}: ${s}`), { 0: { x: 376, y: 130 + i * 40, o: 0 }, [i + 1]: { o: 1 } })));
    els.push(say({ 1: { t: 'Start from the limits you cannot change.' }, 3: { t: 'The settings decide the parameter count.' }, 4: { t: 'Check the memory before training anything.' }, 6: { t: 'Then test one change at a time.', c: 'ok' } }, 480));
    return [{ steps: 6, els }];
  },
});

// llm-train-laptop: a character model learns from three-character windows
export const charTrain = S({
  backdrop: backdrop([[40, 80, 'Training text'], [40, 260, 'Loss over training steps']]),
  scenarios: () => {
    const textS = 'hello world', els = [];
    [...textS].forEach((ch, i) => els.push(el('sc-ch', `<rect class="sc-chipbg" x="0" y="0" width="34" height="34" rx="6"/><text class="sc-mono" x="17" y="22" text-anchor="middle">${ch === ' ' ? '␣' : esc(ch)}</text>`, { 0: { x: 40 + i * 40, y: 96, o: 1 }, 1: i < 3 ? { c: 'on' } : i === 3 ? { c: 'warn' } : {}, 5: {} })));
    els.push(el('sc-win', `<rect class="sc-window" x="0" y="0" width="118" height="44" rx="6"/>`, { 0: { x: 35, y: 91, o: 0 }, 1: { o: 1 } }));
    els.push(el('sc-pred', live('sc-anst'), { 0: { x: 520, y: 110, t: '' }, 1: { t: 'In: "hel"  →  real next: "l"' }, 2: { t: 'Model guesses: "x" 0.20, "l" 0.08 …', c: 'warn' }, 3: { t: 'Loss is high: "l" got only 0.08', c: 'warn' }, 4: { t: 'Weights updated along the schedule', c: null }, 5: { t: 'After many steps: "l" gets 0.70', c: 'ok' } }));
    const loss = [3.2, 2.6, 2.1, 1.7, 1.4, 1.2, 1.1], X = (i) => 70 + i * 70, Y = (v) => 440 - (v / 3.5) * 150;
    els.push(stat('sc-axes', axes(440, 150, 'steps', 'loss'), 70, 290));
    series(els, loss, X, Y, [1, 3, 4, 5, 5, 5, 5]);
    els.push(say({ 1: { t: 'Three characters in, the next character out.' }, 2: { t: 'The model scores every character in the vocabulary.' }, 3: { t: 'Cross-entropy measures how unlikely the real character was.' }, 4: { t: 'Backpropagate and update the weights.' }, 5: { t: 'Thousands of steps later the loss has fallen.', c: 'ok' } }, 490));
    return [{ steps: 5, els }];
  },
});

// llm-embed-train: a similarity table where training raises the diagonal
export const embedTrain = S({
  backdrop: backdrop([[200, 90, 'Answers']]),
  scenarios: () => {
    const qs = ['Q1: reset password?', 'Q2: opening hours?', 'Q3: refund time?'], as = ['A1', 'A2', 'A3'];
    const before = [[0.41, 0.36, 0.39], [0.33, 0.38, 0.35], [0.37, 0.34, 0.45]], after = [[0.82, 0.14, 0.18], [0.12, 0.79, 0.16], [0.17, 0.11, 0.85]];
    const els = [];
    as.forEach((a, j) => els.push(stat('sc-h', text(0, 0, 'sc-id', a, 'middle'), 270 + j * 110, 116)));
    qs.forEach((q, i) => {
      els.push(stat('sc-h', text(0, 0, 'sc-id', q), 40, 156 + i * 56));
      as.forEach((_, j) => els.push(el('sc-qcell', `<rect class="sc-cardbg" x="0" y="0" width="96" height="44" rx="8"/><text class="sc-big sc-t" x="48" y="30" text-anchor="middle"></text>`,
        { 0: { x: 222 + j * 110, y: 128 + i * 56, t: '' }, 2: { t: before[i][j].toFixed(2), c: i === j ? 'on' : null }, 4: { t: after[i][j].toFixed(2), c: i === j ? 'good' : null } })));
    });
    els.push(say({ 1: { t: 'Pairs that should be close: each question with its own answer.' }, 2: { t: 'Embed both sides with the same network and compare every pair (cosine similarity).' }, 3: { t: 'Own answers (diagonal) should score higher than the others.', c: 'warn' }, 4: { t: 'After training: own answers close, the others far.', c: 'ok' } }, 360, 40));
    return [{ steps: 4, els }];
  },
});

// llm-finetune: LoRA on a frozen 4-bit model; DPO from chosen and rejected answers
export const lora = S({
  backdrop: backdrop(),
  scenarios: () => {
    const els = [];
    els.push(el('sc-big-model', box({ w: 420, h: 220, title: 'Base model: frozen', lines: ['all original weights, not changed'] }), { 0: { x: 40, y: 90 }, 1: { c: 'dimbox' } }));
    els.push(el('sc-q', live('sc-anst'), { 0: { x: 56, y: 170, t: '' }, 1: { t: 'stored in 4-bit: about a quarter of the memory' } }));
    els.push(el('sc-card', card({ w: 180, title: 'LoRA adapter', sub: 'small, the only part that learns' }), { 0: { x: 500, y: 150, o: 0 }, 2: { o: 1, c: 'on' }, 4: { c: 'good' } }));
    ['support email 1', 'support email 2', 'support email 3'].forEach((t, i) => els.push(el('sc-chip', chip(t, 150), { 0: { x: 740, y: 100 + i * 40, o: 0 }, 3: { o: 1, x: 520, y: 210 + i * 28 }, 4: { o: 0 } })));
    els.push(say({ 1: { t: 'The base model is frozen and compressed to 4-bit once, when it loads.' }, 2: { t: 'A small adapter is added beside it.' }, 3: { t: 'Training examples flow through the whole model...' }, 4: { t: '...but only the adapter\'s small matrices change.', c: 'ok' } }, 400));
    return [{ steps: 4, els }];
  },
});
export const dpo = S({
  backdrop: backdrop(),
  scenarios: () => {
    const els = [];
    els.push(stat('sc-card', card({ w: 420, title: 'Prompt: "Explain overfitting simply"' }), 40, 90));
    els.push(el('sc-card', card({ w: 420, title: 'Chosen by people', sub: '"It memorises the examples instead of learning the rule."' }), { 0: { x: 40, y: 150, o: 0 }, 1: { o: 1, c: 'good' } }));
    els.push(el('sc-card', card({ w: 420, title: 'Rejected', sub: '"Overfitting is when variance dominates bias in…"' }), { 0: { x: 40, y: 210, o: 0 }, 1: { o: 1, c: 'bad' } }));
    els.push(barRow('chosen', 520, 160, 200, { 2: { s: 0.5, t: 'same as reference' }, 3: { s: 0.75, t: 'raised' } }, 80));
    els.push(barRow('rejected', 520, 220, 200, { 2: { s: 0.5, t: 'same as reference' }, 3: { s: 0.25, t: 'lowered' } }, 80));
    els.push(stat('sc-lbl', text(0, 0, 'sc-col', 'How much the tuned model prefers each answer'), 520, 140));
    els.push(say({ 1: { t: 'A prompt with two answers: one people chose, one they rejected.' }, 2: { t: 'Compare with the frozen reference model, the starting copy.' }, 3: { t: 'Raise the chosen answer, lower the rejected one.' }, 4: { t: 'The tuned model now prefers the answers people choose.', c: 'ok' } }, 360));
    return [{ steps: 4, els }];
  },
});

// llm-eval: benchmark contamination inflates a score
export const contamination = S({
  backdrop: backdrop(),
  scenarios: () => {
    const els = [];
    els.push(stat('sc-frame', box({ w: 240, h: 150, title: 'Public benchmark', lines: ['test questions and answers'] }), 40, 90));
    els.push(stat('sc-frame', box({ w: 240, h: 150, title: 'Web crawl', lines: ['training data for a new model'] }), 360, 90));
    els.push(el('sc-chip', chip('copied answers', 140), { 0: { x: 60, y: 180, o: 0 }, 2: { o: 1, x: 380, y: 180, c: 'bad' } }));
    els.push(barRow('Benchmark score', 40, 300, 400, { 3: { s: 0.92, t: '92%', c: 'warn' } }, 170));
    els.push(barRow('Fresh held-out test', 40, 340, 400, { 4: { s: 0.70, t: '70%' } }, 170));
    els.push(say({ 1: { t: 'A standard benchmark is published online.' }, 2: { t: 'Its questions and answers leak into the training crawl.', c: 'bad' }, 3: { t: 'The model scores very well: it has seen the answers.', c: 'warn' }, 4: { t: 'On fresh questions it does worse: the first score was inflated.', c: 'bad' } }, 430));
    return [{ steps: 4, els }];
  },
});

// llm-hardware: does the model fit in GPU memory?
export const gpuFit = S({
  backdrop: backdrop([[40, 80, 'GPU memory (VRAM) for an 8-billion-parameter model']]),
  scenarios: () => {
    const els = [], X0 = 40, PX = 34, cap = 24;
    els.push(stat('sc-cap', `<rect class="sc-track" x="0" y="0" width="${cap * PX}" height="46" rx="6"/><line class="sc-thr-l" x1="${cap * PX}" y1="-10" x2="${cap * PX}" y2="56"/><text class="sc-thr-t" x="${cap * PX - 4}" y="-14" text-anchor="end">limit 24 GB</text>`, X0, 120));
    const seg = (label, cls, x, w) => `<rect class="${cls}" x="0" y="0" width="${w}" height="46" rx="6"/><text class="sc-small" x="8" y="28">${esc(label)}</text>`;
    els.push(el('sc-seg-w', seg('Weights 16 GB (16-bit)', 'sc-segw', 0, 16 * PX), { 0: { x: X0, y: 120, o: 0 }, 1: { o: 1 }, 4: { o: 0 } }));
    els.push(el('sc-seg-w', seg('Weights 4 GB (4-bit)', 'sc-segw', 0, 4 * PX), { 0: { x: X0, y: 120, o: 0 }, 4: { o: 1, c: 'good' } }));
    els.push(el('sc-seg-c', seg('Cache 8 GB', 'sc-segc', 0, 8 * PX), { 0: { x: X0 + 16 * PX, y: 190, o: 0 }, 2: { o: 1 }, 4: { x: X0 + 4 * PX, y: 120 } }));
    els.push(el('sc-seg-k', seg('Work 2 GB', 'sc-segk', 0, 2 * PX), { 0: { x: X0 + 24 * PX, y: 190, o: 0 }, 3: { o: 1 }, 4: { x: X0 + 12 * PX, y: 120 } }));
    els.push(el('sc-tot', live('sc-big'), { 0: { x: 40, y: 300, t: '' }, 1: { t: '8 billion × 2 bytes = 16 GB' }, 3: { t: '16 + 8 + 2 = 26 GB: does not fit', c: 'bad' }, 4: { t: '4 + 8 + 2 = 14 GB: fits', c: 'ok' } }));
    els.push(say({ 1: { t: 'The weights alone take 16 GB in 16-bit.' }, 2: { t: 'The cache grows with context length and users; it spills past the first row.' }, 3: { t: 'With working space the job needs more than the card has.', c: 'bad' }, 4: { t: 'First thing to try: fewer bits per weight. 8 billion × half a byte = 4 GB.', c: 'ok' } }, 400));
    return [{ steps: 4, els }];
  },
});

// llm-local: speculative decoding
export const specDecode = S({
  backdrop: backdrop([[40, 80, 'Text so far'], [40, 200, 'Draft model guesses (small, fast)'], [40, 320, 'Large model checks them in one pass']]),
  scenarios: () => {
    const els = [];
    ['The', 'meeting', 'is'].forEach((w, i) => els.push(stat('sc-chip', chip(w, 100), 40 + i * 110, 96)));
    const guesses = [['at', true], ['ten', true], ['tomorrow', true], ['night', false]];
    guesses.forEach(([w, ok], i) => {
      els.push(el('sc-chip', chip(w, 100), { 0: { x: 40 + i * 110, y: 216, o: 0 }, 1: { o: 1, c: 'on' }, 2: { c: ok ? 'good' : 'bad' }, 3: ok ? { x: 370 + i * 110, y: 96, c: null } : { o: 0.3 } }));
    });
    els.push(el('sc-chip', chip('morning', 100), { 0: { x: 40 + 3 * 110, y: 336, o: 0 }, 2: { o: 1, c: 'on' }, 3: { x: 370 + 3 * 110, y: 96, c: null } }));
    els.push(el('sc-chk', live('sc-anst'), { 0: { x: 40, y: 380, t: '' }, 2: { t: '✓ at  ✓ ten  ✓ tomorrow  ✕ night: the large model writes "morning" instead' } }));
    els.push(say({ 1: { t: 'The small draft model guesses four tokens ahead.' }, 2: { t: 'The large model checks all four in one pass; the fourth guess is wrong.' }, 3: { t: 'Four tokens added for one large-model pass, same text as the large model alone.', c: 'ok' } }, 450));
    return [{ steps: 3, els }];
  },
});

// llm-paradigms: catastrophic forgetting, and replay
function forgetCase(replay) {
  const els = [];
  els.push(barRow('Skill on task A', 40, 150, 500, { 1: { s: 0.9, t: '90%' }, 2: replay ? { s: 0.86, t: '86%' } : { s: 0.35, t: '35%', c: 'bad' } }, 160));
  els.push(barRow('Skill on task B', 40, 200, 500, { 0: { s: 0.1, t: '10%' }, 2: { s: 0.88, t: '88%' } }, 160));
  els.push(el('sc-mix', live('sc-anst'), { 0: { x: 40, y: 280, t: '' }, 2: replay ? { t: 'Training mix: task B plus a sample of task A', c: 'ok' } : { t: 'Training data: task B only', c: 'warn' } }));
  els.push(say(replay
    ? { 1: { t: 'Train on task A: the model does well on A.' }, 2: { t: 'Replay a sample of A while training on B.' }, 3: { t: 'Both skills are kept.', c: 'ok' } }
    : { 1: { t: 'Train on task A: the model does well on A.' }, 2: { t: 'Train only on task B: the weights move to suit B.', c: 'warn' }, 3: { t: 'Performance on A falls: the old skill was overwritten.', c: 'bad' } }, 380));
  return { steps: 3, els };
}
export const forgetting = S({ backdrop: backdrop(), scenarios: () => [forgetCase(true), forgetCase(false)] });

// llm-scale: training memory and the tool that fixes each problem
export const scaleTools = S({
  backdrop: backdrop([[40, 80, 'Training memory, made-up sizes for the picture']]),
  scenarios: () => {
    const els = [], X0 = 40, PX = 8, cap = 80;
    els.push(stat('sc-cap', `<line class="sc-thr-l" x1="${cap * PX}" y1="-10" x2="${cap * PX}" y2="200"/><text class="sc-thr-t" x="${cap * PX - 4}" y="-14" text-anchor="end">one GPU</text>`, X0, 120));
    const parts = [['Weights', 16, 'sc-segw'], ['Gradients', 16, 'sc-segc'], ['Optimiser state', 32, 'sc-segk'], ['Activations', 40, 'sc-segc']];
    let x = 0;
    parts.forEach(([t, v, cls], i) => {
      const seg = `<rect class="${cls}" x="0" y="0" width="${v * PX}" height="46" rx="6"/><text class="sc-small" x="8" y="28">${t}</text>`;
      const fr = { 0: { x: X0 + x, y: 120, o: 0 }, 1: { o: 1 } };
      if (t === 'Activations') fr[3] = { o: 0.25 };
      els.push(el('sc-seg', seg, fr)); x += v * PX;
    });
    els.push(el('sc-seg', `<rect class="sc-segc" x="0" y="0" width="${10 * PX}" height="46" rx="6"/><text class="sc-small" x="8" y="28">Activations</text>`, { 0: { x: X0 + 64 * PX, y: 190, o: 0 }, 3: { o: 1, c: 'good' } }));
    els.push(el('sc-tot', live('sc-big'), { 0: { x: 40, y: 290, t: '' }, 1: { t: 'Too big for one GPU', c: 'bad' }, 3: { t: 'Gradient checkpointing: activations shrink', c: 'ok' } }));
    els.push(el('sc-tool', live('sc-anst'), { 0: { x: 40, y: 330, t: '' }, 2: { t: 'Activations are the largest part' }, 4: { t: 'If weights plus optimiser still do not fit: FSDP or ZeRO, or LoRA and QLoRA' } }));
    els.push(say({ 1: { t: 'Estimate memory: weights, gradients, optimiser state, activations.' }, 2: { t: 'Find the biggest part first.' }, 3: { t: 'Checkpointing recomputes activations instead of storing them all.' }, 4: { t: 'Reach for the next tool only when the estimate says so.', c: 'ok' } }, 420));
    return [{ steps: 4, els }];
  },
});

// dl-neural-nets: one neuron is a straight line y = ax + b; ReLU bends it; added bent lines make a curve (all values computed)
export const linesToCurve = S({
  backdrop: backdrop(),
  scenarios: () => {
    const xs = [-3, -2, -1, 0, 1, 2, 3], ys = xs.map((x) => Math.abs(x));
    const X = scale(-3.5, 3.5, 70, 590), Y = scale(-1, 4, 430, 80);
    const relu = (v) => Math.max(0, v), mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
    const mae = (f) => mean(xs.map((x, i) => Math.abs(f(x) - ys[i])));
    const avg = mean(ys), lineF = (x) => 1 * x + 0, aF = (x) => relu(1 * x + 0), bF = (x) => relu(-1 * x + 0), sumF = (x) => 1 * aF(x) + 1 * bF(x) + 0;
    const curve = (f, lo = -3.5, hi = 3.5) => { const p = []; for (let x = lo; x <= hi + 1e-9; x += 0.25) p.push([X(x), Y(Math.max(-1, Math.min(4, f(x))))]); return p; };
    const els = [stat('sc-ax', `<line class="sc-axis" x1="${X(-3.5)}" y1="${Y(0)}" x2="${X(3.5)}" y2="${Y(0)}"/><line class="sc-axis" x1="${X(0)}" y1="${Y(-1)}" x2="${X(0)}" y2="${Y(4)}"/>${[-3, -2, -1, 1, 2, 3].map((v) => text(X(v), Y(0) + 18, 'sc-small', String(v), 'middle')).join('')}${text(X(3.5), Y(0) - 8, 'sc-small', 'x', 'end')}`, 0, 0)];
    els.push(el('sc-l1', poly(curve(lineF, -1, 3.5)), { 0: { x: 0, y: 0, o: 0 }, 2: { o: 1 }, 3: { o: 0.25, c: 'dim' } }));
    els.push(el('sc-flat', poly(curve(() => avg)), { 0: { x: 0, y: 0, o: 0 }, 3: { o: 1, c: 'bad' }, 4: { o: 0.25, c: 'dim' } }));
    els.push(el('sc-a', poly(curve(aF)), { 0: { x: 0, y: 0, o: 0 }, 4: { o: 1, c: 'c1' }, 6: { o: 0.3, c: 'dim' } }));
    els.push(el('sc-b', poly(curve(bF)), { 0: { x: 0, y: 0, o: 0 }, 5: { o: 1, c: 'c3' }, 6: { o: 0.3, c: 'dim' } }));
    els.push(el('sc-sum', poly(curve(sumF)), { 0: { x: 0, y: 0, o: 0 }, 6: { o: 1, c: 'thick' } }));
    els.push(el('sc-hinge', `<circle class="sc-ring" cx="0" cy="0" r="10"/>`, { 0: { x: X(0), y: Y(0), o: 0 }, 4: { o: 1 }, 6: { o: 0 } }));
    xs.forEach((x, i) => els.push(el('sc-pt', dot(6), { 0: { x: X(x), y: Y(ys[i]), o: 0, c: 'c0' }, 1: { o: 1 } })));
    els.push(el('sc-eq', live('sc-anst'), { 0: { x: 640, y: 120, t: '' }, 1: { t: 'Seven points: high at both ends,\nlow in the middle' },
      2: { t: `y = 1 × x + 0\nerror: ${mae(lineF).toFixed(2)} on average` }, 3: { t: `Best straight line: y = 0 × x + ${avg.toFixed(2)}\nerror: ${mae(() => avg).toFixed(2)} on average`, c: 'warn' },
      4: { t: 'A = ReLU(1 × x + 0)\nhinge at x = 0' }, 5: { t: 'A = ReLU(1 × x + 0)\nB = ReLU(−1 × x + 0)' }, 6: { t: `output = 1 × A + 1 × B + 0\nerror: ${mae(sumF).toFixed(2)} on average`, c: 'ok' } }));
    els.push(stat('sc-key', text(0, 0, 'sc-small', 'Every piece is weight × x + bias: a straight line, y = ax + b.'), 640, 230));
    els.push(say({ 1: { t: 'No single straight line can follow this V.' }, 2: { t: 'One neuron without activation is the line y = ax + b: here a = 1, b = 0.' }, 3: { t: 'The best a straight line can do is flat through the middle.', c: 'warn' },
      4: { t: 'ReLU bends neuron A at its hinge: 0 on the left, the line on the right.' }, 5: { t: 'Neuron B is bent the other way.' }, 6: { t: 'The next layer adds the bent lines: together they fit every point.', c: 'ok' } }, 490, 40));
    return [{ steps: 6, els }];
  },
});
