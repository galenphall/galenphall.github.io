// Pure geometry for the spine layout. No DOM access, so Node can test it.

// Fixed head of the desktop spine: start node, under the name, down to the
// About node, ending inside the About triangle.
export const HEAD = 'M846 102 C 858 150, 846 190, 760 204 C 560 230, 300 280, 172 340 C 92 378, 76 452, 80 540 C 82 590, 100 616, 123 630 L 205 708 L 240 752';

// First control point of the spline after HEAD: continues HEAD's last
// direction so the exit from the triangle has no kink.
export const EXIT_C1 = [283, 807];

const f = v => v.toFixed(1).replace(/\.0$/, '');

// Catmull-Rom spline through pts, as cubic Bezier segments (" C ...").
// firstC1 optionally overrides the first segment's first control point.
// opts.monotoneY clamps control points' y to their segment's y range, so a
// descending path never dips past a point and climbs back (unevenly spaced
// points otherwise overshoot).
export function catmull(pts, firstC1, opts = {}) {
  let d = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = (i === 0 && firstC1) ? [...firstC1] : [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    if (opts.monotoneY) {
      const lo = Math.min(p1[1], p2[1]), hi = Math.max(p1[1], p2[1]);
      c1[1] = Math.min(hi, Math.max(lo, c1[1])); c2[1] = Math.min(hi, Math.max(lo, c2[1]));
    }
    d += ` C ${f(c1[0])} ${f(c1[1])}, ${f(c2[0])} ${f(c2[1])}, ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

// Canvas y the bead aims for at scroll s (canvas px). It runs a little ahead
// of the scroll at the top, so it leaves the header quickly.
export const beadTargetY = s => 102 + s + Math.min(s, 320) * 0.45;

// Sample a path every `step` units. y is the running maximum, so lookups by y
// stay monotonic even where the path doubles back upward.
export function cumMaxSamples(path, step = 3) {
  const L = path.getTotalLength(), len = [], y = [], pts = [];
  let m = -Infinity;
  for (let l = 0; l <= L + step; l += step) {
    const q = path.getPointAtLength(Math.min(l, L));
    m = Math.max(m, q.y);
    len.push(Math.min(l, L)); y.push(m); pts.push([q.x, q.y]);
  }
  return { len, y, pts, L, step };
}

// Path length at which the running-max y first reaches y (linear between samples).
export function lenAtY(s, y) {
  const N = s.y.length - 1;
  if (y <= s.y[0]) return s.len[0];
  if (y >= s.y[N]) return s.len[N];
  let lo = 0, hi = N;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; (s.y[m] < y) ? lo = m : hi = m; }
  const k = (y - s.y[lo]) / ((s.y[hi] - s.y[lo]) || 1);
  return s.len[lo] + (s.len[hi] - s.len[lo]) * k;
}

// Below this viewport width the phone composition takes over.
export const MODE_BREAK = 960;
export const modeFor = vw => (vw >= MODE_BREAK ? 'desktop' : 'phone');

// Desktop canvas (1120px, designed for a 1170px window) scaled to the window,
// capped so the texture tiles stay crisp on big monitors.
export const scaleFor = vw => Math.min(vw / 1170, 1.25);

// Phone spine: runs down a left gutter, swinging out a little near the top of
// each block and leaning back in through its middle. Points stay left of the
// text column and strictly descend; one point per half-block keeps the curve
// loose where blocks meet.
export function phoneWaypoints(blocks, gutterX = 34) {
  const first = blocks[0], last = blocks[blocks.length - 1];
  const pts = [[gutterX + first.swing, first.top]];
  for (const b of blocks) {
    const h = b.bottom - b.top;
    if (b !== first) pts.push([gutterX + b.swing, b.top + Math.min(60, h * 0.2)]);
    pts.push([gutterX - 12, b.top + h * 0.62]);
  }
  pts.push([gutterX + 2, last.bottom]);
  return pts;
}
