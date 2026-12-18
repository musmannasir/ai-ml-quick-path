/* Simulation: a structured model reply passing through the application's checks (received, JSON, schema, business rules),
   with one retry and a safe fallback. The replies are made up; no model is called. Calculation: AIQPSim.logic.fnd. */
(function () {
  'use strict';
  var Q = (window.AIQPSim = window.AIQPSim || { logic: {}, register: function () {} });
  if (typeof document === 'undefined') return;
  var RAW = {
    ok: '{"intent": "order_status", "order_id": "A-1001", "response": "Order A-1001 has been shipped.", "order_status": "shipped", "next_action": "none", "clarification_required": false}',
    prose: 'Sure! Here is the answer: {"intent": "order_status", "order_id": "A-1001"',
    missing: '{"intent": "order_status", "order_id": "A-1001", "response": "Order A-1001 has been shipped."}',
    types: '{"intent": "order_status", "order_id": 1001, "response": "Order A-1001 is on its way.", "order_status": "on_the_way", "next_action": "none", "clarification_required": "no"}',
    cut: '{"intent": "delivery_date", "order_id": "A-10   (stopped: length limit reached)',
    refuse: 'I can’t help with that.   (stopped: refusal)',
    notyours: '{"intent": "order_status", "order_id": "A-2002", "response": "Order A-2002 has been delivered.", "order_status": "delivered", "next_action": "none", "clarification_required": false}',
    madeup: '{"intent": "delivery_date", "order_id": "A-1002", "response": "Order A-1002 has shipped and arrives on 23 December.", "order_status": "shipped", "next_action": "none", "clarification_required": false}'
  };
  var LABEL = [['ok', 'A valid reply'], ['prose', 'Text around the JSON'], ['missing', 'Required fields missing'], ['types', 'Wrong types and an unknown status'], ['cut', 'Cut off at the length limit'], ['refuse', 'A refusal'], ['notyours', 'Another customer’s order'], ['madeup', 'A status that contradicts the record']];
  var SHOWN = { model: 'Order A-1001 has been shipped.', safe: 'I cannot find that order on your account. Please check the order number.', fallback: 'Sorry, I could not answer that safely. A support agent will reply by email.' };
  Q.register('sov', function (S) {
    var F = Q.logic.fnd;
    var cK = S.select('reply', 'What the model sends back', LABEL, S.preset && F.SOV[S.preset] ? S.preset : 'ok', function () { draw(); });
    var cR = S.toggle('retry', 'Allow one retry with the error message', true, function () { draw(); });
    var cG = S.toggle('good', 'The retry comes back valid', true, function () { draw(); });
    var c1 = S.card('The raw reply (made up). The signed-in customer is C-100, who owns A-1001 and A-1002', S.view), pre = S.el('pre', { class: 'sim-merges' }); c1.appendChild(pre);
    var c2 = S.card('The application’s checks, in order', S.view), tbl = S.el('table', { class: 'sim-table' }); c2.appendChild(tbl);
    var rA = S.readout('a', 'Outcome'), rB = S.readout('b', 'Model calls'), rC = S.readout('c', 'The customer sees');
    function draw() {
      var k = cK.get(), v = F.sovRun(k, cR.get(), cG.get()), c = F.SOV[k];
      pre.textContent = RAW[k];
      tbl.textContent = '';
      var th = S.el('thead'), hr = S.el('tr'); hr.appendChild(S.el('th', { text: 'Check' })); hr.appendChild(S.el('th', { text: 'Result' })); th.appendChild(hr); tbl.appendChild(th);
      var tb = S.el('tbody');
      F.SOV_STAGES.forEach(function (name, i) { var st = v.stages[i], tr = S.el('tr', { class: st === 'fail' ? 'sim-last' : '' }); tr.appendChild(S.el('th', { text: (i + 1) + '. ' + name })); tr.appendChild(S.el('td', { text: st === 'pass' ? 'passed' : st === 'fail' ? 'FAILED: ' + c.why : 'not reached' })); tb.appendChild(tr); });
      tbl.appendChild(tb);
      rA.set(v.outcome); rB.set(String(v.calls)); rC.set(SHOWN[v.shown]);
      var why = c.stage === 0 ? 'Every check passed, so the typed reply is used and its text is shown.'
        : k === 'notyours' ? 'The reply is valid JSON and matches the schema, but the order belongs to another customer. The application, not the model, knows who is signed in, so it replaces the reply with the same answer it gives for an order that does not exist. Retrying would not help.'
        : !c.retry ? 'Retrying does not help here: ' + (k === 'refuse' ? 'a refusal is a decision, not a formatting slip.' : 'a reply that contradicts the order record cannot be trusted, even if a second try looks better.') + ' The application falls back to a safe answer and hands the case to a person.'
        : cR.get() ? (cG.get() ? 'The first reply fails, the application sends the error back once, and the second reply passes every check. That is two model calls, so it costs twice as much and takes longer.' : 'The retry fails too, so the application stops after two calls (it never loops) and shows the safe fallback.')
        : 'Without a retry the first failure goes straight to the safe fallback.';
      S.narrate(v.outcome + ' after ' + v.calls + ' model call' + (v.calls === 1 ? '' : 's'), 'Schema-valid is not the same as correct: the schema checks shape and allowed values, business rules check the facts and who may see them. ' + why);
      if (c.retry && v.outcome === 'accepted after one retry') S.challenge('rescue');
      if (!c.retry && c.stage > 0 && cR.get()) S.challenge('noretry');
    }
    draw();
  });
})();
