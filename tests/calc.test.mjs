// Unit tests for the calculator formulas (SEO-05A, SEO-05B, SEO-05C): node tests/calc.test.mjs (also part of npm test).
// The browser and the build use the same file, public/assets/calc-logic.js, so these numbers are what the pages show.
import '../public/assets/calc-logic.js';

const C = globalThis.AIQPCalc;
const problems = [];
let checks = 0;
const eq = (name, got, want, tol = 1e-9) => { checks++; if (typeof want === 'number' ? Math.abs(got - want) > tol * Math.max(1, Math.abs(want)) : got !== want) problems.push(`${name}: got ${got}, want ${want}`); };
const ok = (name, cond, detail = '') => { checks++; if (!cond) problems.push(`${name}${detail ? ': ' + detail : ''}`); };
const run = (id, over) => C.run(id, { ...C.defaults(C.defs[id]), ...over });
const VRAM = 'llm-vram-calculator', LORA = 'lora-parameter-calculator';

// ---- GPU memory: weights = parameters × bits ÷ 8 ----
let o = run(VRAM, { params: 8, bits: 16, runtime: 0 });
eq('8B FP16 weights', o.result.weights, 16e9);
eq('8B FP16 total without allowance', o.result.total, 16e9);
o = run(VRAM, { params: 8, bits: 32, runtime: 0 }); eq('8B FP32 weights', o.result.weights, 32e9);
o = run(VRAM, { params: 8, bits: 8, runtime: 0 }); eq('8B INT8 weights', o.result.weights, 8e9);
o = run(VRAM, { params: 7, bits: 4, runtime: 0 }); eq('7B 4-bit weights (lesson llm-finetune: 3.5 GB)', o.result.weights, 3.5e9);
o = run(VRAM, { params: 7, bits: 16, runtime: 0 }); eq('7B FP16 weights (lesson llm-finetune: 14 GB)', o.result.weights, 14e9);
// Quantization metadata: 0.5 extra bits per weight (a format averaging 4.5 bits per weight).
o = run(VRAM, { params: 8, bits: 4, extraBits: 0.5, runtime: 0 }); eq('8B 4-bit metadata', o.result.meta, 0.5e9); eq('8B 4.5 bits total', o.result.total, 4.5e9);
// GB against GiB: 24 GiB is 25.77 GB; 16e9 bytes is 14.90 GiB.
o = run(VRAM, { vram: 24, vramUnit: 'GiB' }); eq('24 GiB in bytes', o.result.available, 24 * 1073741824);
ok('GiB shown', C.format.bytes(16e9) === '16.00 GB (14.90 GiB)', C.format.bytes(16e9));
ok('GB of 24 GiB', C.format.bytes(24 * 1073741824) === '25.77 GB (24.00 GiB)', C.format.bytes(24 * 1073741824));
// KV cache, lesson llm-hardware example: 32 layers, 8 KV heads, head 128, 8,192 tokens, 16-bit: 131,072 bytes per token, 1,073,741,824 bytes.
o = run(VRAM, { params: 8, bits: 4, runtime: 1, vram: 24, kv: true });
eq('KV bytes per token', o.result.kvPerToken, 131072); eq('KV bytes', o.result.kv, 1073741824);
eq('lesson total 4 + 1.07 + 1 GB', o.result.total, 4e9 + 1073741824 + 1e9);
o = run(VRAM, { kv: true, batch: 4, kvBits: 8 }); eq('KV scales with batch and precision', o.result.kv, 1073741824 * 4 / 2);
// Fit and shortage.
o = run(VRAM, { params: 8, bits: 16, runtime: 1, vram: 24 }); ok('8B FP16 fits 24 GB', o.view.status === 'ok'); eq('remaining 7 GB', o.result.remaining, 7e9); eq('share used', o.result.used, 17 / 24 * 100);
o = run(VRAM, { params: 70, bits: 16, runtime: 1, vram: 80 }); ok('70B FP16 does not fit 80 GB', o.view.status === 'bad'); eq('shortage 61 GB', -o.result.remaining, 61e9);
ok('shortage row label', o.view.rows.some((r) => r[0] === 'Shortage'));
// KV off: KV fields are not validated.
o = run(VRAM, { kv: false, layers: -5 }); ok('KV fields ignored when off', o.ok);
o = run(VRAM, { kv: true, layers: -5 }); ok('KV layers validated when on', !o.ok && o.errors.layers);
// Invalid and extreme inputs.
for (const [name, over, field] of [['empty', { params: '' }, 'params'], ['text', { params: 'abc' }, 'params'], ['negative', { params: -1 }, 'params'], ['zero GPU', { vram: 0 }, 'vram'], ['too large', { params: 1e6 }, 'params'],
  ['fractional layers', { kv: true, layers: 2.5 }, 'layers'], ['unknown precision', { bits: 3 }, 'bits'], ['Infinity', { params: 'Infinity' }, 'params']]) {
  o = run(VRAM, over); ok(`invalid ${name}`, !o.ok && !!o.errors[field], JSON.stringify(o.errors));
}
o = run(VRAM, { params: 0.001, bits: 4, runtime: 0, vram: 0.001 }); ok('tiny model shown in KB (SEO-05B: sizes under 1 MB switch to KB/KiB)', o.ok && o.view.rows[0][1] === '500.00 KB (488.28 KiB)', o.view && o.view.rows[0][1]);
o = run(VRAM, { params: 10000, bits: 32, kv: true, layers: 1000, kvHeads: 1024, headDim: 8192, seq: 10000000, batch: 4096, kvBits: 32, runtime: 100000, vram: 0.001 });
ok('extreme inputs stay finite', o.ok && !JSON.stringify([o.view.rows, o.view.inputs, o.view.verdict]).match(/NaN|Infinity|e\+/), JSON.stringify(o.view.rows));
o = run(VRAM, { params: 0.5, runtime: 0 }); ok('fractional parameters', o.ok && o.result.weights === 1e9);

