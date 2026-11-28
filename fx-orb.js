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
    education: { shape: "cap", text: "I studied Computer Science Engineering at SRM University, then completed Data Science with AI and Machine Learning at GUVI, IIT Madras Research Park." },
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
  // Every shape is built once (lazily) as N particles, each with a position,
  // colour, size, alpha, an idle-motion tag and an optional glow halo.
  // Outlines and edges get most of the points so silhouettes read at a glance.
  const N = 720;
  const TAU = Math.PI * 2;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const rnd = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const frac = (x) => x - Math.floor(x);
  const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const SHAPE_NAMES = {
    sphere: "◌ idle sphere", gather: "◌ thinking", cube: "▣ build mode", torus: "◯ ring of 500+ stations",
    bubble: "◔ assistant", stack: "≡ tech stack layers", helix: "∿ career timeline", heart: "♡ open to work",
    team: "∴ team & mentoring", screen: "▭ DOOH screen", cap: "◇ education", pin: "⌖ Chennai",
  };

  // site palette: indigo, violet, orange (+ lighter tints)
  const IND = [79, 70, 229], VIO = [124, 58, 237], ORA = [249, 115, 22];
  const INDL = [129, 140, 248], VIOL = [167, 139, 250], ORAL = [251, 146, 60];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const ROSE = mix(VIO, ORA, 0.5);
  const grad = (stops, t) => {
    t = clamp01(t) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(t));
    return mix(stops[k], stops[k + 1], t - k);
  };
  const HALO_COLS = [IND, VIO, ORA];

  // geometry helpers
  const fib = (k, n) => { const y = 1 - ((k + 0.5) / n) * 2, r = Math.sqrt(1 - y * y), th = golden * k; return [Math.cos(th) * r, y, Math.sin(th) * r]; };
  const lerp3 = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * f];
  // n evenly spaced points along a polyline (by arc length)
  const resample = (poly, n, closed = true) => {
    const m = poly.length, cnt = closed ? m : m - 1, cum = [0];
    for (let k = 0; k < cnt; k++) {
      const a = poly[k], b = poly[(k + 1) % m];
      cum.push(cum[k] + Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)));
    }
    const L = cum[cnt], out = [];
    let seg = 0;
    for (let s = 0; s < n; s++) {
      const d = closed ? (s / n) * L : n > 1 ? (s / (n - 1)) * L : 0;
      while (seg < cnt - 1 && cum[seg + 1] < d) seg++;
      out.push(lerp3(poly[seg], poly[(seg + 1) % m], (d - cum[seg]) / (cum[seg + 1] - cum[seg] || 1)));
    }
    return out;
  };
  const inPoly = (poly, x, y) => {
    let c = false;
    for (let k = 0, j = poly.length - 1; k < poly.length; j = k++) {
      const xi = poly[k][0], yi = poly[k][1], xj = poly[j][0], yj = poly[j][1];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  // an even (low-discrepancy) fill of a 2D polygon
  const fillPoly = (poly, n, ok = () => true) => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    poly.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    const out = [];
    for (let k = 0; out.length < n && k < n * 60; k++) {
      const x = x0 + frac(0.5 + k * 0.7548776662) * (x1 - x0), y = y0 + frac(0.5 + k * 0.5698402910) * (y1 - y0);
      if (inPoly(poly, x, y) && ok(x, y)) out.push([x, y]);
    }
    return out;
  };
  const squircle = (a, b, n, cx = 0, cy = 0, p = 4) => {
    const out = [];
    for (let k = 0; k < n; k++) {
      const t = (k / n) * TAU, c = Math.cos(t), s = Math.sin(t);
      out.push([cx + a * Math.sign(c) * Math.pow(Math.abs(c), 2 / p), cy + b * Math.sign(s) * Math.pow(Math.abs(s), 2 / p)]);
    }
    return out;
  };
  const sunflower = (n, r) => { const out = []; for (let q = 0; q < n; q++) { const rr = r * Math.sqrt((q + 0.5) / n), th = q * golden; out.push([Math.cos(th) * rr, Math.sin(th) * rr]); } return out; };
  const rotY = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[2] * s, p[1], p[0] * s + p[2] * c]; };
  const rotX = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; };

  // particle presets
  const ACC = { s: 2.2, halo: true, tag: 1 };     // bright accent with a glow
  const DIM = { s: 0.6, a: 0.42 };                // faint face fill

  const BUILD = {
    sphere(b) {
      for (let k = 0; k < N; k++) {
        const p = fib(k, N);
        b.add(p, grad([[99, 102, 241], [168, 85, 247], ORA], (1 - p[1]) / 2), { s: 1 });
      }
    },
    gather(b) {
      for (let k = 0; k < N; k++) {
        const p = fib(k, N);
        b.add([p[0] * 0.5, p[1] * 0.5, p[2] * 0.5], grad([INDL, VIOL, ORAL], (1 - p[1]) / 2), { s: 0.95 });
      }
    },
    // a wireframe cube with a counter-rotating cube and a glowing core inside
    cube(b) {
      const s = 0.6, V = [], E = [];
      for (let k = 0; k < 8; k++) V.push([k & 1 ? s : -s, k & 2 ? s : -s, k & 4 ? s : -s]);
      for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) if (!(a & bit)) E.push([a, a | bit]);
      E.forEach(([a, c]) => {
        for (let q = 0; q < 40; q++) { const p = lerp3(V[a], V[c], (q + 0.5) / 40); b.add(p, grad([IND, VIO], (s - p[1]) / (2 * s)), { s: 1.05 }); }
        b.line(V[a], V[c]);
      });
      V.forEach((v) => b.add(v, ORA, ACC));
      const s2 = 0.26, W = V.map((v) => rotX(rotY([(v[0] / s) * s2, (v[1] / s) * s2, (v[2] / s) * s2], Math.PI / 4), 0.6155));
      E.forEach(([a, c]) => {
        for (let q = 0; q < 15; q++) b.add(lerp3(W[a], W[c], (q + 0.5) / 15), mix(VIO, ORA, 0.55), { s: 0.9, tag: 3 });
        b.line(W[a], W[c], 3);
      });
      W.forEach((v) => b.add(v, ORA, { s: 1.6, tag: 3 }));
      for (let k = 0; k < 24; k++) { const p = fib(k, 24); b.add([p[0] * 0.07, p[1] * 0.07, p[2] * 0.07], ORAL, { s: 1.2, tag: 3, halo: k % 8 === 0 }); }
    },
    // a ring with 24 glowing station beads that travel round it, plus a faint inner orbit
    torus(b) {
      const R = 0.7, r = 0.11;
      for (let u = 0; u < 96; u++) for (let v = 0; v < 5; v++) {
        const a = (u / 96) * TAU + (v % 2) * (TAU / 192), c = (v / 5) * TAU;
        b.add([(R + r * Math.cos(c)) * Math.cos(a), (R + r * Math.cos(c)) * Math.sin(a), r * Math.sin(c)], grad([IND, VIO, IND], u / 96), { s: 0.9 });
      }
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * TAU, x = R * Math.cos(a), y = R * Math.sin(a);
        b.add([x, y, 0], ORA, { s: 2.3, halo: true, tag: 5 });
        for (let q = 0; q < 5; q++) { const p = fib(q, 5); b.add([x + p[0] * 0.06, y + p[1] * 0.06, p[2] * 0.06], ORAL, { s: 1.05, tag: 5 }); }
      }
      for (let k = 0; k < 96; k++) { const a = (k / 96) * TAU; b.add([Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0], VIOL, { s: 0.75, a: 0.6, tag: 9 }); }
    },
    // a rounded speech bubble with a tail and three "typing" dots
    bubble(b) {
      const cy = 0.2, sq = squircle(0.88, 0.56, 480, 0, cy), out = [];
      let tipped = false;
      for (const p of sq) {
        if (p[1] < cy && p[0] > -0.54 && p[0] < -0.2) { if (!tipped) { out.push([-0.72, -0.74]); tipped = true; } continue; }
        out.push(p);
      }
      const col = (x) => grad([IND, VIO], (x + 0.9) / 1.8);
      resample(out, 230).forEach((p) => b.add([p[0], p[1], 0.12], col(p[0]), { s: 1.1 }));
      resample(out, 190).forEach((p) => b.add([p[0], p[1], -0.12], col(p[0]), { a: 0.75 }));
      resample(out, 110).forEach((p) => b.add([p[0], p[1], 0], col(p[0]), DIM));
      const dots = [-0.3, 0, 0.3];
      fillPoly(out, 70, (x, y) => dots.every((d) => Math.hypot(x - d, y - cy) > 0.14)).forEach((p) => b.add([p[0], p[1], 0.1], VIOL, DIM));
      dots.forEach((dx) => {
        b.add([dx, cy, 0.14], ORA, ACC);
        sunflower(36, 0.085).forEach(([x, y]) => b.add([dx + x, cy + y, 0.13], ORAL, { s: 1.1, tag: 8 }));
      });
    },
    // three clearly separated layered slabs: orange, violet, indigo
    stack(b) {
      const rim = squircle(0.56, 0.56, 400, 0, 0, 6), cols = [[ORA, ORAL], [mix(VIO, ORA, 0.35), VIOL], [IND, INDL]];
      [-0.62, 0, 0.62].forEach((y, L) => {
        const [c, cl] = cols[L], th = 0.05;
        resample(rim, 110).forEach(([x, z]) => b.add([x, y + th, z], c, { s: 1.1 }));
        resample(rim, 74).forEach(([x, z]) => b.add([x, y - th, z], c, { a: 0.7 }));
        fillPoly(rim, 60).forEach(([x, z]) => b.add([x, y + th, z], cl, DIM));
        [[0.56, 0.56], [-0.56, 0.56], [0.56, -0.56], [-0.56, -0.56]].forEach(([x, z]) => b.add([x * 0.9, y + th, z * 0.9], c, { s: 1.7, halo: true }));
      });
    },
    // a DNA double helix with base-pair rungs
    helix(b) {
      const r = 0.42, turns = 2.25, y0 = -0.95, y1 = 0.95;
      const at = (t, st) => { const a = t * turns * TAU + st * Math.PI; return [Math.cos(a) * r, y0 + (y1 - y0) * t, Math.sin(a) * r]; };
      for (let st = 0; st < 2; st++) for (let k = 0; k < 232; k++) b.add(at((k + 0.5) / 232, st), st ? VIO : IND, { s: 1.05 });
      const R = 18;
      for (let k = 0; k < R; k++) {
        const t = (k + 0.5) / R, A = at(t, 0), B = at(t, 1);
        b.add(A, IND, { s: 1.9, halo: true, tag: 1 });
        b.add(B, VIO, { s: 1.9, halo: true, tag: 1 });
        for (let q = 1; q <= 12; q++) b.add(lerp3(A, B, q / 13), q <= 6 ? ORA : VIOL, { s: 0.85 });
        b.line(A, B);
      }
    },
    // a puffy 3D heart: a bright rim plus an inflated front and back
    heart(b) {
      const raw = [];
      for (let k = 0; k < 480; k++) {
        const t = (k / 480) * TAU;
        raw.push([(16 * Math.pow(Math.sin(t), 3)) / 17 * 0.98, ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17) * 0.98 + 0.12]);
      }
      const rim = resample(raw, 200), col = (y) => grad([VIO, ROSE, ORA], (0.85 - y) / 1.75);
      rim.forEach((p, k) => b.add([p[0], p[1], 0], col(p[1]), { s: 1.2, halo: k % 10 === 0 }));
      const D = 0.42, cy = 0.02, M = 260;
      for (let k = 0; k < M; k++) {
        const s = Math.sqrt((k + 0.5) / M) * 0.96, o = rim[Math.floor(frac(k * 0.6180339887) * 200)];
        const x = o[0] * s, y = cy + (o[1] - cy) * s, z = D * Math.sqrt(1 - s * s);
        b.add([x, y, z], col(y), { s: 1 });
        b.add([x, y, -z], col(y), { a: 0.7 });
      }
    },
    // three figures (head + shoulders); the lead stands in front
    team(b) {
      const fig = (cx, cy, cz, sc, col, nh, nb, nr, tag) => {
        const hr = 0.17 * sc, hy = cy + 0.36 * sc;
        for (let k = 0; k < nh; k++) { const p = fib(k, nh); b.add([cx + p[0] * hr, hy + p[1] * hr, cz + p[2] * hr], col, { s: 1.05, tag }); }
        const rx = 0.31 * sc, ry = 0.4 * sc, rz = 0.22 * sc, by = cy - 0.26 * sc;
        for (let k = 0; k < nb; k++) { const p = fib(k, nb * 2); b.add([cx + p[0] * rx, by + p[1] * ry, cz + p[2] * rz], mix(col, [255, 255, 255], 0.12), { s: 1, tag }); }
        for (let k = 0; k < nr; k++) { const a = (k / nr) * TAU; b.add([cx + Math.cos(a) * rx, by, cz + Math.sin(a) * rz], col, { s: 1.1, tag }); }
      };
      fig(-0.66, -0.16, -0.12, 0.92, IND, 80, 120, 26, 12);
      fig(0.66, -0.16, -0.12, 0.92, ORA, 80, 120, 26, 14);
      fig(0, -0.04, 0.16, 1.18, VIO, 105, 150, 32, 13);
    },
    // a billboard / monitor on a stand with a play icon and scanning pixels
    screen(b) {
      const W = 0.9, top = 0.8, bot = -0.2, zf = 0.05;
      const rect = (w, t, bo) => [[-w, t], [w, t], [w, bo], [-w, bo]];
      const outer = rect(W, top, bot), inner = rect(W - 0.07, top - 0.07, bot + 0.07);
      resample(outer, 200).forEach(([x, y]) => b.add([x, y, zf], IND, { s: 1.15 }));
      resample(outer, 70).forEach(([x, y]) => b.add([x, y, -zf], IND, { a: 0.7 }));
      resample(inner, 120).forEach(([x, y]) => b.add([x, y, zf], VIO, { s: 0.8 }));
      const tri = [[-0.12, 0.49], [-0.12, 0.11], [0.21, 0.3]];
      for (let r = 0; r < 10; r++) for (let c = 0; c < 19; c++) {
        const x = -W + 0.14 + c * ((2 * W - 0.28) / 18), y = bot + 0.14 + r * ((top - bot - 0.28) / 9);
        if (inPoly([[-0.17, 0.55], [-0.17, 0.05], [0.28, 0.3]], x, y)) continue;
        b.add([x, y, 0.02], VIOL, { s: 0.8, a: 0.5, tag: 15 });
      }
      resample(tri, 40).forEach(([x, y]) => b.add([x, y, 0.04], ORA, { s: 1.25, tag: 16 }));
      fillPoly(tri, 16).forEach(([x, y]) => b.add([x, y, 0.04], ORAL, { s: 1, tag: 16 }));
      for (let k = 0; k < 32; k++) b.add([k % 2 ? 0.05 : -0.05, bot - ((k >> 1) / 15) * 0.42, 0], IND, { s: 1 });
      resample(squircle(0.38, 0.16, 120, 0, 0, 2), 52).forEach(([x, z]) => b.add([x, bot - 0.44, z], IND, { s: 1.05 }));
      outer.forEach(([x, y]) => b.add([x, y, zf], ORA, ACC));
      for (let k = 0; k < 4; k++) b.line([outer[k][0], outer[k][1], zf], [outer[(k + 1) % 4][0], outer[(k + 1) % 4][1], zf]);
      b.line([0, bot, 0], [0, bot - 0.44, 0]);
    },
    // a graduation cap: mortarboard, skull cap and a swinging tassel
    cap(b) {
      const h = 0.8, by = 0.3, t = 0.03, sq = [[-h, -h], [h, -h], [h, h], [-h, h]];
      resample(sq, 190).forEach(([x, z]) => b.add([x, by + t, z], IND, { s: 1.15 }));
      resample(sq, 90).forEach(([x, z]) => b.add([x, by - t, z], IND, { a: 0.7 }));
      for (let r = 0; r < 11; r++) for (let c = 0; c < 11; c++) b.add([-h + 0.1 + c * ((2 * h - 0.2) / 10), by + t, -h + 0.1 + r * ((2 * h - 0.2) / 10)], INDL, DIM);
      sq.forEach(([x, z], k) => b.line([x, by + t, z], [sq[(k + 1) % 4][0], by + t, sq[(k + 1) % 4][1]]));
      for (let r = 0; r < 8; r++) for (let k = 0; k < 22; k++) {
        const a = (k / 22) * TAU + r * 0.14, rr = 0.42 + r * 0.004;
        b.add([Math.cos(a) * rr, by - 0.05 - r * 0.055, Math.sin(a) * rr], grad([VIO, mix(VIO, IND, 0.5)], r / 7), { s: 0.95 });
      }
      for (let k = 0; k < 44; k++) { const a = (k / 44) * TAU; b.add([Math.cos(a) * 0.43, by - 0.5, Math.sin(a) * 0.43], VIO, { s: 1.15 }); }
      const top = by + t + 0.02;
      b.add([0, top, 0], ORA, ACC);
      for (let k = 0; k < 30; k++) b.add([((k + 1) / 31) * h, top, 0], ORA, { s: 1 });
      for (let k = 0; k < 24; k++) b.add([h + 0.02, by + 0.03 - (k / 23) * 0.32, 0], ORA, { s: 1, tag: 6 });
      b.add([h + 0.02, by - 0.3, 0], ORA, { s: 2, tag: 6, halo: true });
      for (let q = 0; q < 40; q++) {
        const f = q / 39, a = q * golden, rr = 0.015 + f * 0.065;
        b.add([h + 0.02 + Math.cos(a) * rr, by - 0.32 - f * 0.24, Math.sin(a) * rr], ORAL, { s: 1, tag: 6 });
      }
    },
    // a map pin with a hole, and location "ping" rings on the ground
    pin(b) {
      const c = 0.3, r = 0.44, tip = -0.74, hr = 0.17, phi = Math.acos(r / (c - tip)), zf = 0.13;
      const out = [[0, tip]];
      for (let k = 0; k <= 90; k++) { const a = -Math.PI / 2 + phi + (k / 90) * (TAU - 2 * phi); out.push([Math.cos(a) * r, c + Math.sin(a) * r]); }
      const hole = []; for (let k = 0; k < 64; k++) { const a = (k / 64) * TAU; hole.push([Math.cos(a) * hr, c + Math.sin(a) * hr]); }
      const col = (y) => grad([VIO, ROSE, ORA], (c + r - y) / (c + r - tip));
      resample(out, 160).forEach(([x, y]) => b.add([x, y, zf], col(y), { s: 1.15 }));
      resample(out, 150).forEach(([x, y]) => b.add([x, y, -zf], col(y), { a: 0.7 }));
      resample(out, 90).forEach(([x, y]) => b.add([x, y, 0], col(y), DIM));
      resample(hole, 50).forEach(([x, y]) => b.add([x, y, zf], ORA, { s: 1.1 }));
      resample(hole, 40).forEach(([x, y]) => b.add([x, y, -zf], ORA, { a: 0.7 }));
      fillPoly(out, 110, (x, y) => Math.hypot(x, y - c) > hr + 0.05).forEach(([x, y]) => b.add([x, y, zf], col(y), DIM));
      b.add([0, tip, 0], ORA, ACC);
      for (let k = 0; k < 56; k++) { const a = (k / 56) * TAU; b.add([Math.cos(a) * 0.32, tip - 0.05, Math.sin(a) * 0.32], IND, { s: 1, tag: 7 }); }
      for (let k = 0; k < 54; k++) { const a = (k / 54) * TAU; b.add([Math.cos(a) * 0.55, tip - 0.05, Math.sin(a) * 0.55], INDL, { s: 0.9, a: 0.7, tag: 7 }); }
    },
  };

  /* ---------- per-shape staging: view, choreography order, glow, idle motion ---------- */
  const ang01 = (x, y) => (Math.atan2(x, y) + Math.PI) / TAU;
  const CFG = {
    sphere: { pitch: -0.25, face: 0, glow: "129,140,248", order: (x, y, z) => ang01(x, z) },
    gather: { pitch: -0.25, face: 0, glow: "251,191,36", order: () => 0 },
    cube: { pitch: 0.42, face: 0, glow: "99,102,241", line: "79,70,229", order: (x, y, z, tg) => (tg === 3 ? -2.6 + (x + y + z) * 0.2 : x + y + z) },
    torus: { pitch: 0.12, face: 1, sway: 0.45, glow: "167,139,250", order: (x, y) => ang01(-x, y) },
    bubble: { pitch: 0.05, face: 1, sway: 0.42, glow: "129,140,248", order: (x, y, z, tg) => (tg === 8 || tg === 1 ? 2 + x * 0.3 : ang01(x, y - 0.2)) },
    stack: { pitch: 0.46, face: 0, glow: "167,139,250", order: (x, y) => y },
    helix: { pitch: 0.12, face: 0, glow: "129,140,248", line: "249,115,22", order: (x, y) => y },
    heart: { pitch: 0, face: 1, sway: 0.5, glow: "219,86,130", beat: true, order: (x, y) => Math.hypot(x, y - 0.02) },
    team: { pitch: 0.08, face: 1, sway: 0.35, glow: "167,139,250", order: (x, y) => Math.abs(x) + (y + 1) * 0.15 },
    screen: { pitch: 0.06, face: 1, sway: 0.42, glow: "99,102,241", line: "79,70,229", order: (x, y) => -y },
    cap: { pitch: 0.36, face: 0, glow: "129,140,248", line: "79,70,229", order: (x, y) => -y },
    pin: { pitch: 0.24, face: 1, sway: 0.5, glow: "249,115,22", order: (x, y, z, tg) => (tg === 7 ? 2 + Math.hypot(x, z) : -y) },
  };

  // idle motion once a shape has formed. o = [x, y, z, sizeMul, alphaMul];
  // st = seconds since it formed, w = 0..1 ramp. Rotations start at angle 0, so they ease in.
  const rotYo = (o, a) => { const c = Math.cos(a), s = Math.sin(a), x = o[0] * c - o[2] * s; o[2] = o[0] * s + o[2] * c; o[0] = x; };
  const rotXo = (o, a) => { const c = Math.cos(a), s = Math.sin(a), y = o[1] * c - o[2] * s; o[2] = o[1] * s + o[2] * c; o[1] = y; };
  const rotZo = (o, a) => { const c = Math.cos(a), s = Math.sin(a), x = o[0] * c - o[1] * s; o[1] = o[0] * s + o[1] * c; o[0] = x; };
  const beat = (st) => { const p = st % 1.25; return Math.exp(-(((p - 0.14) / 0.07) ** 2)) + 0.65 * Math.exp(-(((p - 0.38) / 0.08) ** 2)); };
  const IDLE = {
    sphere(o, tg, st, w) { const k = 1 + 0.03 * w * Math.sin(st * 1.7 + o[1] * 3.2); o[0] *= k; o[1] *= k; o[2] *= k; },
    cube(o, tg, st, w) {
      if (tg === 3) { rotYo(o, -st * 0.9); rotXo(o, st * 0.45); o[3] = 1 + 0.25 * Math.sin(st * 3) * w; }
      else if (tg === 1) o[3] = 1 + 0.35 * Math.sin(st * 3 + o[0] * 4 + o[1] * 3 + o[2] * 2) * w;
      const k = 1 + 0.02 * Math.sin(st * 1.4); o[0] *= k; o[1] *= k; o[2] *= k;
    },
    torus(o, tg, st, w) {
      if (tg === 9) { rotZo(o, -st * 0.3); return; }
      rotZo(o, st * (tg === 5 ? 0.6 : 0.15));
      if (tg === 5) { const j = Math.max(0, Math.sin(Math.atan2(o[1], o[0]) * 3 - st * 4)); o[3] = 1 + 0.6 * j * j * w; o[4] = 1 + 0.3 * j * w; }
    },
    bubble(o, tg, st, w) {
      if (tg === 8 || tg === 1) { const d = o[0] < -0.15 ? 0 : o[0] > 0.15 ? 2 : 1, j = Math.max(0, Math.sin(st * 5 - d * 1.1)); o[1] += 0.08 * j * j * w; o[3] = 1 + 0.35 * j * w; }
      rotZo(o, 0.05 * Math.sin(st * 1.2));
      o[1] += 0.035 * Math.sin(st * 2.1);
    },
    stack(o, tg, st, w) {
      const L = o[1] < -0.31 ? 0 : o[1] > 0.31 ? 2 : 1;
      o[1] += (L - 1) * 0.08 * (0.5 - 0.5 * Math.cos(st * 1.4));
      rotYo(o, 0.22 * (Math.sin(st * 0.9 + L * 1.3) - Math.sin(L * 1.3)));
    },
    helix(o, tg, st, w) {
      if (tg === 1) { const j = Math.max(0, Math.sin(o[1] * 5 - st * 4)); o[3] = 1 + 0.5 * j * j * w; }
      rotYo(o, st * 0.7 + 0.35 * Math.sin(st * 1.2) * o[1]);
    },
    heart(o, tg, st, w) {
      const b = beat(st) * w, k = 1 + 0.085 * b;
      o[0] *= k; o[1] = (o[1] - 0.02) * k + 0.02; o[2] *= k; o[3] = 1 + 0.25 * b; o[4] = 1 + 0.3 * b;
    },
    team(o, tg, st, w) { o[1] += 0.045 * Math.sin(st * 2 - (tg - 12) * 1.4) * w; },
    screen(o, tg, st, w) {
      if (tg === 15) { const d = (o[1] - (0.72 - ((st * 0.45) % 1) * 1.05)) / 0.07, g = Math.exp(-d * d) * w; o[2] += 0.05 * g; o[3] = 1 + 0.7 * g; o[4] = 1 + 1.3 * g; }
      else if (tg === 16) o[3] = 1 + 0.22 * Math.sin(st * 3) * w;
    },
    cap(o, tg, st, w) {
      if (tg === 6) { // the tassel swings like a pendulum from the board's edge
        const a = 0.35 * Math.sin(st * 2.2) * w, c = Math.cos(a), s = Math.sin(a), y = o[1] - 0.33;
        o[1] = 0.33 + y * c - o[2] * s; o[2] = y * s + o[2] * c;
      }
      o[1] += 0.03 * Math.sin(st * 1.6);
    },
    pin(o, tg, st, w) {
      if (tg === 7) { // ping rings expand and fade
        const r0 = Math.hypot(o[0], o[2]), ph = (st * 0.55 + (r0 > 0.45 ? 0.5 : 0)) % 1, k = 1 + ((0.12 + ph * 0.6) / r0 - 1) * w;
        o[0] *= k; o[2] *= k; o[4] = 1 + (Math.min(1, ph * 5) * (1 - ph) * 1.6 - 1) * w;
      } else o[1] += 0.07 * Math.abs(Math.sin(st * 2.4)) * w;
    },
  };

  const SH = {};
  const shape = (name) => {
    if (SH[name]) return SH[name];
    let pts = [];
    const lines = [];
    BUILD[name]({
      add(p, col, o = {}) { pts.push({ p, col, tag: o.tag || 0, s: o.s == null ? 1 : o.s, a: o.a == null ? 1 : o.a, halo: !!o.halo }); },
      line(a, b, tag = 0) { lines.push([a[0], a[1], a[2], b[0], b[1], b[2], tag]); },
    });
    // fit to exactly N: thin evenly, or pad with jittered copies of plain points
    if (pts.length > N) { const all = pts; pts = []; for (let k = 0; k < N; k++) pts.push(all[Math.floor((k * all.length) / N)]); }
    const plain = pts.filter((q) => !q.halo && q.s > 0.1);
    for (let k = 0; pts.length < N; k++) {
      const q = plain[(k * 97) % plain.length];
      pts.push({ ...q, p: [q.p[0] + (rnd(k, 51) - 0.5) * 0.02, q.p[1] + (rnd(k, 52) - 0.5) * 0.02, q.p[2] + (rnd(k, 53) - 0.5) * 0.02] });
    }
    // shuffle so particles cross the stage when morphing instead of sliding as blocks
    const seed = name.length * 7 + name.charCodeAt(0);
    for (let k = N - 1; k > 0; k--) { const j = Math.floor(rnd(k, seed) * (k + 1)); const tmp = pts[k]; pts[k] = pts[j]; pts[j] = tmp; }
    const S = { pos: new Float32Array(N * 3), col: new Float32Array(N * 3), size: new Float32Array(N), alpha: new Float32Array(N), tag: new Uint8Array(N), halo: new Int8Array(N), order: new Float32Array(N), lines };
    const ord = CFG[name].order;
    let o0 = Infinity, o1 = -Infinity;
    pts.forEach((q, i) => {
      S.pos.set(q.p, i * 3); S.col.set(q.col, i * 3);
      S.size[i] = q.s; S.alpha[i] = q.a; S.tag[i] = q.tag;
      let best = 0, bd = Infinity;
      HALO_COLS.forEach((hc, k) => { const d = (hc[0] - q.col[0]) ** 2 + (hc[1] - q.col[1]) ** 2 + (hc[2] - q.col[2]) ** 2; if (d < bd) { bd = d; best = k; } });
      S.halo[i] = q.halo ? best : -1 - best; // >= 0: accent glow; < 0: ambient glow colour only
      const v = ord(q.p[0], q.p[1], q.p[2], q.tag);
      S.order[i] = v; o0 = Math.min(o0, v); o1 = Math.max(o1, v);
    });
    for (let i = 0; i < N; i++) S.order[i] = o1 > o0 ? (S.order[i] - o0) / (o1 - o0) : 0;
    return (SH[name] = S);
  };

  // per particle: current (P), morph start (F), target (T) and displayed (D, after idle motion)
  const P = new Float32Array(N * 3), F = new Float32Array(N * 3), T = new Float32Array(N * 3), D = new Float32Array(N * 3);
  const C = new Float32Array(N * 3), CF = new Float32Array(N * 3), CT = new Float32Array(N * 3);
  const SZ = new Float32Array(N), SF = new Float32Array(N), STg = new Float32Array(N);
  const AL = new Float32Array(N), AF = new Float32Array(N), ATg = new Float32Array(N);
  const DELAY = new Float32Array(N), BURST = new Float32Array(N), DIR = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    BURST[i] = 0.6 + rnd(i, 40) * 0.8;
    const d = fib(Math.floor(rnd(i, 41) * 997), 997);
    DIR[i * 3] = d[0]; DIR[i * 3 + 1] = d[1]; DIR[i * 3 + 2] = d[2];
  }
  let tgt = shape("sphere"), cfg = CFG.sphere, currentShape = "sphere";
  P.set(tgt.pos); T.set(tgt.pos); D.set(tgt.pos); C.set(tgt.col); CT.set(tgt.col);
  SZ.set(tgt.size); STg.set(tgt.size); AL.set(tgt.alpha); ATg.set(tgt.alpha);
  let morph = { start: -1e9, dur: 900, spread: 0, burst: 0, swirl: 0, settle: 0, end: 0 };
  let morphing = false, colDirty = true, flashed = true, clock = 0, idleFrom = 0;
  const SPEED = 0.4; // idle-motion pace (1 = original); keeps spins, beats and sways calm
  const MODES = {
    gather: { dur: 1100, spread: 380, burst: -0.06, swirl: 0.5, settle: 0 },        // implode into a swirl
    sphere: { dur: 2000, spread: 1000, burst: 0.08, swirl: 0.25, settle: 0 },     // a slow, calm relax
    shape: { dur: 1700, spread: 1000, burst: 0.16, swirl: 0.3, settle: 0.015 },      // explode, then reassemble
  };
  const morphTo = (name) => {
    if (!BUILD[name]) name = "sphere";
    const label = SHAPE_NAMES[name] || "";
    if (shapeEl.textContent !== label) {
      shapeEl.textContent = label;
      shapeEl.classList.remove("swap"); void shapeEl.offsetWidth; shapeEl.classList.add("swap");
    }
    currentShape = name; cfg = CFG[name]; tgt = shape(name);
    F.set(D); CF.set(C); SF.set(SZ); AF.set(AL);
    T.set(tgt.pos); CT.set(tgt.col); STg.set(tgt.size); ATg.set(tgt.alpha);
    const m = MODES[name] || MODES.shape;
    for (let i = 0; i < N; i++) DELAY[i] = tgt.order[i] * m.spread + rnd(i, 31) * 140;
    morph = { ...m, start: performance.now(), end: m.spread + 140 + m.dur };
    morphing = true; flashed = name === "gather" || name === "sphere";
    idleFrom = clock + ((morph.end * 0.8) / 1000) * SPEED;
    if (reduceMotion) { P.set(T); D.set(T); C.set(CT); SZ.set(STg); AL.set(ATg); morphing = false; colDirty = true; }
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
  // soft round glow sprites, one per palette colour (cheap to stamp with drawImage)
  const SPRITES = HALO_COLS.map((c) => {
    const s = document.createElement("canvas");
    s.width = s.height = 64;
    const g = s.getContext && s.getContext("2d");
    if (g) {
      const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      rg.addColorStop(0, `rgba(${c.join(",")},0.9)`);
      rg.addColorStop(0.3, `rgba(${c.join(",")},0.35)`);
      rg.addColorStop(1, `rgba(${c.join(",")},0)`);
      g.fillStyle = rg;
      g.fillRect(0, 0, 64, 64);
    }
    return s;
  });

  let w = 0, h = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = stage.clientWidth;
    h = stage.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  let yaw = 0, yawVel = 0, pitch = cfg.pitch, pitchMouse = 0, yawTilt = 0, yawTiltTarget = 0, faceW = 0;
  let dragging = false, lastNow = 0, formedW = 0;
  const mouse = { x: -9999, y: -9999, on: false };
  const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const CSTR = new Array(N);
  const SX = new Float32Array(N), SY = new Float32Array(N), RAD = new Float32Array(N), ALP = new Float32Array(N), DEP = new Float32Array(N);
  const O = new Float32Array(5);

  // advance the morph: staggered by the shape's sweep order, each particle bursts
  // outward and swirls mid-flight, then lands with a small elastic settle
  const stepMorph = (now) => {
    const el = now - morph.start;
    if (el > morph.end + 900) {
      P.set(T); C.set(CT); SZ.set(STg); AL.set(ATg);
      morphing = false; colDirty = true;
      return;
    }
    const { dur, burst, swirl: sw, settle } = morph;
    for (let i = 0; i < N; i++) {
      const j = i * 3, local = el - DELAY[i], k = clamp01(local / dur), e = easeInOut(k);
      let x = F[j] + (T[j] - F[j]) * e, y = F[j + 1] + (T[j + 1] - F[j + 1]) * e, z = F[j + 2] + (T[j + 2] - F[j + 2]) * e;
      if (k > 0 && k < 1) {
        const bump = Math.sin(Math.PI * k), bu = bump * burst * BURST[i];
        x += x * bu + DIR[j] * Math.abs(bu) * 0.5;
        y += y * bu + DIR[j + 1] * Math.abs(bu) * 0.5;
        z += z * bu + DIR[j + 2] * Math.abs(bu) * 0.5;
        const a = bump * sw * (0.6 + BURST[i] * 0.5), c = Math.cos(a), s = Math.sin(a), nx = x * c - z * s;
        z = x * s + z * c; x = nx;
      } else if (k >= 1 && settle) {
        const q = (local - dur) / 1000;
        if (q < 1.2) { const wob = 1 + settle * Math.exp(-q * 4.5) * Math.sin(q * 14); x *= wob; y *= wob; z *= wob; }
      }
      P[j] = x; P[j + 1] = y; P[j + 2] = z;
      C[j] = CF[j] + (CT[j] - CF[j]) * e;
      C[j + 1] = CF[j + 1] + (CT[j + 1] - CF[j + 1]) * e;
      C[j + 2] = CF[j + 2] + (CT[j + 2] - CF[j + 2]) * e;
      SZ[i] = SF[i] + (STg[i] - SF[i]) * e;
      AL[i] = AF[i] + (ATg[i] - AF[i]) * e;
    }
    colDirty = true;
  };

  const draw = (now) => {
    if (!ctx) return;
    const dt = lastNow ? Math.max(0, Math.min(0.05, (now - lastNow) / 1000)) : 0;
    lastNow = Math.max(lastNow, now);
    const still = document.documentElement.classList.contains("motion-paused");
    if (!reduceMotion && !still) clock += dt * SPEED;
    // per-frame easing scaled by elapsed time, so the orb runs at the same speed on 60/120/144 Hz screens
    const f = dt * 60, ease = (a) => 1 - Math.pow(1 - a, f);
    const t = clock;
    energy += (energyTarget - energy) * ease(0.06);
    swirl += (swirlTarget - swirl) * ease(0.08);
    pulse *= Math.pow(0.9, f);

    if (!reduceMotion) {
      yawVel *= Math.pow(0.95, f);
      faceW += ((cfg.face || 0) - faceW) * ease(0.05);
      yaw += (yawVel + (still ? 0 : 0.0015) * (1 - faceW) + swirl * 0.008) * f;
      // flat shapes turn to face the viewer and sway gently, so they stay legible
      if (faceW > 0.01 && !dragging) {
        const target = Math.round(yaw / TAU) * TAU + (still ? 0 : Math.sin(t * 0.5) * (cfg.sway || 0.4));
        yaw += (target - yaw) * ease(0.035) * faceW;
      }
      pitch += (cfg.pitch + pitchMouse - pitch) * ease(0.03);
      yawTilt += (yawTiltTarget - yawTilt) * ease(0.03);
      if (morphing) stepMorph(now);
      formedW = smooth((now - morph.start - morph.end * 0.75) / 500);
      if (!flashed && formedW > 0.05) { flashed = true; pulse = 1; }
    } else {
      pitch = cfg.pitch;
      formedW = 1;
    }
    if (colDirty) {
      for (let i = 0; i < N; i++) CSTR[i] = `rgb(${C[i * 3] | 0},${C[i * 3 + 1] | 0},${C[i * 3 + 2] | 0})`;
      colDirty = false;
    }

    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    const R = Math.min(w, h) * 0.37;
    const st = reduceMotion ? 0 : Math.max(0, t - idleFrom), iw = reduceMotion ? 0 : clamp01(st / (0.7 * SPEED));
    const idle = IDLE[currentShape];
    const beatGlow = cfg.beat ? beat(st) * iw : 0;

    const glowCol = state === "thinking" ? "251,191,36" : cfg.glow;
    const g = ctx.createRadialGradient(cx, cy, R * 0.15, cx, cy, R * 1.6);
    g.addColorStop(0, `rgba(${glowCol},${0.18 + energy * 0.1 + pulse * 0.1 + formedW * 0.04 + beatGlow * 0.1})`);
    g.addColorStop(1, `rgba(${glowCol},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const cyaw = Math.cos(yaw + yawTilt), syaw = Math.sin(yaw + yawTilt);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const breathe = reduceMotion ? 1 : 1 + Math.sin(t * 1.3) * 0.012 + pulse * 0.015;
    const shimmer = reduceMotion ? 0 : energy * (1 - formedW * 0.6);

    // project one local point (already in O) to screen space
    let px = 0, py = 0, pd = 0, pk = 1;
    const project = () => {
      const x = O[0] * cyaw - O[2] * syaw;
      let z = O[0] * syaw + O[2] * cyaw;
      const y = O[1] * cp - z * sp;
      z = O[1] * sp + z * cp;
      const persp = 2.7 / (2.7 - z);
      let k = breathe;
      px = cx + x * R * k * persp;
      py = cy - y * R * k * persp;
      if (mouse.on && z > -0.3) {
        const dx = px - mouse.x, dy = py - mouse.y, dist = Math.hypot(dx, dy);
        if (dist < 95) {
          k += (1 - dist / 95) * 0.07;
          px = cx + x * R * k * persp;
          py = cy - y * R * k * persp;
        }
      }
      pd = Math.min(1, Math.max(0, (z + 1) / 2));
      pk = persp;
    };

    for (let i = 0; i < N; i++) {
      const j = i * 3;
      O[0] = P[j]; O[1] = P[j + 1]; O[2] = P[j + 2]; O[3] = 1; O[4] = 1;
      if (idle && st > 0) idle(O, tgt.tag[i], st, iw);
      // a soft shimmer while answering, and a swirl while thinking
      if (shimmer > 0.01 || swirl > 0.01) {
        const n = Math.sin(O[0] * 5 + t * 2) * Math.cos(O[2] * 5 + t * 1.6) * 0.014 * shimmer;
        O[0] += n; O[1] += n * 0.6;
        if (swirl > 0.01) {
          const a = swirl * 0.12 * Math.sin(t * 2 + O[1] * 4), c = Math.cos(a), s = Math.sin(a), nx = O[0] * c - O[2] * s;
          O[2] = O[0] * s + O[2] * c; O[0] = nx;
        }
      }
      D[j] = O[0]; D[j + 1] = O[1]; D[j + 2] = O[2];
      project();
      SX[i] = px; SY[i] = py; DEP[i] = pd;
      RAD[i] = (0.6 + pd * 1.45) * SZ[i] * O[3] * (1 + energy * pd * 0.15) * (0.85 + pk * 0.15);
      ALP[i] = Math.min(1, (0.14 + pd * 0.8) * AL[i] * O[4]);
    }

    // faint wireframe lines for edge-based shapes
    if (tgt.lines.length && formedW > 0.01) {
      ctx.beginPath();
      for (const L of tgt.lines) {
        O[0] = L[0]; O[1] = L[1]; O[2] = L[2]; O[3] = 1; O[4] = 1;
        if (idle && st > 0) idle(O, L[6], st, iw);
        project(); ctx.moveTo(px, py);
        O[0] = L[3]; O[1] = L[4]; O[2] = L[5]; O[3] = 1; O[4] = 1;
        if (idle && st > 0) idle(O, L[6], st, iw);
        project(); ctx.lineTo(px, py);
      }
      ctx.globalAlpha = 0.2 * formedW;
      ctx.strokeStyle = `rgb(${cfg.line || "79,70,229"})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // a soft glow under the formed shape: accents glow strongly, a sparse set of particles faintly
    if (formedW > 0.01) {
      for (let i = 0; i < N; i++) {
        const hl = tgt.halo[i];
        const accent = hl >= 0;
        if (!accent && i % 7) continue;
        const r = accent ? RAD[i] * 4.2 + 3 : RAD[i] * 5 + 4;
        ctx.globalAlpha = Math.min(1, ALP[i] * formedW * (accent ? 0.5 : 0.11) * (1 + beatGlow * 0.6));
        ctx.drawImage(SPRITES[accent ? hl : -1 - hl], SX[i] - r, SY[i] - r, r * 2, r * 2);
      }
    }

    for (let i = 0; i < N; i++) {
      ctx.globalAlpha = ALP[i];
      ctx.fillStyle = CSTR[i];
      ctx.beginPath();
      ctx.arc(SX[i], SY[i], RAD[i], 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  let raf = null, visible = true;
  let odd = false;
  const loop = (now) => {
    // half rate while the page is scrolling (motion is time-based, so speed is unchanged)
    odd = !odd;
    if (!(odd && document.documentElement.classList.contains("is-scrolling"))) draw(now);
    raf = visible && !document.hidden ? requestAnimationFrame(loop) : null;
  };
  const start = () => { if (!raf && !reduceMotion) raf = requestAnimationFrame(loop); };

  // pointer: tilt, bulge, drag to spin, click for a surprise question
  let lastX = 0, downAt = 0, moved = 0;
  stage.addEventListener("pointermove", (e) => {
    const r = stage.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.on = e.pointerType === "mouse";
    pitchMouse = (mouse.y / r.height - 0.5) * 0.3;
    yawTiltTarget = (mouse.x / r.width - 0.5) * 0.3;
    if (dragging) {
      const dx = e.clientX - lastX;
      moved += Math.abs(dx);
      lastX = e.clientX;
      yawVel = dx * 0.006;
    }
  });
  stage.addEventListener("pointerleave", () => { mouse.on = false; pitchMouse = 0; yawTiltTarget = 0; });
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
