/* =========================================================
   Contact ticket: gentle tilt toward the cursor, and
   "Punch ticket" (stamps the stub and copies the email)
   ========================================================= */
(() => {
  "use strict";

  const ticket = document.getElementById("ticket");
  if (!ticket) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // a slow, small tilt (max 3°) so the ticket feels like paper in your hand
  if (finePointer && !reduceMotion) {
    ticket.addEventListener("pointermove", (e) => {
      const r = ticket.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      ticket.style.setProperty("--ty", `${(px * 6).toFixed(2)}deg`);
      ticket.style.setProperty("--tx", `${(-py * 4).toFixed(2)}deg`);
    });
    ticket.addEventListener("pointerleave", () => {
      ticket.style.setProperty("--ty", "0deg");
      ticket.style.setProperty("--tx", "0deg");
    });
  }

  const toast = document.getElementById("toast");
  let toastTimer;
  const showToast = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  };

  const punch = document.getElementById("tkPunch");
  if (punch) {
    punch.addEventListener("click", async () => {
      const on = !ticket.classList.contains("punched");
      ticket.classList.toggle("punched", on);
      punch.setAttribute("aria-pressed", String(on));
      punch.querySelector("span").textContent = on ? "Punched" : "Punch ticket";
      if (!on) return;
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