// ---- LoRA: rank × (input + output) per matrix ----
o = run(LORA, { rank: 8, in1: 4096, out1: 4096, count1: 1, layers: 1 }); eq('rank 8, 4,096 × 4,096 (lesson: 65,536)', o.result.adapter, 65536); eq('share of the matrix 0.39%', o.result.targetedShare, 65536 / 16777216 * 100);
o = run(LORA, {}); eq('default: rank 16, 2 square matrices, 32 layers (lesson: 8,388,608)', o.result.adapter, 8388608);
eq('FP16 adapter bytes (lesson: 16,777,216)', o.result.mem16, 16777216); eq('FP32 adapter bytes', o.result.mem32, 33554432);
eq('share of a 7B base', o.result.share, 8388608 / 7e9 * 100);
eq('Adam states: two 32-bit values per parameter', o.result.adamStates, 8388608 * 8); eq('full fine-tuning rule of thumb 16 bytes (7B: 112 GB)', o.result.fullState, 112e9); eq('gradients at 16-bit', o.result.grads, 8388608 * 2);
o = run(LORA, { rank: 16, in1: 4096, out1: 1024, count1: 1, layers: 1 }); eq('non-square 4,096 × 1,024 (lesson: 81,920)', o.result.adapter, 81920);
o = run(LORA, { prec: 32, adam: true }); eq('FP32 gradients', o.result.grads, 8388608 * 4); eq('optimizer states do not depend on adapter precision', o.result.adamStates, 8388608 * 8);
o = run(LORA, { adam: false }); ok('no optimizer rows when off', o.ok && o.result.adamStates === 0 && !o.view.rows.some((r) => r[0].startsWith('Adam')));
// Multiple groups: 2 × 4,096², 2 × (4,096 → 1,024), 2 × (4,096 → 14,336), 1 × (14,336 → 4,096), rank 16, 32 layers.
o = run(LORA, { count2: 2, count3: 2, count4: 1 });
eq('four groups per layer', o.result.perLayer, 16 * (8192 * 2 + 5120 * 2 + 18432 * 2 + 18432));
eq('four groups in 32 layers', o.result.adapter, 16 * (8192 * 2 + 5120 * 2 + 18432 * 2 + 18432) * 32);
ok('one row per active group', o.view.rows.filter((r) => r[0].startsWith('Group')).length === 4);
// Presets apply valid values.
for (const [label, p] of C.defs[LORA].presets) { o = run(LORA, p); ok(`preset ${label}`, o.ok); }
for (const [label, p] of C.defs[VRAM].presets) { o = run(VRAM, p); ok(`preset ${label}`, o.ok); }
// Invalid LoRA inputs.
for (const [name, over, field] of [['rank 0', { rank: 0 }, 'rank'], ['fractional rank', { rank: 2.5 }, 'rank'], ['rank at the matrix size', { rank: 4096 }, 'rank'], ['negative dimension', { in1: -4 }, 'in1'],
  ['no active group', { count1: 0 }, 'count1'], ['adapter bigger than base', { base: 0.001 }, 'base'], ['empty layers', { layers: '' }, 'layers']]) {
  o = run(LORA, over); ok(`LoRA invalid ${name}`, !o.ok && !!o.errors[field], JSON.stringify(o.errors));
}
o = run(LORA, { rank: 1, in1: 1000000, out1: 1000000, count1: 64, layers: 1000, base: 10000 }); ok('LoRA extreme stays finite', o.ok && !JSON.stringify([o.view.rows, o.view.inputs, o.view.verdict]).match(/NaN|Infinity|e\+/), JSON.stringify(o.view && o.view.rows));
// Copy text holds inputs, rows and caveat.
o = run(LORA, {}); const t = C.text(LORA, o); ok('copy text', t.includes('Trainable adapter parameters: 8,388,608') && t.includes('not the total training memory'), t);

