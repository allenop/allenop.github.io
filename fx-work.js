/* =========================================================
   fx-work: "Selected work" cards
   - pointer-tracked tilt, glare, cursor-following border,
     layered parallax and magnetic tags (fine pointers only)
   - staggered scroll-in entrance and an impact count-up
   Respects prefers-reduced-motion and html.motion-paused.
   ========================================================= */
(() => {
  "use strict";

  const grid = document.querySelector(".projects.fxw-grid");
  if (!grid) return;
  const cards = [...grid.querySelectorAll(".fxw")];
  if (!cards.length) return;

  const root = document.documentElement;
  const mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mqFine = window.matchMedia("(hover: hover) and (pointer: fine)");
  const still = () => mqReduce.matches || root.classList.contains("motion-paused");
  const TILT = 5; // degrees
  const MAGNET = 90; // px reach of the tag magnet

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  grid.classList.add("fxw-js");

  cards.forEach((card) => {
    const inner = card.querySelector(".fxw-inner");
    const front = card.querySelector(".fxw-front");
    if (!inner || !front) return;
    const metaEl = card.querySelector(".project-meta");
    const meta = ((metaEl || {}).textContent || "").split("·").map((s) => s.trim());
    // same text, but wrapped so a narrow card breaks the line at the dot, not mid-date
    if (metaEl && meta.length === 2) {
      metaEl.textContent = "";
      metaEl.append(el("span", "", meta[0]), " · ", el("span", "", meta[1]));
    }
    const tags = [...card.querySelectorAll(".tags li")];
    tags.forEach((li, k) => li.style.setProperty("--i", k));

    /* ---------- tilt, glare, parallax, magnetic tags ---------- */
    let rect = null, raf = 0, hovering = false, tagPos = [];
    const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
    let mx = 0, my = 0, ang = 0, angTarget = 0;

    const measure = () => {
      rect = card.getBoundingClientRect();
      tagPos = tags.map((li) => {
        const r = li.getBoundingClientRect();
        return { li, x: r.left + r.width / 2 - rect.left, y: r.top + r.height / 2 - rect.top };
      });
    };
    const reset = () => {
      ["--rx", "--ry", "--px", "--py"].forEach((p) => card.style.removeProperty(p));
      tags.forEach((li) => (li.style.translate = ""));
    };
    const frame = () => {
      raf = 0;
      const calm = still();
      if (calm) { target.x = target.y = 0; }
      cur.x += (target.x - cur.x) * 0.12;
      cur.y += (target.y - cur.y) * 0.12;
      let d = ((angTarget - ang + 540) % 360) - 180;
      ang += d * 0.16;
      card.style.setProperty("--rx", `${(-cur.y * TILT).toFixed(2)}deg`);
      card.style.setProperty("--ry", `${(cur.x * TILT).toFixed(2)}deg`);
      card.style.setProperty("--px", cur.x.toFixed(3));
      card.style.setProperty("--py", cur.y.toFixed(3));
      card.style.setProperty("--fxw-angle", `${ang.toFixed(1)}deg`);
      tagPos.forEach((t) => {
        const dx = mx - t.x, dy = my - t.y, dist = Math.hypot(dx, dy);
        if (!hovering || calm || dist > MAGNET) { t.li.style.translate = ""; return; }
        const pull = (1 - dist / MAGNET) * 0.3;
        t.li.style.translate = `${(dx * pull).toFixed(1)}px ${(dy * pull).toFixed(1)}px`;
      });
      const settling = Math.abs(cur.x - target.x) > 0.002 || Math.abs(cur.y - target.y) > 0.002 || Math.abs(d) > 0.3;
      if (hovering || settling) raf = requestAnimationFrame(frame);
      else if (!hovering) reset();
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    card.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || !mqFine.matches) return;
      hovering = true;
      card.classList.add("is-hover");
      measure();
    });
    card.addEventListener("pointermove", (e) => {
      if (!hovering) return;
      if (!rect) measure();
      mx = e.clientX - rect.left;
      my = e.clientY - rect.top;
      card.style.setProperty("--mx", `${mx.toFixed(0)}px`);
      card.style.setProperty("--my", `${my.toFixed(0)}px`);
      angTarget = (Math.atan2(mx - rect.width / 2, -(my - rect.height / 2)) * 180) / Math.PI;
      if (still()) return;
      target.x = Math.max(-1, Math.min(1, (mx / rect.width) * 2 - 1));
      target.y = Math.max(-1, Math.min(1, (my / rect.height) * 2 - 1));
      kick();
    });
    card.addEventListener("pointerleave", () => {
      if (!hovering) return;
      hovering = false;
      card.classList.remove("is-hover");
      target.x = target.y = 0;
      kick();
    });
    // cached geometry goes stale on scroll/resize
    const invalidate = () => { if (hovering) rect = null; };
    window.addEventListener("scroll", invalidate, { passive: true });
    window.addEventListener("resize", invalidate, { passive: true });
  });

  /* ---------- impact count-up (e.g. "500+") ---------- */
  const countUp = (card, delay) => {
    const strong = card.querySelector(".impact strong");
    if (!strong || still()) return;
    const m = strong.textContent.match(/^(\d[\d,]*)(.*)$/);
    if (!m) return;
    const end = Number(m[1].replace(/,/g, "")), suffix = m[2], final = strong.textContent;
    const dur = 1400;
    strong.textContent = `0${suffix}`;
    setTimeout(() => {
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const v = Math.round(end * (1 - Math.pow(1 - p, 3)));
        strong.textContent = p < 1 ? `${v}${suffix}` : final;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, delay);
  };

  /* ---------- staggered entrance ---------- */
  const show = (card, delay) => {
    card.style.setProperty("--fxw-delay", `${delay}s`);
    card.classList.add("in");
    countUp(card, (delay + 0.66) * 1000);
    // after the choreography has played, pin the final state so it never replays
    setTimeout(() => card.classList.add("fxw-done"), (delay + 2) * 1000);
  };
  if (still() || !("IntersectionObserver" in window)) {
    cards.forEach((c) => { c.classList.add("in", "fxw-done"); });
  } else {
    const io = new IntersectionObserver((entries) => {
      let k = 0;
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        show(en.target, (k++) * 0.14);
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
    cards.forEach((c) => io.observe(c));
  }
})();
