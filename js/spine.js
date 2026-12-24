// Layout, glyphs and the bead/trail engine for the spine homepage.
import { HEAD, EXIT_C1, catmull, beadTargetY, cumMaxSamples, lenAtY, scaleFor, modeFor, phoneWaypoints } from './geometry.js';

const NS = 'http://www.w3.org/2000/svg';
const $ = id => document.getElementById(id);
const set = (el, a) => { for (const k in a) el.setAttribute(k, a[k]); return el; };
const mk = (tag, a, parent) => { const e = set(document.createElementNS(NS, tag), a); if (parent) parent.appendChild(e); return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);
const INK = '#26231f', PAPER = '#f8f6f1';

// ---------------------------------------------------------------- glyphs

// Research: the big circle (static) plus one slot per remaining paper.
// Slots are listed in the order they are dropped if there are fewer papers.
const PAPER_SLOTS = [
  { id: 'R1', cx: 852, cy: 23, r: 21, fill: '#2a78d6', w: 2.3 },
  { id: 'R2', cx: 910, cy: 23, r: 21, fill: '#2497d3', w: 2.3 },
  { id: 'R3', cx: 968, cy: 23, r: 21, fill: '#2661aa', w: 2.3 },
  { id: 'R4', cx: 1026, cy: 23, r: 21, fill: '#7cc6ea', w: 2.3 },
  { id: 'B', cx: 430, cy: 74, r: 28, fill: '#7cc6ea', w: 2.4 },
  { id: 'M5', cx: 1058, cy: 232, r: 13, fill: '#2a78d6', w: 2.3 },
  { id: 'M1', cx: 999, cy: 189, r: 15, fill: '#7cc6ea', w: 2.3 },
  { id: 'M4', cx: 1015, cy: 326, r: 26, fill: '#2661aa', w: 2.4 },
  { id: 'M2', cx: 967, cy: 268, r: 27, fill: '#2497d3', w: 2.4 },
  { id: 'M3', cx: 918, cy: 332, r: 36, fill: 'url(#gPurp)', w: 2.5 },
  { id: 'A', cx: 353, cy: 31, r: 31, fill: 'url(#gPurp)', w: 2.4 },
];
const OPEN_PREF = ['M5', 'R4', 'R3', 'R2', 'R1', 'B', 'M1', 'M4', 'M2', 'M3', 'A'];
const ROW_BLUES = ['#2497d3', '#2661aa', '#7cc6ea', '#2a78d6'];

function buildPaperCircles(nPub, nWip) {
  const gL = $('pcL'), gR = $('pcR'), gRow = $('pcRow'); gL.innerHTML = ''; gR.innerHTML = ''; gRow.innerHTML = '';
  const need = Math.max(0, nPub + nWip - 1);            // the big circle is paper #1
  let slots = PAPER_SLOTS.slice(Math.max(0, PAPER_SLOTS.length - need));
  // more papers than slots: extend the row leftward to x=562, then wrap into rows above (1026 → 562)
  for (let k = 0; slots.length < need; k++) {
    const row = k < 5 ? 0 : 1 + Math.floor((k - 5) / 9), col = k < 5 ? k : (k - 5) % 9;
    slots.unshift({ id: 'X' + k, cx: row ? 1026 - 58 * col : 794 - 58 * col, cy: 23 - 58 * row, r: 21, fill: ROW_BLUES[k % 4], w: 2.3 });
  }
  const used = new Set(slots.map(s => s.id));
  const open = new Set([...new Set([...OPEN_PREF.filter(id => used.has(id)), ...slots.map(s => s.id)])].slice(0, nWip));
  // draw in composition order (row, pair, molecule) so overlaps read the same as the mockup
  slots.sort((a, b) => PAPER_SLOTS.indexOf(a) - PAPER_SLOTS.indexOf(b));
  for (const s of slots) {
    const g = (s.id === 'A' || s.id === 'B') ? gL : /^[RX]/.test(s.id) ? gRow : gR;
    if (open.has(s.id)) { mk('circle', { cx: s.cx, cy: s.cy, r: s.r, fill: PAPER, stroke: INK, 'stroke-width': s.w, filter: 'url(#pen)' }, g); continue; }
    mk('circle', { class: 'pf', cx: s.cx, cy: s.cy, r: s.r, fill: s.fill }, g);
    mk('circle', { cx: s.cx, cy: s.cy, r: s.r, fill: 'none', stroke: INK, 'stroke-width': s.w, filter: 'url(#pen)' }, g);
  }
}

