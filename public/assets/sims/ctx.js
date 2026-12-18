/* Simulation: conversation history and the context window. A follow-up question needs the earlier turns; when they do
   not fit, the oldest are dropped or replaced by a short summary. Token numbers are estimates (characters / 4).
   Calculation: AIQPSim.logic.fnd. */
(function () {
  'use strict';
  var Q = (window.AIQPSim = window.AIQPSim || { logic: {}, register: function () {} });
  if (typeof document === 'undefined') return;
  Q.register('ctx', function (S) {
    var F = Q.logic.fnd;
    var cH = S.toggle('history', 'Send the conversation history with the question', true, function () { draw(); });
    var cL = S.range('limit', 'Context limit (estimated tokens, made up)', { min: 140, max: 260, step: 10, value: 240, onChange: function () { draw(); } });
    var cM = S.select('mode', 'When the history does not fit', [['trim', 'Drop the oldest turns'], ['summary', 'Drop, but keep a summary']], 'trim', function () { draw(); });
    var c1 = S.card('What is sent for the new question “' + F.CTX_QUESTION + '” (estimates: characters ÷ 4, rounded up)', S.view), tbl = S.el('table', { class: 'sim-table' }); c1.appendChild(tbl);
    var rA = S.readout('a', 'Estimated tokens used'), rB = S.readout('b', 'Turns dropped'), rC = S.readout('c', 'The follow-up is answered for');
    function row(tb, a, b, c, cls) { var tr = S.el('tr', { class: cls || '' }); tr.appendChild(S.el('th', { text: a })); tr.appendChild(S.el('td', { text: b })); tr.appendChild(S.el('td', { text: c })); tb.appendChild(tr); }
    function draw() {
      var use = cH.get(), lim = cL.get(), mode = cM.get(), v = F.ctxRun(use, lim, mode);
      tbl.textContent = '';
      var th = S.el('thead'), hr = S.el('tr'); ['Message', 'Sent?', 'Tokens'].forEach(function (t) { hr.appendChild(S.el('th', { text: t })); }); th.appendChild(hr); tbl.appendChild(th);
      var tb = S.el('tbody');
      row(tb, 'System: rules and this customer’s orders', 'always', String(F.est(F.CTX_SYSTEM)));
      if (v.summary) row(tb, v.summary, 'yes (written by the application)', String(F.est(v.summary)));
      F.CTX_TURNS.forEach(function (p, i) {
        var sent = use && i >= F.CTX_TURNS.length - v.kept;
        row(tb, 'Turn ' + (i + 1) + ': ' + p[0] + ' / ' + p[1], sent ? 'yes' : use ? 'dropped' : 'no (history off)', String(F.est(p[0]) + F.est(p[1])), sent ? '' : 'sim-last');
      });
      row(tb, 'New question: ' + F.CTX_QUESTION, 'yes', String(F.est(F.CTX_QUESTION)));
      row(tb, 'Room kept for the answer', 'reserved', String(F.CTX_ANSWER));
      tbl.appendChild(tb);
      rA.set(v.total + ' of ' + lim); rB.set(v.dropped + ' of 4'); rC.set(v.oid ? 'order ' + v.oid : 'nothing: it asks which order');
      var why = !use ? 'Each API request stands alone: the model remembers nothing between calls. Without the earlier turns, “it” has nothing to point to, so a careful assistant asks which order is meant.'
        : v.dropped === 0 ? 'Everything fits, so the turn that named order A-1001 is sent and the follow-up can be answered.'
        : v.oid ? 'The oldest turns no longer fit. The summary costs some tokens, so it can push out one more turn, but it keeps the fact that matters: which order the customer asked about.'
        : 'The oldest turns no longer fit, so the turn that named the order was dropped first. The newest turns are kept, but they are small talk, and the follow-up loses its meaning.';
      S.narrate(v.oid ? 'The follow-up is about order ' + v.oid : 'The follow-up cannot be resolved', why + ' The system message is never dropped, and the application, not the model, decides what is sent.');
      if (!use && !v.oid) S.challenge('nohist');
      if (use && lim <= 200 && v.oid) S.challenge('small');
    }
    draw();
  });
})();