// ======== SEO-05B: forecast error (Forecasting: Principles and Practice 3rd ed., section 5.8) ========
const FC = 'forecast-error-calculator', EMB = 'embedding-storage-calculator';
const clean = (o) => !JSON.stringify([o.view.rows, o.view.inputs, o.view.verdict, o.view.table || null]).match(/NaN|Infinity|undefined\)|e\+|e-\d/i) || JSON.stringify(o.view.rows).includes('undefined (actual 0)');
const noBad = (o) => !JSON.stringify([o.view.rows, o.view.inputs, o.view.verdict]).match(/NaN|Infinity|e\+\d/);
// Default worked example: actual 14, 18, 12, 16; forecast 13, 17, 13, 14; errors 1, 1, -1, 2.
o = run(FC, {});
ok('forecast default ok', o.ok, JSON.stringify(o.errors));
eq('MAE', o.result.mae, 1.25); eq('MSE', o.result.mse, 1.75); eq('RMSE', o.result.rmse, Math.sqrt(1.75));
eq('MAPE', o.result.mape, (100 / 14 + 100 / 18 + 100 / 12 + 200 / 16) / 4); ok('MAPE shown 8.38%', o.view.rows.find((r) => r[0].startsWith('MAPE'))[1] === '8.38%');
eq('bias = mean(actual - forecast)', o.result.bias, 0.75); ok('positive bias read as too low', o.view.rows.find((r) => r[0].startsWith('Mean error'))[1].includes('too low'));
eq('seasonal scale m=4 from training only', o.result.scale, 2); eq('seasonal MASE', o.result.mase, 0.625); ok('MASE < 1 status ok', o.view.status === 'ok');
ok('table has one row per point', o.view.table.rows.length === 4 && o.view.table.rows[3][3] === '+2');
// MASE uses the training history, not the test values: changing the test values leaves the scale unchanged.
let o2 = run(FC, { actual: '100, 200, 300, 400', forecast: '100, 200, 300, 400' }); eq('scale ignores test values', o2.result.scale, 2);
// Non-seasonal MASE (m = 1): history 18, 22, 19, 21, 20, 18: |4|,|3|,|2|,|1|,|2| -> 12/5 = 2.4.
o = run(FC, C.defs[FC].presets[1][1]);
eq('one big miss MAE', o.result.mae, 3); eq('one big miss RMSE', o.result.rmse, Math.sqrt(21)); eq('naive scale', o.result.scale, 2.4); eq('naive MASE', o.result.mase, 1.25);
eq('negative bias', o.result.bias, -2); ok('negative bias read as too high', o.view.rows.find((r) => r[0].startsWith('Mean error'))[1].includes('too high')); ok('MASE >= 1 status bad', o.view.status === 'bad');
// Zero actual value: MAPE undefined, no point dropped from the other measures.
o = run(FC, C.defs[FC].presets[2][1]);
ok('zero actual: MAPE undefined', o.ok && o.result.mape === null && o.view.rows.find((r) => r[0].startsWith('MAPE'))[1].startsWith('not defined: actual value 1 is 0'));
eq('zero actual: MAE keeps every point', o.result.mae, 0.75); eq('zero actual: n', o.result.n, 4); ok('zero actual: table row says undefined', o.view.table.rows[0][5] === 'undefined (actual 0)');
o = run(FC, { actual: '0, 2', forecast: '0, 2', history: '' }); ok('0/0 also undefined', o.ok && o.result.mape === null && o.result.mae === 0);
// Perfect forecast.
o = run(FC, C.defs[FC].presets[3][1]); ok('perfect forecast', o.ok && o.result.mae === 0 && o.result.rmse === 0 && o.result.mape === 0 && o.result.mase === 0 && o.result.bias === 0 && noBad(o));
// Constant training history: zero scale, MASE not defined.
o = run(FC, C.defs[FC].presets[4][1]); ok('constant history: MASE not defined', o.ok && o.result.mase === null && o.result.scale === 0 && o.view.rows.find((r) => r[0].startsWith('MASE'))[1].startsWith('not defined') && o.view.status === 'info');
o = run(FC, { history: '1, 2, 3, 1, 2, 3', season: 3 }); ok('seasonal repeat at lag 3: not defined', o.ok && o.result.mase === null);
o = run(FC, { history: '' }); ok('no history: MASE not calculated', o.ok && o.result.mase === null && o.view.rows.find((r) => r[0].startsWith('MASE'))[1].includes('enter the training history'));
o = run(FC, { history: '1, 2, 3, 4', season: 4 }); ok('history not longer than m: not calculated', o.ok && o.result.mase === null && o.result.maseNote.includes('more than 4'));
// Negative values: MAE/RMSE fine; MAPE computed with a caution.
o = run(FC, { actual: '-2, 4, -6', forecast: '-1, 5, -9', history: '' });
eq('negative MAE', o.result.mae, (1 + 1 + 3) / 3); eq('negative MAPE uses |100 e / y|', o.result.mape, (50 + 25 + 50) / 3); ok('negative caution', o.view.rows.find((r) => r[0].startsWith('MAPE'))[1].includes('negative actual values'));
o = run(FC, { actual: '100, 100, 1', forecast: '99, 101, 2', history: '' }); ok('near-zero caution', o.view.rows.find((r) => r[0].startsWith('MAPE'))[1].includes('close to zero'));
// Separators: commas, semicolons, spaces and new lines; decimals with a dot; scientific notation.
o = run(FC, { actual: '1.5;2.5\n3.5  4.5', forecast: '1e0, 2, 3, 4', history: '' }); ok('separators parse', o.ok && o.result.n === 4); eq('separators MAE', o.result.mae, (0.5 + 0.5 + 0.5 + 0.5) / 4);
// Invalid inputs.
for (const [name, over, field] of [['mismatched lists', { forecast: '1, 2, 3' }, 'forecast'], ['empty actual', { actual: '' }, 'actual'], ['empty forecast', { forecast: '   ' }, 'forecast'],
  ['word', { actual: '14, abc, 12, 16' }, 'actual'], ['thousands separator style', { actual: '1.000.5, 2, 3, 4' }, 'actual'], ['hex', { actual: '0x10, 2, 3, 4' }, 'actual'], ['Infinity', { actual: 'Infinity, 2, 3, 4' }, 'actual'],
  ['NaN', { forecast: 'NaN, 2, 3, 4' }, 'forecast'], ['too large', { actual: '1e13, 2, 3, 4' }, 'actual'], ['history of one value', { history: '5' }, 'history'], ['season 0', { season: 0 }, 'season'], ['fractional season', { season: 1.5 }, 'season']]) {
  o = run(FC, over); ok(`forecast invalid ${name}`, !o.ok && !!o.errors[field], JSON.stringify(o.errors));
}
o = run(FC, { actual: Array(5001).fill(1).join(','), forecast: Array(5001).fill(1).join(',') }); ok('too many values refused', !o.ok && /at most 5,000/.test(o.errors.actual || ''));
// Extreme but valid: values at the limit stay finite and display without scientific notation.
o = run(FC, { actual: '1e12, -1e12', forecast: '-1e12, 1e12', history: '1e12, -1e12, 1e12' }); ok('extreme forecast values finite', o.ok && isFinite(o.result.mse) && noBad(o), JSON.stringify(o.view && o.view.rows));
o = run(FC, { actual: '0.000001, 0.000002', forecast: '0.000002, 0.000001', history: '' }); ok('tiny values shown without e-notation', o.ok && noBad(o) && o.view.rows[1][1].startsWith('0.000001'), JSON.stringify(o.view && o.view.rows[1]));
o = run(FC, { actual: Array(30).fill(5).join(' '), forecast: Array(30).fill(4).join(' '), history: '' }); ok('table capped at 24 rows with note', o.view.table.rows.length === 24 && o.view.table.caption.includes('first 24 of 30'));
for (const [label, p] of C.defs[FC].presets) { o = run(FC, p); ok(`forecast preset ${label}`, o.ok && noBad(o)); }
o = run(FC, {}); const ft = C.text(FC, o); ok('forecast copy text', ft.includes('MAE (mean absolute error): 1.25') && ft.includes('Point | Actual') && ft.includes('walk-forward'), ft);

