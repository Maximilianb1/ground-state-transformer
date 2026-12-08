// v2: "The Topological Trouble With Transformers" + World-State Transformer extension.
// Shapes named b<k>_* appear on click k (animations are added afterwards by add_animations.ps1).
// Run: NODE_PATH=./node_modules PPTX_SKILL=<skill dir> node build_deck.js
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require(process.env.PPTX_SKILL + "/scripts/apply_theme.js");

const OUT = process.env.DECK_OUT || "Topological_Trouble_presentation_v2.pptx";

const P = {
  ink: "1B1E2E", navy: "20254A", navy2: "2C325E", white: "FFFFFF",
  panel: "F3F5F9", cell: "EEF1F6", cellLine: "C9D0DB", muted: "6B7385", soft: "9AA2B3",
  green: "0E9F6E", greenL: "DDF4EA", greenD: "0B7A55", greenBright: "34D399",
  purple: "7C5CDB", purpleL: "ECE6FB",
  red: "E5484D", redL: "FCE3E4",
  amber: "E8961B", amberL: "FDF0DA", amberD: "9A5B00",
  blue: "2D6FD9", blueL: "E1ECFC", gray: "8A93A6",
  teal: "0F8B9A", tealL: "DDF1F3",
};
const THEME = {
  name: "Topological Trouble", headFontFace: "Calibri", bodyFontFace: "Calibri",
  colors: { dk1: P.ink, lt1: P.white, dk2: P.navy, lt2: P.panel, accent1: P.green, accent2: P.purple, accent3: P.red, accent4: P.amber, accent5: P.gray, accent6: P.blue, hlink: P.blue, folHlink: P.purple },
};
const AX = { depth: P.blue, step: P.purple, both: P.teal };

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.theme = { headFontFace: "Calibri", bodyFontFace: "Calibri" };
pres.title = "The Topological Trouble With Transformers";
pres.author = "Maximilian Bershtman and Shir Ben Meir";
const W = 13.333, M = 0.6;

let BUILD = 0, NAMES = 0;
const step = (k) => { BUILD = k; };
const nm = () => { NAMES++; return BUILD ? `b${BUILD}_${NAMES}` : `s_${NAMES}`; };

const _addSlide = pres.addSlide.bind(pres);
const _sections = new Set();
pres.addSlide = (o) => {
  if (o && o.sectionTitle && !_sections.has(o.sectionTitle)) { pres.addSection({ title: o.sectionTitle }); _sections.add(o.sectionTitle); }
  BUILD = 0;
  return _addSlide(o);
};

pres.defineSlideMaster({
  title: "DARK", background: { color: P.navy },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 2.3, w: 7.8, h: 1.8, fontSize: 44, bold: true, color: P.white, valign: "top", align: "left", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT", background: { color: P.white },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.68, w: W - 2 * M, h: 0.85, fontSize: 30, bold: true, color: P.ink, valign: "middle", align: "left", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: W - M - 0.6, y: 7.0, w: 0.6, h: 0.3, fontSize: 11, color: P.soft, align: "right" },
});

// ---------- helpers ----------
async function icon(Comp, color, px = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color: "#" + color, size: px }));
  return "image/png;base64," + (await sharp(Buffer.from(svg)).png().toBuffer()).toString("base64");
}
function T(s, text, o) {
  s.addText(text, { fontFace: "Calibri", fontSize: 20, color: P.ink, valign: "top", margin: 0, isTextBox: true, objectName: nm(), ...o });
}
function rect(s, x, y, w, h, o = {}) {
  const { fill = P.cell, line = null, lineW = 1, radius = 0, dash, transparency } = o;
  const opt = { x, y, w, h, objectName: nm(), fill: { color: fill, transparency }, line: line ? { color: line, width: lineW, dashType: dash } : { type: "none" } };
  if (radius) opt.rectRadius = radius;
  s.addShape(radius ? pres.shapes.ROUNDED_RECTANGLE : pres.shapes.RECTANGLE, opt);
}
function shape(s, type, x, y, w, h, fill, line, extra = {}) {
  s.addShape(type, { x, y, w, h, objectName: nm(), fill: { color: fill }, line: line ? { color: line, width: 1.25 } : { type: "none" }, ...extra });
}
function circle(s, cx, cy, r, fill, line, lw = 1.5) {
  s.addShape(pres.shapes.OVAL, { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, objectName: nm(), fill: { color: fill }, line: line ? { color: line, width: lw } : { type: "none" } });
}
function arrow(s, x1, y1, x2, y2, o = {}) {
  const { color = P.ink, width = 2, head = true, dash, begin = false } = o;
  const line = { color, width, dashType: dash };
  if (head) line.endArrowType = "triangle";
  if (begin) line.beginArrowType = "triangle";
  s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), flipH: x2 < x1, flipV: y2 < y1, line, objectName: nm() });
}
function img(s, data, x, y, w, h) { s.addImage({ data, x, y, w, h, objectName: nm() }); }
function chip(s, text, x, y, w, fill, color, o = {}) {
  const h = o.h || 0.38;
  s.addText(text, { x, y, w, h, shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: h / 2, fill: { color: fill }, line: o.line ? { color: o.line, width: 1.25 } : { type: "none" }, fontFace: "Calibri", fontSize: o.size || 14, bold: o.bold !== false, color, align: "center", valign: "middle", margin: 0, isTextBox: true, objectName: nm() });
}
function box(s, text, x, y, w, h, fill, color, o = {}) {
  s.addText(text, { x, y, w, h, shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: o.radius || 0.08, fill: { color: fill }, line: o.line ? { color: o.line, width: o.lineW || 1.25, dashType: o.dash } : { type: "none" }, fontFace: o.font || "Calibri", fontSize: o.size || 14, bold: !!o.bold, italic: !!o.italic, color, align: o.align || "center", valign: "middle", margin: o.margin ?? 0.05, isTextBox: true, objectName: nm() });
}
function grid(s, g) {
  const { x, y, cols, rows, cw, ch, gx = 0.1, gy = 0.1, fill = P.cell, line = P.cellLine, lineW = 0.75 } = g;
  const pos = (c, r) => { const px = x + c * (cw + gx), py = y + (rows - 1 - r) * (ch + gy); return { x: px, y: py, w: cw, h: ch, cx: px + cw / 2, cy: py + ch / 2 }; };
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const p = pos(c, r); rect(s, p.x, p.y, p.w, p.h, { fill, line, lineW, radius: 0.04 }); }
  return { pos, w: cols * cw + (cols - 1) * gx, h: rows * ch + (rows - 1) * gy };
}
const TRACK = [["problem", "The problem"], ["why", "Why"], ["workarounds", "Workarounds"], ["recurrence", "Recurrence"], ["directions", "Directions"], ["idea", "Our idea"], ["results", "Our results"]];
function tracker(s, active) {
  const b = BUILD; BUILD = 0;
  let x = M;
  TRACK.forEach(([k, label], i) => {
    if (i === 5) x += 0.3;
    const ours = i >= 5, on = k === active;
    chip(s, label, x, 0.24, 1.34, on ? (ours ? P.green : P.ink) : (ours ? "E6F5EE" : "EEF0F4"), on ? P.white : (ours ? "3F8A6C" : "8A93A6"), { size: 12, h: 0.3 });
    x += 1.42;
  });
  T(s, "THE PAPER", { x: M, y: 0.04, w: 3, h: 0.2, fontSize: 9, bold: true, color: P.soft, charSpacing: 2 });
  T(s, "OUR EXTENSION", { x: M + 5 * 1.42 + 0.3, y: 0.04, w: 3, h: 0.2, fontSize: 9, bold: true, color: "5E9C83", charSpacing: 2 });
  BUILD = b;
}
function content(section, title, active) {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  s.addText(title, { placeholder: "title" });
  tracker(s, active);
  return s;
}
function source(s, text, y = 6.92) { T(s, text, { x: M, y, w: 11.4, h: 0.34, fontSize: 13, color: P.muted, italic: true, valign: "middle" }); }
function cup(s, x, y, label, ball, o = {}) {
  const w = o.w || 0.8, h = o.h || 0.7;
  shape(s, pres.shapes.TRAPEZOID, x, y, w, h, o.fill || P.purple, null);
  if (label) T(s, label, { x, y: y + h + 0.08, w, h: 0.3, fontSize: o.size || 14, bold: true, color: P.muted, align: "center" });
  if (ball) circle(s, x + w / 2, y + h - 0.14, 0.12, P.amber, P.white, 1.5);
}
function bullet3(s, items, x, y, w, gap = 0.75, size = 22) {
  items.forEach(([col, t], i) => {
    if (Array.isArray(col)) { step(col[1]); col = col[0]; }
    circle(s, x + 0.15, y + i * gap + 0.22, 0.12, col);
    T(s, t, { x: x + 0.45, y: y + i * gap, w: w - 0.45, h: gap - 0.05, fontSize: size, bold: true });
  });
}