// Talks: the heading square is talk #1; the row holds the rest,
// alternating framed squares and plain orange ones.
function buildTalkRow(nTalks) {
  const tr = $('talkrow'); tr.innerHTML = '';
  const cy = 108; let x = 161;
  for (let i = 0; i < nTalks - 1; i++) {
    const framed = i % 2 === 0, s = framed ? (i === 4 ? 74 : 68) : 38;
    if (framed) {
      mk('rect', { x, y: cy - s / 2, width: s, height: s, fill: '#ead7a9', class: 'pf' }, tr);
      mk('rect', { x, y: cy - s / 2, width: s, height: s, fill: 'none', stroke: INK, 'stroke-width': 2.4, filter: 'url(#pen)' }, tr);
      const n = s * .44;
      mk('rect', { x: x + (s - n) / 2, y: cy - n / 2, width: n, height: n, fill: i % 4 ? '#f0b52a' : '#eda100', class: 'pf', 'data-edge': '#e5762a' }, tr);
      mk('rect', { x: x + (s - n) / 2, y: cy - n / 2, width: n, height: n, fill: 'none', stroke: INK, 'stroke-width': 1.6, filter: 'url(#pen)' }, tr);
    } else mk('rect', { x, y: cy - s / 2, width: s, height: s, fill: '#e8742a', class: 'pf' }, tr);
    x += s + 12;
  }
  const k = Math.min(1, (1090 - 161) / Math.max(1, x - 12 - 161));   // many talks: shrink the row to fit
  if (k < 1) tr.setAttribute('transform', `translate(161 ${cy}) scale(${k.toFixed(4)}) translate(-161 ${-cy})`);
  else tr.removeAttribute('transform');
}

// Data: hex tile map of the 26 CHORUS states.
const TILES = { WI: [1, 5], NH: [1, 10], WA: [2, 0], MT: [2, 2], ND: [2, 3], IL: [2, 5], MI: [2, 6], MA: [2, 9], OR: [3, 0], SD: [3, 3], IA: [3, 4], OH: [3, 6], NJ: [3, 8], CT: [3, 9], RI: [3, 10],
  CA: [4, 0], CO: [4, 2], NE: [4, 3], MO: [4, 4], MD: [4, 8], AZ: [5, 1], KS: [5, 3], LA: [6, 4], HI: [7, 0], TX: [7, 3], FL: [7, 8] };
function buildHexmap() {
  const hm = $('hexmap'); if (hm.childElementCount) return;
  const blues = ['#7cc6ea', '#2497d3', '#2661aa', '#273b92', '#2a78d6'];
  const R = 23, W = Math.sqrt(3) * R, X0 = 604, Y0 = 52;
  Object.entries(TILES).forEach(([st, [r, c]]) => {
    const cx = X0 + c * W + (r % 2 ? W / 2 : 0), cy = Y0 + r * R * 1.5;
    const pts = [...Array(6)].map((_, k) => { const a = Math.PI / 180 * (60 * k - 30); return (cx + (R - 1.5) * Math.cos(a)).toFixed(1) + ',' + (cy + (R - 1.5) * Math.sin(a)).toFixed(1); }).join(' ');
    const h = (st.charCodeAt(0) * 7 + st.charCodeAt(1) * 3) % blues.length;
    mk('polygon', { points: pts, fill: PAPER }, hm);
    mk('polygon', { points: pts, fill: blues[h], class: 'pf' }, hm);
    mk('polygon', { points: pts, fill: 'none', stroke: INK, 'stroke-width': 1.8, filter: 'url(#pen)' }, hm);
    mk('text', { x: cx, y: cy + 4, 'text-anchor': 'middle', 'font-family': 'Newsreader', 'font-size': 12.5, 'font-weight': 500, fill: h >= 2 ? PAPER : INK }, hm).textContent = st;
  });
}

