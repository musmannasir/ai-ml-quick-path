/* Calculator logic (SEO-05A, SEO-05B, SEO-05C): field definitions, validation, the formulas and the result text, in one place.
   The same file runs in three places: the browser (public/assets/calc.js draws the form and results), the build
   (src/pages/pages.mjs renders each form and a worked result for the default inputs, readable without JavaScript)
   and Node (tests/calc.test.mjs checks the numbers). No DOM access here and no network: inputs never leave the page.
   Units: GB = 1,000,000,000 bytes (decimal), GiB = 1,073,741,824 bytes (binary). */
(function () {
  'use strict';
  var C = (globalThis.AIQPCalc = globalThis.AIQPCalc || {});
  var GB = 1e9, GIB = 1073741824;

  // ---------- number formatting (fixed decimals, comma thousands; never NaN or Infinity) ----------
  function group(intText) { return intText.replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function fmt(x, d) {
    if (!isFinite(x)) return 'out of range';
    // toFixed switches to exponent notation from 1e21; BigInt gives the plain digits of such a (whole) number.
    var s = Math.abs(x) >= 1e21 ? BigInt(Math.round(Math.abs(x))).toString() : Math.abs(x).toFixed(d), parts = s.split('.'), out = group(parts[0]) + (parts[1] ? '.' + parts[1] : '');
    return (x < 0 && Number(s) !== 0 ? '-' : '') + out;
  }
  function count(n) { return fmt(Math.round(n), 0); }
  // Bytes as decimal and binary units side by side: bytes, KB/KiB, MB/MiB, GB/GiB or TB/TiB by size.
  function bytes(b) {
    if (b < 1e3) return fmt(b, b % 1 ? 2 : 0) + (b === 1 ? ' byte' : ' bytes');
    if (b < 1e6) return fmt(b / 1e3, 2) + ' KB (' + fmt(b / 1024, 2) + ' KiB)';
    if (b < 1e9) return fmt(b / 1e6, 2) + ' MB (' + fmt(b / 1048576, 2) + ' MiB)';
    if (b < 1e12) return fmt(b / GB, 2) + ' GB (' + fmt(b / GIB, 2) + ' GiB)';
    return fmt(b / 1e12, 2) + ' TB (' + fmt(b / 1099511627776, 2) + ' TiB)';
  }
  // A measured value with sensible decimals and no trailing zeros (never scientific notation).
  function num(x) {
    if (!isFinite(x)) return 'out of range';
    var a = Math.abs(x), d = a >= 1000 ? 2 : a >= 1 ? 3 : 6, s = fmt(x, d);
    return s.indexOf('.') < 0 ? s : s.replace(/0+$/, '').replace(/\.$/, '');
  }
  function pct(x) { return (x >= 1000 ? fmt(x, 0) : x >= 0.01 || x === 0 ? fmt(x, 2) : fmt(x, 4)) + '%'; }
  C.format = { fmt: fmt, count: count, bytes: bytes, pct: pct, num: num, GB: GB, GIB: GIB };

  // ---------- lists of numbers (type 'list'): comma, semicolon, space or new line between values ----------
  var NUM_RE = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/, LIST_LIMIT = 1e12, LIST_CHARS = 200000;
  function parseList(r, f) {
    var text = r === undefined || r === null ? '' : String(r).trim();
    if (text === '') return f.optional ? { values: [] } : { error: 'Enter at least ' + (f.min > 1 ? f.min + ' numbers' : 'one number') + '.' };
    if (text.length > LIST_CHARS) return { error: 'The list is too long. Enter at most ' + fmt(f.max, 0) + ' values.' };
    var tokens = text.split(/[\s,;]+/).filter(Boolean), values = [];
    if (tokens.length > f.max) return { error: 'Enter at most ' + fmt(f.max, 0) + ' values (this list has ' + fmt(tokens.length, 0) + ').' };
    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i];
      if (!NUM_RE.test(t)) return { error: 'Value ' + (i + 1) + ' ("' + (t.length > 20 ? t.slice(0, 20) + '...' : t) + '") is not a number. Use a dot for decimals and no thousands separators.' };
      var v = Number(t);
      if (!(Math.abs(v) <= LIST_LIMIT)) return { error: 'Value ' + (i + 1) + ' is outside the supported range of -1,000,000,000,000 to 1,000,000,000,000.' };
      values.push(v);
    }
    if (values.length < f.min) return { error: 'Enter at least ' + f.min + ' numbers (this list has ' + values.length + ').' };
    return { values: values };
  }
  C.parseList = parseList;

  // ---------- validation shared by every calculator ----------
  // Field: { id, label, type: 'number' | 'select' | 'check', unit, min, max, int, def, options, hint, when }
  // `when` names a check field: the field is used (and validated) only while that box is ticked.
  function validate(def, raw) {
    var values = {}, errors = {};
    def.fields.forEach(function (f) {
      var r = raw[f.id];
      if (f.type === 'check') { values[f.id] = r === true || r === 'true' || r === 'on'; return; }
      if (f.type === 'list') { var p = parseList(r, f); if (p.error) errors[f.id] = p.error; else values[f.id] = p.values; return; }
      if (f.type === 'select') {
        var ok = f.options.some(function (o) { return String(o[0]) === String(r); });
        if (!ok) errors[f.id] = 'Choose one of the listed options.';
        else values[f.id] = typeof f.def === 'number' ? Number(r) : String(r);
        return;
      }
      var text = r === undefined || r === null ? '' : String(r).trim();
      if (text === '') { errors[f.id] = 'Enter a number.'; return; }
      var v = Number(text);
      if (!isFinite(v)) errors[f.id] = 'Enter a number, such as ' + f.def + '.';
      else if (f.int && Math.floor(v) !== v) errors[f.id] = 'Enter a whole number.';
      else if (v < f.min || v > f.max) errors[f.id] = 'Enter a value from ' + fmt(f.min, f.min < 1 && f.min > 0 ? 3 : 0) + ' to ' + fmt(f.max, 0) + '.';
      values[f.id] = v;
    });
    // Fields that depend on an unticked box are ignored.
    def.fields.forEach(function (f) { if (f.when && !values[f.when]) delete errors[f.id]; });
    if (!Object.keys(errors).length && def.check) { var extra = def.check(values); Object.keys(extra).forEach(function (k) { errors[k] = extra[k]; }); }
    return { values: values, errors: errors, ok: !Object.keys(errors).length };
  }
  C.validate = validate;
  C.defaults = function (def) { var v = {}; def.fields.forEach(function (f) { v[f.id] = f.def; }); return v; };

  // Run: validate, compute, present. Returns { ok, errors } or { ok, result, view }.
  C.run = function (id, raw) {
    var def = C.defs[id], v = validate(def, raw);
    if (!v.ok) return { ok: false, errors: v.errors };
    var r = def.compute(v.values), bad = Object.keys(r).filter(function (k) { return typeof r[k] === 'number' && !isFinite(r[k]); });
    if (bad.length) return { ok: false, errors: { _form: 'These inputs give a number too large to show. Use smaller values.' } };
    return { ok: true, values: v.values, result: r, view: def.present(r, v.values) };
  };

  // Plain-text summary for the copy button (same rows as the page).
  C.text = function (id, out) {
    var def = C.defs[id], lines = [def.name];
    out.view.inputs.forEach(function (i) { lines.push('  ' + i); });
    out.view.rows.forEach(function (row) { lines.push(row[0] + ': ' + row[1]); });
    [].concat(out.view.table || []).forEach(function (t) { lines.push(t.caption, '  ' + t.head.join(' | ')); t.rows.forEach(function (row) { lines.push('  ' + row.join(' | ')); }); });
    lines.push(out.view.verdict, out.view.caveat);
    return lines.join('\n');
  };

  var BITS = [['32', 'FP32 (32 bits, 4 bytes)'], ['16', 'FP16 or BF16 (16 bits, 2 bytes)'], ['8', 'INT8 (8 bits, 1 byte)'], ['4', '4-bit (half a byte)']];
  C.defs = {};

  // ---------- LLM GPU memory fit ----------
  C.defs['llm-vram-calculator'] = {
    name: 'LLM GPU memory estimate (inference)',
    fields: [
      { id: 'params', label: 'Model size', unit: 'billion parameters', type: 'number', min: 0.001, max: 10000, def: 8, hint: 'For example 8 for an 8-billion-parameter model.' },
      { id: 'bits', label: 'Weight precision', type: 'select', options: BITS, def: 16 },
      { id: 'extraBits', label: 'Quantization metadata', unit: 'extra bits per weight', type: 'number', min: 0, max: 16, def: 0, hint: 'Scales and offsets stored with quantized weights. 0 for FP16; for example 0.5 for a format that averages 4.5 bits per weight at 4-bit.' },
      { id: 'runtime', label: 'Runtime allowance', unit: 'GB', type: 'number', min: 0, max: 100000, def: 1, hint: 'Your assumption for activations, temporary buffers and the framework itself.' },
      { id: 'vram', label: 'Available GPU memory', type: 'number', min: 0.001, max: 100000, def: 24, hint: 'Memory free for the model, not just the number on the box.' },
      { id: 'vramUnit', label: 'Unit of the GPU memory', type: 'select', options: [['GB', 'GB (decimal, 1,000,000,000 bytes)'], ['GiB', 'GiB (binary, 1,073,741,824 bytes)']], def: 'GB' },
      { id: 'kv', label: 'Add a KV-cache estimate', type: 'check', def: false, group: 'kv' },
      { id: 'layers', label: 'Layers', type: 'number', int: true, min: 1, max: 1000, def: 32, when: 'kv', group: 'kv', hint: 'num_hidden_layers in the model configuration.' },
      { id: 'kvHeads', label: 'Key-value heads', type: 'number', int: true, min: 1, max: 1024, def: 8, when: 'kv', group: 'kv', hint: 'num_key_value_heads; equal to the attention heads if the model does not use grouped-query attention.' },
      { id: 'headDim', label: 'Head dimension', type: 'number', int: true, min: 1, max: 8192, def: 128, when: 'kv', group: 'kv', hint: 'head_dim; often hidden size divided by attention heads.' },
      { id: 'seq', label: 'Sequence length', unit: 'tokens', type: 'number', int: true, min: 1, max: 10000000, def: 8192, when: 'kv', group: 'kv', hint: 'Prompt plus generated tokens per sequence.' },
      { id: 'batch', label: 'Sequences at once', type: 'number', int: true, min: 1, max: 4096, def: 1, when: 'kv', group: 'kv', hint: 'The estimate assumes every sequence reaches the full sequence length above.' },
      { id: 'kvBits', label: 'Cache precision', type: 'select', options: BITS, def: 16, when: 'kv', group: 'kv' },
    ],
    presets: [['1B', { params: 1 }], ['3B', { params: 3 }], ['7B', { params: 7 }], ['8B', { params: 8 }], ['13B', { params: 13 }], ['34B', { params: 34 }], ['70B', { params: 70 }]],
    presetLabel: 'Parameter count',
    compute: function (v) {
      var n = v.params * 1e9;
      var weights = n * v.bits / 8, meta = n * v.extraBits / 8;
      var kv = v.kv ? 2 * v.layers * v.kvHeads * v.headDim * v.seq * v.batch * v.kvBits / 8 : 0;
      var runtime = v.runtime * GB, available = v.vram * (v.vramUnit === 'GiB' ? GIB : GB);
      var total = weights + meta + kv + runtime;
      return { weights: weights, meta: meta, kv: kv, runtime: runtime, total: total, available: available, remaining: available - total, used: total / available * 100,
        kvPerToken: v.kv ? 2 * v.layers * v.kvHeads * v.headDim * v.kvBits / 8 : 0 };
    },
    present: function (r, v) {
      var fits = r.remaining >= 0, bitsName = { 32: 'FP32', 16: 'FP16/BF16', 8: 'INT8', 4: '4-bit' }[v.bits];
      var rows = [
        ['Weights (idealized)', bytes(r.weights)],
        ['Quantization metadata', r.meta ? bytes(r.meta) : 'none entered'],
        ['KV cache', v.kv ? bytes(r.kv) + ', ' + count(r.kvPerToken) + ' bytes per token' : 'not included'],
        ['Runtime allowance', r.runtime ? bytes(r.runtime) : 'none entered'],
        ['Estimated total', bytes(r.total)],
        ['Available GPU memory', bytes(r.available)],
        [fits ? 'Remaining' : 'Shortage', bytes(Math.abs(r.remaining))],
        ['Share of available memory', pct(r.used)],
      ];
      return {
        inputs: [fmt(v.params, v.params % 1 ? 3 : 0) + ' billion parameters at ' + bitsName + (v.extraBits ? ' + ' + fmt(v.extraBits, 3) + ' bits metadata' : '') + ', runtime allowance ' + fmt(v.runtime, 2) + ' GB, GPU memory ' + fmt(v.vram, 2) + ' ' + v.vramUnit +
          (v.kv ? ', KV cache: ' + v.layers + ' layers, ' + v.kvHeads + ' KV heads, head dimension ' + v.headDim + ', ' + count(v.seq) + ' tokens, ' + v.batch + ' sequence(s), ' + v.kvBits + '-bit' : ', no KV cache')],
        rows: rows,
        status: fits ? 'ok' : 'bad',
        verdict: fits ? 'Estimated to fit: ' + pct(r.used) + ' of the available memory, ' + bytes(r.remaining) + ' left.'
          : 'Does not fit: the estimate is ' + bytes(-r.remaining) + ' more than the available memory (' + pct(r.used) + ').',
        caveat: 'An estimate, not a guarantee: frameworks, drivers, context length and other programs also use memory. Training needs much more than inference.',
        bars: { capacity: r.available, capacityLabel: 'Available ' + bytes(r.available), items: [['Weights', r.weights, 0], ['Metadata', r.meta, 1], ['KV cache', r.kv, 2], ['Runtime', r.runtime, 3]] },
      };
    },
  };

  // ---------- LoRA parameters and adapter memory ----------
  var loraFields = [
    { id: 'base', label: 'Base model size', unit: 'billion parameters', type: 'number', min: 0.001, max: 10000, def: 7, hint: 'Used only for the comparison with full fine-tuning.' },
    { id: 'rank', label: 'LoRA rank (r)', type: 'number', int: true, min: 1, max: 4096, def: 16 },
    { id: 'layers', label: 'Targeted layers', type: 'number', int: true, min: 1, max: 1000, def: 32, hint: 'Transformer blocks that receive adapters.' },
  ];
  var GROUP_DEFAULTS = [[4096, 4096, 2], [4096, 1024, 0], [4096, 14336, 0], [14336, 4096, 0]];
  GROUP_DEFAULTS.forEach(function (g, i) {
    var n = i + 1;
    loraFields.push({ id: 'in' + n, label: 'Input dimension', type: 'number', int: true, min: 1, max: 1000000, def: g[0], group: 'g' + n });
    loraFields.push({ id: 'out' + n, label: 'Output dimension', type: 'number', int: true, min: 1, max: 1000000, def: g[1], group: 'g' + n });
    loraFields.push({ id: 'count' + n, label: 'Matrices of this shape per layer', type: 'number', int: true, min: 0, max: 64, def: g[2], group: 'g' + n, hint: n === 1 ? 'For example 2 for the query and value projections. 0 switches the group off.' : '0 switches the group off.' });
  });
  loraFields.push({ id: 'prec', label: 'Adapter weight precision', type: 'select', options: [['16', 'FP16 or BF16 (2 bytes)'], ['32', 'FP32 (4 bytes)']], def: 16 });
  loraFields.push({ id: 'adam', label: 'Add gradient and Adam optimizer-state estimates', type: 'check', def: true });

  C.defs['lora-parameter-calculator'] = {
    name: 'LoRA adapter parameters and memory',
    fields: loraFields,
    groups: GROUP_DEFAULTS.length,
    presets: [
      ['Two square matrices', { in1: 4096, out1: 4096, count1: 2, count2: 0, count3: 0, count4: 0 }],
      ['Attention, narrower K and V', { in1: 4096, out1: 4096, count1: 2, in2: 4096, out2: 1024, count2: 2, count3: 0, count4: 0 }],
      ['Attention and feed-forward', { in1: 4096, out1: 4096, count1: 2, in2: 4096, out2: 1024, count2: 2, in3: 4096, out3: 14336, count3: 2, in4: 14336, out4: 4096, count4: 1 }],
    ],
    presetLabel: 'Target modules (illustrative shapes, not a specific model)',
    check: function (v) {
      var errors = {}, active = 0;
      for (var g = 1; g <= GROUP_DEFAULTS.length; g++) {
        if (!v['count' + g]) continue;
        active++;
        if (v.rank >= Math.min(v['in' + g], v['out' + g])) errors['rank'] = 'This calculator accepts only ranks below the smaller dimension of every active group (group ' + g + ': ' + count(Math.min(v['in' + g], v['out' + g])) + '). Libraries may allow a larger rank, but it adds parameters without making the update more expressive, and the adapter becomes larger than the matrix it adapts.';
      }
      if (!active) errors['count1'] = 'Set at least one group to 1 or more matrices per layer.';
      if (!errors.rank && !errors.count1) {
        var total = 0;
        for (g = 1; g <= GROUP_DEFAULTS.length; g++) total += v.rank * (v['in' + g] + v['out' + g]) * v['count' + g] * v.layers;
        if (total > v.base * 1e9) errors['base'] = 'The adapter would have more parameters than the base model. Check the base size and the shapes.';
      }
      return errors;
    },
    compute: function (v) {
      var adapter = 0, full = 0, perLayer = 0, groups = [];
      for (var g = 1; g <= GROUP_DEFAULTS.length; g++) {
        var c = v['count' + g], din = v['in' + g], dout = v['out' + g];
        if (!c) continue;
        var one = v.rank * (din + dout);
        groups.push({ g: g, din: din, dout: dout, count: c, perMatrix: one, total: one * c * v.layers });
        perLayer += one * c; full += din * dout * c * v.layers;
      }
      adapter = perLayer * v.layers;
      var base = v.base * 1e9, b = v.prec / 8;
      return { groups: groups, perLayer: perLayer, adapter: adapter, targeted: full, base: base, share: adapter / base * 100, targetedShare: adapter / full * 100,
        mem16: adapter * 2, mem32: adapter * 4, weights: adapter * b, grads: v.adam ? adapter * b : 0, adamStates: v.adam ? 2 * adapter * 4 : 0, ratio: base / adapter, fullState: base * 16 };
    },
    present: function (r, v) {
      var rows = r.groups.map(function (gr) {
        return ['Group ' + gr.g + ': ' + count(gr.din) + ' × ' + count(gr.dout) + ', ' + gr.count + ' per layer', count(gr.perMatrix) + ' per matrix = ' + v.rank + ' × (' + count(gr.din) + ' + ' + count(gr.dout) + '); ' + count(gr.total) + ' in all ' + v.layers + ' layers'];
      });
      rows.push(['Trainable adapter parameters', count(r.adapter)]);
      rows.push(['Share of the base model', pct(r.share) + ' of ' + count(r.base) + ' frozen parameters']);
      rows.push(['Share of the targeted matrices', pct(r.targetedShare) + ' of ' + count(r.targeted)]);
      rows.push(['Adapter weights at FP16/BF16', bytes(r.mem16)]);
      rows.push(['Adapter weights at FP32', bytes(r.mem32)]);
      if (v.adam) {
        rows.push(['Gradients for the adapter (' + v.prec + '-bit)', bytes(r.grads)]);
        rows.push(['Adam optimizer states (two 32-bit values per parameter)', bytes(r.adamStates)]);
        rows.push(['Adapter weights + gradients + optimizer states', bytes(r.weights + r.grads + r.adamStates)]);
      }
      rows.push(['Full fine-tuning would train', count(r.base) + ' parameters, ' + fmt(r.ratio, r.ratio >= 100 ? 0 : 1) + ' times as many']);
      rows.push(['Full fine-tuning training state (rule of thumb: 16 bytes per parameter; depends on the setup)', bytes(r.fullState)]);
      return {
        inputs: ['rank ' + v.rank + ', ' + v.layers + ' layers, base ' + fmt(v.base, v.base % 1 ? 3 : 0) + ' billion parameters, adapters at ' + v.prec + '-bit' + (v.adam ? ', with Adam estimate' : '')].concat(r.groups.map(function (gr) { return 'group ' + gr.g + ': ' + count(gr.din) + ' x ' + count(gr.dout) + ', ' + gr.count + ' per layer'; })),
        rows: rows,
        status: 'ok',
        verdict: 'LoRA trains ' + count(r.adapter) + ' new parameters (' + pct(r.share) + ' of the base model); the ' + count(r.base) + ' base parameters stay frozen.',
        caveat: 'Adapter memory only. Training also needs the frozen base weights, activations and framework overhead, so this is not the total training memory.',
        bars: { compare: true, items: [['LoRA trains', r.adapter, 0], ['Full fine-tuning trains', r.base, 3]] },
      };
    },
  };
  // ---------- Forecast error (SEO-05B) ----------
  // Definitions from Hyndman and Athanasopoulos, Forecasting: Principles and Practice (3rd ed.), section 5.8:
  // error e = actual - forecast; MAE = mean|e|; RMSE = sqrt(mean e^2); MAPE = mean|100 e / actual|;
  // MASE = MAE / (mean |y_t - y_(t-m)| over the TRAINING series, t = m+1 .. T). Nothing is dropped silently:
  // a zero actual value makes MAPE undefined, and a zero training scale makes MASE undefined.
  function signed(x) { return (x > 0 ? '+' : '') + num(x); }
  C.defs['forecast-error-calculator'] = {
    name: 'Forecast error metrics',
    fields: [
      { id: 'actual', label: 'Actual values (test period)', type: 'list', min: 1, max: 5000, def: '14, 18, 12, 16', wide: true, hint: 'What really happened, in time order. Separate values with commas, spaces or new lines; use a dot for decimals.' },
      { id: 'forecast', label: 'Forecast values (same periods)', type: 'list', min: 1, max: 5000, def: '13, 17, 13, 14', wide: true, hint: 'One forecast for each actual value, in the same order.' },
      { id: 'history', label: 'Training history (optional, for MASE)', type: 'list', min: 2, max: 20000, optional: true, def: '10, 14, 8, 12, 12, 16, 10, 14', wide: true, hint: 'The values the model was trained on, before the test period. MASE scales the errors by the naive error on this series, never on the test values.' },
      { id: 'season', label: 'Seasonal period m for MASE', type: 'number', int: true, min: 1, max: 1000, def: 4, hint: '1 compares with the naive forecast (last value); for example 7 for daily data with a weekly pattern, 12 for monthly data with a yearly pattern.' },
    ],
    presets: [
      ['Quarterly example', { actual: '14, 18, 12, 16', forecast: '13, 17, 13, 14', history: '10, 14, 8, 12, 12, 16, 10, 14', season: 4 }],
      ['One big miss', { actual: '20, 20, 20, 20', forecast: '19, 21, 19, 29', history: '18, 22, 19, 21, 20, 18', season: 1 }],
      ['Zero in the actual values', { actual: '0, 3, 5, 2', forecast: '1, 2, 5, 3', history: '2, 0, 4, 3, 1, 5', season: 1 }],
      ['Perfect forecast', { actual: '5, 7, 6', forecast: '5, 7, 6', history: '4, 6, 5, 7', season: 1 }],
      ['Constant history', { actual: '12, 13', forecast: '12, 12', history: '12, 12, 12, 12', season: 1 }],
    ],
    presetLabel: 'Examples (made-up numbers)',
    check: function (v) {
      var errors = {};
      if (v.actual.length !== v.forecast.length) errors.forecast = 'Enter one forecast for each actual value: ' + v.actual.length + ' actual and ' + v.forecast.length + ' forecast values.';
      return errors;
    },
    compute: function (v) {
      var y = v.actual, f = v.forecast, n = y.length, m = v.season, h = v.history;
      var e = y.map(function (a, i) { return a - f[i]; });
      var sumAbs = 0, sumSq = 0, sum = 0, maxAbs = 0, maxAt = 0;
      e.forEach(function (x, i) { var a = Math.abs(x); sumAbs += a; sumSq += x * x; sum += x; if (a > maxAbs) { maxAbs = a; maxAt = i; } });
      var mae = sumAbs / n, mse = sumSq / n, rmse = Math.sqrt(mse), bias = sum / n;
      // MAPE: undefined if any actual value is zero (0/0 included); never skip those points.
      var zeroAt = y.indexOf(0), mape = null, pe = y.map(function (a, i) { return a === 0 ? null : 100 * e[i] / a; });
      if (zeroAt < 0) mape = pe.reduce(function (s, p) { return s + Math.abs(p); }, 0) / n;
      var meanAbsY = y.reduce(function (s, a) { return s + Math.abs(a); }, 0) / n;
      var nearZero = zeroAt < 0 && y.some(function (a) { return Math.abs(a) < 0.1 * meanAbsY; });
      var negative = y.some(function (a) { return a < 0; });
      // MASE from the training history at lag m.
      var scale = null, mase = null, maseNote = '';
      if (!h.length) maseNote = 'not calculated: enter the training history';
      else if (h.length <= m) maseNote = 'not calculated: the training history needs more than ' + m + ' values for a seasonal period of ' + m;
      else {
        var s = 0; for (var t = m; t < h.length; t++) s += Math.abs(h[t] - h[t - m]);
        scale = s / (h.length - m);
        if (scale === 0) maseNote = 'not defined: the training history repeats exactly at lag ' + m + ', so the naive error used for scaling is 0';
        else mase = mae / scale;
      }
      var r = { n: n, e: e, pe: pe, mae: mae, mse: mse, rmse: rmse, bias: bias, maxAbs: maxAbs, maxAt: maxAt, mape: mape, zeroAt: zeroAt, nearZero: nearZero, negative: negative,
        scale: scale, mase: mase, maseNote: maseNote, terms: h.length > m ? h.length - m : 0 };
      // Guard: any non-finite metric becomes a form error in C.run (for example squares beyond the number range).
      if (!isFinite(mse) || (mape !== null && !isFinite(mape)) || (mase !== null && !isFinite(mase))) r.overflow = Infinity;
      return r;
    },
    present: function (r, v) {
      var rows = [
        ['Points compared', count(r.n)],
        ['MAE (mean absolute error)', num(r.mae) + ' (units of the series)'],
        ['MSE (mean squared error)', num(r.mse) + ' (squared units)'],
        ['RMSE (root mean squared error)', num(r.rmse) + ' (units of the series)'],
        ['MAPE (mean absolute percentage error)', r.mape !== null ? fmt(r.mape, 2) + '%' + (r.nearZero ? '; caution: some actual values are close to zero and dominate it' : '') + (r.negative ? '; caution: negative actual values, so a percentage may not be meaningful' : '')
          : 'not defined: actual value ' + (r.zeroAt + 1) + ' is 0, and MAPE divides by the actual value. No point was dropped; use MAE or MASE instead'],
        ['MASE (seasonal period ' + v.season + ')', r.mase !== null ? num(r.mase) + (r.mase < 1 ? ': smaller errors than the naive method had on the training data' : r.mase === 1 ? ': the same size as the naive training error' : ': larger errors than the naive method had on the training data') : r.maseNote],
        ['Naive training error used for MASE', r.scale !== null ? num(r.scale) + ' = mean of |y(t) - y(t-' + v.season + ')| over ' + count(r.terms) + ' training differences' : 'none'],
        ['Mean error (bias), actual minus forecast', signed(r.bias) + (r.bias > 0 ? ': forecasts were too low on average' : r.bias < 0 ? ': forecasts were too high on average' : ': no average bias')],
        ['Largest absolute error', num(r.maxAbs) + ' at point ' + (r.maxAt + 1)],
      ];
      var shown = Math.min(r.n, 24), trows = [];
      for (var i = 0; i < shown; i++) trows.push([String(i + 1), num(v.actual[i]), num(v.forecast[i]), signed(r.e[i]), num(Math.abs(r.e[i])), r.pe[i] === null ? 'undefined (actual 0)' : fmt(r.pe[i], 2) + '%']);
      var status = r.mase === null ? 'info' : r.mase < 1 ? 'ok' : 'bad';
      return {
        inputs: [count(r.n) + ' actual and forecast values' + (v.history.length ? ', ' + count(v.history.length) + ' training values' : ', no training history') + ', seasonal period ' + v.season],
        rows: rows,
        status: status,
        verdict: 'MAE ' + num(r.mae) + ', RMSE ' + num(r.rmse) + (r.mase === null ? '. MASE ' + r.maseNote + '.'
          : r.mase < 1 ? '. MASE ' + num(r.mase) + ' is below 1: the errors are smaller than the naive training error.' : '. MASE ' + num(r.mase) + ' is not below 1: the errors are not smaller than the naive training error.'),
        caveat: 'Scores for one test period only. Errors change with the period and the horizon, so compare methods with walk-forward validation over several cut-off dates before you trust one.',
        table: { caption: 'Error for each point (error = actual - forecast)' + (r.n > shown ? '; the first ' + shown + ' of ' + count(r.n) + ' points are shown' : ''), head: ['Point', 'Actual', 'Forecast', 'Error', 'Absolute error', 'Percentage error'], rows: trows },
        bars: { series: true, history: v.history, actual: v.actual, forecast: v.forecast },
      };
    },
  };

  // ---------- Embedding storage (SEO-05B) ----------
  // raw vector bytes = vectors x dimensions x bytes per dimension. Metadata, index overhead and copies are the
  // user's assumptions: no universal overhead exists. Totals stay below Number.MAX_SAFE_INTEGER so byte counts are exact.
  var PRECISION = [['4', 'Float32 (4 bytes per dimension)'], ['2', 'Float16 (2 bytes per dimension)'], ['1', 'Int8 (1 byte per dimension)']];
  var PREC_NAME = { 4: 'Float32', 2: 'Float16', 1: 'Int8' };
  function storage(v) {
    var raw = v.vectors * v.dims * v.prec, meta = v.vectors * v.meta, index = raw * v.overhead / 100;
    var one = raw + meta + index;
    return { perVector: v.dims * v.prec, raw: raw, meta: meta, index: index, one: one, total: one * v.copies, ram: raw + index, raw32: v.vectors * v.dims * 4 };
  }
  C.defs['embedding-storage-calculator'] = {
    name: 'Embedding storage estimate',
    fields: [
      { id: 'vectors', label: 'Number of vectors', type: 'number', int: true, min: 1, max: 1e12, def: 1000000, hint: 'Usually one per chunk of text: documents times chunks per document.' },
      { id: 'dims', label: 'Dimensions per vector', type: 'number', int: true, min: 1, max: 65536, def: 1536, hint: 'Set by the embedding model you choose: check its documentation or the length of one vector it returns.' },
      { id: 'prec', label: 'Storage representation', type: 'select', options: PRECISION, def: 4 },
      { id: 'meta', label: 'Metadata per vector', unit: 'bytes', type: 'number', int: true, min: 0, max: 10000000, def: 0, hint: 'Your assumption for IDs, filter fields and any stored text. 0 leaves it out.' },
      { id: 'overhead', label: 'Index overhead allowance', unit: '% of raw vector bytes', type: 'number', min: 0, max: 1000, def: 0, hint: 'Your assumption. It depends on the index type, its settings and the database; there is no universal figure.' },
      { id: 'copies', label: 'Stored copies, including the primary', type: 'number', int: true, min: 1, max: 100, def: 1, hint: 'For example 3 for one primary and two replicas.' },
    ],
    presets: [
      ['Help centre: 100,000 × 384, Float32', { vectors: 100000, dims: 384, prec: 4, meta: 0, overhead: 0, copies: 1 }, 0],
      ['Archive: 1,000,000 × 1,536, Float32', { vectors: 1000000, dims: 1536, prec: 4, meta: 0, overhead: 0, copies: 1 }, 0],
      ['Same archive at Int8', { vectors: 1000000, dims: 1536, prec: 1, meta: 0, overhead: 0, copies: 1 }, 0],
      ['With metadata, index and replicas', { vectors: 1000000, dims: 768, prec: 2, meta: 500, overhead: 20, copies: 3 }, 0],
      ['384', { dims: 384 }, 1], ['768', { dims: 768 }, 1], ['1,024', { dims: 1024 }, 1], ['1,536', { dims: 1536 }, 1], ['3,072', { dims: 3072 }, 1],
    ],
    presetLabels: ['Examples (made-up sizes)', 'Dimensions only (common vector lengths, not tied to a model)'],
    check: function (v) {
      var s = storage(v);
      if (!(s.total <= Number.MAX_SAFE_INTEGER)) return { vectors: 'The total is above 9,007,199,254,740,991 bytes (about 9 PB), the largest byte count this calculator can show exactly. Use fewer vectors, dimensions or copies.' };
      return {};
    },
    compute: storage,
    present: function (r, v) {
      var rows = [
        ['Bytes per vector', count(r.perVector) + ' bytes = ' + count(v.dims) + ' dimensions × ' + v.prec + (v.prec === 1 ? ' byte' : ' bytes')],
        ['Raw vector bytes', r.raw < 1e3 ? bytes(r.raw) : count(r.raw) + ' bytes = ' + bytes(r.raw)],
        ['Metadata (your assumption)', r.meta ? bytes(r.meta) + ' = ' + count(v.vectors) + ' × ' + count(v.meta) + ' bytes' : 'none entered'],
        ['Index overhead (your assumption, ' + num(v.overhead) + '%)', r.index ? 'about ' + bytes(r.index) : 'none entered'],
        ['One copy', bytes(r.one)],
        ['Stored copies', count(v.copies)],
        ['Total across all copies', bytes(r.total)],
        ['Vectors and index in one copy', bytes(r.ram) + ': what an engine that keeps the index in memory needs in RAM for this collection, before its own working memory'],
      ];
      if (v.prec < 4) rows.push(['Compared with Float32', 'raw vectors ' + bytes(r.raw32) + ' at Float32; ' + PREC_NAME[v.prec] + ' stores ' + (4 / v.prec) + ' times less, with some loss of precision']);
      return {
        inputs: [count(v.vectors) + ' vectors × ' + count(v.dims) + ' dimensions at ' + PREC_NAME[v.prec] + ', metadata ' + count(v.meta) + ' bytes per vector, index overhead ' + num(v.overhead) + '%, ' + v.copies + (v.copies === 1 ? ' copy' : ' copies')],
        rows: rows,
        status: 'info',
        verdict: 'Estimated storage: ' + bytes(r.total) + (v.copies > 1 ? ' for ' + v.copies + ' copies (' + bytes(r.one) + ' each)' : '') + '. Raw vectors: ' + bytes(r.raw) + (v.copies > 1 ? ' per copy' : '') + '.',
        caveat: 'An estimate from your assumptions. Databases add their own per-vector headers, may keep extra copies (for example full-precision vectors for rescoring) and need working memory; check your database\'s sizing guide.',
        bars: { items: [['Raw vectors', r.raw, 0], ['Metadata', r.meta, 1], ['Index overhead', r.index, 2], ['Other copies', r.one * (v.copies - 1), 3]] },
      };
    },
  };
  // ---------- Classification metrics and threshold explorer (SEO-05C) ----------
  // One metric function serves both modes. Conventions as in scikit-learn's model evaluation guide: rows of the confusion
  // matrix are the actual class, columns the predicted class; F1 = 2TP / (2TP + FP + FN). A metric whose denominator is 0
  // is returned as null and shown as "not defined" with the reason: never as 0, NaN or Infinity.
  function ratio(num, den, why) { return den > 0 ? { v: num / den } : { v: null, why: why }; }
  function clsMetrics(tp, tn, fp, fn) {
    var n = tp + tn + fp + fn, pos = tp + fn, neg = tn + fp, predPos = tp + fp, predNeg = tn + fn;
    var m = {
      n: n, pos: pos, neg: neg, predPos: predPos, predNeg: predNeg,
      accuracy: ratio(tp + tn, n, 'no observations'),
      precision: ratio(tp, predPos, 'no positive predictions (TP + FP = 0)'),
      recall: ratio(tp, pos, 'no actual positives (TP + FN = 0)'),
      specificity: ratio(tn, neg, 'no actual negatives (TN + FP = 0)'),
      f1: ratio(2 * tp, 2 * tp + fp + fn, 'TP + FP + FN = 0 (only true negatives)'),
      fpr: ratio(fp, neg, 'no actual negatives (FP + TN = 0)'),
      fnr: ratio(fn, pos, 'no actual positives (FN + TP = 0)'),
      npv: ratio(tn, predNeg, 'no negative predictions (TN + FN = 0)'),
    };
    m.balanced = m.recall.v !== null && m.specificity.v !== null ? { v: (m.recall.v + m.specificity.v) / 2 } : { v: null, why: 'needs both classes in the actual labels' };
    var d = predPos * pos * neg * predNeg;
    m.mcc = d > 0 ? { v: Math.max(-1, Math.min(1, (tp * tn - fp * fn) / (Math.sqrt(predPos * pos) * Math.sqrt(neg * predNeg)))) } : { v: null, why: 'a row or column of the matrix is empty (some libraries report 0 here)' };
    return m;
  }
  C.clsMetrics = clsMetrics;
  var METRICS = [
    ['accuracy', 'Accuracy', '(TP + TN) ÷ all'], ['precision', 'Precision', 'TP ÷ (TP + FP)'], ['recall', 'Recall (sensitivity, true positive rate)', 'TP ÷ (TP + FN)'],
    ['specificity', 'Specificity (true negative rate)', 'TN ÷ (TN + FP)'], ['f1', 'F1 score', '2TP ÷ (2TP + FP + FN)'], ['balanced', 'Balanced accuracy', '(recall + specificity) ÷ 2'],
    ['fpr', 'False positive rate', 'FP ÷ (FP + TN)'], ['fnr', 'False negative rate', 'FN ÷ (FN + TP)'], ['npv', 'Negative predictive value', 'TN ÷ (TN + FN)'],
    ['mcc', 'Matthews correlation coefficient (MCC)', '(TP × TN − FP × FN) ÷ √((TP + FP)(TP + FN)(TN + FP)(TN + FN)), from −1 to 1'],
  ];
  function mval(x) { return x.v === null ? 'not defined' : fmt(x.v, 3); }
  function mtext(x, isMcc) { return x.v === null ? 'not defined: ' + x.why : fmt(x.v, 3) + (isMcc ? '' : ' (' + fmt(x.v * 100, 1) + '%)'); }
  function metricRows(m) { return METRICS.map(function (k) { return [k[1], mtext(m[k[0]], k[0] === 'mcc') + (m[k[0]].v === null ? '' : ' = ' + k[2])]; }); }
  function matrixTable(tp, tn, fp, fn) {
    return { caption: 'Confusion matrix (rows: actual class; columns: predicted class; positive = the class you want to find)', cls: 'calc-matrix', rowHeads: true,
      head: ['Actual \\ Predicted', 'Predicted positive', 'Predicted negative', 'Total'],
      rows: [['Actual positive', 'TP (true positive) = ' + count(tp), 'FN (false negative) = ' + count(fn), count(tp + fn)], ['Actual negative', 'FP (false positive) = ' + count(fp), 'TN (true negative) = ' + count(tn), count(fp + tn)], ['Total', count(tp + fp), count(fn + tn), count(tp + tn + fp + fn)]] };
  }
  function scoreBars(m) { return { scores: METRICS.filter(function (k) { return k[0] !== 'mcc'; }).map(function (k) { return [k[1].replace(/ \(.*\)$/, ''), m[k[0]].v]; }) }; }
  var COUNT_MAX = 1e12;

  C.defs['classification-metrics-calculator'] = {
    name: 'Classification metrics from a confusion matrix',
    modeTitle: 'Mode 1: metrics from a confusion matrix',
    fields: [
      { id: 'tp', label: 'True positives (TP)', type: 'number', int: true, min: 0, max: COUNT_MAX, def: 15, hint: 'Actual positive, predicted positive: for example frauds caught.' },
      { id: 'fn', label: 'False negatives (FN)', type: 'number', int: true, min: 0, max: COUNT_MAX, def: 5, hint: 'Actual positive, predicted negative: frauds missed.' },
      { id: 'fp', label: 'False positives (FP)', type: 'number', int: true, min: 0, max: COUNT_MAX, def: 30, hint: 'Actual negative, predicted positive: false alarms.' },
      { id: 'tn', label: 'True negatives (TN)', type: 'number', int: true, min: 0, max: COUNT_MAX, def: 950, hint: 'Actual negative, predicted negative: normal cases left alone.' },
    ],
    presets: [
      ['Fraud model (lesson)', { tp: 15, fn: 5, fp: 30, tn: 950 }],
      ['"Always not fraud" (imbalanced)', { tp: 0, fn: 20, fp: 0, tn: 980 }],
      ['Balanced classes', { tp: 40, fn: 10, fp: 10, tn: 40 }],
      ['Perfect classifier', { tp: 50, fn: 0, fp: 0, tn: 50 }],
      ['Everything predicted positive', { tp: 20, fn: 0, fp: 980, tn: 0 }],
      ['No observations', { tp: 0, fn: 0, fp: 0, tn: 0 }],
    ],
    presetLabel: 'Examples (made-up counts)',
    check: function (v) { return v.tp + v.tn + v.fp + v.fn > Number.MAX_SAFE_INTEGER ? { tp: 'The total is above 9,007,199,254,740,991, the largest whole number this calculator can count exactly.' } : {}; },
    compute: function (v) { return { m: clsMetrics(v.tp, v.tn, v.fp, v.fn), n: v.tp + v.tn + v.fp + v.fn }; },
    present: function (r, v) {
      var m = r.m, rows = [['Total observations', count(m.n) + ' (' + count(m.pos) + ' actual positive, ' + count(m.neg) + ' actual negative)']].concat(metricRows(m));
      var share = m.n ? m.pos / m.n : 0, imbalanced = m.n > 0 && (share < 0.1 || share > 0.9), base = m.n ? Math.max(m.pos, m.neg) / m.n : 0;
      var verdict = m.n === 0 ? 'No observations: every metric is undefined until you enter at least one count.'
        : 'Accuracy ' + mval(m.accuracy) + ', precision ' + mval(m.precision) + ', recall ' + mval(m.recall) + ', F1 ' + mval(m.f1) + '.' +
          (imbalanced ? ' Imbalanced classes: positives are ' + fmt(share * 100, 1) + '% of observations, so always predicting the larger class would already score an accuracy of ' + fmt(base, 3) + '. Look at recall, precision and balanced accuracy too.' : '');
      return {
        inputs: ['TP ' + count(v.tp) + ', FN ' + count(v.fn) + ', FP ' + count(v.fp) + ', TN ' + count(v.tn)],
        rows: rows, status: 'info', verdict: verdict,
        caveat: '"Not defined" means the formula divides by zero for these counts; it is not the same as a score of 0. Libraries handle these cases differently (scikit-learn lets you choose with zero_division).',
        table: matrixTable(v.tp, v.tn, v.fp, v.fn),
        bars: scoreBars(m),
      };
    },
  };

  // Mode 2: actual labels and predicted probabilities; predicted positive when probability >= threshold.
  var GRID = []; for (var gi = 0; gi <= 20; gi++) GRID.push(gi / 20);
  function countsAt(y, p, t) { var c = { tp: 0, tn: 0, fp: 0, fn: 0 }; for (var i = 0; i < y.length; i++) { var pp = p[i] >= t; if (y[i] === 1) { if (pp) c.tp++; else c.fn++; } else if (pp) c.fp++; else c.tn++; } return c; }
  var SYN_Y = '1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0';
  var SYN_P = '0.95, 0.80, 0.90, 0.85, 0.60, 0.55, 0.70, 0.45, 0.65, 0.35, 0.30, 0.50, 0.25, 0.40, 0.20, 0.15, 0.30, 0.10, 0.05, 0.02';
  C.defs['classification-threshold-explorer'] = {
    name: 'Prediction threshold explorer',
    modeTitle: 'Mode 2: threshold explorer (labels and probabilities)',
    fields: [
      { id: 'labels', label: 'Actual labels (1 = positive, 0 = negative)', type: 'list', min: 1, max: 5000, def: SYN_Y, wide: true, hint: 'One label per case, in the same order as the probabilities. Only 0 and 1 are accepted.' },
      { id: 'probs', label: 'Predicted probability of the positive class', type: 'list', min: 1, max: 5000, def: SYN_P, wide: true, hint: 'Values from 0 to 1, for example from predict_proba on validation data.' },
      { id: 'threshold', label: 'Threshold', type: 'range', min: 0, max: 1, step: 0.01, def: 0.5, hint: 'A case is predicted positive when its probability is greater than or equal to the threshold.' },
      { id: 'costs', label: 'Add misclassification costs', type: 'check', def: false, group: 'cost' },
      { id: 'costFP', label: 'Cost of one false positive', type: 'number', min: 0, max: 1e9, def: 1, when: 'costs', group: 'cost', hint: 'In any unit you choose, for example minutes of review or euros.' },
      { id: 'costFN', label: 'Cost of one false negative', type: 'number', min: 0, max: 1e9, def: 5, when: 'costs', group: 'cost', hint: 'Use the same unit as the false positive.' },
    ],
    groupLegends: { cost: 'Optional: misclassification costs' },
    presets: [
      ['Synthetic example, threshold 0.50', { labels: SYN_Y, probs: SYN_P, threshold: 0.5, costs: false }],
      ['Same data, threshold 0.30 (tied scores)', { labels: SYN_Y, probs: SYN_P, threshold: 0.3, costs: false }],
      ['Same data with costs (FP 1, FN 5)', { labels: SYN_Y, probs: SYN_P, threshold: 0.5, costs: true, costFP: 1, costFN: 5 }],
      ['Only positive labels', { labels: '1, 1, 1, 1', probs: '0.9, 0.6, 0.4, 0.2', threshold: 0.5, costs: false }],
    ],
    presetLabel: 'Examples (made-up data)',
    check: function (v) {
      var e = {}, i;
      for (i = 0; i < v.labels.length; i++) if (v.labels[i] !== 0 && v.labels[i] !== 1) { e.labels = 'Label ' + (i + 1) + ' is ' + num(v.labels[i]) + '. Labels must be 0 (negative) or 1 (positive); nothing is skipped.'; break; }
      for (i = 0; i < v.probs.length; i++) if (v.probs[i] < 0 || v.probs[i] > 1) { e.probs = 'Probability ' + (i + 1) + ' is ' + num(v.probs[i]) + '. Probabilities must be from 0 to 1; nothing is skipped.'; break; }
      if (!e.labels && !e.probs && v.labels.length !== v.probs.length) e.probs = 'Enter one probability for each label: ' + v.labels.length + ' labels and ' + v.probs.length + ' probabilities.';
      return e;
    },
    compute: function (v) {
      var c = countsAt(v.labels, v.probs, v.threshold), m = clsMetrics(c.tp, c.tn, c.fp, c.fn);
      var sweep = GRID.map(function (t) { var k = countsAt(v.labels, v.probs, t), mm = clsMetrics(k.tp, k.tn, k.fp, k.fn); return { t: t, c: k, m: mm, cost: k.fp * v.costFP + k.fn * v.costFN }; });
      var ties = 0; v.probs.forEach(function (p) { if (p === v.threshold) ties++; });
      return { c: c, m: m, sweep: sweep, ties: ties, cost: v.costs ? c.fp * v.costFP + c.fn * v.costFN : null };
    },
    present: function (r, v) {
      var c = r.c, m = r.m, t = v.threshold;
      var rows = [['Rule', 'predicted positive when probability ≥ ' + fmt(t, 2) + (r.ties ? '; ' + r.ties + (r.ties === 1 ? ' case has exactly this probability and counts' : ' cases have exactly this probability and count') + ' as positive' : '')],
        ['Cases', count(m.n) + ' (' + count(m.pos) + ' positive, ' + count(m.neg) + ' negative)' + (m.pos === 0 || m.neg === 0 ? '; only one class is present, so some metrics are not defined' : '')]].concat(metricRows(m));
      if (v.costs) rows.push(['Estimated misclassification cost', num(r.cost) + ' = ' + count(c.fp) + ' × ' + num(v.costFP) + ' + ' + count(c.fn) + ' × ' + num(v.costFN) + ' (' + num(r.cost / m.n) + ' per case)']);
      var cmp = r.sweep.filter(function (s, i) { return i % 2 === 0 && i > 0 && i < 20; });
      var head = ['Threshold', 'TP', 'FP', 'FN', 'TN', 'Precision', 'Recall', 'F1'].concat(v.costs ? ['Cost'] : []);
      return {
        inputs: [count(m.n) + ' labelled cases, threshold ' + fmt(t, 2) + (v.costs ? ', costs FP ' + num(v.costFP) + ' and FN ' + num(v.costFN) : '')],
        rows: rows, status: 'info',
        verdict: 'At threshold ' + fmt(t, 2) + ': TP ' + c.tp + ', FP ' + c.fp + ', FN ' + c.fn + ', TN ' + c.tn + '; precision ' + mval(m.precision) + ', recall ' + mval(m.recall) + ', F1 ' + mval(m.f1) + (v.costs ? '; cost ' + num(r.cost) : '') + '.',
        caveat: 'Moving the threshold only changes how the same probabilities are turned into decisions; the model is not retrained. Choose the threshold on validation data, then measure once on an independent test set.',
        table: [matrixTable(c.tp, c.tn, c.fp, c.fn), { caption: 'Comparison at other thresholds (same data)', head: head,
          rows: cmp.map(function (s) { return [fmt(s.t, 2), String(s.c.tp), String(s.c.fp), String(s.c.fn), String(s.c.tn), mval(s.m.precision), mval(s.m.recall), mval(s.m.f1)].concat(v.costs ? [num(s.cost)] : []); }) }],
        bars: { lines: true, x: GRID, marker: t, xLabel: 'threshold', series: [['Precision', r.sweep.map(function (s) { return s.m.precision.v; })], ['Recall', r.sweep.map(function (s) { return s.m.recall.v; })], ['F1', r.sweep.map(function (s) { return s.m.f1.v; })]] },
      };
    },
  };
})();