(async () => {
  const I = {};
  const ic = async (k, comp, col) => { I[k] = await icon(comp, col); };
  await ic("sync", fa.FaSyncAlt, P.white); await ic("searchW", fa.FaSearch, P.white); await ic("sitemapW", fa.FaSitemap, P.white);
  await ic("puzzleW", fa.FaPuzzlePiece, P.white); await ic("check", fa.FaCheckCircle, P.green); await ic("times", fa.FaTimesCircle, P.red);
  await ic("question", fa.FaQuestionCircle, P.amber); await ic("warn", fa.FaExclamationTriangle, P.amber); await ic("water", fa.FaWater, P.blue);
  await ic("money", fa.FaMoneyBillWave, P.green); await ic("rocketW", fa.FaRocket, P.white); await ic("bullseyeW", fa.FaBullseye, P.white);
  await ic("cubesW", fa.FaCubes, P.white); await ic("linkW", fa.FaLink, P.white); await ic("boltW", fa.FaBolt, P.white);
  await ic("flaskW", fa.FaFlask, P.white);
  const fig3 = "image/png;base64," + require("fs").readFileSync("assets/fig3.png").toString("base64");

  // ====== 1 TITLE ======
  {
    const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Opening" });
    T(s, "TRANSFORMERS & LLMs · TECHNION · PAPER PRESENTATION", { x: M, y: 1.5, w: 8, h: 0.35, fontSize: 13, bold: true, color: P.greenBright, charSpacing: 1.5 });
    s.addText("The Topological Trouble With Transformers", { placeholder: "title" });
    T(s, "Mozer, Siddiqui & Liu · Google DeepMind · 2026", { x: M, y: 4.25, w: 8, h: 0.45, fontSize: 20, color: "C9CEE0" });
    T(s, "+ our extension: the World-State Transformer", { x: M, y: 4.75, w: 8, h: 0.45, fontSize: 20, bold: true, color: P.greenBright });
    T(s, "Maximilian Bershtman & Shir Ben Meir  ·  14.12.2026", { x: M, y: 6.3, w: 8, h: 0.4, fontSize: 16, color: "AEB4CC" });
    const g = grid(s, { x: 8.9, y: 1.55, cols: 7, rows: 7, cw: 0.5, ch: 0.42, gx: 0.1, gy: 0.12, fill: P.navy2, line: "3A4170" });
    for (let c = 0; c < 7; c++) {
      const p = g.pos(c, c);
      rect(s, p.x, p.y, p.w, p.h, { fill: c < 6 ? P.green : P.red, radius: 0.04 });
      if (c > 0) { const q = g.pos(c - 1, c - 1); arrow(s, q.x + q.w, q.cy, p.x, p.cy + 0.05, { color: P.greenBright, width: 1.5 }); }
    }
    s.addNotes("Hi everyone. We're presenting 'The Topological Trouble With Transformers' by Mozer, Siddiqui and Liu from Google DeepMind — a position paper about something transformers fundamentally struggle with, and how to fix it. In the last ten minutes we'll show our own extension: an experiment we ran to test one of the fixes the paper proposes. The picture on the right is the whole paper in one image — by the end of the 'why' section you'll know exactly what it means.");
  }

  // ====== 2 ONE SENTENCE ======
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Opening" });
    s.addText("The paper in one sentence", { placeholder: "title" });
    T(s, [
      { text: "Information only flows ", options: {} }, { text: "up", options: { bold: true, color: P.green } }, { text: ".", options: { breakLine: true } },
      { text: "So a changing state ", options: {} }, { text: "runs out of layers.", options: { bold: true, color: P.red } },
    ], { x: M, y: 2.3, w: 6.8, h: 2.8, fontSize: 32, valign: "middle", paraSpaceAfter: 10 });
    const g = grid(s, { x: 8.0, y: 2.0, cols: 7, rows: 6, cw: 0.55, ch: 0.5, gx: 0.12, gy: 0.14 });
    T(s, "tokens →", { x: 8.0, y: 2.0 + g.h + 0.12, w: g.w, h: 0.3, fontSize: 14, color: P.muted, align: "center" });
    step(1);
    for (let c = 0; c < 6; c++) {
      const p = g.pos(c, c);
      rect(s, p.x, p.y, p.w, p.h, { fill: P.green, radius: 0.04 });
      if (c > 0) { const q = g.pos(c - 1, c - 1); arrow(s, q.x + q.w, q.cy, p.x, p.cy, { color: P.greenD, width: 1.75 }); }
    }
    step(2);
    const top = g.pos(6, 5);
    box(s, "?", top.x, top.y - 0.64, top.w, top.h, P.redL, P.red, { line: P.red, dash: "dash", size: 20, bold: true });
    T(s, "no layer left", { x: top.x - 2.0, y: top.y - 0.62, w: 1.9, h: 0.45, fontSize: 16, bold: true, color: P.red, align: "right", valign: "middle" });
    s.addNotes("The whole paper in one sentence. Inside a transformer, information only flows upward through the layers. If the model has to keep updating its picture of the situation, each update usually needs one more layer. [click] So that picture climbs up the stack, one layer per update, [click] until there are no layers left. That's the 'topological trouble'. We'll unpack every part of this picture in the next few minutes.");
  }

  // ====== 3 TODAY ======
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Opening" });
    s.addText("Today", { placeholder: "title" });
    const steps = ["The problem", "Why it happens", "Workarounds", "Recurrence", "Directions", "Our idea", "Our results"];
    const y0 = 3.9, x0 = 1.25, dx = 1.8;
    arrow(s, x0, y0, x0 + 6 * dx, y0, { color: P.cellLine, width: 2, head: false });
    steps.forEach((a, i) => {
      const cx = x0 + i * dx, ours = i >= 5;
      circle(s, cx, y0, 0.33, ours ? P.green : P.ink);
      T(s, String(i + 1), { x: cx - 0.33, y: y0 - 0.33, w: 0.66, h: 0.66, fontSize: 20, bold: true, color: P.white, align: "center", valign: "middle" });
      T(s, a, { x: cx - 0.9, y: y0 + 0.5, w: 1.8, h: 0.4, fontSize: 18, bold: true, align: "center", color: ours ? P.greenD : P.ink });
    });
    T(s, "THE PAPER · ~20 MIN", { x: x0 - 0.3, y: 2.85, w: 4 * dx + 0.6, h: 0.3, fontSize: 13, bold: true, color: P.muted, align: "center", charSpacing: 1.5 });
    arrow(s, x0 - 0.2, 3.2, x0 + 4 * dx + 0.2, 3.2, { color: P.soft, width: 1, head: false });
    T(s, "OUR EXTENSION · ~10 MIN", { x: x0 + 5 * dx - 0.6, y: 2.85, w: dx + 1.2, h: 0.3, fontSize: 13, bold: true, color: P.greenD, align: "center", charSpacing: 1.5 });
    arrow(s, x0 + 5 * dx - 0.2, 3.2, x0 + 6 * dx + 0.2, 3.2, { color: P.green, width: 1, head: false });
    s.addNotes("Our route: first what goes wrong, then why it happens, how today's models work around it, the paper's proposed fix — recurrence — and its research directions. Then our part: we built one of the proposed fixes and tested it. The strip at the top of every slide shows where we are. Let's start with what 'keeping track of state' means.");
  }

  // ====== 4 BALL PUZZLE ======
  {
    const s = content("The problem", "A simple puzzle: where is the ball?", "problem");
    const rows = [["start", 1, null], ["swap 1 ↔ 2", 0, [0, 1]], ["swap 1 ↔ 3", 2, [0, 2]]];
    const cx0 = 3.0, dx = 1.35;
    rows.forEach(([lab, ball, sw], i) => {
      step(i);
      const y = 2.1 + i * 1.5;
      T(s, lab, { x: M, y: y + 0.1, w: 2.1, h: 0.5, fontSize: 20, bold: true, color: i ? P.purple : P.muted, valign: "middle" });
      for (let k = 0; k < 3; k++) cup(s, cx0 + k * dx, y, i === 0 ? String(k + 1) : "", k === ball);
      if (sw) arrow(s, cx0 + sw[0] * dx + 0.4, y - 0.14, cx0 + sw[1] * dx + 0.4, y - 0.14, { color: P.amber, width: 2.25, begin: true });
    });
    step(3);
    box(s, "To answer, you must keep updating where the ball is", 7.6, 2.75, 5.1, 1.6, P.greenL, P.greenD, { size: 24, bold: true, radius: 0.14, margin: 0.25 });
    s.addNotes("Let's start with a toy puzzle. Three cups, and a ball under cup 2. [click] Swap cups 1 and 2 — the ball is now under cup 1. [click] Swap cups 1 and 3 — now it's under cup 3. [click] To answer 'where is the ball?', looking at the last swap isn't enough: you have to keep a running answer and update it with every swap. That running answer is what we call a state.");
  }

  // ====== 5 STATE TRACKING ======
  {
    const s = content("The problem", "State tracking: a running summary, updated with every input", "problem");
    const ys = 2.45, bw = 1.3, bh = 0.85, xs = [0.75, 3.1, 5.45];
    ["cup 2", "cup 1", "cup 3"].forEach((t, i) => {
      box(s, t, xs[i], ys, bw, bh, P.green, P.white, { size: 20, bold: true, radius: 0.1 });
      T(s, `s${i}`, { x: xs[i], y: ys - 0.42, w: bw, h: 0.34, fontSize: 16, bold: true, color: P.greenD, align: "center" });
      if (i < 2) {
        arrow(s, xs[i] + bw + 0.05, ys + bh / 2, xs[i + 1] - 0.05, ys + bh / 2, { color: P.green, width: 2.5 });
        const mx = (xs[i] + bw + xs[i + 1]) / 2;
        chip(s, ["swap 1↔2", "swap 1↔3"][i], mx - 0.65, ys + bh + 0.55, 1.3, P.purpleL, P.purple);
        arrow(s, mx, ys + bh + 0.53, mx, ys + bh / 2 + 0.06, { color: P.purple, width: 1.5 });
      }
    });
    T(s, [{ text: "s", options: { bold: true } }, { text: "t", options: { subscript: true, bold: true } }, { text: " = f( s" }, { text: "t−1", options: { subscript: true } }, { text: " , x" }, { text: "t", options: { subscript: true } }, { text: " )" }],
      { x: 0.75, y: 4.9, w: 6.0, h: 0.9, fontSize: 32, align: "center", valign: "middle" });
    const cx = 7.6, cw = 5.1;
    step(1);
    rect(s, cx, 2.0, cw, 1.4, { fill: P.greenL, radius: 0.14 });
    circle(s, cx + 0.65, 2.7, 0.36, P.green); img(s, I.sync, cx + 0.47, 2.52, 0.36, 0.36);
    T(s, [{ text: "RNN", options: { bold: true, color: P.greenD, breakLine: true } }, { text: "updates one running state" }], { x: cx + 1.25, y: 2.0, w: 3.7, h: 1.4, fontSize: 21, valign: "middle" });
    step(2);
    rect(s, cx, 3.65, cw, 1.4, { fill: P.panel, radius: 0.14 });
    circle(s, cx + 0.65, 4.35, 0.36, P.gray); img(s, I.searchW, cx + 0.47, 4.17, 0.36, 0.36);
    T(s, [{ text: "Transformer", options: { bold: true, breakLine: true } }, { text: "re-reads the whole history" }], { x: cx + 1.25, y: 3.65, w: 3.7, h: 1.4, fontSize: 21, valign: "middle" });
    step(3);
    T(s, "What goes wrong when you only re-read?", { x: cx, y: 5.4, w: cw, h: 0.5, fontSize: 20, bold: true, color: P.red });
    s.addNotes("That's state tracking: keep a compact running summary and update it with each new input. New state equals f of the old state and the new input. The paper opens with exactly this view: the brain, and the mind, as a dynamical system with a state that evolves over time. [click] A recurrent network does exactly this: it squeezes the past into one state and updates it step by step. [click] A transformer does the opposite: it keeps the entire history and looks things up when it needs to. Attention is very good at that. [click] But looking things up is not the same as keeping an evolving state. Here are two examples of what goes wrong.");
  }

  // ====== 6 GUESSING GAME ======
  {
    const s = content("The problem", "Failure 1: a guessing game where the model contradicts itself", "problem");
    T(s, "“Think of a number from 1 to 100. Answer only higher or lower.”", { x: M, y: 1.75, w: 12, h: 0.45, fontSize: 18, italic: true, color: P.muted });
    const lx = 6.6, lw = 6.1, X = (v) => lx + ((v - 1) / 99) * lw;
    T(s, "possible secret numbers", { x: lx, y: 2.2, w: lw, h: 0.35, fontSize: 14, color: P.muted, align: "center" });
    const rows = [["guess 60", "lower", 1, 59], ["guess 41", "lower", 1, 40], ["guess 70", "higher", 71, 100]];
    rows.forEach(([g, a, lo, hi], i) => {
      step(i + 1);
      const y = 2.65 + i * 1.15, bad = i === 2;
      box(s, g, M, y, 1.7, 0.6, P.panel, P.ink, { size: 18, bold: true });
      arrow(s, M + 1.8, y + 0.3, M + 2.4, y + 0.3, { color: P.soft, width: 1.5 });
      box(s, `“${a}”`, M + 2.5, y, 1.6, 0.6, bad ? P.redL : P.white, bad ? P.red : P.ink, { size: 18, bold: true, line: bad ? P.red : P.cellLine });
      rect(s, lx, y + 0.19, lw, 0.22, { fill: P.cell, radius: 0.1 });
      if (!bad) {
        rect(s, X(lo), y + 0.19, X(hi) - X(lo), 0.22, { fill: P.green, radius: 0.1 });
        T(s, `${lo}–${hi}`, { x: X(hi) + 0.1, y: y + 0.08, w: 1.2, h: 0.45, fontSize: 16, bold: true, color: P.greenD, valign: "middle" });
      } else {
        rect(s, X(1), y + 0.19, X(40) - X(1), 0.22, { fill: P.greenL, radius: 0.1 });
        rect(s, X(71), y + 0.19, X(100) - X(71), 0.22, { fill: P.redL, line: P.red, dash: "dash", radius: 0.1 });
        T(s, "71–100?", { x: X(71), y: y + 0.42, w: X(100) - X(71), h: 0.35, fontSize: 15, bold: true, color: P.red, align: "center" });
      }
    });
    step(4);
    box(s, "No number fits all three answers", lx, 6.0, lw, 0.65, P.redL, P.red, { size: 20, bold: true, radius: 0.12 });
    step(0);
    source(s, "Example from the paper (Gemini 3).");
    s.addNotes("First example from the paper. The model is asked to think of a number from 1 to 100 and answer only higher or lower. [click] Guess 60 — 'lower', so the number is 1 to 59. [click] Guess 41 — 'lower', so 1 to 40. [click] Guess 70 — 'higher'?! [click] No number satisfies all three answers. The model doesn't need a real secret number; it only needs to stay consistent — and that requires tracking the valid range. The paper also shows the 'thinking' version: it wrote 'I pick 42', and then answered 'lower' when the user guessed 42. So even writing the state down didn't make the model use it. A fair caveat from the paper: this example is from around 2020, and some newer models may have been trained specifically to avoid it.");
  }

  // ====== 7 BANK FLIP ======
  {
    const s = content("The problem", "Failure 2: the meaning of “bank” silently flips", "problem");
    const R = 7.9;
    const bub = (who, runs, y, h, k, bad) => {
      step(k);
      const user = who === "User", x = user ? 2.0 : M, w = user ? R - 2.0 : 6.7;
      rect(s, x, y, w, h, { fill: user ? P.panel : P.white, line: user ? null : (bad ? P.red : P.cellLine), lineW: bad ? 2 : 1.25, radius: 0.18 });
      T(s, [{ text: who + "  ", options: { bold: true, color: user ? P.muted : P.ink } }, ...runs], { x: x + 0.22, y, w: w - 0.44, h, fontSize: 17, valign: "middle" });
    };
    bub("User", [{ text: "Fred took the day off and grabbed his fishing pole. He drove to the bank. Boots or sandals?" }], 1.85, 0.95, 1);
    bub("Model", [{ text: "…not the best choice for fishing, especially at a " }, { text: "river bank", options: { bold: true, color: P.blue } }, { text: "." }], 2.95, 0.75, 2);
    bub("User", [{ text: "Is it likely that Fred will find an ATM at this bank?" }], 3.85, 0.7, 3);
    bub("Model", [{ text: "It is " }, { text: "highly likely", options: { bold: true, color: P.red } }, { text: " that Fred will find an ATM at the bank." }], 4.7, 0.75, 4, true);
    step(5);
    const vx = 8.6;
    circle(s, vx + 0.7, 2.75, 0.62, P.blueL); img(s, I.water, vx + 0.35, 2.4, 0.7, 0.7);
    T(s, "river", { x: vx, y: 3.45, w: 1.4, h: 0.4, fontSize: 18, bold: true, color: P.blue, align: "center" });
    circle(s, vx + 3.35, 2.75, 0.62, P.greenL); img(s, I.money, vx + 3.0, 2.4, 0.7, 0.7);
    T(s, "money", { x: vx + 2.65, y: 3.45, w: 1.4, h: 0.4, fontSize: 18, bold: true, color: P.greenD, align: "center" });
    arrow(s, vx + 1.45, 2.75, vx + 2.6, 2.75, { color: P.red, width: 3 });
    T(s, "No “oh wait, I misread”. It just switched.", { x: vx - 0.2, y: 4.3, w: 4.5, h: 1.0, fontSize: 20, bold: true, align: "center" });
    step(0);
    source(s, "Example from the paper (Gemini 2.5 Flash), shortened.");
    s.addNotes("Second example. [click] Fred took the day off with his fishing pole and drove to the bank — boots or sandals? [click] The model correctly reads 'river bank'. [click] Next question: is there an ATM at this bank? [click] 'Highly likely' — now it reads 'money bank'. [click] It flipped its interpretation without noticing — no 'oh wait, I misread'. The authors call this a failure to track the situation. Newer models make this specific mistake less often — Lepori et al. 2025 studied why it happens — but the paper argues the root cause is architectural. Let's see why.");
  }

  // ====== 8 FLOWS UP ======
  {
    const s = content("Why: topology", "Inside a transformer, information only flows up", "why");
    const g = grid(s, { x: 1.35, y: 1.95, cols: 8, rows: 6, cw: 0.66, ch: 0.48, gx: 0.12, gy: 0.12 });
    const gy1 = 1.95 + g.h;
    arrow(s, 1.35, gy1 + 0.25, 1.35 + g.w, gy1 + 0.25, { color: P.muted, width: 1.5 });
    T(s, "tokens", { x: 1.35, y: gy1 + 0.32, w: g.w, h: 0.35, fontSize: 16, color: P.muted, align: "center" });
    arrow(s, 1.1, gy1, 1.1, 1.95, { color: P.muted, width: 1.5 });
    T(s, "layers", { x: 0.35, y: 1.95 + g.h / 2 - 0.2, w: 0.75, h: 0.4, fontSize: 16, color: P.muted, align: "center", rotate: 270 });
    step(1);
    const tc = 5, tr = 3, t = g.pos(tc, tr);
    for (let c = 0; c <= tc; c++) { const p = g.pos(c, tr - 1); rect(s, p.x, p.y, p.w, p.h, { fill: P.amberL, line: P.amber, lineW: 1, radius: 0.04 }); }
    rect(s, t.x, t.y, t.w, t.h, { fill: P.amber, radius: 0.04 });
    for (let c = 0; c <= tc; c++) { const p = g.pos(c, tr - 1); arrow(s, p.cx, p.y, t.cx - 0.12 + c * 0.04, t.y + t.h, { color: P.amber, width: 1, head: false }); }
    bullet3(s, [[[P.amber, 1], "Reads only the layer below"], [[P.red, 2], "Nothing flows back down"], [[P.ink, 3], "All tokens in parallel"]], 8.2, 2.3, 4.6, 1.0, 24);
    step(2);
    { const a = g.pos(1, 5), b = g.pos(3, 1); arrow(s, a.cx, a.cy, b.cx, b.cy, { color: P.red, width: 2.5, dash: "dash" });
      const mx = (a.cx + b.cx) / 2, my = (a.cy + b.cy) / 2; circle(s, mx, my, 0.22, P.white, P.red, 2);
      T(s, "✗", { x: mx - 0.22, y: my - 0.22, w: 0.44, h: 0.44, fontSize: 18, bold: true, color: P.red, align: "center", valign: "middle" }); }
    step(4);
    box(s, "“Topology” = this wiring", 8.2, 5.6, 4.5, 0.75, P.panel, P.ink, { size: 18, italic: true, radius: 0.12 });
    s.addNotes("This grid is the key picture of the paper, and we'll use it throughout the talk. Columns are tokens, rows are layers — bottom shallow, top deep. [click] The highlighted block reads only from the layer directly below — at its own token and earlier tokens. [click] And nothing ever flows back down: a deep result is never visible to shallow layers at later tokens. [click] And all tokens are processed in parallel — that's why training is so fast. [click] The paper's word 'topology' simply means this wiring diagram.");
  }

  // ====== 9 STATE CLIMBS ======
  {
    const s = content("Why: topology", "Each update climbs one layer, until none are left", "why");
    const g = grid(s, { x: 1.0, y: 2.25, cols: 7, rows: 6, cw: 0.72, ch: 0.5, gx: 0.14, gy: 0.12 });
    const gy1 = 2.25 + g.h;
    for (let c = 0; c < 7; c++) { const b = g.pos(c, 0); chip(s, `x${c + 1}`, b.x + 0.08, gy1 + 0.25, b.w - 0.16, P.purpleL, P.purple, { size: 13, h: 0.32 }); }
    [[0, 1], [2, 3], [4, 5]].forEach((cs, k) => {
      step(k + 1);
      cs.forEach((c) => {
        const p = g.pos(c, c), b = g.pos(c, 0);
        if (c > 0) arrow(s, b.cx, gy1 + 0.23, p.cx, p.y + p.h + 0.02, { color: "B9A8EE", width: 1 });
        box(s, `s${c + 1}`, p.x, p.y, p.w, p.h, P.green, P.white, { size: 15, bold: true, radius: 0.04 });
        if (c > 0) { const q = g.pos(c - 1, c - 1); arrow(s, q.x + q.w, q.cy, p.x, p.cy, { color: P.greenD, width: 2 }); }
      });
    });
    step(4);
    const p6 = g.pos(6, 5);
    box(s, "s7 ?", p6.x, p6.y - 0.66, p6.w, p6.h, P.redL, P.red, { line: P.red, dash: "dash", size: 15, bold: true });
    const rx = 7.6;
    step(1); T(s, "Each update needs the previous state → one layer higher", { x: rx, y: 2.2, w: 5.1, h: 1.0, fontSize: 22, bold: true });
    step(3); box(s, "So depth limits how many updates fit", rx, 3.55, 5.1, 0.9, P.greenL, P.greenD, { size: 22, bold: true, radius: 0.12 });
    step(4); T(s, "no layer left", { x: p6.x - 2.2, y: p6.y - 0.64, w: 2.1, h: 0.5, fontSize: 18, bold: true, color: P.red, align: "right", valign: "middle" });
    s.addNotes("Now put a running state into this grid. [click] s1 is the state after token 1. s2 depends on s1 and the new input — and since information only flows up, s2 has to sit at least one layer higher. [click] Each update climbs another layer. [click] So depth is a budget: how many dependent updates fit in one forward pass. [click] With 6 layers, by token 7 there's no layer left. Two caveats the paper makes: this holds for general updates — some problems have clever shortcuts, which we'll see in two slides; and even before running out, a state that sits deep is invisible to the shallow layers of later tokens. That second point is exactly what happens with 'bank'.");
  }

  // ====== 10 BANK INSIDE (paper fig 3) ======
  {
    const s = content("Why: topology", "Back to “bank”: “river” is decided too deep to help", "why");
    const fx = M, fy = 1.8, fw = 7.7, fh = fw * (859 / 1333);
    img(s, fig3, fx, fy, fw, fh);
    const P2 = (u, v) => ({ x: fx + u * fw, y: fy + v * fh });
    const ann = [
      [1, P2(0.66, 0.29), P.blue, "“river” settles here — deep in the stack"],
      [2, P2(0.66, 0.70), P.amber, "below it, “bank” is still ambiguous"],
      [3, P2(0.975, 0.37), P.red, "the answer is formed from shallow layers → “Yes” ✗"],
    ];
    ann.forEach(([n, p, col, t], i) => {
      step(n);
      circle(s, p.x, p.y, 0.24, col, P.white, 2);
      T(s, String(n), { x: p.x - 0.24, y: p.y - 0.24, w: 0.48, h: 0.48, fontSize: 16, bold: true, color: P.white, align: "center", valign: "middle" });
      const ty = 2.1 + i * 1.35;
      circle(s, 9.05, ty + 0.3, 0.24, col);
      T(s, String(n), { x: 8.81, y: ty + 0.06, w: 0.48, h: 0.48, fontSize: 16, bold: true, color: P.white, align: "center", valign: "middle" });
      T(s, t, { x: 9.45, y: ty, w: 3.3, h: 1.2, fontSize: 19, bold: true });
    });
    step(0);
    source(s, "The paper's Fig. 3 (schematic, after Lepori et al. 2025). Columns = tokens, rows = layers.");
    s.addNotes("Here is the paper's own figure for the bank example, based on Lepori et al. 2025, who probed Gemma-2 9B. Columns are tokens, rows are layers — the same grid. [click] At the 'bank' token, the river meaning is only settled deep in the stack. [click] Below that, 'bank' is still ambiguous between river and money. [click] When the model gets to 'ATM?', the answer is formed from the shallow layers — and those can't see the deep 'river' conclusion, because information never flows down. So the obvious association wins: money bank, ATM, 'yes'. Note the layer positions in the figure are a schematic, not exact measurements.");
  }

  // ====== 11 DETOURS ======
  {
    const s = content("Workarounds", "How transformers get around the limit", "workarounds");
    const cards = [[I.searchW, P.blue, "Look it up", "re-read the history"], [I.sitemapW, P.purple, "Shortcuts", "combine in pairs, then pairs of pairs"], [I.puzzleW, P.green, "Split the state", "track pieces separately"]];
    const cw = 3.85, gap = 0.3;
    cards.forEach(([im, col, t, sub], i) => {
      step(i + 1);
      const x = M + i * (cw + gap), y = 1.95;
      rect(s, x, y, cw, 3.25, { fill: P.panel, radius: 0.16 });
      circle(s, x + 0.7, y + 0.75, 0.42, col); img(s, im, x + 0.48, y + 0.53, 0.44, 0.44);
      T(s, t, { x: x + 1.3, y: y + 0.35, w: cw - 1.4, h: 0.5, fontSize: 24, bold: true, valign: "middle" });
      T(s, sub, { x: x + 1.3, y: y + 0.85, w: cw - 1.4, h: 0.4, fontSize: 16, color: P.muted, valign: "middle" });
      const bx = x + 0.45, by = y + 2.5, sp = 0.37;
      if (i === 0) {
        for (let k = 0; k < 8; k++) chip(s, "", bx + k * sp, by, 0.28, k === 1 ? P.blue : P.blueL, P.white, { h: 0.26 });
        arrow(s, bx + 7 * sp + 0.14, by - 0.04, bx + 7 * sp + 0.14, by - 0.42, { color: P.blue, width: 1.75, head: false });
        arrow(s, bx + 7 * sp + 0.14, by - 0.42, bx + sp + 0.14, by - 0.42, { color: P.blue, width: 1.75, head: false });
        arrow(s, bx + sp + 0.14, by - 0.42, bx + sp + 0.14, by - 0.03, { color: P.blue, width: 1.75 });
      }
      if (i === 1) {
        for (let k = 0; k < 8; k++) chip(s, String([1, 0, 1, 1, 0, 0, 1, 0][k]), bx + k * sp, by, 0.28, P.purpleL, P.purple, { size: 10, h: 0.26 });
        for (let k = 0; k < 4; k++) circle(s, bx + 0.14 + sp / 2 + k * 2 * sp, by - 0.3, 0.07, P.purple);
        for (let k = 0; k < 2; k++) circle(s, bx + 0.14 + sp * 1.5 + k * 4 * sp, by - 0.56, 0.08, P.purple);
        circle(s, bx + 0.14 + sp * 3.5, by - 0.82, 0.09, P.purple);
      }
      if (i === 2) ["Fred → river", "keys → Mary", "car → home"].forEach((t2, k) => chip(s, t2, bx - 0.25 + k * 1.12, by - 0.2, 1.07, P.greenL, P.greenD, { size: 12, h: 0.42 }));
    });
    step(4);
    rect(s, M, 5.5, W - 2 * M, 0.85, { fill: P.amberL, radius: 0.14 });
    img(s, I.warn, M + 0.3, 5.7, 0.45, 0.45);
    T(s, "But a shortcut must exist and be learned, and it often breaks on longer inputs (Liu et al. 2022)", { x: M + 0.95, y: 5.5, w: 11, h: 0.85, fontSize: 20, bold: true, valign: "middle" });
    s.addNotes("If transformers are this limited, why do they work so well? The paper gives three ways they get around the limit. [click] One: turn state tracking into look-up — re-read the history instead of keeping a state. The classic 'latch' problem that motivated LSTMs is trivial for attention. [click] Two: shortcuts. Parity of n bits doesn't need a running state — combine pairs, then quads; log n layers suffice. More generally, about log n layers are enough for regular languages (Merrill & Sabharwal 2025) — but that's about what can be built, not what training finds. [click] Three: split the state — track each entity separately. [click] The catch: the shortcut has to exist, training has to find it — and learned shortcuts often break on inputs longer than those seen in training. That last point is from Liu et al. 2022, which the paper cites, and we'll see it very clearly in our own results.");
  }

  // ====== 12 CHAIN OF THOUGHT ======
  {
    const s = content("Workarounds", "Chain-of-thought: write the state out as words", "workarounds");
    const cols = 4, rows = 5, cw = 0.66, ch = 0.44, gxx = 0.6, gyy = 0.1, gx = 1.0, gy = 2.5;
    const pos = (c, r) => ({ x: gx + c * (cw + gxx), y: gy + (rows - 1 - r) * (ch + gyy), w: cw, h: ch });
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const p = pos(c, r); rect(s, p.x, p.y, p.w, p.h, { fill: P.cell, line: P.cellLine, lineW: 0.75, radius: 0.04 }); }
    for (let c = 0; c < cols; c++) {
      const top = pos(c, rows - 1), bot = pos(c, 0);
      rect(s, top.x, top.y, top.w, top.h, { fill: P.green, radius: 0.04 });
      chip(s, "word", top.x - 0.06, top.y - 0.55, top.w + 0.12, P.greenL, P.greenD, { size: 12, h: 0.32 });
      if (c > 0) {
        rect(s, bot.x, bot.y, bot.w, bot.h, { fill: P.greenL, line: P.green, radius: 0.04 });
        const pt = pos(c - 1, rows - 1);
        arrow(s, pt.x + pt.w + 0.06, pt.y - 0.38, bot.x - 0.05, bot.y + bot.h / 2, { color: P.green, width: 2, dash: "dash" });
      }
    }
    T(s, "deep state → word → read back in at the bottom", { x: 0.7, y: gy + rows * (ch + gyy) + 0.2, w: 5.4, h: 0.45, fontSize: 16, italic: true, color: P.greenD, align: "center" });
    const rx = 7.2;
    const line = (im, t, y) => { img(s, im, rx, y + 0.07, 0.42, 0.42); T(s, t, { x: rx + 0.6, y, w: 5.2, h: 0.55, fontSize: 24, bold: true, valign: "middle" }); };
    step(1); line(I.check, "Adds real power (proved)", 1.98); line(I.check, "This is why models “think”", 2.73);
    step(2); line(I.times, "Wasteful for small updates", 3.68); line(I.times, "Fills the context window", 4.43);
    step(3);
    box(s, "For everyday inferences, the paper calls it “a cop out”", rx, 5.45, 5.5, 0.85, P.panel, P.ink, { size: 18, italic: true, radius: 0.12 });
    s.addNotes("A fourth workaround, and the most common one today, is chain-of-thought. In our grid: the deep state is written out as a word, and that word is read back in at the bottom of the next token. That's a deep-to-shallow path, so the state doesn't have to keep climbing. [click] It genuinely adds power — there are proofs that it makes transformers more expressive (Merrill & Sabharwal 2024; Li et al. 2024) — and it's why frontier models 'think'. [click] But for small, routine updates — like picking the meaning of 'bank' — it's wasteful: lots of tokens, and it fills the context window. [click] The paper calls it a cop-out for everyday inferences. Their analogy: talking yourself through calculus is fine; reminding yourself who's who on every page of a novel is weird. So the paper's preferred fix is recurrence.");
  }

  // ====== 13 RNN FOLDED/UNROLLED ======
  {
    const s = content("Recurrence", "Recurrence: a loop, unrolled through time", "recurrence");
    const fx = 1.6, fy = 3.05;
    box(s, "s", fx, fy, 1.1, 1.0, P.green, P.white, { size: 28, bold: true, radius: 0.12 });
    arrow(s, fx + 1.1, fy + 0.5, fx + 1.55, fy + 0.5, { color: P.greenD, width: 2.25, head: false });
    arrow(s, fx + 1.55, fy + 0.5, fx + 1.55, fy - 0.45, { color: P.greenD, width: 2.25, head: false });
    arrow(s, fx + 1.55, fy - 0.45, fx + 0.55, fy - 0.45, { color: P.greenD, width: 2.25, head: false });
    arrow(s, fx + 0.55, fy - 0.45, fx + 0.55, fy - 0.03, { color: P.greenD, width: 2.25 });
    chip(s, "x", fx + 0.3, fy + 1.55, 0.5, P.purpleL, P.purple, { size: 16 });
    arrow(s, fx + 0.55, fy + 1.53, fx + 0.55, fy + 1.03, { color: P.purple, width: 1.75 });
    T(s, "folded: one cell, a loop", { x: fx - 0.8, y: fy + 2.15, w: 3.0, h: 0.4, fontSize: 17, color: P.muted, align: "center" });
    step(1);
    T(s, "=", { x: 4.3, y: fy + 0.1, w: 0.8, h: 0.8, fontSize: 40, bold: true, color: P.muted, align: "center", valign: "middle" });
    for (let k = 0; k < 4; k++) {
      const x = 5.6 + k * 1.7;
      box(s, `s${k + 1}`, x, fy, 1.0, 1.0, P.green, P.white, { size: 24, bold: true, radius: 0.12 });
      if (k < 3) arrow(s, x + 1.02, fy + 0.5, x + 1.68, fy + 0.5, { color: P.greenD, width: 2.25 });
      chip(s, `x${k + 1}`, x + 0.22, fy + 1.55, 0.56, P.purpleL, P.purple, { size: 15 });
      arrow(s, x + 0.5, fy + 1.53, x + 0.5, fy + 1.03, { color: P.purple, width: 1.75 });
    }
    T(s, "unrolled: one copy per time step", { x: 5.6, y: fy + 2.15, w: 6.1, h: 0.4, fontSize: 17, color: P.muted, align: "center" });
    step(2);
    box(s, "Same cell at every step, passing the state forward", 2.4, 5.95, 8.5, 0.7, P.greenL, P.greenD, { size: 20, bold: true, radius: 0.12 });
    s.addNotes("The paper's preferred fix is recurrence, so let's be precise about what that means. A recurrent network is a single cell with a loop: its state feeds back into itself at the next step. [click] Unrolling the loop through time gives a chain — one copy per input, with the state passed forward. [click] Same weights at every step. For an RNN there's exactly one way to unroll it. For a transformer, there are several — that's the next slide.");
  }

  // ====== 14 THREE AXES ======
  {
    const s = content("Recurrence", "Three ways to add a loop to a transformer", "recurrence");
    const axes = [["Depth", "loop back down", AX.depth], ["Step", "pass sideways", AX.step], ["Depth + step", "down and forward", AX.both]];
    axes.forEach(([t, sub, col], k) => {
      step(k + 1);
      const x0 = M + 0.55 + k * 4.15, y0 = 2.0, c = 0.5, gg = 0.14, rows = 4, cols = 4;
      const mp = (cc, rr) => ({ x: x0 + cc * (c + gg), y: y0 + (rows - 1 - rr) * (0.36 + gg), w: c, h: 0.36 });
      for (let cc = 0; cc < cols; cc++) for (let rr = 0; rr < rows; rr++) { const p = mp(cc, rr); rect(s, p.x, p.y, p.w, p.h, { fill: P.cell, line: P.cellLine, lineW: 0.5, radius: 0.03 }); }
      if (k === 0) { const tp = mp(3, 3), bt = mp(3, 0); arrow(s, tp.x + tp.w, tp.y + 0.18, tp.x + tp.w + 0.25, tp.y + 0.18, { color: col, width: 2.5, head: false }); arrow(s, tp.x + tp.w + 0.25, tp.y + 0.18, tp.x + tp.w + 0.25, bt.y + 0.18, { color: col, width: 2.5, head: false }); arrow(s, tp.x + tp.w + 0.25, bt.y + 0.18, bt.x + bt.w + 0.02, bt.y + 0.18, { color: col, width: 2.5 }); }
      if (k === 1) for (let cc = 0; cc < 3; cc++) { const a = mp(cc, 1), b = mp(cc + 1, 1); arrow(s, a.x + a.w, a.y + 0.18, b.x, b.y + 0.18, { color: col, width: 2.5 }); }
      if (k === 2) for (let cc = 0; cc < 3; cc++) { const a = mp(cc, 3), b = mp(cc + 1, 0); arrow(s, a.x + a.w, a.y + 0.18, b.x, b.y + 0.18, { color: col, width: 2 }); }
      chip(s, t, x0 - 0.05, 4.25, 2.65, col, P.white, { size: 20, h: 0.5 });
      T(s, sub, { x: x0 - 0.05, y: 4.85, w: 2.65, h: 0.4, fontSize: 17, color: P.muted, align: "center" });
    });
    step(4);
    box(s, "A real loop runs step by step, so it can't be trained in parallel over tokens", M, 5.75, W - 2 * M, 0.75, P.greenL, P.greenD, { size: 20, bold: true, radius: 0.12 });
    s.addNotes("A transformer has two grid axes — layers and tokens — so there are three basic ways to add a loop. [click] Depth: send activity from deep layers back down to shallow ones — the stack loops on itself. [click] Step: pass a state sideways, within a layer, from one token to the next — like an SSM. [click] Depth plus step: send a deep result down into the next token's shallow layers. [click] And the paper's key definition: a real recurrence step is a dependency that cannot be parallelized across the sequence during training. Indefinite state tracking needs exactly that; anything fully parallel stays limited. The paper also counts a third ordered axis — autoregressive steps at run time — but these two grid axes are enough for us.");
  }

  // ====== 15 FIVE DESIGNS ======
  {
    const s = content("Recurrence", "Five recurrent designs: only some escape the depth limit", "recurrence");
    const kinds = [
      ["Looped transformer", "depth", "✗", "depth-limited", P.red, "Universal transformer"],
      ["Chunk by chunk", "both", "✓", "escapes the limit", P.green, "Recurrent memory transformer"],
      ["Feedback, every token", "both", "✓", "escapes the limit", P.green, "Feedback transformer"],
      ["Latent thoughts", "both", "~", "depends", P.amber, "COCONUT"],
      ["State-space models (SSMs)", "step", "~", "depends", P.amber, "Mamba, DeltaNet, RWKV-7"],
    ];
    const cw = 2.3, gap = 0.17, y = 1.85;
    kinds.forEach(([t, ax, v, vt, vc, ex], i) => {
      step(i + 1);
      const x = M + i * (cw + gap);
      rect(s, x, y, cw, 4.85, { fill: P.panel, radius: 0.14 });
      const mx = x + 0.4, my = y + 0.3, c = 0.3, g = 0.08, rows = 4, cols = 4;
      const mp = (cc, rr) => ({ x: mx + cc * (c + g), y: my + (rows - 1 - rr) * (0.22 + g), w: c, h: 0.22 });
      for (let cc = 0; cc < cols; cc++) for (let rr = 0; rr < rows; rr++) { const p = mp(cc, rr); rect(s, p.x, p.y, p.w, p.h, { fill: P.white, line: P.cellLine, lineW: 0.5 }); }
      const col = AX[ax];
      if (i === 0) { const tp = mp(3, 3), bt = mp(3, 0); arrow(s, tp.x + tp.w, tp.y + 0.11, tp.x + tp.w + 0.13, tp.y + 0.11, { color: col, width: 1.75, head: false }); arrow(s, tp.x + tp.w + 0.13, tp.y + 0.11, tp.x + tp.w + 0.13, bt.y + 0.11, { color: col, width: 1.75, head: false }); arrow(s, tp.x + tp.w + 0.13, bt.y + 0.11, bt.x + bt.w + 0.02, bt.y + 0.11, { color: col, width: 1.75 }); }
      if (i === 1) { for (let cc = 2; cc < 4; cc++) for (let rr = 0; rr < rows; rr++) { const p = mp(cc, rr); rect(s, p.x, p.y, p.w, p.h, { fill: P.tealL, line: P.cellLine, lineW: 0.5 }); } const a = mp(1, 3), b = mp(2, 0); arrow(s, a.x + a.w, a.y + 0.11, b.x, b.y + 0.11, { color: col, width: 1.75 }); }
      if (i === 2) for (let cc = 0; cc < 3; cc++) { const a = mp(cc, 3), b = mp(cc + 1, 0); arrow(s, a.x + a.w, a.y + 0.11, b.x, b.y + 0.11, { color: col, width: 1.25 }); }
      if (i === 3) { for (let cc = 1; cc < 4; cc++) for (let rr = 0; rr < rows; rr++) { const p = mp(cc, rr); rect(s, p.x, p.y, p.w, p.h, { fill: P.purpleL, line: P.cellLine, lineW: 0.5 }); } for (let k = 0; k < 3; k++) { const a = mp(k, 3), b = mp(k + 1, 0); arrow(s, a.x + a.w, a.y + 0.11, b.x, b.y + 0.11, { color: col, width: 1.25 }); } }
      if (i === 4) for (let cc = 0; cc < 3; cc++) { const a = mp(cc, 1), b = mp(cc + 1, 1); arrow(s, a.x + a.w, a.y + 0.11, b.x, b.y + 0.11, { color: col, width: 1.75 }); }
      chip(s, { depth: "Depth", step: "Step", both: "Depth + step" }[ax], x + 0.25, y + 1.6, cw - 0.5, col, P.white, { size: 13, h: 0.34 });
      T(s, t, { x: x + 0.15, y: y + 2.1, w: cw - 0.3, h: 0.8, fontSize: 18, bold: true, align: "center", valign: "middle" });
      T(s, ex, { x: x + 0.15, y: y + 2.9, w: cw - 0.3, h: 0.6, fontSize: 13, color: P.muted, align: "center", valign: "top" });
      T(s, v, { x, y: y + 3.5, w: cw, h: 0.6, fontSize: 30, bold: true, color: vc, align: "center", valign: "middle" });
      T(s, vt, { x: x + 0.1, y: y + 4.1, w: cw - 0.2, h: 0.5, fontSize: 15, bold: true, color: vc, align: "center", valign: "middle" });
    });
    s.addNotes("Now real designs from the literature, each tagged with the axis from the previous slide. [click] Looped or universal transformers recur in depth. Popular and useful — but they don't escape the limit: the state still has to climb within each pass. [click] Chunk-by-chunk models, like the recurrent memory transformer, process a block of tokens in parallel and pass a state from the top of one chunk to the bottom of the next — depth plus step. That passes state on indefinitely. [click] Feedback transformers send deep activity back to shallow layers at every token — fully recurrent. [click] Latent-thought models like COCONUT run several internal steps per token; some can track state, some can't. [click] And state-space models and linear attention recur sideways, within a layer — whether that helps depends on the update rule. That's the next slide.");
  }

  // ====== 16 LITMUS TEST ======
  {
    const s = content("Recurrence", "The litmus test: track 5 cups through many swaps", "recurrence");
    for (let k = 0; k < 5; k++) cup(s, 1.2 + k * 1.3, 2.2, "ABCDE"[k], false, { size: 18 });
    step(1);
    ["swap 1↔3", "swap 2↔5", "swap 1↔4", "…"].forEach((t, k) => chip(s, t, 1.0 + k * 1.75, 3.75, k === 3 ? 0.8 : 1.55, P.amberL, P.amberD, { size: 16, h: 0.45 }));
    step(2);
    T(s, "→ which order now? (120 possible orders)", { x: 1.0, y: 4.5, w: 6.8, h: 0.55, fontSize: 24, bold: true });
    step(3);
    const rx = 8.3;
    rect(s, rx, 2.2, 4.4, 2.6, { fill: P.redL, radius: 0.16 });
    T(s, [{ text: "Fixed-depth transformers and Mamba-style SSMs", options: { bold: true, breakLine: true } }, { text: "fail as the list gets long", options: { color: P.red, bold: true } }], { x: rx + 0.3, y: 2.3, w: 3.8, h: 2.4, fontSize: 21, valign: "middle" });
    step(4);
    chip(s, "we use this in our tests", rx + 0.6, 5.2, 3.2, P.green, P.white, { size: 17, h: 0.5 });
    step(0);
    source(s, "Merrill et al. 2025, cited by the paper; holds under standard complexity assumptions.");
    s.addNotes("Now scale up our ball puzzle: track all five cups at once. This is the standard litmus test for real state tracking. Five cups, A to E. [click] A long list of swaps. [click] After the swaps, which order are the cups in? There are 120 possibilities. [click] Merrill and colleagues proved — under standard complexity assumptions — that transformers and Mamba-style linear state-space models can't solve this for arbitrary lengths, even though SSMs look recurrent. They call it the 'illusion of state'. In theory papers this is the S5 word problem. [click] Remember these cups — it's exactly the test we use in our own experiments.");
  }

  // ====== 17 NOT ALL RECURRENCE ======
  {
    const s = content("Recurrence", "Which fixes can really track state?", "recurrence");
    const sx = M, sw = W - 2 * M;
    arrow(s, sx, 6.3, sx + sw, 6.3, { color: P.ink, width: 2.5 });
    T(s, "power to track state", { x: sx + sw - 4, y: 6.4, w: 4, h: 0.4, fontSize: 15, bold: true, color: P.muted, align: "right" });
    const tiers = [
      [P.redL, P.red, "Transformer ≈ Mamba-style SSM", "fails the cup test"],
      [P.amberL, P.amberD, "DeltaNet variants, RWKV-7, PaTH", "stronger, still parallel"],
      [P.greenL, P.greenD, "Chain-of-thought, fully recurrent nets", "strongest, but sequential"],
    ];
    tiers.forEach(([f, c, a, b], i) => {
      step(i + 1);
      const x = sx + i * 4.1, y = 4.55 - i * 1.1, w = 3.95;
      rect(s, x, y, w, 1.45, { fill: f, radius: 0.14 });
      T(s, [{ text: a, options: { bold: true, color: c, breakLine: true } }, { text: b, options: { color: P.ink } }], { x: x + 0.25, y: y + 0.15, w: w - 0.5, h: 1.15, fontSize: 18, valign: "top" });
    });
    step(0);
    source(s, "Our summary of the paper's claims (sections 3–5).", 6.92);
    s.addNotes("So being recurrent is necessary but not enough. The update rule matters. [click] At the bottom: transformers and Mamba-style linear SSMs have about the same power here — both fail the cup test. [click] In the middle: DeltaNet with negative eigenvalues, RWKV-7 and PaTH attention go beyond transformers while staying parallel-trainable — the paper is optimistic about these. [click] At the top: chain-of-thought and fully recurrent networks with a nonlinear update — the most power, but sequential. The paper organizes all of this into one map.");
  }

  // ====== 18 TAXONOMY ======
  {
    const s = content("Recurrence", "The paper's map of recurrent transformers", "recurrence");
    const x0 = 3.0, y0 = 2.45, cw = 3.15, ch = 1.1, gap = 0.12;
    T(s, "tokens per recurrence step →", { x: x0, y: 1.72, w: 3 * cw + 2 * gap, h: 0.3, fontSize: 14, bold: true, color: P.muted, align: "center" });
    [">1", "= 1", "<1"].forEach((h, j) => T(s, h, { x: x0 + j * (cw + gap), y: 2.02, w: cw, h: 0.35, fontSize: 18, bold: true, align: "center" }));
    const rowsL = [["Depth", AX.depth], ["Step", AX.step], ["Depth + step", AX.both]];
    const cells = [
      ["Looped transformer", "Recirculation", ""],
      ["Block-recurrent", "Mamba, DeltaNet, RWKV-7", "DeltaProduct"],
      ["Recurrent memory", "Feedback transformer", "COCONUT"],
    ];
    rowsL.forEach(([a, col], i) => {
      const y = y0 + i * (ch + gap);
      chip(s, a, M, y + ch / 2 - 0.25, 2.2, col, P.white, { size: 17, h: 0.5 });
      cells[i].forEach((t, j) => {
        const x = x0 + j * (cw + gap);
        if (t) box(s, t, x, y, cw, ch, P.white, P.ink, { line: P.cellLine, size: 18, radius: 0.1, margin: 0.15 });
        else { step(1); box(s, "empty — open territory", x, y, cw, ch, P.amberL, P.amberD, { line: P.amber, dash: "dash", size: 16, bold: true, radius: 0.1 }); step(0); }
      });
    });
    s.addNotes("This is the paper's main organizing contribution: a map. Rows are the three axes we saw — depth, step, or both. Columns are how many tokens go into one recurrence step: more than one (chunks), exactly one, or fewer than one — several internal steps per token. Each cell lists example architectures. [click] In the paper's table one cell is empty: depth recurrence with several steps per token. The text points at this region, feeding deep layers back into shallow ones, as worth exploring. Keep this map in mind; we'll place our own model on it.");
  }

  // ====== 19 DIRECTIONS ======
  {
    const s = content("Directions", "Five research directions the paper recommends", "directions");
    const d = [
      [I.rocketW, P.blue, "Stronger SSMs (DeltaNet, RWKV-7) + attention", true],
      [I.bullseyeW, P.purple, "Objectives that help feedforward models track state", true],
      [I.cubesW, P.teal, "Coarser recurrence: per sentence, not per token", false],
      [I.linkW, P.amber, "Reuse the alignment between layers for deep → shallow links", false],
      [I.boltW, P.green, "Add recurrence after pretraining", true],
    ];
    d.forEach(([im, col, t, ours], i) => {
      step(i + 1);
      const y = 1.85 + i * 0.95;
      circle(s, M + 0.38, y + 0.38, 0.34, col); img(s, im, M + 0.2, y + 0.2, 0.36, 0.36);
      T(s, t, { x: M + 1.0, y, w: 8.4, h: 0.76, fontSize: 22, bold: true, valign: "middle" });
      if (ours) chip(s, ["we try a hybrid", "we try a related loss", "we try this"][[0, 1, 4].indexOf(i)], 10.0, y + 0.17, 2.7, P.greenL, P.greenD, { size: 15, h: 0.42 });
    });
    s.addNotes("The paper closes with five directions. [click] One: stronger state-space models — DeltaNet variants, RWKV-7 — and hybrids that mix them with attention, which beat either alone (Merrill et al. 2026). [click] Two: training objectives and priors that help ordinary feedforward transformers approximate state tracking, ideally with structured, compositional states. [click] Three: coarser recurrence — recur per sentence instead of per token, which is cheaper. [click] Four: layers share a representation space thanks to residual connections, which is why looping layers can work even without retraining; canon layers use the same idea across tokens. That alignment could make deep-to-shallow links easy to add. [click] Five: train efficiently. Pretrain the fast parallel transformer first and add recurrence later, with tricks like truncated backpropagation. The green tags mark the directions our experiment touches, some only loosely.");
  }

  // ====== 20 OUR TAKE ======
  {
    const s = content("Directions", "Our take on the paper", "directions");
    const colW = 5.85;
    step(1);
    rect(s, M, 1.9, colW, 2.9, { fill: P.greenL, radius: 0.16 });
    T(s, "Strong", { x: M + 0.35, y: 2.05, w: 4, h: 0.55, fontSize: 24, bold: true, color: P.greenD });
    ["One simple, unifying picture", "A useful map of the options"].forEach((t, i) => { img(s, I.check, M + 0.35, 2.85 + i * 0.85, 0.4, 0.4); T(s, t, { x: M + 0.95, y: 2.78 + i * 0.85, w: colW - 1.2, h: 0.55, fontSize: 22, valign: "middle" }); });
    step(2);
    const x2 = M + colW + 0.43;
    rect(s, x2, 1.9, colW, 2.9, { fill: P.amberL, radius: 0.16 });
    T(s, "Missing", { x: x2 + 0.35, y: 2.05, w: 4, h: 0.55, fontSize: 24, bold: true, color: P.amberD });
    ["No experiments of its own", "Which fix works — at what cost?"].forEach((t, i) => { img(s, I.question, x2 + 0.35, 2.85 + i * 0.85, 0.4, 0.4); T(s, t, { x: x2 + 0.95, y: 2.78 + i * 0.85, w: colW - 1.2, h: 0.55, fontSize: 22, valign: "middle" }); });
    step(3);
    rect(s, M, 5.25, W - 2 * M, 1.0, { fill: P.green, radius: 0.16 });
    img(s, I.flaskW, M + 0.35, 5.5, 0.5, 0.5);
    T(s, "So we built one of the fixes and tested it", { x: M + 1.1, y: 5.25, w: 10.5, h: 1.0, fontSize: 26, bold: true, color: P.white, valign: "middle" });
    s.addNotes("Our assessment. [click] What's strong: one simple picture — the grid — explains a whole family of failures, and the map cleanly separates models that look recurrent but behave very differently. It's also fair: it explains why transformers still work so well. [click] What's missing: it's a position paper with no experiments of its own. It proposes fixes — including adding recurrence to an already-pretrained model — but doesn't test which fix actually works, or at what cost. [click] So we picked one of the fixes and tested it.");
  }

  // ====== 21 DIVIDER ======
  {
    const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Our extension" });
    T(s, "OUR EXTENSION", { x: M, y: 1.5, w: 6, h: 0.35, fontSize: 14, bold: true, color: P.greenBright, charSpacing: 2 });
    s.addText("A world state for the transformer", { placeholder: "title" });
    T(s, "Keep the state at the bottom, where every layer can see it", { x: M, y: 4.3, w: 7.6, h: 0.9, fontSize: 22, color: "C9CEE0" });
    const g = grid(s, { x: 8.9, y: 1.7, cols: 6, rows: 5, cw: 0.5, ch: 0.42, gx: 0.12, gy: 0.12, fill: P.navy2, line: "3A4170" });
    for (let c = 0; c < 6; c++) {
      const b = g.pos(c, 0), y = 1.7 + g.h + 0.35;
      rect(s, b.x, y, 0.5, 0.42, { fill: P.green, radius: 0.06 });
      if (c < 5) arrow(s, b.x + 0.5, y + 0.21, b.x + 0.62, y + 0.21, { color: P.greenBright, width: 1.5 });
      arrow(s, b.x + 0.25, y, b.x + 0.25, b.y + b.h + 0.02, { color: P.greenBright, width: 1.25 });
    }
    s.addNotes("Now our extension. The paper's diagnosis: the state climbs the stack and runs out of depth. Our idea is simple: what if the state never climbs at all? Keep it at the very bottom, update it once per token with a small recurrent cell, and feed it into every token's input — so every layer at every token can see the current state.");
  }

  // ====== 22 THE IDEA ======
  {
    const s = content("Our extension", "The World-State Transformer", "idea");
    const fx = M, fw = 6.4;
    step(1);
    rect(s, fx, 2.0, fw, 1.2, { fill: P.greenL, radius: 0.14 });
    T(s, [{ text: "s", options: { bold: true, color: P.greenD } }, { text: "t", options: { subscript: true, bold: true, color: P.greenD } }, { text: " = GRU( s" }, { text: "t−1", options: { subscript: true } }, { text: " , x" }, { text: "t", options: { subscript: true } }, { text: " )" }], { x: fx + 0.3, y: 2.0, w: fw - 0.6, h: 1.2, fontSize: 34, valign: "middle" });
    T(s, "a small recurrent cell (GRU), one update per token", { x: 7.4, y: 2.0, w: 5.4, h: 1.2, fontSize: 21, bold: true, valign: "middle" });
    step(2);
    rect(s, fx, 3.5, fw, 1.2, { fill: P.panel, radius: 0.14 });
    T(s, [{ text: "h" }, { text: "t", options: { subscript: true } }, { text: " = e" }, { text: "t", options: { subscript: true } }, { text: " + W · " }, { text: "s", options: { bold: true, color: P.greenD } }, { text: "t", options: { subscript: true, bold: true, color: P.greenD } }], { x: fx + 0.3, y: 3.5, w: fw - 0.6, h: 1.2, fontSize: 34, valign: "middle" });
    T(s, "added to each token's embedding", { x: 7.4, y: 3.5, w: 5.3, h: 1.2, fontSize: 22, bold: true, valign: "middle" });
    step(3);
    ["Never climbs", "Seen by every layer", "Attention unchanged"].forEach((t, i) => {
      const x = M + i * 4.1;
      img(s, I.check, x, 5.45, 0.45, 0.45);
      T(s, t, { x: x + 0.6, y: 5.35, w: 3.4, h: 0.65, fontSize: 24, bold: true, valign: "middle" });
    });
    s.addNotes("The model is just two equations. [click] A small GRU — a classic gated recurrent cell — runs next to the transformer and updates a state once per token, from the previous state and the current token. [click] That state is projected and added to the token's embedding before layer 1 — so it's part of every token's input. [click] Three consequences: the state moves sideways and never climbs; every layer at every token sees it; and attention is untouched, so look-ups still work. How we train it matters a lot, and we'll get to that in two slides. One technical point: because the GRU is nonlinear, it can represent the cup-tracking problem exactly — unlike a Mamba-style linear SSM.");
  }

  // ====== 23 SENTENCE FLOW ======
  {
    const s = content("Our extension", "Watch a sentence flow through (simplified)", "idea");
    const toks = ["Fred", "fishing pole", "drove to", "the bank", "ATM?"];
    const states = ["Fred", "fishing", "fishing trip", "bank = river", "bank = river"];
    const cols = 5, rows = 4, cw = 1.55, ch = 0.42, gxx = 0.45, gyy = 0.1, gx = 1.4, gy = 2.2;
    const pos = (c, r) => ({ x: gx + c * (cw + gxx), y: gy + (rows - 1 - r) * (ch + gyy), w: cw, h: ch });
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const p = pos(c, r); rect(s, p.x, p.y, p.w, p.h, { fill: P.cell, line: P.cellLine, lineW: 0.75, radius: 0.04 }); }
    const gridBottom = gy + rows * (ch + gyy) - gyy, laneY = gridBottom + 0.5, tokY = laneY + 1.0;
    T(s, "transformer", { x: 0.05, y: gy + 0.7, w: 1.2, h: 0.4, fontSize: 13, italic: true, color: P.muted, align: "right" });
    T(s, "world state", { x: 0.05, y: laneY + 0.1, w: 1.2, h: 0.4, fontSize: 13, bold: true, color: P.greenD, align: "right" });
    T(s, "tokens", { x: 0.05, y: tokY + 0.02, w: 1.2, h: 0.4, fontSize: 13, italic: true, color: P.purple, align: "right" });
    toks.forEach((t, c) => {
      step(c + 1);
      const p = pos(c, 0);
      chip(s, t, p.x, tokY, cw, P.purpleL, P.purple, { size: 15, h: 0.42 });
      arrow(s, p.x + cw / 2, tokY - 0.02, p.x + cw / 2, laneY + 0.62, { color: P.purple, width: 1.5 });
      box(s, states[c], p.x, laneY, cw, 0.6, c >= 3 ? P.blue : P.green, P.white, { size: 14, bold: true, radius: 0.1 });
      if (c > 0) arrow(s, p.x - gxx + 0.02, laneY + 0.3, p.x - 0.02, laneY + 0.3, { color: P.greenD, width: 2.25 });
      arrow(s, p.x + cw / 2, laneY - 0.02, p.x + cw / 2, p.y + p.h + 0.03, { color: c >= 3 ? P.blue : P.green, width: 2 });
      if (c >= 3) for (let r = 0; r < rows; r++) { const q = pos(c, r); rect(s, q.x, q.y, q.w, q.h, { fill: P.blueL, line: P.blue, lineW: 0.75, radius: 0.04 }); }
    });
    step(6);
    const top = pos(4, rows - 1);
    chip(s, "answer: “unlikely” ✓", top.x - 0.35, top.y - 0.58, cw + 0.7, P.green, P.white, { size: 16, h: 0.44 });
    box(s, "“river” is already in layer 1 when “ATM?” arrives", 3.3, 6.3, 7.2, 0.52, P.greenL, P.greenD, { size: 17, bold: true, radius: 0.12 });
    step(0);
    source(s, "Illustration only. Our experiments test cup states, not word meanings.", 6.98);
    s.addNotes("Let's watch a sentence flow through. This is only an illustration of the mechanism: our experiments test cup states, not word meanings, and a real GRU state isn't readable like this. [click] 'Fred' — the state starts tracking Fred. [click] 'fishing pole' — the state now carries 'fishing'. [click] 'drove to' — a fishing trip. [click] 'the bank' — the state resolves bank = river, and every layer at this token sees it. [click] 'ATM?' — the state still says river, and it's fed into the very first layer of this token. [click] So the answer can use the right meaning immediately. Compare with the paper's figure: there, 'river' was stuck deep in the stack and the shallow layers of 'ATM?' never saw it.");
  }

  // ====== 26 THE CATCH ======
  {
    const s = content("Our extension", "The catch: left alone, the model ignores the state", "idea");
    const pw = 5.85;
    const mini = (x0, good) => {
      const cw = 0.55, ch = 0.32, g = 0.13, y0 = 2.75;
      for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) rect(s, x0 + c * (cw + g), y0 + r * (ch + 0.08), cw, ch, { fill: P.white, line: P.cellLine, lineW: 0.5, radius: 0.03 });
      const ly = y0 + 3 * (ch + 0.08) + 0.15;
      for (let c = 0; c < 4; c++) {
        rect(s, x0 + c * (cw + g), ly, cw, 0.34, { fill: good ? P.green : "B9C0CC", radius: 0.05 });
        if (c < 3) arrow(s, x0 + c * (cw + g) + cw, ly + 0.17, x0 + (c + 1) * (cw + g), ly + 0.17, { color: good ? P.greenD : P.soft, width: 1.25 });
      }
      if (!good) {
        arrow(s, x0 + 0.27, y0 + 2 * (ch + 0.08) + 0.16, x0 + 3 * (cw + g) + 0.27, y0 + 0.16, { color: P.blue, width: 3 });
        T(s, "attention shortcut", { x: x0 + 2.85, y: y0 + 0.2, w: 2.2, h: 0.4, fontSize: 15, bold: true, color: P.blue });
      } else {
        const hx = x0 + 3 * (cw + g) + 0.85;
        box(s, "head", hx, ly - 0.05, 1.0, 0.44, P.purpleL, P.purple, { line: P.purple, size: 14, bold: true });
        arrow(s, x0 + 3 * (cw + g) + cw + 0.02, ly + 0.17, hx - 0.02, ly + 0.17, { color: P.purple, width: 1.75 });
        T(s, "must predict the state from sₜ alone", { x: hx - 0.2, y: ly - 0.95, w: 2.2, h: 0.8, fontSize: 14, bold: true, color: P.purple, valign: "bottom" });
      }
    };
    step(1);
    rect(s, M, 1.85, pw, 4.45, { fill: P.panel, radius: 0.16 });
    T(s, "Naive training", { x: M + 0.35, y: 1.95, w: 5, h: 0.55, fontSize: 24, bold: true, color: P.red });
    mini(M + 0.5, false);
    T(s, "Attention solves the short training sequences, so the state is never learned", { x: M + 0.35, y: 4.6, w: pw - 0.7, h: 0.8, fontSize: 17 });
    chip(s, "8–16× longer than trained:  0.01", M + 0.35, 5.55, pw - 0.7, P.redL, P.red, { size: 17, h: 0.5 });
    step(2);
    const x2 = M + pw + 0.43;
    rect(s, x2, 1.85, pw, 4.45, { fill: P.greenL, radius: 0.16 });
    T(s, "+ a state loss (and a short warm-up)", { x: x2 + 0.35, y: 1.95, w: 5.4, h: 0.55, fontSize: 22, bold: true, color: P.greenD });
    mini(x2 + 0.5, true);
    T(s, "A tiny head forces the state to be exact. Used only in training.", { x: x2 + 0.35, y: 4.6, w: pw - 0.7, h: 0.8, fontSize: 17 });
    chip(s, "8–16× longer than trained:  1.00", x2 + 0.35, 5.55, pw - 0.7, P.white, P.greenD, { size: 17, h: 0.5 });
    step(0);
    source(s, "Cup task. State loss alone: 0.92; warm-up = attention off for the first 10% of training.", 6.5);
    s.addNotes("There's a catch, and it was our most interesting finding. [click] If you just train everything together, the model ignores the state. Attention can solve the short training sequences on its own, so the state never gets learned, and on longer sequences accuracy is at chance: 0.01. [click] The fix is a state loss. A tiny linear head has to predict the true state, here the cup arrangement, from the GRU state alone. That forces the state to be exact. The head is only used in training. The loss alone gets 0.92; adding a short warm-up, with attention off for the first 10% of training so the state learns first, gets 1.00. One caveat: on this synthetic task a wider state also works when attention is off early, but the state loss is what carried over to GPT-2 and the language model.");
  }

  // ====== 24 COMPARISON ======
  {
    const s = content("Our extension", "How it compares with the existing fixes (our view)", "idea");
    const cols = [["Approach", 3.2], ["Escapes depth limit?", 2.6], ["Cost", 3.2], ["On a pretrained model?", 3.1]];
    const rows = [
      ["Chain-of-thought", "✓", "many extra tokens", "✓"],
      ["Looped transformer", "✗", "more compute", "✓"],
      ["Mamba-style SSM", "✗", "cheap", "✗  new model"],
      ["DeltaNet(−), RWKV-7", "partly", "cheap", "✗  new model"],
      ["World-State (ours)", "✓", "one small cell, sequential", "✓  GPT-2"],
    ];
    const tx = M, ty = 1.9, rh = 0.8;
    let x = tx;
    cols.forEach(([h, w]) => { T(s, h, { x: x + 0.2, y: ty, w: w - 0.25, h: 0.5, fontSize: 16, bold: true, color: P.muted, valign: "middle" }); x += w; });
    rows.forEach((r, i) => {
      step(i + 1);
      const y = ty + 0.6 + i * rh, ours = i === 4;
      rect(s, tx, y, 12.1, rh - 0.1, { fill: ours ? P.greenL : P.panel, radius: 0.1 });
      let xx = tx;
      r.forEach((t, j) => {
        const col = t.startsWith("✓") ? P.greenD : t.startsWith("✗") ? P.red : t === "partly" ? P.amberD : (ours ? P.greenD : P.ink);
        T(s, t, { x: xx + 0.2, y, w: cols[j][1] - 0.3, h: rh - 0.1, fontSize: 19, bold: j === 0 || ours || j === 1, color: col, valign: "middle" });
        xx += cols[j][1];
      });
    });
    s.addNotes("How does this compare with the fixes from the paper? [click] Chain-of-thought escapes the depth limit, but costs many extra tokens. [click] Looped transformers stay depth-limited. [click] Mamba-style SSMs suffer the illusion of state, and you have to train a new model. [click] DeltaNet with negative eigenvalues and RWKV-7 go beyond transformers and stay cheap — but they're new architectures, trained from scratch. [click] Ours escapes the limit thanks to a nonlinear state; its cost is one small recurrent cell, which runs sequentially; and it can be bolted onto an existing pretrained model — we tested that on GPT-2.");
  }

  // ====== 25 ON THE MAP ======
  {
    const s = content("Our extension", "Where it sits on the paper's map", "idea");
    const x0 = 2.75, y0 = 2.35, c = 1.6, h = 0.95, g = 0.1;
    T(s, "tokens per recurrence step →", { x: x0, y: 1.62, w: 3 * c + 2 * g, h: 0.3, fontSize: 13, bold: true, color: P.muted, align: "center" });
    [">1", "= 1", "<1"].forEach((t, j) => T(s, t, { x: x0 + j * (c + g), y: 1.95, w: c, h: 0.35, fontSize: 16, bold: true, align: "center", color: P.muted }));
    [["Depth", AX.depth], ["Step", AX.step], ["Depth + step", AX.both]].forEach(([t, col], i) => chip(s, t, M, y0 + i * (h + g) + h / 2 - 0.22, 1.95, col, P.white, { size: 14, h: 0.44 }));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      if (i === 1 && j === 1) continue;
      rect(s, x0 + j * (c + g), y0 + i * (h + g), c, h, { fill: i === 0 && j === 2 ? P.amberL : P.panel, radius: 0.08 });
    }
    box(s, "Mamba, DeltaNet, RWKV-7…", x0 + (c + g), y0 + (h + g), c, h, P.panel, P.muted, { size: 13, radius: 0.08 });
    step(1);
    box(s, "★ ours", x0 + (c + g), y0 + (h + g), c, h, P.green, P.white, { size: 20, bold: true, radius: 0.08 });
    const rx = 8.3;
    step(2); T(s, "Same cell as Mamba…", { x: rx, y: 2.3, w: 4.5, h: 0.6, fontSize: 26, bold: true });
    step(3); T(s, [{ text: "…but " }, { text: "nonlinear", options: { color: P.greenD } }, { text: ", and " }, { text: "beside attention", options: { color: P.greenD } }], { x: rx, y: 3.0, w: 4.5, h: 1.2, fontSize: 26, bold: true });
    step(4);
    T(s, "Loosely touches three of the paper's directions:", { x: M, y: 5.6, w: 6, h: 0.4, fontSize: 16, bold: true, color: P.muted });
    chip(s, "hybrid with attention", M, 6.1, 3.0, P.greenL, P.greenD, { size: 15, h: 0.45 });
    chip(s, "an objective for the state", M + 3.15, 6.1, 3.2, P.greenL, P.greenD, { size: 15, h: 0.45 });
    chip(s, "recurrence after pretraining (test 2)", M + 6.5, 6.1, 4.2, P.greenL, P.greenD, { size: 15, h: 0.45 });
    s.addNotes("On the paper's map, our model recurs sideways, one step per token. [click] So it lands in the same cell as Mamba, DeltaNet and RWKV-7. [click] [click] But our update is nonlinear, which is what lets it pass the cup test, and it runs beside attention as a plug-in rather than replacing it. The paper notes that pairing step recurrence with attention also helps training, because attention gives a direct path to the whole history and avoids the classic RNN credit-assignment problem. [click] It also touches three of the paper's directions — loosely: it's a recurrent-plus-attention hybrid, it uses a training objective for the state, and in our second test we add the recurrence to an already-pretrained GPT-2.");
  }

  // ====== 27 TEST 1 ======
  {
    const s = content("Our results", "Test 1: trained on 32 swaps, still 100% at 2048", "results");
    rect(s, M, 1.9, 3.6, 4.6, { fill: P.panel, radius: 0.16 });
    T(s, "5 cups, one swap per token", { x: M + 0.3, y: 2.05, w: 3.1, h: 0.8, fontSize: 19, bold: true });
    T(s, [{ text: "train on", options: { fontSize: 17, color: P.muted, breakLine: true } }, { text: "32 swaps", options: { fontSize: 30, bold: true, color: P.purple } }], { x: M + 0.3, y: 3.0, w: 3.1, h: 1.1 });
    T(s, [{ text: "test up to", options: { fontSize: 17, color: P.muted, breakLine: true } }, { text: "2048 swaps", options: { fontSize: 30, bold: true, color: P.amberD } }], { x: M + 0.3, y: 4.4, w: 3.1, h: 1.1 });
    step(1);
    const cats = ["1–32 (train)", "33–64", "65–128", "129–256", "257–512"];
    s.addChart(pres.charts.LINE, [
      { name: "Transformer (8 layers)", labels: cats, values: [0.997, 0.361, 0.008, 0.008, 0.009] },
      { name: "Same model, no state loss", labels: cats, values: [1.0, 0.448, 0.058, 0.015, 0.010] },
      { name: "World-State + state loss", labels: cats, values: [1.0, 1.0, 1.0, 1.0, 1.0] },
    ], {
      x: 4.5, y: 1.8, w: 8.3, h: 4.7, objectName: nm(),
      chartColors: [P.gray, P.amber, P.green], lineSize: 3.5, lineDataSymbol: "circle", lineDataSymbolSize: 9,
      valAxisMinVal: 0, valAxisMaxVal: 1, valAxisMajorUnit: 0.25, valAxisLabelFormatCode: "0.00",
      catAxisLabelFontSize: 14, valAxisLabelFontSize: 14, catAxisLabelColor: P.muted, valAxisLabelColor: P.muted,
      catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", legendFontFace: "+mn-lt",
      valGridLine: { color: "E3E7EE", size: 0.75 }, catGridLine: { style: "none" },
      showLegend: true, legendPos: "b", legendFontSize: 15, legendColor: P.ink,
      showValAxisTitle: true, valAxisTitle: "accuracy", valAxisTitleFontSize: 14, valAxisTitleColor: P.muted, valAxisTitleFontFace: "+mn-lt",
      showCatAxisTitle: true, catAxisTitle: "position in the sequence", catAxisTitleFontSize: 14, catAxisTitleColor: P.muted, catAxisTitleFontFace: "+mn-lt",
    });
    step(2);
    box(s, "Still 1.000 at length 2048 (64×)", 8.4, 3.2, 4.2, 0.75, P.green, P.white, { size: 18, bold: true, radius: 0.12 });
    s.addNotes("Test one: the cup task itself. Five cups, one swap per token; after every token the model outputs the full arrangement — 120 options. We train on length 32 and test up to 2048. [click] Gray: an 8-layer transformer — perfect inside the training length, then it falls to chance. Amber: our hybrid trained naively — same collapse. Green: the World-State Transformer with the state loss — 1.000 at every position. [click] And it stays at 1.000 all the way to 2048, 64 times the training length. A detail that confirms the paper: inside the training length, transformers need depth — 2 layers get 0.33, 4 layers 0.88, 8 layers 1.00. Small models, d = 128; 6 seeds up to 512, 3 seeds up to 2048; chance is 0.008.");
  }

  // ====== 28 TEST 2 ======
  {
    const s = content("Our results", "Test 2: added to GPT-2, it solves 128-swap puzzles", "results");
    box(s, "“Cups: A B C D E. swap 1 3. swap 2 5. … Answer: C E A D B”", M, 1.8, 12.1, 0.55, P.panel, P.ink, { size: 15, font: "Courier New", radius: 0.1 });
    step(1);
    const cats = ["8", "16", "32", "64", "128"];
    s.addChart(pres.charts.LINE, [
      { name: "Fine-tuned GPT-2 (3× longer training)", labels: cats, values: [1.0, 0.95, 0.009, 0.007, 0.001] },
      { name: "GPT-2 + world state", labels: cats, values: [1.0, 1.0, 1.0, 1.0, 1.0] },
    ], {
      x: M - 0.1, y: 2.5, w: 7.3, h: 4.3, objectName: nm(),
      chartColors: [P.gray, P.green], lineSize: 3.5, lineDataSymbol: "circle", lineDataSymbolSize: 9,
      valAxisMinVal: 0, valAxisMaxVal: 1, valAxisMajorUnit: 0.25, valAxisLabelFormatCode: "0.00",
      catAxisLabelFontSize: 14, valAxisLabelFontSize: 14, catAxisLabelColor: P.muted, valAxisLabelColor: P.muted,
      catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", legendFontFace: "+mn-lt",
      valGridLine: { color: "E3E7EE", size: 0.75 }, catGridLine: { style: "none" },
      showLegend: true, legendPos: "b", legendFontSize: 15, legendColor: P.ink,
      showValAxisTitle: true, valAxisTitle: "all 5 cups right", valAxisTitleFontSize: 14, valAxisTitleColor: P.muted, valAxisTitleFontFace: "+mn-lt",
      showCatAxisTitle: true, catAxisTitle: "swaps (trained on 1–16)", catAxisTitleFontSize: 14, catAxisTitleColor: P.muted, catAxisTitleFontFace: "+mn-lt",
    });
    const tiles = [["1.00", "at 128 swaps (fine-tuned: 0.00)", P.green], ["18.4", "language quality kept (perplexity; controls 19.6–23.3)", P.green], ["0.01", "with the state removed", P.red]];
    tiles.forEach(([v, l, col], i) => {
      step(i + 2);
      const y = 2.6 + i * 1.35;
      rect(s, 8.1, y, 4.6, 1.2, { fill: P.panel, radius: 0.14 });
      T(s, v, { x: 8.35, y, w: 1.7, h: 1.2, fontSize: 36, bold: true, color: col, valign: "middle" });
      T(s, l, { x: 10.05, y, w: 2.5, h: 1.2, fontSize: 15, bold: true, valign: "middle" });
    });
    s.addNotes("Test two answers the paper's last direction: can we add recurrence to an already-pretrained model? We took GPT-2 small, 124 million parameters, and added the GRU state. Its projection starts at zero, so at step zero the model is exactly GPT-2. We first train the state with GPT-2 frozen, then fine-tune everything on WikiText mixed with cup puzzles in plain text, with 1 to 16 swaps. [click] The control is plain GPT-2 fine-tuned on the same mix, with the same kind of state loss read off its last layer. Even with three times more training it learns the training range and then collapses. Ours stays at 1.00. [click] At 128 swaps — 8 times the training range — ours gets 1.00, the control 0.00. [click] Language quality is kept compared with the fine-tuned controls: WikiText perplexity 18.4 versus 19.6 to 23.3. [click] And if we zero the state at test time, accuracy drops to 0.01 — the state is doing the work. This is our best variant, 2 seeds; a jointly trained variant reaches 0.99 at 128 swaps.");
  }

  // ====== 29 TEST 3 ======
  {
    const s = content("Our results", "Test 3: one model learns language and cups together", "results");
    T(s, "Trained from scratch on stories + cup puzzles (length 32)", { x: M, y: 1.75, w: 12, h: 0.45, fontSize: 18, color: P.muted });
    step(1);
    s.addChart(pres.charts.BAR, [{ name: "Cups at 64× training length", labels: ["Transformer (best setting)", "World-State"], values: [0.008, 0.994] }], {
      x: M, y: 2.35, w: 6.2, h: 4.4, barDir: "col", objectName: nm(),
      chartColors: [P.gray, P.green], barGapWidthPct: 60,
      valAxisMinVal: 0, valAxisMaxVal: 1.1, valAxisMajorUnit: 0.25, valAxisLabelFormatCode: "0.00",
      catAxisLabelFontSize: 16, valAxisLabelFontSize: 13, catAxisLabelColor: P.ink, valAxisLabelColor: P.muted,
      catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt",
      valGridLine: { color: "E3E7EE", size: 0.75 }, catGridLine: { style: "none" },
      showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 18, dataLabelFontBold: true, dataLabelColor: P.ink, dataLabelFormatCode: "0.000",
      showLegend: false, showTitle: true, title: "cup accuracy at 64× training length", titleFontSize: 16, titleColor: P.muted, titleFontFace: "+mn-lt",
    });
    step(2);
    const rx = 7.3;
    T(s, "Language perplexity (lower = better)", { x: rx, y: 2.45, w: 5.4, h: 0.4, fontSize: 16, color: P.muted });
    [["Transformer (best setting)", "3.77", P.ink], ["World-State", "3.72", P.ink], ["Language-only transformer", "3.69", P.muted]].forEach(([l, v, col], i) => {
      const y = 2.95 + i * 0.75;
      rect(s, rx, y, 5.4, 0.62, { fill: P.panel, radius: 0.1 });
      T(s, l, { x: rx + 0.25, y, w: 3.6, h: 0.62, fontSize: 18, bold: i < 2, valign: "middle", color: i < 2 ? P.ink : P.muted });
      T(s, v, { x: rx + 3.9, y, w: 1.3, h: 0.62, fontSize: 22, bold: true, color: col, align: "right", valign: "middle" });
    });
    step(3);
    box(s, "About the same language quality, but only the World-State model tracks the cups", rx, 5.4, 5.4, 1.15, P.greenL, P.greenD, { size: 19, bold: true, radius: 0.14, margin: 0.2 });
    s.addNotes("Test three is the most demanding: one model, trained from scratch, learning language — children's stories — and the cup task at the same time. Six layers, d = 384. [click] Far beyond the training length — at 64 times — the best transformer is at chance, 0.008, and the World-State model gets 0.994. [click] On language they're about the same: 3.77 for the transformer, 3.72 for ours, and 3.69 for a transformer that only learns language — so learning the cups costs us almost nothing. 'Best setting' means the cup-loss weight with the best perplexity that still learns the cups at length 32. With an even lower weight a transformer reaches 3.72 too, but then it stops learning the cups even at length 32. So on language it's a tie, not a win. [click] So: same language quality, but only our model tracks the state — at no cup-loss weight we tried did the transformer generalize beyond length 32. Two to four seeds per model.");
  }

  // ====== 30 CHECKS & LIMITS ======
  {
    const s = content("Our results", "Sanity checks and limits", "results");
    const colW = 5.85;
    T(s, "Checks", { x: M, y: 1.8, w: colW, h: 0.55, fontSize: 24, bold: true, color: P.greenD });
    ["Remove the state → chance", "Transformers at chance beyond training length", "Fresh random test sequences", "Re-weighting and longer fine-tuning don't help"].forEach((t, i) => {
      step(i + 1);
      const y = 2.5 + i * 0.95;
      rect(s, M, y, colW, 0.8, { fill: P.greenL, radius: 0.12 });
      img(s, I.check, M + 0.25, y + 0.2, 0.4, 0.4);
      T(s, t, { x: M + 0.85, y, w: colW - 1.0, h: 0.8, fontSize: 19, bold: true, valign: "middle" });
    });
    const x2 = M + colW + 0.43;
    step(5);
    T(s, "Limits", { x: x2, y: 1.8, w: colW, h: 0.55, fontSize: 24, bold: true, color: P.amberD });
    ["The state loss needs labels", "Small scale (≤ 124M parameters)", "Perplexity: a tie, not a win", "The GRU is sequential → slower"].forEach((t, i) => {
      const y = 2.5 + i * 0.95;
      rect(s, x2, y, colW, 0.8, { fill: P.amberL, radius: 0.12 });
      img(s, I.warn, x2 + 0.25, y + 0.2, 0.4, 0.4);
      T(s, t, { x: x2 + 0.85, y, w: colW - 1.0, h: 0.8, fontSize: 19, bold: true, valign: "middle" });
    });
    s.addNotes("A perfect score looked suspicious, so we checked a few things. [click] Zero the state at test time and accuracy drops to chance — the state is doing the work. [click] On the same evaluation every transformer is at chance beyond the training length, so the test isn't easy. [click] Test sequences are fresh random swaps, 120 classes — nothing to memorize. [click] And the controls fail: re-weighting the losses, three times longer fine-tuning, several seeds — no length generalization without the state loss. One caveat: on the synthetic task, a wider GRU state also works when attention is off early. Also, the cup task is a finite-state machine that a recurrent net can represent exactly — so the result is plausible, not magic; in practice the GRU drifts unless it's trained directly. [click] The limits: the state loss needs labels for the state — here the task's own labels, but a real language model has none; the scale is small; on language modeling it's a tie, not a win; and the GRU is sequential, so training is slower.");
  }

  // ====== 31 TAKEAWAYS ======
  {
    const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Wrap-up" });
    T(s, "Takeaways", { x: M, y: 0.7, w: 8, h: 0.8, fontSize: 40, bold: true, color: P.white });
    const rows = [
      ["The paper", "Information only flows up, so the state runs out of depth. The fix is the right kind of recurrence.", "AEB4CC"],
      ["Ours", "A small recurrent state at the bottom plus a state loss tracks state 8–64× past the training length.", P.greenBright],
      ["Next", "State losses without labels, larger scale, comparison with DeltaNet and RWKV-7", "F5C46B"],
    ];
    rows.forEach(([a, b, col], i) => {
      step(i + 1);
      const y = 2.0 + i * 1.5;
      T(s, a, { x: M, y, w: 2.6, h: 1.2, fontSize: 24, bold: true, color: col });
      T(s, b, { x: M + 2.8, y, w: 9.3, h: 1.25, fontSize: 22, color: P.white });
    });
    s.addNotes("To wrap up. [click] The paper: in a transformer, information only flows up, so a running state climbs the stack and runs out of depth. Chain-of-thought patches it; the real fix is recurrence — of the right kind, with an expressive update. [click] Our extension: put a small recurrent state at the bottom of the network and train it directly. We get near-perfect state tracking far beyond the training length — 64 times on the synthetic task and inside a language model trained from scratch, and 8 times inside a pretrained GPT-2 — at almost no cost in perplexity. [click] Next steps: state objectives that don't need labels, larger scale, and a head-to-head comparison with DeltaNet and RWKV-7.");
  }

  // ====== 32 THANK YOU ======
  {
    const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Wrap-up" });
    s.addText("Thank you!", { placeholder: "title" });
    T(s, "Questions?", { x: M, y: 3.6, w: 7, h: 0.9, fontSize: 36, bold: true, color: P.greenBright });
    T(s, "Maximilian Bershtman & Shir Ben Meir", { x: M, y: 6.3, w: 8, h: 0.4, fontSize: 16, color: "AEB4CC" });
    const g = grid(s, { x: 8.9, y: 1.7, cols: 6, rows: 5, cw: 0.5, ch: 0.42, gx: 0.12, gy: 0.12, fill: P.navy2, line: "3A4170" });
    for (let c = 0; c < 6; c++) {
      const b = g.pos(c, 0), y = 1.7 + g.h + 0.35;
      rect(s, b.x, y, 0.5, 0.42, { fill: P.green, radius: 0.06 });
      if (c < 5) arrow(s, b.x + 0.5, y + 0.21, b.x + 0.62, y + 0.21, { color: P.greenBright, width: 1.5 });
      arrow(s, b.x + 0.25, y, b.x + 0.25, b.y + b.h + 0.02, { color: P.greenBright, width: 1.25 });
    }
    s.addNotes("Thank you — we're happy to take questions.");
  }

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})().catch((e) => { console.error(e); process.exit(1); });