// CV: horizontal timeline, 2016 to now.
const BARS = [
  [2016.67, 2020.4, 96, '#2661aa', 'Brown · Sc.B. Physics'],
  [2018.75, 2019.5, 128, '#6250d6', 'Oxford', 1],
  [2023.67, 2026.95, 96, 'url(#gFade)', 'Michigan · Ph.D. Physics & Sociology'],
  [2017.2, 2018.2, 190, '#e87ba4', 'Graphics Lab'],
  [2018.45, 2018.7, 222, '#1baf7a', 'Harvard', 1],
  [2019.5, 2020.2, 190, '#eda100', 'CDL (part-time)'],
  [2020.2, 2023.55, 222, '#eb6834', 'Climate & Development Lab', 1],
  [2022, 2026.95, 190, 'url(#gFadeW)', 'IvyWise · Master Tutor'],
];
function buildTimeline() {
  const tl = $('timeline'); if (tl.childElementCount) return;
  const T0 = 2016, T1 = 2027, XA = 240, XB = 1040, yr = t => XA + (t - T0) / (T1 - T0) * (XB - XA);
  const label = (a, txt) => { mk('text', { 'font-family': 'Newsreader', ...a }, tl).textContent = txt; };
  label({ x: XA - 8, y: 116, 'text-anchor': 'end', 'font-size': 13, 'letter-spacing': 2, fill: '#6b655c' }, 'STUDY');
  label({ x: XA - 8, y: 212, 'text-anchor': 'end', 'font-size': 13, 'letter-spacing': 2, fill: '#6b655c' }, 'WORK');
  BARS.forEach(([a, b, y, f, txt, side]) => {
    const x = yr(a), w = yr(b) - yr(a);
    mk('rect', { x, y, width: w, height: 22, fill: f, class: 'pf' }, tl);
    if (!f.startsWith('url')) mk('rect', { x, y, width: w, height: 22, fill: 'none', stroke: INK, 'stroke-width': 1.8, filter: 'url(#pen)' }, tl);
    label(side ? { x: x + w + 8, y: y + 16, 'font-style': 'italic', 'font-size': 14, fill: INK } : { x: x + 2, y: y - 6, 'font-style': 'italic', 'font-size': 14, fill: INK }, txt);
  });
  const ax = mk('g', { filter: 'url(#pen)', stroke: INK, fill: 'none' }, tl);
  mk('path', { d: `M${XA} 268 L ${XB} 268`, 'stroke-width': 2 }, ax);
  for (let t = T0; t <= 2026; t++) {
    mk('path', { d: `M${yr(t)} 262 L ${yr(t)} 274`, 'stroke-width': 1.6 }, ax);
    label({ x: yr(t), y: 294, 'text-anchor': 'middle', 'font-size': 14, fill: '#6b655c' }, t);
  }
  const now = yr(2026.92);   // no filter: a zero-width bbox gives an empty filter region
  mk('path', { d: `M${now} 126 L ${now} 300`, stroke: '#dc4b2c', 'stroke-width': 1.6, 'stroke-dasharray': '3 5', fill: 'none' }, tl);
  label({ x: now + 6, y: 318, 'text-anchor': 'middle', 'font-style': 'italic', 'font-size': 14, fill: '#dc4b2c' }, 'now');
}

// Coloured pencil: every .pf shape becomes a wash, three masked texture
// layers and an inner edge stroke clipped to the shape.
let clipN = 0;
function pencilize() {
  document.querySelectorAll('.pf').forEach(el => {
    const fill = el.getAttribute('fill'), op = +(el.dataset.op || 1);
    const g = document.createElementNS(NS, 'g');
    const clip = mk('clipPath', { id: 'pc' + (++clipN) }, g);
    const sh = el.cloneNode(); sh.removeAttribute('class');
    if (el.getAttribute('fill-rule')) sh.setAttribute('clip-rule', el.getAttribute('fill-rule'));
    clip.appendChild(sh);
    const layer = a => { const c = el.cloneNode(); c.removeAttribute('class'); set(c, a); g.appendChild(c); };
    layer({ opacity: .3 * op });
    layer({ mask: 'url(#mA)', opacity: 1 * op });
    layer({ mask: 'url(#mC)', opacity: .85 * op });
    layer({ mask: 'url(#mB)', opacity: .7 * op });
    layer({ fill: 'none', stroke: el.dataset.edge || fill, 'stroke-width': el.dataset.edge ? 7 : 9, mask: 'url(#mA)', opacity: (el.dataset.edge ? .55 : .7) * op, 'clip-path': `url(#pc${clipN})` });
    g.setAttribute('filter', 'url(#pen)');
    el.replaceWith(g);
  });
}

export function buildGlyphs() {
  const papers = document.querySelectorAll('.list.papers li');
  const nWip = document.querySelectorAll('.list.papers li.wip').length;
  buildPaperCircles(papers.length - nWip, nWip);
  buildTalkRow(document.querySelectorAll('.list.talks li').length);
  buildHexmap();
  buildTimeline();
  buildTimelineV();
  pencilize();
}

// ---------------------------------------------------------------- desktop layout

