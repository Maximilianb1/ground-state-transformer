// Builds "The Topological Trouble With Transformers" + our World-State Transformer extension.
// Run: NODE_PATH=./node_modules node build_deck.js
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require(process.env.PPTX_SKILL + "/scripts/apply_theme.js");

const OUT = "Topological_Trouble_presentation.pptx";

// ---------- palette ----------
const P = {
  ink: "1B1E2E", navy: "20254A", navy2: "2C325E", white: "FFFFFF",
  panel: "F3F5F9", cell: "EEF1F6", cellLine: "C5CCD8", muted: "6B7385", soft: "9AA2B3",
  green: "0E9F6E", greenL: "D9F3E8", greenD: "0B7A55", greenBright: "34D399",
  purple: "7C5CDB", purpleL: "ECE6FB",
  red: "E5484D", redL: "FCE3E4",
  amber: "E8961B", amberL: "FDF0DA",
  blue: "2D6FD9", blueL: "E1ECFC", gray: "8A93A6",
};
const THEME = {
  name: "Topological Trouble",
  headFontFace: "Calibri", bodyFontFace: "Calibri",
  colors: {
    dk1: P.ink, lt1: P.white, dk2: P.navy, lt2: P.panel,
    accent1: P.green, accent2: P.purple, accent3: P.red, accent4: P.amber, accent5: P.gray, accent6: P.blue,
    hlink: P.blue, folHlink: P.purple,
  },
};

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "The Topological Trouble With Transformers";
pres.author = "Maximilian Bershtman and Shir";
const W = 13.333, H = 7.5, M = 0.6;
// declare each section just before its first slide
const _addSlide = pres.addSlide.bind(pres);
const _sections = new Set();
pres.addSlide = (o) => {
  if (o && o.sectionTitle && !_sections.has(o.sectionTitle)) { pres.addSection({ title: o.sectionTitle }); _sections.add(o.sectionTitle); }
  return _addSlide(o);
};

// ---------- layouts ----------
pres.defineSlideMaster({
  title: "DARK",
  background: { color: P.navy },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 2.2, w: 7.6, h: 1.9, fontSize: 44, bold: true, color: P.white, valign: "top", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 4.2, w: 7.6, h: 1.0, fontSize: 20, color: "C9CEE0", valign: "top", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: P.white },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.68, w: W - 2 * M, h: 0.85, fontSize: 30, bold: true, color: P.ink, valign: "middle", align: "left", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: W - M - 0.6, y: 6.95, w: 0.6, h: 0.3, fontSize: 11, color: P.soft, align: "right" },
});

// ---------- helpers ----------
async function icon(Comp, color, px = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color: "#" + color, size: px }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

function T(slide, text, o) {
  slide.addText(text, {
    fontFace: "Calibri", fontSize: 18, color: P.ink, valign: "top", margin: 0, isTextBox: true,
    ...o,
  });
}

function rect(slide, x, y, w, h, o = {}) {
  const { fill = P.cell, line = null, lineW = 1, radius = 0, dash, shadow, name, transparency } = o;
  const opt = { x, y, w, h, fill: { color: fill, transparency }, line: line ? { color: line, width: lineW, dashType: dash } : { type: "none" } };
  if (radius) opt.rectRadius = radius;
  if (shadow) opt.shadow = { type: "outer", color: "000000", opacity: 0.12, blur: 6, offset: 2, angle: 90 };
  if (name) opt.objectName = name;
  slide.addShape(radius ? pres.shapes.ROUNDED_RECTANGLE : pres.shapes.RECTANGLE, opt);
}

function circle(slide, cx, cy, r, fill, line) {
  slide.addShape(pres.shapes.OVAL, { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, fill: { color: fill }, line: line ? { color: line, width: 1.25 } : { type: "none" } });
}

function arrow(slide, x1, y1, x2, y2, o = {}) {
  const { color = P.ink, width = 2, head = true, dash, begin = false } = o;
  const line = { color, width, dashType: dash };
  if (head) line.endArrowType = "triangle";
  if (begin) line.beginArrowType = "triangle";
  slide.addShape(pres.shapes.LINE, {
    x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
    flipH: x2 < x1, flipV: y2 < y1, line,
  });
}

// grid of transformer blocks; r = 0 is the bottom (shallowest) layer
function grid(slide, g) {
  const { x, y, cols, rows, cw, ch, gx = 0.1, gy = 0.1, fill = P.cell, line = P.cellLine, lineW = 0.75 } = g;
  const pos = (c, r) => {
    const px = x + c * (cw + gx), py = y + (rows - 1 - r) * (ch + gy);
    return { x: px, y: py, w: cw, h: ch, cx: px + cw / 2, cy: py + ch / 2 };
  };
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const p = pos(c, r);
    rect(slide, p.x, p.y, p.w, p.h, { fill, line, lineW, radius: 0.04 });
  }
  return { pos, w: cols * cw + (cols - 1) * gx, h: rows * ch + (rows - 1) * gy };
}

const TRACK = [["problem", "The problem"], ["why", "Why"], ["workarounds", "Workarounds"], ["recurrence", "Recurrence"], ["directions", "Directions"], ["idea", "Our idea"], ["results", "Our results"]];
function tracker(slide, active) {
  let x = M;
  TRACK.forEach(([k, label], i) => {
    if (i === 5) x += 0.3;
    const ours = i >= 5, on = k === active;
    const fill = on ? (ours ? P.green : P.ink) : (ours ? "E6F5EE" : "EEF0F4");
    const col = on ? P.white : (ours ? "5E9C83" : P.soft);
    slide.addText(label, { x, y: 0.24, w: 1.34, h: 0.3, shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.15, fill: { color: fill }, line: { type: "none" }, fontFace: "Calibri", fontSize: 11, bold: true, color: col, align: "center", valign: "middle", margin: 0, isTextBox: true });
    x += 1.34 + 0.08;
  });
  T(slide, "THE PAPER", { x: M, y: 0.04, w: 3, h: 0.2, fontSize: 9, bold: true, color: P.soft, charSpacing: 2 });
  T(slide, "OUR EXTENSION", { x: M + 5 * 1.42 + 0.3, y: 0.04, w: 3, h: 0.2, fontSize: 9, bold: true, color: "5E9C83", charSpacing: 2 });
}

function next(slide, text) {
  T(slide, [{ text: "Next  →  ", options: { bold: true, color: P.green } }, { text, options: { color: P.muted } }], { x: M, y: 6.92, w: 10.5, h: 0.32, fontSize: 13, italic: true, valign: "middle" });
}

function source(slide, text, y = 6.55) {
  T(slide, text, { x: M, y, w: W - 2 * M, h: 0.3, fontSize: 10.5, color: P.soft, italic: true, valign: "middle" });
}

function content(section, title, active) {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  s.addText(title, { placeholder: "title" });
  tracker(s, active);
  return s;
}

function chip(slide, text, x, y, w, fill, color, o = {}) {
  slide.addText(text, { x, y, w, h: o.h || 0.34, shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.17, fill: { color: fill }, line: { type: "none" }, fontFace: "Calibri", fontSize: o.size || 13, bold: true, color, align: "center", valign: "middle", margin: 0, isTextBox: true });
}

function bubble(slide, who, text, x, y, w, h, o = {}) {
  const user = who === "User";
  rect(slide, x, y, w, h, { fill: user ? P.panel : P.white, line: user ? null : (o.border || P.cellLine), lineW: o.border ? 2 : 1, radius: 0.12 });
  T(slide, [{ text: who + ":  ", options: { bold: true, color: user ? P.muted : P.ink } }, ...(Array.isArray(text) ? text : [{ text }])],
    { x: x + 0.18, y: y + 0.1, w: w - 0.36, h: h - 0.2, fontSize: o.size || 16, valign: "middle" });
}

