/* =========================================================
   Hero "Ask Allen" orb
   - a 3D particle orb on a 2D canvas: spins, tilts toward the cursor,
     bulges where you point, drag to spin
   - ask a question (chip, typed, or "Surprise me"): the particles
     gather while thinking, then morph into a shape that matches the
     answer while the answer types out word by word
   ========================================================= */
(() => {
  "use strict";

  const orb = document.getElementById("orb");
  if (!orb) return;
  const stage = orb.querySelector(".orb-stage");
  const canvas = document.getElementById("orbCanvas");
  const stateEl = document.getElementById("orbState");
  const shapeEl = document.getElementById("orbShape");
  const qEl = document.getElementById("orbQ");
  const aEl = document.getElementById("orbA");
  const chips = [...orb.querySelectorAll("#orbChips button")];
  const form = document.getElementById("orbAsk");
  const input = document.getElementById("orbInput");
  const surprise = document.getElementById("orbSurprise");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- answers (scripted, from the resume) ---------- */
  const TOPICS = {
    build: { shape: "cube", text: "I build AI-powered full-stack products: Node.js microservices, React and Angular front ends, and LLM features with Claude and Gemini on Google Cloud." },
    stations: { shape: "torus", text: "I built a centralized railway announcement platform that's live at more than 500 stations. It composes, schedules and broadcasts announcements in Hindi, English and regional languages, all from one app." },
    assistant: { shape: "bubble", text: "I'm building an LLM-powered passenger assistant that answers railway queries in real time. I wrote its Node.js conversational backend and React interface, using Claude and Gemini on Google Cloud." },
    stack: { shape: "stack", text: "Node.js, Express, React, Next.js and Angular, plus Python and Django. MongoDB, PostgreSQL and MySQL for data. Claude and Gemini APIs for AI, deployed on Google Cloud." },
    experience: { shape: "helix", text: "Nearly five years: front-end work at LTIMindtree for Cartus, full-stack at Genval Consulting, and now Senior Full Stack Developer at Ninja Media Creation." },
    open: { shape: "heart", text: "Yes, I'm open to AI and full-stack roles. Message me on WhatsApp at +91 63805 94681, or email allensnowlon@gmail.com." },
    lead: { shape: "team", text: "Beyond code, I break epics into deliverable features, design solutions, lead code reviews and mentor junior developers." },
    dooh: { shape: "screen", text: "I also built a DOOH portal to manage digital out-of-home LED video screens and the video content playing on them, with Next.js and Django." },
    education: { shape: "cone", text: "I studied Computer Science Engineering at SRM University, then completed Data Science with AI and Machine Learning at GUVI, IIT Madras Research Park." },
    location: { shape: "pin", text: "I'm based in Chennai, India." },
    hello: { shape: "sphere", text: "Hi! I'm Allen's portfolio assistant. Ask me about his projects, stack or experience." },
    fallback: { shape: "sphere", text: "I only know what's on Allen's resume. Try asking about his projects, his stack, or his experience." },
  };
  const INTENTS = [
    [/\b(hi|hello|hey|namaste|vanakkam)\b/, "hello"],
    [/station|railway|announce|500/, "stations"],
    [/chatbot|assistant|passenger|voice|enquiry/, "assistant"],
    [/dooh|billboard|screen|\bled\b/, "dooh"],
    [/open to|hire|hiring|available|job|role|work with|contact|email|reach|phone|whatsapp|call|number/, "open"],
    [/stack|tech|language|framework|tools?\b|database|skills?|react|node|angular|next\.?js|express|python|django|typescript|javascript|mongo|postgres|mysql|graphql|docker|redux|three/, "stack"],
    [/experience|years|career|compan|worked|ltimindtree|genval|ninja|cartus/, "experience"],
    [/lead|mentor|review|team|epic|design/, "lead"],
    [/educat|degree|college|university|srm|guvi|iit|study|studied/, "education"],
    [/where|based|location|chennai|live\b/, "location"],
    [/build|do you do|what do you|projects?|make|work on|\bai\b|llm|claude|gemini/, "build"],
  ];
  const topicFor = (q) => {
    const s = q.toLowerCase();
    for (const [re, key] of INTENTS) if (re.test(s)) return TOPICS[key];
    return TOPICS.fallback;
  };
  const SURPRISES = [
    "Tell me about the 500+ stations", "What's your stack?", "How much experience do you have?",
    "Do you mentor developers?", "What's the passenger assistant?", "What's the DOOH portal?",
    "Where did you study?", "Where are you based?", "What do you build?", "Are you open to work?",
  ];

  /* ---------- particle shapes ---------- */
  const N = 720;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const rnd = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const SHAPE_NAMES = {
    sphere: "◌ idle sphere", gather: "◌ thinking", cube: "▣ build mode", torus: "◯ ring of 500+ stations",
    bubble: "◔ assistant", stack: "≡ tech stack layers", helix: "∿ career timeline", heart: "♡ open to work",
    team: "∴ team & mentoring", screen: "▭ DOOH screen", cone: "△ education", pin: "⌖ Chennai",
  };
  const SHAPES = {
    sphere(i) {
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = golden * i;
      return [Math.cos(th) * r, y, Math.sin(th) * r];
    },
    gather(i) { const [x, y, z] = SHAPES.sphere(i); return [x * 0.55, y * 0.55, z * 0.55]; },
    cube(i) {
      const s = 0.68;
      if (i % 5 !== 0) {
        // most points trace the 12 edges, so it reads as a wireframe cube from any angle
        const e = i % 12, t = rnd(i, 1) * 2 - 1;
        const sa = e & 1 ? s : -s, sb = e & 2 ? s : -s;
        const axis = Math.floor(e / 4);
        return axis === 0 ? [t * s, sa, sb] : axis === 1 ? [sa, t * s, sb] : [sa, sb, t * s];
      }
      const f = i % 6, u = (rnd(i, 2) * 2 - 1) * s, v = (rnd(i, 3) * 2 - 1) * s;
      return [[s, u, v], [-s, u, v], [u, s, v], [u, -s, v], [u, v, s], [u, v, -s]][f];
    },
    torus(i) {
      const u = (i / N) * Math.PI * 2 * 1, v = rnd(i, 3) * Math.PI * 2;
      const R = 0.78, r = 0.2;
      // 24 "stations" as denser beads around the ring
      const bead = Math.round((u / (Math.PI * 2)) * 24) / 24 * Math.PI * 2;
      const uu = i % 3 === 0 ? bead : u;
      return [(R + r * Math.cos(v)) * Math.cos(uu), r * Math.sin(v), (R + r * Math.cos(v)) * Math.sin(uu)];
    },
    bubble(i) {
      if (i % 7 === 0) { // the tail
        const t = rnd(i, 4);
        return [-0.35 - t * 0.35, -0.5 - t * 0.38, (rnd(i, 5) - 0.5) * 0.18 * (1 - t)];
      }
      const [x, y, z] = SHAPES.sphere(i);
      return [x * 0.82, y * 0.62 + 0.12, z * 0.5];
    },
    stack(i) {
      const layer = i % 4, k = Math.floor(i / 4), M = N / 4;
      const r = Math.sqrt(k / M) * 0.85, th = k * golden;
      return [Math.cos(th) * r, -0.66 + layer * 0.44, Math.sin(th) * r];
    },
    helix(i) {
      const t = i / N, strand = i % 2, rung = i % 9 === 0;
      const ang = t * Math.PI * 6 + strand * Math.PI;
      const y = -0.95 + t * 1.9;
      if (rung) { const m = rnd(i, 6) * 2 - 1; return [Math.cos(ang) * 0.5 * m, y, Math.sin(ang) * 0.5 * m]; }
      return [Math.cos(ang) * 0.5, y, Math.sin(ang) * 0.5];
    },
    heart(i) {
      const t = rnd(i, 7) * Math.PI * 2, f = Math.sqrt(rnd(i, 8));
      const shell = i % 3 !== 0 ? 1 : f;
      const x = 16 * Math.pow(Math.sin(t), 3) / 17;
      const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17;
      const z = (rnd(i, 9) - 0.5) * 0.9 * Math.sqrt(Math.max(0, 1 - shell * shell * 0.75));
      return [x * shell * 0.95, (y * shell + 0.1) * 0.95, z];
    },
    team(i) {
      const c = i % 3, ang = c * (Math.PI * 2 / 3) - Math.PI / 2;
      const cx = Math.cos(ang) * 0.5, cy = Math.sin(ang) * 0.5;
      const [x, y, z] = SHAPES.sphere(Math.floor(i / 3) * 3);
      const r = c === 0 ? 0.36 : 0.3;
      return [cx + x * r, -cy + y * r, z * r];
    },
    screen(i) {
      const a = rnd(i, 10) * 2 - 1, b = rnd(i, 11) * 2 - 1;
      if (i % 10 === 0) return [0, -0.42 - rnd(i, 12) * 0.5, 0]; // the pole
      return [a * 0.95, b * 0.53 + 0.15, (rnd(i, 13) - 0.5) * 0.06];
    },
    cone(i) {
      const t = rnd(i, 14), th = golden * i;
      const y = -0.75 + t * 1.55, r = 0.85 * (1 - t);
      return [Math.cos(th) * r, y, Math.sin(th) * r];
    },
    pin(i) {
      if (i % 5 < 3) { const [x, y, z] = SHAPES.sphere(i); return [x * 0.42, y * 0.42 + 0.35, z * 0.42]; }
      const t = rnd(i, 15), th = golden * i, r = 0.38 * (1 - t);
      return [Math.cos(th) * r, 0.2 - t * 1.05, Math.sin(th) * r];
    },
  };

  // per point: current position, morph start and target
  const P = new Float32Array(N * 3), F = new Float32Array(N * 3), T = new Float32Array(N * 3);
  const fillTarget = (name) => { for (let i = 0; i < N; i++) { const p = SHAPES[name](i); T[i * 3] = p[0]; T[i * 3 + 1] = p[1]; T[i * 3 + 2] = p[2]; } };
  fillTarget("sphere");
  P.set(T);
  let morphStart = -1e9, morphDur = 1100, currentShape = "sphere";
  const morphTo = (name) => {
    if (!SHAPES[name]) name = "sphere";
    currentShape = name;
    shapeEl.textContent = SHAPE_NAMES[name] || "";
    F.set(P);
    fillTarget(name);
    morphStart = performance.now();
    if (reduceMotion) P.set(T);
  };

  /* ---------- state ---------- */
  let state = "idle";
  let energy = 0, energyTarget = 0, pulse = 0, swirl = 0, swirlTarget = 0;
  const setState = (s) => {
    state = s;
    orb.dataset.state = s;
    stateEl.textContent = { idle: "Idle", thinking: "Thinking", answering: "Answering" }[s];
    energyTarget = s === "answering" ? 1 : 0;
    swirlTarget = s === "thinking" ? 1 : 0;
    if (reduceMotion) draw(performance.now());
  };

  /* ---------- captions ---------- */
  let words = [];
  let timers = [];
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const setAnswer = (text) => {
    aEl.textContent = "";
    aEl.classList.remove("thinking");
    words = text.split(" ").map((w, i, arr) => {
      const span = document.createElement("span");
      span.className = "w";
      span.textContent = w;
      aEl.appendChild(span);
      if (i < arr.length - 1) aEl.appendChild(document.createTextNode(" "));
      return span;
    });
  };
  const showUpTo = (i) => {
    words.forEach((w, j) => { w.classList.toggle("on", j <= i); w.classList.toggle("now", j === i); });
    pulse = 1;
  };
  const showAll = () => words.forEach((w) => { w.classList.add("on"); w.classList.remove("now"); });

  /* ---------- the conversation ---------- */
  let run = 0;
  const ask = (question) => {
    const q = question.trim();
    if (!q) return;
    const id = ++run;
    clearTimers();
    const topic = topicFor(q);
    qEl.textContent = q;
    qEl.classList.remove("in"); void qEl.offsetWidth; qEl.classList.add("in");
    if (reduceMotion) {
      setAnswer(topic.text); showAll(); morphTo(topic.shape); setState("idle");
      return;
    }
    aEl.textContent = "";
    aEl.classList.add("thinking");
    setState("thinking");
    morphTo("gather");
    timers.push(setTimeout(() => {
      if (id !== run) return;
      setAnswer(topic.text);
      setState("answering");
      morphTo(topic.shape);
      typeWords(id);
    }, 850));
  };
  const typeWords = (id) => {
    let i = 0;
    const step = () => {
      if (id !== run) return;
      if (i >= words.length) {
        timers.push(setTimeout(() => {
          if (id !== run) return;
          showAll();
          setState("idle");
          // hold the shape for a while, then relax back into the sphere
          timers.push(setTimeout(() => { if (id === run && state === "idle") morphTo("sphere"); }, 7000));
        }, 350));
        return;
      }
      showUpTo(i);
      const w = words[i++].textContent;
      timers.push(setTimeout(step, Math.max(95, w.length * 34) + (/[,.:]$/.test(w) ? 160 : 0)));
    };
    step();
  };

  let interacted = false;
  const userAsk = (q) => { interacted = true; orb.classList.add("touched"); ask(q); };
  chips.forEach((b) => b.addEventListener("click", () => {
    chips.forEach((c) => c.classList.toggle("asked", c === b));
    userAsk(b.dataset.q);
  }));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = input.value;
    input.value = "";
    chips.forEach((c) => c.classList.remove("asked"));
    if (window.matchMedia("(hover: none)").matches) input.blur();
    userAsk(q);
  });
  let lastSurprise = -1;
  const surpriseMe = () => {
    let k;
    do { k = (Math.random() * SURPRISES.length) | 0; } while (k === lastSurprise && SURPRISES.length > 1);
    lastSurprise = k;
    chips.forEach((c) => c.classList.remove("asked"));
    userAsk(SURPRISES[k]);
  };
  if (surprise) surprise.addEventListener("click", surpriseMe);

  /* ---------- rendering ---------- */
  const ctx = canvas.getContext && canvas.getContext("2d");
  // colour by height: indigo (top) → violet → orange (bottom)
  const PALETTE = [];
  for (let k = 0; k < 24; k++) {
    const t = k / 23;
    const a = t < 0.5 ? [99, 102, 241] : [168, 85, 247], b = t < 0.5 ? [168, 85, 247] : [249, 115, 22];
    const u = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    PALETTE.push(`rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * u)).join(",")})`);
  }

  let w = 0, h = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = stage.clientWidth;
    h = stage.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  let yaw = 0, yawVel = 0, pitch = -0.25, pitchTarget = -0.25, yawTilt = 0, yawTiltTarget = 0;
  const mouse = { x: -9999, y: -9999, on: false };
  const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  const draw = (now) => {
    if (!ctx) return;
    const t = now / 1000;
    energy += (energyTarget - energy) * 0.06;
    swirl += (swirlTarget - swirl) * 0.08;
    pulse *= 0.88;
    if (!reduceMotion) {
      yawVel *= 0.95;
      const still = document.documentElement.classList.contains("motion-paused");
      yaw += yawVel + (still ? 0 : 0.004) + swirl * 0.035;
      pitch += (pitchTarget - pitch) * 0.06;
      yawTilt += (yawTiltTarget - yawTilt) * 0.06;
      // morph with a cascade so the shape "builds" across the particles
      const elapsed = now - morphStart;
      if (elapsed < morphDur + 400) {
        for (let i = 0; i < N; i++) {
          const delay = (i / N) * 400;
          const k = easeInOut(Math.min(1, Math.max(0, (elapsed - delay) / morphDur)));
          const j = i * 3;
          P[j] = F[j] + (T[j] - F[j]) * k;
          P[j + 1] = F[j + 1] + (T[j + 1] - F[j + 1]) * k;
          P[j + 2] = F[j + 2] + (T[j + 2] - F[j + 2]) * k;
        }
      }
    }

    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    const R = Math.min(w, h) * 0.37;

    const glowCol = state === "thinking" ? "251,191,36" : state === "answering" ? "192,132,252" : "129,140,248";
    const g = ctx.createRadialGradient(cx, cy, R * 0.15, cx, cy, R * 1.6);
    g.addColorStop(0, `rgba(${glowCol},${0.2 + energy * 0.12 + pulse * 0.06})`);
    g.addColorStop(1, `rgba(${glowCol},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const cyaw = Math.cos(yaw + yawTilt), syaw = Math.sin(yaw + yawTilt);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const breathe = reduceMotion ? 1 : 1 + Math.sin(t * 1.3) * 0.015 + pulse * 0.012;

    for (let i = 0; i < N; i++) {
      const j = i * 3;
      let px = P[j], py = P[j + 1], pz = P[j + 2];
      // a soft shimmer while answering, and a swirl while thinking
      if (!reduceMotion && (energy > 0.01 || swirl > 0.01)) {
        const n = Math.sin(px * 5 + t * 3) * Math.cos(pz * 5 + t * 2.4) * 0.025 * energy;
        px += n; py += n * 0.6;
        if (swirl > 0.01) {
          const a = swirl * 0.25 * Math.sin(t * 4 + py * 6);
          const cs = Math.cos(a), sn = Math.sin(a);
          const nx = px * cs - pz * sn; pz = px * sn + pz * cs; px = nx;
        }
      }
      // rotate: yaw around y, then pitch around x
      let x = px * cyaw - pz * syaw;
      let z = px * syaw + pz * cyaw;
      const y = py * cp - z * sp;
      z = py * sp + z * cp;

      let k = breathe;
      const persp = 2.7 / (2.7 - z);
      let sx = cx + x * R * k * persp;
      let sy = cy - y * R * k * persp;
      if (mouse.on && z > -0.3) {
        const dx = sx - mouse.x, dy = sy - mouse.y, dist = Math.hypot(dx, dy);
        if (dist < 95) {
          const f = (1 - dist / 95) * 0.16;
          k += f;
          sx = cx + x * R * k * persp;
          sy = cy - y * R * k * persp;
        }
      }
      const depth = Math.min(1, Math.max(0, (z + 1) / 2));
      ctx.globalAlpha = 0.16 + depth * 0.78;
      ctx.fillStyle = PALETTE[Math.min(23, Math.max(0, Math.round(((1 - py) / 2) * 23)))];
      ctx.beginPath();
      ctx.arc(sx, sy, 0.7 + depth * 1.6 + energy * depth * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  let raf = null, visible = true;
  const loop = (now) => {
    draw(now);
    raf = visible && !document.hidden ? requestAnimationFrame(loop) : null;
  };
  const start = () => { if (!raf && !reduceMotion) raf = requestAnimationFrame(loop); };

  // pointer: tilt, bulge, drag to spin, click for a surprise question
  let dragging = false, lastX = 0, downAt = 0, moved = 0;
  stage.addEventListener("pointermove", (e) => {
    const r = stage.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.on = e.pointerType === "mouse";
    pitchTarget = -0.25 + (mouse.y / r.height - 0.5) * 0.6;
    yawTiltTarget = (mouse.x / r.width - 0.5) * 0.6;
    if (dragging) {
      const dx = e.clientX - lastX;
      moved += Math.abs(dx);
      lastX = e.clientX;
      yawVel = dx * 0.006;
    }
  });
  stage.addEventListener("pointerleave", () => { mouse.on = false; pitchTarget = -0.25; yawTiltTarget = 0; });
  stage.addEventListener("pointerdown", (e) => {
    dragging = true; lastX = e.clientX; downAt = performance.now(); moved = 0;
    stage.classList.add("dragging");
    orb.classList.add("touched");
    try { stage.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  });
  const endDrag = () => { dragging = false; stage.classList.remove("dragging"); };
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);
  stage.addEventListener("click", () => {
    if (moved > 6 || performance.now() - downAt > 300) return; // that was a drag
    surpriseMe();
  });

  const caption = orb.querySelector(".orb-caption");
  const sizeCaption = () => {
    if (!caption || !aEl.clientWidth) return;
    const probe = aEl.cloneNode(false);
    probe.removeAttribute("id");
    probe.className = "orb-a";
    probe.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${aEl.clientWidth}px`;
    caption.appendChild(probe);
    let max = 0;
    Object.values(TOPICS).forEach((tp) => { probe.textContent = tp.text; max = Math.max(max, probe.offsetHeight); });
    caption.removeChild(probe);
    caption.style.minHeight = `${Math.ceil(max + 44)}px`; // + the question bubble and gap
  };
  sizeCaption();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeCaption);

  resize();
  window.addEventListener("resize", () => { resize(); sizeCaption(); draw(performance.now()); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { resize(); draw(performance.now()); }).observe(stage);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(stage);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible) start(); });

  setState("idle");
  draw(performance.now());
  start();

  // a short self-demo so the orb is visibly alive, unless the visitor gets there first
  if (!reduceMotion) {
    setTimeout(() => { if (!interacted && visible) ask("Tell me about the 500+ stations"); }, 2600);
  }
})();