// Sections after About stack by measured height; the spine threads waypoints
// given in section-local coordinates (T = section top, H = section height).
const SECTIONS = [
  { id: 'research', deco: ['deco-research', 'deco-research-top'], gap: 110, blockTop: 200,
    way: (T, H) => [[250, T - 150], [318, T + 60], [318, T + 150], [250, T + 300], [110, T + 520], [96, T + H - 180]] },
  { id: 'talks', deco: ['deco-talks'], gap: 90, blockTop: 162,
    way: (T, H) => [[118, T + 20], [96, T + 200], [118, T + H - 60]] },
  { id: 'data', deco: ['deco-data'], gap: 120, blockTop: 64,
    way: (T, H) => [[190, T - 40], [480, T + 18], [700, T + 112], [880, T + 210], [1010, T + 330]] },
  { id: 'notes', deco: ['deco-notes'], gap: 110, blockTop: 64,
    way: (T, H) => [[930, T - 50], [640, T - 10], [400, T + 40], [330, T + 130], [200, T + H + 20]] },
  { id: 'cv', deco: ['deco-cv'], gap: 110, blockTop: 340,
    way: (T, H) => [[150, T + 60], [128, T + 280], [140, T + 420], [140, T + H - 40]] },
  { id: 'end', deco: ['deco-end'], gap: 70, blockTop: 18,
    way: (T, H) => [[175, T + 10], [180, T + 40]] },
];
export const TOPS = {};

// Research figures sit beside the citation they illustrate, never overlapping each other.
function placeFigs() {
  let floor = 0;
  document.querySelectorAll('.list li[data-fig]').forEach(li => {
    const f = $(li.dataset.fig); if (!f) return;
    const top = Math.max(li.offsetTop - 30, floor);
    f.style.top = top + 'px';
    floor = top + f.offsetHeight + 36;
  });
}

export function layoutDesktop() {
  restoreDesktop();
  placeFigs();
  const a2 = $('about2');
  let y = a2.offsetTop + a2.offsetHeight;
  const pts = [[240, 752]];
  for (const s of SECTIONS) {
    const T = y + s.gap, b = $(s.id);
    b.style.top = (T + s.blockTop) + 'px';
    s.deco.forEach(id => $(id).setAttribute('transform', `translate(0 ${T})`));
    const H = s.blockTop + b.offsetHeight;
    TOPS[s.id] = T; pts.push(...s.way(T, H));
    y = T + H;
  }
  const PH = y + 120;
  $('page').style.height = PH + 'px';
  document.querySelectorAll('svg.marks').forEach(m => { m.style.height = PH + 'px'; m.setAttribute('viewBox', `0 0 1120 ${PH}`); });
  return { d: HEAD + catmull(pts, EXIT_C1), endY: TOPS.end + 40, pageH: PH };
}


// ---------------------------------------------------------------- desktop restore

// Attributes the phone layout changes, with their desktop values.
const DESKTOP_ATTRS = [
  ['namePath', 'd', 'M150 322 C 300 266, 560 214, 760 190'],
  ['nameText', 'font-size', '72'],
  ['nameTP', 'startOffset', '24%'],
  ['startNode', 'cx', '846'], ['startNode', 'cy', '102'],
  ['pframe', 'transform', ''],
  ['deco-about', 'transform', ''], ['rtL', 'transform', ''], ['rtR', 'transform', ''], ['rtRow', 'transform', ''],
  ['tk', 'transform', ''], ['dt', 'transform', ''], ['nt', 'transform', ''], ['timelineV', 'transform', ''],
];
function restoreDesktop() {
  for (const [id, a, v] of DESKTOP_ATTRS) v ? $(id).setAttribute(a, v) : $(id).removeAttribute(a);
}

// ---------------------------------------------------------------- phone layout

