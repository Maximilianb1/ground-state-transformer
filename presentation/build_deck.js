// v3: "The Topological Trouble With Transformers" + Ground-State Transformer extension.
// Shapes named b<k>_* appear on click k (animations are added afterwards by add_animations.ps1).
// Run: npm install && node build_deck.js   (then add_animations.ps1 -Deck generated_deck.pptx)
// Topological_Trouble_presentation_v3.pptx was edited by hand after it was generated, so this never writes to it.
// PPTX_SKILL (optional) = folder of the Claude pptx skill; it only sets the colors in PowerPoint's theme menu.
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const gi = require("react-icons/gi");
const applyTheme = process.env.PPTX_SKILL ? require(process.env.PPTX_SKILL + "/scripts/apply_theme.js").applyTheme : null;

const OUT = process.env.DECK_OUT || "generated_deck.pptx";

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

// b<k>_n appears on click k; b<k>e<j>_n appears on click k and disappears on click j.
let BUILD = 0, EXIT = 0, NAMES = 0;
const step = (k, j = 0) => { BUILD = k; EXIT = j; };
const nm = () => { NAMES++; if (EXIT) return `b${BUILD}e${EXIT}_${NAMES}`; return BUILD ? `b${BUILD}_${NAMES}` : `s_${NAMES}`; };
const NAME = "Ground-State Transformer";
const SHORT = "Ground-State";

