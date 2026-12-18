/* Simulation: the messages between an assistant app, a tool server and an outside service, step by step.
   A simplified, made-up exchange (field names shortened). No calculation. */
(function () {
  'use strict';
  var Q = (window.AIQPSim = window.AIQPSim || { logic: {}, register: function () {} });
  if (typeof document === 'undefined') return;
  var LANES = ['Assistant app', 'Tool server', 'Weather service'];
  var STEPS = [
    [0, 1, 'initialize', 'Hello. These are the features I support.'],
    [1, 0, 'initialize result', 'Hello. I offer tools.'],
    [0, 1, 'tools/list', 'What tools do you have?'],
    [1, 0, 'tools/list result', 'One tool: get_weather(city), “current weather for a city”.'],
    [0, 0, 'the model decides', 'The model, shown the tool list, asks to call get_weather with city = “Paris”.'],
    [0, 1, 'tools/call', 'Call get_weather with { "city": "Paris" }.'],
    [1, 2, 'a web request', 'The server asks the weather service for Paris.'],
    [2, 1, 'the reply', 'The service returns 18 degrees and clear sky (made up).'],
    [1, 0, 'tools/call result', 'Here is the result as text for the model to read.']];
  // Preset "lifecycle" (lesson app-mcp, 2026-12-17): the 2026-07-28 revision, which has no handshake. Every request carries
  // its protocol version and client capabilities in _meta. Five scenarios, four of them failure paths. Made-up orders.
  var LIFE_LANES = ['Host app (client)', 'MCP server', 'Order service'];
  function lifeSteps(sc, ask) {
    var order = sc === 'toolerr' ? 'A-2002' : 'A-1001', tool = sc === 'unknown' ? 'delete_order' : 'get_order_status';
    var s = sc === 'version'
      ? [[0, 1, 'server/discover', 'The client sends server/discover with version 2099-01-01 in _meta (a made-up newer version).', ''],
         [1, 0, 'error -32022', 'Unsupported protocol version. The error lists what the server supports: 2026-07-28.', 'bad'],
         [0, 1, 'server/discover (retry)', 'The client picks a version both sides support and sends the same request again.', ''],
         [1, 0, 'discover result', 'Versions 2026-07-28, capability: tools, server orders-demo. The client may cache this for ttlMs.', '']]
      : [[0, 1, 'server/discover', 'Which versions and features do you support? Version 2026-07-28 and the client capabilities travel in _meta, as in every request.', ''],
         [1, 0, 'discover result', 'Versions 2026-07-28, capability: tools, server orders-demo. The client may cache this for ttlMs.', '']];
    s.push([0, 1, 'tools/list', 'What tools do you offer?', ''],
      [1, 0, 'tools/list result', 'One tool: get_order_status(order_id), the delivery status of one of the signed-in customer\u2019s orders.', ''],
      [0, 0, 'model chooses', 'The host shows the tool list to the model. The model asks for ' + tool + ' with order_id = ' + order + '.', '']);
    if (ask) s.push([0, 0, 'person approves', 'The host shows the call to the person before sending it.', '']);
    s.push([0, 1, 'tools/call', tool + ' { order_id: ' + order + ' }, again with the version in _meta.', '']);
    if (sc === 'unknown') return s.concat([[1, 0, 'error -32602', 'Unknown tool: delete_order. A protocol error: the request itself is wrong, so the host handles it in code.', 'bad'],
      [0, 0, 'host logs it', 'The model asked for a tool that was never offered. Nothing ran on the server.', 'bad']]);
    if (sc === 'toolerr') return s.concat([[1, 1, 'checks the customer', 'The signed-in customer comes from the sign-in token, never from the model. A-2002 belongs to someone else.', 'warn'],
      [1, 0, 'result, isError: true', 'not allowed: order A-2002 belongs to another customer. A tool error: the model can read it and explain.', 'warn'],
      [0, 0, 'model answers', 'I can only show your own orders.', '']]);
    s.push([1, 1, 'checks the customer', 'The signed-in customer comes from the sign-in token, never from the model. A-1001 is theirs.', ''],
      [1, 2, 'reads the order', 'The server asks the order service for A-1001.', '']);
    if (sc === 'slow') return s.concat([[2, 1, '(no reply)', 'The order service does not answer within the server\u2019s 5-second limit (made up).', 'warn'],
      [1, 0, 'result, isError: true', 'order service unavailable, try again later. The model can tell the person instead of guessing.', 'warn'],
      [0, 0, 'model answers', 'I could not reach the order system just now.', '']]);
    return s.concat([[2, 1, 'order row', 'A-1001: shipped, arriving tomorrow (made up).', ''],
      [1, 0, 'tools/call result', 'resultType: complete, isError: false, and the text for the model.', ''],
      [0, 0, 'model answers', 'Your order A-1001 has shipped and arrives tomorrow.', '']]);
  }
  function lifecycle(S) {
    var st = { step: 0 };
    var cSc = S.select('scenario', 'What happens', [['ok', 'Everything works'], ['version', 'The client asks for a version the server does not know'], ['unknown', 'The model asks for a tool that does not exist'], ['toolerr', 'The tool refuses: another customer\u2019s order'], ['slow', 'The order service does not answer in time']], 'ok', function () { restart(); });
    var cA = S.toggle('ask', 'The host asks the person before calling a tool', false, function () { restart(); });
    S.buttons([{ id: 'next', label: 'Next message', primary: true, onClick: function () { st.step = Math.min(steps().length, st.step + 1); draw(); } }, { id: 'all', label: 'Show all', onClick: function () { st.step = steps().length; draw(); } }, { id: 'reset', label: 'Start again', onClick: restart }]);
    var cv = S.card('Who sends what to whom', S.view), svg = S.svgEl(400, 400, 'Three lanes (host app with its MCP client, MCP server, order service) with one arrow per message shown so far.', cv);
    var rA = S.readout('a', 'Messages'), rB = S.readout('b', 'Outcome'), rC = S.readout('c', 'Server state between requests');
    function steps() { return lifeSteps(cSc.get(), cA.get()); }
    function restart() { st.step = 0; draw(); }
    function draw() {
      var all = steps(), shown = all.slice(0, st.step), x = [70, 210, 340], y0 = 46, dy = 26;
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      LIFE_LANES.forEach(function (n, i) { svg.appendChild(S.svg('text', { x: x[i], y: 16, 'text-anchor': 'middle', 'font-weight': 700, 'font-size': 11, text: n })); svg.appendChild(S.svg('line', { x1: x[i], y1: 26, x2: x[i], y2: 396, class: 'grid', 'stroke-dasharray': '3 3' })); });
      shown.forEach(function (s, i) {
        var y = y0 + i * dy, cls = s[4] === 'bad' ? 'edge sv-s2' : s[4] === 'warn' ? 'edge sv-s1' : 'edge sv-s0', mark = s[4] === 'bad' ? '\u2715 ' : s[4] === 'warn' ? '! ' : '';
        if (s[0] === s[1]) { svg.appendChild(S.svg('rect', { x: x[s[0]] - 62, y: y - 12, width: 124, height: 18, rx: 4, class: 'node' })); svg.appendChild(S.svg('text', { x: x[s[0]], y: y, 'text-anchor': 'middle', 'font-size': 9, text: mark + s[2] })); return; }
        var dir = s[1] > s[0] ? 1 : -1;
        svg.appendChild(S.svg('line', { x1: x[s[0]], y1: y, x2: x[s[1]] - dir * 6, y2: y, class: cls, 'stroke-width': 2, 'stroke-dasharray': s[4] ? '5 3' : 'none' }));
        svg.appendChild(S.svg('path', { d: 'M' + (x[s[1]] - dir * 12) + ' ' + (y - 4) + 'L' + x[s[1]] + ' ' + y + 'L' + (x[s[1]] - dir * 12) + ' ' + (y + 4), class: cls, fill: 'none', 'stroke-width': 2 }));
        svg.appendChild(S.svg('text', { x: (x[s[0]] + x[s[1]]) / 2, y: y - 6, 'text-anchor': 'middle', 'font-size': 9, text: mark + s[2] }));
      });
      var last = shown[shown.length - 1], done = st.step === all.length, sc = cSc.get();
      var outcome = !done ? 'not finished' : sc === 'ok' ? 'answered' : sc === 'version' ? 'answered after one retry' : sc === 'unknown' ? 'protocol error' : 'tool error, explained';
      rA.set(st.step + ' of ' + all.length); rB.set(outcome); rC.set('none');
      S.narrate(last ? 'Message ' + st.step + ': ' + last[2] : 'No messages yet', last ? last[3] : 'Press Next message. In the 2026-07-28 revision there is no handshake: each request carries its own version and capabilities, so the server keeps no session.');
      if (done && sc === 'version') S.challenge('retry');
      if (done && sc === 'toolerr') S.challenge('refuse');
    }
    draw();
  }
  Q.register('mcp', function (S) {
    if (S.preset === 'lifecycle') return lifecycle(S);
    var st = { step: 0 };
    var cS = S.range('step', 'Messages shown', { min: 0, max: STEPS.length, step: 1, value: 0, onChange: function (v) { st.step = v; draw(); } });
    var cA = S.toggle('ask', 'The app asks the person before the tool is called', false, function () { draw(); });
    S.buttons([{ id: 'next', label: 'Next message', primary: true, onClick: function () { st.step = Math.min(STEPS.length, st.step + 1); cS.set(st.step); draw(); } }, { id: 'reset', label: 'Start again', onClick: function () { st.step = 0; cS.set(0); draw(); } }]);
    var cv = S.card('Who sends what to whom', S.view), svg = S.svgEl(380, 330, 'Three lanes (assistant app, tool server, outside service) with arrows for each message shown so far.', cv);
    var rA = S.readout('a', 'Messages'), rB = S.readout('b', 'Person asked');
    function draw() {
      while (svg.firstChild) svg.removeChild(svg.firstChild); var x = [60, 190, 320], y0 = 50, dy = 30;
      LANES.forEach(function (n, i) { svg.appendChild(S.svg('text', { x: x[i], y: 18, 'text-anchor': 'middle', 'font-weight': 700, 'font-size': 11, text: n })); svg.appendChild(S.svg('line', { x1: x[i], y1: 28, x2: x[i], y2: 320, class: 'grid', 'stroke-dasharray': '3 3' })); });
      var asked = false;
      STEPS.slice(0, st.step).forEach(function (s, i) {
        var y = y0 + i * dy; if (s[0] === s[1]) { svg.appendChild(S.svg('rect', { x: x[s[0]] - 50, y: y - 12, width: 100, height: 18, rx: 4, class: 'node' })); svg.appendChild(S.svg('text', { x: x[s[0]], y: y, 'text-anchor': 'middle', 'font-size': 9, text: s[2] })); return; }
        var dir = s[1] > s[0] ? 1 : -1; svg.appendChild(S.svg('line', { x1: x[s[0]], y1: y, x2: x[s[1]] - dir * 6, y2: y, class: 'edge sv-s0', 'stroke-width': 2 })); svg.appendChild(S.svg('path', { d: 'M' + (x[s[1]] - dir * 12) + ' ' + (y - 4) + 'L' + x[s[1]] + ' ' + y + 'L' + (x[s[1]] - dir * 12) + ' ' + (y + 4), class: 'edge sv-s0', fill: 'none', 'stroke-width': 2 })); svg.appendChild(S.svg('text', { x: (x[s[0]] + x[s[1]]) / 2, y: y - 6, 'text-anchor': 'middle', 'font-size': 9, text: s[2] }));
        if (s[2] === 'tools/call' && cA.get()) asked = true;
      });
      var last = st.step ? STEPS[st.step - 1] : null; rA.set(st.step + ' of ' + STEPS.length); rB.set(cA.get() ? (st.step >= 6 ? 'yes, once' : 'not yet') : 'no');
      S.narrate(last ? 'Message ' + st.step + ': ' + last[2] : 'No messages yet', (last ? last[3] + ' ' : '') + 'A tool standard lets an assistant app discover what a server can do and call it in a common way, so each tool does not need its own custom connection. Because a tool can act in the real world, many apps ask the person before it is called' + (cA.get() ? ': here the app pauses before “tools/call”.' : '.'));
      if (st.step === STEPS.length && cA.get()) S.challenge('ask');
    }
    draw();
  });
})();
