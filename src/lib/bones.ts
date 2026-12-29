// Long bones drawn from numbers, for generated radiographs. A bone stands upright in its own frame:
// x = 0 is its axis, y runs from 0 (proximal end) to len (distal end). Pure functions, no React.

export type FractureKind = 'transverse' | 'oblique' | 'spiral' | 'comminuted' | 'greenstick' | 'torus' | 'none';
export interface BoneShape {
  len: number;
  /** half widths of the shaft and the two ends */
  shaft: number; prox: number; dist: number;
  /** length over which each end flares into the shaft */
  flareP?: number; flareD?: number;
  /** height of the rounded cap at each end; 0 gives a flat end */
  capP?: number; capD?: number;
  /** sideways bow of the shaft in the middle (child forearm, femur) */
  bow?: number;
}
export type P2 = [number, number];
const smooth = (k: number) => { const q = Math.min(1, Math.max(0, k)); return q * q * (3 - 2 * q); };

/** Half width of the bone at height y. */
export function halfWidth(b: BoneShape, y: number) {
  const fp = b.flareP ?? b.len * 0.22, fd = b.flareD ?? b.len * 0.22;
  let w = b.shaft + (b.prox - b.shaft) * (1 - smooth(y / fp)) + (b.dist - b.shaft) * (1 - smooth((b.len - y) / fd));
  const cp = b.capP ?? 0, cd = b.capD ?? 0;
  if (cp > 0 && y < cp) w *= Math.sqrt(Math.max(0, 1 - ((cp - y) / cp) ** 2));
  if (cd > 0 && y > b.len - cd) w *= Math.sqrt(Math.max(0, 1 - ((y - (b.len - cd)) / cd) ** 2));
  return Math.max(0, w);
}
export const axisX = (b: BoneShape, y: number) => (b.bow ?? 0) * Math.sin(Math.PI * Math.min(1, Math.max(0, y / b.len)));

/** Height of the break line at relative x (-1 left cortex to 1 right cortex), in px from the fracture center. */
export function breakLine(kind: FractureKind, x: number, w: number) {
  if (kind === 'oblique') return x * w * 1.1;
  if (kind === 'spiral') return x * w * 2.2 + Math.sin(x * Math.PI) * w * 0.7;
  if (kind === 'comminuted') return Math.abs(x) * w * 1.2 - w * 0.4;
  return Math.sin(x * 9) * w * 0.09; // transverse: slightly jagged
}
const path = (p: P2[]) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('') + 'Z';

/** Outline of the whole bone. bulge (torus) swells both cortices at height `at`; bend is not applied here. */
export function boneOutline(b: BoneShape, torusAt?: number, torus = 0): string {
  const n = 60; const L: P2[] = [], R: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const y = (i / n) * b.len; const g = torusAt === undefined ? 0 : torus * Math.exp(-(((y - torusAt) / (b.shaft * 0.7)) ** 2));
    const w = halfWidth(b, y) + g; const c = axisX(b, y); L.push([c - w, y]); R.push([c + w, y]);
  }
  return path([...L, ...R.reverse()]);
}
/** The two main fragments of a complete break at fraction `at` (0 to 1), and a butterfly piece when comminuted. */
export function boneFragments(b: BoneShape, at: number, kind: FractureKind): { upper: string; lower: string; butterfly?: string; y: number; w: number } {
  const yc = Math.min(0.94, Math.max(0.06, at)) * b.len; const w = halfWidth(b, yc); const n = 60;
  const edge: P2[] = Array.from({ length: 13 }, (_, i) => { const x = -1 + i / 6; return [axisX(b, yc) + x * w, yc + breakLine(kind, x, w)] as P2; });
  const yl = edge[0][1], yr = edge[12][1];
  const side = (s: 1 | -1, from: number, to: number): P2[] => Array.from({ length: n + 1 }, (_, i) => { const y = from + ((to - from) * i) / n; return [axisX(b, y) + s * halfWidth(b, y), y] as P2; });
  const upper = path([...side(-1, 0, yl), ...edge, ...side(1, yr, 0)]);
  if (kind !== 'comminuted') return { upper, lower: path([...side(1, b.len, yr), ...[...edge].reverse(), ...side(-1, yl, b.len)]), y: yc, w };
  const low: P2[] = edge.map(([x, y], i) => [x, y + (i < 7 ? i * w * 0.22 : (12 - i) * w * 0.22)] as P2);
  return { upper, lower: path([...side(1, b.len, low[12][1]), ...[...low].reverse(), ...side(-1, low[0][1], b.len)]), butterfly: path([...edge.slice(1, 12), ...low.slice(1, 12).reverse()]), y: yc, w };
}
/** Broken shaft shortened by overlap: distance the distal fragment rides up for a given shift and angle. */
export const deg = (r: number) => (r * 180) / Math.PI;
