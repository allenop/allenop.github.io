/* =========================================================
   Contact ticket
   - prints out on scroll-in, then flips its letters like a
     departures board (seat, code and trip details)
   - tilts toward the cursor with a holographic foil + glare
   - "Punch ticket": hole + paper confetti, stamp, the stub
     tears along the perforation, and the email is copied
   Respects prefers-reduced-motion and html.motion-paused.
   ========================================================= */
(() => {
  "use strict";

  const ticket = document.getElementById("ticket");
  if (!ticket) return;
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const still = () => reduceMotion || root.classList.contains("motion-paused");

  /* ---------- entrance: print out, then a split-flap reveal ---------- */
  // stagger order for the parts that rise in
  let k = 0;
  ticket.querySelectorAll(".tk-top, .tk-stop, .tk-meta > div, .tk-actions > *").forEach((n) => n.style.setProperty("--k", k++));

  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·";
  const flap = (el, delay) => {
    const final = el.textContent;
    // keep the element's width steady while letters spin
    el.style.minWidth = `${el.getBoundingClientRect().width}px`;
    el.classList.add("tk-flap");
    const start = performance.now() + delay;
    const perChar = 38, spin = 360;
    const step = (now) => {
      const t = now - start;
      if (t < 0) { requestAnimationFrame(step); return; }
      let out = "", done = true;
      for (let i = 0; i < final.length; i++) {
        const ch = final[i];
        if (ch === " " || t > spin + i * perChar) out += ch;
        else { done = false; out += GLYPHS[(Math.random() * GLYPHS.length) | 0]; }
      }
      el.textContent = out;
      if (!done) requestAnimationFrame(step);
      else { el.textContent = final; el.style.minWidth = ""; }
    };
    requestAnimationFrame(step);
  };
  const flaps = [...ticket.querySelectorAll(".tk-seat, .tk-code, .tk-meta dd")];

  const play = () => {
    if (still()) return;
    ticket.classList.add("tk-go");
    flaps.forEach((el, i) => flap(el, 900 + i * 120));
    // lock the final state so the choreography never replays (e.g. after pausing motion)
    setTimeout(() => { ticket.classList.add("tk-done"); ticket.classList.remove("tk-go"); }, 2600);
  };
  if (!still() && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      play();
    }, { threshold: 0.3 });
    io.observe(ticket);
  }

  /* ---------- tilt + holo foil + glare (fine pointers only) ---------- */
  if (finePointer && !reduceMotion) {
    ticket.addEventListener("pointermove", (e) => {
      const r = ticket.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      ticket.style.setProperty("--gx", `${((px + 0.5) * 100).toFixed(1)}%`);
      ticket.style.setProperty("--gy", `${((py + 0.5) * 100).toFixed(1)}%`);
      ticket.style.setProperty("--foil", "1");
      if (still()) return;
      ticket.style.setProperty("--ty", `${(px * 7).toFixed(2)}deg`);
      ticket.style.setProperty("--tx", `${(-py * 5).toFixed(2)}deg`);
    });
    ticket.addEventListener("pointerleave", () => {
      ticket.style.setProperty("--ty", "0deg");
      ticket.style.setProperty("--tx", "0deg");
      ticket.style.setProperty("--foil", "0");
    });
  }

  /* ---------- toast ---------- */
  const toast = document.getElementById("toast");
  let toastTimer;
  const showToast = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  };

  /* ---------- punch: confetti from the hole, jolt, tear ---------- */
  const stub = ticket.querySelector(".tk-stub");
  const hole = ticket.querySelector(".tk-hole");
  const COLORS = ["#fffdf8", "#c7d2fe", "#fdba74", "#a78bfa", "#6ee7b7"];
  const confetti = () => {
    if (still() || !stub || !hole) return;
    const sr = stub.getBoundingClientRect(), hr = hole.getBoundingClientRect();
    const x = hr.left - sr.left + hr.width / 2 - 4, y = hr.top - sr.top + hr.height / 2 - 4;
    for (let i = 0; i < 14; i++) {
      const c = document.createElement("i");
      c.className = "tk-chip";
      const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 60;
      c.style.left = `${x}px`;
      c.style.top = `${y}px`;
      c.style.setProperty("--dx", `${(Math.cos(a) * d).toFixed(1)}px`);
      c.style.setProperty("--dy", `${(Math.sin(a) * d + 40).toFixed(1)}px`); // a little gravity
      c.style.setProperty("--r", `${((Math.random() - 0.5) * 540).toFixed(0)}deg`);
      c.style.setProperty("--c", COLORS[i % COLORS.length]);
      if (i % 3 === 0) { c.style.width = "5px"; c.style.height = "9px"; c.style.borderRadius = "2px"; }
      c.addEventListener("animationend", () => c.remove(), { once: true });
      stub.appendChild(c);
    }
  };

  const punch = document.getElementById("tkPunch");
  const live = ticket.querySelector(".tk-live");
  const liveText = live ? live.lastChild : null;
  if (punch) {
    punch.addEventListener("click", async () => {
      const on = !ticket.classList.contains("punched");
      ticket.classList.toggle("punched", on);
      punch.setAttribute("aria-pressed", String(on));
      punch.querySelector("span").textContent = on ? "Punched" : "Punch ticket";
      if (liveText) liveText.textContent = on ? "Boarded" : "Now boarding";
      if (!on) return;
      if (!still()) {
        ticket.classList.remove("tk-jolt"); void ticket.offsetWidth; ticket.classList.add("tk-jolt");
        setTimeout(confetti, 120);
      }
      const email = "allensnowlon@gmail.com";
      try {
        await navigator.clipboard.writeText(email);
        showToast("Ticket punched · email copied. See you on board!");
      } catch {
        showToast(`Ticket punched · ${email}`);
      }
    });
  }
})();