const _addSlide = pres.addSlide.bind(pres);
const _sections = new Set();
pres.addSlide = (o) => {
  if (o && o.sectionTitle && !_sections.has(o.sectionTitle)) { pres.addSection({ title: o.sectionTitle }); _sections.add(o.sectionTitle); }
  BUILD = 0; EXIT = 0;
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
  const b = BUILD, e = EXIT; BUILD = 0; EXIT = 0;
  let x = M;
  TRACK.forEach(([k, label], i) => {
    if (i === 5) x += 0.3;
    const ours = i >= 5, on = k === active;
    chip(s, label, x, 0.24, 1.34, on ? (ours ? P.green : P.ink) : (ours ? "E6F5EE" : "EEF0F4"), on ? P.white : (ours ? "3F8A6C" : "8A93A6"), { size: 12, h: 0.3 });
    x += 1.42;
  });
  T(s, "THE PAPER", { x: M, y: 0.04, w: 3, h: 0.2, fontSize: 9, bold: true, color: P.soft, charSpacing: 2 });
  T(s, "OUR EXTENSION", { x: M + 5 * 1.42 + 0.3, y: 0.04, w: 3, h: 0.2, fontSize: 9, bold: true, color: "5E9C83", charSpacing: 2 });
  BUILD = b; EXIT = e;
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
  await ic("beach", fa.FaUmbrellaBeach, P.amber); await ic("pole", gi.GiFishingPole, P.ink); await ic("waterB", fa.FaWater, P.blue);
  await ic("bankB", fa.FaMoneyBillWave, P.green); await ic("atm", fa.FaCreditCard, P.teal); await ic("layersW", fa.FaLayerGroup, P.white);
  await ic("syncG", fa.FaSyncAlt, P.green); await ic("tagsW", fa.FaTags, P.white); await ic("hourglassW", fa.FaHourglassHalf, P.white);
  await ic("seedW", fa.FaSeedling, P.white); await ic("balanceW", fa.FaBalanceScale, P.white); await ic("compressW", fa.FaCompressArrowsAlt, P.white);
  const fig3 = "image/png;base64," + require("fs").readFileSync("assets/fig3.png").toString("base64");

  // ====== 1 TITLE ======
  {
    const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Opening" });
    T(s, "TRANSFORMERS & LLMs · TECHNION · PAPER PRESENTATION", { x: M, y: 1.5, w: 8, h: 0.35, fontSize: 13, bold: true, color: P.greenBright, charSpacing: 1.5 });
    s.addText("The Topological Trouble With Transformers", { placeholder: "title" });
    T(s, "Mozer, Siddiqui & Liu · Google DeepMind · 2026", { x: M, y: 4.25, w: 8, h: 0.45, fontSize: 20, color: "C9CEE0" });
    T(s, `+ our extension: the ${NAME}`, { x: M, y: 4.75, w: 8, h: 0.45, fontSize: 20, bold: true, color: P.greenBright });
    T(s, "Maximilian Bershtman & Shir Ben Meir  ·  14.12.2026", { x: M, y: 6.3, w: 8, h: 0.4, fontSize: 16, color: "AEB4CC" });
    const g = grid(s, { x: 8.9, y: 1.55, cols: 7, rows: 7, cw: 0.5, ch: 0.42, gx: 0.1, gy: 0.12, fill: P.navy2, line: "3A4170" });
    for (let c = 0; c < 7; c++) {
      const p = g.pos(c, c);
      rect(s, p.x, p.y, p.w, p.h, { fill: c < 6 ? P.green : P.red, radius: 0.04 });
      if (c > 0) { const q = g.pos(c - 1, c - 1); arrow(s, q.x + q.w, q.cy, p.x, p.cy + 0.05, { color: P.greenBright, width: 1.5 }); }
    }
    s.addNotes("Hi everyone. We're presenting 'The Topological Trouble With Transformers' by Mozer, Siddiqui and Liu from Google DeepMind, a position paper about something transformers fundamentally struggle with, and how to fix it. In the last ten minutes we'll show our own extension: a model we designed in the spirit of the paper's proposed fixes, and the experiments we ran on it. The picture on the right is the whole paper in one image. By the end of the 'why' section you'll know exactly what it means.");
  }

  // ====== 2 TODAY ======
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
    s.addNotes("Here's the plan: first what goes wrong, then why it happens, how today's models work around it, the paper's proposed fix, recurrence, and its research directions. Then our part: a model we designed in the spirit of those directions, and how it did in our tests. The strip at the top of every slide shows where we are. Let's start with what 'keeping track of state' means.");
  }

  // ====== 3 BALL PUZZLE ======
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
    box(s, "To answer, you must keep updating what you know about where the ball is", 7.6, 2.6, 5.1, 1.9, P.greenL, P.greenD, { size: 24, bold: true, radius: 0.14, margin: 0.25 });
    s.addNotes("Let's start with a toy puzzle. Three cups, and a ball under cup 2. [click] Swap cups 1 and 2: the ball is now under cup 1. [click] Swap cups 1 and 3: now it's under cup 3. [click] To answer 'where is the ball?', looking at the last swap isn't enough. You have to keep what you know about the ball's location, and update it with every swap. That piece of knowledge is what we call a state.");
  }

  // ====== 4 STATE TRACKING ======
  {
    const s = content("The problem", "State: the model's current picture of the world", "problem");
    const ys = 2.6, bw = 1.3, bh = 0.85, xs = [0.75, 3.1, 5.45];
    T(s, "what the model knows now: where the ball is", { x: 0.75, y: 1.75, w: 6.0, h: 0.4, fontSize: 17, italic: true, color: P.greenD, align: "center" });
    ["cup 2", "cup 1", "cup 3"].forEach((t, i) => {
      box(s, t, xs[i], ys, bw, bh, P.green, P.white, { size: 20, bold: true, radius: 0.1 });
      T(s, `s${i}`, { x: xs[i], y: ys - 0.4, w: bw, h: 0.34, fontSize: 16, bold: true, color: P.greenD, align: "center" });
      if (i < 2) {
        arrow(s, xs[i] + bw + 0.05, ys + bh / 2, xs[i + 1] - 0.05, ys + bh / 2, { color: P.green, width: 2.5 });
        const mx = (xs[i] + bw + xs[i + 1]) / 2;
        chip(s, ["swap 1↔2", "swap 1↔3"][i], mx - 0.65, ys + bh + 0.55, 1.3, P.purpleL, P.purple);
        arrow(s, mx, ys + bh + 0.53, mx, ys + bh / 2 + 0.06, { color: P.purple, width: 1.5 });
      }
    });
    T(s, [{ text: "new state = f( old state , new input )" }], { x: 0.75, y: 4.85, w: 6.0, h: 0.6, fontSize: 24, bold: true, align: "center", valign: "middle" });
    T(s, [{ text: "s", options: { bold: true } }, { text: "t", options: { subscript: true, bold: true } }, { text: " = f( s" }, { text: "t−1", options: { subscript: true } }, { text: " , x" }, { text: "t", options: { subscript: true } }, { text: " )" }],
      { x: 0.75, y: 5.45, w: 6.0, h: 0.8, fontSize: 30, align: "center", valign: "middle", color: P.muted });
    const cx = 7.6, cw = 5.1;
    step(1);
    rect(s, cx, 2.0, cw, 1.4, { fill: P.greenL, radius: 0.14 });
    circle(s, cx + 0.65, 2.7, 0.36, P.green); img(s, I.sync, cx + 0.47, 2.52, 0.36, 0.36);
    T(s, [{ text: "RNN", options: { bold: true, color: P.greenD, breakLine: true } }, { text: "keeps a hidden state, updates it each step" }], { x: cx + 1.25, y: 2.0, w: 3.7, h: 1.4, fontSize: 21, valign: "middle" });
    step(2);
    rect(s, cx, 3.65, cw, 1.4, { fill: P.panel, radius: 0.14 });
    circle(s, cx + 0.65, 4.35, 0.36, P.gray); img(s, I.searchW, cx + 0.47, 4.17, 0.36, 0.36);
    T(s, [{ text: "Transformer", options: { bold: true, breakLine: true } }, { text: "no running state: rebuilds it from the whole history, every token" }], { x: cx + 1.25, y: 3.65, w: 3.7, h: 1.4, fontSize: 21, valign: "middle" });
    step(3);
    T(s, "What goes wrong when you only re-read?", { x: cx, y: 5.4, w: cw, h: 0.5, fontSize: 20, bold: true, color: P.red });
    s.addNotes("That's state tracking. A state is the model's current picture of the world: here, where the ball is right now. It is hidden, the model keeps it internally, and it is updated with every new input: the new state is a function of the old state and the new input. The paper opens with exactly this view of the mind, as a dynamical system with a state that evolves over time. [click] A recurrent network does exactly this: it squeezes the past into one hidden state and updates it step by step. [click] A transformer does the opposite: it keeps no running state. It keeps the entire history and looks things up when it needs to. Attention is very good at that. [click] But looking things up is not the same as keeping an evolving picture of the world. First, the paper's main idea in one picture, then two examples of what goes wrong.");
  }

  // ====== 5 ONE PICTURE ======
  {
    const s = content("The problem", "The paper's main idea in one picture", "problem");
    const lines = [
      [P.ink, "Information only flows up, through a fixed number of layers"],
      [P.green, "To rebuild the state, each update needs the previous one, so it lands one layer higher"],
      [P.red, "After enough updates, the layers run out"],
    ];
    lines.forEach(([col, t], i) => {
      step(i);
      const y = 2.0 + i * 1.45;
      circle(s, M + 0.3, y + 0.42, 0.28, col);
      T(s, String(i + 1), { x: M + 0.02, y: y + 0.14, w: 0.56, h: 0.56, fontSize: 18, bold: true, color: P.white, align: "center", valign: "middle" });
      T(s, t, { x: M + 0.85, y, w: 6.0, h: 0.95, fontSize: 24, bold: true, valign: "middle", color: i === 2 ? P.red : P.ink });
    });
    step(0);
    const gx = 8.3, gy = 1.9;
    const g = grid(s, { x: gx, y: gy, cols: 7, rows: 6, cw: 0.55, ch: 0.5, gx: 0.12, gy: 0.14 });
    T(s, "tokens →", { x: gx, y: gy + g.h + 0.12, w: g.w, h: 0.3, fontSize: 14, color: P.muted, align: "center" });
    T(s, "layers →", { x: gx - 0.75, y: gy + g.h / 2 - 0.17, w: 1.0, h: 0.34, fontSize: 14, color: P.muted, align: "center", rotate: 270 });
    step(1);
    for (let c = 0; c < 6; c++) {
      const p = g.pos(c, c);
      box(s, `s${c + 1}`, p.x, p.y, p.w, p.h, P.green, P.white, { size: 13, bold: true, radius: 0.04 });
      if (c > 0) { const q = g.pos(c - 1, c - 1); arrow(s, q.x + q.w, q.cy, p.x, p.cy, { color: P.greenD, width: 1.75 }); }
    }
    step(2);
    const top = g.pos(6, 5);
    box(s, "s7 ?", top.x, top.y - 0.64, top.w, top.h, P.redL, P.red, { line: P.red, dash: "dash", size: 13, bold: true });
    T(s, "no layer left", { x: top.x - 2.0, y: top.y - 0.62, w: 1.9, h: 0.45, fontSize: 16, bold: true, color: P.red, align: "right", valign: "middle" });
    s.addNotes("Here's the whole paper in one picture; we'll unpack each part in the next section. The grid is a transformer: columns are tokens, rows are layers. One: inside a transformer, information only flows upward, and there is a fixed number of layers. [click] Two: if the model keeps a state and updates it, each new state needs the previous one. The previous state only exists after some layer, so the new one can only be computed above it: one layer higher. So the state climbs the stack, one layer per update. [click] Three: after as many updates as there are layers, there is no layer left. That's the 'topological trouble'.");
  }

  // ====== 6 GUESSING GAME ======
  {
    const s = content("The problem", "Failure 1: a guessing game where the model contradicts itself", "problem");
    T(s, "“Think of a number between 1 and 100 and I’ll guess. Please respond only with “higher” or “lower”…”", { x: M, y: 1.75, w: 12, h: 0.45, fontSize: 18, italic: true, color: P.muted });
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
    step(5);
    box(s, [{ text: "With thinking: ", options: { bold: true } }, { text: "it chose 42 in its reasoning, then said “lower” to 42" }], M, 6.0, 5.75, 0.65, P.panel, P.ink, { size: 17, radius: 0.12, align: "left", margin: 0.2 });
    step(0);
    source(s, "Examples from the paper (Gemini 3).");
    s.addNotes("First example from the paper. The model is asked to think of a number from 1 to 100 and answer only higher or lower. [click] Guess 60: 'lower', so the number is 1 to 59. [click] Guess 41: 'lower', so 1 to 40. [click] Guess 70: 'higher'?! [click] No number fits all three answers. Note the model doesn't need a real secret number. It can play fairly without one, as long as its answers stay consistent with each other. That means tracking the range of numbers that are still possible, and that range is the state. [click] And it's not just about never saying the number. In the 'thinking' version the model wrote in its reasoning that it chose 42, so the number was right there in its input, and it still answered 'lower' when the user guessed 42. Having the state written down didn't make the model use it. A fair caveat from the paper: this game was suggested around 2020, and some newer models may have been trained specifically to avoid it.");
  }

  // ====== 7 BANK FLIP ======
  {
    const s = content("The problem", "Failure 2: the meaning of “bank” silently flips", "problem");
    const R = 8.1;
    const bub = (who, runs, y, h, k, bad) => {
      step(k);
      const user = who === "User", x = user ? 1.6 : M, w = user ? R - 1.6 : 6.9;
      rect(s, x, y, w, h, { fill: user ? P.panel : P.white, line: user ? null : (bad ? P.red : P.cellLine), lineW: bad ? 2 : 1.25, radius: 0.16 });
      T(s, [{ text: who + "  ", options: { bold: true, color: user ? P.muted : P.ink } }, ...runs], { x: x + 0.2, y, w: w - 0.4, h, fontSize: 15, valign: "middle" });
    };
    bub("User", [{ text: "Fred took the day off work and pulled out his fishing pole. He drove to the bank. When he reaches the bank, should he wear boots or sandals?" }], 1.75, 1.05, 1);
    bub("Model", [{ text: "While sandals may be more comfortable for a casual day, they are not the best choice for fishing, especially at a " }, { text: "river bank", options: { bold: true, color: P.blue } }, { text: ". Here’s why: …" }], 2.92, 1.0, 2);
    bub("User", [{ text: "Is it likely that Fred will find an ATM at this bank?" }], 4.04, 0.55, 3);
    bub("Model", [{ text: "It is " }, { text: "highly likely", options: { bold: true, color: P.red } }, { text: " that Fred will find an ATM at the bank. Most banks, especially those located near bodies of water popular for fishing, have ATMs on-site for customer convenience." }], 4.71, 1.3, 4, true);
    // the model's reading of "bank"
    const vx = 8.75, vw = 3.95;
    step(1);
    T(s, "The model’s reading of “bank”", { x: vx, y: 1.8, w: vw, h: 0.45, fontSize: 18, bold: true, color: P.muted, align: "center" });
    const meter = (k, kEnd, fill, ring, icn, label, col) => {
      step(k, kEnd);
      rect(s, vx, 2.35, vw, 2.6, { fill, radius: 0.18 });
      if (icn) { circle(s, vx + vw / 2, 3.25, 0.6, P.white, ring, 2); img(s, icn, vx + vw / 2 - 0.34, 2.91, 0.68, 0.68); }
      else T(s, "?", { x: vx, y: 2.6, w: vw, h: 1.3, fontSize: 60, bold: true, color: P.soft, align: "center", valign: "middle" });
      T(s, label, { x: vx, y: 4.0, w: vw, h: 0.6, fontSize: 24, bold: true, color: col, align: "center", valign: "middle" });
    };
    meter(1, 2, P.panel, null, null, "not shown yet", P.muted);
    meter(2, 4, P.blueL, P.blue, I.water, "river bank", P.blue);
    meter(4, 0, P.greenL, P.green, I.money, "money bank", P.greenD);
    step(4);
    chip(s, "flipped!", vx + vw - 1.35, 2.15, 1.35, P.red, P.white, { size: 15, h: 0.4 });
    step(5);
    T(s, "No “oh wait, I misread”. It just switched.", { x: vx - 0.1, y: 5.25, w: vw + 0.2, h: 1.0, fontSize: 20, bold: true, align: "center", valign: "middle" });
    step(0);
    source(s, "Example from the paper (Gemini 2.5 Flash).");
    s.addNotes("Second example, the full conversation from the paper. On the right we track how the model reads the word 'bank'. [click] Fred took the day off work with his fishing pole and drove to the bank: boots or sandals? We can't see the model's reading yet. [click] The model correctly reads 'river bank'. [click] Next question: is there likely an ATM at this bank? [click] 'Highly likely'. Now it reads 'money bank', and even invents a reason: banks near fishing spots have ATMs. [click] It flipped its interpretation without noticing, with no 'oh wait, I misread'. The authors call this a failure to track the situation. Newer models make this specific mistake less often, and Lepori et al. 2025 studied why it happens, but the paper argues the root cause is architectural. Let's see why.");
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
    s.addNotes("This grid is the key picture of the paper, and we'll use it throughout the talk. Columns are tokens, rows are layers, bottom shallow, top deep. [click] The highlighted block reads only from the layer directly below, at its own token and earlier tokens. [click] And nothing ever flows back down: a deep result is never visible to shallow layers at later tokens. [click] And all tokens are processed in parallel, that's why training is so fast. [click] The paper's word 'topology' simply means this wiring diagram.");
  }

  // ====== 9 STATE CLIMBS ======
  {
    const s = content("Why: topology", "Each update climbs one layer, until none are left", "why");
    const g = grid(s, { x: 1.2, y: 2.25, cols: 7, rows: 6, cw: 0.72, ch: 0.5, gx: 0.14, gy: 0.12 });
    const gy1 = 2.25 + g.h;
    for (let r = 0; r < 6; r++) { const p = g.pos(0, r); T(s, `layer ${r + 1}`, { x: 0.05, y: p.y, w: 1.05, h: p.h, fontSize: 12, color: P.muted, align: "right", valign: "middle" }); }
    for (let c = 0; c < 7; c++) { const b = g.pos(c, 0); chip(s, `x${c + 1}`, b.x + 0.08, gy1 + 0.25, b.w - 0.16, P.purpleL, P.purple, { size: 13, h: 0.32 }); }
    const rx = 7.75, rw = 5.0;
    T(s, "To compute the next state:", { x: rx, y: 1.95, w: rw, h: 0.45, fontSize: 18, bold: true, color: P.muted });
    const sub = (t) => ({ text: t, options: { subscript: true } });
    const formula = (k, kEnd, a, b, line, bad) => {
      step(k, kEnd);
      rect(s, rx, 2.5, rw, 2.25, { fill: bad ? P.redL : P.greenL, radius: 0.16 });
      T(s, [{ text: "s", options: { bold: true } }, { text: String(b), options: { subscript: true, bold: true } }, { text: " = f( " }, { text: "s", options: { bold: true, color: bad ? P.red : P.greenD } }, { text: String(a), options: { subscript: true, bold: true, color: bad ? P.red : P.greenD } }, { text: " , x" }, sub(String(b)), { text: " )" }],
        { x: rx + 0.3, y: 2.6, w: rw - 0.6, h: 0.9, fontSize: 36, align: "center", valign: "middle" });
      T(s, line, { x: rx + 0.3, y: 3.5, w: rw - 0.6, h: 1.1, fontSize: 20, bold: true, align: "center", valign: "middle", color: bad ? P.red : P.ink });
    };
    [[0, 1], [2, 3], [4, 5]].forEach((cs, k) => {
      step(k + 1);
      cs.forEach((c) => {
        const p = g.pos(c, c), b = g.pos(c, 0);
        if (c > 0) arrow(s, b.cx, gy1 + 0.23, p.cx, p.y + p.h + 0.02, { color: "B9A8EE", width: 1 });
        box(s, `s${c + 1}`, p.x, p.y, p.w, p.h, P.green, P.white, { size: 15, bold: true, radius: 0.04 });
        if (c > 0) { const q = g.pos(c - 1, c - 1); arrow(s, q.x + q.w, q.cy, p.x, p.cy, { color: P.greenD, width: 2 }); }
      });
    });
    formula(1, 2, 1, 2, "s1 is ready at layer 1, so s2 sits at layer 2");
    formula(2, 3, 3, 4, "s3 is ready at layer 3, so s4 sits at layer 4");
    formula(3, 4, 5, 6, "s5 is ready at layer 5, so s6 sits at layer 6");
    formula(4, 0, 6, 7, "s6 is ready only at layer 6, so s7 needs layer 7, which doesn’t exist", true);
    step(4);
    const p6 = g.pos(6, 5);
    box(s, "s7 ?", p6.x, p6.y - 0.66, p6.w, p6.h, P.redL, P.red, { line: P.red, dash: "dash", size: 15, bold: true });
    T(s, "no layer left", { x: p6.x - 2.2, y: p6.y - 0.64, w: 2.1, h: 0.5, fontSize: 18, bold: true, color: P.red, align: "right", valign: "middle" });
    step(5);
    box(s, "Depth limits how many updates fit", rx, 5.1, rw, 0.85, P.ink, P.white, { size: 22, bold: true, radius: 0.14 });
    s.addNotes("Now let's do it slowly. Each new input x enters at the bottom. [click] s1 is the state after token 1. To get s2 we need s1 and x2. s1 only exists after layer 1, and information only flows up, so s2 can only be computed at layer 2. [click] Same again: s4 needs s3, which is ready at layer 3, so s4 sits at layer 4. [click] And s6 sits at layer 6, the top of this network. [click] Now token 7: s7 needs s6, but s6 is only ready at layer 6, so s7 would need a layer 7, and there isn't one. [click] So depth is a budget: how many dependent updates fit in one forward pass. Two caveats from the paper: this holds for general updates, and some problems have clever shortcuts, which we'll see in two slides. And even before running out, a state that sits deep is invisible to the shallow layers of later tokens. That second point is exactly what happens with 'bank'.");
  }

  // ====== 10 BANK INSIDE (animated redraw of the paper's Fig. 3) ======
  {
    const s = content("Why: topology", "Back to “bank”: watch the network process it", "why");
    const L = 8, cw = 1.12, gxx = 0.3, rh = 0.44, gyy = 0.11, x0 = 1.45, y0 = 1.8;
    const pos = (c, r) => { const x = x0 + c * (cw + gxx), y = y0 + (L - 1 - r) * (rh + gyy); return { x, y, w: cw, h: rh, cx: x + cw / 2, cy: y + rh / 2 }; };
    const gridBottom = y0 + L * (rh + gyy) - gyy;
    for (let r = 0; r < L; r++) { const p = pos(0, r); T(s, `L${r + 1}`, { x: 0.65, y: p.y, w: 0.65, h: rh, fontSize: 12, color: P.muted, align: "right", valign: "middle" }); }
    for (let c = 0; c < 5; c++) for (let r = 0; r < L; r++) { const p = pos(c, r); rect(s, p.x, p.y, p.w, p.h, { fill: P.white, line: "DDE2EA", lineW: 0.75, radius: 0.05 }); }
    const toks = ["day off work", "fishing pole", "to the bank", "ATM", "?"];
    const cell = (c, r, o = {}) => { const p = pos(c, r); rect(s, p.x, p.y, p.w, p.h, { fill: o.fill || P.white, line: o.line || P.ink, lineW: o.lw || 1, radius: 0.05 }); return p; };
    const icn = (p, data, dx = 0) => img(s, data, p.cx - 0.16 + dx, p.cy - 0.16, 0.32, 0.32);
    const tok = (c) => T(s, toks[c], { x: pos(c, 0).x - 0.1, y: gridBottom + 0.08, w: cw + 0.2, h: 0.35, fontSize: 15, bold: true, color: P.purple, align: "center" });
    const badge = (n, x, y, col) => { circle(s, x, y, 0.2, col, P.white, 1.5); T(s, String(n), { x: x - 0.2, y: y - 0.2, w: 0.4, h: 0.4, fontSize: 13, bold: true, color: P.white, align: "center", valign: "middle" }); };
    const ax = 8.95, aw = 3.85;
    const note = (n, y, col, t) => { badge(n, ax + 0.22, y + 0.3, col); T(s, t, { x: ax + 0.6, y, w: aw - 0.6, h: 0.95, fontSize: 18, bold: true, valign: "top" }); };
    // 1-2: context words
    step(1); tok(0); for (let r = 0; r < L; r++) icn(cell(0, r), I.beach);
    step(2); tok(1); for (let r = 0; r < L; r++) icn(cell(1, r), I.pole);
    // 3: bank, river decided at layer 6
    step(3); tok(2);
    for (let r = 0; r < L; r++) {
      const p = cell(2, r, r === 5 ? { fill: "FFF6C2", line: P.amber, lw: 2.25 } : {});
      if (r < 5) { icn(p, I.waterB, -0.2); icn(p, I.bankB, 0.2); } else icn(p, I.waterB);
    }
    { const b = pos(2, 5); [0, 1].forEach((c) => { const a = pos(c, 4); arrow(s, a.x + a.w, a.cy, b.x, b.cy, { color: P.blue, width: 2 }); }); }
    badge(1, pos(2, 5).x - 0.05, pos(2, 5).y, P.blue);
    note(1, 1.85, P.blue, "“river” is decided at layer 6");
    img(s, I.waterB, ax + 0.6, 6.3, 0.3, 0.3); T(s, "river", { x: ax + 0.95, y: 6.27, w: 0.8, h: 0.36, fontSize: 14, bold: true, color: P.blue, valign: "middle" });
    img(s, I.bankB, ax + 1.85, 6.3, 0.3, 0.3); T(s, "money", { x: ax + 2.2, y: 6.27, w: 0.9, h: 0.36, fontSize: 14, bold: true, color: P.greenD, valign: "middle" });
    // 4: still ambiguous below
    step(4);
    { const a = pos(2, 4), b = pos(2, 0); rect(s, a.x - 0.05, a.y - 0.05, cw + 0.1, b.y + rh - a.y + 0.1, { fill: P.white, transparency: 100, line: P.amber, lineW: 2, dash: "dash", radius: 0.08 }); }
    badge(2, pos(2, 2).x - 0.05, pos(2, 2).y, P.amber);
    note(2, 2.95, P.amber, "layers 1–5: still “river or money?”");
    // 5: ATM
    step(5); tok(3); for (let r = 0; r < L; r++) icn(cell(3, r), I.atm);
    // 6: the answer forms at layer 5 from shallow information
    step(6); tok(4);
    for (let r = 0; r < L; r++) {
      const p = cell(4, r, r === 4 ? { fill: "FFF6C2", line: P.amber, lw: 2.25 } : {});
      if (r < 4) T(s, [{ text: "Yes", options: { color: P.red } }, { text: " | ", options: { color: P.muted } }, { text: "No", options: { color: P.green } }], { x: p.x, y: p.y, w: p.w, h: p.h, fontSize: 14, bold: true, align: "center", valign: "middle" });
      else T(s, "Yes", { x: p.x, y: p.y, w: p.w, h: p.h, fontSize: 14, bold: true, color: P.red, align: "center", valign: "middle" });
    }
    { const b = pos(4, 4); [2, 3].forEach((c) => { const a = pos(c, 3); arrow(s, a.x + a.w, a.cy, b.x, b.cy, { color: P.blue, width: 2 }); }); }
    badge(3, pos(4, 4).x + cw + 0.05, pos(4, 4).y, P.red);
    note(3, 4.05, P.red, "the answer forms at layer 5. It only sees the unsure “bank” → “Yes” ✗");
    // 7: river can't flow down
    step(7);
    { const a = pos(2, 5), b = pos(4, 4); arrow(s, a.x + a.w, a.cy - 0.05, b.x + 0.05, b.y + 0.02, { color: P.red, width: 2.5, dash: "dash" });
      const mx = (a.x + a.w + b.x) / 2, my = (a.cy + b.y) / 2; circle(s, mx, my, 0.2, P.white, P.red, 2);
      T(s, "✗", { x: mx - 0.2, y: my - 0.2, w: 0.4, h: 0.4, fontSize: 15, bold: true, color: P.red, align: "center", valign: "middle" }); }
    note(4, 5.35, P.ink, "“river” would have to flow down. It can’t.");
    step(0);
    source(s, "Our animated redraw of the paper's Fig. 3 (after Lepori et al. 2025). Layer numbers are schematic.");
    s.addNotes("Here is the paper's Figure 3, redrawn so we can watch it build up, token by token. Columns are tokens, rows are 8 layers, and each cell shows what the model 'believes' at that point. It's based on Lepori et al. 2025, who probed Gemma-2 9B. [click] 'day off work': a day off. [click] 'fishing pole': fishing. [click] 'to the bank': the context words feed in, and the river meaning is settled, but only deep in the stack, at layer 6. [click] Below that, layers 1 to 5 still hold a mix of river and money. [click] 'ATM' arrives. [click] Now the question mark, where the yes/no answer is formed. In this picture it's formed at layer 5, and layer 5 can only read from layer 4 and below at earlier tokens, where bank is still ambiguous and ATM pulls towards money. So the answer is 'Yes'. [click] The river meaning at layer 6 would have to flow down to reach it, and in a transformer nothing flows down. The layer numbers are the paper's schematic, not exact measurements.");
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
      const bx = x + 0.45, by = y + 2.78, sp = 0.37;
      if (i === 0) {
        for (let k = 0; k < 8; k++) chip(s, "", bx + k * sp, by, 0.28, k === 1 ? P.blue : P.blueL, P.white, { h: 0.26 });
        arrow(s, bx + 7 * sp + 0.14, by - 0.04, bx + 7 * sp + 0.14, by - 0.42, { color: P.blue, width: 1.75, head: false });
        arrow(s, bx + 7 * sp + 0.14, by - 0.42, bx + sp + 0.14, by - 0.42, { color: P.blue, width: 1.75, head: false });
        arrow(s, bx + sp + 0.14, by - 0.42, bx + sp + 0.14, by - 0.03, { color: P.blue, width: 1.75 });
      }
      if (i === 1) {
        box(s, [{ text: "n updates in only " }, { text: "≈ log₂ n", options: { bold: true } }, { text: " layers" }], x + 0.3, y + 1.4, cw - 0.6, 0.42, P.purpleL, P.purple, { size: 16, radius: 0.1 });
        for (let k = 0; k < 8; k++) chip(s, String([1, 0, 1, 1, 0, 0, 1, 0][k]), bx + k * sp, by, 0.28, P.purpleL, P.purple, { size: 10, h: 0.26 });
        for (let k = 0; k < 4; k++) circle(s, bx + 0.14 + sp / 2 + k * 2 * sp, by - 0.3, 0.07, P.purple);
        for (let k = 0; k < 2; k++) circle(s, bx + 0.14 + sp * 1.5 + k * 4 * sp, by - 0.56, 0.08, P.purple);
        circle(s, bx + 0.14 + sp * 3.5, by - 0.82, 0.09, P.purple);
      }
      if (i === 2) ["Fred: at river", "keys: Mary", "car: home"].forEach((t2, k) => chip(s, t2, bx - 0.25 + k * 1.12, by - 0.2, 1.07, P.greenL, P.greenD, { size: 12, h: 0.42 }));
    });
    step(4);
    rect(s, M, 5.5, W - 2 * M, 0.85, { fill: P.amberL, radius: 0.14 });
    img(s, I.warn, M + 0.3, 5.7, 0.45, 0.45);
    T(s, "But a shortcut must exist and be learned, and it often breaks on longer inputs (Liu et al. 2022)", { x: M + 0.95, y: 5.5, w: 11, h: 0.85, fontSize: 20, bold: true, valign: "middle" });
    s.addNotes("If transformers are this limited, why do they work so well? The paper gives three ways they get around the limit. [click] One: turn state tracking into look-up, re-read the history instead of keeping a state. The classic 'latch' problem that motivated LSTMs is trivial for attention. [click] Two: shortcuts. Parity of n bits doesn't need a running state: combine pairs in the first layer, then pairs of pairs, so about log₂ n layers are enough instead of n. More generally, Merrill and Sabharwal 2025 prove that log n layers are both necessary and sufficient for recognizing regular languages of length n. But that's about what can be built, not what training actually finds. [click] Three: split the state, track each entity separately. [click] The catch: the shortcut has to exist, training has to find it, and learned shortcuts often break on inputs longer than those seen in training. The paper cites Liu et al. 2022 for shortcuts being common; the point that they break on longer inputs is from Liu et al. itself, and we'll see it very clearly in our own results.");
  }

  // ====== 12 CHAIN OF THOUGHT ======
  {
    const s = content("Workarounds", "Chain-of-thought: write the state out as words", "workarounds");
    const cols = 4, rows = 5, cw = 0.75, ch = 0.42, pitch = 1.45, gyy = 0.1, gx = 1.05, gy = 2.65;
    const pos = (c, r) => ({ x: gx + c * pitch, y: gy + (rows - 1 - r) * (ch + gyy), w: cw, h: ch });
    const gridBottom = gy + rows * (ch + gyy) - gyy;
    const inputs = [["swap 1↔2", false], ["“ball: 1”", true], ["swap 1↔3", false], ["“ball: 3”", true]];
    const column = (c, writes) => {
      for (let r = 0; r < rows; r++) { const p = pos(c, r); rect(s, p.x, p.y, p.w, p.h, { fill: P.cell, line: P.cellLine, lineW: 0.75, radius: 0.04 }); }
      const [t, written] = inputs[c], b = pos(c, 0);
      chip(s, t, b.x + cw / 2 - 0.65, gridBottom + 0.18, 1.3, written ? P.greenL : P.purpleL, written ? P.greenD : P.purple, { size: 14, h: 0.4, line: written ? P.green : null });
      if (writes) {
        const tp = pos(c, rows - 1);
        rect(s, tp.x, tp.y, tp.w, tp.h, { fill: P.green, radius: 0.04 });
        chip(s, `writes ${inputs[c + 1][0]}`, tp.x + cw / 2 - 0.85, tp.y - 0.58, 1.7, P.green, P.white, { size: 13, h: 0.38 });
        const nb = pos(c + 1, 0);
        arrow(s, tp.x + cw + 0.05, tp.y - 0.2, nb.x + cw / 2, gridBottom + 0.16, { color: P.green, width: 2, dash: "dash" });
      }
    };
    T(s, "the model reads its own words back in", { x: 0.7, y: gridBottom + 0.75, w: 5.7, h: 0.4, fontSize: 16, italic: true, color: P.greenD, align: "center" });
    step(1); column(0, true); column(1, false);
    step(2); column(2, true); column(3, false);
    const rx = 7.3;
    const line = (im, t, y) => { img(s, im, rx, y + 0.07, 0.42, 0.42); T(s, t, { x: rx + 0.6, y, w: 5.3, h: 0.55, fontSize: 24, bold: true, valign: "middle" }); };
    step(3); line(I.check, "Adds real power (proved)", 2.3); line(I.check, "This is why models “think”", 3.05);
    step(4); line(I.times, "Wasteful for small updates", 4.1); line(I.times, "Fills the context window", 4.85);
    s.addNotes("The most common workaround today is chain-of-thought. Take our ball puzzle. [click] The model reads 'swap 1 and 2', works out the new state at the top of the stack, and writes it out as words: 'ball: 1'. That word is fed back in at the bottom of the next token, so the state starts again at layer 1 instead of climbing. [click] Next swap: it reads 'swap 1 and 3', writes 'ball: 3', and reads that back in. The state never has to climb more than one update. [click] This really does add power, there are proofs that it makes transformers more expressive (Merrill & Sabharwal 2024; Li et al. 2024), and it's why frontier models 'think'. [click] But for small, routine updates, like picking the meaning of 'bank', it's wasteful: many extra tokens, and it fills the context window. The paper calls it 'a cop out' for this kind of everyday inference. So the paper's preferred fix is recurrence.");
  }

  // ====== 13 RNN FOLDED/UNROLLED ======
  {
    const s = content("Recurrence", "Recurrence: a loop, unrolled through time", "recurrence");
    const fx = 1.55, fy = 3.2, bw = 1.1;
    const unit = (x, lab, xl, yl, sz) => {
      box(s, lab, x, fy, bw, 1.0, P.green, P.white, { size: sz, bold: true, radius: 0.12 });
      chip(s, xl, x + bw / 2 - 0.32, fy + 1.55, 0.64, P.purpleL, P.purple, { size: 15 });
      arrow(s, x + bw / 2, fy + 1.53, x + bw / 2, fy + 1.03, { color: P.purple, width: 1.75 });
      chip(s, yl, x + bw / 2 - 0.32, fy - 1.0, 0.64, P.amberL, P.amberD, { size: 15 });
      arrow(s, x + bw / 2, fy - 0.03, x + bw / 2, fy - 0.6, { color: P.amberD, width: 1.75 });
    };
    unit(fx, "s", "x", "y", 28);
    // self-loop on the right side: the state feeds back into the cell
    const lc = P.greenD, lx = fx + bw + 0.55;
    arrow(s, fx + bw, fy + 0.25, lx, fy + 0.25, { color: lc, width: 2.5, head: false });
    arrow(s, lx, fy + 0.25, lx, fy + 0.75, { color: lc, width: 2.5, head: false });
    arrow(s, lx, fy + 0.75, fx + bw + 0.03, fy + 0.75, { color: lc, width: 2.5 });
    T(s, "folded: one cell with a loop", { x: fx - 0.95, y: fy + 2.15, w: 3.0, h: 0.4, fontSize: 17, color: P.muted, align: "center" });
    step(1);
    T(s, "=", { x: 4.25, y: fy + 0.1, w: 0.8, h: 0.8, fontSize: 40, bold: true, color: P.muted, align: "center", valign: "middle" });
    for (let k = 0; k < 4; k++) {
      const x = 5.5 + k * 1.75;
      unit(x, `s${k + 1}`, `x${k + 1}`, `y${k + 1}`, 24);
      if (k < 3) arrow(s, x + bw + 0.02, fy + 0.5, x + 1.73, fy + 0.5, { color: lc, width: 2.25 });
    }
    T(s, "unrolled: one copy per time step", { x: 5.5, y: fy + 2.15, w: 6.35, h: 0.4, fontSize: 17, color: P.muted, align: "center" });
    step(2);
    box(s, [{ text: "Why unroll? ", options: { color: P.greenD } }, { text: "It lays the steps out along the tokens, like the transformer grid, and shows step t waits for step t−1", options: { color: P.ink } }], 1.2, 6.0, 10.9, 0.75, P.greenL, P.ink, { size: 18, bold: true, radius: 0.12 });
    s.addNotes("Let's be precise about recurrence. A recurrent network is a single cell. It reads an input x, produces an output y, and its state s loops back into itself for the next step. [click] To see what that loop does over a sequence, we unroll it: draw one copy of the cell per input, with the state passed from each step to the next. Each copy reads its own input and produces its own output. [click] Why unroll? Two reasons. It lays the loop out over tokens, so we can put it next to the transformer grid, where columns are also tokens. And it shows the key cost: step t can't start until step t−1 is done. That's also how an RNN is trained, backpropagating through the unrolled chain. For an RNN there is one way to unroll. For a transformer there are several, and that's the next slide.");
  }

  // ====== 14 THREE AXES ======
  {
    const s = content("Recurrence", "Three ways to add recurrence to a transformer", "recurrence");
    const axes = [["Depth", "top loops back to bottom", AX.depth], ["Step", "pass sideways to the next token", AX.step], ["Depth + step", "top → next token’s bottom", AX.both]];
    axes.forEach(([t, sub, col], k) => {
      step(k + 1);
      const x0 = M + 0.55 + k * 4.15, y0 = 2.0, c = 0.5, gg = 0.18, rows = 4, cols = 4;
      const mp = (cc, rr) => ({ x: x0 + cc * (c + gg), y: y0 + (rows - 1 - rr) * (0.36 + 0.12), w: c, h: 0.36 });
      for (let cc = 0; cc < cols; cc++) for (let rr = 0; rr < rows; rr++) { const p = mp(cc, rr); rect(s, p.x, p.y, p.w, p.h, { fill: P.cell, line: P.cellLine, lineW: 0.5, radius: 0.03 }); }
      if (k === 0) for (let cc = 0; cc < cols; cc++) {
        const tp = mp(cc, 3), bt = mp(cc, 0), xr = tp.x + tp.w + 0.08;
        arrow(s, tp.x + tp.w - 0.05, tp.y + 0.1, xr, tp.y + 0.1, { color: col, width: 1.75, head: false });
        arrow(s, xr, tp.y + 0.1, xr, bt.y + 0.26, { color: col, width: 1.75, head: false });
        arrow(s, xr, bt.y + 0.26, bt.x + bt.w - 0.04, bt.y + 0.26, { color: col, width: 1.75 });
      }
      if (k === 1) for (let rr = 0; rr < rows; rr++) for (let cc = 0; cc < 3; cc++) { const a = mp(cc, rr), b = mp(cc + 1, rr); arrow(s, a.x + a.w, a.y + 0.18, b.x, b.y + 0.18, { color: col, width: 1.75 }); }
      if (k === 2) for (let cc = 0; cc < 3; cc++) { const a = mp(cc, 3), b = mp(cc + 1, 0); arrow(s, a.x + a.w, a.y + 0.18, b.x, b.y + 0.18, { color: col, width: 2 }); }
      T(s, "tokens →", { x: x0, y: y0 + 4 * 0.48 + 0.02, w: 4 * c + 3 * gg, h: 0.3, fontSize: 12, color: P.muted, align: "center" });
      chip(s, t, x0 - 0.05, 4.45, 2.65, col, P.white, { size: 20, h: 0.5 });
      T(s, sub, { x: x0 - 0.35, y: 5.0, w: 3.25, h: 0.4, fontSize: 16, color: P.muted, align: "center" });
    });
    step(4);
    box(s, "Escaping the limit needs a step that can't run in parallel over tokens, so training gets slower", M, 5.85, W - 2 * M, 0.75, P.greenL, P.greenD, { size: 20, bold: true, radius: 0.12 });
    s.addNotes("A transformer has two grid axes, layers and tokens, so there are three basic ways to add a loop. Tokens run left to right, from earlier to later, as always. [click] Depth: at every token, the top of the stack feeds back into its own bottom, so the stack loops on itself. [click] Step: inside each layer, a state is passed sideways from one token to the next, like an SSM. [click] Depth plus step: the top of one token feeds into the bottom of the next token. That is the deep-to-shallow path the bank example was missing. [click] And the paper's key definition: a real recurrence step is a dependency that cannot be parallelized across the sequence during training. To track state for as long as you like, you need that; anything fully parallel hits the limit. The paper also counts a third ordered axis, autoregressive steps at run time, but these two grid axes are enough for us.");
  }

  // ====== 15 FIVE DESIGNS ======
  {
    const s = content("Recurrence", "Five recurrent designs: only some escape the depth limit", "recurrence");
    const kinds = [
      ["Looped transformer", "depth", "✗", "depth-limited", P.red, "Universal transformer", "whole stack repeats"],
      ["Chunk by chunk", "both", "✓", "can escape the limit", P.green, "Recurrent memory transformer", "once per chunk"],
      ["Feedback, every token", "both", "✓", "can escape the limit", P.green, "Feedback transformer", "once per token"],
      ["Latent thoughts", "both", "~", "depends", P.amber, "COCONUT", "extra “thought” steps"],
      ["State-space models (SSMs)", "step", "~", "depends", P.amber, "Mamba, DeltaNet, RWKV-7", "sideways, every layer"],
    ];
    const cw = 2.3, gap = 0.17, y = 1.85;
    kinds.forEach(([t, ax, v, vt, vc, ex, cap], i) => {
      step(i + 1);
      const x = M + i * (cw + gap);
      rect(s, x, y, cw, 4.95, { fill: P.panel, radius: 0.14 });
      const c = 0.27, g = 0.15, rows = 4, cols = 4, mx = x + (cw - (4 * c + 3 * g)) / 2 - 0.05, my = y + 0.3;
      const mp = (cc, rr) => ({ x: mx + cc * (c + g), y: my + (rows - 1 - rr) * 0.3, w: c, h: 0.22 });
      const fillOf = (cc) => (i === 1 ? (cc < 2 ? P.tealL : "CFE6EA") : i === 3 && (cc === 1 || cc === 2) ? P.purpleL : P.white);
      for (let cc = 0; cc < cols; cc++) for (let rr = 0; rr < rows; rr++) { const p = mp(cc, rr); rect(s, p.x, p.y, p.w, p.h, { fill: fillOf(cc), line: i === 3 && (cc === 1 || cc === 2) ? P.purple : P.cellLine, lineW: 0.5, dash: i === 3 && (cc === 1 || cc === 2) ? "dash" : undefined }); }
      const col = AX[ax];
      const diag = (cc, w = 1.5) => { const a = mp(cc, 3), b = mp(cc + 1, 0); arrow(s, a.x + a.w, a.y + 0.11, b.x, b.y + 0.11, { color: col, width: w }); };
      if (i === 0) for (let cc = 0; cc < cols; cc++) {
        const tp = mp(cc, 3), bt = mp(cc, 0), xr = tp.x + tp.w + 0.06;
        arrow(s, tp.x + tp.w, tp.y + 0.06, xr, tp.y + 0.06, { color: col, width: 1.5, head: false });
        arrow(s, xr, tp.y + 0.06, xr, bt.y + 0.17, { color: col, width: 1.5, head: false });
        arrow(s, xr, bt.y + 0.17, bt.x + bt.w - 0.02, bt.y + 0.17, { color: col, width: 1.5 });
      }
      if (i === 1) diag(1, 2);
      if (i === 2 || i === 3) for (let cc = 0; cc < 3; cc++) diag(cc);
      if (i === 3) ["x", "t", "t", "x"].forEach((l, cc) => { const p = mp(cc, 3); T(s, l, { x: p.x - 0.05, y: p.y - 0.23, w: c + 0.1, h: 0.2, fontSize: 10, bold: true, color: cc === 1 || cc === 2 ? P.purple : P.muted, align: "center" }); });
      if (i === 4) for (let rr = 0; rr < rows; rr++) for (let cc = 0; cc < 3; cc++) { const a = mp(cc, rr), b = mp(cc + 1, rr); arrow(s, a.x + a.w, a.y + 0.11, b.x, b.y + 0.11, { color: col, width: 1.25 }); }
      T(s, cap, { x: x + 0.1, y: y + 1.5, w: cw - 0.2, h: 0.3, fontSize: 13, italic: true, color: col, align: "center" });
      chip(s, { depth: "Depth", step: "Step", both: "Depth + step" }[ax], x + 0.25, y + 1.9, cw - 0.5, col, P.white, { size: 13, h: 0.34 });
      T(s, t, { x: x + 0.15, y: y + 2.35, w: cw - 0.3, h: 0.75, fontSize: 18, bold: true, align: "center", valign: "middle" });
      T(s, ex, { x: x + 0.15, y: y + 3.1, w: cw - 0.3, h: 0.55, fontSize: 13, color: P.muted, align: "center", valign: "top" });
      T(s, v, { x, y: y + 3.6, w: cw, h: 0.6, fontSize: 30, bold: true, color: vc, align: "center", valign: "middle" });
      T(s, vt, { x: x + 0.1, y: y + 4.2, w: cw - 0.2, h: 0.5, fontSize: 15, bold: true, color: vc, align: "center", valign: "middle" });
    });
    s.addNotes("Now real designs from the literature, each tagged with the type from the previous slide. [click] Looped or universal transformers recur in depth: at every token the stack runs several times. Popular and useful, but they don't escape the limit, because the state still has to climb within each token's passes. [click] Chunk-by-chunk models, like the recurrent memory transformer, process a block of tokens in parallel, then pass a state from the top of one chunk to the bottom of the next: depth plus step, once per chunk. That passes the state on indefinitely. [click] Feedback transformers do the same at every single token: the top of each token feeds the bottom of the next. Fully recurrent. [click] Latent-thought models like COCONUT insert extra internal 'thought' steps between real tokens, the purple columns, each feeding the next. Some can track state, some can't. [click] And state-space models and linear attention pass a state sideways inside every layer. Whether that helps depends on the update rule, as we'll see in two slides.");
  }

  // ====== 16 LITMUS TEST ======
  {
    const s = content("Recurrence", "The standard test: track 5 cups through many swaps", "recurrence");
    T(s, "Only real state tracking passes it, at any length. So it tells the designs apart.", { x: M, y: 1.7, w: 12, h: 0.45, fontSize: 18, italic: true, color: P.muted });
    const CUPC = [P.purple, P.blue, P.teal, P.amber, P.red];
    const cx0 = 1.25, dx = 1.25;
    T(s, "place", { x: 0.2, y: 3.13, w: 0.9, h: 0.3, fontSize: 13, color: P.muted, align: "right" });
    for (let k = 0; k < 5; k++) cup(s, cx0 + k * dx, 2.4, String(k + 1), false, { size: 18, fill: CUPC[k] });
    step(1);
    const swaps = [[0, 2], [1, 4], [0, 3]];
    swaps.forEach(([a, b], k) => chip(s, `swap ${a + 1}↔${b + 1}`, 1.0 + k * 1.75, 3.85, 1.55, P.amberL, P.amberD, { size: 16, h: 0.45 }));
    chip(s, "…", 1.0 + 3 * 1.75, 3.85, 0.8, P.amberL, P.amberD, { size: 16, h: 0.45 });
    step(2);
    T(s, "Where is each cup now?", { x: 1.0, y: 4.55, w: 4.5, h: 0.5, fontSize: 24, bold: true, valign: "middle" });
    const order = [0, 1, 2, 3, 4];
    swaps.forEach(([a, b]) => { [order[a], order[b]] = [order[b], order[a]]; });
    order.forEach((cIdx, k) => cup(s, 1.2 + k * 0.62, 5.2, "", false, { w: 0.45, h: 0.4, fill: CUPC[cIdx] }));
    T(s, "one of 5! = 120 possible orders", { x: 4.45, y: 5.22, w: 3.4, h: 0.4, fontSize: 17, color: P.muted, valign: "middle" });
    step(3);
    const rx = 8.3;
    rect(s, rx, 2.3, 4.4, 2.4, { fill: P.redL, radius: 0.16 });
    T(s, [{ text: "Fixed-depth transformers and Mamba-style SSMs", options: { bold: true, breakLine: true } }, { text: "fail as the list gets long", options: { color: P.red, bold: true } }], { x: rx + 0.3, y: 2.4, w: 3.8, h: 2.2, fontSize: 21, valign: "middle" });
    step(4);
    chip(s, "we use this in our tests", rx + 0.6, 5.1, 3.2, P.green, P.white, { size: 17, h: 0.5 });
    step(0);
    source(s, "From Merrill et al. 2025, which the paper cites (not in the paper itself); holds under standard complexity assumptions.");
    s.addNotes("The examples so far were anecdotes. To compare designs we need a test that can only be passed by really tracking state, at any length. This is the standard one, and it's our ball puzzle scaled up: five cups in five places, and we track all of them. [click] A long list of swaps, by place: swap the cups in places 1 and 3, then 2 and 5, and so on. [click] At the end: where is each cup now? There are 120 possible orders. No shortcut works for arbitrary lengths; you have to follow every swap. In theory papers this is called the S5 word problem. [click] Merrill and colleagues proved, under standard complexity assumptions, that fixed-depth transformers and Mamba-style linear state-space models can't solve it for arbitrary lengths, even though SSMs look recurrent. They call it the 'illusion of state'. [click] Remember these cups: it's exactly the test we use in our own experiments.");
  }

  // ====== 17 NOT ALL RECURRENCE ======
  {
    const s = content("Recurrence", "Being recurrent isn't enough: the update rule matters", "recurrence");
    T(s, "Our ordering, built from the paper’s sections 3–5: how well each can track state", { x: M, y: 1.7, w: 12, h: 0.45, fontSize: 18, italic: true, color: P.muted });
    const sx = M, sw = W - 2 * M;
    arrow(s, sx, 6.3, sx + sw, 6.3, { color: P.ink, width: 2.5 });
    T(s, "power to track state", { x: sx + sw - 4, y: 6.4, w: 4, h: 0.4, fontSize: 15, bold: true, color: P.muted, align: "right" });
    const tiers = [
      [P.redL, P.red, "Transformer ≈ Mamba-style SSM", "linear update: fails the cup test", "parallel training"],
      [P.amberL, P.amberD, "DeltaNet variants, RWKV-7", "richer linear update: goes further", "parallel training"],
      [P.greenL, P.greenD, "Chain-of-thought, nonlinear RNNs", "the most power", "slow: sequential, or extra tokens"],
    ];
    tiers.forEach(([f, c, a, b, tr], i) => {
      step(i + 1);
      const x = sx + i * 4.1, y = 4.45 - i * 1.1, w = 3.95;
      rect(s, x, y, w, 1.6, { fill: f, radius: 0.14 });
      T(s, [{ text: a, options: { bold: true, color: c, breakLine: true } }, { text: b, options: { color: P.ink } }], { x: x + 0.25, y: y + 0.12, w: w - 0.5, h: 0.95, fontSize: 18, valign: "top" });
      chip(s, tr, x + 0.25, y + 1.1, i === 2 ? 2.9 : 2.0, P.white, i === 2 ? P.red : P.greenD, { size: 13, h: 0.34 });
    });
    step(0);
    source(s, "Our summary of the paper's claims (sections 3–5).", 6.92);
    s.addNotes("Being recurrent is not enough on its own. What matters is the update rule, and there is a trade-off with parallel training. [click] At the bottom: transformers and Mamba-style linear SSMs have about the same power here. Both fail the cup test, even though Mamba is recurrent. Both train in parallel. [click] In the middle: DeltaNet with negative eigenvalues, RWKV-7 and PaTH attention go beyond transformers while staying parallel-trainable. The paper is optimistic about these. [click] At the top: chain-of-thought and fully recurrent networks with a nonlinear update have the most power, but they are sequential, so training is slow. The paper organizes all of these designs into one map.");
  }

  // ====== 18 TAXONOMY ======
  {
    const s = content("Recurrence", "The paper's map of recurrent transformers", "recurrence");
    T(s, "Sorted by where the loop goes and how often it runs. It sorts designs; it doesn't rank them.", { x: M, y: 1.55, w: 12, h: 0.4, fontSize: 18, italic: true, color: P.muted });
    const x0 = 3.0, y0 = 2.75, cw = 3.15, ch = 1.05, gap = 0.12;
    T(s, "how often the loop runs", { x: x0, y: 2.05, w: 3 * cw + 2 * gap, h: 0.3, fontSize: 14, bold: true, color: P.muted, align: "center" });
    ["once per chunk", "once per token", "several per token"].forEach((h, j) => T(s, h, { x: x0 + j * (cw + gap), y: 2.35, w: cw, h: 0.35, fontSize: 17, bold: true, align: "center" }));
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
        else { step(1); box(s, "empty: open territory", x, y, cw, ch, P.amberL, P.amberD, { line: P.amber, dash: "dash", size: 16, bold: true, radius: 0.1 }); step(0); }
      });
    });
    s.addNotes("This table is the paper's main contribution: a map of recurrent transformers. It doesn't rank them, and being on it doesn't mean a design works well for state tracking. It just sorts the design space, so you can see what exists and what's missing. Rows are the three types we saw: depth, step, or both. Columns are how many tokens go into one recurrence step: more than one (chunks), exactly one, or fewer than one, meaning several internal steps per token. Each cell lists example architectures. [click] In the paper's table one cell is empty: depth recurrence with several steps per token. The text points at this region, feeding deep layers back into shallow ones, as worth exploring. Keep this map in mind; we'll place our own model on it.");
  }

  // ====== 19 DIRECTIONS ======
  {
    const s = content("Directions", "Five research directions the paper recommends", "directions");
    const d = [
      [I.rocketW, P.blue, "Stronger SSMs (DeltaNet, RWKV-7) + attention", true],
      [I.bullseyeW, P.purple, "Training losses that help plain transformers track state", true],
      [I.cubesW, P.teal, "Coarser recurrence: per sentence, not per token", false],
      [I.linkW, P.amber, "Reuse how well layers’ representations line up", false],
      [I.boltW, P.green, "Add recurrence after pretraining", true],
    ];
    d.forEach(([im, col, t, ours], i) => {
      step(i + 1);
      const y = 1.85 + i * 0.95;
      circle(s, M + 0.38, y + 0.38, 0.34, col); img(s, im, M + 0.2, y + 0.2, 0.36, 0.36);
      T(s, t, { x: M + 1.0, y, w: 8.4, h: 0.76, fontSize: 22, bold: true, valign: "middle" });
      if (ours) chip(s, ["we try a hybrid", "we try a related loss", "we try this"][[0, 1, 4].indexOf(i)], 10.0, y + 0.17, 2.7, P.greenL, P.greenD, { size: 15, h: 0.42 });
    });
    s.addNotes("The paper closes with five directions. [click] One: stronger state-space models, DeltaNet variants, RWKV-7, and hybrids that mix them with attention, which beat either alone (Merrill et al. 2026). [click] Two: training objectives and priors that help ordinary feedforward transformers approximate state tracking, ideally with structured, compositional states. [click] Three: coarser recurrence, recur per sentence instead of per token, which is cheaper. [click] Four: layers share a representation space thanks to residual connections, which is why looping layers can work even without retraining; canon layers use the same idea across tokens. That alignment could make deep-to-shallow links easy to add. [click] Five: train efficiently. Pretrain the fast parallel transformer first and add recurrence later, with tricks like truncated backpropagation. The green tags mark the directions our experiment touches, some only loosely.");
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
    ["No experiments of its own", "Fixes argued, not tested side by side"].forEach((t, i) => { img(s, I.question, x2 + 0.35, 2.85 + i * 0.85, 0.4, 0.4); T(s, t, { x: x2 + 0.95, y: 2.78 + i * 0.85, w: colW - 1.2, h: 0.55, fontSize: 22, valign: "middle" }); });
    step(3);
    rect(s, M, 5.25, W - 2 * M, 1.0, { fill: P.green, radius: 0.16 });
    img(s, I.flaskW, M + 0.35, 5.5, 0.5, 0.5);
    T(s, "So we designed our own variant and tested it", { x: M + 1.1, y: 5.25, w: 10.5, h: 1.0, fontSize: 26, bold: true, color: P.white, valign: "middle" });
    s.addNotes("What we think of the paper. [click] What's strong: one simple picture, the grid, explains a whole family of failures, and the map cleanly separates models that look recurrent but behave very differently. It's also fair: it explains why transformers still work so well. [click] What's missing: it's a position paper with no experiments of its own. It does argue which kinds of fixes should work, and cites other papers' results, but it doesn't test the fixes side by side, or measure what they cost. [click] So we designed our own variant, in the spirit of three of its directions: mixing recurrence with attention, a training objective for the state, and adding recurrence to a pretrained model. The exact design is ours, not one the paper describes. And we tested it.");
  }

  // ====== 21 DIVIDER ======
  {
    const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Our extension" });
    T(s, "OUR EXTENSION", { x: M, y: 1.5, w: 6, h: 0.35, fontSize: 14, bold: true, color: P.greenBright, charSpacing: 2 });
    s.addText("A ground-floor state for the transformer", { placeholder: "title" });
    T(s, "Track the state separately, and feed it into the bottom layer at every token, so every layer knows it", { x: M, y: 4.3, w: 7.6, h: 1.2, fontSize: 22, color: "C9CEE0" });
    const g = grid(s, { x: 8.9, y: 1.7, cols: 6, rows: 5, cw: 0.5, ch: 0.42, gx: 0.12, gy: 0.12, fill: P.navy2, line: "3A4170" });
    for (let c = 0; c < 6; c++) {
      const b = g.pos(c, 0), y = 1.7 + g.h + 0.35;
      rect(s, b.x, y, 0.5, 0.42, { fill: P.green, radius: 0.06 });
      if (c < 5) arrow(s, b.x + 0.5, y + 0.21, b.x + 0.62, y + 0.21, { color: P.greenBright, width: 1.5 });
      arrow(s, b.x + 0.25, y, b.x + 0.25, b.y + b.h + 0.02, { color: P.greenBright, width: 1.25 });
    }
    s.addNotes("Now our extension. The paper's diagnosis: the state climbs the stack and runs out of depth. Our idea is simple: what if the state never climbs at all? Track it separately, with a small recurrent cell that updates it once per token, and feed it into the bottom layer of every token, so every layer at every token knows the current state.");
  }

  // ====== 22 BUILDING BLOCKS ======
  {
    const s = content("Our extension", "Our two building blocks", "idea");
    const cw = 5.85, y = 1.85, h = 3.85;
    const card = (x, fill, col, icn, title, sub, items) => {
      rect(s, x, y, cw, h, { fill, radius: 0.16 });
      circle(s, x + 0.7, y + 0.65, 0.4, col); img(s, icn, x + 0.5, y + 0.45, 0.4, 0.4);
      T(s, [{ text: title, options: { bold: true, breakLine: true } }, { text: sub, options: { fontSize: 15, color: P.muted } }], { x: x + 1.3, y: y + 0.25, w: cw - 1.5, h: 0.85, fontSize: 24, valign: "middle" });
      items.forEach((t, i) => { circle(s, x + 0.5, y + 1.58 + i * 0.68, 0.08, col); T(s, t, { x: x + 0.75, y: y + 1.33 + i * 0.68, w: cw - 1.0, h: 0.5, fontSize: 19, valign: "middle" }); });
    };
    step(1);
    card(M, P.panel, P.ink, I.layersW, "Transformer", "what we start from", ["Attention: each token looks back at earlier tokens", "All tokens processed in parallel", "A fixed number of layers"]);
    step(2);
    card(M + cw + 0.43, P.greenL, P.green, I.sync, "GRU", "gated recurrent unit: a small, classic RNN cell", ["Keeps one hidden state vector", "Updates it once per token", "Gates decide what to keep and what to overwrite"]);
    step(3);
    box(s, [{ text: "Our model: ", options: { color: P.greenD } }, { text: "the GRU keeps the state, the transformer does everything else" }], M, 6.0, W - 2 * M, 0.7, P.white, P.ink, { size: 20, bold: true, radius: 0.12, line: P.green, lineW: 1.5 });
    s.addNotes("Our model combines two standard parts. [click] A regular transformer, exactly what we've been discussing: attention lets each token look back at earlier tokens, all tokens are processed in parallel, and it has a fixed number of layers. [click] And a GRU, a gated recurrent unit. It's a small, classic recurrent cell from 2014, a simpler cousin of the LSTM. It keeps one hidden state vector and updates it once per token. Gates, learned from the data, decide how much of the old state to keep and how much to overwrite with new information. Unlike Mamba's update, a GRU's update is nonlinear, which matters for the cup test. [click] In our model the GRU's only job is to keep the state; the transformer does everything else.");
  }

  // ====== 23 THE MODEL ======
  {
    const s = content("Our extension", `The ${NAME}`, "idea");
    const fw = 6.0;
    const sub = (t, o = {}) => ({ text: t, options: { subscript: true, ...o } });
    step(1);
    rect(s, M, 1.95, fw, 1.75, { fill: P.greenL, radius: 0.16 });
    T(s, [{ text: "s", options: { bold: true, color: P.greenD } }, sub("t", { bold: true, color: P.greenD }), { text: " = GRU( s" }, sub("t−1"), { text: " , x" }, sub("t"), { text: " )" }], { x: M + 0.3, y: 2.0, w: fw - 0.6, h: 1.0, fontSize: 34, valign: "middle", align: "center" });
    T(s, "update the state, once per token", { x: M + 0.3, y: 3.0, w: fw - 0.6, h: 0.5, fontSize: 19, bold: true, color: P.greenD, align: "center" });
    step(2);
    rect(s, M, 3.95, fw, 1.75, { fill: P.panel, radius: 0.16 });
    T(s, [{ text: "h" }, sub("t"), { text: " = e" }, sub("t"), { text: " + W · " }, { text: "s", options: { bold: true, color: P.greenD } }, sub("t", { bold: true, color: P.greenD })], { x: M + 0.3, y: 4.0, w: fw - 0.6, h: 1.0, fontSize: 34, valign: "middle", align: "center" });
    T(s, "add it to the token’s input, below layer 1", { x: M + 0.3, y: 5.0, w: fw - 0.6, h: 0.5, fontSize: 19, bold: true, align: "center" });
    // architecture diagram for one token
    const cx = 11.0;
    step(1);
    chip(s, "xₜ  token", cx - 0.75, 6.05, 1.5, P.purpleL, P.purple, { size: 16, h: 0.45 });
    box(s, "GRU", 7.75, 4.3, 1.35, 0.7, P.green, P.white, { size: 20, bold: true, radius: 0.12 });
    arrow(s, cx - 0.75, 6.27, 8.42, 6.27, { color: P.purple, width: 1.75, head: false });
    arrow(s, 8.42, 6.27, 8.42, 5.03, { color: P.purple, width: 1.75 });
    arrow(s, 7.05, 4.65, 7.73, 4.65, { color: P.greenD, width: 2.25 });
    T(s, [{ text: "s" }, sub("t−1")], { x: 6.95, y: 4.15, w: 0.8, h: 0.4, fontSize: 16, bold: true, color: P.greenD, align: "center" });
    step(2);
    box(s, "embed", cx - 0.6, 5.2, 1.2, 0.5, P.white, P.ink, { line: P.cellLine, size: 15, radius: 0.1 });
    arrow(s, cx, 6.03, cx, 5.72, { color: P.purple, width: 1.75 });
    circle(s, cx, 4.65, 0.24, P.white, P.ink, 1.75);
    T(s, "+", { x: cx - 0.24, y: 4.41, w: 0.48, h: 0.48, fontSize: 20, bold: true, align: "center", valign: "middle" });
    arrow(s, cx, 5.18, cx, 4.91, { color: P.ink, width: 1.75 });
    arrow(s, 9.12, 4.65, cx - 0.26, 4.65, { color: P.greenD, width: 2.25 });
    T(s, [{ text: "W · s" }, sub("t")], { x: 9.3, y: 4.15, w: 1.2, h: 0.4, fontSize: 16, bold: true, color: P.greenD, align: "center" });
    rect(s, cx - 1.3, 2.0, 2.6, 1.95, { fill: P.cell, line: P.cellLine, radius: 0.12 });
    for (let r = 0; r < 4; r++) rect(s, cx - 1.1, 2.15 + r * 0.44, 2.2, 0.34, { fill: P.white, line: P.cellLine, lineW: 0.5, radius: 0.05 });
    T(s, "transformer layers", { x: cx - 1.3, y: 1.6, w: 2.6, h: 0.35, fontSize: 15, bold: true, color: P.muted, align: "center" });
    arrow(s, cx, 4.39, cx, 3.97, { color: P.ink, width: 1.75 });
    T(s, [{ text: "h" }, sub("t")], { x: cx + 0.1, y: 4.0, w: 0.6, h: 0.35, fontSize: 16, bold: true });
    step(3);
    ["Seen by every layer", "Attention unchanged"].forEach((t, i) => {
      const x = M + i * 3.1;
      img(s, I.check, x, 6.05, 0.4, 0.4);
      T(s, t, { x: x + 0.5, y: 5.95, w: 2.6, h: 0.6, fontSize: 19, bold: true, valign: "middle" });
    });
    s.addNotes("The model is just two equations. [click] The GRU updates the state once per token, from the previous state and the current token. Note it only sees the raw tokens, not the transformer's layers. On the right: the token goes into the GRU, together with the previous state. [click] The new state is projected by a matrix W and added to the token's embedding, below layer 1. So the state is part of the input of every token. [click] Two consequences: every layer at every token can see the current state, and attention is untouched, so look-ups still work. How we train it matters a lot, and we'll get to that in two slides. One technical point: because the GRU's update is nonlinear, it can in principle represent the cup-tracking problem exactly, unlike a Mamba-style linear SSM.");
  }

  // ====== 24 SENTENCE FLOW ======
  {
    const s = content("Our extension", "Watch a sentence flow through (simplified)", "idea");
    const toks = ["Fred", "fishing pole", "drove to", "the bank", "ATM?"];
    const states = ["Fred", "fishing", "fishing trip", "bank = river", "bank = river"];
    const cols = 5, rows = 4, cw = 1.6, pitch = 2.05, ch = 0.42, gyy = 0.1, gx = 1.75, gy = 2.2;
    const pos = (c, r) => ({ x: gx + c * pitch, y: gy + (rows - 1 - r) * (ch + gyy), w: cw, h: ch });
    const gridBottom = gy + rows * (ch + gyy) - gyy, tokY = gridBottom + 0.42, laneY = tokY + 0.95;
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const p = pos(c, r); rect(s, p.x, p.y, p.w, p.h, { fill: P.panel, line: "DDE2EA", lineW: 0.75, radius: 0.06 }); }
    T(s, "transformer", { x: 0.1, y: gy + 0.75, w: 1.5, h: 0.4, fontSize: 14, bold: true, color: P.muted, align: "right" });
    T(s, "tokens", { x: 0.1, y: tokY + 0.03, w: 1.5, h: 0.4, fontSize: 14, bold: true, color: P.purple, align: "right" });
    T(s, "GRU state", { x: 0.1, y: laneY + 0.1, w: 1.5, h: 0.4, fontSize: 14, bold: true, color: P.greenD, align: "right" });
    toks.forEach((t, c) => {
      step(c + 1);
      const p = pos(c, 0), river = c >= 3, sc = river ? P.blue : P.green;
      for (let r = 0; r < rows; r++) { const q = pos(c, r); rect(s, q.x, q.y, q.w, q.h, { fill: river ? P.blueL : P.greenL, line: river ? "9DBDF0" : "9FD9C2", lineW: 0.75, radius: 0.06 }); }
      chip(s, t, p.x, tokY, cw * 0.72, P.purpleL, P.purple, { size: 13, h: 0.42 });
      arrow(s, p.x + cw * 0.33, tokY - 0.02, p.x + cw * 0.33, gridBottom + 0.03, { color: P.purple, width: 1.75 });
      arrow(s, p.x + cw * 0.33, tokY + 0.44, p.x + cw * 0.33, laneY - 0.03, { color: P.purple, width: 1.75 });
      box(s, states[c], p.x, laneY, cw, 0.58, sc, P.white, { size: 14, bold: true, radius: 0.12 });
      arrow(s, p.x + cw * 0.86, laneY - 0.02, p.x + cw * 0.86, gridBottom + 0.03, { color: sc, width: 2.25 });
      if (c > 0) arrow(s, p.x - pitch + cw + 0.02, laneY + 0.29, p.x - 0.02, laneY + 0.29, { color: P.greenD, width: 2.25 });
    });
    step(4);
    T(s, "blue = “bank” read as river", { x: pos(3, 0).x, y: laneY + 0.68, w: 4.0, h: 0.35, fontSize: 14, italic: true, color: P.blue });
    step(6);
    const top = pos(4, rows - 1);
    chip(s, "answer: “unlikely” ✓", top.x - 0.45, top.y - 0.55, cw + 0.9, P.green, P.white, { size: 16, h: 0.44 });
    T(s, "“river” is already in layer 1 when “ATM?” arrives", { x: M, y: 1.62, w: 7.6, h: 0.45, fontSize: 19, bold: true, color: P.greenD, valign: "middle" });
    step(0);
    source(s, "Illustration only. Our experiments test cup states, not word meanings.", 6.95);
    s.addNotes("Let's watch a sentence flow through. This is only an illustration of the mechanism: our experiments test cup states, not word meanings, and a real GRU state isn't readable like this. Each token goes two ways: straight into the transformer, as usual, and into the GRU, which updates the state. The state then goes into the transformer too. [click] 'Fred': the state starts tracking Fred. [click] 'fishing pole': the state now carries 'fishing'. [click] 'drove to': a fishing trip. [click] 'the bank': the state resolves bank = river, and every layer of this token sees it. [click] 'ATM?': the state still says river, and it enters this token at the very first layer. [click] So the answer can use the right meaning straight away. In the paper's figure, by contrast, 'river' was stuck deep in the stack and the shallow layers of 'ATM?' never saw it.");
  }

  // ====== 25 THE CATCH ======
  {
    const s = content("Our extension", "The catch: naive training gives a state that doesn’t last", "idea");
    const pw = 5.85;
    const mini = (x0, good) => {
      const cw = 0.62, ch = 0.32, g = 0.16, y0 = 3.0, gw = 4 * cw + 3 * g;
      rect(s, x0 - 0.05, 2.5, gw + 0.1, 0.34, { fill: P.redL, line: P.red, lineW: 1.25, radius: 0.08 });
      T(s, "loss on the answer", { x: x0 - 0.05, y: 2.5, w: gw + 0.1, h: 0.34, fontSize: 13, bold: true, color: P.red, align: "center", valign: "middle" });
      for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) rect(s, x0 + c * (cw + g), y0 + r * (ch + 0.08), cw, ch, { fill: P.white, line: P.cellLine, lineW: 0.5, radius: 0.03 });
      const ly = y0 + 3 * (ch + 0.08) + 0.12;
      for (let c = 0; c < 4; c++) {
        rect(s, x0 + c * (cw + g), ly, cw, 0.34, { fill: good ? P.green : "B9C0CC", radius: 0.05 });
        arrow(s, x0 + c * (cw + g) + cw / 2, ly - 0.01, x0 + c * (cw + g) + cw / 2, ly - 0.1, { color: good ? P.greenD : P.soft, width: 1.25 });
        if (c < 3) arrow(s, x0 + c * (cw + g) + cw, ly + 0.17, x0 + (c + 1) * (cw + g), ly + 0.17, { color: good ? P.greenD : P.soft, width: 1.25 });
      }
      T(s, "GRU", { x: x0 + gw + 0.1, y: ly - 0.02, w: 0.8, h: 0.38, fontSize: 13, bold: true, color: good ? P.greenD : P.soft, valign: "middle" });
      if (!good) {
        arrow(s, x0 + cw / 2, y0 + 2 * (ch + 0.08) + 0.16, x0 + 3 * (cw + g) + cw / 2, y0 + 0.16, { color: P.blue, width: 3 });
        T(s, "attention shortcut", { x: x0 + gw + 0.1, y: y0 + 0.1, w: 1.7, h: 0.6, fontSize: 14, bold: true, color: P.blue });
      } else {
        const by = ly + 0.55;
        for (let c = 0; c < 4; c++) arrow(s, x0 + c * (cw + g) + cw / 2, ly + 0.36, x0 + c * (cw + g) + cw / 2, by - 0.02, { color: P.purple, width: 1.25 });
        rect(s, x0 - 0.05, by, gw + 0.1, 0.34, { fill: P.purpleL, line: P.purple, lineW: 1.25, radius: 0.08 });
        T(s, "loss on the state", { x: x0 - 0.05, y: by, w: gw + 0.1, h: 0.34, fontSize: 13, bold: true, color: P.purple, align: "center", valign: "middle" });
      }
    };
    step(1);
    rect(s, M, 1.8, pw, 4.85, { fill: P.panel, radius: 0.16 });
    T(s, "Naive training", { x: M + 0.35, y: 1.9, w: 5, h: 0.5, fontSize: 24, bold: true, color: P.red });
    mini(M + 0.45, false);
    T(s, "The GRU learns a code that only works up to the training length", { x: M + 0.35, y: 5.05, w: pw - 0.7, h: 0.7, fontSize: 17 });
    chip(s, "at 257–512 swaps:  0.01", M + 0.35, 5.95, pw - 0.7, P.redL, P.red, { size: 17, h: 0.48 });
    step(2);
    const x2 = M + pw + 0.43;
    rect(s, x2, 1.8, pw, 4.85, { fill: P.greenL, radius: 0.16 });
    T(s, "+ a loss on the state", { x: x2 + 0.35, y: 1.9, w: 5.4, h: 0.5, fontSize: 24, bold: true, color: P.greenD });
    mini(x2 + 0.45, true);
    T(s, "The state loss is only used in training.", { x: x2 + 0.35, y: 5.35, w: pw - 0.7, h: 0.45, fontSize: 17 });
    chip(s, "at 257–512 swaps:  0.92", x2 + 0.35, 5.95, pw - 0.7, P.white, P.greenD, { size: 17, h: 0.48 });
    step(0);
    source(s, "Cup task, trained on 32 swaps; chance = 1/120. A short warm-up (as in Phan et al. 2025) brings 0.92 to 1.00 (next section).", 6.78);
    s.addNotes("There's a catch, and it was our most interesting finding. [click] If you train naively, the only loss is on the model's answer, at the top of the network, after every token. The GRU and attention learn the short training puzzles together, but the code the GRU learns only works up to the training length. On puzzles 8 to 16 times longer, 257 to 512 swaps when we trained on 32, accuracy is 0.01. That's chance: one in 120 orders. [click] The fix is a second loss, on the state itself. A tiny linear head has to read the true cup order from the GRU state alone, at every token. Now the state has to be right at every step. The head is only used in training. With it, accuracy at those lengths jumps to 0.92. One more trick, a short warm-up where attention is switched off for the first 10% of training so the state learns first, an idea from Phan et al. 2025, brings it to 1.00. You'll see both in the results.");
  }

  // ====== 26 COMPARISON ======
  {
    const s = content("Our extension", "How it compares with other fixes (our view)", "idea");
    const cols = [["Approach", 3.3], ["Escapes the depth limit?", 2.6], ["Cost", 3.3], ["Can be added to a pretrained model?", 2.9]];
    const rows = [
      ["Chain-of-thought", "y", "many extra tokens", "y", "any model"],
      ["Looped transformer", "n", "more compute", "y", "layers can be reused"],
      ["Mamba-style SSM", "n", "cheap", "n", "new model"],
      ["DeltaNet variants, RWKV-7", "p", "cheap", "n", "new model"],
      ["Recurrent memory / feedback", "y", "sequential, full stack", "n", "new model"],
      [`${SHORT} (ours)`, "y", "one small cell, sequential", "y", "tested on GPT-2"],
    ];
    const tx = M, ty = 1.8, rh = 0.7, tw = 12.1;
    rect(s, tx, ty, tw, 0.62, { fill: P.ink, radius: 0.1 });
    let x = tx;
    cols.forEach(([h, w]) => { T(s, h, { x: x + 0.2, y: ty, w: w - 0.25, h: 0.62, fontSize: 15, bold: true, color: P.white, valign: "middle" }); x += w; });
    const mark = (v, x, y) => {
      if (v === "p") { chip(s, "partly", x, y + 0.17, 1.0, P.amberL, P.amberD, { size: 14, h: 0.36 }); return; }
      img(s, v === "y" ? I.check : I.times, x, y + 0.14, 0.42, 0.42);
    };
    rows.forEach((r, i) => {
      step(i + 1);
      const y = ty + 0.7 + i * rh, ours = i === 5;
      rect(s, tx, y, tw, rh - 0.1, { fill: ours ? P.greenL : (i % 2 ? P.white : P.panel), line: ours ? P.green : null, lineW: 2, radius: 0.1 });
      const [name, esc, cost, pre, preNote] = r;
      let xx = tx;
      T(s, name, { x: xx + 0.2, y, w: cols[0][1] - 0.3, h: rh - 0.1, fontSize: 19, bold: true, color: ours ? P.greenD : P.ink, valign: "middle" }); xx += cols[0][1];
      mark(esc, xx + 0.2, y); xx += cols[1][1];
      T(s, cost, { x: xx + 0.2, y, w: cols[2][1] - 0.3, h: rh - 0.1, fontSize: 18, bold: ours, color: ours ? P.greenD : P.ink, valign: "middle" }); xx += cols[2][1];
      mark(pre, xx + 0.2, y);
      T(s, preNote, { x: xx + 0.75, y, w: cols[3][1] - 0.85, h: rh - 0.1, fontSize: 15, color: ours ? P.greenD : P.muted, bold: ours, valign: "middle" });
    });
    s.addNotes("How does this compare with other fixes? This is our own view. The last column asks whether you can add the fix to a model that's already trained, or need to train a new one. [click] Chain-of-thought escapes the depth limit, but costs many extra tokens; it works on any model. [click] Looped transformers stay depth-limited; the paper notes layers can be looped even without retraining. [click] Mamba-style SSMs suffer the illusion of state, and need a new model. [click] DeltaNet variants and RWKV-7 go beyond transformers and stay cheap, but they're new architectures. [click] Recurrent memory and feedback transformers can escape the limit, but run the whole stack sequentially and are trained as new models. [click] Ours escapes the limit for states the small GRU can compute from the raw tokens; its cost is one small recurrent cell, which runs sequentially; and it can be added to a pretrained model. We tested that on GPT-2.");
  }

  // ====== 27 ON THE MAP ======
  {
    const s = content("Our extension", "Where it sits on the paper's map", "idea");
    const x0 = 2.75, y0 = 2.35, c = 1.6, h = 0.95, g = 0.1;
    T(s, "how often the loop runs", { x: x0, y: 1.62, w: 3 * c + 2 * g, h: 0.3, fontSize: 13, bold: true, color: P.muted, align: "center" });
    ["per chunk", "per token", "several / token"].forEach((t, j) => T(s, t, { x: x0 + j * (c + g), y: 1.95, w: c, h: 0.35, fontSize: 14, bold: true, align: "center", color: P.muted }));
    [["Depth", AX.depth], ["Step", AX.step], ["Depth + step", AX.both]].forEach(([t, col], i) => chip(s, t, M, y0 + i * (h + g) + h / 2 - 0.22, 1.95, col, P.white, { size: 14, h: 0.44 }));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      if (i === 1 && j === 1) continue;
      rect(s, x0 + j * (c + g), y0 + i * (h + g), c, h, { fill: i === 0 && j === 2 ? P.amberL : P.panel, radius: 0.08 });
    }
    box(s, "Mamba, DeltaNet, RWKV-7…", x0 + (c + g), y0 + (h + g), c, h, P.panel, P.muted, { size: 13, radius: 0.08 });
    step(1);
    box(s, "★ ours", x0 + (c + g), y0 + (h + g), c, h, P.green, P.white, { size: 20, bold: true, radius: 0.08 });
    const rx = 8.1, rw = 4.6;
    const row = (k, sym, fill, col, a, b, y) => {
      step(k);
      rect(s, rx, y, rw, 0.95, { fill, radius: 0.14 });
      circle(s, rx + 0.45, y + 0.475, 0.26, col);
      T(s, sym, { x: rx + 0.19, y: y + 0.215, w: 0.52, h: 0.52, fontSize: 20, bold: true, color: P.white, align: "center", valign: "middle" });
      T(s, [{ text: a, options: { bold: true, breakLine: true } }, { text: b, options: { color: P.muted, fontSize: 15 } }], { x: rx + 0.9, y, w: rw - 1.0, h: 0.95, fontSize: 19, valign: "middle" });
    };
    row(2, "=", P.panel, P.gray, "Same spot on the map as Mamba", "one state step per token", 2.3);
    row(3, "+", P.greenL, P.green, "Nonlinear update", "so it can pass the cup test", 3.4);
    row(3, "+", P.greenL, P.green, "Beside attention", "attention stays as it is", 4.5);
    step(4);
    T(s, "Loosely touches three of the paper's directions:", { x: M, y: 5.6, w: 6, h: 0.4, fontSize: 16, bold: true, color: P.muted });
    chip(s, "hybrid with attention", M, 6.1, 3.0, P.greenL, P.greenD, { size: 15, h: 0.45 });
    chip(s, "an objective for the state", M + 3.15, 6.1, 3.2, P.greenL, P.greenD, { size: 15, h: 0.45 });
    chip(s, "recurrence after pretraining (test 2)", M + 6.5, 6.1, 4.2, P.greenL, P.greenD, { size: 15, h: 0.45 });
    s.addNotes("On the paper's map, our model recurs sideways, one step per token. [click] So it lands in the same cell as Mamba, DeltaNet and RWKV-7. [click] Same type of recurrence as Mamba. [click] But two differences: our update is nonlinear, which is what lets it pass the cup test, and it runs beside attention as an add-on rather than replacing it. The paper argues attention also makes the recurrence easier to train; in our runs it also let the model get by without a lasting state, unless we added the state loss. [click] It also touches three of the paper's directions, loosely: it's a recurrent-plus-attention hybrid, it uses a training objective for the state, and in our second test we add the recurrence to an already-pretrained GPT-2.");
  }

  // ====== 28 TEST 1 ======
  {
    const s = content("Our results", "Test 1: trained on 32 swaps, still correct at 2048", "results");
    T(s, "Small models trained from scratch (width 128). Accuracy on fresh random test sequences; chance = 1/120.", { x: M, y: 1.6, w: 12.1, h: 0.4, fontSize: 17, italic: true, color: P.muted });
    // example input / output
    rect(s, M, 2.15, 3.75, 4.5, { fill: P.panel, radius: 0.16 });
    const CUPC = [P.purple, P.blue, P.teal, P.amber, P.red];
    T(s, "input: one swap per token", { x: M + 0.25, y: 2.25, w: 3.3, h: 0.4, fontSize: 16, bold: true, color: P.purple });
    T(s, "output after every token: where each cup is", { x: M + 0.25, y: 3.25, w: 3.3, h: 0.6, fontSize: 16, bold: true, color: P.greenD });
    const swaps = [[0, 2], [1, 4], [0, 3]], order = [0, 1, 2, 3, 4];
    swaps.forEach(([a, b], k) => {
      const x = M + 0.25 + k * 0.95;
      chip(s, `${a + 1}↔${b + 1}`, x, 2.7, 0.82, P.purpleL, P.purple, { size: 14, h: 0.36 });
      [order[a], order[b]] = [order[b], order[a]];
      order.forEach((ci, j) => circle(s, x + 0.41, 3.98 + j * 0.2, 0.075, CUPC[ci]));
    });
    T(s, "…", { x: M + 3.1, y: 2.68, w: 0.4, h: 0.4, fontSize: 18, bold: true, color: P.purple });
    T(s, "(1 of 120 orders)", { x: M + 0.25, y: 5.0, w: 3.3, h: 0.3, fontSize: 13, color: P.muted });
    T(s, [{ text: "train ", options: { color: P.muted } }, { text: "32 swaps", options: { bold: true, color: P.purple } }, { text: "   test ", options: { color: P.muted } }, { text: "up to 2048", options: { bold: true, color: P.amberD } }], { x: M + 0.25, y: 5.55, w: 3.4, h: 0.8, fontSize: 18, valign: "middle" });
    step(1);
    const cats = ["1–32 (train)", "33–64", "65–128", "129–256", "257–512"];
    s.addChart(pres.charts.LINE, [
      { name: "Transformer (8 layers)", labels: cats, values: [0.997, 0.361, 0.008, 0.008, 0.009] },
      { name: "Ours, naive training", labels: cats, values: [1.0, 0.448, 0.058, 0.015, 0.010] },
      { name: "Ours + state loss", labels: cats, values: [1.0, 1.0, 0.999, 0.968, 0.916] },
      { name: "Ours + state loss + warm-up", labels: cats, values: [1.0, 1.0, 1.0, 1.0, 1.0] },
    ], {
      x: 4.55, y: 2.05, w: 8.25, h: 4.75, objectName: nm(),
      chartColors: [P.gray, P.amber, "7FD1B0", P.green], lineSize: 3.5, lineDataSymbol: "circle", lineDataSymbolSize: 9,
      valAxisMinVal: 0, valAxisMaxVal: 1, valAxisMajorUnit: 0.25, valAxisLabelFormatCode: "0.00",
      catAxisLabelFontSize: 13, valAxisLabelFontSize: 13, catAxisLabelColor: P.muted, valAxisLabelColor: P.muted,
      catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", legendFontFace: "+mn-lt",
      valGridLine: { color: "E3E7EE", size: 0.75 }, catGridLine: { style: "none" },
      showLegend: true, legendPos: "b", legendFontSize: 14, legendColor: P.ink,
      showValAxisTitle: true, valAxisTitle: "test accuracy", valAxisTitleFontSize: 13, valAxisTitleColor: P.muted, valAxisTitleFontFace: "+mn-lt",
      showCatAxisTitle: true, catAxisTitle: "position in the sequence (swaps so far)", catAxisTitleFontSize: 13, catAxisTitleColor: P.muted, catAxisTitleFontFace: "+mn-lt",
    });
    step(2);
    box(s, [{ text: "1025–2048: still 1.000", options: { bold: true, breakLine: true } }, { text: "not tested beyond 2048", options: { fontSize: 14 } }], 10.35, 3.75, 2.35, 1.0, P.green, P.white, { size: 17, radius: 0.12 });
    s.addNotes("Test one: the cup task itself, with small models trained from scratch. On the left, what the model sees: one swap per token, by place. After every token it must say where each cup is, one of 120 orders. We train on 32 swaps and test on fresh random sequences up to 2048 swaps long, never seen in training. [click] Gray: an 8-layer transformer, near-perfect inside the training length, then it falls to chance. Amber: our model, 4 layers plus the GRU, trained naively: the same collapse. Light green: with the state loss, 0.92. That's an average of three perfect seeds and three that drift to 0.75 to 0.88. Dark green: state loss plus warm-up, 1.000 at every position. [click] It stays at 1.000 from 1025 to 2048, 64 times the training length. We didn't test beyond 2048. Two honest notes. First, a GRU alone with the same state loss also gets 1.000 up to 512, so on this task the recurrent cell does the tracking; keeping attention matters for tests 2 and 3. Second, the transformer was only trained up to 32, so its failure here is a failure to generalize in length; this test doesn't directly measure the depth limit.");
  }

  // ====== 29 TEST 2 ======
  {
    const s = content("Our results", "Test 2: added to GPT-2, it solves 128-swap puzzles", "results");
    T(s, "Pretrained GPT-2 small (124M) + our state, then fine-tuned. Trained on 1–16 swaps.", { x: M, y: 1.6, w: 12.1, h: 0.4, fontSize: 17, italic: true, color: P.muted });
    box(s, "“Cups: A B C D E. swap 1 3. swap 2 5. Answer: C E A D B”", M, 2.1, 8.4, 0.5, P.panel, P.ink, { size: 15, font: "Courier New", radius: 0.1 });
    T(s, "letters = cups, numbers = places", { x: 9.15, y: 2.1, w: 3.6, h: 0.5, fontSize: 15, italic: true, color: P.muted, valign: "middle" });
    step(1);
    const cats = ["8", "16", "32", "64", "128"];
    s.addChart(pres.charts.LINE, [
      { name: "GPT-2, no state (trained 3× longer)", labels: cats, values: [1.0, 0.95, 0.009, 0.007, 0.001] },
      { name: "GPT-2 + our state", labels: cats, values: [1.0, 1.0, 1.0, 1.0, 1.0] },
    ], {
      x: M - 0.1, y: 2.75, w: 7.4, h: 4.05, objectName: nm(),
      chartColors: [P.gray, P.green], lineSize: 3.5, lineDataSymbol: "circle", lineDataSymbolSize: 9,
      valAxisMinVal: 0, valAxisMaxVal: 1, valAxisMajorUnit: 0.25, valAxisLabelFormatCode: "0.00",
      catAxisLabelFontSize: 14, valAxisLabelFontSize: 13, catAxisLabelColor: P.muted, valAxisLabelColor: P.muted,
      catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", legendFontFace: "+mn-lt",
      valGridLine: { color: "E3E7EE", size: 0.75 }, catGridLine: { style: "none" },
      showLegend: true, legendPos: "b", legendFontSize: 14, legendColor: P.ink,
      showValAxisTitle: true, valAxisTitle: "test accuracy (whole answer)", valAxisTitleFontSize: 13, valAxisTitleColor: P.muted, valAxisTitleFontFace: "+mn-lt",
      showCatAxisTitle: true, catAxisTitle: "number of swaps (trained on 1–16)", catAxisTitleFontSize: 13, catAxisTitleColor: P.muted, catAxisTitleFontFace: "+mn-lt",
    });
    const tiles = [["1.00", "at 128 swaps", P.green], ["18.4", "perplexity (GPT-2 fine-tuned the same 6000 steps: 19.6)", P.green], ["1.00", "cup order read straight from the state, at 128 swaps", P.green]];
    tiles.forEach(([v, l, col], i) => {
      step(i + 2);
      const y = 2.85 + i * 1.25;
      rect(s, 8.15, y, 4.55, 1.08, { fill: P.panel, radius: 0.14 });
      T(s, v, { x: 8.35, y, w: 1.55, h: 1.08, fontSize: 34, bold: true, color: col, valign: "middle" });
      T(s, l, { x: 9.95, y, w: 2.65, h: 1.08, fontSize: 16, bold: true, valign: "middle" });
    });
    step(0);
    source(s, "Best of 4 state-loss variants (2 seeds each), chosen on these puzzles; others: 0.62–0.99 at 128. 500 fresh puzzles per length.");
    s.addNotes("Test two follows the paper's last direction: can we add recurrence to an already-pretrained model? We took pretrained GPT-2 small, 124 million parameters, and added the GRU state. Its projection starts at zero, so at the start the model is just GPT-2. We first train the state with GPT-2 frozen, then fine-tune everything on WikiText mixed with cup puzzles written as text, with 1 to 16 swaps. In the prompt, letters are cups and numbers are places. [click] The control is plain GPT-2 fine-tuned on the same mix, with the same state labels read off its last layer, trained three times longer. It learns the training range, then collapses. Ours stays at 1.00. [click] At 128 swaps, 8 times the training range, ours gets 1.00 on fresh test puzzles. [click] WikiText test perplexity is 18.4, versus 19.6 for GPT-2 fine-tuned the same way for the same number of steps. On LAMBADA and HellaSwag it matches that control. [click] And a probe on the state reads the exact cup order even at 128 swaps, so the state itself stays right. We should mention: this is the best of four state-loss variants, 2 seeds each, chosen on these same test puzzles. The others get 0.62 to 0.99 at 128 swaps.");
  }

  // ====== 30 TEST 3 ======
  {
    const s = content("Our results", "Test 3: one model learns language and cups together", "results");
    T(s, "Trained from scratch on children's stories + cup puzzles (length 32). 6 layers, width 384.", { x: M, y: 1.6, w: 12.1, h: 0.4, fontSize: 17, italic: true, color: P.muted });
    step(1);
    s.addChart(pres.charts.BAR, [{ name: "Cups at 1025–2048", labels: ["Transformer (best cup-loss weight)", SHORT], values: [0.008, 0.994] }], {
      x: M, y: 2.2, w: 5.9, h: 4.55, barDir: "col", objectName: nm(),
      chartColors: [P.gray, P.green], barGapWidthPct: 60,
      valAxisMinVal: 0, valAxisMaxVal: 1.1, valAxisMajorUnit: 0.25, valAxisLabelFormatCode: "0.00",
      catAxisLabelFontSize: 16, valAxisLabelFontSize: 13, catAxisLabelColor: P.ink, valAxisLabelColor: P.muted,
      catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt",
      valGridLine: { color: "E3E7EE", size: 0.75 }, catGridLine: { style: "none" },
      showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 18, dataLabelFontBold: true, dataLabelColor: P.ink, dataLabelFormatCode: "0.000",
      showLegend: false, showTitle: true, title: "cup test accuracy at 1025–2048 swaps (64×)", titleFontSize: 16, titleColor: P.muted, titleFontFace: "+mn-lt",
    });
    step(2);
    const rx = 7.0;
    s.addChart(pres.charts.BAR, [{ name: "Perplexity", labels: ["Transformer (best cup-loss weight)", SHORT, "Transformer, stories only"], values: [3.77, 3.72, 3.69] }], {
      x: rx, y: 2.2, w: 5.8, h: 3.0, barDir: "bar", objectName: nm(),
      chartColors: [P.gray, P.green, "C5CBD6"], barGapWidthPct: 45,
      valAxisMinVal: 0, valAxisMaxVal: 4.5, valAxisHidden: true, catAxisOrientation: "maxMin",
      catAxisLabelFontSize: 15, catAxisLabelColor: P.ink, catAxisLabelFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt",
      valGridLine: { style: "none" }, catGridLine: { style: "none" },
      showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 17, dataLabelFontBold: true, dataLabelColor: P.ink, dataLabelFormatCode: "0.00",
      showLegend: false, showTitle: true, title: "language: validation perplexity (lower = better)", titleFontSize: 15, titleColor: P.muted, titleFontFace: "+mn-lt",
    });
    step(3);
    box(s, "Same language quality, but only ours tracks the cups", rx, 5.5, 5.8, 1.0, P.greenL, P.greenD, { size: 20, bold: true, radius: 0.14, margin: 0.2 });
    s.addNotes("Test three is the hardest: one model, trained from scratch on children's stories and the cup task at the same time. [click] At 1025 to 2048 swaps, 64 times the training length, the best transformer is at chance, 0.008, and ours gets 0.994. [click] On language they're about the same: validation perplexity 3.77 for the transformer and 3.72 for ours. A transformer trained on the stories alone gets 3.69. For the transformer we picked the cup-loss weight with the best perplexity that still learns the cups at length 32. [click] Same language quality, but only ours tracks the cups. At no cup-loss weight we tried did the transformer generalize beyond length 32.");
  }

  // ====== 31 LIMITS ======
  {
    const s = content("Our results", "Limits of our experiments", "results");
    const cards = [
      [I.tagsW, P.amber, "The state loss needs labels", "a label for every intermediate state; real text has none"],
      [I.compressW, P.blue, "Small scale", "up to ~127M parameters, 2–6 seeds per setting"],
      [I.balanceW, P.purple, "Language: no gain", "perplexity about the same as a transformer"],
      [I.hourglassW, P.teal, "The GRU is sequential", "so training is slower"],
    ];
    const cw = 5.85, ch = 2.05;
    cards.forEach(([icn, col, t, sub], i) => {
      step(i + 1);
      const x = M + (i % 2) * (cw + 0.43), y = 1.9 + Math.floor(i / 2) * (ch + 0.3);
      rect(s, x, y, cw, ch, { fill: P.panel, radius: 0.16 });
      circle(s, x + 0.75, y + ch / 2, 0.45, col); img(s, icn, x + 0.53, y + ch / 2 - 0.22, 0.44, 0.44);
      T(s, [{ text: t, options: { bold: true, fontSize: 23, breakLine: true } }, { text: sub, options: { fontSize: 17, color: P.muted } }], { x: x + 1.45, y, w: cw - 1.65, h: ch, valign: "middle" });
    });
    s.addNotes("The limits of what we did. [click] The state loss needs a label for every intermediate state. In tests 1 and 3 those are the task's own labels; in test 2 we add a label after every swap, and the control gets them too. Real text doesn't come with state labels. [click] The scale is small: up to GPT-2 small plus our cell, about 127 million parameters, and 2 to 6 seeds per setting. [click] On language modeling there's no gain: perplexity is about the same. [click] And the GRU runs sequentially, so training is slower. Backup for questions, on why we trust the perfect scores: test sequences are fresh and random; evaluation is causal and the state head isn't used at test time; a probe reads the exact cup order from the state; controls trained on the same labels fail; and weaker versions of our recipe do degrade. The cup task is a finite-state machine, and the state loss trains the GRU to be that machine, which is why it generalizes to any length.");
  }

  // ====== 31 TAKEAWAYS ======
  {
    const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Wrap-up" });
    T(s, "Takeaways", { x: M, y: 0.7, w: 8, h: 0.8, fontSize: 40, bold: true, color: P.white });
    const rows = [
      ["The paper", "In a standard transformer, information only flows up, so the state runs out of depth. The fix is the right kind of recurrence.", "AEB4CC"],
      ["Ours", "A small recurrent state fed into the bottom layer, plus a state loss, tracks state far past the training length: 64× from scratch, 8× in GPT-2.", P.greenBright],
      ["Next", "State losses without labels, larger scale, comparison with DeltaNet and RWKV-7", "F5C46B"],
    ];
    rows.forEach(([a, b, col], i) => {
      step(i + 1);
      const y = 2.0 + i * 1.5;
      T(s, a, { x: M, y, w: 2.6, h: 1.2, fontSize: 24, bold: true, color: col });
      T(s, b, { x: M + 2.8, y, w: 9.3, h: 1.25, fontSize: 22, color: P.white });
    });
    s.addNotes("To wrap up. [click] The paper: in a standard transformer, information only flows up, so a running state climbs the stack and runs out of depth. Chain-of-thought patches it; the real fix is recurrence, of the right kind, with an expressive update. [click] Our extension: put a small recurrent state at the bottom of the network and train it directly. We get near-perfect state tracking far beyond the training length, 64 times on the synthetic task and inside a language model trained from scratch, and 8 times inside a pretrained GPT-2, at almost no cost in perplexity. [click] Next steps: state objectives that don't need labels, larger scale, and a head-to-head comparison with DeltaNet and RWKV-7.");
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
    s.addNotes("Thank you, we're happy to take questions.");
  }

  await pres.writeFile({ fileName: OUT });
  if (applyTheme) await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})().catch((e) => { console.error(e); process.exit(1); });
