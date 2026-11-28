/* fx-nav: command palette, section dots, back-to-top */
(function () {
  'use strict';
  var doc = document, win = window;
  var reduce = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || '');
  var modLabel = isMac ? '⌘' : 'Ctrl';
  var $ = function (s, r) { return (r || doc).querySelector(s); };

  function el(tag, cls, attrs) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function smooth() { return reduce.matches ? 'auto' : 'smooth'; }
  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function goTo(id) {
    var t = doc.getElementById(id);
    if (t) t.scrollIntoView({ behavior: smooth(), block: 'start' });
  }
  function toTop() { win.scrollTo({ top: 0, behavior: smooth() }); }
  function isTyping(t) {
    if (!t || !t.tagName) return false;
    return /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
  }

  var SECTIONS = [
    ['home', 'Home'], ['work', 'Work'], ['experience', 'Experience'], ['approach', 'Approach'],
    ['skills', 'Skills'], ['terminal', 'Terminal'], ['contact', 'Contact']
  ].filter(function (s) { return doc.getElementById(s[0]); });

  /* ---------- Palette ---------- */
  var actions = SECTIONS.map(function (s) {
    return { label: 'Go to ' + s[1], hint: 'Section', run: function () { goTo(s[0]); } };
  });
  actions.push({
    label: 'Copy email', hint: 'Action', run: function () {
      var b = $('#copyEmail'); var addr = b && b.getAttribute('data-email');
      if (!addr) return;
      try {
        if (!navigator.clipboard) throw new Error('no clipboard');
        navigator.clipboard.writeText(addr).then(function () { toast('Email copied: ' + addr); }, function () { toast(addr); });
      } catch (e) { toast(addr); }
    }
  });
  actions.push({
    label: 'Chat on WhatsApp', hint: 'Link', run: function () {
      var a = el('a', '', { href: 'https://wa.me/916380594681?text=Hi%20Allen%2C%20I%20saw%20your%20portfolio%20and%20would%20like%20to%20connect.', target: '_blank', rel: 'noopener' });
      a.style.display = 'none'; doc.body.appendChild(a); a.click(); a.remove();
    }
  });
  actions.push({
    label: 'Copy phone number', hint: 'Action', run: function () {
      var n = '+916380594681';
      try {
        if (!navigator.clipboard) throw new Error('no clipboard');
        navigator.clipboard.writeText(n).then(function () { toast('Phone copied: +91 63805 94681'); }, function () { toast('+91 63805 94681'); });
      } catch (e) { toast('+91 63805 94681'); }
    }
  });
  actions.push({
    label: 'Open GitHub', hint: 'Link', run: function () {
      var a = el('a', '', { href: 'https://github.com/allenop', target: '_blank', rel: 'noopener' });
      a.style.display = 'none'; doc.body.appendChild(a); a.click(); a.remove();
    }
  });
  if (doc.getElementById('terminal')) actions.push({
    label: 'Ask the terminal…', hint: 'Action', run: function () {
      goTo('terminal');
      var i = $('#termInput');
      if (i) setTimeout(function () { try { i.focus({ preventScroll: true }); } catch (e) { i.focus(); } }, reduce.matches ? 0 : 450);
    }
  });
  actions.push({
    label: 'Toggle 3D night mode', hint: 'Action', run: function () {
      var b = $('#lab [data-night]'); if (b) b.click(); else toast('3D viewer not available');
    }
  });
  actions.push({ label: 'Back to top', hint: 'Action', run: toTop });

  function fuzzy(q, text) {
    if (!q) return { score: 0, idx: [] };
    var t = text.toLowerCase(), idx = [], pos = 0, score = 0, last = -2;
    for (var i = 0; i < q.length; i++) {
      var c = q[i]; if (c === ' ') continue;
      var f = t.indexOf(c, pos); if (f < 0) return null;
      score += f === last + 1 ? 0 : 1 + (f - pos);
      if (f === 0 || t[f - 1] === ' ') score -= 1;
      idx.push(f); last = f; pos = f + 1;
    }
    return { score: score, idx: idx };
  }
  function hl(text, idx) {
    var frag = doc.createDocumentFragment(), set = {};
    idx.forEach(function (i) { set[i] = 1; });
    for (var i = 0; i < text.length; i++) {
      if (set[i]) { var m = el('mark'); m.textContent = text[i]; frag.appendChild(m); }
      else frag.appendChild(doc.createTextNode(text[i]));
    }
    return frag;
  }

  var overlay, input, list, items = [], active = 0, lastFocus = null, isOpen = false, hideTimer;

  function build() {
    overlay = el('div', 'fxn-overlay'); overlay.hidden = true;
    var dlg = el('div', 'fxn-dialog', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Command palette' });
    var row = el('div', 'fxn-search');
    row.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
    input = el('input', 'fxn-input', {
      type: 'text', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'fxn-list', 'aria-autocomplete': 'list',
      'aria-label': 'Search actions', placeholder: 'Type a command or search…', autocomplete: 'off', spellcheck: 'false'
    });
    row.appendChild(input);
    list = el('ul', 'fxn-list', { id: 'fxn-list', role: 'listbox', 'aria-label': 'Actions' });
    var foot = el('div', 'fxn-foot');
    foot.innerHTML = '<span><kbd>↑</kbd><kbd>↓</kbd> to move</span><span><kbd>↵</kbd> to run</span><span><kbd>esc</kbd> to close</span>';
    dlg.appendChild(row); dlg.appendChild(list); dlg.appendChild(foot);
    overlay.appendChild(dlg); doc.body.appendChild(overlay);

    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) close(); });
    input.addEventListener('input', render);
    list.addEventListener('mousemove', function (e) {
      var li = e.target.closest && e.target.closest('li[data-i]');
      if (li && +li.dataset.i !== active) setActive(+li.dataset.i, true);
    });
    list.addEventListener('click', function (e) {
      var li = e.target.closest && e.target.closest('li[data-i]');
      if (li) run(+li.dataset.i);
    });
    dlg.addEventListener('keydown', onKey);
  }

  function render() {
    var q = input.value.trim().toLowerCase();
    items = actions.map(function (a) {
      var m = fuzzy(q, a.label); return m ? { a: a, m: m } : null;
    }).filter(Boolean);
    if (q) items.sort(function (x, y) { return x.m.score - y.m.score; });
    list.textContent = '';
    items.forEach(function (it, i) {
      var li = el('li', 'fxn-item', { role: 'option', id: 'fxn-opt-' + i, 'data-i': i, 'aria-selected': 'false' });
      var s = el('span', 'fxn-label'); s.appendChild(hl(it.a.label, it.m.idx));
      var h = el('span', 'fxn-tag'); h.textContent = it.a.hint;
      li.appendChild(s); li.appendChild(h); list.appendChild(li);
    });
    if (!items.length) {
      var e = el('li', 'fxn-empty', { role: 'presentation' }); e.textContent = 'No matching actions'; list.appendChild(e);
    }
    setActive(0);
  }
  function setActive(i, noScroll) {
    active = i;
    var nodes = list.querySelectorAll('.fxn-item');
    for (var k = 0; k < nodes.length; k++) {
      var on = k === i; nodes[k].classList.toggle('on', on); nodes[k].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    if (nodes[i]) {
      input.setAttribute('aria-activedescendant', nodes[i].id);
      if (!noScroll) nodes[i].scrollIntoView({ block: 'nearest' });
    } else input.removeAttribute('aria-activedescendant');
  }
  function run(i) {
    var it = items[i]; if (!it) return;
    close(true);
    setTimeout(function () { it.a.run(); }, 0);
  }
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (items.length) setActive((active + 1) % items.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (items.length) setActive((active - 1 + items.length) % items.length); }
    else if (e.key === 'Home' && e.target !== input) { e.preventDefault(); setActive(0); }
    else if (e.key === 'Enter') { e.preventDefault(); run(active); }
    else if (e.key === 'Tab') { e.preventDefault(); input.focus(); } /* single focusable element: trap */
  }
  function open() {
    if (isOpen) return;
    if (!overlay) build();
    var burger = $('#burger'), nl = $('#navLinks');
    if (burger && burger.getAttribute('aria-expanded') === 'true') burger.click();
    else if (nl) nl.classList.remove('open');
    lastFocus = doc.activeElement; isOpen = true;
    clearTimeout(hideTimer);
    input.value = ''; render();
    overlay.hidden = false;
    doc.documentElement.classList.add('fxn-lock');
    void overlay.offsetWidth;
    overlay.classList.add('open');
    input.focus();
  }
  function close(skipFocus) {
    if (!isOpen) return;
    isOpen = false;
    overlay.classList.remove('open');
    doc.documentElement.classList.remove('fxn-lock');
    var done = function () { overlay.hidden = true; };
    if (reduce.matches) done(); else hideTimer = setTimeout(done, 160);
    if (!skipFocus && lastFocus && lastFocus.focus) {
      // the opener may now be hidden (e.g. "Search" inside the closed mobile menu): fall back to the burger
      var target = lastFocus;
      if (!target.offsetParent || win.getComputedStyle(target).visibility === 'hidden') target = doc.getElementById('burger') || doc.body;
      try { target.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  /* nav triggers */
  var navLinks = $('#navLinks');
  if (navLinks) {
    var btns = navLinks.querySelectorAll('.btn');
    var lastBtn = btns[btns.length - 1];
    var trig = el('button', 'fxn-trigger', { type: 'button', 'aria-label': 'Open command palette', 'aria-haspopup': 'dialog' });
    trig.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><kbd>' + modLabel + ' K</kbd>';
    trig.addEventListener('click', open);
    var mob = el('button', 'fxn-mobile-search', { type: 'button' });
    mob.textContent = 'Search';
    mob.addEventListener('click', open);
    if (lastBtn && lastBtn.parentNode === navLinks) {
      navLinks.insertBefore(trig, lastBtn); navLinks.insertBefore(mob, lastBtn);
    } else { navLinks.appendChild(trig); navLinks.appendChild(mob); }
  }

  doc.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault(); isOpen ? close() : open(); return;
    }
    if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isOpen && !isTyping(e.target)) {
      e.preventDefault(); open();
    }
  });

  /* ---------- Section dots ---------- */
  var dots = {};
  if (SECTIONS.length && win.matchMedia) {
    var rail = el('nav', 'fxn-dots', { 'aria-label': 'Page sections' });
    SECTIONS.forEach(function (s) {
      var b = el('button', 'fxn-dot', { type: 'button', 'aria-label': s[1], 'data-id': s[0] });
      b.innerHTML = '<span class="fxn-dot-label">' + s[1] + '</span><span class="fxn-dot-pip"></span>';
      b.addEventListener('click', function () { goTo(s[0]); });
      rail.appendChild(b); dots[s[0]] = b;
    });
    doc.body.appendChild(rail);
    var current = null;
    var setCur = function (id) {
      if (id === current) return; current = id;
      for (var k in dots) {
        var on = k === id; dots[k].classList.toggle('on', on);
        if (on) dots[k].setAttribute('aria-current', 'true'); else dots[k].removeAttribute('aria-current');
      }
    };
    if ('IntersectionObserver' in win) {
      var vis = {};
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { vis[en.target.id] = en.isIntersecting ? en.intersectionRatio : 0; });
        var best = null, bv = 0;
        SECTIONS.forEach(function (s) { if ((vis[s[0]] || 0) > bv) { bv = vis[s[0]]; best = s[0]; } });
        /* ratio of tall sections is small; fall back to the first visible */
        if (!best) SECTIONS.forEach(function (s) { if (!best && vis[s[0]]) best = s[0]; });
        if (best) setCur(best);
      }, { rootMargin: '-40% 0px -45% 0px', threshold: [0, 0.01, 0.1, 0.5, 1] });
      SECTIONS.forEach(function (s) { io.observe(doc.getElementById(s[0])); });
    }
  }

  /* ---------- Back to top ---------- */
  var top = el('button', 'fxn-top', { type: 'button', 'aria-label': 'Back to top' });
  var R = 20, C = 2 * Math.PI * R;
  top.innerHTML = '<svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><circle class="fxn-ring-bg" cx="24" cy="24" r="' + R + '"/><circle class="fxn-ring" cx="24" cy="24" r="' + R + '" stroke-dasharray="' + C.toFixed(2) + '" stroke-dashoffset="' + C.toFixed(2) + '"/><path class="fxn-arrow" d="M24 31V17M17.5 23.5L24 17l6.5 6.5"/></svg>';
  doc.body.appendChild(top);
  var ring = $('.fxn-ring', top);
  top.addEventListener('click', toTop);
  var ticking = false;
  function update() {
    ticking = false;
    var y = win.pageYOffset || doc.documentElement.scrollTop || 0;
    var max = Math.max(1, doc.documentElement.scrollHeight - win.innerHeight);
    var p = Math.min(1, Math.max(0, y / max));
    ring.style.strokeDashoffset = (C * (1 - p)).toFixed(2);
    var show = y > win.innerHeight * 0.8;
    top.classList.toggle('show', show);
    top.tabIndex = show ? 0 : -1;
    top.setAttribute('aria-hidden', show ? 'false' : 'true');
  }
  function onScroll() { if (!ticking) { ticking = true; win.requestAnimationFrame(update); } }
  win.addEventListener('scroll', onScroll, { passive: true });
  win.addEventListener('resize', onScroll, { passive: true });
  update();
})();