// ---------- main ----------
(async () => {
  const I = {};
  const ic = async (key, comp, color) => { I[key] = await icon(comp, color); };
  await ic("sync", fa.FaSyncAlt, P.green);
  await ic("search", fa.FaSearch, P.gray);
  await ic("searchW", fa.FaSearch, P.white);
  await ic("sitemapW", fa.FaSitemap, P.white);
  await ic("puzzleW", fa.FaPuzzlePiece, P.white);
  await ic("layers", fa.FaLayerGroup, P.white);
  await ic("check", fa.FaCheckCircle, P.green);
  await ic("times", fa.FaTimesCircle, P.red);
  await ic("question", fa.FaQuestionCircle, P.amber);
  await ic("warn", fa.FaExclamationTriangle, P.amber);
  await ic("water", fa.FaWater, P.blue);
  await ic("money", fa.FaMoneyBillWave, P.green);
  await ic("rocketW", fa.FaRocket, P.white);
  await ic("bullseyeW", fa.FaBullseye, P.white);
  await ic("cubesW", fa.FaCubes, P.white);
  await ic("linkW", fa.FaLink, P.white);
  await ic("boltW", fa.FaBolt, P.white);
  await ic("arrowRightW", fa.FaArrowRight, P.white);
  await ic("glass", fa.FaGlassWhiskey, P.purple);
  await ic("flask", fa.FaFlask, P.white);

  // ===================== 1. TITLE =====================
  {
    const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Opening" });
    T(s, "TRANSFORMERS & LLMs (00480010) · TECHNION · PAPER PRESENTATION", { x: M, y: 1.35, w: 8, h: 0.35, fontSize: 13, bold: true, color: P.greenBright, charSpacing: 1.5 });
    s.addText("The Topological Trouble With Transformers", { placeholder: "title" });
    s.addText([
      { text: "Mozer, Siddiqui & Liu · Google DeepMind · arXiv 2604.17121 (2026)", options: { breakLine: true } },
      { text: "+ our extension: the World-State Transformer", options: { color: P.greenBright, bold: true } },
    ], { placeholder: "body" });
    T(s, "Maximilian Bershtman & Shir  ·  14.12.2026", { x: M, y: 6.3, w: 7, h: 0.4, fontSize: 16, color: "AEB4CC" });
    // motif: state climbing a dark grid
    const g = grid(s, { x: 8.75, y: 1.5, cols: 7, rows: 7, cw: 0.5, ch: 0.42, gx: 0.1, gy: 0.12, fill: P.navy2, line: "3A4170" });
    for (let c = 0; c < 7; c++) {
      const p = g.pos(c, c);
      rect(s, p.x, p.y, p.w, p.h, { fill: c < 6 ? P.green : P.red, radius: 0.04 });
      if (c > 0) { const q = g.pos(c - 1, c - 1); arrow(s, q.x + q.w, q.cy, p.x, p.cy + 0.05, { color: P.greenBright, width: 1.5 }); }
    }
    T(s, "state climbs → runs out of layers", { x: 8.75, y: 5.75, w: 4.2, h: 0.35, fontSize: 13, italic: true, color: "AEB4CC" });
    s.addNotes("Hi everyone. We're presenting 'The Topological Trouble With Transformers' by Mozer, Siddiqui and Liu from Google DeepMind. It's a position paper: it makes an argument about what transformers fundamentally can't do, and maps out ways to fix it. In the last ten minutes we'll show our own extension — an experiment we ran to test one of the fixes. The little picture on the right is the whole paper in one image; by slide 7 you'll know exactly what it means.");
  }

  // ===================== 2. ROADMAP =====================
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Opening" });
    s.addText("The paper in one sentence — and our route through it", { placeholder: "title" });
    rect(s, M, 1.75, W - 2 * M, 1.45, { fill: P.panel, radius: 0.12 });
    circle(s, M + 0.65, 2.475, 0.38, P.ink);
    s.addImage({ data: I.layers, x: M + 0.45, y: 2.275, w: 0.4, h: 0.4 });
    T(s, [
      { text: "Transformers pass information only ", options: {} },
      { text: "upward", options: { bold: true, color: P.green } },
      { text: " through their layers. Keeping track of a changing situation generally needs a new layer for every update — so they ", options: {} },
      { text: "run out of depth.", options: { bold: true, color: P.red } },
    ], { x: M + 1.3, y: 1.9, w: 10.6, h: 1.15, fontSize: 22, valign: "middle" });
    // journey
    const steps = [
      ["1", "The problem", "models lose track"], ["2", "Why", "the network's shape"], ["3", "Workarounds", "how models cope"],
      ["4", "Recurrence", "the principled fix"], ["5", "Directions", "where to go next"],
      ["6", "Our idea", "a world state"], ["7", "Our results", "does it work?"],
    ];
    const y0 = 4.55, x0 = 1.25, dx = 1.72;
    arrow(s, x0, y0, x0 + 6 * dx, y0, { color: P.cellLine, width: 2, head: false });
    steps.forEach(([n, a, b], i) => {
      const cx = x0 + i * dx + (i >= 5 ? 0 : 0);
      const ours = i >= 5;
      circle(s, cx, y0, 0.3, ours ? P.green : P.ink);
      T(s, n, { x: cx - 0.3, y: y0 - 0.3, w: 0.6, h: 0.6, fontSize: 18, bold: true, color: P.white, align: "center", valign: "middle" });
      T(s, a, { x: cx - 0.85, y: y0 + 0.42, w: 1.7, h: 0.35, fontSize: 16, bold: true, align: "center", color: ours ? P.greenD : P.ink });
      T(s, b, { x: cx - 0.85, y: y0 + 0.78, w: 1.7, h: 0.35, fontSize: 13, align: "center", color: P.muted });
    });
    T(s, "THE PAPER  ·  ~20 MIN", { x: x0 - 0.3, y: 3.65, w: 4 * dx + 0.6, h: 0.3, fontSize: 12, bold: true, color: P.muted, align: "center", charSpacing: 1.5 });
    arrow(s, x0 - 0.2, 3.98, x0 + 4 * dx + 0.2, 3.98, { color: P.soft, width: 1, head: false });
    T(s, "OUR EXTENSION  ·  ~10 MIN", { x: x0 + 5 * dx - 0.5, y: 3.65, w: dx + 1, h: 0.3, fontSize: 12, bold: true, color: P.greenD, align: "center", charSpacing: 1.5 });
    arrow(s, x0 + 5 * dx - 0.2, 3.98, x0 + 6 * dx + 0.2, 3.98, { color: P.green, width: 1, head: false });
    T(s, "The strip at the top of every slide shows where we are on this route.", { x: M, y: 6.1, w: 10, h: 0.35, fontSize: 14, italic: true, color: P.muted });
    next(s, "first, what does “keeping track of state” actually mean?");
    s.addNotes("Here's the paper in one sentence: transformers only move information upward through their layers, and tracking a changing situation needs a fresh layer for each update — so they run out of depth. Our route: first the problem, then why it happens, how today's models work around it, the paper's proposed fix — recurrence — and its research directions. Then our extension: we built one of those fixes and tested it. The strip at the top of each slide always tells you where we are.");
  }

  // ===================== 3. STATE TRACKING =====================
  {
    const s = content("The problem", "State tracking: keep a running summary, update it with every input", "problem");
    // chain with the cup example
    const ys = 2.45, bw = 1.25, bh = 0.85;
    const xs = [0.75, 3.05, 5.35];
    const states = ["ball under\ncup 2", "ball under\ncup 1", "ball under\ncup 3"];
    const inputs = ["swap 1↔2", "swap 1↔3"];
    xs.forEach((x, i) => {
      rect(s, x, ys, bw, bh, { fill: P.green, radius: 0.1 });
      T(s, states[i], { x, y: ys, w: bw, h: bh, fontSize: 15, bold: true, color: P.white, align: "center", valign: "middle" });
      T(s, `s${i}`, { x, y: ys - 0.38, w: bw, h: 0.3, fontSize: 15, bold: true, color: P.greenD, align: "center" });
      if (i < 2) {
        arrow(s, x + bw + 0.05, ys + bh / 2, xs[i + 1] - 0.05, ys + bh / 2, { color: P.green, width: 2.5 });
        const mx = (x + bw + xs[i + 1]) / 2;
        chip(s, inputs[i], mx - 0.62, ys + bh + 0.55, 1.24, P.purpleL, P.purple);
        arrow(s, mx, ys + bh + 0.53, mx, ys + bh / 2 + 0.06, { color: P.purple, width: 1.5 });
        T(s, `x${i + 1}`, { x: mx - 0.4, y: ys + bh + 0.93, w: 0.8, h: 0.3, fontSize: 13, bold: true, color: P.purple, align: "center" });
      }
    });
    rect(s, 0.75, 4.75, 5.85, 0.85, { fill: P.panel, radius: 0.1 });
    T(s, [{ text: "s", options: { bold: true } }, { text: "t", options: { subscript: true, bold: true } }, { text: "  =  f( s", options: {} }, { text: "t−1", options: { subscript: true } }, { text: " ,  x", options: {} }, { text: "t", options: { subscript: true } }, { text: " )", options: {} }],
      { x: 0.75, y: 4.75, w: 5.85, h: 0.85, fontSize: 28, align: "center", valign: "middle", color: P.ink });
    T(s, "new state = old state updated by the new input", { x: 0.75, y: 5.7, w: 5.85, h: 0.35, fontSize: 14, italic: true, color: P.muted, align: "center" });
    // two strategies
    const cx = 7.35, cw = 5.35;
    rect(s, cx, 1.85, cw, 1.75, { fill: P.white, line: P.cellLine, radius: 0.12, shadow: true });
    circle(s, cx + 0.6, 2.72, 0.36, P.greenL);
    s.addImage({ data: I.sync, x: cx + 0.42, y: 2.54, w: 0.36, h: 0.36 });
    T(s, "Recurrent net (RNN)", { x: cx + 1.15, y: 2.0, w: 4, h: 0.4, fontSize: 19, bold: true, color: P.greenD });
    T(s, "Squeezes the past into one state and updates it at every step", { x: cx + 1.15, y: 2.45, w: 4.0, h: 0.95, fontSize: 16, color: P.ink });
    rect(s, cx, 3.85, cw, 1.75, { fill: P.white, line: P.cellLine, radius: 0.12, shadow: true });
    circle(s, cx + 0.6, 4.72, 0.36, P.cell);
    s.addImage({ data: I.search, x: cx + 0.42, y: 4.54, w: 0.36, h: 0.36 });
    T(s, "Transformer", { x: cx + 1.15, y: 4.0, w: 4, h: 0.4, fontSize: 19, bold: true, color: P.ink });
    T(s, "Keeps the whole history and looks things up when needed", { x: cx + 1.15, y: 4.45, w: 4.0, h: 0.95, fontSize: 16, color: P.ink });
    T(s, "The paper asks: what goes wrong when you only look things up?", { x: cx, y: 5.8, w: cw, h: 0.5, fontSize: 16, bold: true, color: P.ink });
    next(s, "two examples of a strong model losing track");
    s.addNotes("State tracking means keeping a compact running summary of the world and updating it with each new input: new state equals f of old state and new input. Example: a ball under a cup; every swap changes where it is — you can't answer without the running state. RNNs do exactly this: they squeeze the past into a state. Transformers take the opposite strategy: keep everything and retrieve later. Attention is excellent at retrieval — but retrieval is not the same as maintaining an evolving state. The paper asks what goes wrong.");
  }

  // ===================== 4. GUESSING GAME =====================
  {
    const s = content("The problem", "Failure 1: in a guessing game, the model contradicts itself", "problem");
    bubble(s, "User", "Think of a number 1–100. Answer only “higher” or “lower”. My guess: 60", M, 1.85, 5.9, 0.85);
    bubble(s, "Model", "lower", M + 0.9, 2.82, 5.0, 0.55);
    bubble(s, "User", "41", M, 3.5, 5.9, 0.55);
    bubble(s, "Model", "lower", M + 0.9, 4.17, 5.0, 0.55);
    bubble(s, "User", "70", M, 4.84, 5.9, 0.55);
    bubble(s, "Model", [{ text: "higher", options: { bold: true, color: P.red } }], M + 0.9, 5.51, 5.0, 0.55, { border: P.red });
    // number line
    const lx = 7.4, lw = 5.1;
    const X = (v) => lx + ((v - 1) / 99) * lw;
    const rows = [
      ["after “60 → lower”", 1, 59, false], ["after “41 → lower”", 1, 40, false], ["after “70 → higher”", 71, 100, true],
    ];
    T(s, "Which secret numbers are still possible?", { x: lx, y: 1.85, w: lw, h: 0.4, fontSize: 17, bold: true });
    rows.forEach(([lab, a, b, bad], i) => {
      const y = 2.75 + i * 1.05;
      T(s, lab, { x: lx, y: y - 0.42, w: lw, h: 0.3, fontSize: 14, color: P.muted });
      rect(s, lx, y, lw, 0.22, { fill: P.cell, radius: 0.1 });
      if (!bad) rect(s, X(a), y, X(b) - X(a), 0.22, { fill: P.green, radius: 0.1 });
      else {
        rect(s, X(a), y, X(b) - X(a), 0.22, { fill: P.redL, line: P.red, dash: "dash", radius: 0.1 });
        rect(s, X(1), y, X(40) - X(1), 0.22, { fill: P.greenL, radius: 0.1 });
      }
      T(s, bad ? "1–40 and 71–100 ⟹ nothing fits" : `${a}–${b}`, { x: lx, y: y + 0.27, w: lw, h: 0.3, fontSize: 14, bold: true, color: bad ? P.red : P.greenD, align: bad ? "left" : "left" });
    });
    rect(s, lx, 5.55, lw, 0.95, { fill: P.amberL, radius: 0.1 });
    T(s, "With “thinking” on, it wrote “I pick 42” — then still answered “lower” to the guess 42.", { x: lx + 0.2, y: 5.6, w: lw - 0.4, h: 0.85, fontSize: 14.5, valign: "middle" });
    source(s, "Example from the paper: Gemini 3 (Fast and Thinking), 2026.");
    next(s, "a second example: a word whose meaning flips mid-conversation");
    s.addNotes("First example from the paper. The model is asked to think of a number and answer higher or lower. After 'lower than 60' and 'lower than 41', the number must be at most 40 — then it says 'higher than 70'. No number satisfies all three answers. The model doesn't need a real secret number, it only needs to stay consistent — and that requires tracking the valid range. Even the 'thinking' version, which explicitly wrote 'I pick 42', answered 'lower' when the user guessed 42. So writing the state down as text doesn't guarantee it gets used.");
  }

  // ===================== 5. BANK FLIP =====================
  {
    const s = content("The problem", "Failure 2: the meaning of “bank” silently flips", "problem");
    bubble(s, "User", "Fred took the day off work and pulled out his fishing pole. He drove to the bank. When he reaches the bank, should he wear boots or sandals?", M, 1.85, 6.6, 1.05);
    bubble(s, "Model", [{ text: "…not the best choice for fishing, especially at a " }, { text: "river bank", options: { bold: true, color: P.blue } }, { text: "." }], M + 0.9, 3.02, 5.7, 0.8);
    bubble(s, "User", "Is it likely that Fred will find an ATM at this bank?", M, 3.95, 6.6, 0.7);
    bubble(s, "Model", [{ text: "It is " }, { text: "highly likely", options: { bold: true, color: P.red } }, { text: " that Fred will find an ATM at the bank." }], M + 0.9, 4.78, 5.7, 0.8, { border: P.red });
    // flip visual
    const vx = 8.2;
    circle(s, vx + 0.75, 2.6, 0.62, P.blueL);
    s.addImage({ data: I.water, x: vx + 0.4, y: 2.25, w: 0.7, h: 0.7 });
    T(s, "river bank", { x: vx, y: 3.3, w: 1.5, h: 0.35, fontSize: 15, bold: true, color: P.blue, align: "center" });
    circle(s, vx + 3.45, 2.6, 0.62, P.greenL);
    s.addImage({ data: I.money, x: vx + 3.1, y: 2.25, w: 0.7, h: 0.7 });
    T(s, "money bank", { x: vx + 2.7, y: 3.3, w: 1.5, h: 0.35, fontSize: 15, bold: true, color: P.greenD, align: "center" });
    arrow(s, vx + 1.5, 2.6, vx + 2.7, 2.6, { color: P.red, width: 3 });
    T(s, "flip!", { x: vx + 1.5, y: 2.1, w: 1.2, h: 0.35, fontSize: 15, bold: true, color: P.red, align: "center" });
    rect(s, 7.6, 4.0, 5.1, 1.6, { fill: P.panel, radius: 0.12 });
    T(s, [
      { text: "No “oh wait, I misread” — it just switched.", options: { bold: true, breakLine: true } },
      { text: "The model lost track of the situation and of its own earlier answer.", options: { color: P.muted } },
    ], { x: 7.85, y: 4.1, w: 4.6, h: 1.4, fontSize: 16, valign: "middle", paraSpaceAfter: 6 });
    source(s, "Example from the paper: Gemini 2.5 Flash (2025); this kind of error is analyzed by Lepori et al. (2025). Newer models err less often — the architecture is the same.");
    next(s, "why would a strong model do this? Look at the shape of the network");
    s.addNotes("Second example. Fred took the day off with his fishing pole and drove to the bank. The model correctly reads 'river bank' and talks about boots. One question later — is there an ATM at this bank? — it says highly likely, now reading 'money bank', with no acknowledgment that it changed its mind. The authors call this a failure to track the situation and the conversation. Newer models make this specific mistake less often, but the paper argues the root cause is architectural. Let's see why.");
  }

  // ===================== 6. FLOW UP AND FORWARD =====================
  {
    const s = content("Why: topology", "Inside a transformer, information flows only up and forward", "why");
    const g = grid(s, { x: 1.35, y: 1.95, cols: 8, rows: 6, cw: 0.66, ch: 0.48, gx: 0.12, gy: 0.12 });
    const tc = 5, tr = 3;
    for (let c = 0; c <= tc; c++) { const p = g.pos(c, tr - 1); rect(s, p.x, p.y, p.w, p.h, { fill: P.amberL, line: P.amber, lineW: 1, radius: 0.04 }); }
    const t = g.pos(tc, tr);
    rect(s, t.x, t.y, t.w, t.h, { fill: P.amber, line: P.amber, lineW: 2, radius: 0.04 });
    for (let c = 0; c <= tc; c++) { const p = g.pos(c, tr - 1); arrow(s, p.cx, p.y, t.cx - 0.12 + c * 0.04, t.y + t.h, { color: P.amber, width: 1, head: false }); }
    // axes
    const gx0 = 1.35, gy1 = 1.95 + g.h;
    arrow(s, gx0, gy1 + 0.25, gx0 + g.w, gy1 + 0.25, { color: P.muted, width: 1.5 });
    T(s, "tokens (input steps)", { x: gx0, y: gy1 + 0.33, w: g.w, h: 0.35, fontSize: 15, color: P.muted, align: "center" });
    arrow(s, gx0 - 0.25, gy1, gx0 - 0.25, 1.95, { color: P.muted, width: 1.5 });
    T(s, "layers", { x: 0.35, y: 1.95 + g.h / 2 - 0.2, w: 0.7, h: 0.4, fontSize: 15, color: P.muted, align: "center", rotate: 270 });
    T(s, "deep", { x: 0.55, y: 1.85, w: 0.5, h: 0.3, fontSize: 11, color: P.soft });
    T(s, "shallow", { x: 0.35, y: gy1 - 0.3, w: 0.7, h: 0.3, fontSize: 11, color: P.soft });
    // rules
    const rx = 8.15, rw = 4.6;
    const rules = [
      [P.amber, "A block reads the layer below it", "— at its own token and all earlier ones"],
      [P.red, "Nothing ever flows down", "— a deep conclusion never reaches a shallow layer at a later token"],
      [P.green, "All tokens run in parallel", "— that is what makes training fast"],
    ];
    rules.forEach(([col, a, b], i) => {
      const y = 1.95 + i * 1.3;
      circle(s, rx + 0.22, y + 0.25, 0.14, col);
      T(s, [{ text: a, options: { bold: true, breakLine: true } }, { text: b, options: { color: P.muted } }], { x: rx + 0.55, y, w: rw - 0.55, h: 1.15, fontSize: 17 });
    });
    rect(s, rx, 5.85, rw, 0.6, { fill: P.panel, radius: 0.1 });
    T(s, "The paper's word “topology” = this wiring diagram.", { x: rx + 0.2, y: 5.85, w: rw - 0.4, h: 0.6, fontSize: 15, italic: true, valign: "middle" });
    next(s, "so where can a running state live in this grid?");
    s.addNotes("This grid is the key picture of the paper, and we'll reuse it for the rest of the talk. Columns are tokens, left to right. Rows are layers, bottom is shallow, top is deep. The highlighted block can only read from the layer directly below it, at its own token and earlier tokens — that's causal attention plus the residual stream. Crucially, nothing ever flows downward: once something is computed deep in the stack, shallow layers at later tokens can never see it. And all tokens are processed in parallel — the source of the transformer's training efficiency. The paper calls this wiring the transformer's topology.");
  }

  // ===================== 7. STATE CLIMBS =====================
  {
    const s = content("Why: topology", "Each update costs a layer — so the state climbs and runs out", "why");
    const g = grid(s, { x: 1.0, y: 2.7, cols: 8, rows: 6, cw: 0.66, ch: 0.42, gx: 0.12, gy: 0.12 });
    for (let c = 0; c < 8; c++) {
      const r = c;
      if (r < 6) {
        const p = g.pos(c, r);
        rect(s, p.x, p.y, p.w, p.h, { fill: P.green, radius: 0.04 });
        T(s, `s${c + 1}`, { x: p.x, y: p.y, w: p.w, h: p.h, fontSize: 13, bold: true, color: P.white, align: "center", valign: "middle" });
        const b = g.pos(c, 0);
        if (r > 0) arrow(s, b.cx, b.y + b.h + 0.38, p.cx, p.y + p.h + 0.02, { color: P.purple, width: 1.5 });
        if (c > 0) { const q = g.pos(c - 1, r - 1); arrow(s, q.x + q.w, q.cy, p.x, p.cy, { color: P.greenD, width: 2 }); }
      } else {
        const p = g.pos(c, 5);
        const yy = p.y - (r - 5) * 0.54;
        rect(s, p.x, yy, p.w, p.h, { fill: P.redL, line: P.red, dash: "dash", radius: 0.04 });
        T(s, "?", { x: p.x, y: yy, w: p.w, h: p.h, fontSize: 18, bold: true, color: P.red, align: "center", valign: "middle" });
      }
    }
    T(s, "out of layers!", { x: 3.2, y: 2.2, w: 2.35, h: 0.35, fontSize: 15, bold: true, color: P.red, align: "right" });
    const gy1 = 2.7 + g.h;
    for (let c = 0; c < 8; c++) { const b = g.pos(c, 0); chip(s, `x${c + 1}`, b.x + 0.06, gy1 + 0.38, b.w - 0.12, P.purpleL, P.purple, { size: 12, h: 0.3 }); }
    T(s, "new input at each token", { x: 1.0, y: gy1 + 0.75, w: g.w, h: 0.3, fontSize: 13, color: P.purple, align: "center" });
    // explanation
    const rx = 8.0, rw = 4.75;
    T(s, [
      { text: "s", options: { bold: true } }, { text: "t", options: { subscript: true, bold: true } },
      { text: " depends on s", options: {} }, { text: "t−1", options: { subscript: true } },
      { text: " → one layer higher", options: {} },
    ], { x: rx, y: 1.95, w: rw, h: 0.6, fontSize: 20 });
    rect(s, rx, 2.95, rw, 1.45, { fill: P.greenL, radius: 0.12 });
    T(s, [{ text: "Depth = budget", options: { bold: true, color: P.greenD, fontSize: 28, breakLine: true } }, { text: "how many updates a transformer can chain in one pass", options: { fontSize: 16 } }],
      { x: rx + 0.25, y: 3.0, w: rw - 0.5, h: 1.35, valign: "middle" });
    T(s, "6 layers → about 6 dependent updates. Token 7's state has nowhere to go.", { x: rx, y: 4.6, w: rw, h: 0.75, fontSize: 16 });
    T(s, "And a state that sits deep is invisible to shallow layers of later tokens.", { x: rx, y: 5.3, w: rw, h: 0.75, fontSize: 16, color: P.muted });
    T(s, "For general updates. Some problems have shortcuts — see two slides ahead.", { x: rx, y: 6.1, w: rw, h: 0.4, fontSize: 12.5, italic: true, color: P.soft });
    next(s, "is this real? Evidence from inside an LLM");
    s.addNotes("Now put a running state into this grid. The green box s1 is the state after the first token. s2 depends on s1 and the new input x2 — but information only flows upward, so s2 must sit at least one layer higher than s1. Each update climbs one more layer. With 6 layers, after about 6 dependent updates the state has reached the top: there is no layer left for token 7. That's the core claim: depth is a budget for chained state updates. And even before running out, a state computed deep in the stack is invisible to the shallow layers of later tokens. (Formally: for problems like regular languages, about log n layers are necessary and sufficient — Merrill & Sabharwal 2025 — but that's about what can be constructed, not what training finds.)");
  }

  // ===================== 8. BANK INSIDE =====================
  {
    const s = content("Why: topology", "Evidence: “bank” is resolved too deep to help the next tokens", "why");
    const cols = ["fishing pole", "to the bank", "…", "ATM?"];
    const gx = 1.3, gy = 2.1, cw = 1.25, ch = 0.37, gxx = 0.35, gyy = 0.1, rows = 8;
    const pos = (c, r) => ({ x: gx + c * (cw + gxx), y: gy + (rows - 1 - r) * (ch + gyy), w: cw, h: ch });
    for (let c = 0; c < 4; c++) for (let r = 0; r < rows; r++) {
      const p = pos(c, r);
      let fill = P.cell, line = P.cellLine, txt = "", tc = P.muted;
      if (c === 1) { if (r >= 5) { fill = P.blueL; line = P.blue; txt = "river"; tc = P.blue; } else { fill = P.amberL; line = P.amber; txt = "river or money?"; tc = P.amber; } }
      if (c === 3) { if (r <= 4) { fill = P.redL; line = P.red; txt = "money → ATM"; tc = P.red; } else { fill = P.cell; } }
      rect(s, p.x, p.y, p.w, p.h, { fill, line, lineW: 0.75, radius: 0.04 });
      if (txt) T(s, txt, { x: p.x, y: p.y, w: p.w, h: p.h, fontSize: 10.5, bold: true, color: tc, align: "center", valign: "middle" });
    }
    cols.forEach((t, c) => { const p = pos(c, 0); T(s, t, { x: p.x - 0.1, y: p.y + p.h + 0.12, w: p.w + 0.2, h: 0.35, fontSize: 14, bold: true, align: "center", color: c === 1 || c === 3 ? P.ink : P.muted }); });
    const top3 = pos(3, 7);
    chip(s, "answer: “Yes” ✗", top3.x - 0.25, top3.y - 0.48, top3.w + 0.5, P.red, P.white, { size: 13, h: 0.36 });
    // blocked arrow from deep river to shallow ATM
    const a = pos(1, 5), b = pos(3, 1);
    arrow(s, a.x + a.w, a.y + a.h / 2, b.x, b.y + b.h / 2, { color: P.blue, width: 2.25, dash: "dash" });
    const mx = (a.x + a.w + b.x) / 2, my = (a.y + a.h / 2 + b.y + b.h / 2) / 2;
    circle(s, mx, my, 0.24, P.white, P.red);
    T(s, "✗", { x: mx - 0.24, y: my - 0.24, w: 0.48, h: 0.48, fontSize: 18, bold: true, color: P.red, align: "center", valign: "middle" });
    T(s, "layer 1", { x: 0.3, y: pos(0, 0).y, w: 0.9, h: 0.4, fontSize: 11, color: P.soft, valign: "middle" });
    T(s, "layer 8", { x: 0.3, y: pos(0, 7).y, w: 0.9, h: 0.4, fontSize: 11, color: P.soft, valign: "middle" });
    // steps
    const rx = 7.95, rw = 4.8;
    const st = [
      ["1", "At “bank”, the model settles on river — but only at a deep layer"],
      ["2", "Later tokens' shallow layers can't read that deep conclusion"],
      ["3", "So at “ATM?”, early layers fall back on the obvious link: money → yes"],
    ];
    st.forEach(([n, t], i) => {
      const y = 1.95 + i * 1.25;
      circle(s, rx + 0.25, y + 0.28, 0.25, P.ink);
      T(s, n, { x: rx, y: y + 0.03, w: 0.5, h: 0.5, fontSize: 16, bold: true, color: P.white, align: "center", valign: "middle" });
      T(s, t, { x: rx + 0.7, y, w: rw - 0.7, h: 1.1, fontSize: 17 });
    });
    rect(s, rx, 5.75, rw, 0.65, { fill: P.panel, radius: 0.1 });
    T(s, "The answer comes out before the right meaning can arrive.", { x: rx + 0.2, y: 5.75, w: rw - 0.4, h: 0.65, fontSize: 15, italic: true, valign: "middle" });
    source(s, "Schematic, simplified from the paper's Fig. 3 (layer numbers illustrative). Based on Lepori et al. 2025: Gemma-2 9B read out with Patchscopes.", 6.6);
    next(s, "if the shape is this limiting, why do transformers work so well?");
    s.addNotes("Is this just a cartoon? The paper points to Lepori et al. 2025, who looked inside Gemma-2 9B with a probing method called Patchscopes. At the 'bank' token, shallow layers hold a mix of river and money; only at a deeper layer does the model settle on river — the figure is a schematic, the layer numbers are illustrative. When the next tokens arrive, their shallow layers can't read that deep conclusion — information doesn't flow down. So when the model processes 'ATM?', its early layers go with the surface association, money bank, and the answer is produced before the correct interpretation can propagate. The answer simply outpaces the model's own understanding.");
  }

  // ===================== 9. WHY THEY STILL WORK =====================
  {
    const s = content("Why: topology", "So why do transformers work so well? Three clever detours", "why");
    const cards = [
      [I.searchW, P.blue, "Look it up instead", "Re-read the history instead of keeping a state. The 1990s “latch” problem that motivated LSTMs is trivial for attention."],
      [I.sitemapW, P.purple, "Shortcuts in log depth", "Parity of n bits: combine pairs, then quads… done in log₂ n layers instead of n steps."],
      [I.puzzleW, P.green, "Split the state", "Track each entity separately — many small states updated independently."],
    ];
    const cw = 3.85, gap = 0.3;
    cards.forEach(([img, col, t, b], i) => {
      const x = M + i * (cw + gap), y = 1.85;
      rect(s, x, y, cw, 3.4, { fill: P.white, line: P.cellLine, radius: 0.14, shadow: true });
      circle(s, x + 0.65, y + 0.7, 0.38, col);
      s.addImage({ data: img, x: x + 0.45, y: y + 0.5, w: 0.4, h: 0.4 });
      T(s, t, { x: x + 1.2, y: y + 0.45, w: cw - 1.35, h: 0.55, fontSize: 19, bold: true, valign: "middle" });
      T(s, b, { x: x + 0.3, y: y + 1.35, w: cw - 0.6, h: 1.0, fontSize: 15.5, color: P.ink });
      if (i === 0) {
        const bx = x + 0.45, by = y + 2.95, sp = 0.36;
        for (let k = 0; k < 8; k++) chip(s, k === 1 ? "!" : "", bx + k * sp, by, 0.28, k === 1 ? P.blue : P.blueL, P.white, { size: 10, h: 0.24 });
        arrow(s, bx + 7 * sp + 0.14, by - 0.04, bx + 7 * sp + 0.14, by - 0.32, { color: P.blue, width: 1.5, head: false });
        arrow(s, bx + 7 * sp + 0.14, by - 0.32, bx + sp + 0.14, by - 0.32, { color: P.blue, width: 1.5, head: false });
        arrow(s, bx + sp + 0.14, by - 0.32, bx + sp + 0.14, by - 0.03, { color: P.blue, width: 1.5 });
      }
      if (i === 2) {
        const bx = x + 0.45, by = y + 2.8;
        ["Fred → river", "keys → Mary", "car → home"].forEach((t, k) => chip(s, t, bx - 0.15 + k * 1.1, by, 1.05, P.greenL, P.greenD, { size: 11, h: 0.4 }));
      }
      if (i === 1) {
        // mini parity tree
        const bx = x + 0.45, by = y + 2.95, n = 8, sp = 0.36;
        for (let k = 0; k < n; k++) chip(s, String([1, 0, 1, 1, 0, 0, 1, 0][k]), bx + k * sp, by, 0.28, P.purpleL, P.purple, { size: 10, h: 0.24 });
        for (let k = 0; k < 4; k++) circle(s, bx + 0.14 + sp / 2 + k * 2 * sp, by - 0.28, 0.07, P.purple);
        for (let k = 0; k < 2; k++) circle(s, bx + 0.14 + sp * 1.5 + k * 4 * sp, by - 0.52, 0.08, P.purple);
        circle(s, bx + 0.14 + sp * 3.5, by - 0.76, 0.09, P.purple);
      }
    });
    rect(s, M, 5.5, W - 2 * M, 0.9, { fill: P.amberL, radius: 0.12 });
    s.addImage({ data: I.warn, x: M + 0.3, y: 5.72, w: 0.45, h: 0.45 });
    T(s, [{ text: "The catch: ", options: { bold: true } }, { text: "a shortcut must exist and must be found by training (the paper) — and learned shortcuts often break on longer inputs (Liu et al. 2022)." }],
      { x: M + 0.95, y: 5.5, w: 10.9, h: 0.9, fontSize: 16.5, valign: "middle" });
    next(s, "when the detours fail — what fixes exist?");
    s.addNotes("If transformers are this limited, why are they so successful? The paper gives three reasons. One: they turn state tracking into retrieval — instead of keeping a state, re-read the history. The classic 'latch' problem, which motivated LSTMs, is trivial for attention. Two: shortcuts. Parity doesn't need a running state: combine pairs, then quads, and you're done in log n layers. Three: the state can be split — track each entity separately. The catch: these shortcuts need to exist for the problem, training has to find them, and they are often brittle — they tend to break on sequences longer than those seen in training. We'll see exactly that in our experiments.");
  }

  // ===================== 10. CHAIN OF THOUGHT =====================
  {
    const s = content("Workarounds", "Chain-of-thought patches it — by writing the state out as words", "workarounds");
    const cols = 4, rows = 5, cw = 0.62, ch = 0.42, gxx = 0.55, gyy = 0.1, gx = 1.0, gy = 2.35;
    const pos = (c, r) => ({ x: gx + c * (cw + gxx), y: gy + (rows - 1 - r) * (ch + gyy), w: cw, h: ch });
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const p = pos(c, r); rect(s, p.x, p.y, p.w, p.h, { fill: P.cell, line: P.cellLine, lineW: 0.75, radius: 0.04 }); }
    for (let c = 0; c < cols; c++) {
      const top = pos(c, rows - 1), bot = pos(c, 0);
      rect(s, top.x, top.y, top.w, top.h, { fill: P.green, radius: 0.04 });
      chip(s, "word", top.x - 0.04, top.y - 0.52, top.w + 0.08, P.greenL, P.greenD, { size: 11, h: 0.3 });
      if (c > 0) {
        rect(s, bot.x, bot.y, bot.w, bot.h, { fill: P.greenL, line: P.green, radius: 0.04 });
        const pt = pos(c - 1, rows - 1);
        arrow(s, pt.x + pt.w + 0.05, pt.y - 0.37, bot.x - 0.04, bot.y + bot.h / 2, { color: P.green, width: 1.75, dash: "dash" });
      }
    }
    T(s, "deep state → written as a token → read back in at the bottom", { x: 0.7, y: gy + rows * (ch + gyy) + 0.15, w: 5.0, h: 0.6, fontSize: 14, italic: true, color: P.greenD, align: "center" });
    // pros cons
    const rx = 6.5, rw = 6.2;
    const pros = [["Adds real power", "provably more expressive than a plain transformer (Merrill & Sabharwal 2024; Li et al. 2024)"], ["It's why frontier models “think”", ""]];
    const cons = [["Wasteful", "many extra tokens for tiny, routine updates"], ["Fills the context window", ""], ["Everyday inferences: “a cop out” (the paper)", ""]];
    let y = 1.95;
    pros.forEach(([a, b]) => {
      s.addImage({ data: I.check, x: rx, y: y + 0.04, w: 0.34, h: 0.34 });
      T(s, [{ text: a, options: { bold: true } }, ...(b ? [{ text: " — " + b, options: { color: P.muted } }] : [])], { x: rx + 0.5, y, w: rw - 0.5, h: b ? 0.8 : 0.45, fontSize: 16.5 });
      y += b ? 0.9 : 0.55;
    });
    y += 0.15;
    cons.forEach(([a, b]) => {
      s.addImage({ data: I.times, x: rx, y: y + 0.04, w: 0.34, h: 0.34 });
      T(s, [{ text: a, options: { bold: true } }, ...(b ? [{ text: " — " + b, options: { color: P.muted } }] : [])], { x: rx + 0.5, y, w: rw - 0.5, h: 0.75, fontSize: 16.5 });
      y += 0.7;
    });
    rect(s, rx, 5.6, rw, 0.85, { fill: P.panel, radius: 0.1 });
    T(s, "Talking yourself through a calculus problem is fine. Reminding yourself who's who on every page of a novel is weird.", { x: rx + 0.2, y: 5.6, w: rw - 0.4, h: 0.85, fontSize: 14.5, italic: true, valign: "middle" });
    next(s, "the paper's preferred fix: real recurrence");
    s.addNotes("The most common workaround today is chain-of-thought. In our grid: the deep state is written out as a token, and that token is read back in at the bottom of the next column. That's a deep-to-shallow path, so the state no longer has to keep climbing. It genuinely adds power — there are proofs that it makes transformers more expressive — and it's why frontier models 'think'. But the paper argues that for routine, automatic inferences, like picking the meaning of 'bank', it's a cop-out: it spends many tokens on tiny updates and fills the context window. Their analogy: talking yourself through calculus is fine; reminding yourself who's who on every page of a novel is weird. Also remember the guessing game: even with thinking, the written state wasn't used.");
  }

  // ===================== 11. THREE AXES =====================
  {
    const s = content("Recurrence", "The fix is recurrence — but a transformer has 3 axes to recur along", "recurrence");
    // RNN unrolled
    rect(s, M, 1.85, 4.3, 3.0, { fill: P.panel, radius: 0.12 });
    T(s, "A simple RNN unrolls only one way", { x: M + 0.25, y: 1.95, w: 3.9, h: 0.4, fontSize: 16, bold: true });
    for (let k = 0; k < 4; k++) {
      const x = M + 0.45 + k * 0.95;
      rect(s, x, 3.05, 0.6, 0.6, { fill: P.green, radius: 0.08 });
      if (k < 3) arrow(s, x + 0.62, 3.35, x + 0.93, 3.35, { color: P.greenD, width: 1.75 });
      chip(s, `x${k + 1}`, x + 0.05, 4.1, 0.5, P.purpleL, P.purple, { size: 11, h: 0.28 });
      arrow(s, x + 0.3, 4.08, x + 0.3, 3.67, { color: P.purple, width: 1.25 });
    }
    T(s, "one step per input, one direction", { x: M + 0.25, y: 4.45, w: 3.9, h: 0.3, fontSize: 13, italic: true, color: P.muted });
    // three axes
    const ox = 7.6, oy = 4.7;
    arrow(s, ox, oy, ox, oy - 2.75, { color: P.ink, width: 2.5 });
    arrow(s, ox, oy, ox + 2.9, oy, { color: P.purple, width: 2.5 });
    arrow(s, ox, oy, ox + 1.8, oy - 1.55, { color: P.green, width: 2.5 });
    T(s, [{ text: "1  Layers", options: { bold: true, breakLine: true } }, { text: "shallow → deep", options: { color: P.muted, fontSize: 13 } }], { x: ox - 2.45, y: oy - 2.85, w: 2.25, h: 0.7, fontSize: 16, align: "right" });
    T(s, [{ text: "2  Input steps", options: { bold: true, color: P.purple, breakLine: true } }, { text: "tokens, left → right", options: { color: P.muted, fontSize: 13 } }], { x: ox + 1.6, y: oy + 0.1, w: 2.2, h: 0.7, fontSize: 16 });
    T(s, [{ text: "3  Autoregressive steps", options: { bold: true, color: P.greenD, breakLine: true } }, { text: "sequential passes at run time", options: { color: P.muted, fontSize: 13 } }], { x: ox + 1.95, y: oy - 2.15, w: 3, h: 0.7, fontSize: 16 });
    // definition card
    rect(s, M, 5.5, W - 2 * M, 1.1, { fill: P.greenL, radius: 0.12 });
    T(s, [
      { text: "The paper's definition: ", options: { bold: true, color: P.greenD } },
      { text: "a recurrence step is a dependency that cannot be parallelized across the sequence during training.", options: { breakLine: true } },
      { text: "Tracking state indefinitely needs exactly this. Anything fully parallel stays limited.", options: { bold: true } },
    ], { x: M + 0.3, y: 5.5, w: W - 2 * M - 0.6, h: 1.1, fontSize: 16.5, valign: "middle" });
    next(s, "five ways people add recurrence to transformers");
    s.addNotes("The paper's answer is recurrence — let information flow from a later computation back into an earlier stage. For a simple RNN there's only one way to unroll it: one step per input. A transformer is richer: it has three ordered axes — layers, input tokens, and autoregressive steps, meaning sequential passes at run time. Recurrence can run along different axes, and these are easy to confuse. The crucial definition: a true recurrence step is a dependency that cannot be parallelized across the sequence during training. Indefinite state tracking requires exactly that; anything you can fully parallelize stays limited.");
  }

  // ===================== 12. FIVE KINDS =====================
  {
    const s = content("Recurrence", "Five ways to add recurrence — only some escape the depth limit", "recurrence");
    const kinds = [
      ["Loop the layers", "looped / universal transformer", "red", "✗  still depth-limited"],
      ["Chunk by chunk", "recurrent memory / block-recurrent", "green", "✓  state passes between chunks"],
      ["Deep → shallow, every token", "feedback transformer, Recirculation", "green", "✓  fully recurrent"],
      ["Think in latent space", "COCONUT, HRM — several steps per token", "amber", "~  some can, some can't"],
      ["Pass state sideways", "Mamba, DeltaNet, RWKV-7", "amber", "~  depends on the update rule"],
    ];
    const cw = 2.3, gap = 0.17, y = 1.85;
    kinds.forEach(([t, ex, v, vt], i) => {
      const x = M + i * (cw + gap);
      rect(s, x, y, cw, 4.5, { fill: P.white, line: P.cellLine, radius: 0.12, shadow: true });
      // mini schematic 4x4
      const mx = x + 0.38, my = y + 0.3, c = 0.3, g = 0.08, rows = 4, cols = 4;
      const mp = (cc, rr) => ({ x: mx + cc * (c + g), y: my + (rows - 1 - rr) * (0.22 + g), w: c, h: 0.22 });
      for (let cc = 0; cc < cols; cc++) for (let rr = 0; rr < rows; rr++) { const p = mp(cc, rr); rect(s, p.x, p.y, p.w, p.h, { fill: P.cell, line: P.cellLine, lineW: 0.5 }); }
      const col = v === "red" ? P.red : v === "green" ? P.green : P.amber;
      if (i === 0) { const tp = mp(3, 3), bt = mp(3, 0); arrow(s, tp.x + tp.w + 0.12, tp.y + 0.1, bt.x + bt.w + 0.12, bt.y + 0.12, { color: col, width: 1.75 }); arrow(s, tp.x + tp.w, tp.y + 0.1, tp.x + tp.w + 0.12, tp.y + 0.1, { color: col, width: 1.75, head: false }); }
      if (i === 1) { for (let cc = 0; cc < cols; cc++) for (let rr = 0; rr < rows; rr++) if (cc >= 2) { const p = mp(cc, rr); rect(s, p.x, p.y, p.w, p.h, { fill: P.greenL, line: P.cellLine, lineW: 0.5 }); } const a = mp(1, 3), b = mp(2, 0); arrow(s, a.x + a.w, a.y + 0.11, b.x, b.y + 0.11, { color: col, width: 1.75 }); }
      if (i === 2) { for (let cc = 0; cc < 3; cc++) { const a = mp(cc, 3), b = mp(cc + 1, 0); arrow(s, a.x + a.w, a.y + 0.11, b.x, b.y + 0.11, { color: col, width: 1.25 }); } }
      if (i === 3) { for (let k = 0; k < 3; k++) { const a = mp(k, 3), b = mp(k + 1, 0); arrow(s, a.x + a.w, a.y + 0.11, b.x, b.y + 0.11, { color: col, width: 1.25 }); } for (let cc = 1; cc < 4; cc++) for (let rr = 0; rr < rows; rr++) { const p = mp(cc, rr); rect(s, p.x, p.y, p.w, p.h, { fill: P.purpleL, line: P.cellLine, lineW: 0.5 }); } for (let k = 0; k < 3; k++) { const a = mp(k, 3), b = mp(k + 1, 0); arrow(s, a.x + a.w, a.y + 0.11, b.x, b.y + 0.11, { color: col, width: 1.25 }); } }
      if (i === 4) { for (let cc = 0; cc < 3; cc++) { const a = mp(cc, 1), b = mp(cc + 1, 1); arrow(s, a.x + a.w, a.y + 0.11, b.x, b.y + 0.11, { color: col, width: 1.5 }); } }
      T(s, t, { x: x + 0.18, y: y + 1.65, w: cw - 0.36, h: 0.75, fontSize: 16.5, bold: true, valign: "top" });
      T(s, ex, { x: x + 0.18, y: y + 2.45, w: cw - 0.36, h: 0.8, fontSize: 13.5, color: P.muted });
      rect(s, x + 0.15, y + 3.45, cw - 0.3, 0.85, { fill: v === "red" ? P.redL : v === "green" ? P.greenL : P.amberL, radius: 0.1 });
      T(s, vt, { x: x + 0.25, y: y + 3.45, w: cw - 0.5, h: 0.85, fontSize: 13.5, bold: true, color: v === "red" ? P.red : v === "green" ? P.greenD : "9A5B00", valign: "middle" });
    });
    source(s, "Schematics simplified from the paper's Figs. 5–7. Why looping fails: each loop adds depth, but the state still has to climb within each pass.", 6.45);
    next(s, "careful — a recurrent-looking model can still fail");
    s.addNotes("The paper walks through ways to add recurrence; here are five, simplified from its figures. One: loop the layers — looped or universal transformers. Popular and useful, but it does not escape the limit: the state still climbs within each pass. Two: process chunk by chunk and pass a state from the top of one chunk to the bottom of the next — recurrent memory transformers. Three: send deep activations back to shallow layers at every token — feedback transformer, the authors' own Recirculation. Four: latent thought — several internal steps per input token, like COCONUT; some can track state, some can't. Five: pass state sideways within a layer, like Mamba, DeltaNet, RWKV-7. Whether that works depends on the update rule — which is the next slide.");
  }

  // ===================== 13. ILLUSION OF STATE =====================
  {
    const s = content("Recurrence", "Warning: recurring is not enough — the “illusion of state”", "recurrence");
    T(s, [
      { text: "Linear state-space models like Mamba recur over tokens, yet are provably (under standard complexity assumptions) ", options: {} },
      { text: "no more expressive than transformers", options: { bold: true, color: P.red } },
      { text: " (Merrill et al. 2025).", options: {} },
    ], { x: M, y: 1.8, w: W - 2 * M, h: 0.75, fontSize: 19 });
    // cups litmus
    rect(s, M, 2.75, 5.6, 2.3, { fill: P.panel, radius: 0.12 });
    T(s, "The litmus test: 5 cups, a long list of swaps", { x: M + 0.25, y: 2.85, w: 5.2, h: 0.4, fontSize: 16, bold: true });
    for (let k = 0; k < 5; k++) {
      const x = M + 0.55 + k * 0.95;
      s.addImage({ data: I.glass, x, y: 3.4, w: 0.55, h: 0.6 });
      T(s, "ABCDE"[k], { x, y: 4.0, w: 0.55, h: 0.3, fontSize: 14, bold: true, color: P.purple, align: "center" });
    }
    arrow(s, M + 0.82, 3.33, M + 2.72, 3.33, { color: P.amber, width: 2, begin: true });
    T(s, [{ text: "Which arrangement now? (120 possible; “S5” in theory papers)", options: { color: P.muted, breakLine: true } }, { text: "→ we use exactly this test later", options: { bold: true, color: P.greenD } }], { x: M + 0.25, y: 4.35, w: 5.2, h: 0.65, fontSize: 13.5 });
    // spectrum
    const sx = 6.65, sw = 6.05;
    T(s, "Power to track state", { x: sx, y: 2.78, w: sw, h: 0.4, fontSize: 16, bold: true });
    arrow(s, sx, 3.4, sx + sw, 3.4, { color: P.ink, width: 2.5 });
    const tiers = [
      [P.redL, P.red, "Transformer ≈ linear SSM (Mamba)", "can't solve the cup test for arbitrary lengths"],
      [P.amberL, "9A5B00", "DeltaNet (negative eigenvalues), RWKV-7, PaTH", "beyond transformers, still parallel-trainable"],
      [P.greenL, P.greenD, "Chain-of-thought, fully recurrent nets", "sequential — the most power, the most cost"],
    ];
    tiers.forEach(([f, c, a, b], i) => {
      const y = 3.65 + i * 0.95;
      rect(s, sx + i * 0.45, y, sw - i * 0.45, 0.82, { fill: f, radius: 0.1 });
      T(s, [{ text: a, options: { bold: true, color: c, breakLine: true } }, { text: b, options: { color: P.ink } }], { x: sx + i * 0.45 + 0.2, y, w: sw - i * 0.45 - 0.3, h: 0.82, fontSize: 14, valign: "middle" });
    });
    rect(s, M, 5.3, 5.6, 1.1, { fill: P.white, line: P.cellLine, radius: 0.12 });
    T(s, "Being recurrent is necessary, not sufficient: the update itself must be expressive.", { x: M + 0.2, y: 5.3, w: 5.2, h: 1.1, fontSize: 16, bold: true, valign: "middle" });
    next(s, "the paper puts all of this on one map");
    s.addNotes("A subtle but important point. Recurring over tokens is not the same as tracking state. Merrill and colleagues proved that linear state-space models like Mamba are no more expressive than transformers — 'the illusion of state'. The standard litmus test: five cups and a long sequence of swaps; after each swap, which of the 120 arrangements are we in? Mathematicians call this the S5 word problem. Transformers and linear SSMs can't solve it for arbitrary lengths. More expressive updates — DeltaNet with negative eigenvalues, RWKV-7, PaTH — go beyond transformers while staying parallel-trainable. Chain-of-thought and fully recurrent nets are the most powerful, and the most sequential. Remember the cups: it's exactly the test we use in our own experiments.");
  }

  // ===================== 14. TAXONOMY =====================
  {
    const s = content("Recurrence", "The paper's map: recurrence axis × tokens per step", "recurrence");
    const x0 = 2.75, y0 = 2.35, cw = 3.25, ch = 1.05, gap = 0.1;
    const heads = [">1  (several tokens per step)", "=1  (one step per token)", "<1  (several steps per token)"];
    const rowsL = [["Depth", "deep → shallow"], ["Step", "sideways, within a layer"], ["Depth + step", "both"]];
    const cells = [
      ["Looped / universal transformer, RINS", "Recirculation", ""],
      ["Block-recurrent transformer", "Linear attention, DeltaNet, Mamba, RWKV-7, PaTH", "DeltaProduct, FSRM"],
      ["Recurrent memory transformer, sentence gestalt", "Feedback transformer, T²MLR", "COCONUT, hierarchical reasoning model"],
    ];
    T(s, "Input tokens per recurrence step →", { x: x0, y: 1.75, w: 3 * cw + 2 * gap, h: 0.3, fontSize: 14, bold: true, color: P.muted, align: "center" });
    heads.forEach((h, j) => { rect(s, x0 + j * (cw + gap), 2.05 - 0.0, cw, 0.25, { fill: P.white }); T(s, h, { x: x0 + j * (cw + gap), y: 2.02, w: cw, h: 0.3, fontSize: 14, bold: true, align: "center" }); });
    rowsL.forEach(([a, b], i) => {
      const y = y0 + i * (ch + gap);
      rect(s, M, y, 2.05, ch, { fill: P.ink, radius: 0.08 });
      T(s, [{ text: a, options: { bold: true, breakLine: true } }, { text: b, options: { fontSize: 12, color: "C9CEE0" } }], { x: M + 0.15, y, w: 1.8, h: ch, fontSize: 17, color: P.white, valign: "middle" });
      cells[i].forEach((t, j) => {
        const x = x0 + j * (cw + gap);
        if (t) {
          rect(s, x, y, cw, ch, { fill: P.panel, radius: 0.08 });
          T(s, t, { x: x + 0.18, y, w: cw - 0.36, h: ch, fontSize: 14.5, valign: "middle" });
        } else {
          rect(s, x, y, cw, ch, { fill: P.amberL, line: P.amber, dash: "dash", lineW: 1.5, radius: 0.08 });
          T(s, "empty → open territory", { x, y, w: cw, h: ch, fontSize: 15, bold: true, color: "9A5B00", align: "center", valign: "middle" });
        }
      });
    });
    T(s, "Being recurrent in depth or step is necessary for state tracking — not sufficient. The empty cell and the near-empty depth row are the paper's invitation.", { x: M, y: 6.0, w: W - 2 * M, h: 0.6, fontSize: 15, italic: true, color: P.muted });
    next(s, "what the paper says we should build next");
    s.addNotes("The paper's main organizing contribution is this taxonomy. Rows: which axis recurs — depth, meaning deep-to-shallow; step, meaning sideways within a layer; or both. Columns: how many input tokens per recurrence step — several (chunks), exactly one, or less than one, meaning several internal steps per token. Each cell lists example architectures. Two take-aways: being recurrent is necessary but not sufficient, as we just saw; and some cells are empty or nearly empty — the paper explicitly flags them as open research territory. We'll come back to this map to place our own model.");
  }

  // ===================== 15. DIRECTIONS =====================
  {
    const s = content("Directions", "Five research directions the paper recommends", "directions");
    const d = [
      [I.rocketW, P.blue, "Stronger state-space models", "DeltaNet (negative eigenvalues), RWKV-7, PaTH — and hybrids with attention", "we try: recurrent + attention hybrid"],
      [I.bullseyeW, P.purple, "Better training objectives", "losses that steer a model toward a good state representation", "we try: a state loss (related)"],
      [I.cubesW, P.gray, "Coarse recurrence", "recur per sentence or chunk instead of per token — cheaper", ""],
      [I.linkW, P.gray, "Reuse layer alignment", "residual streams make layers “speak the same language” → easy deep → shallow links", ""],
      [I.boltW, P.green, "Train recurrence efficiently", "pretrain the parallel transformer first, add recurrence later; truncated backprop", "we try: retrofit into GPT-2"],
    ];
    d.forEach(([img, col, t, b, tag], i) => {
      const y = 1.8 + i * 0.95;
      circle(s, M + 0.38, y + 0.38, 0.33, col);
      s.addImage({ data: img, x: M + 0.2, y: y + 0.2, w: 0.36, h: 0.36 });
      T(s, [{ text: t, options: { bold: true, breakLine: true } }, { text: b, options: { color: P.muted, fontSize: 14.5 } }], { x: M + 0.95, y: y - 0.02, w: 7.6, h: 0.85, fontSize: 18, valign: "middle" });
      if (tag) chip(s, "→ " + tag, 9.45, y + 0.2, 3.28, P.greenL, P.greenD, { size: 13, h: 0.38 });
    });
    next(s, "our take on the paper");
    s.addNotes("The paper closes with five directions. One: stronger state-space models — DeltaNet variants, RWKV-7, PaTH — and notably, hybrids that mix such layers with attention beat either alone. Two: training objectives that steer models toward good state representations. Three: coarse recurrence, per sentence instead of per token, which is cheaper. Four: exploit the fact that layers share a representation space thanks to residual connections. Five: train recurrence efficiently — for example, pretrain the parallel transformer first and add recurrence later. The green tags mark the three directions our own experiment tests — we'll come back to them.");
  }

  // ===================== 16. OUR TAKE =====================
  {
    const s = content("Directions", "Our take: a sharp diagnosis — but no experiments", "directions");
    const colW = 5.85;
    rect(s, M, 1.8, colW, 3.55, { fill: P.greenL, radius: 0.14 });
    T(s, "Strengths", { x: M + 0.3, y: 1.95, w: 4, h: 0.45, fontSize: 21, bold: true, color: P.greenD });
    ["One simple picture (the grid) explains many failures", "A useful map that separates look-alike “recurrent” models", "Fair: explains why transformers still succeed"].forEach((t, i) => {
      s.addImage({ data: I.check, x: M + 0.3, y: 2.62 + i * 0.85, w: 0.34, h: 0.34 });
      T(s, t, { x: M + 0.8, y: 2.55 + i * 0.85, w: colW - 1.05, h: 0.75, fontSize: 17 });
    });
    const x2 = M + colW + 0.4;
    rect(s, x2, 1.8, colW, 3.55, { fill: P.amberL, radius: 0.14 });
    T(s, "Open questions", { x: x2 + 0.3, y: 1.95, w: 4, h: 0.45, fontSize: 21, bold: true, color: "9A5B00" });
    ["A position paper — no new experiments", "Which fix actually works, and at what cost?", "Retrofitting recurrence into a pretrained LLM: proposed, not tested"].forEach((t, i) => {
      s.addImage({ data: I.question, x: x2 + 0.3, y: 2.62 + i * 0.85, w: 0.34, h: 0.34 });
      T(s, t, { x: x2 + 0.8, y: 2.55 + i * 0.85, w: colW - 1.05, h: 0.75, fontSize: 17 });
    });
    rect(s, M, 5.6, W - 2 * M, 0.85, { fill: P.green, radius: 0.14 });
    s.addImage({ data: I.flask, x: M + 0.3, y: 5.81, w: 0.42, h: 0.42 });
    T(s, "So we built one of the proposed fixes and tested it → the World-State Transformer", { x: M + 0.95, y: 5.6, w: 10.9, h: 0.85, fontSize: 19, bold: true, color: P.white, valign: "middle" });
    next(s, "our extension");
    s.addNotes("Our assessment. Strengths: one simple picture explains a whole family of failures; the taxonomy cleanly separates models that look recurrent but behave very differently; and it's fair — it explains why transformers still work so well. Open questions: it's a position paper with no new experiments of its own. It doesn't tell us which fix actually works in practice, or at what cost — and while it proposes adding recurrence to an already-pretrained model, it doesn't test that for state tracking. So we picked one of the fixes and tested it. That's the second part of the talk.");
  }

  // ===================== 17. DIVIDER =====================
  {
    const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Our extension" });
    T(s, "OUR EXTENSION", { x: M, y: 1.35, w: 6, h: 0.35, fontSize: 14, bold: true, color: P.greenBright, charSpacing: 2 });
    s.addText("Give the transformer a world state", { placeholder: "title" });
    s.addText("What if the state lived at the bottom of the network — where every layer can see it, at every token?", { placeholder: "body" });
    const g = grid(s, { x: 8.9, y: 1.7, cols: 6, rows: 5, cw: 0.5, ch: 0.42, gx: 0.12, gy: 0.12, fill: P.navy2, line: "3A4170" });
    for (let c = 0; c < 6; c++) {
      const b = g.pos(c, 0), x = b.x, y = 1.7 + g.h + 0.35;
      rect(s, x, y, 0.5, 0.42, { fill: P.green, radius: 0.06 });
      if (c < 5) arrow(s, x + 0.5, y + 0.21, x + 0.62, y + 0.21, { color: P.greenBright, width: 1.5 });
      arrow(s, x + 0.25, y, x + 0.25, b.y + b.h + 0.02, { color: P.greenBright, width: 1.25 });
    }
    T(s, "state runs sideways, along the bottom", { x: 8.9, y: 1.7 + g.h + 0.95, w: 4, h: 0.35, fontSize: 13, italic: true, color: "AEB4CC" });
    s.addNotes("Now our extension. The paper's diagnosis is that the state climbs the stack and runs out of depth. Our idea is simple: what if the state never climbs at all? Keep it at the very bottom of the network, update it once per token with a small recurrent cell, and feed it into every token's input — so every layer at every token can see the current state.");
  }

  // ===================== 18. ARCHITECTURE =====================
  {
    const s = content("Our extension", "The World-State Transformer: a small recurrent state beside the stack", "idea");
    const cols = 6, rows = 4, cw = 0.72, ch = 0.42, gxx = 0.22, gyy = 0.1, gx = 1.25, gy = 1.85;
    const pos = (c, r) => ({ x: gx + c * (cw + gxx), y: gy + (rows - 1 - r) * (ch + gyy), w: cw, h: ch });
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const p = pos(c, r); rect(s, p.x, p.y, p.w, p.h, { fill: P.cell, line: P.cellLine, lineW: 0.75, radius: 0.04 }); }
    const gridBottom = gy + rows * (ch + gyy) - gyy;
    const laneY = gridBottom + 0.55, tokY = laneY + 1.05;
    for (let c = 0; c < cols; c++) {
      const p = pos(c, 0);
      rect(s, p.x, laneY, cw, 0.5, { fill: P.green, radius: 0.08 });
      T(s, `s${c + 1}`, { x: p.x, y: laneY, w: cw, h: 0.5, fontSize: 14, bold: true, color: P.white, align: "center", valign: "middle" });
      if (c < cols - 1) arrow(s, p.x + cw + 0.01, laneY + 0.25, p.x + cw + gxx - 0.01, laneY + 0.25, { color: P.greenD, width: 2 });
      arrow(s, p.x + cw / 2, laneY - 0.02, p.x + cw / 2, p.y + p.h + 0.03, { color: P.green, width: 2 });
      const my = (laneY + p.y + p.h) / 2;
      circle(s, p.x + cw / 2, my, 0.12, P.white, P.purple);
      T(s, "+", { x: p.x + cw / 2 - 0.12, y: my - 0.13, w: 0.24, h: 0.24, fontSize: 13, bold: true, color: P.purple, align: "center", valign: "middle" });
      chip(s, `x${c + 1}`, p.x + 0.08, tokY, cw - 0.16, P.purpleL, P.purple, { size: 12, h: 0.3 });
      arrow(s, p.x + cw / 2, tokY - 0.02, p.x + cw / 2, laneY + 0.52, { color: P.purple, width: 1.5 });
    }
    const gw = cols * (cw + gxx) - gxx;
    T(s, "transformer — unchanged", { x: gx + gw + 0.15, y: gy + 0.6, w: 1.6, h: 0.7, fontSize: 13, italic: true, color: P.muted });
    T(s, "world state (GRU)", { x: gx + gw + 0.15, y: laneY + 0.02, w: 1.6, h: 0.5, fontSize: 13, bold: true, color: P.greenD, valign: "middle" });
    T(s, "tokens", { x: gx + gw + 0.15, y: tokY, w: 1.6, h: 0.3, fontSize: 13, italic: true, color: P.purple });
    T(s, "+ token embedding eₜ", { x: gx + gw + 0.15, y: (laneY + gridBottom) / 2 - 0.17, w: 1.9, h: 0.34, fontSize: 12.5, bold: true, color: P.purple, valign: "middle" });
    // right: equations + bullets
    const rx = 8.3, rw = 4.45;
    rect(s, rx, 1.85, rw, 1.25, { fill: P.panel, radius: 0.12 });
    T(s, [
      { text: "s", options: { bold: true, color: P.greenD } }, { text: "t", options: { subscript: true, bold: true, color: P.greenD } },
      { text: " = GRU( s", options: {} }, { text: "t−1", options: { subscript: true } }, { text: " , x", options: {} }, { text: "t", options: { subscript: true } }, { text: " )", options: { breakLine: true } },
      { text: "h", options: {} }, { text: "t", options: { subscript: true } }, { text: " = e", options: {} }, { text: "t", options: { subscript: true } },
      { text: " + W · s", options: {} }, { text: "t", options: { subscript: true } },
    ], { x: rx + 0.25, y: 1.9, w: rw - 0.5, h: 1.15, fontSize: 21, valign: "middle", paraSpaceAfter: 4 });
    const pts = [
      ["The state moves sideways, never up", "one update per token, at the bottom"],
      ["Every layer, at every token, sees it", "it's added to each token's input"],
      ["Attention is untouched", "look-ups still work as before"],
    ];
    pts.forEach(([a, b], i) => {
      const y = 3.35 + i * 0.92;
      s.addImage({ data: I.check, x: rx, y: y + 0.05, w: 0.32, h: 0.32 });
      T(s, [{ text: a, options: { bold: true, breakLine: true } }, { text: b, options: { color: P.muted, fontSize: 14 } }], { x: rx + 0.45, y, w: rw - 0.45, h: 0.85, fontSize: 16.5 });
    });
    T(s, "A nonlinear GRU can represent a finite-state tracker like the cup test exactly — a diagonal linear SSM like Mamba can't.", { x: M, y: 6.25, w: W - 2 * M, h: 0.4, fontSize: 14, italic: true, color: P.muted });
    next(s, "how does this compare with the fixes we just saw?");
    s.addNotes("Here's the architecture. The transformer itself is unchanged. Next to it runs a small GRU — a classic gated recurrent cell. At each token it updates the state from the previous state and the token: s_t = GRU(s_{t-1}, x_t). The state is then projected and added to that token's embedding before layer 1: h_t = e_t + W s_t. Compare to the climbing picture: here the state moves sideways along the bottom and never climbs, and since it's in each token's input, every layer at every token can see it. Attention is untouched, so retrieval still works. One technical point: because the GRU is nonlinear, it can implement the cup-tracking automaton exactly — the thing linear SSMs provably can't do.");
  }

  // ===================== 19. FRAMING =====================
  {
    const s = content("Our extension", "How it compares — and where it sits on the paper's map", "idea");
    // comparison table
    const hdr = ["Approach", "Tracks state beyond depth?", "Cost", "On a pretrained model?"];
    const rows = [
      ["Chain-of-thought", "✓", "many extra tokens", "✓"],
      ["Looped transformer", "✗ (depth-limited)", "more layers to run", "✓"],
      ["Linear SSM (Mamba)", "✗ (illusion of state)", "cheap", "✗ new model"],
      ["DeltaNet(−) / RWKV-7", "✓ (beyond transformers)", "cheap, parallel", "✗ new model"],
      ["World-State (ours)", "✓ (nonlinear state)", "1 small sequential cell", "✓ tested on GPT-2"],
    ];
    const colW = [2.55, 2.35, 2.1, 1.95];
    const tx = M, ty = 1.85, rh = 0.62;
    const tableRows = [hdr, ...rows].map((r, i) => r.map((t, j) => ({
      text: t,
      options: {
        bold: i === 0 || j === 0 || i === rows.length,
        color: i === 0 ? P.white : i === rows.length ? P.greenD : (t.startsWith("✗") ? P.red : t.startsWith("✓") ? P.greenD : P.ink),
        fill: { color: i === 0 ? P.ink : i === rows.length ? P.greenL : (i % 2 ? P.white : P.panel) },
        fontSize: i === 0 ? 13 : 14, valign: "middle", margin: [0, 0.1, 0, 0.1],
      },
    })));
    s.addTable(tableRows, { x: tx, y: ty, w: colW.reduce((a, b) => a + b, 0), colW, rowH: rh, fontFace: "Calibri", border: { type: "solid", color: "E3E7EE", pt: 1 } });
    // mini taxonomy
    const mx = 10.1, my = 2.25, c = 0.78, g = 0.07;
    T(s, "On the map", { x: mx - 0.6, y: 1.8, w: 3.3, h: 0.35, fontSize: 15, bold: true, align: "center" });
    ["D", "S", "D+S"].forEach((r, i) => T(s, r, { x: mx - 0.6, y: my + i * (c * 0.75 + g), w: 0.55, h: c * 0.75, fontSize: 12, bold: true, color: P.muted, align: "center", valign: "middle" }));
    [">1", "=1", "<1"].forEach((h, j) => T(s, h, { x: mx + j * (c + g), y: my + 3 * (c * 0.75 + g), w: c, h: 0.3, fontSize: 12, bold: true, color: P.muted, align: "center" }));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const on = i === 1 && j === 1;
      rect(s, mx + j * (c + g), my + i * (c * 0.75 + g), c, c * 0.75, { fill: on ? P.green : (i === 0 && j === 2 ? P.amberL : P.panel), radius: 0.05 });
      if (on) T(s, "★ ours", { x: mx + j * (c + g), y: my + i * (c * 0.75 + g), w: c, h: c * 0.75, fontSize: 12, bold: true, color: P.white, align: "center", valign: "middle" });
    }
    T(s, "Step × 1 token per step — Mamba's cell, but with a nonlinear update, as a plug-in side-channel", { x: mx - 0.6, y: my + 3 * (c * 0.75 + g) + 0.35, w: 3.25, h: 0.95, fontSize: 13, color: P.muted, align: "center" });
    // directions chips
    T(s, "Touches three of the paper's directions (loosely):", { x: M, y: 5.75, w: 6, h: 0.35, fontSize: 15, bold: true });
    chip(s, "recurrent + attention hybrid (all tests)", M, 6.15, 3.6, P.greenL, P.greenD, { size: 13 });
    chip(s, "a state training objective (all tests)", M + 3.75, 6.15, 3.4, P.greenL, P.greenD, { size: 13 });
    chip(s, "recurrence added after pretraining (test 2)", M + 7.3, 6.15, 4.05, P.greenL, P.greenD, { size: 13 });
    next(s, "one catch — left alone, the model ignores the state");
    s.addNotes("How does this compare to the fixes from the paper? Chain-of-thought escapes the depth limit but costs many extra tokens. Looped transformers stay depth-limited. Linear SSMs like Mamba suffer the illusion of state. DeltaNet with negative eigenvalues and RWKV-7 are more powerful while staying parallel — but they are new architectures, you train them from scratch. Ours escapes the limit thanks to a nonlinear state; its cost is one small sequential cell; and it can be bolted onto an existing pretrained model — we tested that on GPT-2. On the paper's map it sits in the same cell as Mamba — step recurrence, one step per token — but with a nonlinear update and as a side channel next to attention. And it touches three of the paper's directions: a recurrent-plus-attention hybrid, a training objective for the state, and — in test 2 — adding recurrence after pretraining.");
  }

  // ===================== 20. THE CATCH =====================
  {
    const s = content("Our extension", "The catch: left alone, the model ignores the state", "idea");
    const pw = 5.85;
    const panel = (x, title, col, colL) => {
      rect(s, x, 1.8, pw, 4.55, { fill: P.white, line: P.cellLine, radius: 0.14, shadow: true });
      rect(s, x, 1.8, pw, 0.6, { fill: colL, radius: 0.14 });
      T(s, title, { x: x + 0.3, y: 1.8, w: pw - 0.6, h: 0.6, fontSize: 19, bold: true, color: col, valign: "middle" });
    };
    panel(M, "Naive training (everything at once)", P.red, P.redL);
    panel(M + pw + 0.43, "+ a state loss", P.greenD, P.greenL);
    const mini = (x0, good) => {
      const cw = 0.5, ch = 0.3, g = 0.12, y0 = 2.7;
      for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) rect(s, x0 + c * (cw + g), y0 + r * (ch + 0.08), cw, ch, { fill: P.cell, line: P.cellLine, lineW: 0.5, radius: 0.03 });
      const ly = y0 + 3 * (ch + 0.08) + 0.15;
      for (let c = 0; c < 4; c++) {
        rect(s, x0 + c * (cw + g), ly, cw, 0.32, { fill: good ? P.green : "B9C0CC", radius: 0.05 });
        if (c < 3) arrow(s, x0 + c * (cw + g) + cw, ly + 0.16, x0 + (c + 1) * (cw + g), ly + 0.16, { color: good ? P.greenD : P.soft, width: 1.25 });
      }
      if (!good) {
        arrow(s, x0 + 0.25, y0 + 2 * (ch + 0.08) + 0.15, x0 + 3 * (cw + g) + 0.25, y0 + 0.15, { color: P.blue, width: 3 });
        T(s, "attention shortcut", { x: x0 + 2.55, y: y0 + 0.25, w: 1.9, h: 0.35, fontSize: 13, bold: true, color: P.blue });
      } else {
        const hx = x0 + 3 * (cw + g) + 0.75;
        rect(s, hx, ly - 0.05, 0.95, 0.42, { fill: P.purpleL, line: P.purple, radius: 0.06 });
        T(s, "head", { x: hx, y: ly - 0.05, w: 0.95, h: 0.42, fontSize: 12, bold: true, color: P.purple, align: "center", valign: "middle" });
        arrow(s, x0 + 3 * (cw + g) + cw + 0.02, ly + 0.16, hx - 0.02, ly + 0.16, { color: P.purple, width: 1.5 });
        T(s, "predicts the state from sₜ alone", { x: hx - 0.05, y: ly - 0.8, w: 2.0, h: 0.7, fontSize: 12.5, bold: true, color: P.purple, valign: "bottom" });
      }
    };
    mini(M + 0.5, false);
    mini(M + pw + 0.93, true);
    T(s, "Attention solves the short training sequences first → the state is never needed → never learned.", { x: M + 0.3, y: 4.45, w: pw - 0.6, h: 0.9, fontSize: 15.5 });
    T(s, "A tiny head must read the answer from the state alone → the state's code is forced to be exact (left alone, even a GRU by itself drifts: 0.54). Used only in training.", { x: M + pw + 0.73, y: 4.45, w: pw - 0.6, h: 1.05, fontSize: 14.5 });
    chip(s, "cups at 8–16× training length:  0.01", M + 0.3, 5.6, pw - 0.6, P.redL, P.red, { size: 15, h: 0.5 });
    chip(s, "+ short warm-up: 1.00   (state loss alone: 0.92)", M + pw + 0.73, 5.6, pw - 0.6, P.greenL, P.greenD, { size: 15, h: 0.5 });
    source(s, "Warm-up = let the state learn first: attention off for the first 10% of training (or GPT-2 frozen at first). A wider state (256) also works on the synthetic task.", 6.45);
    next(s, "test 1 — tracking cups far beyond the training length");
    s.addNotes("There's a catch, and finding it was our most interesting result. If you simply train everything together, the model ignores the state. Attention can solve the short training sequences by itself, so there's no pressure to learn the state, and the result at long lengths is chance. The fix: a state loss. A tiny linear head has to predict the true state — for example the cup arrangement — from the GRU state alone. That forces the state to be exact. The head is only used during training. It also helps to let the state learn first, for example by switching attention off for the first 10% of training. With the state loss alone, long-range accuracy goes from 0.01 to 0.92; with the short warm-up, to 1.00. To be fair: on this synthetic task, simply making the GRU state wider also works — but the state loss is what carried over to GPT-2 and the language model.");
  }

  // ===================== 21. RESULT 1 =====================
  {
    const s = content("Our results", "Test 1: trained on 32 swaps, the hybrid tracks the cups perfectly", "results");
    rect(s, M, 1.8, 3.9, 4.55, { fill: P.panel, radius: 0.14 });
    T(s, "The cup task (S5)", { x: M + 0.25, y: 1.95, w: 3.4, h: 0.4, fontSize: 18, bold: true });
    T(s, [
      { text: "Each token swaps two of 5 cups", options: { bullet: true, breakLine: true } },
      { text: "After every token: predict the full arrangement (120 options)", options: { bullet: true, breakLine: true } },
      { text: "Train on length 32", options: { bullet: true, breakLine: true } },
      { text: "Test up to length 2048", options: { bullet: true, breakLine: true } },
      { text: "Small models: d = 128; transformers with 2, 4, 8 layers", options: { bullet: true } },
    ], { x: M + 0.25, y: 2.45, w: 3.45, h: 2.6, fontSize: 15.5, paraSpaceAfter: 8 });
    rect(s, M + 0.25, 5.1, 3.4, 1.05, { fill: P.white, radius: 0.08 });
    T(s, [
      { text: "A B C D E", options: { breakLine: true } },
      { text: "swap 1 3 → C B A D E", options: { breakLine: true } },
      { text: "swap 2 5 → C E A D B", options: {} },
    ], { x: M + 0.4, y: 5.13, w: 3.15, h: 1.0, fontSize: 13, fontFace: "Courier New", color: P.ink, valign: "middle" });
    const cats = ["1–32 (train)", "33–64", "65–128", "129–256", "257–512"];
    const data = [
      { name: "Transformer, 8 layers", labels: cats, values: [0.997, 0.361, 0.008, 0.008, 0.009] },
      { name: "Hybrid, no state loss", labels: cats, values: [1.0, 0.448, 0.058, 0.015, 0.010] },
      { name: "Hybrid + state loss", labels: cats, values: [1.0, 1.0, 1.0, 1.0, 1.0] },
    ];
    s.addChart(pres.charts.LINE, data, {
      x: 4.75, y: 1.75, w: 8.0, h: 4.35,
      chartColors: [P.gray, P.amber, P.green], lineSize: 3.5, lineDataSymbol: "circle", lineDataSymbolSize: 9,
      valAxisMinVal: 0, valAxisMaxVal: 1, valAxisMajorUnit: 0.25, valAxisLabelFormatCode: "0.00",
      catAxisLabelFontSize: 13, valAxisLabelFontSize: 13, catAxisLabelColor: P.muted, valAxisLabelColor: P.muted,
      catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", legendFontFace: "+mn-lt",
      valGridLine: { color: "E3E7EE", size: 0.75 }, catGridLine: { style: "none" },
      showLegend: true, legendPos: "b", legendFontSize: 14, legendColor: P.ink,
      showValAxisTitle: true, valAxisTitle: "accuracy", valAxisTitleFontSize: 13, valAxisTitleColor: P.muted, valAxisTitleFontFace: "+mn-lt",
      showCatAxisTitle: true, catAxisTitle: "position in the sequence", catAxisTitleFontSize: 13, catAxisTitleColor: P.muted, catAxisTitleFontFace: "+mn-lt",
    });
    rect(s, 8.75, 3.0, 3.75, 0.85, { fill: P.green, radius: 0.12 });
    T(s, [{ text: "Still 1.000 at 1025–2048", options: { bold: true, breakLine: true } }, { text: "64× the training length (beyond this chart)", options: { fontSize: 13 } }], { x: 8.9, y: 3.0, w: 3.5, h: 0.85, fontSize: 16, color: P.white, valign: "middle" });
    T(s, "Hybrid + state loss = best recipe (with warm-up). Chance = 0.008; mean of 3–6 seeds. Inside the training length transformers need depth: 2 layers 0.33 · 4 layers 0.88 · 8 layers 1.00 — the paper's depth budget.", { x: 4.75, y: 6.15, w: 8.0, h: 0.6, fontSize: 12.5, italic: true, color: P.muted });
    next(s, "test 2 — can we add this to a pretrained model?");
    s.addNotes("Test one, the synthetic cup task. Each token swaps two of five cups; after every token the model must output the full arrangement — 120 options. We train on length 32 and test up to 2048. The gray line is an 8-layer transformer: perfect inside the training length, then it falls to chance. The amber line is our hybrid trained naively: also collapses. The green line is the hybrid with the state loss: 1.000 at every position — and still 1.000 out to 2048, 64 times the training length. Small detail that directly confirms the paper: inside the training length, a 2-layer transformer gets only 0.33, 4 layers 0.88, 8 layers 1.00 — depth really is the budget.");
  }

  // ===================== 22. RESULT 2 =====================
  {
    const s = content("Our results", "Test 2: bolted onto GPT-2, the state solves 128-swap puzzles", "results");
    const cats = ["8", "16", "32", "64", "128"];
    const data = [
      { name: "Fine-tuned GPT-2, 3× more steps (control)", labels: cats, values: [1.0, 0.95, 0.009, 0.007, 0.001] },
      { name: "GPT-2 + world state", labels: cats, values: [1.0, 1.0, 1.0, 1.0, 1.0] },
    ];
    s.addChart(pres.charts.LINE, data, {
      x: M - 0.1, y: 1.75, w: 6.9, h: 4.25,
      chartColors: [P.gray, P.green], lineSize: 3.5, lineDataSymbol: "circle", lineDataSymbolSize: 9,
      valAxisMinVal: 0, valAxisMaxVal: 1, valAxisMajorUnit: 0.25, valAxisLabelFormatCode: "0.00",
      catAxisLabelFontSize: 13, valAxisLabelFontSize: 13, catAxisLabelColor: P.muted, valAxisLabelColor: P.muted,
      catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", legendFontFace: "+mn-lt",
      valGridLine: { color: "E3E7EE", size: 0.75 }, catGridLine: { style: "none" },
      showLegend: true, legendPos: "b", legendFontSize: 14, legendColor: P.ink,
      showValAxisTitle: true, valAxisTitle: "exact match (all 5 cups right)", valAxisTitleFontSize: 13, valAxisTitleColor: P.muted, valAxisTitleFontFace: "+mn-lt",
      showCatAxisTitle: true, catAxisTitle: "number of swaps in the puzzle (trained on 1–16)", catAxisTitleFontSize: 13, catAxisTitleColor: P.muted, catAxisTitleFontFace: "+mn-lt",
    });
    // example
    const rx = 7.45, rw = 5.25;
    rect(s, rx, 1.8, rw, 0.85, { fill: P.panel, radius: 0.1 });
    T(s, "Cups: A B C D E. swap 1 3. swap 2 5. …  Answer: C E A D B", { x: rx + 0.2, y: 1.8, w: rw - 0.4, h: 0.85, fontSize: 14.5, fontFace: "Courier New", valign: "middle" });
    const tiles = [
      ["1.000", "exact match at 128 swaps", P.green],
      ["0.001", "fine-tuned GPT-2 at 128 swaps", P.gray],
      ["18.4", "WikiText ppl (controls: 19.6–23.3)", P.green],
      ["0.01", "state zeroed out (16 swaps)", P.red],
    ];
    tiles.forEach(([v, l, col], i) => {
      const x = rx + (i % 2) * (rw / 2 + 0.05), y = 2.9 + Math.floor(i / 2) * 1.5, w = rw / 2 - 0.05;
      rect(s, x, y, w, 1.35, { fill: P.white, line: P.cellLine, radius: 0.12 });
      T(s, v, { x: x + 0.15, y: y + 0.1, w: w - 0.3, h: 0.7, fontSize: 32, bold: true, color: col });
      T(s, l, { x: x + 0.15, y: y + 0.8, w: w - 0.3, h: 0.5, fontSize: 12.5, color: P.muted });
    });
    T(s, "GPT-2 small (124M) + GRU. W starts at zero, so at step 0 the model is exactly GPT-2. Best variant shown (2 seeds); a jointly trained variant reaches 0.99 at 128.", { x: M, y: 6.1, w: W - 2 * M, h: 0.55, fontSize: 12.5, italic: true, color: P.muted });
    next(s, "test 3 — one model for language and state together");
    s.addNotes("Test two answers the paper's fifth direction: can we add recurrence to an already pretrained model? We took GPT-2 small, added the GRU state with the projection initialized at zero — so at step zero it's exactly GPT-2 — and fine-tuned on a mix of WikiText and cup puzzles written in plain English, with 1 to 16 swaps. The control is plain GPT-2 fine-tuned on the same mix — even trained three times longer, it learns the training range and then collapses: 0.001 at 128 swaps. Our model gets 1.000 at 128 swaps. General language ability is kept: WikiText perplexity 18.4, better than the fine-tuned controls. And if we zero the state at test time, accuracy drops to 0.01 — the state really does the work.");
  }

  // ===================== 23. RESULT 3 (manual scatter) =====================
  {
    const s = content("Our results", "Test 3: language + cups together — only the hybrid tracks state", "results");
    const px0 = 1.3, px1 = 7.7, py0 = 5.6, py1 = 2.35;
    const xmin = 3.6, xmax = 4.8;
    const X = (v) => px0 + ((v - xmin) / (xmax - xmin)) * (px1 - px0);
    const Y = (v) => py0 - v * (py0 - py1);
    [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
      arrow(s, px0, Y(v), px1, Y(v), { color: "E3E7EE", width: 0.75, head: false });
      T(s, v.toFixed(2), { x: px0 - 0.62, y: Y(v) - 0.15, w: 0.52, h: 0.3, fontSize: 12, color: P.muted, align: "right" });
    });
    [3.6, 3.8, 4.0, 4.2, 4.4, 4.6, 4.8].forEach((v) => T(s, v.toFixed(1), { x: X(v) - 0.3, y: py0 + 0.08, w: 0.6, h: 0.3, fontSize: 12, color: P.muted, align: "center" }));
    arrow(s, px0, py0, px1, py0, { color: P.soft, width: 1, head: false });
    T(s, "language-model perplexity on TinyStories  (← better)", { x: px0, y: py0 + 0.38, w: px1 - px0, h: 0.3, fontSize: 13, color: P.muted, align: "center" });
    T(s, "↑ cup accuracy far beyond the training length (8–16×)", { x: px0 - 0.62, y: 1.75, w: 6, h: 0.3, fontSize: 13, color: P.muted });
    const tf = [[4.756, 0.009], [4.212, 0.008], [3.868, 0.008], [3.768, 0.008], [3.715, 0.008]];
    const hyb = [[4.629, 0.009], [4.041, 0.008], [3.819, 0.008]];
    const ours = [[3.787, 0.863], [3.720, 0.999], [3.703, 1.0]];
    // same-perplexity marker
    arrow(s, X(3.716), Y(0.03), X(3.716), Y(0.97), { color: P.red, width: 1.5, dash: "dash", begin: true });
    T(s, [{ text: "≈ same perplexity:", options: { bold: true, breakLine: true } }, { text: "1.00 vs 0.008" }], { x: X(3.716) + 0.15, y: Y(0.55) - 0.3, w: 1.9, h: 0.6, fontSize: 13, color: P.red });
    for (let k = 0; k < tf.length - 1; k++) arrow(s, X(tf[k][0]), Y(tf[k][1]), X(tf[k + 1][0]), Y(tf[k + 1][1]), { color: P.gray, width: 1.5, head: false });
    tf.forEach(([a, b]) => circle(s, X(a), Y(b), 0.1, P.gray));
    hyb.forEach(([a, b]) => circle(s, X(a), Y(b), 0.13, P.white, P.amber));
    ours.forEach(([a, b]) => circle(s, X(a), Y(b), 0.12, P.green));
    T(s, "Hybrid + state loss", { x: X(3.83), y: Y(0.97) - 0.05, w: 2.4, h: 0.35, fontSize: 14, bold: true, color: P.greenD });
    // legend
    const lx = X(4.25), ly = Y(0.62);
    rect(s, lx - 0.15, ly - 0.12, 3.4, 1.2, { fill: P.white, line: P.cellLine, radius: 0.08 });
    [[P.green, null, "Hybrid + state loss"], [P.white, P.amber, "Hybrid, no state loss"], [P.gray, null, "Transformer (one dot per cup-loss weight)"]].forEach(([f, l, t], k) => {
      circle(s, lx + 0.1, ly + 0.15 + k * 0.33, 0.08, f, l);
      T(s, t, { x: lx + 0.3, y: ly + k * 0.33, w: 2.9, h: 0.3, fontSize: 11.5, color: P.ink, valign: "middle" });
    });
    // takeaways
    const rx = 8.35, rw = 4.4;
    const tk = [
      [P.green, "At the same perplexity (≈3.7), only the hybrid tracks the cups", "0.99–1.00 here, 0.994 even at 64× length"],
      [P.gray, "Re-weighting the transformer's cup loss only trades perplexity", "never beyond length 32 — at ×0.03 it stops fitting length 32 too"],
      [P.blue, "Almost no perplexity cost", "vs a language-only transformer: 3.70–3.72 vs 3.69"],
    ];
    tk.forEach(([c, a, b], i) => {
      const y = 1.9 + i * 1.35;
      circle(s, rx + 0.15, y + 0.2, 0.12, c);
      T(s, [{ text: a, options: { bold: true, breakLine: true } }, { text: b, options: { color: P.muted, fontSize: 14 } }], { x: rx + 0.45, y, w: rw - 0.45, h: 1.25, fontSize: 16.5 });
    });
    T(s, "Trained from scratch: d = 384, 6 layers, TinyStories + cups (length 32), 2–4 seeds per point. Green: state-loss weight ×1, ×3, ×10 (selected variants).", { x: M, y: 6.3, w: W - 2 * M, h: 0.4, fontSize: 12.5, italic: true, color: P.muted });
    next(s, "is “1.000” too good to be true?");
    s.addNotes("Test three is the most demanding: one model, trained from scratch, learning language and the cup task at the same time. The x-axis is language-model perplexity, lower is better; the y-axis is cup accuracy far beyond the training length. Gray: transformers, each dot with a different weight on the cup loss — changing the weight only slides them left or right, trading perplexity; they never leave the floor. Amber: the hybrid without the state loss — same story. Green: the hybrid with the state loss — top left, near-perfect tracking at the same perplexity as the best transformers, and 0.994 even at 64 times the training length. Cost on language: 3.70 to 3.72, versus 3.69 for a transformer trained on language alone — essentially a tie. And without the cup task, the bare hybrid is on par with the transformer: 3.64 versus 3.69.");
  }

  // ===================== 24. TRUST =====================
  {
    const s = content("Our results", "Is “1.000” too good to be true? Checks and limits", "results");
    const colW = 5.85;
    T(s, "Checks", { x: M, y: 1.8, w: colW, h: 0.45, fontSize: 21, bold: true, color: P.greenD });
    const checks = [
      ["Remove the state → chance (0.01)", "the state does the work"],
      ["Same test, other models at chance", "fresh random sequences, 120 classes — nothing to memorize"],
      ["Representable in theory", "the cup task is a finite-state machine a recurrent net can run exactly — but in practice the state drifts unless trained directly (GRU alone: 0.54)"],
      ["Controls fail", "loss re-weighting, 3× longer fine-tuning, 2–6 seeds — no length generalization without the state loss (exception: a wider state, synthetic task only)"],
    ];
    checks.forEach(([a, b], i) => {
      const y = 2.35 + i * 1.0;
      s.addImage({ data: I.check, x: M, y: y + 0.04, w: 0.32, h: 0.32 });
      T(s, [{ text: a, options: { bold: true, breakLine: true } }, { text: b, options: { color: P.muted, fontSize: 13.5 } }], { x: M + 0.45, y, w: colW - 0.45, h: 0.95, fontSize: 16 });
    });
    const x2 = M + colW + 0.4;
    rect(s, x2, 1.8, colW, 4.6, { fill: P.amberL, radius: 0.14 });
    T(s, "Limits", { x: x2 + 0.3, y: 1.9, w: colW, h: 0.45, fontSize: 21, bold: true, color: "9A5B00" });
    const lim = [
      ["The state loss needs labels for the state", "here, the task's own labels — no extra information, but a real LM has none"],
      ["Small scale", "≤ 124M parameters, synthetic state"],
      ["Perplexity is a tie, not a win", "3.70–3.72 vs 3.69 for a language-only transformer"],
      ["The GRU is sequential", "training is slower than pure attention"],
    ];
    lim.forEach(([a, b], i) => {
      const y = 2.5 + i * 0.95;
      s.addImage({ data: I.warn, x: x2 + 0.3, y: y + 0.04, w: 0.32, h: 0.32 });
      T(s, [{ text: a, options: { bold: true, breakLine: !!b } }, ...(b ? [{ text: b, options: { color: P.muted, fontSize: 13.5 } }] : [])], { x: x2 + 0.75, y, w: colW - 1.0, h: 0.9, fontSize: 16 });
    });
    next(s, "takeaways");
    s.addNotes("A perfect score should make us suspicious, so here's what we checked. One: zero the state at test time and accuracy drops to chance — so the state is doing the work. Two: the same evaluation gives chance for every transformer — the test is hard, with fresh random sequences and 120 classes, nothing to memorize. Three: it's representable — the cup task is a finite-state machine that a recurrent network can implement exactly; in practice, though, the GRU's code drifts unless it is trained directly. Four: controls — loss re-weighting, three times longer fine-tuning, multiple seeds — never give length generalization without the state loss; the one exception is that a wider state also works on the synthetic task. The limits: the state loss needs labels for the state, which a real language model doesn't have; our scale is small; the perplexity result is a tie, not a win; and the GRU is sequential, so training is slower.");
  }

  // ===================== 25. TAKEAWAYS =====================
  {
    const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Wrap-up" });
    T(s, "Takeaways", { x: M, y: 0.6, w: 8, h: 0.8, fontSize: 38, bold: true, color: P.white });
    const rows = [
      ["The paper", "Transformers pass information only upward, so a running state climbs the stack and runs out of depth. Chain-of-thought patches it; real recurrence fixes it — if the update is expressive enough.", "AEB4CC"],
      ["Our extension", "A small recurrent world state at the bottom + a loss that trains it directly → near-perfect state tracking at 64× the training length (synthetic task and a from-scratch LM) and 8× inside GPT-2, at almost no perplexity cost.", P.greenBright],
      ["Next", "State objectives that need no labels · larger scale · head-to-head with DeltaNet and RWKV-7.", "F5C46B"],
    ];
    rows.forEach(([a, b, col], i) => {
      const y = 1.7 + i * 1.45;
      T(s, a, { x: M, y, w: 2.4, h: 1.2, fontSize: 20, bold: true, color: col });
      T(s, b, { x: M + 2.5, y, w: 9.6, h: 1.25, fontSize: 18, color: P.white });
    });
    T(s, "Thank you — questions?", { x: M, y: 6.25, w: 8, h: 0.6, fontSize: 26, bold: true, color: P.greenBright });
    s.addNotes("To wrap up. The paper: transformers only pass information upward, so a running state climbs the stack and runs out of depth; chain-of-thought patches this, and real recurrence fixes it — provided the update rule is expressive. Our extension: put a small recurrent state at the bottom of the network and train it directly, and you get near-perfect state tracking at 64 times the training length on the synthetic task and inside a language model trained from scratch, and at 8 times the training length inside a pretrained GPT-2 — at almost no cost in perplexity. The obvious next steps: state objectives that don't need labels, larger scale, and a head-to-head comparison with DeltaNet and RWKV-7. Thank you — happy to take questions.");
  }

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})().catch((e) => { console.error(e); process.exit(1); });