// ======== SEO-05B: embedding storage ========
o = run(EMB, { vectors: 100000, dims: 384, prec: 4 }); eq('help centre raw bytes (lesson: 153,600,000)', o.result.raw, 153600000);
ok('help centre MB/MiB', C.format.bytes(153600000) === '153.60 MB (146.48 MiB)', C.format.bytes(153600000));
o = run(EMB, {}); eq('archive raw bytes (lesson: 6,144,000,000)', o.result.raw, 6144000000); ok('archive GB/GiB', o.view.rows[1][1] === '6,144,000,000 bytes = 6.14 GB (5.72 GiB)', o.view.rows[1][1]);
o = run(EMB, { prec: 2 }); eq('Float16 halves', o.result.raw, 3072000000); o = run(EMB, { prec: 1 }); eq('Int8 quarters', o.result.raw, 1536000000); ok('Int8 comparison row', o.view.rows.some((r) => r[0] === 'Compared with Float32' && r[1].includes('4 times less')));
o = run(EMB, C.defs[EMB].presets[3][1]);
eq('metadata bytes', o.result.meta, 500000000); eq('index overhead 20%', o.result.index, 307200000); eq('one copy', o.result.one, 2343200000); eq('three copies', o.result.total, 7029600000); eq('RAM row = raw + index', o.result.ram, 1843200000);
ok('copies in verdict', o.view.verdict.includes('for 3 copies'));
ok('bars: other copies segment', o.view.bars.items[3][1] === 2343200000 * 2 && !o.view.bars.capacity);
// Unit boundaries.
ok('bytes under 1 KB', C.format.bytes(512) === '512 bytes'); ok('KB/KiB', C.format.bytes(2048) === '2.05 KB (2.00 KiB)', C.format.bytes(2048));
ok('TB/TiB', C.format.bytes(2e12) === '2.00 TB (1.82 TiB)', C.format.bytes(2e12)); ok('GB just under 1 TB', C.format.bytes(999e9) === '999.00 GB (930.39 GiB)', C.format.bytes(999e9));
o = run(EMB, { vectors: 1, dims: 1, prec: 1 }); ok('smallest input', o.ok && o.result.total === 1 && o.view.rows[1][1] === '1 byte', JSON.stringify(o.view && o.view.rows[1]));
// Exact integers up to Number.MAX_SAFE_INTEGER; above that the input is refused, never rounded silently.
o = run(EMB, { vectors: 1e12, dims: 2048, prec: 4, copies: 1 }); eq('8.192e15 bytes allowed and exact', o.result.total, 8192e12); ok('8 PB stays integer', Number.isSafeInteger(o.result.raw) && noBad(o));
o = run(EMB, { vectors: 1e12, dims: 4096, prec: 4 }); ok('above 9 PB refused', !o.ok && /9,007,199,254,740,991/.test(o.errors.vectors || ''), JSON.stringify(o.errors));
o = run(EMB, { vectors: 1e12, dims: 2048, prec: 4, copies: 2 }); ok('copies push past the limit: refused', !o.ok && !!o.errors.vectors);
for (const [name, over, field] of [['zero vectors', { vectors: 0 }, 'vectors'], ['fractional vectors', { vectors: 10.5 }, 'vectors'], ['too many dims', { dims: 70000 }, 'dims'], ['unsupported precision', { prec: 3 }, 'prec'],
  ['binary precision not offered', { prec: 0.125 }, 'prec'], ['negative metadata', { meta: -1 }, 'meta'], ['overhead above 1000%', { overhead: 1001 }, 'overhead'], ['zero copies', { copies: 0 }, 'copies'], ['fractional copies', { copies: 1.5 }, 'copies'], ['empty dims', { dims: '' }, 'dims'], ['text', { vectors: 'many' }, 'vectors']]) {
  o = run(EMB, over); ok(`embedding invalid ${name}`, !o.ok && !!o.errors[field], JSON.stringify(o.errors));
}
for (const [label, p] of C.defs[EMB].presets) { o = run(EMB, p); ok(`embedding preset ${label}`, o.ok && noBad(o)); }
o = run(EMB, {}); const et = C.text(EMB, o); ok('embedding copy text', et.includes('Raw vector bytes: 6,144,000,000 bytes') && et.includes('assumptions'), et);
// Refinements (SEO-05B task 1): the rank limit is a calculator scope, and the rule of thumb says it depends on the setup.
o = run(LORA, { rank: 4096 }); ok('rank message is a scope restriction', /This calculator accepts only ranks/.test(o.errors.rank) && /Libraries may allow/.test(o.errors.rank));
o = run(LORA, {}); ok('16 bytes labelled configuration-dependent', o.view.rows.some((r) => r[0].includes('16 bytes per parameter; depends on the setup')));
o = run(VRAM, {}); ok('KV hint: equal sequence lengths', C.defs[VRAM].fields.find((f) => f.id === 'batch').hint.includes('full sequence length'));

