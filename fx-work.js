/* =========================================================
   fx-work: "Selected work" cards
   - builds a "case file" back face per card + a flip button
     (button with aria-expanded; Enter/Space via the button,
     click/tap anywhere on the card, Escape to flip back)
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

  cards.forEach((card, i) => {
    const inner = card.querySelector(".fxw-inner");
    const front = card.querySelector(".fxw-front");
    if (!inner || !front) return;
    const num = String(i + 1).padStart(2, "0");
    const title = (card.querySelector("h3") || {}).textContent || "";
    const metaEl = card.querySelector(".project-meta");
    const meta = ((metaEl || {}).textContent || "").split("·").map((s) => s.trim());
    // same text, but wrapped so a narrow card breaks the line at the dot, not mid-date
    if (metaEl && meta.length === 2) {
      metaEl.textContent = "";
      metaEl.append(el("span", "", meta[0]), " · ", el("span", "", meta[1]));
    }
    const impact = card.querySelector(".impact");
    const tags = [...card.querySelectorAll(".tags li")];
    tags.forEach((li, k) => li.style.setProperty("--i", k));

    /* ---------- back face, built from the card's own text ---------- */
    const back = el("div", "fxw-face fxw-back");
    back.id = `fxw-back-${num}`;
    back.setAttribute("role", "group");
    back.setAttribute("aria-label", `Case file: ${title}`);
    const band = el("div", "fxw-band");
    const bandNum = el("span", "fxw-band-num", num);
    bandNum.setAttribute("aria-hidden", "true");
    band.append(bandNum, el("span", "fxw-band-eyebrow", `Case file · ${num} / ${String(cards.length).padStart(2, "0")}`), el("p", "fxw-band-title", title));

    const spec = el("dl", "fxw-spec");
    const row = (label, content, wide) => {
      const d = el("div", wide ? "wide" : "");
      d.style.setProperty("--i", spec.children.length);
      const dd = el("dd");
      if (typeof content === "string") dd.textContent = content; else dd.append(content);
      d.append(el("dt", "", label), dd);
      spec.append(d);
      return dd;
    };
    if (meta[0]) row("Client", meta[0]);
    if (meta[1]) row("Timeline", meta[1]);
    if (impact) {
      const frag = document.createDocumentFragment();
      impact.childNodes.forEach((n) => frag.append(n.cloneNode(true)));
      row("Outcome", frag, true).classList.add("fxw-out");
    }
    if (tags.length) {
      const ul = el("ul", "fxw-stack");
      tags.forEach((t, k) => {
        const li = el("li");
        li.style.setProperty("--i", k);
        const idx = el("i", "", String(k + 1).padStart(2, "0"));
        idx.setAttribute("aria-hidden", "true");
        li.append(idx, document.createTextNode(t.textContent));
        ul.append(li);
      });
      row(`Stack · ${tags.length}`, ul, true);
    }
    back.append(band, spec);
    back.inert = true;
    inner.append(back);

    /* ---------- flip button ---------- */
    const btn = el("button", "fxw-flip");
    btn.type = "button";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", back.id);
    const ico = el("span", "fxw-flip-ico");
    ico.setAttribute("aria-hidden", "true");
    const txt = el("span", "fxw-flip-txt", "Details");
    btn.append(ico, txt, el("span", "sr-only", `: ${title}`));
    card.append(btn);

    let turnTimer = 0;
    const setFlip = (on) => {
      if (card.classList.contains("is-flipped") === on) return;
      card.classList.toggle("is-flipped", on);
      btn.setAttribute("aria-expanded", String(on));
      txt.textContent = on ? "Close" : "Details";
      front.inert = on;
      back.inert = !on;
      if (!still()) {
        card.classList.add("fxw-turning");
        clearTimeout(turnTimer);
        turnTimer = setTimeout(() => card.classList.remove("fxw-turning"), 420);
      }
    };
    const toggle = () => setFlip(!card.classList.contains("is-flipped"));
    btn.addEventListener("click", (e) => { e.stopPropagation(); toggle(); });
    card.addEventListener("click", (e) => {
      if (e.target.closest("a, button")) return;
      const sel = window.getSelection && window.getSelection();
      if (sel && !sel.isCollapsed && card.contains(sel.anchorNode)) return; // let people select text
      toggle();
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && card.classList.contains("is-flipped")) { setFlip(false); btn.focus(); }
    });

    // the button and the back-face band line up with the visual's lower edge
    const viz = front.querySelector(".viz");
    if (viz) {
      const seam = () => card.style.setProperty("--fxw-seam", `${viz.offsetHeight}px`);
      seam();
      if ("ResizeObserver" in window) new ResizeObserver(seam).observe(viz);
    }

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
      const flipped = card.classList.contains("is-flipped");
      tagPos.forEach((t) => {
        const dx = mx - t.x, dy = my - t.y, dist = Math.hypot(dx, dy);
        if (!hovering || calm || flipped || dist > MAGNET) { t.li.style.translate = ""; return; }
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
      card.style.setProperty("--mxr", `${(rect.width - mx).toFixed(0)}px`);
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
