/* fx-marquee: seamless, interactive, JS-driven skills marquee */
(function () {
  'use strict';
  var marquees = Array.prototype.slice.call(document.querySelectorAll('#skills .marquee'));
  if (!marquees.length || !window.requestAnimationFrame) return;
  var section = document.getElementById('skills');
  var grid = section && section.querySelector('.skill-grid');
  var cards = grid ? Array.prototype.slice.call(grid.querySelectorAll('.skill-card')) : [];

  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduced = !!(mq && mq.matches);
  if (mq) {
    var onMq = function (e) { reduced = e.matches; };
    if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
  }

  var BASE = 42;          // px/s drift
  var HOVER_SLOW = 0.15;  // speed factor while hovered
  var rows = [];
  var visible = true;
  var running = false;
  var lastT = 0;
  var lastY = window.pageYOffset || 0;
  var scrollV = 0;        // smoothed scroll velocity (px/s)
  var suppressClick = false;

  /* ---------- aliases / spotlight ---------- */
  var ALIASES = {
    'google cloud': ['Google Cloud Platform', 'Google Cloud'],
    'html5 & css3': ['HTML5', 'CSS3'],
    'express.js': ['Express.js', 'Express'],
    'rest apis': ['REST APIs', 'REST API', 'REST'],
    'microservices': ['microservices', 'microservice'],
    'claude api': ['Claude API', 'Claude'],
    'gemini api': ['Gemini API', 'Gemini'],
    'node.js': ['Node.js', 'Node'],
    'next.js': ['Next.js'],
    'three.js': ['Three.js'],
    'jasmine/karma': ['Jasmine/Karma', 'Jasmine', 'Karma'],
    'ci/cd': ['CI/CD'],
    'agile scrum': ['Agile Scrum', 'Agile'],
    'scikit-learn': ['scikit-learn', 'sklearn']
  };
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); }
  function termsFor(label) {
    var k = label.trim().toLowerCase();
    return ALIASES[k] || [label.trim()];
  }
  function makeRegex(terms) {
    var list = terms.slice().sort(function (a, b) { return b.length - a.length; }).map(esc);
    return new RegExp('(^|[^A-Za-z0-9_])(' + list.join('|') + ')(?![A-Za-z0-9_])', 'gi');
  }
  var origP = [];
  cards.forEach(function (c, i) { var p = c.querySelector('p'); origP[i] = p ? p.innerHTML : null; });

  var caption = null;
  var activeKey = null;
  var IDLE = 'Click a skill to see where I use it';

  function setCaption(label, matched) {
    if (!caption) return;
    caption.textContent = '';
    if (!label) { caption.className = 'container fx-caption'; caption.textContent = IDLE; return; }
    caption.className = 'container fx-caption fx-active';
    var s = document.createElement('strong');
    s.textContent = label;
    if (matched) {
      caption.appendChild(document.createTextNode('Showing where I use '));
      caption.appendChild(s);
      caption.appendChild(document.createTextNode(' · click again to clear'));
    } else {
      caption.appendChild(s);
      caption.appendChild(document.createTextNode(' is part of the wider stack, not listed separately · click again to clear'));
    }
  }

  function allChips() {
    var out = [];
    rows.forEach(function (r) { out = out.concat(r.chips, r.clones); });
    return out;
  }
  function clearSpot() {
    activeKey = null;
    allChips().forEach(function (c) { c.classList.remove('fx-on'); });
    rows.forEach(function (r) { r.chips.forEach(function (c) { c.setAttribute('aria-pressed', 'false'); }); });
    if (grid) grid.classList.remove('fx-spot');
    cards.forEach(function (c, i) {
      c.classList.remove('fx-hit');
      var p = c.querySelector('p');
      if (p && origP[i] !== null && p.querySelector('mark.fx-mark')) p.innerHTML = origP[i];
    });
    setCaption(null);
  }
  function spot(label) {
    var key = label.trim().toLowerCase();
    if (activeKey === key) { clearSpot(); return; }
    clearSpot();
    activeKey = key;
    allChips().forEach(function (c) { if (c.getAttribute('data-fx') === key) c.classList.add('fx-on'); });
    rows.forEach(function (r) { r.chips.forEach(function (c) { if (c.getAttribute('data-fx') === key) c.setAttribute('aria-pressed', 'true'); }); });
    var terms = termsFor(label);
    var any = false;
    cards.forEach(function (c, i) {
      if (!makeRegex(terms).test(' ' + Array.prototype.map.call(c.children, function (n) { return n.textContent; }).join(' \n '))) return;
      any = true;
      c.classList.add('fx-hit');
      var p = c.querySelector('p');
      if (!p) return;
      var text = p.textContent, re = makeRegex(terms), last = 0, m;
      var frag = document.createDocumentFragment();
      while ((m = re.exec(text))) {
        var start = m.index + m[1].length;
        if (start > last) frag.appendChild(document.createTextNode(text.slice(last, start)));
        var mark = document.createElement('mark');
        mark.className = 'fx-mark';
        mark.textContent = m[2];
        frag.appendChild(mark);
        last = start + m[2].length;
      }
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      p.textContent = '';
      p.appendChild(frag);
    });
    if (any && grid) grid.classList.add('fx-spot');
    setCaption(label.trim(), any);
  }

  /* ---------- setup rows ---------- */
  function wrap(v, m) { return m > 0 ? ((v % m) + m) % m : 0; }

  function measure(r) {
    r.clones.forEach(function (c) { if (c.parentNode) c.parentNode.removeChild(c); });
    r.clones = [];
    var cs = window.getComputedStyle(r.track);
    var gap = parseFloat(cs.columnGap || cs.gap) || 0;
    var w = 0;
    r.chips.forEach(function (c) { w += c.getBoundingClientRect().width; });
    r.setW = w + gap * r.chips.length;
    if (r.setW <= 0) return;
    var vw = Math.max(window.innerWidth || 0, r.el.clientWidth || 0);
    var sets = Math.ceil((2 * vw) / r.setW) + 1;
    var frag = document.createDocumentFragment();
    for (var s = 1; s < sets; s++) {
      r.chips.forEach(function (c) {
        var cl = c.cloneNode(true);
        cl.setAttribute('aria-hidden', 'true');
        cl.removeAttribute('role');
        cl.removeAttribute('tabindex');
        cl.removeAttribute('aria-pressed');
        cl.classList.add('fx-clone');
        if (c.getAttribute('data-fx') === activeKey) cl.classList.add('fx-on'); else cl.classList.remove('fx-on');
        r.clones.push(cl);
        frag.appendChild(cl);
      });
    }
    r.track.appendChild(frag);
    r.pos = wrap(r.pos, r.setW);
    paint(r);
  }
  function paint(r) {
    r.track.style.transform = 'translate3d(' + (-wrap(r.pos, r.setW)).toFixed(2) + 'px,0,0)';
  }
  function measureAll() { rows.forEach(measure); }

  marquees.forEach(function (el, idx) {
    var track = el.querySelector('.marquee-track');
    if (!track) return;
    var chips = Array.prototype.slice.call(track.children).filter(function (n) { return n.tagName === 'SPAN'; });
    if (!chips.length) return;
    var r = {
      el: el, track: track, chips: chips, clones: [], dir: el.classList.contains('reverse') ? -1 : 1,
      pos: idx * 260, setW: 0, hoverT: 1, hoverF: 1, inertia: 0,
      dragging: false, pid: null, sx: 0, sy: 0, lx: 0, lt: 0, vel: 0, focus: false
    };
    el.removeAttribute('aria-hidden');
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', idx === 0 ? 'Skills, row 1' : 'Skills, row ' + (idx + 1));
    chips.forEach(function (c, ci) {
      c.setAttribute('data-fx', c.textContent.trim().toLowerCase());
      c.setAttribute('role', 'button');
      c.setAttribute('tabindex', ci === 0 ? '0' : '-1');
      c.setAttribute('aria-pressed', 'false');
    });
    rows.push(r);
    bind(r);
  });
  if (!rows.length) return;

  /* caption */
  var lastMarquee = rows[rows.length - 1].el;
  caption = document.createElement('div');
  caption.className = 'container fx-caption';
  caption.setAttribute('role', 'status');
  caption.setAttribute('aria-live', 'polite');
  caption.textContent = IDLE;
  lastMarquee.parentNode.insertBefore(caption, lastMarquee.nextSibling);

  /* ---------- interaction ---------- */
  function bind(r) {
    var el = r.el;
    el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') r.hoverT = HOVER_SLOW; });
    el.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !r.focus) r.hoverT = 1; });
    el.addEventListener('focusin', function (e) {
      r.focus = true; r.hoverT = HOVER_SLOW;
      el.scrollLeft = 0;
      var chip = e.target, cr = chip.getBoundingClientRect(), er = el.getBoundingClientRect();
      var pad = er.width * 0.12;
      if (cr.left < er.left + pad) r.pos -= (er.left + pad - cr.left);
      else if (cr.right > er.right - pad) r.pos += (cr.right - (er.right - pad));
      paint(r);
    });
    el.addEventListener('focusout', function () { r.focus = false; r.hoverT = 1; });
    el.addEventListener('scroll', function () { el.scrollLeft = 0; });
    el.addEventListener('dragstart', function (e) { e.preventDefault(); });

    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (r.pid !== null) return;
      r.pid = e.pointerId; r.sx = r.lx = e.clientX; r.sy = e.clientY; r.lt = performance.now();
      r.vel = 0; r.dragging = false;
    });
    el.addEventListener('pointermove', function (e) {
      if (e.pointerId !== r.pid) return;
      var dx = e.clientX - r.sx, dy = e.clientY - r.sy;
      if (!r.dragging) {
        if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          r.dragging = true;
          r.inertia = 0;
          el.classList.add('fx-dragging');
          try { el.setPointerCapture(e.pointerId); } catch (err) {}
        } else return;
      }
      var now = performance.now(), dt = Math.max(1, now - r.lt) / 1000, d = e.clientX - r.lx;
      r.pos -= d;
      var v = -d / dt;
      r.vel = r.vel * 0.6 + v * 0.4;
      r.lx = e.clientX; r.lt = now;
      paint(r);
      e.preventDefault();
    });
    function end(e) {
      if (e.pointerId !== r.pid) return;
      var was = r.dragging;
      r.pid = null; r.dragging = false;
      el.classList.remove('fx-dragging');
      try { el.releasePointerCapture(e.pointerId); } catch (err) {}
      if (was) {
        var idle = performance.now() - r.lt;
        r.inertia = (!reduced && e.type === 'pointerup' && idle < 90) ? Math.max(-3500, Math.min(3500, r.vel)) : 0;
        suppressClick = true;
        setTimeout(function () { suppressClick = false; }, 60);
      }
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);

    el.addEventListener('keydown', function (e) {
      var chip = e.target;
      if (!chip.getAttribute || chip.getAttribute('role') !== 'button') return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        spot(chip.textContent);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        var list = r.chips, i = list.indexOf(chip);
        if (i < 0) return;
        var n = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length;
        list[i].setAttribute('tabindex', '-1');
        list[n].setAttribute('tabindex', '0');
        list[n].focus({ preventScroll: true });
      }
    });
  }

  document.addEventListener('click', function (e) {
    if (suppressClick) return;
    var t = e.target;
    if (!t || !t.closest) return;
    var chip = t.closest('#skills .marquee span');
    if (chip) { spot(chip.textContent); return; }
    if (caption && caption.contains(t)) return;
    if (activeKey) clearSpot();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && activeKey) clearSpot();
  });

  /* ---------- loop ---------- */
  function frame(t) {
    if (!running) return;
    var dt = Math.min(0.05, Math.max(0, (t - lastT) / 1000));
    lastT = t;
    var y = window.pageYOffset || 0;
    var inst = dt > 0 ? (y - lastY) / dt : 0;
    lastY = y;
    scrollV += (inst - scrollV) * (1 - Math.exp(-dt * (Math.abs(inst) > Math.abs(scrollV) ? 12 : 4)));
    var still = reduced || document.documentElement.classList.contains('motion-paused');
    var boost = still ? 0 : Math.max(-700, Math.min(700, scrollV * 0.35));
    var base = still ? 0 : BASE;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!r.setW) continue;
      r.hoverF += (r.hoverT - r.hoverF) * (1 - Math.exp(-dt * 6));
      if (!r.dragging) {
        var drift = r.dir * (base + boost) * r.hoverF;
        r.pos += (drift + r.inertia) * dt;
        r.inertia *= Math.exp(-dt * 3.2);
        if (Math.abs(r.inertia) < 1) r.inertia = 0;
        paint(r);
      }
    }
    requestAnimationFrame(frame);
  }
  function update() {
    var should = visible && !document.hidden && !reduced;
    if (should && !running) {
      running = true; lastT = performance.now(); lastY = window.pageYOffset || 0; scrollV = 0;
      requestAnimationFrame(frame);
    } else if (!should) running = false;
  }
  if ('IntersectionObserver' in window) {
    visible = false;
    new IntersectionObserver(function (es) {
      visible = es.some(function (e) { return e.isIntersecting; });
      update();
    }, { rootMargin: '100px 0px' }).observe(section || marquees[0]);
  }
  document.addEventListener('visibilitychange', update);

  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(measureAll, 120); });
  measureAll();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureAll);
  window.addEventListener('load', measureAll);
  update();
})();
