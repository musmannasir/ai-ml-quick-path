/* Calculator engine (SEO-05A). Brings the build-rendered calculators to life: reads the inputs, validates and
   computes with public/assets/calc-logic.js, and redraws the results. Text goes in with textContent only (no HTML
   strings), nothing is sent anywhere and nothing is stored. Without this script the page shows the worked result
   for the default inputs, rendered by the build from the same logic. */
(function () {
  'use strict';
  var C = window.AIQPCalc;
  if (!C || !document.querySelector) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  var SVG = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs, text) { var e = document.createElementNS(SVG, tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (text !== undefined) e.textContent = text; return e; }

  // Actual-versus-forecast line chart: actual values (history and test) as a solid line with round markers, forecasts as a
  // dashed line with square markers, so the two never differ by colour alone. The table below the chart holds the numbers.
  function drawSeries(b, host) {
    var hist = b.history || [], all = hist.concat(b.actual), fc = b.forecast, n = all.length, h0 = hist.length;
    var vals = all.concat(fc), lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    if (hi === lo) { hi += 1; lo -= 1; }
    var W = 640, H = 240, L = 64, R = 12, T = 14, B = 34;
    var x = function (i) { return L + (n === 1 ? (W - L - R) / 2 : i * (W - L - R) / (n - 1)); };
    var y = function (v) { return T + (hi - v) / (hi - lo) * (H - T - B); };
    var label = 'Line chart of ' + n + ' actual values' + (h0 ? ' (' + h0 + ' training, ' + b.actual.length + ' test)' : '') + ' and ' + fc.length + ' forecasts, from ' + C.format.num(lo) + ' to ' + C.format.num(hi) + '. The table below lists every test point.';
    var root = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'calc-chart', role: 'img', 'aria-label': label });
    [lo, (lo + hi) / 2, hi].forEach(function (v) {
      root.appendChild(svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'calc-grid-line' }));
      root.appendChild(svg('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end', class: 'calc-axis' }, C.format.num(Number(v.toPrecision(6)))));
    });
    if (h0) {
      var sx = (x(h0 - 1) + x(h0)) / 2;
      root.appendChild(svg('line', { x1: sx, x2: sx, y1: T, y2: H - B, class: 'calc-split' }));
      root.appendChild(svg('text', { x: sx - 6, y: H - 12, 'text-anchor': 'end', class: 'calc-axis' }, 'training'));
      root.appendChild(svg('text', { x: sx + 6, y: H - 12, class: 'calc-axis' }, 'test period'));
    } else root.appendChild(svg('text', { x: L, y: H - 12, class: 'calc-axis' }, 'test period, point 1 to ' + n));
    var pts = function (arr, off) { return arr.map(function (v, i) { return x(i + off) + ',' + y(v); }).join(' '); };
    root.appendChild(svg('polyline', { points: pts(all, 0), class: 'calc-ln-actual' }));
    root.appendChild(svg('polyline', { points: pts(fc, h0), class: 'calc-ln-forecast' }));
    var marks = n <= 120;
    if (marks) {
      all.forEach(function (v, i) { root.appendChild(svg('circle', { cx: x(i), cy: y(v), r: 3.5, class: 'calc-pt-actual' })); });
      fc.forEach(function (v, i) { root.appendChild(svg('rect', { x: x(i + h0) - 3.5, y: y(v) - 3.5, width: 7, height: 7, class: 'calc-pt-forecast' })); });
    }
    host.appendChild(root);
    var legend = el('ul', 'calc-legend');
    var a = el('li'); a.appendChild(el('span', 'calc-key calc-key-actual')); a.appendChild(document.createTextNode('Actual: solid line' + (marks ? ', round markers' : ''))); legend.appendChild(a);
    var f = el('li'); f.appendChild(el('span', 'calc-key calc-key-forecast')); f.appendChild(document.createTextNode('Forecast: dashed line' + (marks ? ', square markers' : ''))); legend.appendChild(f);
    host.appendChild(legend);
  }

  // Metric curves against the threshold (SEO-05C): each series has its own dash pattern and marker shape, a gap where the
  // metric is not defined, and a vertical marker at the chosen threshold. The comparison table holds the same numbers.
  var SHAPES = ['circle', 'square', 'diamond'];
  function marker(shape, cx, cy, cls) {
    if (shape === 'circle') return svg('circle', { cx: cx, cy: cy, r: 3.5, class: cls });
    if (shape === 'square') return svg('rect', { x: cx - 3.5, y: cy - 3.5, width: 7, height: 7, class: cls });
    return svg('polygon', { points: [cx, cy - 5, cx + 5, cy, cx, cy + 5, cx - 5, cy].join(' '), class: cls });
  }
  function drawLines(b, host) {
    var W = 640, H = 240, L = 44, R = 12, T = 14, B = 36;
    var x = function (v) { return L + v * (W - L - R); }, y = function (v) { return T + (1 - v) * (H - T - B); };
    var root = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'calc-chart', role: 'img', 'aria-label': 'Line chart of ' + b.series.map(function (s) { return s[0]; }).join(', ') + ' (0 to 1) against the threshold (0 to 1), with a vertical line at the chosen threshold ' + C.format.fmt(b.marker, 2) + '. Gaps mark thresholds where a metric is not defined. The comparison table lists the values.' });
    [0, 0.5, 1].forEach(function (v) {
      root.appendChild(svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'calc-grid-line' }));
      root.appendChild(svg('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end', class: 'calc-axis' }, String(v)));
      root.appendChild(svg('text', { x: x(v), y: H - 18, 'text-anchor': v === 0 ? 'start' : v === 1 ? 'end' : 'middle', class: 'calc-axis' }, String(v)));
    });
    root.appendChild(svg('text', { x: (L + W - R) / 2, y: H - 4, 'text-anchor': 'middle', class: 'calc-axis' }, b.xLabel));
    root.appendChild(svg('line', { x1: x(b.marker), x2: x(b.marker), y1: T, y2: H - B, class: 'calc-split' }));
    b.series.forEach(function (s, k) {
      var runs = [], cur = [];
      s[1].forEach(function (v, i) { if (v === null) { if (cur.length) runs.push(cur); cur = []; } else cur.push(x(b.x[i]) + ',' + y(v)); });
      if (cur.length) runs.push(cur);
      runs.forEach(function (r) { root.appendChild(svg('polyline', { points: r.join(' '), class: 'calc-ln calc-ln-' + k })); });
      s[1].forEach(function (v, i) { if (v !== null && i % 2 === 0) root.appendChild(marker(SHAPES[k], x(b.x[i]), y(v), 'calc-pt calc-pt-' + k)); });
    });
    host.appendChild(root);
    var legend = el('ul', 'calc-legend');
    b.series.forEach(function (s, k) { var li = el('li'); li.appendChild(el('span', 'calc-key calc-key-' + SHAPES[k] + ' calc-seg-' + k)); li.appendChild(document.createTextNode(s[0] + ': ' + ['solid line, round markers', 'dashed line, square markers', 'dotted line, diamond markers'][k])); legend.appendChild(li); });
    var li = el('li'); li.appendChild(document.createTextNode('Vertical dotted line: the chosen threshold')); legend.appendChild(li);
    host.appendChild(legend);
  }

  // Scores from 0 to 1 as labelled bars; an undefined metric says so in words instead of drawing a bar.
  function drawScores(b, host) {
    b.scores.forEach(function (s) {
      var row = el('div', 'calc-cmp'), track = el('div', 'calc-track');
      row.appendChild(el('span', 'calc-cmp-label', s[0] + ': ' + (s[1] === null ? 'not defined' : C.format.fmt(s[1], 3))));
      if (s[1] !== null) { var fill = el('span', 'calc-seg calc-seg-0'); fill.style.width = Math.max(0.6, s[1] * 100) + '%'; track.appendChild(fill); }
      else track.classList.add('calc-track-empty');
      row.appendChild(track); host.appendChild(row);
    });
  }

  document.querySelectorAll('.calc[data-calc]').forEach(function (box) {
    var id = box.getAttribute('data-calc'), def = C.defs[id];
    if (!def) return;
    var form = box.querySelector('.calc-form'), res = box.querySelector('.calc-results');
    var verdict = box.querySelector('.calc-verdict'), rowsEl = box.querySelector('.calc-rows'), bars = box.querySelector('.calc-bars');
    var inputsEl = box.querySelector('.calc-inputs'), caveat = box.querySelector('.calc-caveat'), heading = box.querySelector('.calc-result-title'), copyStatus = box.querySelector('.calc-copy-status');
    var tableWrap = box.querySelector('.calc-table-wrap');
    var last = null;
    function drawTable(list) {
      var ts = [].concat(list || []);
      clear(tableWrap); tableWrap.hidden = !ts.length;
      ts.forEach(function (t) {
        var wrap = el('div', 'table-wrap'), table = el('table', 'calc-table' + (t.cls ? ' ' + t.cls : '')), head = el('tr'), body = el('tbody'), thead = el('thead');
        table.appendChild(el('caption', '', t.caption));
        t.head.forEach(function (h) { var th = el('th', '', h); th.setAttribute('scope', 'col'); head.appendChild(th); });
        thead.appendChild(head); table.appendChild(thead);
        t.rows.forEach(function (r) { var tr = el('tr'); r.forEach(function (c, i) { var cell = el(t.rowHeads && i === 0 ? 'th' : 'td', '', c); if (t.rowHeads && i === 0) cell.setAttribute('scope', 'row'); tr.appendChild(cell); }); body.appendChild(tr); });
        table.appendChild(body); wrap.appendChild(table); tableWrap.appendChild(wrap);
      });
    }

    function control(f) { return form.querySelector('[name="' + f.id + '"]'); }
    function read() { var raw = {}; def.fields.forEach(function (f) { var c = control(f); raw[f.id] = f.type === 'check' ? c.checked : c.value; }); return raw; }
    function write(values) {
      def.fields.forEach(function (f) { if (!(f.id in values)) return; var c = control(f); if (f.type === 'check') c.checked = !!values[f.id]; else c.value = String(values[f.id]); });
    }
    function syncDependents() {
      def.fields.forEach(function (f) { if (!f.when) return; var on = control(def.fields.filter(function (x) { return x.id === f.when; })[0]).checked; control(f).disabled = !on; });
    }

    function drawBars(b) {
      clear(bars);
      if (b.lines) { drawLines(b, bars); return; }
      if (b.scores) { drawScores(b, bars); return; }
      if (b.series) { drawSeries(b, bars); return; }
      if (b.compare) {
        var top = Math.max.apply(null, b.items.map(function (i) { return i[1]; }));
        b.items.forEach(function (i) {
          var row = el('div', 'calc-cmp'), track = el('div', 'calc-track'), fill = el('span', 'calc-seg calc-seg-' + i[2]);
          fill.style.width = Math.max(0.6, i[1] / top * 100) + '%';
          track.appendChild(fill);
          row.appendChild(el('span', 'calc-cmp-label', i[0] + ': ' + C.format.count(i[1])));
          row.appendChild(track); bars.appendChild(row);
        });
        return;
      }
      var total = b.items.reduce(function (a, i) { return a + i[1]; }, 0), scale = Math.max(total, b.capacity || 0);
      var track = el('div', 'calc-track calc-stack'), legend = el('ul', 'calc-legend');
      b.items.forEach(function (i) {
        if (!(i[1] > 0)) return;
        var seg = el('span', 'calc-seg calc-seg-' + i[2]); seg.style.width = (i[1] / scale * 100) + '%'; track.appendChild(seg);
        var li = el('li'); li.appendChild(el('span', 'calc-key calc-seg-' + i[2])); li.appendChild(document.createTextNode(i[0] + ': ' + C.format.bytes(i[1]))); legend.appendChild(li);
      });
      bars.appendChild(track);
      if (b.capacity) {
        var mark = el('span', 'calc-cap'); mark.style.left = Math.min(100, b.capacity / scale * 100) + '%'; track.appendChild(mark);
        bars.appendChild(el('p', 'calc-cap-label small', '| marks the ' + b.capacityLabel.charAt(0).toLowerCase() + b.capacityLabel.slice(1) + (total > b.capacity ? '; the bar runs past it' : '')));
      }
      bars.appendChild(legend);
    }

    function showErrors(errors) {
      def.fields.forEach(function (f) {
        var c = control(f), msg = form.querySelector('#' + c.id + '-err'), e = errors[f.id];
        if (e) { c.setAttribute('aria-invalid', 'true'); msg.textContent = e; msg.hidden = false; }
        else { c.removeAttribute('aria-invalid'); msg.textContent = ''; msg.hidden = true; }
      });
    }

    function update() {
      syncDependents();
      form.querySelectorAll('output[for]').forEach(function (o) { var c = form.querySelector('#' + o.getAttribute('for')); if (c) o.textContent = Number(c.value).toFixed(2); });
      var out = C.run(id, read());
      showErrors(out.ok ? {} : out.errors);
      res.classList.toggle('calc-invalid', !out.ok);
      if (!out.ok) {
        last = null;
        var first = def.fields.filter(function (f) { return out.errors[f.id]; })[0];
        verdict.textContent = first ? 'Check "' + first.label + '": ' + out.errors[first.id] : out.errors._form;
        verdict.setAttribute('data-status', 'bad');
        clear(rowsEl); clear(bars); drawTable(null); caveat.textContent = ''; inputsEl.textContent = '';
        return;
      }
      last = out;
      heading.textContent = 'Result';
      inputsEl.textContent = out.view.inputs.join('; ');
      verdict.textContent = out.view.verdict;
      verdict.setAttribute('data-status', out.view.status);
      clear(rowsEl);
      out.view.rows.forEach(function (r) { var d = el('div'); d.appendChild(el('dt', '', r[0])); d.appendChild(el('dd', '', r[1])); rowsEl.appendChild(d); });
      caveat.textContent = out.view.caveat;
      drawTable(out.view.table);
      bars.hidden = false; drawBars(out.view.bars);
    }

    form.addEventListener('input', update);
    form.addEventListener('change', update);
    form.addEventListener('submit', function (e) { e.preventDefault(); update(); });
    box.querySelectorAll('[data-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = def.presets[Number(b.getAttribute('data-preset'))];
        write(p[1]); update(); copyStatus.textContent = 'Preset applied: ' + p[0] + '.';
      });
    });
    box.querySelector('[data-calc-reset]').addEventListener('click', function () {
      write(C.defaults(def)); update(); copyStatus.textContent = 'All inputs reset to their defaults.';
      var first = form.querySelector('input, select, textarea'); if (first) first.focus({ preventScroll: reduce });
    });
    box.querySelector('[data-calc-copy]').addEventListener('click', function () {
      if (!last) { copyStatus.textContent = 'Nothing to copy: fix the highlighted input first.'; return; }
      var text = C.text(id, last);
      var done = function () { copyStatus.textContent = 'Result copied to the clipboard.'; };
      var fail = function () { copyStatus.textContent = 'Copying is blocked in this browser; select the result text and copy it instead.'; };
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fail); else fail(); } catch (e) { fail(); }
    });
    form.hidden = false;
    box.classList.add('calc-live');
    update();
  });
})();