// CV on phones: vertical timeline, years running down, bars as vertical strokes.
function buildTimelineV() {
  const tl = $('timelineV'); if (tl.childElementCount) return;
  const T0 = 2016, T1 = 2027, Y0 = 28, PER = 24, yr = t => Y0 + (t - T0) * PER;
  const label = (a, txt) => { mk('text', { 'font-family': 'Newsreader', ...a }, tl).textContent = txt; };
  label({ x: 58, y: 12, 'font-size': 11, 'letter-spacing': 2, fill: '#6b655c' }, 'STUDY');
  label({ x: 196, y: 12, 'font-size': 11, 'letter-spacing': 2, fill: '#6b655c' }, 'WORK');
  const bars = [
    [2016.67, 2020.4, 58, '#2661aa', 'Brown · Sc.B.', 96],
    [2018.75, 2019.5, 76, '#6250d6', 'Oxford', 96],
    [2023.67, 2026.95, 58, 'url(#gFadeV)', 'Michigan · Ph.D.', 96],
    [2017.2, 2018.2, 196, '#e87ba4', 'Graphics Lab', 216],
    [2018.45, 2018.7, 196, '#1baf7a', 'Harvard', 216],
    [2019.5, 2020.2, 196, '#eda100', 'CDL (part-time)', 216],
    [2020.2, 2023.55, 196, '#eb6834', 'Climate & Development Lab', 216],
    [2022, 2026.95, 214, 'url(#gFadeWV)', 'IvyWise', 234],   // runs alongside CDL, so it takes a second column
  ];
  bars.forEach(([a, b, x, f, txt, lx]) => {
    const y = yr(a), h = yr(b) - yr(a);
    mk('rect', { x, y, width: 14, height: h, fill: f, class: 'pf' }, tl);
    if (!f.startsWith('url')) mk('rect', { x, y, width: 14, height: h, fill: 'none', stroke: INK, 'stroke-width': 1.6, filter: 'url(#pen)' }, tl);
    label({ x: lx, y: y + 11, 'font-style': 'italic', 'font-size': 13.5, fill: INK }, txt);
  });
  const ax = mk('g', { filter: 'url(#pen)', stroke: INK, fill: 'none' }, tl);
  mk('path', { d: `M44 ${yr(T0)} L 44 ${yr(T1)}`, 'stroke-width': 2 }, ax);
  for (let t = T0; t <= 2026; t++) {
    mk('path', { d: `M38 ${yr(t)} L 50 ${yr(t)}`, 'stroke-width': 1.5 }, ax);
    label({ x: 34, y: yr(t) + 4, 'text-anchor': 'end', 'font-size': 12, fill: '#6b655c' }, t);
  }
  const now = yr(2026.92);
  mk('path', { d: `M44 ${now} L 236 ${now}`, stroke: '#dc4b2c', 'stroke-width': 1.5, 'stroke-dasharray': '3 5', fill: 'none' }, tl);
  label({ x: 242, y: now + 4, 'font-style': 'italic', 'font-size': 13, fill: '#dc4b2c' }, 'now');
}

// Glyph bands: each section's marks, fitted into a band above its heading.
// A piece is a list of groups sharing one transform; pieces sit side by side,
// packed left unless justify is 'between' (first left, last right) or 'end'
// (all right). valign 'bottom' drops shorter pieces to the band's floor.
// Research is split so its marks frame the text: the big cluster opens the
// block top-left with the paper row leading into the heading, and the
// molecule closes it bottom-right.
const BANDS = [
  { block: 'about', band: 'band-about', parents: [], pieces: [['deco-about']], maxK: .72, capH: 140 },
  { block: 'research', band: 'band-research', parents: ['deco-research-top'], pieces: [['deco-research', 'rtL'], ['rtRow']], justify: 'between', valign: 'bottom', maxK: 1, capH: 210 },
  { block: 'research', band: 'band-research-end', parents: [], pieces: [['rtR']], justify: 'end', maxK: .8, capH: 150 },
  { block: 'talks', band: 'band-talks', parents: ['deco-talks'], pieces: [['tk']], maxK: 1, capH: 110 },
  { block: 'data', band: 'band-data', parents: ['deco-data'], pieces: [['dt']], maxK: 1, capH: 260 },
  { block: 'notes', band: 'band-notes', parents: ['deco-notes'], pieces: [['nt']], maxK: 1, capH: 90 },
  { block: 'cv', band: 'band-cv', parents: ['deco-cv'], pieces: [['timelineV']], maxK: 1, capH: 320 },
];
const GAP = 18;

