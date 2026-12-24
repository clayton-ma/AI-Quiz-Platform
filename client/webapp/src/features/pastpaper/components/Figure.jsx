import { useId } from "react";

/**
 * SVG renderer for resolved template figures (see the "Figures" section of
 * server/src/data/templateSpec.md). Input comes from engine/instantiate.js, where every
 * coordinate is already a number.
 */

const PAD = 22; // px around the plot area for labels
const INK = "#1f2a37";
const FILL = "#228be6";
const FILL_OPACITY = 0.15;

const DIRS = {
  n: [0, 1], ne: [0.7, 0.7], e: [1, 0], se: [0.7, -0.7],
  s: [0, -1], sw: [-0.7, -0.7], w: [-1, 0], nw: [-0.7, 0.7],
};

function collectXY(fig) {
  const pts = Object.values(fig.points);
  for (const it of fig.items) {
    for (const k of ["at", "from", "to", "center"]) if (Array.isArray(it[k])) pts.push(it[k]);
    if (it.points) pts.push(...it.points);
    if (Array.isArray(it.through) && Array.isArray(it.through[0])) pts.push(...it.through);
    if (it.center && it.r) {
      pts.push([it.center[0] - it.r, it.center[1] - it.r], [it.center[0] + it.r, it.center[1] + it.r]);
    }
    if (it.type === "function" && it.domain) {
      for (let i = 0; i <= 40; i++) {
        const x = it.domain[0] + ((it.domain[1] - it.domain[0]) * i) / 40;
        const y = safe(it.fn, x);
        if (Number.isFinite(y)) pts.push([x, y]);
      }
    }
    if (it.type === "bars") {
      it.x.forEach((x, i) => pts.push([x - (it.width ?? 1) / 2, 0], [x + (it.width ?? 1) / 2, it.heights[i]]));
    }
  }
  if (fig.axes) pts.push([0, 0]);
  return pts.filter((p) => Number.isFinite(p?.[0]) && Number.isFinite(p?.[1]));
}

/** Liang–Barsky: clips segment p-q to the view box; null if it lies outside. */
function clipToView(p, q, [x0, x1, y0, y1]) {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  let t0 = 0;
  let t1 = 1;
  for (const [pp, qq] of [[-dx, p[0] - x0], [dx, x1 - p[0]], [-dy, p[1] - y0], [dy, y1 - p[1]]]) {
    if (pp === 0) {
      if (qq < 0) return null;
      continue;
    }
    const r = qq / pp;
    if (pp < 0) t0 = Math.max(t0, r);
    else t1 = Math.min(t1, r);
    if (t0 > t1) return null;
  }
  return [[p[0] + t0 * dx, p[1] + t0 * dy], [p[0] + t1 * dx, p[1] + t1 * dy]];
}

function safe(fn, x) {
  try {
    return fn(x);
  } catch {
    return NaN;
  }
}

function computeView(fig) {
  if (fig.view?.every(Number.isFinite)) return fig.view;
  const pts = collectXY(fig);
  if (!pts.length) return [-5, 5, -5, 5];
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const dx = x1 - x0 || 1;
  const dy = y1 - y0 || 1;
  const m = 0.08;
  return [x0 - dx * m, x1 + dx * m, y0 - dy * m, y1 + dy * m];
}

/**
 * Draws a circuit / optics / mechanics symbol along the segment a→b (screen px).
 * Leads (wires) join the ends to the symbol at the midpoint; "spring", "lens" and "mirror"
 * span the whole segment.
 * @returns {{el: JSX.Element, label: JSX.Element|null}}
 */
