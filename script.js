/* =========================================================
   Allen H Snowlon — Portfolio interactions (vanilla JS)
   ========================================================= */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Footer year ---------- */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Nav: scrolled state, mobile menu, active link ---------- */
  const nav = $("#nav");
  const burger = $("#burger");
  const navLinks = $("#navLinks");

  const closeMenu = () => {
    navLinks.classList.remove("open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Open menu");
  };
  burger.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (open) { const first = $("a, button", navLinks); if (first) setTimeout(() => first.focus({ preventScroll: true }), 50); }
  });
  $$("a", navLinks).forEach((a) => a.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !navLinks.classList.contains("open")) return;
    closeMenu();
    burger.focus({ preventScroll: true });
  });
  // tabbing out of the open mobile menu closes it
  navLinks.addEventListener("focusout", (e) => {
    if (navLinks.classList.contains("open") && e.relatedTarget && !navLinks.contains(e.relatedTarget) && e.relatedTarget !== burger) closeMenu();
  });

  /* ---------- motion: a visitor toggle, and pausing CSS animations off-screen ---------- */
  const root = document.documentElement;
  const motionBtn = $("#motionToggle");
  const setMotionPaused = (on) => {
    root.classList.toggle("motion-paused", on);
    if (motionBtn) { motionBtn.setAttribute("aria-pressed", String(on)); motionBtn.textContent = on ? "Play animations" : "Pause animations"; }
    try { localStorage.setItem("motionPaused", on ? "1" : "0"); } catch { /* storage unavailable */ }
  };
  try { if (localStorage.getItem("motionPaused") === "1") setMotionPaused(true); } catch { /* storage unavailable */ }
  if (motionBtn) motionBtn.addEventListener("click", () => setMotionPaused(!root.classList.contains("motion-paused")));
  if ("IntersectionObserver" in window) {
    const offIO = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle("is-offscreen", !e.isIntersecting)), { rootMargin: "100px 0px" });
    $$("main > section").forEach((sec) => offIO.observe(sec));
  }
  const motionPaused = () => root.classList.contains("motion-paused");

  const sectionLinks = $$('.nav-links a[href^="#"]');
  const sections = sectionLinks.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  const activeObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        sectionLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${entry.target.id}`));
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sections.forEach((s) => activeObserver.observe(s));

  /* ---------- Scroll: progress bar, nav state, timeline fill ---------- */
  const progress = $("#scrollProgress");
  const timeline = $("#timeline");
  const tItems = $$(".t-item");

  const onScroll = () => {
    // read all geometry first, then write, so the browser never has to re-run layout mid-frame
    const y = window.scrollY;
    const vh = window.innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    const tr = timeline ? timeline.getBoundingClientRect() : null;
    const lit = timeline ? tItems.map((item) => item.getBoundingClientRect().top + 30 < vh * 0.6) : [];

    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    nav.classList.toggle("scrolled", y > 20);
    if (tr) {
      const p = Math.min(1, Math.max(0, (vh * 0.6 - tr.top) / tr.height));
      timeline.style.setProperty("--progress", p.toFixed(3));
      tItems.forEach((item, i) => item.classList.toggle("lit", lit[i]));
    }
  };
  // html.is-scrolling is on while a scroll is in flight: heavy canvases ease off and
  // content ignores the pointer, so hover effects don't fire under a still mouse
  let scrollEnd = 0;
  window.addEventListener("scroll", () => {
    if (!root.classList.contains("is-scrolling")) root.classList.add("is-scrolling");
    clearTimeout(scrollEnd);
    scrollEnd = setTimeout(() => root.classList.remove("is-scrolling"), 160);
  }, { passive: true });
  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { onScroll(); ticking = false; });
  }, { passive: true });
  onScroll();

  /* ---------- Cursor spotlight ---------- */
  if (finePointer && !reduceMotion) {
    const root = document.documentElement;
    window.addEventListener("pointermove", (e) => {
      root.style.setProperty("--x", `${e.clientX}px`);
      root.style.setProperty("--y", `${e.clientY}px`);
    }, { passive: true });
  }

  /* ---------- Reveal on scroll (with stagger) ---------- */
  const revealEls = $$(".reveal");
  // stagger siblings that share a parent
  const groups = new Map();
  revealEls.forEach((el) => {
    const list = groups.get(el.parentElement) || [];
    list.push(el);
    groups.set(el.parentElement, list);
  });
  groups.forEach((list) => list.forEach((el, i) => el.style.setProperty("--delay", `${Math.min(i, 6) * 0.08}s`)));

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      }),
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => {
      // anything already on screen at load reveals right away (no waiting on the observer)
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("in");
      else io.observe(el);
    });
  }

  /* ---------- Hero role rotator ---------- */
  const rotator = $("#rotator");
  const roles = [
    "AI Fullstack Developer",
    "LLM integrations · Claude & Gemini",
    "Node.js microservices",
    "React · Angular · Next.js",
    "Shipping to 500+ stations",
  ];
  if (rotator && !reduceMotion) {
    let r = 0, c = roles[0].length, deleting = true;
    const tick = () => {
      const word = roles[r];
      if (deleting) {
        c--;
        rotator.textContent = word.slice(0, c);
        if (c === 0) { deleting = false; r = (r + 1) % roles.length; return setTimeout(tick, 300); }
        return setTimeout(tick, 45);
      }
      const next = roles[r];
      c++;
      rotator.textContent = next.slice(0, c);
      if (c === next.length) { deleting = true; return setTimeout(tick, 3200); }
      setTimeout(tick, 85);
    };
    setTimeout(tick, 2600);
  }

  /* ---------- Count-up stats ---------- */
  const counters = $$("[data-count]");
  const runCounter = (el) => {
    const target = Number(el.dataset.count);
    const prefix = el.dataset.prefix || "";
    const suffix = el.dataset.suffix || "";
    if (reduceMotion) { el.textContent = prefix + target + suffix; return; }
    const dur = 1600;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = prefix + Math.round(target * eased) + suffix;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const countIO = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { runCounter(e.target); countIO.unobserve(e.target); }
  }), { threshold: 0.6 });
  counters.forEach((el) => countIO.observe(el));

  /* ---------- Railway waveform + language cycling ---------- */
  $$(".wave").forEach((wave) => {
    const n = Number(wave.dataset.bars) || 32;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const bar = document.createElement("i");
      // envelope: taller in the middle, with randomness
      const env = Math.sin((i / (n - 1)) * Math.PI);
      bar.style.setProperty("--i", i);
      bar.style.setProperty("--h", (0.3 + env * 0.6 + Math.random() * 0.15).toFixed(2));
      frag.appendChild(bar);
    }
    wave.appendChild(frag);
  });
  $$(".langs").forEach((box) => {
    const items = $$("span", box);
    let i = 0;
    items[0].classList.add("on");
    if (reduceMotion) return;
    setInterval(() => {
      items[i].classList.remove("on");
      i = (i + 1) % items.length;
      items[i].classList.add("on");
    }, 1400);
  });

  /* ---------- 3D tilt + glow on cards ---------- */
  if (finePointer && !reduceMotion) {
    $$(".tilt").forEach((card) => {
      const isProject = card.classList.contains("project");
      const max = isProject ? 5 : 10;
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        const ry = (px - 0.5) * max * 2;
        const rx = (0.5 - py) * max * 2;
        card.style.setProperty("--mx", `${px * 100}%`);
        card.style.setProperty("--my", `${py * 100}%`);
        if (isProject) {
          card.classList.add("tilting");
          card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
          card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
        } else {
          card.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        }
      });
      card.addEventListener("pointerleave", () => {
        if (isProject) {
          card.classList.remove("tilting");
          card.style.setProperty("--rx", "0deg");
          card.style.setProperty("--ry", "0deg");
        } else {
          card.style.transition = "transform .6s cubic-bezier(.2,.8,.2,1)";
          card.style.transform = "";
          setTimeout(() => (card.style.transition = ""), 600);
        }
      });
    });

    /* magnetic buttons */
    $$(".magnetic").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.18;
        const y = (e.clientY - r.top - r.height / 2) * 0.28;
        btn.style.transform = `translate(${x}px, ${y}px)`;
      });
      btn.addEventListener("pointerleave", () => (btn.style.transform = ""));
    });
  }

  /* ---------- Copy email ---------- */
  const toast = $("#toast");
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
  };
  const copyBtn = $("#copyEmail");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const email = copyBtn.dataset.email;
      try {
        await navigator.clipboard.writeText(email);
        showToast("Email copied. Talk soon! ✉️");
      } catch {
        // clipboard refused: select the address so it can be copied by hand
        const span = copyBtn.querySelector("span");
        const range = document.createRange();
        range.selectNodeContents(span);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        showToast(`Email: ${email}`);
      }
    });
  }

  const phoneBtn = $("#copyPhone");
  if (phoneBtn) {
    phoneBtn.addEventListener("click", async () => {
      const phone = phoneBtn.dataset.phone;
      try {
        await navigator.clipboard.writeText(phone.replace(/\s+/g, ""));
        showToast("Phone number copied 📞");
      } catch {
        const span = phoneBtn.querySelector("span");
        const range = document.createRange();
        range.selectNodeContents(span);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        showToast(`Phone: ${phone}`);
      }
    });
  }

  /* ---------- Departures board (split-flap) ---------- */
  const board = $("#board");
  if (board) {
    const CHARSET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const rand = () => CHARSET[(Math.random() * CHARSET.length) | 0];

    const buildFlap = (el, text, animate) => {
      el.dataset.text = text;
      el.textContent = "";
      const sr = document.createElement("span");
      sr.className = "sr-only";
      sr.textContent = text;
      const vis = document.createElement("span");
      vis.setAttribute("aria-hidden", "true");
      const chars = [];
      text.split(" ").forEach((word, wi, arr) => {
        const w = document.createElement("span");
        w.className = "w";
        for (const ch of word) {
          const c = document.createElement("span");
          c.className = "ch";
          c.textContent = ch;
          w.appendChild(c);
          chars.push([c, ch]);
        }
        vis.appendChild(w);
        if (wi < arr.length - 1) vis.appendChild(document.createTextNode(" "));
      });
      el.append(sr, vis);
      if (!animate || reduceMotion) return;
      const stops = chars.map((_, i) => 3 + Math.floor(i * 0.9 + Math.random() * 7));
      let frame = 0;
      const timer = setInterval(() => {
        frame++;
        let done = true;
        chars.forEach(([c, final], i) => {
          if (frame < stops[i]) { c.textContent = rand(); done = false; }
          else if (frame === stops[i]) { c.textContent = final; c.classList.add("flip"); }
        });
        if (done) clearInterval(timer);
      }, 45);
    };

    const flaps = $$(".flap", board);
    flaps.forEach((el) => {
      el.dataset.base = el.textContent.trim();
      buildFlap(el, el.dataset.base, false);
    });

    let boardVisible = false;
    let played = false;
    new IntersectionObserver(([e]) => {
      boardVisible = e.isIntersecting;
      if (boardVisible && !played) {
        played = true;
        $$("tbody tr", board).forEach((row, r) => {
          setTimeout(() => $$(".flap", row).forEach((el) => buildFlap(el, el.dataset.text, true)), r * 160);
        });
      }
    }, { threshold: 0.3 }).observe(board);

    // every few seconds one status flips to its detail (LIVE ↔ 500+ STN) and back
    const statusFlaps = flaps.filter((el) => el.dataset.alt);
    if (!reduceMotion) {
      setInterval(() => {
        if (!boardVisible || document.hidden) return;
        const el = statusFlaps[(Math.random() * statusFlaps.length) | 0];
        const next = el.dataset.text === el.dataset.base ? el.dataset.alt : el.dataset.base;
        buildFlap(el, next, true);
      }, 2600);
    }

    // live clock in India Standard Time
    const clock = $("#boardClock");
    const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    const tickClock = () => { clock.textContent = `${fmt.format(new Date())} IST`; };
    tickClock();
    setInterval(tickClock, 1000);
  }

  /* ---------- Interactive terminal ---------- */
  const termLog = $("#termLog");
  if (termLog) {
    const termBody = $("#termBody");
    const termForm = $("#termForm");
    const termInput = $("#termInput");
    const esc = (str) => str.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const A = (t) => `<span class="t-accent">${t}</span>`;
    const M = (t) => `<span class="t-muted">${t}</span>`;
    const row = (k, v, pad = 12) => `  ${A(k.padEnd(pad))}${M(v)}`;
    const PROMPT = '<span class="t-prompt"><b>allen</b>@portfolio:<i>~</i>$</span>';
    const istNow = () => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", dateStyle: "full", timeStyle: "medium" }).format(new Date());

    const commands = {
      help: () => [
        "Commands:",
        row("whoami", "who I am"),
        row("projects", "what I've built"),
        row("ai", "my LLM work"),
        row("skills", "my stack"),
        row("experience", "where I've worked"),
        row("education", "degree and certification"),
        row("contact", "how to reach me"),
        row("date", "the time in Chennai"),
        row("clear", "clear the screen"),
        M("You can also ask a question in plain words."),
      ],
      whoami: () => [
        `<span class="t-ok">Allen H Snowlon</span>, AI full-stack developer in Chennai, India.`,
        "Nearly 5 years building web apps and microservices with Node.js, React and Angular.",
        `Now: Senior Full Stack Developer at ${A("Ninja Media Creation")}.`,
      ],
      projects: () => [
        row("railway", "Announcement platform, live at 500+ stations", 10),
        row("chatbot", "Voice AI passenger assistant, Claude + Gemini", 10),
        row("dooh", "LED screen and content portal, Next.js + Django", 10),
        row("jobprep", "Job prep platform, Angular + Node.js", 10),
        row("cartus", "Global relocation portal, Angular + TypeScript", 10),
        row("threejs", "3D house modelling with Three.js (personal)", 10),
        M("Type a project name for details."),
      ],
      railway: () => [
        A("Centralized Railway Announcement Platform") + M("  · 2025 – now"),
        "Node.js microservices and React UIs to compose, schedule and broadcast",
        "station announcements in Hindi, English and regional languages.",
        `<span class="t-ok">Live at 500+ stations</span>, all served by one central app.`,
      ],
      chatbot: () => [
        A("AI Voice Assistant for Passenger Enquiry") + M("  · 2025 – now"),
        "A voice-based LLM assistant: passengers ask out loud and hear the answer back.",
        "I built the Node.js conversational backend and the React interface.",
        "Stack: Claude API, Gemini API, Node.js, React, Google Cloud Platform.",
      ],
      dooh: () => [
        A("DOOH Screen Portal") + M("  · 2025"),
        "One app to manage digital out-of-home LED screens and their video content.",
        "Front end in Next.js, backend services in Python Django.",
      ],
      jobprep: () => [
        A("JobPrep Portal") + M("  · Genval Consulting Group · 2024 – 2025"),
        "Primary developer on the Angular + Node.js platform.",
        "Owned UI features, REST endpoints and backend services end to end.",
      ],
      threejs: () => [
        A("3D Modern Villa") + M("  · personal project"),
        "Architecture modelled in the browser with Three.js and WebGL:",
        "a modern villa concept built from code, with no imported model files.",
        "Explode it into layers, hover any part to name it, switch render modes,",
        "turn on night lighting, and replay the build-up piece by piece.",
        `Try it live in ${A("Personal projects")} above.`,
      ],
      cartus: () => [
        A("Cartus Online") + M("  · LTIMindtree · 2021 – 2023"),
        "Angular and TypeScript features for the client's global relocation portal.",
      ],
      ai: () => [
        "I ship LLM features to production with the Claude API and Gemini API.",
        `Current: a ${A("voice-based passenger assistant")} that answers railway queries out loud, in real time.`,
        "I wrote its Node.js conversational backend and React UI, deployed on GCP.",
        `Training: Data Science with AI & ML, GUVI · IIT Madras Research Park (2024).`,
      ],
      skills: () => [
        row("languages", "JavaScript, TypeScript, Python, SQL, HTML5, CSS3"),
        row("backend", "Node.js, Express, Django, REST, microservices, GraphQL"),
        row("frontend", "React, Next.js, Angular, Redux, Three.js"),
        row("ai/cloud", "Claude API, Gemini API, Google Cloud Platform"),
        row("databases", "MongoDB, PostgreSQL, MySQL"),
        row("tools", "Git, Docker, CI/CD, Jest, Jasmine/Karma, JIRA"),
      ],
      experience: () => [
        `${A("2025 – now ")} Senior Full Stack Developer · Ninja Media Creation`,
        `${A("2024 – 2025")} Full Stack Developer · Genval Consulting Group`,
        `${A("2024       ")} AI & ML upskilling · GUVI, IIT Madras Research Park`,
        `${A("2021 – 2023")} Web Developer, Front End · LTIMindtree (client: Cartus)`,
      ],
      education: () => [
        `${A("2017 – 2021")} B.E. Computer Science Engineering · SRM University · CGPA 7.6`,
        `${A("2024       ")} Data Science with AI & Machine Learning · GUVI, IIT-M RP`,
      ],
      contact: () => [
        `${A("email   ")}  allensnowlon@gmail.com`,
        `${A("phone   ")}  +91 63805 94681`,
        `${A("whatsapp")}  <a href="https://wa.me/916380594681?text=Hi%20Allen%2C%20I%20saw%20your%20portfolio%20and%20would%20like%20to%20connect." target="_blank" rel="noopener">wa.me/916380594681</a>`,
        `${A("github  ")}  <a href="https://github.com/allenop" target="_blank" rel="noopener">github.com/allenop</a>`,
      ],
      available: () => [
        "Yes, I'm open to AI and full-stack roles.",
        `Type ${A("contact")}, or try ${A("sudo hire allen")}.`,
      ],
      location: () => ["Based in Chennai, Tamil Nadu, India."],
      hello: () => [`Hello! Type ${A("help")}, or ask me anything about my work.`],
      date: () => [istNow()],
      ls: () => [`${A("railway/")}  ${A("chatbot/")}  ${A("dooh/")}  ${A("jobprep/")}  ${A("cartus/")}  resume.pdf`],
      hire: () => [`<span class="t-err">hire: permission denied</span>`, `Try ${A("sudo hire allen")}.`],
      exit: () => [`There's no exit here. Try ${A("contact")} instead.`],
    };
    const aliases = { about: "whoami", me: "whoami", work: "projects", "ls projects": "projects", stack: "skills", exp: "experience", resume: "experience", email: "contact", ai: "ai", llm: "ai", pwd: "location", "?": "help", man: "help", logout: "exit", quit: "exit", "3d": "threejs", three: "threejs", "three.js": "threejs", modelling: "threejs", modeling: "threejs" };
    const intents = [
      [/\b(hi|hello|hey|namaste|vanakkam)\b/, "hello"],
      [/claude|gemini|llm|\bai\b|gpt|chatbot|voice|speech|machine learning|\bml\b/, "ai"],
      [/railway|station|announce/, "railway"],
      [/dooh|screen|\bled\b/, "dooh"],
      [/jobprep|job prep|genval/, "jobprep"],
      [/cartus|ltimindtree|relocation/, "cartus"],
      [/three|\b3d\b|webgl|modell?ing|blender|house|villa|architect/, "threejs"],
      [/educat|degree|college|university|srm|study|studied/, "education"],
      [/project|built|build|made|portfolio/, "projects"],
      [/skill|stack|tech|language|framework|database/, "skills"],
      [/experience|job|compan|career|worked|years/, "experience"],
      [/contact|email|reach|mail|github|linkedin|phone|call|whatsapp|number/, "contact"],
      [/hire|available|open to|looking/, "available"],
      [/where|location|based|chennai|live/, "location"],
    ];

    const resolve = (raw) => {
      const input = raw.trim().toLowerCase().replace(/[?!.]+$/, "");
      if (input === "sudo hire allen") return "sudo";
      if (input.startsWith("echo ")) return ["echo", raw.trim().slice(5)];
      if (commands[input]) return input;
      if (aliases[input]) return aliases[input];
      if (input.startsWith("sudo")) return "sudo-other";
      for (const [re, cmd] of intents) if (re.test(input)) return cmd;
      return null;
    };

    let queue = Promise.resolve();
    const print = (lines, cls = "") => {
      queue = queue.then(() => new Promise((done) => {
        let i = 0;
        const next = () => {
          if (i >= lines.length) return done();
          const p = document.createElement("p");
          p.className = `in-line ${cls}`.trim();
          p.innerHTML = lines[i++];
          termLog.appendChild(p);
          termBody.scrollTop = termBody.scrollHeight;
          reduceMotion ? next() : setTimeout(next, 28);
        };
        next();
      }));
      return queue;
    };
    const gap = () => print([""], "gap");

    const run = (raw) => {
      const text = raw.trim();
      print([`${PROMPT}${esc(text)}`]);
      if (!text) return;
      const r = resolve(text);
      if (r === "clear") {
        queue = queue.then(() => { termLog.textContent = ""; });
        return;
      }
      if (Array.isArray(r)) { print([esc(r[1])]); gap(); return; }
      if (r === "sudo") {
        print([M("[sudo] password for recruiter: ********"), `<span class="t-ok">✔ Access granted.</span> Great choice.`, M("Taking you to the contact section…")]).then(() => {
          setTimeout(() => $("#contact").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }), 700);
        });
        gap();
        return;
      }
      if (r === "sudo-other") { print([`Nice try. The only sudo command here is ${A("sudo hire allen")}.`]); gap(); return; }
      if (r && commands[r]) { print(commands[r]()); gap(); return; }
      print([`<span class="t-err">command not found:</span> ${esc(text)}`, `Type ${A("help")}, or ask something like ${A('"what did you build with Claude?"')}`]);
      gap();
    };
    commands.clear = () => [];

    // greet with the help screen so the terminal is never empty
    print([M("allen-cli 1.0 · scripted answers from my resume")]);
    gap();
    run("help");

    const history = [];
    let hIdx = 0;
    termForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = termInput.value;
      if (v.trim()) history.push(v);
      hIdx = history.length;
      termInput.value = "";
      run(v);
    });
    termInput.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp" && hIdx > 0) { hIdx--; termInput.value = history[hIdx]; e.preventDefault(); }
      else if (e.key === "ArrowDown") { hIdx = Math.min(history.length, hIdx + 1); termInput.value = history[hIdx] || ""; e.preventDefault(); }
    });
    termBody.addEventListener("click", (e) => {
      if (e.target.closest("a") || String(window.getSelection())) return;
      termInput.focus({ preventScroll: true });
    });
    $$("#termChips button").forEach((b) => b.addEventListener("click", () => {
      run(b.dataset.cmd);
      if (finePointer) termInput.focus({ preventScroll: true });
    }));
  }

  /* ---------- Personal project: 3D house modelling viewer (Three.js) ---------- */
  const labView = $("#labView");
  if (labView) {
    const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js";
    const labStatus = $("#labStatus");
    const labStats = $("#labStats");

    const loadThree = () => new Promise((resolve, reject) => {
      if (window.THREE) return resolve(window.THREE);
      const tag = document.createElement("script");
      tag.src = THREE_URL;
      tag.onload = () => (window.THREE ? resolve(window.THREE) : reject(new Error("THREE missing")));
      tag.onerror = reject;
      document.head.appendChild(tag);
    });

    const initLab = (THREE) => {
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.setAttribute("aria-hidden", "true");
      labView.prepend(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
      const CAM = new THREE.Vector3(4.6, 3.5, 5.8);
      camera.position.copy(CAM);
      camera.lookAt(0, 0.85, 0);

      /* lights */
      const hemi = new THREE.HemisphereLight(0xffffff, 0xcfc8f0, 0.55);
      scene.add(hemi);
      const sun = new THREE.DirectionalLight(0xfff6ea, 0.8);
      sun.position.set(4, 7, 3);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.bias = -0.0008;
      sun.shadow.normalBias = 0.02;
      scene.add(sun);
      const rim = new THREE.DirectionalLight(0xffc9a0, 0.45);
      rim.position.set(-5, 3, -4);
      scene.add(rim);
      const porchLight = new THREE.PointLight(0xffb45e, 0, 4.5);
      porchLight.position.set(0.2, 1.1, 1.5);
      scene.add(porchLight);

      /* floor: grid + a shadow catcher */
      const grid = new THREE.GridHelper(10, 20, 0x7c3aed, 0xb9b4d6);
      grid.material.transparent = true;
      grid.material.opacity = 0.3;
      grid.position.y = -0.002;
      scene.add(grid);
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.14 }));
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);

      const pivot = new THREE.Group();
      scene.add(pivot);

      /* shared materials */
      const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, ...extra });
      const M = {
        grass: std(0x7fb86a, { roughness: 1 }),
        hedge: std(0x4f8a46, { roughness: 1, flatShading: true }),
        gravel: std(0xcfc6b6, { roughness: 1 }),
        stone: std(0xb9b2a5, { roughness: 0.95 }),
        white: std(0xf6f3ee),
        render: std(0xf1eee8, { roughness: 0.9 }),
        charcoal: std(0x3a3f55, { roughness: 0.6 }),
        trim: std(0x2a2f45, { roughness: 0.5 }),
        cladding: std(0x9a6648, { roughness: 0.85 }),
        fin: std(0xb57d55, { roughness: 0.8 }),
        oak: std(0xc9a27a, { roughness: 0.8 }),
        deck: std(0xb98457, { roughness: 0.85 }),
        sofa: std(0xd9d3c7, { roughness: 1 }),
        water: std(0x4fb5dc, { roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88, emissive: 0x2aa8ff, emissiveIntensity: 0 }),
        glass: std(0xa9c8e8, { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.38, depthWrite: false, emissive: 0xffb24d, emissiveIntensity: 0 }),
        lamp: std(0xfff1c9, { emissive: 0xffc46b, emissiveIntensity: 0.2 }),
      };

      /* modelling helpers */
      const mesh = (parent, geo, mat, x = 0, y = 0, z = 0) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = mat !== M.glass;
        m.receiveShadow = true;
        parent.add(m);
        return m;
      };
      // a box whose bottom sits at y
      const box = (p, w, h, d, mat, x, y, z) => mesh(p, new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z);
      const column = (p, r, h, mat, x, y, z) => mesh(p, new THREE.CylinderGeometry(r, r, h, 12), mat, x, y + h / 2, z);
      // a group that drops in as one piece during the build animation
      const part = (p, fn) => { const grp = new THREE.Group(); fn(grp); p.add(grp); return grp; };
      // tag a top-level piece with its exploded-view layer and its hover label
      const tag = (o, layer, label) => { o.userData.layer = layer; o.userData.label = label; return o; };

      /* the villa (front faces +z, plot is 4.4 × 3.6). Top-level children carry a layer for the
         exploded view and a label for the hover tooltip */
      const builders = {
        villa() {
          const g = new THREE.Group();
          // site: lawn, driveway, stone plinth
          tag(box(g, 4.4, 0.06, 3.6, M.grass, 0, 0, 0), "site", "Lawn");
          tag(box(g, 1.0, 0.012, 1.45, M.gravel, -1.55, 0.06, 1.07), "site", "Driveway");
          tag(box(g, 3.3, 0.08, 1.9, M.stone, -0.05, 0.06, -0.45), "site", "Stone plinth");
          // timber deck with planks, pool with stone coping
          tag(part(g, (d) => { for (let i = 0; i < 11; i++) box(d, 1.95, 0.04, 0.09, M.deck, 0.92, 0.06, 0.56 + i * 0.1); }), "site", "Deck");
          tag(box(g, 1.42, 0.03, 0.72, M.white, 1.22, 0.1, 1.08), "site", "Pool");
          tag(box(g, 1.3, 0.012, 0.6, M.water, 1.22, 0.125, 1.08), "site", "Pool");
          tag(part(g, (l) => [0.75, 1.15].forEach((z) => {
            box(l, 0.36, 0.05, 0.15, M.white, 0.2, 0.12, z);
            box(l, 0.12, 0.03, 0.15, M.white, 0.04, 0.2, z).rotation.z = 0.5;
          })), "site", "Sun loungers");
          // garage volume with timber cladding, garage door and entrance door
          tag(box(g, 0.9, 0.9, 1.7, M.cladding, -1.2, 0.14, -0.5), "ground", "Garage");
          tag(part(g, (gd) => {
            box(gd, 0.5, 0.68, 0.03, M.charcoal, -1.38, 0.14, 0.36);
            [0.31, 0.48, 0.65].forEach((y) => box(gd, 0.5, 0.012, 0.035, M.trim, -1.38, y, 0.37));
          }), "ground", "Garage door");
          tag(box(g, 0.24, 0.82, 0.035, M.oak, -0.92, 0.14, 0.36), "ground", "Entrance door");
          tag(box(g, 0.02, 0.18, 0.02, M.trim, -0.83, 0.5, 0.39), "ground", "Entrance door");
          // living volume: oak floor, solid back and side, sliding glass front
          tag(box(g, 1.94, 0.01, 1.74, M.oak, 0.25, 0.14, -0.45), "ground", "Living room");
          tag(box(g, 2.0, 0.9, 0.06, M.render, 0.25, 0.14, -1.32), "ground", "Living room");
          tag(box(g, 0.06, 0.9, 1.8, M.render, 1.22, 0.14, -0.45), "ground", "Living room");
          tag(box(g, 2.0, 0.88, 0.03, M.glass, 0.25, 0.15, 0.44), "ground", "Glass façade");
          tag(part(g, (f) => {
            [-0.74, -0.25, 0.25, 0.75, 1.21].forEach((x) => box(f, 0.03, 0.9, 0.05, M.trim, x, 0.14, 0.45));
            box(f, 2.0, 0.03, 0.05, M.trim, 0.25, 1.01, 0.45);
          }), "ground", "Glass façade");
          // interior: sofa, kitchen island, pendant and floor lamp
          tag(part(g, (i) => {
            box(i, 0.7, 0.12, 0.26, M.sofa, 0.55, 0.15, -1.0);
            box(i, 0.7, 0.16, 0.07, M.sofa, 0.55, 0.15, -1.15);
            box(i, 0.4, 0.01, 0.3, M.charcoal, 0.55, 0.151, -0.7);
            box(i, 0.55, 0.28, 0.22, M.white, -0.3, 0.15, -0.55);
            box(i, 0.006, 0.3, 0.006, M.trim, -0.3, 0.72, -0.55);
            box(i, 0.12, 0.05, 0.12, M.lamp, -0.3, 0.68, -0.55);
            column(i, 0.008, 0.5, M.trim, 1.05, 0.15, -1.15);
            mesh(i, new THREE.SphereGeometry(0.05, 12, 8), M.lamp, 1.05, 0.68, -1.15);
          }), "interior", "Interior");
          // upper floor: cantilevered charcoal box with ribbon glazing and timber fins
          tag(box(g, 2.9, 0.84, 2.0, M.charcoal, 0.25, 1.04, -0.25), "upper", "Upper floor");
          tag(box(g, 2.0, 0.4, 0.03, M.glass, 0.4, 1.25, 0.76), "upper", "Ribbon glazing");
          tag(part(g, (f) => [-0.6, -0.1, 0.4, 0.9, 1.4].forEach((x) => box(f, 0.025, 0.42, 0.04, M.trim, x, 1.24, 0.77))), "upper", "Ribbon glazing");
          tag(box(g, 0.03, 0.4, 1.3, M.glass, 1.71, 1.25, -0.3), "upper", "Ribbon glazing");
          tag(part(g, (f) => { for (let i = 0; i < 7; i++) box(f, 0.03, 0.8, 0.08, M.fin, -1.15 + i * 0.075, 1.06, 0.79); }), "upper", "Timber fins");
          // steel columns under the overhang, then the roof slab
          [0.66, -1.15].forEach((z) => tag(column(g, 0.03, 0.98, M.trim, 1.62, 0.06, z), "ground", "Steel columns"));
          tag(box(g, 3.1, 0.07, 2.25, M.white, 0.25, 1.88, -0.23), "roof", "Roof slab");
          // garden: hedges, stepping stones, bollard lights
          tag(box(g, 4.2, 0.18, 0.18, M.hedge, 0, 0.06, -1.68), "site", "Garden");
          tag(box(g, 0.6, 0.16, 0.18, M.hedge, -0.3, 0.06, 1.62), "site", "Garden");
          tag(part(g, (s) => { for (let i = 0; i < 4; i++) box(s, 0.3, 0.015, 0.16, M.stone, -0.88, 0.06, 0.58 + i * 0.27); }), "site", "Stepping stones");
          tag(part(g, (b) => [0.75, 1.25].forEach((z) => {
            column(b, 0.022, 0.16, M.trim, -0.6, 0.06, z);
            column(b, 0.024, 0.03, M.lamp, -0.6, 0.22, z);
          })), "site", "Bollard lights");
          return { obj: g, caption: "Modern villa · concept", update() {} };
        },
      };

      /* render modes, day/night */
      const clayMat = new THREE.MeshStandardMaterial({ color: 0xdcd8cf, roughness: 0.95, metalness: 0 });
      const wireMat = new THREE.MeshBasicMaterial({ color: 0x4f46e5, wireframe: true, transparent: true, opacity: 0.8 });
      const cache = {};
      let current = null, mode = "shaded", buildStart = 0, built = false;

      /* hover highlight: the hovered part gets cloned materials with a tint, restored afterwards */
      let hoverNode = null;
      const tipEl = document.createElement("div");
      tipEl.className = "lab-tip";
      tipEl.setAttribute("aria-hidden", "true");
      labView.appendChild(tipEl);
      const clearHover = () => {
        if (!hoverNode) return;
        hoverNode.traverse((o) => {
          if (!o.isMesh || !o.userData.saved) return;
          o.material.dispose();
          o.material = o.userData.saved;
          o.userData.saved = null;
        });
        hoverNode = null;
      };
      const setHover = (node) => {
        if (node === hoverNode) return;
        clearHover();
        if (!node) return;
        hoverNode = node;
        node.traverse((o) => {
          if (!o.isMesh) return;
          o.userData.saved = o.material;
          o.material = o.material.clone();
          if (o.material.emissive) { o.material.emissive.set(0x6d5cff); o.material.emissiveIntensity = 0.8; }
          else o.material.color.set(0xf97316);
        });
      };

      const applyMode = (obj) => {
        clearHover();
        obj.traverse((o) => {
          if (!o.isMesh) return;
          o.userData.orig = o.userData.orig || o.material;
          o.material = mode === "clay" ? clayMat : mode === "wire" ? wireMat : o.userData.orig;
        });
      };
      const countStats = (obj) => {
        let tris = 0, meshes = 0;
        obj.traverse((o) => {
          if (!o.isMesh) return;
          meshes++;
          const geo = o.geometry;
          tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
        });
        labStats.innerHTML = `<span class="lab-cap">${current.caption}</span><span>${Math.round(tris).toLocaleString("en-IN")} tris · ${meshes} meshes</span>`;
      };
      const show = (name) => {
        if (current) pivot.remove(current.obj);
        current = cache[name] || (cache[name] = builders[name]());
        applyMode(current.obj);
        countStats(current.obj);
        current.obj.children.forEach((c) => { if (c.userData.baseY === undefined) c.userData.baseY = c.position.y; });
        pivot.add(current.obj);
        buildStart = performance.now();
        built = false;
        exDirty = true;
      };
      const setNight = (on) => {
        clearHover();
        labView.classList.toggle("night", on);
        hemi.intensity = on ? 0.22 : 0.55;
        hemi.color.set(on ? 0x8a9cff : 0xffffff);
        hemi.groundColor.set(on ? 0x1b1f3a : 0xcfc8f0);
        sun.intensity = on ? 0.3 : 0.8;
        sun.color.set(on ? 0x9db4ff : 0xfff6ea);
        rim.intensity = on ? 0.15 : 0.45;
        porchLight.intensity = on ? 1.3 : 0;
        M.glass.color.set(on ? 0xffd28a : 0xa9c8e8);
        M.glass.emissiveIntensity = on ? 1.1 : 0;
        M.glass.opacity = on ? 0.8 : 0.38;
        M.lamp.emissiveIntensity = on ? 2 : 0.2;
        M.water.emissiveIntensity = on ? 0.45 : 0;
        grid.material.opacity = on ? 0.16 : 0.3;
        ground.material.opacity = on ? 0.28 : 0.14;
      };

      const pressGroup = (sel, attr, val) => $$(sel, labView).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[attr] === val)));

      /* exploded view: layers separate vertically (site, ground floor, interior, upper floor, roof) */
      const EXPLODE_Y = { site: 0, ground: 0.55, interior: 0.85, upper: 1.45, roof: 2.1 };
      const explodeBtn = $("[data-explode]", labView);
      let exFrom = 0, exTo = 0, exStart = 0, exT = 0, exDirty = true;
      const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      explodeBtn.addEventListener("click", () => {
        const on = explodeBtn.getAttribute("aria-pressed") !== "true";
        explodeBtn.setAttribute("aria-pressed", String(on));
        explodeBtn.textContent = on ? "Collapse" : "Explode";
        exFrom = exT;
        exTo = on ? 1 : 0;
        exStart = performance.now();
        clearHover();
        hidePick();
      });
      $("[data-rebuild]", labView).addEventListener("click", () => {
        buildStart = performance.now();
        built = false;
        clearHover();
        hidePick();
      });
      $$("[data-mode]", labView).forEach((b) => b.addEventListener("click", () => {
        mode = b.dataset.mode;
        pressGroup("[data-mode]", "mode", mode);
        applyMode(current.obj);
      }));
      const nightBtn = $("[data-night]", labView);
      nightBtn.addEventListener("click", () => {
        const on = nightBtn.getAttribute("aria-pressed") !== "true";
        nightBtn.setAttribute("aria-pressed", String(on));
        nightBtn.textContent = on ? "Day" : "Night";
        setNight(on);
      });

      /* drag to rotate, with a little inertia */
      let yaw = -0.45, vel = 0, dragging = false, lastX = 0;
      const canvas = renderer.domElement;
      /* hover labels: one raycast per frame at most, desktop (fine pointer) only, never while dragging */
      const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
      const ray = new THREE.Raycaster();
      const ndc = new THREE.Vector2();
      let pointer = null, tapTimer = 0, downX = 0, downY = 0, moved = 0;
      const hidePick = () => { pointer = null; clearTimeout(tapTimer); tipEl.classList.remove("on"); setHover(null); };
      const labelOf = (o) => { for (; o && o !== pivot; o = o.parent) if (o.userData.label) return o; return null; };
      const pick = () => {
        const w = labView.clientWidth, h = labView.clientHeight;
        ndc.set((pointer.x / w) * 2 - 1, -(pointer.y / h) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObject(current.obj, true).find((x) => { const n = labelOf(x.object); return n && n.visible; });
        const node = hit ? labelOf(hit.object) : null;
        setHover(node);
        if (!node) { tipEl.classList.remove("on"); return; }
        tipEl.textContent = node.userData.label;
        const tw = tipEl.offsetWidth;
        tipEl.style.transform = `translate(${Math.round(Math.min(Math.max(pointer.x + 14, 8), w - tw - 8))}px, ${Math.round(Math.max(pointer.y - 34, 8))}px)`;
        tipEl.classList.add("on");
      };
      canvas.addEventListener("pointerdown", (e) => {
        dragging = true; lastX = e.clientX; vel = 0; moved = 0; downX = e.clientX; downY = e.clientY;
        labView.classList.add("dragging"); canvas.setPointerCapture(e.pointerId);
        hidePick();
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!dragging) {
          if (e.pointerType === "mouse" && finePointer.matches) {
            const r = canvas.getBoundingClientRect();
            pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
          }
          return;
        }
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        moved = Math.max(moved, Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY));
        yaw += dx * 0.01;
        vel = dx * 0.01;
      });
      const endDrag = (e) => {
        dragging = false; labView.classList.remove("dragging");
        // touch: a tap (not a drag) names the part under the finger for two seconds
        if (e.type === "pointerup" && e.pointerType === "touch" && moved < 6) {
          const r = canvas.getBoundingClientRect();
          pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
          pick();
          pointer = null;
          clearTimeout(tapTimer);
          tapTimer = setTimeout(hidePick, 2000);
        }
      };
      canvas.addEventListener("pointerup", endDrag);
      canvas.addEventListener("pointercancel", endDrag);
      canvas.addEventListener("pointerleave", () => { if (!dragging && pointer) hidePick(); });

      // keep about 50° of horizontal view so the plot never clips on narrow screens
      const resize = () => {
        const w = labView.clientWidth, h = labView.clientHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.fov = Math.max(32, (2 * Math.atan(Math.tan((50 * Math.PI) / 360) / camera.aspect) * 180) / Math.PI);
        camera.updateProjectionMatrix();
      };
      new ResizeObserver(resize).observe(labView);
      resize();

      let visible = true, raf = null;
      const clock = new THREE.Clock();
      const frame = () => {
        const t = clock.getElapsedTime();
        if (!dragging) {
          vel *= 0.94;
          // auto-rotate pauses while a part is being named under the cursor
          yaw += vel + (reduceMotion || pointer ? 0 : 0.0035);
        }
        pivot.rotation.y = yaw;
        const now = performance.now();
        // explode ease (instant with reduced motion)
        if (exT !== exTo) {
          const p = reduceMotion ? 1 : Math.min(1, (now - exStart) / 900);
          exT = exFrom + (exTo - exFrom) * easeInOut(p);
          exDirty = true;
          // pull the camera back and up a little so the taller stack stays in frame
          camera.position.set(CAM.x * (1 + 0.3 * exT), CAM.y * (1 + 0.3 * exT), CAM.z * (1 + 0.3 * exT));
          camera.lookAt(0, 0.85 + 0.75 * exT, 0);
        }
        // assemble: each piece drops into place, one after another, with the explode offset on top
        if (!built || exDirty) {
          const kids = current.obj.children;
          const step = Math.min(28, 1100 / kids.length);
          let done = true;
          kids.forEach((c, i) => {
            const p = built || reduceMotion ? 1 : Math.min(1, Math.max(0, (now - buildStart - i * step) / 420));
            if (p < 1) done = false;
            const e = 1 - Math.pow(1 - p, 3);
            c.position.y = c.userData.baseY + (1 - e) * 2.2 + exT * (EXPLODE_Y[c.userData.layer] || 0);
            c.visible = p > 0;
          });
          built = done;
          exDirty = false;
        }
        // hold the last frame while the page is scrolling past (the scene is static then)
        if (built && !exDirty && root.classList.contains("is-scrolling")) {
          raf = visible && !document.hidden ? requestAnimationFrame(frame) : null;
          return;
        }
        if (pointer && !dragging) pick();
        if (!reduceMotion) current.update(t);
        renderer.render(scene, camera);
        raf = visible && !document.hidden ? requestAnimationFrame(frame) : null;
      };
      const start = () => { if (!raf) raf = requestAnimationFrame(frame); };
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(labView);
      document.addEventListener("visibilitychange", () => { if (!document.hidden && visible) start(); });

      show("villa");
      labStatus.textContent = "";
      start();
    };

    let labStarted = false;
    const labIO = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || labStarted) return;
      labStarted = true;
      labIO.disconnect();
      loadThree()
        .then(initLab)
        .catch(() => { labStatus.textContent = "The 3D viewer couldn't load. Check your connection and refresh."; });
    }, { rootMargin: "400px 0px" });
    labIO.observe(labView);
  }

  /* ---------- Hero network canvas ("stations" connected by signals) ---------- */
  const canvas = $("#network");
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext("2d");
    const hero = canvas.parentElement;
    let w = 0, h = 0, dpr = 1, nodes = [], pulses = [], raf = null, visible = true;
    const mouse = { x: -9999, y: -9999 };
    const LINK = 140;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = hero.clientWidth;
      h = hero.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(90, Math.max(28, (w * h) / 16000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.14,
        vy: (Math.random() - 0.5) * 0.14,
        r: Math.random() * 1.6 + 1.2,
        ping: 0,
      }));
      pulses = [];
    };

    const spawnPulse = () => {
      const a = nodes[(Math.random() * nodes.length) | 0];
      let best = null, bestD = Infinity;
      for (const b of nodes) {
        if (b === a) continue;
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < LINK && d > 40 && d < bestD && Math.random() > 0.3) { best = b; bestD = d; }
      }
      if (best) pulses.push({ a, b: best, t: 0, speed: 0.005 + Math.random() * 0.005 });
    };

    let lastT = 0;
    const draw = (now = performance.now()) => {
      // scale motion by elapsed time so it runs at the same speed on 60/120/144 Hz screens
      const f = lastT ? Math.max(0, Math.min(3, (now - lastT) / (1000 / 60))) : 1;
      lastT = Math.max(lastT, now);
      ctx.clearRect(0, 0, w, h);

      for (const n of nodes) {
        if (!reduceMotion && !motionPaused()) {
          n.x += n.vx * f; n.y += n.vy * f;
          if (n.x < 0 || n.x > w) n.vx *= -1;
          if (n.y < 0 || n.y > h) n.vy *= -1;
          // gentle attraction toward cursor
          const dx = mouse.x - n.x, dy = mouse.y - n.y, d = Math.hypot(dx, dy);
          if (d < 180 && d > 1) { n.x += (dx / d) * 0.07 * f; n.y += (dy / d) * 0.07 * f; }
        }
      }

      // links
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) {
            ctx.strokeStyle = `rgba(79, 70, 229, ${(1 - d / LINK) * 0.16})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        const md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (md < 180) {
          ctx.strokeStyle = `rgba(124, 58, 237, ${(1 - md / 180) * 0.35})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }

      // pulses travelling between stations
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.t += p.speed * f;
        if (p.t >= 1) { p.b.ping = 1; pulses.splice(i, 1); continue; }
        const x = p.a.x + (p.b.x - p.a.x) * p.t;
        const y = p.a.y + (p.b.y - p.a.y) * p.t;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 8);
        g.addColorStop(0, "rgba(249, 115, 22, .9)");
        g.addColorStop(1, "rgba(249, 115, 22, 0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
      }

      // nodes + ping rings
      for (const n of nodes) {
        ctx.fillStyle = "rgba(79, 70, 229, .55)";
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
        if (n.ping > 0) {
          ctx.strokeStyle = `rgba(249, 115, 22, ${n.ping * 0.6})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(n.x, n.y, n.r + (1 - n.ping) * 18, 0, Math.PI * 2); ctx.stroke();
          n.ping -= 0.012 * f;
        }
      }

      if (!reduceMotion && Math.random() < 0.025 * f && pulses.length < 8) spawnPulse();
    };

    let odd = false;
    const loop = (now) => {
      // half rate while scrolling (motion is time-based, so speed is unchanged)
      odd = !odd;
      if (!(odd && root.classList.contains("is-scrolling"))) draw(now);
      raf = visible && !document.hidden ? requestAnimationFrame(loop) : null;
    };
    const start = () => { if (!raf && !reduceMotion) raf = requestAnimationFrame(loop); };

    resize();
    draw();
    start();

    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { resize(); draw(); }, 150);
    });

    hero.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    });
    hero.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });

    // pause when hero is off-screen or tab hidden (saves battery)
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(hero);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  }
})();
