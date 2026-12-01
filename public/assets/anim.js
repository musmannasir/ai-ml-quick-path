/* Concept animations (docs/ANIMATIONS_PLAN.md). The build writes the picture, the step list and hidden controls into the page;
   this file shows the controls, highlights one step at a time and moves the dot. Nothing plays on its own, only one animation
   plays at a time, and an animation pauses when it scrolls out of view or its tab is hidden. No inline styles: the dot moves with
   the Web Animations API, and with reduced motion it jumps instead. */
(function () {
  'use strict';
  var doc = document, roots = [].slice.call(doc.querySelectorAll('[data-anim]'));
  if (!roots.length) return;
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var prefs = window.AIQPPrefs || { get: function () { return null; }, set: function () {} };
  var all = [];
  function $$(sel, el) { return [].slice.call((el || doc).querySelectorAll(sel)); }

  roots.forEach(function (root) {
    var cases = $$('[data-an-case]', root), scnBtns = $$('[data-an-scn]', root);
    var ctl = root.querySelector('.an-ctl'), say = root.querySelector('.an-say');
    var bPlay = root.querySelector('.an-play'), prog = root.querySelector('.an-prog'), count = root.querySelector('.an-count'), speed = root.querySelector('.an-speed');
    var cur = 0, idx = -1, timer = null, playing = false;
    root.classList.add('an-on'); ctl.hidden = false;
    var scnBar = root.querySelector('.an-scn'); if (scnBar) scnBar.hidden = false;
    var saved = prefs.get('animSpeed'); if (saved && speed.querySelector('option[value="' + saved + '"]')) speed.value = saved;

    function steps() { return $$('.an-step', cases[cur]); }
    function svg() { return cases[cur].querySelector('svg'); }

    function moveDot(li) {
      var dot = svg().querySelector('.an-dot');
      var p = li.getAttribute('data-p').split(' ').map(Number);
      dot.classList.add('on');
      dot.setAttribute('cx', p[0]); dot.setAttribute('cy', p[1]);
      if (dot.getAnimations) dot.getAnimations().forEach(function (a) { a.cancel(); });
      var endX = p[p.length - 2], endY = p[p.length - 1];
      if (p.length < 4 || RM || !dot.animate) { dot.setAttribute('cx', endX); dot.setAttribute('cy', endY); return; }
      var frames = [];
      for (var i = 0; i < p.length; i += 2) frames.push({ transform: 'translate(' + (p[i] - p[0]) + 'px,' + (p[i + 1] - p[1]) + 'px)' });
      try {
        var an = dot.animate(frames, { duration: Math.min(900, +speed.value * 0.45) * (frames.length > 2 ? 1.4 : 1), easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
        an.onfinish = function () { dot.setAttribute('cx', endX); dot.setAttribute('cy', endY); an.cancel(); };
      } catch (e) { dot.setAttribute('cx', endX); dot.setAttribute('cy', endY); }
    }

    // ---- Scene animations: every element carries one state per step (data-k); move it from its current state to the new one ----
    var typing = null;
    function setText(t, str) {
      while (t.firstChild) t.removeChild(t.firstChild);
      var lines = String(str || '').split('\n');
      if (lines.length < 2) { t.textContent = lines[0]; return; }
      lines.forEach(function (l, j) { var sp = doc.createElementNS('http://www.w3.org/2000/svg', 'tspan'); sp.setAttribute('x', '0'); sp.setAttribute('dy', j ? '17' : '0'); sp.textContent = l; t.appendChild(sp); });
    }
    function tween(el, from, to, attr, dur) {
      if (el.getAnimations) el.getAnimations().forEach(function (a) { a.cancel(); });
      el.setAttribute(attr, to.attr);
      if (RM || !el.animate || from.css === to.css) return;
      try { el.animate([from.css, to.css], { duration: dur, easing: 'cubic-bezier(.4,0,.2,1)' }); } catch (e) {}
    }
    function applyScene(s, k) {
      var els = $$('[data-k]', s); if (!els.length) return;
      if (typing) { clearInterval(typing); typing = null; }
      var dur = Math.min(800, +speed.value * 0.45);
      els.forEach(function (el) {
        var all = el._k || (el._k = JSON.parse(el.getAttribute('data-k')));
        var st = all[k + 1], prev = el._now || st;
        el._now = st;
        var x = st.x || 0, y = st.y || 0, o = st.o == null ? 1 : st.o, px = prev.x || 0, py = prev.y || 0, po = prev.o == null ? 1 : prev.o;
        tween(el, { css: { transform: 'translate(' + px + 'px,' + py + 'px)', opacity: po } }, { attr: 'translate(' + x + ' ' + y + ')', css: { transform: 'translate(' + x + 'px,' + y + 'px)', opacity: o } }, 'transform', dur);
        el.setAttribute('opacity', o);
        el.setAttribute('class', el.getAttribute('class').split(' ').filter(function (c) { return c.indexOf('sc-') === 0; }).concat(st.c ? st.c.split(' ') : []).join(' '));
        var bar = el.querySelector('.sc-bar');
        if (bar) { var sv = st.s || 0, ps = prev.s || 0; tween(bar, { css: { transform: 'scale(' + ps + ',1)' } }, { attr: 'scale(' + sv + ' 1)', css: { transform: 'scale(' + sv + ',1)' } }, 'transform', dur); }
        var t = el.querySelector('.sc-t');
        if (t) {
          var str = st.t || '';
          if (st.type && !RM && str) {
            var shown = 0; setText(t, '');
            typing = setInterval(function () { shown += 2; setText(t, str.slice(0, shown)); if (shown >= str.length) { clearInterval(typing); typing = null; } }, 28);
          } else setText(t, str);
        }
      });
    }

    function goTo(i, announce) {
      var list = steps(), n = list.length;
      idx = Math.max(-1, Math.min(i, n - 1));
      var s = svg();
      applyScene(s, idx);
      var cap = s.querySelector('.sc-cap');
      if (cap) cap.textContent = idx >= 0 ? 'Step ' + (idx + 1) + ' of ' + n + ': ' + list[idx].querySelector('.an-sl').textContent : 'Press Play, or step through with the arrow buttons';
      $$('[data-s]', s).forEach(function (el) {
        var j = +el.getAttribute('data-s');
        el.classList.toggle('done', j < idx); el.classList.toggle('cur', j === idx);
      });
      var nodes = idx >= 0 ? list[idx].getAttribute('data-nodes').split(' ') : [];
      $$('[data-n]', s).forEach(function (el) { el.classList.toggle('cur', nodes.indexOf(el.getAttribute('data-n')) >= 0); });
      list.forEach(function (li, j) {
        li.classList.toggle('done', j < idx); li.classList.toggle('cur', j === idx);
        if (j === idx) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
      var dot = s.querySelector('.an-dot') || { classList: { remove: function () {} } };
      if (idx >= 0) {
        if (s.querySelector('.an-dot')) moveDot(list[idx]);
        var ol = list[idx].parentNode;
        if (ol.scrollHeight > ol.clientHeight) ol.scrollTop = list[idx].offsetTop - ol.clientHeight / 2 + list[idx].clientHeight / 2;
        say.setAttribute('aria-live', announce ? 'polite' : 'off');
        var route = list[idx].querySelector('.an-route').textContent;
        say.textContent = 'Step ' + (idx + 1) + ' of ' + n + ': ' + (route ? route + '. ' : '') +
          list[idx].querySelector('.an-sl').textContent + '. ' + ((list[idx].querySelector('.an-sd') || {}).textContent || '');
      } else { dot.classList.remove('on'); say.textContent = ''; }
      prog.max = n; prog.value = idx + 1; count.textContent = (idx + 1) + ' / ' + n;
      root.classList.toggle('an-started', idx >= 0);
    }

    function tick() {
      if (idx >= steps().length - 1) { pause(true); return; }
      goTo(idx + 1, false); timer = setTimeout(tick, +speed.value);
    }
    function play() {
      all.forEach(function (o) { if (o !== api) o.pause(); });
      if (idx >= steps().length - 1) goTo(-1);
      playing = true; bPlay.textContent = '❚❚ Pause'; bPlay.setAttribute('aria-label', 'Pause'); tick();
    }
    function pause(ended) {
      clearTimeout(timer);
      if (!playing) return;
      playing = false; bPlay.textContent = ended ? '↺ Replay' : '▶ Play'; bPlay.setAttribute('aria-label', ended ? 'Replay' : 'Play');
      say.setAttribute('aria-live', 'polite');
    }
    function showCase(k) {
      pause(); cur = k;
      cases.forEach(function (c, j) { c.hidden = j !== k; });
      scnBtns.forEach(function (b, j) { b.setAttribute('aria-pressed', String(j === k)); });
      bPlay.textContent = '▶ Play'; bPlay.setAttribute('aria-label', 'Play');
      goTo(-1);
    }

    bPlay.addEventListener('click', function () { if (playing) pause(); else play(); });
    root.querySelector('.an-next').addEventListener('click', function () { pause(); goTo(idx + 1, true); });
    root.querySelector('.an-prev').addEventListener('click', function () { pause(); goTo(idx - 1, true); });
    root.querySelector('.an-rst').addEventListener('click', function () { pause(); bPlay.textContent = '▶ Play'; bPlay.setAttribute('aria-label', 'Play'); goTo(-1); });
    speed.addEventListener('change', function () { prefs.set('animSpeed', speed.value); if (playing) { clearTimeout(timer); timer = setTimeout(tick, +speed.value); } });
    scnBtns.forEach(function (b, j) { b.addEventListener('click', function () { showCase(j); }); });
    cases.forEach(function (c) {
      $$('.an-step', c).forEach(function (li, j) { li.addEventListener('click', function () { pause(); goTo(j, true); }); });
    });
    root.addEventListener('keydown', function (e) {
      if (e.target.tagName === 'SELECT' || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); pause(); goTo(idx + 1, true); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); pause(); goTo(idx - 1, true); }
    });
    var api = { pause: function () { pause(); } };
    all.push(api);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (en) { if (!en.isIntersecting) pause(); }); }, { threshold: 0.15 }).observe(root);
    }
    showCase(0);
  });
})();
