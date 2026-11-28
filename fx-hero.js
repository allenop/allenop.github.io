/* =========================================================
   Hero upgrades: local time, shortcut hint, railway stats line,
   parallax depth.
   ========================================================= */
(() => {
  "use strict";

  const hero = document.getElementById("home");
  if (!hero) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Chennai local time ---------- */
  const timeEl = document.getElementById("localTime");
  if (timeEl) {
    const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
    const tick = () => { timeEl.textContent = `${fmt.format(new Date())} IST`; };
    tick();
    setInterval(tick, 15000);
  }

  /* ---------- "press Ctrl/⌘ K" opens the command palette ---------- */
  const heroK = document.getElementById("heroK");
  if (heroK) {
    const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    const mod = heroK.querySelector(".kbd-mod");
    if (mod && isMac) mod.textContent = "⌘";
    heroK.addEventListener("click", () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: !isMac, metaKey: isMac, bubbles: true }));
    });
  }

  /* ---------- stats as stations: a train runs along the line ---------- */
  const stats = document.getElementById("stats");
  const track = stats && stats.querySelector(".stats-track");
  const train = track && track.querySelector(".train");
  const cards = stats ? [...stats.querySelectorAll(".stat")] : [];
  if (stats && track && train && cards.length) {
    let stations = [];
    let width = 0;
    const layout = () => {
      track.querySelectorAll(".station").forEach((s) => s.remove());
      const box = stats.getBoundingClientRect();
      width = box.width;
      stations = cards.map((c) => {
        const r = c.getBoundingClientRect();
        const dot = document.createElement("span");
        dot.className = "station";
        dot.style.left = `${r.left - box.left + r.width / 2}px`;
        track.appendChild(dot);
        return { x: r.left - box.left + r.width / 2, dot, card: c };
      });
    };
    const inLine = () => getComputedStyle(track).display !== "none";

    let visible = true, raf = null, t0 = performance.now(), cycleIdx = 0, cycleTimer = null;
    const LOOP = 10000; // ms per run, including a pause off-screen
    let pausedAt = 0;
    const frame = (now) => {
      if (document.documentElement.classList.contains("motion-paused")) {
        if (!pausedAt) pausedAt = now;
        raf = visible && !document.hidden ? requestAnimationFrame(frame) : null;
        return;
      }
      if (pausedAt) { t0 += now - pausedAt; pausedAt = 0; }
      const p = ((now - t0) % LOOP) / LOOP;
      const run = Math.min(1, p / 0.8); // 80% running, 20% waiting
      const eased = run < 0.5 ? 2 * run * run : 1 - Math.pow(-2 * run + 2, 2) / 2;
      const x = eased * (width + 92);
      train.style.transform = `translateX(${x}px)`;
      stations.forEach((s) => {
        const near = x - 10 > s.x - 40 && x - 10 < s.x + 140;
        s.dot.classList.toggle("lit", near);
        s.card.classList.toggle("lit", near);
      });
      raf = visible && !document.hidden ? requestAnimationFrame(frame) : null;
    };
    // narrow screens: no line, just light the cards one after another
    const cycle = () => {
      cards.forEach((c, i) => c.classList.toggle("lit", i === cycleIdx));
      cycleIdx = (cycleIdx + 1) % cards.length;
    };
    const start = () => {
      if (reduceMotion) return;
      if (inLine()) {
        clearInterval(cycleTimer); cycleTimer = null;
        if (!raf) raf = requestAnimationFrame(frame);
      } else if (!cycleTimer) {
        cycleTimer = setInterval(() => { if (visible && !document.hidden) cycle(); }, 1600);
      }
    };
    layout();
    start();
    let rt;
    window.addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        layout();
        if (!inLine() && raf) { cancelAnimationFrame(raf); raf = null; cards.forEach((c) => c.classList.remove("lit")); }
        start();
      }, 150);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(stats);
    }
    document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  }

  /* ---------- parallax depth on pointer move ---------- */
  if (finePointer && !reduceMotion) {
    let tx = 0, ty = 0, cx = 0, cy = 0, pr = null;
    const ease = () => {
      cx += (tx - cx) * 0.045;
      cy += (ty - cy) * 0.045;
      hero.style.setProperty("--px", cx.toFixed(3));
      hero.style.setProperty("--py", cy.toFixed(3));
      pr = Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(ease) : null;
    };
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (!pr) pr = requestAnimationFrame(ease);
    }, { passive: true });
    hero.addEventListener("pointerleave", () => { tx = 0; ty = 0; if (!pr) pr = requestAnimationFrame(ease); });
  }
})();