function unionBBox(ids) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const id of ids) {
    const b = $(id).getBBox();
    x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export function layoutPhone() {
  const page = $('page'), W = page.clientWidth, GX = 34;
  restoreDesktop();
  for (const s of SECTIONS) { $(s.id).style.top = ''; s.deco.forEach(id => $(id).removeAttribute('transform')); }
  $('about2').style.top = ''; $('about').style.top = '';

  // header: photo frame, name on a short rising curve, start node under the menu
  const fk = 92 / 184;
  $('pframe').setAttribute('transform', `translate(${22 - 52 * fk} ${22 - 50 * fk}) scale(${fk})`);
  $('namePath').setAttribute('d', `M124 120 C 180 106, 260 88, ${W - 20} 72`);
  $('nameText').setAttribute('font-size', W < 400 ? '34' : '38');
  $('nameTP').setAttribute('startOffset', '3%');
  set($('startNode'), { cx: W - 32, cy: 104 });

  // bands: size each from its pieces, then place the pieces once the text has flowed
  const avail = W - 64 - 22;
  const plans = BANDS.map(b => {
    b.parents.forEach(id => $(id).removeAttribute('transform'));
    const boxes = b.pieces.map(unionBBox);
    const totalW = boxes.reduce((a, x) => a + x.w, 0) + GAP * (boxes.length - 1);
    const maxH = Math.max(...boxes.map(x => x.h));
    const k = Math.min(b.maxK, avail / totalW, b.capH / maxH);
    $(b.band).style.height = Math.ceil(maxH * k + 14) + 'px';
    return { b, boxes, k, maxH };
  });
  for (const { b, boxes, k, maxH } of plans) {
    const blk = $(b.block), band = $(b.band), bw = Math.min(avail, blk.clientWidth);
    const used = boxes.reduce((a, x) => a + x.w * k, 0) + GAP * (boxes.length - 1);
    const spare = Math.max(0, bw - used);
    let x = blk.offsetLeft + (b.justify === 'end' ? spare : 0);
    const gap = GAP + (b.justify === 'between' && boxes.length > 1 ? spare / (boxes.length - 1) : 0);
    const top = blk.offsetTop + band.offsetTop;
    b.pieces.forEach((ids, i) => {
      const bx = boxes[i], y = top + (maxH - bx.h) * k * (b.valign === 'bottom' ? 1 : .5);
      const tf = `translate(${(x - bx.x * k).toFixed(1)} ${(y - bx.y * k).toFixed(1)}) scale(${k.toFixed(4)})`;
      ids.forEach(id => $(id).setAttribute('transform', tf));
      x += bx.w * k + gap;
    });
  }

  // spine: head sweeps under the name, then the gutter threads every block
  const order = ['about', 'about2', 'research', 'talks', 'data', 'notes', 'cv'];
  const blocks = order.map((id, i) => { const e = $(id); return { top: e.offsetTop, bottom: e.offsetTop + e.offsetHeight, swing: i % 2 ? 10 : 16 }; });   // 34 + 16 + bead r 11 < 64
  const end = $('end'), endY = end.offsetTop + 16;
  $('deco-end').setAttribute('transform', `translate(${GX - 180} ${endY - 40})`);
  const head = [[W - 32, 104], [W - 70, 134], [W * .55, 160], [150, 176], [70, 186]];
  const pts = [...head, ...phoneWaypoints(blocks, GX), [GX, endY]];
  for (const s of SECTIONS) TOPS[s.id] = $(s.id).offsetTop;

  const PH = page.offsetHeight;
  document.querySelectorAll('svg.marks').forEach(m => { m.style.height = PH + 'px'; m.setAttribute('viewBox', `0 0 ${W} ${PH}`); });
  return { d: 'M' + pts[0].join(' ') + catmull(pts, undefined, { monotoneY: true }), endY, pageH: PH };
}

// ---------------------------------------------------------------- bead + trail

const SEG = 30, TRAIL = 700, STEP = 3;
const STOPS = [[0, [39, 59, 146]], [.45, [38, 97, 170]], [.75, [36, 151, 211]], [1, [124, 198, 234]]];
const col = t => {
  for (let i = 1; i < STOPS.length; i++) if (t <= STOPS[i][0]) {
    const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], k = (t - a) / (b - a);
    return 'rgb(' + ca.map((c, j) => Math.round(c + (cb[j] - c) * k)).join(',') + ')';
  }
  return 'rgb(124,198,234)';
};

const B = { segs: [], bead: null, S: null, endY: 0, scale: 1, last: {}, s: 0, len: 0, p: 0, running: false, frames: 0, mounts: 0 };