// ======== SEO-05C: classification metrics (scikit-learn conventions: rows actual, columns predicted; F1 = 2TP / (2TP + FP + FN)) ========
const CM = 'classification-metrics-calculator', TH = 'classification-threshold-explorer';
const rowv = (o, start) => (o.view.rows.find((r) => r[0].startsWith(start)) || [])[1] || '';
const M = C.clsMetrics;
function SYNL(x) { return String(x) + ', 0'.repeat(19); }
// Lesson ml-evaluation fraud model: TP 15, FN 5, FP 30, TN 950.
o = run(CM, {}); let m = o.result.m;
eq('accuracy 0.965', m.accuracy.v, 0.965); eq('precision 15/45', m.precision.v, 15 / 45); eq('recall 0.75', m.recall.v, 0.75); eq('specificity 950/980', m.specificity.v, 950 / 980);
eq('F1 30/65 (lesson 0.462)', m.f1.v, 30 / 65); eq('F1 equals harmonic mean', m.f1.v, 2 * m.precision.v * m.recall.v / (m.precision.v + m.recall.v));
eq('balanced accuracy', m.balanced.v, (0.75 + 950 / 980) / 2); eq('FPR', m.fpr.v, 30 / 980); eq('FNR', m.fnr.v, 0.25); eq('NPV', m.npv.v, 950 / 955);
eq('MCC', m.mcc.v, (15 * 950 - 30 * 5) / Math.sqrt(45 * 20 * 980 * 955)); eq('total', m.n, 1000);
ok('lesson numbers shown', rowv(o, 'Accuracy') === '0.965 (96.5%) = (TP + TN) ÷ all' && rowv(o, 'F1').startsWith('0.462') && rowv(o, 'Precision').startsWith('0.333'));
ok('imbalance warning with baseline 0.980', /Imbalanced classes: positives are 2.0%/.test(o.view.verdict) && /0.980/.test(o.view.verdict));
ok('matrix axes labelled', o.view.table.head[1] === 'Predicted positive' && o.view.table.rows[0][0] === 'Actual positive' && o.view.table.rows[0][2] === 'FN (false negative) = 5' && o.view.table.rows[1][1] === 'FP (false positive) = 30' && o.view.table.rowHeads);
// "Always not fraud": precision undefined, not 0; recall 0; balanced 0.5.
o = run(CM, { tp: 0, fn: 20, fp: 0, tn: 980 }); m = o.result.m;
ok('always negative: precision not defined', m.precision.v === null && rowv(o, 'Precision').startsWith('not defined: no positive predictions'));
eq('always negative: recall is 0 (defined)', m.recall.v, 0); ok('recall shown as 0, not undefined', rowv(o, 'Recall').startsWith('0.000')); eq('always negative: accuracy', m.accuracy.v, 0.98); eq('always negative: balanced 0.5', m.balanced.v, 0.5);
eq('always negative: F1 = 0 (TP + FP + FN > 0)', m.f1.v, 0); ok('always negative: MCC not defined', m.mcc.v === null && /some libraries report 0/.test(rowv(o, 'Matthews')));
// All predicted positive.
o = run(CM, { tp: 20, fn: 0, fp: 980, tn: 0 }); m = o.result.m;
eq('all positive: recall 1', m.recall.v, 1); eq('all positive: specificity 0', m.specificity.v, 0); ok('all positive: NPV not defined', m.npv.v === null); eq('all positive: precision', m.precision.v, 0.02);
// Perfect.
o = run(CM, { tp: 50, fn: 0, fp: 0, tn: 50 }); m = o.result.m;
ok('perfect: all ones and zero error rates', ['accuracy', 'precision', 'recall', 'specificity', 'f1', 'balanced', 'npv', 'mcc'].every((k) => m[k].v === 1) && m.fpr.v === 0 && m.fnr.v === 0);
ok('balanced preset has no imbalance warning', !/Imbalanced/.test(run(CM, { tp: 40, fn: 10, fp: 10, tn: 40 }).view.verdict));
// Zero observations: every metric undefined, nothing NaN.
o = run(CM, { tp: 0, fn: 0, fp: 0, tn: 0 }); m = o.result.m;
ok('zero observations: all undefined', o.ok && ['accuracy', 'precision', 'recall', 'specificity', 'f1', 'balanced', 'fpr', 'fnr', 'npv', 'mcc'].every((k) => m[k].v === null) && /No observations/.test(o.view.verdict) && noBad(o));
// Only true negatives: F1 not defined.
o = run(CM, { tp: 0, fn: 0, fp: 0, tn: 7 }); ok('only TN: F1 not defined, accuracy 1', o.result.m.f1.v === null && o.result.m.accuracy.v === 1 && rowv(o, 'F1').includes('only true negatives'));
// Invalid and extreme counts.
for (const [name, over, field] of [['negative', { tp: -1 }, 'tp'], ['fraction', { fn: 2.5 }, 'fn'], ['empty', { fp: '' }, 'fp'], ['text', { tn: 'ten' }, 'tn'], ['above 1e12', { tp: 1e12 + 1 }, 'tp'], ['exponent overflow', { tn: '1e400' }, 'tn']]) {
  o = run(CM, over); ok(`counts invalid ${name}`, !o.ok && !!o.errors[field], JSON.stringify(o.errors));
}
o = run(CM, { tp: 1e12, fn: 1e12, fp: 1e12, tn: 1e12 }); ok('extreme counts stay finite and exact', o.ok && o.result.n === 4e12 && Math.abs(o.result.m.mcc.v) < 1e-12 && noBad(o), JSON.stringify(o.view && o.view.rows));
o = run(CM, { tp: 1e12, fn: 1, fp: 1, tn: 1e12 }); ok('extreme MCC near 1, finite', o.ok && o.result.m.mcc.v > 0.999999 && o.result.m.mcc.v <= 1);
for (const [label, p] of C.defs[CM].presets) { o = run(CM, p); ok(`metrics preset ${label}`, o.ok && noBad(o)); }
o = run(CM, {}); const ct = C.text(CM, o); ok('metrics copy text', ct.includes('Precision: 0.333') && ct.includes('Actual positive | TP (true positive) = 15'), ct);