function drawComponent(it, a, b, key) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const n = [-u[1], u[0]];
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  // point at distance s along the segment from the midpoint and t across it
  const at = (s, t = 0) => [m[0] + u[0] * s + n[0] * t, m[1] + u[1] * s + n[1] * t];
  const xy = (p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;
  const line = (p, q, extra = {}) => <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={INK} strokeWidth={1.4} {...extra} />;
  const half = { resistor: 14, fuse: 12, cell: 3, battery: 9, capacitor: 3, bulb: 9, meter: 10, ac: 10, diode: 7, switch: 12, coil: 16, led: 7 }[it.kind] ?? 10;
  const leads = !["spring", "lens", "mirror"].includes(it.kind);
  const parts = [];
  if (leads) parts.push(line(a, at(-half)), line(at(half), b));
  const plate = (s, h, w = 1.4) => line(at(s, -h), at(s, h), { strokeWidth: w });
  const circle = (r, extra) => <circle cx={m[0]} cy={m[1]} r={r} fill="white" stroke={INK} strokeWidth={1.4} {...extra} />;
  switch (it.kind) {
    case "resistor":
    case "fuse":
      parts.push(<polygon points={[at(-half, -5), at(half, -5), at(half, 5), at(-half, 5)].map(xy).join(" ")} fill="white" stroke={INK} strokeWidth={1.4} />);
      if (it.kind === "fuse") parts.push(line(at(-half), at(half)));
      break;
    case "cell": // long plate = positive terminal, on the `from` side
      parts.push(plate(-3, 10), plate(3, 5, 3));
      break;
    case "battery":
      parts.push(plate(-9, 10), plate(-3, 5, 3), plate(3, 10), plate(9, 5, 3));
      break;
    case "capacitor":
      parts.push(plate(-3, 10, 2), plate(3, 10, 2));
      break;
    case "bulb":
      parts.push(circle(9), line(at(-6.4, -6.4), at(6.4, 6.4)), line(at(-6.4, 6.4), at(6.4, -6.4)));
      break;
    case "meter":
      parts.push(circle(10),
        <text x={m[0]} y={m[1]} fontSize="12" textAnchor="middle" dominantBaseline="central">{it.text ?? "A"}</text>);
      break;
    case "ac": {
      const wave = Array.from({ length: 13 }, (_, j) => at(-6 + j, -4 * Math.sin((j / 12) * 2 * Math.PI)));
      parts.push(circle(10), <polyline points={wave.map(xy).join(" ")} fill="none" stroke={INK} strokeWidth={1.2} />);
      break;
    }
    case "diode":
    case "led": // triangle points from `from` to `to` (conventional current direction)
      parts.push(<polygon points={[at(-7, -7), at(-7, 7), at(7, 0)].map(xy).join(" ")} fill="white" stroke={INK} strokeWidth={1.4} />, plate(7, 7));
      if (it.kind === "led") parts.push(line(at(0, -9), at(5, -15)), line(at(4, -8), at(9, -14)));
      break;
    case "switch":
      parts.push(<circle cx={at(-12)[0]} cy={at(-12)[1]} r={2} fill={INK} />, <circle cx={at(12)[0]} cy={at(12)[1]} r={2} fill={INK} />,
        it.open === false ? line(at(-12), at(12)) : line(at(-12), at(10, -10)));
      break;
    case "coil": {
      const d = [`M ${xy(at(-16))}`];
      for (let j = 0; j < 4; j++) d.push(`A 4 4 0 0 1 ${xy(at(-16 + 8 * (j + 1)))}`);
      parts.push(<path d={d.join(" ")} fill="none" stroke={INK} strokeWidth={1.4} />);
      break;
    }
    case "spring": {
      const coils = it.coils ?? 8;
      const pts = [a, at(-len / 2 + 6)];
      for (let j = 0; j < coils * 2; j++) pts.push(at(-len / 2 + 6 + ((len - 12) * (j + 0.5)) / (coils * 2), j % 2 ? 6 : -6));
      pts.push(at(len / 2 - 6), b);
      parts.push(<polyline points={pts.map(xy).join(" ")} fill="none" stroke={INK} strokeWidth={1.3} />);
      break;
    }
    case "lens": {
      // convex: bulges out; concave: thick edges, thin middle
      const h = len / 2;
      const w = it.concave ? 7 : 6;
      const d = it.concave
        ? `M ${xy(at(-h, -w))} Q ${xy(at(0, -w / 3))} ${xy(at(h, -w))} L ${xy(at(h, w))} Q ${xy(at(0, w / 3))} ${xy(at(-h, w))} Z`
        : `M ${xy(at(-h))} Q ${xy(at(0, -2 * w))} ${xy(at(h))} Q ${xy(at(0, 2 * w))} ${xy(at(-h))} Z`;
      parts.push(<path d={d} fill="#d0ebff" fillOpacity={0.6} stroke={INK} strokeWidth={1.3} />);
      break;
    }
    case "mirror": {
      // reflecting surface along a→b, hatching on the side given by `side` (+1 / -1)
      const side = it.side === -1 ? -1 : 1;
      parts.push(line(a, b, { strokeWidth: 2 }));
      for (let s = -len / 2 + 4; s <= len / 2; s += 7) parts.push(line(at(s), at(s - 5, 6 * side), { strokeWidth: 0.9 }));
      break;
    }
    default:
      parts.push(line(a, b));
  }
  let label = null;
  if (it.label) {
    // beside the symbol (labelSide -1 = other side); past the `to` end for lenses and mirrors
    const p = ["lens", "mirror"].includes(it.kind) ? [b[0] + u[0] * 11, b[1] + u[1] * 11] : at(0, it.labelSide === -1 ? 20 : -20);
    label = <text key={`${key}l`} x={p[0]} y={p[1]} fontSize="12" textAnchor="middle" dominantBaseline="central">{it.label}</text>;
  }
  return { el: <g key={key}>{parts.map((p, j) => <g key={j}>{p}</g>)}</g>, label };
}