// The inked spine: the sampled path cut into pieces of about CHUNK samples,
// each with a pen filter whose region is just that piece's box. The noise is in
// page coordinates, so the wobble is continuous across the joins.
const CHUNK = 160, PAD = 10;
function drawSpine(g, P) {
  const defs = $('spineFilters'); g.innerHTML = ''; defs.innerHTML = '';
  for (let a = 0, n = 0; a < P.length - 1; a += CHUNK, n++) {
    const pts = P.slice(a, Math.min(P.length, a + CHUNK + 1));
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const f = mk('filter', { id: 'penS' + n, filterUnits: 'userSpaceOnUse', x: x0 - PAD, y: y0 - PAD, width: x1 - x0 + 2 * PAD, height: y1 - y0 + 2 * PAD }, defs);
    mk('feTurbulence', { type: 'fractalNoise', baseFrequency: '.035', numOctaves: 2, seed: 4, result: 'n' }, f);
    mk('feDisplacementMap', { in: 'SourceGraphic', in2: 'n', scale: 3.2, xChannelSelector: 'R', yChannelSelector: 'G' }, f);
    mk('path', { d: 'M' + pts.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L'), filter: `url(#penS${n})` }, g);
  }
}

export function initBead(d, opts) {
  const travel = $('travel'), spine = $('spine'), trailG = $('trail');
  travel.setAttribute('d', d);
  trailG.innerHTML = ''; B.segs = [];
  for (let i = 0; i < SEG; i++) {
    const t = i / (SEG - 1);
    B.segs.push(mk('path', { stroke: col(t), 'stroke-width': (3.2 + 3.4 * t).toFixed(2), 'stroke-linejoin': 'round', opacity: Math.min(1, t * 5).toFixed(2) }, trailG));
  }
  B.bead = mk('circle', { r: 11, fill: INK }, trailG);
  B.S = cumMaxSamples(travel, STEP);
  drawSpine(spine, B.S.pts);
  B.endY = opts.endY; B.scale = opts.scale || 1; B.last = {};
  B.words = [...document.querySelectorAll('#navwords textPath')];
  // snap to where the new layout puts the bead, so it doesn't sweep in from its old spot
  B.s = canvasScroll();
  B.len = B.reduced ? B.S.L : targetLen(B.s);
  B.p = B.reduced ? 0 : smooth(clamp((B.s - 20) / 260, 0, 1));
  kick();
}

// The frame loop runs only while something is moving; scroll and resize restart it.
function kick() { if (!B.raf && B.S) B.raf = requestAnimationFrame(frame); }

const canvasScroll = () => Math.max(0, window.scrollY - $('stage').offsetTop) / B.scale;
const at = l => {
  const P = B.S.pts, f = clamp(l / STEP, 0, P.length - 1), i = Math.floor(f), k = f - i, a = P[i], b = P[Math.min(i + 1, P.length - 1)];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
};
function polyline(a, b) {
  const P = B.S.pts, pa = at(a);
  let d = 'M' + pa[0].toFixed(1) + ' ' + pa[1].toFixed(1);
  for (let i = Math.ceil(a / STEP); i * STEP < b && i < P.length; i++) d += 'L' + P[i][0].toFixed(1) + ' ' + P[i][1].toFixed(1);
  const pb = at(b); return d + 'L' + pb[0].toFixed(1) + ' ' + pb[1].toFixed(1);
}

// Path length the bead heads for at canvas scroll s. Over the last screenful
// the target ramps so that at max scroll it sits exactly on the end ring.
function targetLen(s) {
  const vh = window.innerHeight / B.scale;
  const maxS = Math.max(1, (document.documentElement.scrollHeight - window.innerHeight - $('stage').offsetTop) / B.scale);
  const yT = beadTargetY(s) + clamp((s - (maxS - vh)) / vh, 0, 1) * Math.max(0, B.endY - beadTargetY(maxS));
  return lenAtY(B.S, yT);
}
const REST = [40, 132, 254, 340, 430];
function frame() {
  B.frames++; B.raf = 0;
  const words = B.words;
  const sy = canvasScroll(), L = B.S.L, last = B.last;
  B.s += (sy - B.s) * 0.16; if (Math.abs(sy - B.s) < .1) B.s = sy;
  const tgt = targetLen(B.s);
  B.len += (tgt - B.len) * 0.2; if (Math.abs(tgt - B.len) < .05) B.len = tgt;
  const pT = smooth(clamp((B.s - 20) / 260, 0, 1));
  B.p += (pT - B.p) * 0.25; if (Math.abs(pT - B.p) < .001) B.p = pT;
  if (B.reduced) { B.len = L; B.p = 0; }          // reduced motion: bead parked at the end, nav at rest
  const len = B.len, p = B.p;

  if (last.len === len && last.p === p && last.sy === sy) return;   // nothing moved: let the loop sleep
  kick();

  if (last.len !== len) {
    const b = at(len); B.bead.setAttribute('cx', b[0].toFixed(1)); B.bead.setAttribute('cy', b[1].toFixed(1));
    const eff = B.reduced ? 0 : Math.min(TRAIL, len);
    B.segs.forEach((el, i) => {
      if (eff < 2) { el.setAttribute('d', ''); return; }
      const a = len - eff + eff * i / SEG; el.setAttribute('d', polyline(a, Math.min(len, a + eff / SEG + 1.5)));
    });
    const docked = len > L - 4;
    if (docked !== last.docked) { $('endRing').setAttribute('fill', docked ? '#7cc6ea' : PAPER); last.docked = docked; }
  }
  if (last.p !== p) {
    const endAt = $('rail').getTotalLength() - 4;
    words.forEach((tp, i) => {
      const local = smooth(clamp(p * 1.8 - (words.length - 1 - i) * 0.2, 0, 1));
      tp.setAttribute('startOffset', lerp(REST[i], endAt, local));
      tp.parentNode.style.opacity = 1 - smooth(clamp((local - .7) / .3, 0, 1));
      tp.parentNode.style.pointerEvents = local > .5 ? 'none' : 'auto';
    });
  }
  if (last.sy !== sy) placeBurger();
  last.len = len; last.p = p; last.sy = sy;
}

function placeBurger() {
  if (mode === 'phone') {
    const bx = document.documentElement.clientWidth - 60;
    $('burger').style.transform = `translate(${bx}px, 10px)`;
    $('menu').style.transform = `translate(${bx - 248}px, 10px)`;
    return;
  }
  const r = $('page').getBoundingClientRect(), k = B.scale;
  const bx = r.left + 1008 * k, by = Math.max(r.top + 210 * k, 20);
  $('burger').style.transform = `translate(${bx}px, ${by}px) scale(${k})`;
  $('menu').style.transform = `translate(${bx - 248 * k}px, ${by}px) scale(${k})`;
}

// ---------------------------------------------------------------- wiring

function scrollToSection(id) {
  const behavior = B.reduced ? 'auto' : 'smooth';
  const top = mode === 'phone' ? Math.max(0, $(id).offsetTop - 16)
    : $('stage').offsetTop + (id === 'about' ? 440 : (TOPS[id] ?? 0) - 120) * B.scale;
  window.scrollTo({ top, behavior });
  // keyboard and screen-reader users continue from the section they picked
  const target = $(id).querySelector('h2') || $(id);
  target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}

function setMenu(open) {
  $('menu').classList.toggle('open', open);
  $('burger').setAttribute('aria-expanded', String(open));
}

let pageH = 0;
// Scale the desktop canvas to the window; the stage reserves the scaled height.
function applyScale() {
  const k = mode === 'phone' ? 1 : scaleFor(document.documentElement.clientWidth);
  document.documentElement.style.setProperty('--s', k);
  $('stage').style.height = Math.ceil(pageH * k) + 'px';
  B.scale = k; B.last.sy = null; kick();
  return k;
}

let mode = null, mountedW = 0;
// Idempotent: rebuilds layout, spine and bead for the current window.
export function mount(opts = {}) {
  B.mounts++;
  B.reduced = opts.reducedMotion ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // clientWidth is the layout viewport: pinch-zoom on iOS shrinks innerWidth, not this
  mode = modeFor(document.documentElement.clientWidth);
  mountedW = document.documentElement.clientWidth;
  document.documentElement.classList.toggle('phone', mode === 'phone');
  buildGlyphs();
  const { d, endY, pageH: h } = mode === 'phone' ? layoutPhone() : layoutDesktop();
  pageH = h;
  const k = applyScale();
  initBead(d, { scale: k, endY });
}

let wired = false;
function wire() {
  if (wired) return; wired = true;
  $('burger').addEventListener('click', () => setMenu(!$('menu').classList.contains('open')));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('menu').classList.contains('open')) { setMenu(false); $('burger').focus(); } });
  document.querySelectorAll('[data-go]').forEach(el => el.addEventListener('click', e => {
    e.preventDefault(); setMenu(false); scrollToSection(el.dataset.go);
  }));
  window.addEventListener('scroll', kick, { passive: true });
  let ft = 0;
  if (document.fonts) document.fonts.addEventListener('loadingdone', () => { clearTimeout(ft); ft = setTimeout(mount, 100); });
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => mount());
  let t = 0;
  window.addEventListener('resize', () => {
    applyScale();                                  // keep desktop scale live while dragging
    clearTimeout(t);
    t = setTimeout(() => {
      // phone text reflows with width, and crossing the breakpoint swaps compositions
      const w = document.documentElement.clientWidth;
      if (modeFor(w) !== mode || (mode === 'phone' && w !== mountedW)) mount();
    }, 150);
  });
}

function start() {
  wire();
  mount();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(mount);
}

window.spineApp = { mount, buildGlyphs, TOPS, dockCheck: () => ({ target: targetLen(canvasScroll()), L: B.S.L }),
  state: () => ({ len: B.len, frames: B.frames, mounts: B.mounts }) };   // for console checks (window.spine is the #spine element)
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
