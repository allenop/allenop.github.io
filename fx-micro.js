/* fx-micro: tasteful micro-interactions */
(function () {
  "use strict";
  var doc = document;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var P = { passive: true };

  /* 1. Hero name wave */
  function initWave() {
    var title = $(".hero-title");
    if (!title) return;
    var node = null, w = doc.createTreeWalker(title, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { if (w.currentNode.nodeValue.indexOf("Allen") > -1) { node = w.currentNode; break; } }
    if (!node) return;
    var txt = node.nodeValue, i = txt.indexOf("Allen");
    var wrap = doc.createElement("span");
    wrap.className = "fx-name";
    wrap.setAttribute("aria-label", "Allen");
    var letters = "Allen".split("").map(function (ch, n) {
      var s = doc.createElement("span");
      s.className = "fx-l"; s.setAttribute("aria-hidden", "true"); s.textContent = ch;
      wrap.appendChild(s); return s;
    });
    var frag = doc.createDocumentFragment();
    frag.appendChild(doc.createTextNode(txt.slice(0, i)));
    frag.appendChild(wrap);
    frag.appendChild(doc.createTextNode(txt.slice(i + 5)));
    node.parentNode.replaceChild(frag, node);
    var timers = [];
    function bounce(idx, amp) {
      var l = letters[idx]; if (!l) return;
      l.style.setProperty("--fx-amp", amp + "px");
      l.classList.remove("fx-up"); void l.offsetWidth; l.classList.add("fx-up");
      clearTimeout(timers[idx]);
      timers[idx] = setTimeout(function () { l.classList.remove("fx-up"); }, 700);
    }
    var scale = reduce ? 0.3 : 1;
    letters.forEach(function (l, n) {
      l.addEventListener("pointerenter", function (e) {
        if (e.pointerType === "touch") return;
        bounce(n, -14 * scale);
        setTimeout(function () { bounce(n - 1, -8 * scale); bounce(n + 1, -8 * scale); }, 50);
        setTimeout(function () { bounce(n - 2, -3 * scale); bounce(n + 2, -3 * scale); }, 100);
      }, P);
    });
    wrap.addEventListener("click", function () {
      letters.forEach(function (l, n) { setTimeout(function () { bounce(n, -16 * scale); }, n * 70); });
    }, P);
  }

  /* 2. Heading decode */
  function initDecode() {
    var hs = $$(".section-head h2, .term-intro h2, .contact-card h2");
    if (!hs.length || reduce || !("IntersectionObserver" in window)) return;
    var glyphs = "01<>/{}[]#*+=_";
    function run(h) {
      var text = h.textContent, n = text.length;
      if (!n) return;
      var cs = getComputedStyle(h);
      var ov = doc.createElement("span");
      ov.className = "fx-decode"; ov.setAttribute("aria-hidden", "true");
      ov.style.color = cs.color;
      h.classList.add("fx-decoding");
      h.appendChild(ov);
      var dur = 600, start = performance.now();
      (function frame(t) {
        var p = Math.min(1, (t - start) / dur), settled = Math.floor(p * n), out = "";
        for (var k = 0; k < n; k++) {
          var c = text[k];
          out += (k < settled || c === " ") ? c : glyphs[Math.floor(Math.random() * glyphs.length)];
        }
        ov.textContent = out;
        if (p < 1) requestAnimationFrame(frame);
        else { h.classList.remove("fx-decoding"); if (ov.parentNode) ov.parentNode.removeChild(ov); }
      })(start);
    }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { io.unobserve(e.target); run(e.target); }
      });
    }, { threshold: 0.6 });
    hs.forEach(function (h) { io.observe(h); });
  }

  /* 3. Cursor ring */
  function initCursor() {
    if (!fine || reduce) return;
    var ring = doc.createElement("div"), dot = doc.createElement("div"), lab = doc.createElement("span");
    ring.className = "fx-ring"; dot.className = "fx-dot"; lab.className = "fx-ring-label"; lab.textContent = "drag";
    ring.setAttribute("aria-hidden", "true"); dot.setAttribute("aria-hidden", "true");
    ring.appendChild(lab); doc.body.appendChild(ring); doc.body.appendChild(dot);
    var tx = -100, ty = -100, rx = -100, ry = -100, shown = false, raf = 0;
    var HOT = "a, button, .project, .term-chips button, [role=button], .chip, .tags li, .model-chips span, summary, label";
    var TXT = "input[type=text], input:not([type]), input[type=email], input[type=search], textarea";
    function setMode(t) {
      var m = "";
      if (t && t.closest) {
        if (t.closest("#labView canvas")) m = "drag";
        else if (t.closest(TXT)) m = "text";
        else if (t.closest(HOT)) m = "hot";
      }
      ring.dataset.mode = m;
    }
    function tick() {
      rx += (tx - rx) * 0.2; ry += (ty - ry) * 0.2;
      ring.style.transform = "translate3d(" + (rx - 14) + "px," + (ry - 14) + "px,0)";
      if (Math.abs(tx - rx) > 0.1 || Math.abs(ty - ry) > 0.1) raf = requestAnimationFrame(tick); else raf = 0;
    }
    doc.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      tx = e.clientX; ty = e.clientY;
      dot.style.transform = "translate3d(" + (tx - 2.5) + "px," + (ty - 2.5) + "px,0)";
      if (!shown) { shown = true; rx = tx; ry = ty; ring.classList.add("on"); dot.classList.add("on"); }
      setMode(e.target);
      if (!raf) raf = requestAnimationFrame(tick);
    }, P);
    doc.documentElement.addEventListener("mouseleave", function () {
      shown = false; ring.classList.remove("on"); dot.classList.remove("on");
    }, P);
    window.addEventListener("blur", function () { shown = false; ring.classList.remove("on"); dot.classList.remove("on"); }, P);
    doc.addEventListener("pointerdown", function () { ring.classList.add("down"); }, P);
    doc.addEventListener("pointerup", function () { ring.classList.remove("down"); }, P);
  }

  /* 4. Click ripple */
  function initRipple() {
    var SEL = ".btn, .term-chips button, .lab-ui button, .nav-links a";
    doc.addEventListener("pointerdown", function (e) {
      var el = e.target.closest && e.target.closest(SEL);
      if (!el || e.button > 0) return;
      el.classList.add("fx-rip-host");
      var r = el.getBoundingClientRect();
      var size = Math.hypot(Math.max(e.clientX - r.left, r.right - e.clientX), Math.max(e.clientY - r.top, r.bottom - e.clientY)) * 2;
      var s = doc.createElement("span");
      s.className = "fx-ripple"; s.setAttribute("aria-hidden", "true");
      s.style.width = s.style.height = size + "px";
      s.style.left = (e.clientX - r.left - size / 2) + "px";
      s.style.top = (e.clientY - r.top - size / 2) + "px";
      el.appendChild(s);
      setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 700);
    }, P);
  }

  /* 5. Timeline hover */
  function initTimeline() {
    var tl = $("#timeline");
    if (!tl || !fine) return;
    var items = $$(".t-item", tl);
    items.forEach(function (it) {
      var card = $(".t-card", it);
      if (!card) return;
      card.addEventListener("mouseenter", function () {
        tl.classList.add("fx-tl-hover"); it.classList.add("fx-tl-on");
      }, P);
      card.addEventListener("mouseleave", function () {
        tl.classList.remove("fx-tl-hover"); it.classList.remove("fx-tl-on");
      }, P);
    });
  }

  /* 6. Approach glow */
  function initGlow() {
    $$(".a-card").forEach(function (c) {
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty("--gx", (e.clientX - r.left) + "px");
        c.style.setProperty("--gy", (e.clientY - r.top) + "px");
      }, P);
    });
  }

  /* 7. Easter egg */
  function initEgg() {
    var toast = $("#toast");
    if (!toast) return;
    var buf = "", t;
    doc.addEventListener("keydown", function (e) {
      var el = e.target;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
      buf = (buf + e.key.toLowerCase()).slice(-5);
      if (buf === "allen") {
        buf = "";
        toast.textContent = "👋 You found me. Try ⌘K or the terminal.";
        toast.classList.add("show");
        clearTimeout(t);
        t = setTimeout(function () { toast.classList.remove("show"); }, 2400);
      }
    }, P);
  }

  function init() {
    [initWave, initDecode, initCursor, initRipple, initTimeline, initGlow, initEgg].forEach(function (f) {
      try { f(); } catch (err) { /* isolated */ }
    });
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init); else init();
})();