export default function Figure({ figure }) {
  const clipId = `fig${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!figure) return null;
  const [xmin, xmax, ymin, ymax] = computeView(figure);
  const plotW = figure.width - 2 * PAD;
  let sx = plotW / (xmax - xmin);
  let sy = figure.equal ? sx : (plotW * 0.75) / (ymax - ymin);
  let plotH = (ymax - ymin) * sy;
  if (plotH > plotW * 1.4) {
    // very tall figure: shrink to keep it on screen
    const k = (plotW * 1.4) / plotH;
    sy *= k;
    if (figure.equal) sx *= k;
    plotH *= k;
  }
  const width = (xmax - xmin) * sx + 2 * PAD;
  const CAPTION_H = figure.caption ? 20 : 0; // "Figure 1" line under the drawing, whatever its orientation
  const height = plotH + 2 * PAD + CAPTION_H;
  const X = (x) => PAD + (x - xmin) * sx;
  const Y = (y) => PAD + (ymax - y) * sy;
  const P = ([x, y]) => `${X(x).toFixed(2)},${Y(y).toFixed(2)}`;

  // centre of the named points: labels are pushed away from it
  const named = Object.values(figure.points);
  const centre = named.length
    ? [named.reduce((s, p) => s + p[0], 0) / named.length, named.reduce((s, p) => s + p[1], 0) / named.length]
    : [(xmin + xmax) / 2, (ymin + ymax) / 2];

  const labelAt = (p, text, pos, key, dist = 13) => {
    let d = DIRS[pos];
    if (!d) {
      const vx = (p[0] - centre[0]) * sx;
      const vy = (p[1] - centre[1]) * sy;
      const len = Math.hypot(vx, vy);
      d = len < 1e-6 ? [0.7, 0.7] : [vx / len, vy / len];
    }
    return (
      <text key={key} x={X(p[0]) + d[0] * dist} y={Y(p[1]) - d[1] * dist} fontSize="13"
        textAnchor="middle" dominantBaseline="central" fontStyle={/^[A-Za-z]'?$/.test(text) ? "italic" : "normal"}>
        {text}
      </text>
    );
  };

  /** Label beside the midpoint of a segment, on the side away from the centre. */
  const midLabel = (a, b, text, key) => {
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let nx = -(b[1] - a[1]) * sy;
    let ny = (b[0] - a[0]) * sx;
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    const toCentre = (centre[0] - mid[0]) * sx * nx + (centre[1] - mid[1]) * sy * ny;
    if (toCentre > 0) [nx, ny] = [-nx, -ny];
    return (
      <text key={key} x={X(mid[0]) + nx * 14} y={Y(mid[1]) - ny * 14} fontSize="12"
        textAnchor="middle" dominantBaseline="central">
        {text}
      </text>
    );
  };

  const extend = (a, b) => {
    const big = 4 * Math.max(xmax - xmin, ymax - ymin);
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    return [dx / len, dy / len, big];
  };

  const els = [];
  const over = []; // drawn on top (labels), not clipped

  // grid & axes
  if (figure.axes) {
    const ax = figure.axes === true ? {} : figure.axes;
    const tick = ax.ticks || 0;
    if (figure.grid && tick) {
      for (let x = Math.ceil(xmin / tick) * tick; x <= xmax; x += tick)
        els.push(<line key={`gx${x}`} x1={X(x)} x2={X(x)} y1={Y(ymin)} y2={Y(ymax)} stroke="#e5e5e5" />);
      for (let y = Math.ceil(ymin / tick) * tick; y <= ymax; y += tick)
        els.push(<line key={`gy${y}`} y1={Y(y)} y2={Y(y)} x1={X(xmin)} x2={X(xmax)} stroke="#e5e5e5" />);
    }
    if (ymin <= 0 && ymax >= 0)
      over.push(<line key="xaxis" x1={X(xmin)} x2={X(xmax) + 6} y1={Y(0)} y2={Y(0)} stroke={INK} markerEnd={`url(#${clipId}-arrow)`} />);
    if (xmin <= 0 && xmax >= 0)
      over.push(<line key="yaxis" x1={X(0)} x2={X(0)} y1={Y(ymin)} y2={Y(ymax) - 6} stroke={INK} markerEnd={`url(#${clipId}-arrow)`} />);
    over.push(<text key="xl" x={X(xmax) + 8} y={Y(0) + 14} fontSize="13" fontStyle="italic">{ax.x ?? "x"}</text>);
    over.push(<text key="yl" x={X(0) + 8} y={Y(ymax) - 8} fontSize="13" fontStyle="italic">{ax.y ?? "y"}</text>);
    if (ax.origin !== false)
      over.push(<text key="O" x={X(0) - 10} y={Y(0) + 13} fontSize="12" fontStyle="italic">{ax.origin ?? "O"}</text>);
    if (tick) {
      for (let x = Math.ceil(xmin / tick) * tick; x <= xmax; x += tick) {
        if (Math.abs(x) < 1e-9) continue;
        over.push(<line key={`tx${x}`} x1={X(x)} x2={X(x)} y1={Y(0) - 3} y2={Y(0) + 3} stroke={INK} />);
        over.push(<text key={`tlx${x}`} x={X(x)} y={Y(0) + 14} fontSize="10" textAnchor="middle">{+x.toFixed(6)}</text>);
      }
      for (let y = Math.ceil(ymin / tick) * tick; y <= ymax; y += tick) {
        if (Math.abs(y) < 1e-9) continue;
        over.push(<line key={`ty${y}`} y1={Y(y)} y2={Y(y)} x1={X(0) - 3} x2={X(0) + 3} stroke={INK} />);
        over.push(<text key={`tly${y}`} x={X(0) - 6} y={Y(y)} fontSize="10" textAnchor="end" dominantBaseline="central">{+y.toFixed(6)}</text>);
      }
    }
  }

  figure.items.forEach((it, i) => {
    const k = `i${i}`;
    const dash = it.dashed ? "5 4" : undefined;
    switch (it.type) {
      case "point":
        els.push(<circle key={k} cx={X(it.at[0])} cy={Y(it.at[1])} r={2.8} fill={INK} />);
        if (it.label) over.push(labelAt(it.at, it.label, it.pos, `${k}l`));
        break;
      case "segment":
        els.push(<line key={k} x1={X(it.from[0])} y1={Y(it.from[1])} x2={X(it.to[0])} y2={Y(it.to[1])}
          stroke={INK} strokeWidth={1.4} strokeDasharray={dash} markerEnd={it.arrow ? `url(#${clipId}-arrow)` : undefined} />);
        if (it.label) over.push(midLabel(it.from, it.to, it.label, `${k}l`));
        break;
      case "line":
      case "ray": {
        const a = it.type === "line" ? it.through[0] : it.from;
        const b = it.type === "line" ? it.through[1] : it.through;
        const [ux, uy, big] = extend(a, b);
        const seg = clipToView(
          it.type === "line" ? [a[0] - ux * big, a[1] - uy * big] : a,
          [a[0] + ux * big, a[1] + uy * big],
          [xmin, xmax, ymin, ymax],
        );
        if (!seg) break;
        const [start, end] = seg;
        els.push(<line key={k} x1={X(start[0])} y1={Y(start[1])} x2={X(end[0])} y2={Y(end[1])}
          stroke={INK} strokeWidth={1.3} strokeDasharray={dash} />);
        if (it.label) over.push(labelAt(b, it.label, it.pos || "ne", `${k}l`, 16));
        break;
      }
      case "polyline":
      case "polygon":
      case "shade": {
        const pts = it.points.map(P).join(" ");
        const Tag = it.type === "polyline" ? "polyline" : "polygon";
        els.push(<Tag key={k} points={pts}
          fill={it.type === "shade" ? it.fill || FILL : it.fill && it.fill !== "none" ? it.fill : "none"}
          fillOpacity={it.type === "shade" || (it.fill && it.fill !== "none") ? FILL_OPACITY * 2 : undefined}
          stroke={it.type === "shade" ? "none" : INK} strokeWidth={1.4} strokeDasharray={dash} strokeLinejoin="round" />);
        if (it.label) over.push(labelAt(it.points[0], it.label, it.pos, `${k}l`));
        break;
      }
      case "circle":
        els.push(<ellipse key={k} cx={X(it.center[0])} cy={Y(it.center[1])} rx={it.r * sx} ry={it.r * sy}
          fill={it.fill || "none"} stroke={INK} strokeWidth={1.4} strokeDasharray={dash} />);
        if (it.label) over.push(labelAt([it.center[0] + it.r * 0.7, it.center[1] + it.r * 0.7], it.label, "ne", `${k}l`));
        break;
      case "arc":
      case "sector": {
        const a0 = (it.from * Math.PI) / 180;
        const a1 = (it.to * Math.PI) / 180;
        const p0 = [it.center[0] + it.r * Math.cos(a0), it.center[1] + it.r * Math.sin(a0)];
        const p1 = [it.center[0] + it.r * Math.cos(a1), it.center[1] + it.r * Math.sin(a1)];
        let sweep = (((it.to - it.from) % 360) + 360) % 360;
        if (sweep === 0 && it.to !== it.from) sweep = 360;
        const large = sweep > 180 ? 1 : 0;
        const arc = `A ${it.r * sx} ${it.r * sy} 0 ${large} 0 ${P(p1)}`;
        const d = it.type === "sector" ? `M ${P(it.center)} L ${P(p0)} ${arc} Z` : `M ${P(p0)} ${arc}`;
        els.push(<path key={k} d={d} fill={it.type === "sector" ? it.fill || FILL : "none"}
          fillOpacity={it.type === "sector" ? FILL_OPACITY : undefined} stroke={INK}
          strokeWidth={1.4} strokeDasharray={dash} />);
        if (it.label) {
          const mid = ((it.from + sweep / 2) * Math.PI) / 180;
          const rr = it.type === "sector" ? it.r * 0.6 : it.r * 1.15;
          over.push(
            <text key={`${k}l`} x={X(it.center[0] + rr * Math.cos(mid))} y={Y(it.center[1] + rr * Math.sin(mid))}
              fontSize="12" textAnchor="middle" dominantBaseline="central">{it.label}</text>,
          );
        }
        break;
      }
      case "angle": {
        const [cx, cy] = [X(it.at[0]), Y(it.at[1])];
        const ang = (p) => Math.atan2(-(Y(p[1]) - cy), X(p[0]) - cx); // screen angle, y up
        let t0 = ang(it.from);
        let t1 = ang(it.to);
        let diff = t1 - t0;
        while (diff <= -Math.PI) diff += 2 * Math.PI;
        while (diff > Math.PI) diff -= 2 * Math.PI;
        if (diff < 0) [t0, diff] = [t1, -diff];
        if (it.reflex) [t0, diff] = [t0 + diff, 2 * Math.PI - diff]; // draw the outside (reflex) angle
        const r = it.radius || 16;
        const pt = (t, rad) => [cx + rad * Math.cos(t), cy - rad * Math.sin(t)];
        if (it.right) {
          const s = 9;
          const a = pt(t0, s);
          const c = pt(t0 + diff, s);
          const b = [a[0] + c[0] - cx, a[1] + c[1] - cy];
          els.push(<polyline key={k} points={`${a} ${b} ${c}`} fill="none" stroke={INK} strokeWidth={1.1} />);
        } else {
          const a = pt(t0, r);
          const c = pt(t0 + diff, r);
          els.push(<path key={k} d={`M ${a} A ${r} ${r} 0 ${diff > Math.PI ? 1 : 0} 0 ${c}`} fill="none" stroke={INK} strokeWidth={1.1} />);
        }
        if (it.label) {
          const [lx, ly] = pt(t0 + diff / 2, r + 13);
          over.push(<text key={`${k}l`} x={lx} y={ly} fontSize="12" textAnchor="middle" dominantBaseline="central">{it.label}</text>);
        }
        break;
      }
      case "ticks": {
        const n = it.count || 1;
        const [ax, ay, bx, by] = [X(it.from[0]), Y(it.from[1]), X(it.to[0]), Y(it.to[1])];
        const len = Math.hypot(bx - ax, by - ay) || 1;
        const [ux, uy] = [(bx - ax) / len, (by - ay) / len];
        const [mx, my] = [(ax + bx) / 2, (ay + by) / 2];
        for (let j = 0; j < n; j++) {
          const off = (j - (n - 1) / 2) * 4;
          const [px, py] = [mx + ux * off, my + uy * off];
          els.push(<line key={`${k}-${j}`} x1={px - uy * 5} y1={py + ux * 5} x2={px + uy * 5} y2={py - ux * 5} stroke={INK} />);
        }
        break;
      }
      case "function": {
        const [d0, d1] = it.domain || [xmin, xmax];
        const N = 240;
        let d = "";
        let pen = false;
        let prevY = null;
        for (let j = 0; j <= N; j++) {
          const x = d0 + ((d1 - d0) * j) / N;
          const y = safe(it.fn, x);
          const jump = prevY !== null && Math.abs(y - prevY) > (ymax - ymin) * 2;
          if (!Number.isFinite(y) || jump) {
            pen = false;
            prevY = Number.isFinite(y) ? y : null;
            continue;
          }
          d += `${pen ? "L" : "M"} ${X(x).toFixed(2)} ${Y(y).toFixed(2)} `;
          pen = true;
          prevY = y;
        }
        els.push(<path key={k} d={d} fill="none" stroke="#1c7ed6" strokeWidth={1.8} strokeDasharray={dash} />);
        if (it.label) {
          const lx = d0 + (d1 - d0) * 0.85;
          const ly = safe(it.fn, lx);
          if (Number.isFinite(ly))
            over.push(<text key={`${k}l`} x={X(lx) + 6} y={Math.min(Math.max(Y(ly) - 10, 12), height - 6)} fontSize="12" fill="#1c7ed6">{it.label}</text>);
        }
        break;
      }
      case "bars": {
        const w = it.width ?? 1;
        it.x.forEach((x, j) => {
          const h = it.heights[j] ?? 0;
          els.push(<rect key={`${k}-${j}`} x={X(x - w / 2)} y={Y(Math.max(h, 0))} width={w * sx} height={Math.abs(h) * sy}
            fill={FILL} fillOpacity={FILL_OPACITY} stroke={INK} strokeWidth={1.1} />);
          if (it.labels?.[j] !== undefined)
            over.push(<text key={`${k}-l${j}`} x={X(x)} y={Y(0) + 14} fontSize="11" textAnchor="middle">{it.labels[j]}</text>);
        });
        break;
      }
      case "component": {
        const { el, label } = drawComponent(it, [X(it.from[0]), Y(it.from[1])], [X(it.to[0]), Y(it.to[1])], k);
        els.push(el);
        if (label) over.push(label);
        break;
      }
      case "text":
        over.push(<text key={k} x={X(it.at[0])} y={Y(it.at[1])} fontSize="12" textAnchor="middle" dominantBaseline="central">{it.text}</text>);
        break;
      default:
        break;
    }
  });

  for (const name of figure.labels) {
    const p = figure.points[name];
    if (p) over.push(labelAt(p, name, undefined, `lbl-${name}`));
  }

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img"
      aria-label="Question figure" style={{ maxWidth: "100%", height: "auto", fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" }}>
      <defs>
        <clipPath id={`${clipId}-clip`}>
          <rect x={PAD} y={PAD} width={width - 2 * PAD} height={height - 2 * PAD - CAPTION_H} />
        </clipPath>
        <marker id={`${clipId}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill={INK} />
        </marker>
      </defs>
      <g clipPath={`url(#${clipId}-clip)`}>{els}</g>
      <g>{over}</g>
      {figure.caption && (
        <text x={width / 2} y={height - 8} fontSize="12" textAnchor="middle">{figure.caption}</text>
      )}
    </svg>
  );
}