// ======== SEO-05C: threshold explorer (predicted positive when probability >= threshold) ========
o = run(TH, {}); let c = o.result.c;
ok('synthetic at 0.50: TP 6 FN 2 FP 3 TN 9', o.ok && c.tp === 6 && c.fn === 2 && c.fp === 3 && c.tn === 9, JSON.stringify(c));
eq('threshold precision 6/9', o.result.m.precision.v, 6 / 9); eq('threshold recall 0.75', o.result.m.recall.v, 0.75); eq('threshold F1 12/17', o.result.m.f1.v, 12 / 17);
ok('same metric function as mode 1', JSON.stringify(o.result.m) === JSON.stringify(M(6, 9, 3, 2)));
ok('probability equal to threshold counts as positive (0.50)', o.result.ties === 1 && /1 case has exactly this probability and counts as positive/.test(rowv(o, 'Rule')));
o = run(TH, { threshold: 0.3 }); c = o.result.c;
ok('tied scores at 0.30 (one positive, one negative) both positive', c.tp === 8 && c.fn === 0 && c.fp === 6 && c.tn === 6 && o.result.ties === 2, JSON.stringify(c));
eq('0.30 precision 8/14', o.result.m.precision.v, 8 / 14); eq('0.30 F1 16/22', o.result.m.f1.v, 16 / 22);
o = run(TH, { threshold: 0.31 }); ok('0.31 leaves both tied cases negative', o.result.c.tp === 7 && o.result.c.fp === 5);
// Boundaries: threshold 0 makes everything positive; threshold 1 only probability 1.
o = run(TH, { threshold: 0 }); ok('threshold 0: all positive, NPV not defined', o.result.c.tp === 8 && o.result.c.fp === 12 && o.result.m.npv.v === null);
o = run(TH, { threshold: 1 }); ok('threshold 1: none positive, precision not defined', o.result.c.tp === 0 && o.result.c.fp === 0 && o.result.m.precision.v === null && noBad(o));
o = run(TH, { labels: '1, 0', probs: '1, 0', threshold: 1 }); ok('probability 1 at threshold 1 is positive', o.result.c.tp === 1 && o.result.c.tn === 1);
o = run(TH, { labels: '0, 1', probs: '0, 0', threshold: 0 }); ok('probability 0 at threshold 0 is positive', o.result.c.fp === 1 && o.result.c.tp === 1);
// Costs.
o = run(TH, { costs: true, costFP: 1, costFN: 5 }); eq('cost at 0.50 = 3 × 1 + 2 × 5', o.result.cost, 13); ok('cost row', rowv(o, 'Estimated misclassification cost').startsWith('13 = 3 × 1 + 2 × 5'));
o = run(TH, { costs: true, costFP: 1, costFN: 5, threshold: 0.3 }); eq('cost at 0.30', o.result.cost, 6);
o = run(TH, { costs: true, costFP: 1, costFN: 1 }); eq('equal costs at 0.50', o.result.cost, 5); ok('cost column in comparison', o.view.table[1].head.includes('Cost'));
o = run(TH, { costs: false, costFP: -5 }); ok('cost fields ignored when off', o.ok && o.result.cost === null);
o = run(TH, { costs: true, costFP: -5 }); ok('negative cost refused', !o.ok && !!o.errors.costFP);
// Single-class data.
o = run(TH, C.defs[TH].presets[3][1]); ok('only positives: specificity, FPR, balanced, MCC not defined', o.ok && o.result.m.specificity.v === null && o.result.m.fpr.v === null && o.result.m.balanced.v === null && o.result.m.mcc.v === null && /only one class/.test(rowv(o, 'Cases')));
// Comparison table and chart data.
o = run(TH, {}); ok('comparison at 0.1 to 0.9', o.view.table[1].rows.map((r) => r[0]).join() === '0.10,0.20,0.30,0.40,0.50,0.60,0.70,0.80,0.90');
ok('chart: 21 thresholds, 3 series, undefined as gaps', o.view.bars.lines && o.view.bars.x.length === 21 && o.view.bars.series.length === 3 && o.view.bars.series[0][1][20] === null && o.view.bars.marker === 0.5);
// Invalid lists: never skip observations.
for (const [name, over, field] of [['label 2', { labels: '1, 0, 2' + ', 0'.repeat(17) }, 'labels'], ['label 0.5', { labels: SYNL(0.5) }, 'labels'], ['probability 1.2', { probs: '1.2' + ', 0.1'.repeat(19) }, 'probs'], ['negative probability', { probs: '-0.1' + ', 0.1'.repeat(19) }, 'probs'],
  ['mismatched lengths', { probs: '0.1, 0.2' }, 'probs'], ['word in labels', { labels: 'yes' + ', 0'.repeat(19) }, 'labels'], ['empty probabilities', { probs: '' }, 'probs'], ['threshold above 1', { threshold: 1.01 }, 'threshold'], ['threshold below 0', { threshold: -0.01 }, 'threshold']]) {
  o = run(TH, over); ok(`threshold invalid ${name}`, !o.ok && !!o.errors[field], JSON.stringify(o.errors));
}
o = run(TH, { labels: '1, 0, 2' + ', 0'.repeat(17) }); ok('invalid label named by position', /Label 3 is 2/.test(o.errors.labels));
o = run(TH, { probs: '0.1, 0.2' }); ok('length message', /20 labels and 2 probabilities/.test(o.errors.probs));
for (const [label, p] of C.defs[TH].presets) { o = run(TH, p); ok(`threshold preset ${label}`, o.ok && noBad(o)); }
o = run(TH, {}); const tt = C.text(TH, o); ok('threshold copy text includes matrix and comparison', tt.includes('Comparison at other thresholds') && tt.includes('Actual negative | FP (false positive) = 3'), tt.slice(0, 200));

if (problems.length) { console.error(`Calculator checks failed (${problems.length} of ${checks}):\n- ` + problems.join('\n- ')); process.exit(1); }
console.log(`Calculator checks passed: ${checks} checks of the GPU memory, LoRA, forecast error, embedding storage and classification formulas, units, validation and presets.`);
