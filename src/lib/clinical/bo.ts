import { breakLine, type FractureKind, type P2 } from '@/lib/bones';
import { rng } from '@/lib/skin';
import type { SelfTest } from './types';

// Broken bones: film geometry, rules and doses. Pure functions, no React.
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : a));
export const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round(v * k) / k; };
export const pick = <T,>(r: () => number, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(r() * xs.length))];
const rad = (d: number) => (d * Math.PI) / 180;

/* ── smooth outlines ── */
const f1 = (v: number) => v.toFixed(1);
/** Closed or open smooth curve through points (Catmull-Rom). */
export function curve(p: P2[], closed = true, k = 1): string {
  const n = p.length; if (n < 2) return '';
  const at = (i: number) => (closed ? p[(i + n) % n] : p[Math.min(n - 1, Math.max(0, i))]);
  let d = `M${f1(p[0][0])},${f1(p[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
    d += `C${f1(b[0] + (k * (c[0] - a[0])) / 6)},${f1(b[1] + (k * (c[1] - a[1])) / 6)} ${f1(c[0] - (k * (e[0] - b[0])) / 6)},${f1(c[1] - (k * (e[1] - b[1])) / 6)} ${f1(c[0])},${f1(c[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
/** Points along the same smooth curve, for outlines that are cut afterwards. */
export function dense(p: P2[], m = 7): P2[] {
  const n = p.length; const o: P2[] = [];
  for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n]; for (let j = 0; j < m; j++) { const t = j / m; o.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t ** 3)) as P2); } }
  return o;
}
/** Part of an outline on the left side of the directed line a to b (y grows downward). */
export function cut(p: P2[], a: P2, b: P2): P2[] {
  const s = (q: P2) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); const o: P2[] = [];
  p.forEach((q, i) => { const r = p[(i + 1) % p.length]; const u = s(q), v = s(r); if (u <= 0) o.push(q); if (u * v < 0) { const t = u / (u - v); o.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]); } });
  return o;
}
export const poly = (p: P2[]) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${f1(x)},${f1(y)}`).join('') + 'Z';

/** A bone given by its two edges as [height, x] knots; both edges run from the proximal to the distal end. */
export interface EdgeBone { L: P2[]; R: P2[]; len: number; canal?: [number, number, number] }
/** Edge position at a height: monotone cubic through the knots, so the outline never overshoots. */
export function edgeAt(k: P2[], y: number): number {
  const n = k.length; if (y <= k[0][0]) return k[0][1]; if (y >= k[n - 1][0]) return k[n - 1][1];
  let i = 0; while (i < n - 2 && y > k[i + 1][0]) i++;
  const s = (j: number) => (k[j + 1][1] - k[j][1]) / (k[j + 1][0] - k[j][0]);
  const m = (j: number) => { if (j === 0) return s(0); if (j === n - 1) return s(n - 2); const a = s(j - 1), b = s(j); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const h = k[i + 1][0] - k[i][0], t = (y - k[i][0]) / h;
  return (2 * t ** 3 - 3 * t * t + 1) * k[i][1] + (t ** 3 - 2 * t * t + t) * h * m(i) + (3 * t * t - 2 * t ** 3) * k[i + 1][1] + (t ** 3 - t * t) * h * m(i + 1);
}
const side = (k: P2[], a: number, b: number, n = 46): P2[] => Array.from({ length: n + 1 }, (_, i) => { const y = a + ((b - a) * i) / n; return [edgeAt(k, y), y] as P2; });
export const outline = (b: EdgeBone, bulge?: { at: number; k: number }) => {
  const g = (p: P2[], s: number) => (bulge ? p.map(([x, y]) => [x + s * bulge.k * Math.exp(-(((y - bulge.at) / 5.5) ** 2)), y] as P2) : p);
  return poly([...g(side(b.L, 0, b.len, 90), -1), ...g(side(b.R, b.len, 0, 90), 1)]);
};
/** The marrow canal between two heights. */
export function canal(b: EdgeBone, from = 0, to = b.len): string {
  if (!b.canal) return ''; const [y0, y1, t] = b.canal; const a = Math.max(y0, from), c = Math.min(y1, to); if (c - a < 6) return '';
  return poly([...side(b.L, a, c, 24).map(([x, y]) => [x + t, y] as P2), ...side(b.R, c, a, 24).map(([x, y]) => [x - t, y] as P2)]);
}
export interface Frags { upper: string; lower: string; upperCanal: string; lowerCanal: string; wedge?: string; x: number; y: number; w: number }
/** Two main fragments of a complete break at height y, with a loose wedge when comminuted. */
export function fragments(b: EdgeBone, y: number, kind: FractureKind): Frags {
  const l = edgeAt(b.L, y), r = edgeAt(b.R, y), w = Math.max(1, (r - l) / 2), c = (l + r) / 2;
  const br = (x: number) => clamp(y + breakLine(kind, x, w), 4, b.len - 4);
  const e = Array.from({ length: 15 }, (_, i) => { const x = -1 + i / 7; const yy = br(x); const xl = edgeAt(b.L, yy), xr = edgeAt(b.R, yy); return [xl + ((xr - xl) * (x + 1)) / 2, yy] as P2; });
  const yl = e[0][1], yr = e[14][1];
  const upper = poly([...side(b.L, 0, yl), ...e, ...side(b.R, yr, 0)]);
  const low = kind === 'comminuted' ? e.map(([x, yy], i) => [x, yy + (i < 8 ? i : 14 - i) * w * 0.19] as P2) : e;
  const lower = poly([...side(b.R, b.len, low[14][1]), ...[...low].reverse(), ...side(b.L, low[0][1], b.len)]);
  const reach = kind === 'spiral' ? w * 2 : kind === 'oblique' ? w : 2;
  return { upper, lower, upperCanal: canal(b, 0, y - reach - 1), lowerCanal: canal(b, y + reach + 1, b.len), x: c, y, w, ...(kind === 'comminuted' ? { wedge: poly([...e.slice(1, 14), ...low.slice(1, 14).reverse()]) } : {}) };
}

/* ── 1. reading a fracture: words from numbers (left limb; + = lateral, varus, distal part tips forward) ── */
export type BoneId = 'humerus' | 'forearm' | 'femur' | 'leg';
export type Pattern = Exclude<FractureKind, 'none'>;
export interface Fx { bone: BoneId; at: number; kind: Pattern; shift: number; angle: number; tilt: number; short: number; open: number; pulse: boolean; numb: boolean }
export const BONE_NAME: Record<BoneId, string> = { humerus: 'left humerus', forearm: 'left radius and ulna', femur: 'left femur', leg: 'left tibia and fibula' };
export const third = (at: number) => (at < 0.36 ? 'proximal' : at < 0.66 ? 'middle' : 'distal');
export const incomplete = (k: Pattern) => k === 'torus' || k === 'greenstick';
export function angleWords(fx: Fx): string[] {
  const o: string[] = [];
  if (Math.abs(fx.angle) >= 3) o.push(`${Math.abs(fx.angle)} degrees apex ${fx.angle > 0 ? 'lateral (varus)' : 'medial (valgus)'} on the front view`);
  if (Math.abs(fx.tilt) >= 3) o.push(`${Math.abs(fx.tilt)} degrees apex ${fx.tilt > 0 ? 'posterior' : 'anterior'} on the side view`);
  return o;
}
export function phoneLine(fx: Fx): string {
  const s: string[] = []; const kid = incomplete(fx.kind);
  const pat = fx.kind === 'torus' ? 'torus (buckle)' : fx.kind;
  s.push(`${kid ? 'An 8-year-old' : 'A 34-year-old'} with ${fx.open ? 'an open' : 'a closed'}, ${pat} fracture of the ${third(fx.at)} third of the ${BONE_NAME[fx.bone]}.`);
  if (fx.kind === 'torus') s.push('No displacement, no angulation.');
  else {
    const mv = !kid && Math.abs(fx.shift) >= 5 ? (Math.abs(fx.shift) >= 100 ? `off-ended ${fx.shift > 0 ? 'laterally' : 'medially'}` : `displaced ${Math.abs(fx.shift)}% of the shaft width ${fx.shift > 0 ? 'laterally' : 'medially'}`) : 'not displaced';
    const an = angleWords(fx);
    s.push(`The distal fragment is ${mv}${an.length ? `, angulated ${an.join(' and ')}` : ', with no angulation'}${!kid && fx.short >= 2 ? `, shortened ${fx.short} mm` : ''}.`);
  }
  s.push(fx.open ? `The wound over it is ${fx.open < 1 ? 'under 1 cm' : `about ${fx.open} cm`}.` : 'The skin is intact.');
  s.push(`The pulse beyond it is ${fx.pulse ? 'normal' : 'weak'} and sensation is ${fx.numb ? 'reduced' : 'normal'}.`);
  return s.join(' ');
}
export function fxUrgent(fx: Fx): string[] {
  const o: string[] = [];
  if (!fx.pulse) o.push('Weak pulse: straighten the limb now, then recheck the pulse and call ortho and vascular');
  if (fx.open) o.push('Open: antibiotic within 60 minutes, sterile wet dressing, tetanus, debridement within 24 hours');
  if (fx.numb) o.push('New numbness: write down which nerve, then recheck after each movement of the limb');
  return o;
}
export function newFx(seed: number): Fx {
  const r = rng(seed * 7 + 3); const bone = pick(r, ['humerus', 'forearm', 'femur', 'leg'] as const);
  const kind = pick(r, bone === 'forearm' ? (['transverse', 'oblique', 'spiral', 'comminuted', 'greenstick', 'torus'] as const) : (['transverse', 'oblique', 'spiral', 'comminuted'] as const));
  const sg = () => (r() < 0.5 ? -1 : 1);
  const kid = incomplete(kind);
  return { bone, kind, at: kind === 'torus' ? 0.84 : pick(r, [0.3, 0.5, 0.72]), shift: kid ? 0 : sg() * pick(r, [25, 50, 75, 100]), angle: kind === 'torus' ? 0 : sg() * pick(r, [10, 15, 20, 25]), tilt: kind === 'torus' ? 0 : sg() * pick(r, [0, 10, 15]), short: kid ? 0 : pick(r, [0, 5, 10, 15]), open: r() < 0.25 ? pick(r, [0.5, 3, 12]) : 0, pulse: r() > 0.12, numb: r() < 0.15 };
}
/** Open fracture first dose. Adult cefazolin 2 g; child 30 mg/kg, most 2,000 mg (hospital guidelines). */
export const cefazolinChild = (kg: number) => Math.min(2000, Math.round(30 * clamp(kg, 0, 200)));
export const gustilo = (cm: number) => (cm < 1 ? 'I' : cm <= 10 ? 'II' : 'III');

/* ── 2. compartment ── */
export const deltaP = (dia: number, comp: number) => dia - comp;
export function compartmentCall(dia: number, comp: number): 'low' | 'watch' | 'cut' { const d = deltaP(dia, comp); return d < 30 ? 'cut' : d < 40 ? 'watch' : 'low'; }
/** Illustrative swelling curve: pressure climbs from 10 mmHg toward a ceiling. */
export const swell = (h: number, top: number) => 10 + (top - 10) * (1 - Math.exp(-Math.max(0, h) / 5));

/* ── 3. growth plate ── */
export type SH = 1 | 2 | 3 | 4 | 5;
export const SH_SHARE: Record<SH, string> = { 1: '5 to 7%', 2: 'about 75%', 3: '7 to 10%', 4: 'about 10%', 5: 'under 1%' };
export const newSalter = (seed: number): { type: SH; site: 'radius' | 'tibia'; flip: boolean; k: number } => { const r = rng(seed * 13 + 5); return { type: pick(r, [1, 2, 2, 3, 4, 5, 2, 4, 3, 1] as const) as SH, site: pick(r, ['radius', 'tibia'] as const), flip: r() < 0.5, k: 0.55 + 0.45 * r() }; };

/* ── 4. child elbow ── */
export interface Center { id: string; name: string; at: number; range: string }
export const CENTERS: Center[] = [
  { id: 'C', name: 'Capitellum', at: 1, range: '2 to 24 months' }, { id: 'R', name: 'Radial head', at: 3, range: '3 to 6 years' },
  { id: 'I', name: 'Internal (medial) epicondyle', at: 5, range: '4 to 7 years' }, { id: 'T', name: 'Trochlea', at: 7, range: '8 to 10 years' },
  { id: 'O', name: 'Olecranon', at: 9, range: '8 to 10 years' }, { id: 'E', name: 'External (lateral) epicondyle', at: 11, range: '10 to 13 years' },
];
export const centersAt = (age: number) => CENTERS.filter((c) => age >= c.at);
export const grown = (age: number, at: number) => clamp((age - at + 0.6) / 5, 0, 1);
/** Third of the capitellum crossed by the anterior humeral line: 1 front, 2 middle, 3 back, 0 misses in front of it, 4 misses behind. */
export function ahlThird(lineX: number, capX: number, capR: number): number { const u = (lineX - (capX - capR)) / (2 * Math.max(1, capR)); return u < 0 ? 0 : u > 1 ? 4 : u < 1 / 3 ? 1 : u <= 2 / 3 ? 2 : 3; }

/* ── 5. child forearm ── */
export const shaftLimit = (age: number) => (age <= 9 ? 15 : 10);
/** Cohort of non-reduced fractures: mean 12 degrees fell to 4 degrees in one year. */
export const oneYear = (deg: number) => round(deg / 3, 0);

/* ── 6. wrist ── */
export const TILT_N = 11, INCL_N = 22, HEIGHT_N = 14;
/** Tilt of the radius joint line from its two rims on the side view. + = faces the palm (volar), - = faces the back of the hand. */
export const tiltDeg = (volarRim: P2, dorsalRim: P2) => round((Math.atan2(volarRim[1] - dorsalRim[1], Math.abs(dorsalRim[0] - volarRim[0])) * 180) / Math.PI, 0);
export const inclination = (ulnarCorner: P2, styloid: P2) => round((Math.atan2(ulnarCorner[1] - styloid[1], Math.abs(styloid[0] - ulnarCorner[0])) * 180) / Math.PI, 0);
export function radiusFix(tilt: number, short: number, step: number) { const why: string[] = []; if (tilt < -10) why.push(`joint faces ${-tilt} degrees to the back of the hand (limit 10)`); if (short > 3) why.push(`shortened ${short} mm (limit 3)`); if (step > 2) why.push(`joint step ${step} mm (limit 2)`); return why; }
export type WristDx = 'normal' | 'colles' | 'smith' | 'scaphoid' | 'perilunate' | 'lunate';
export const newWrist = (seed: number) => { const r = rng(seed * 11 + 9); const dx = pick(r, ['normal', 'colles', 'colles', 'smith', 'scaphoid', 'scaphoid', 'perilunate', 'lunate'] as const) as WristDx; return { dx, tilt: dx === 'colles' ? -Math.round(12 + 20 * r()) : dx === 'smith' ? Math.round(24 + 14 * r()) : 11, short: dx === 'colles' || dx === 'smith' ? Math.round(2 + 6 * r()) : 0, at: 0.35 + 0.3 * r(), age: Math.round(18 + 62 * r()) }; };

/* ── 7. ankle ── */
export type Weber = 'none' | 'A' | 'B' | 'C' | 'high';
export interface AnkleFx { weber: Weber; medial: number; tibfib: number; malleolus: boolean }
export function ankleStable(a: AnkleFx): { ok: boolean; why: string[] } {
  const why: string[] = [];
  if (a.medial > 5) why.push(`medial clear space ${a.medial} mm (over 5): the deltoid ligament is torn`);
  if (a.tibfib > 6) why.push(`gap between tibia and fibula ${a.tibfib} mm (over 6): the ligaments that tie them are torn`);
  if (a.malleolus && a.weber !== 'none') why.push('both malleoli are broken: two breaks in the ring');
  if (a.weber === 'C') why.push('the fibula is broken above the joint line ligaments');
  if (a.weber === 'high') why.push('the fibula is broken near the knee: the force ran up through the membrane between the bones');
  return { ok: why.length === 0, why };
}
export const newAnkle = (seed: number): AnkleFx => { const r = rng(seed * 17 + 2); const weber = pick(r, ['none', 'A', 'B', 'B', 'C', 'high'] as const) as Weber; const wide = weber === 'C' || weber === 'high' || (weber === 'B' && r() < 0.5); return { weber, medial: wide ? round(5.6 + 3 * r(), 1) : round(2.6 + 1 * r(), 1), tibfib: weber === 'C' || weber === 'high' ? round(6.6 + 3 * r(), 1) : round(3.6 + 1.4 * r(), 1), malleolus: weber === 'A' ? false : weber === 'B' ? !wide && r() < 0.4 : false }; };

/* ── 8. Ottawa rules ── */
export interface OttawaIn { age: number; steps: boolean; clear: boolean }
export type OPoint = { id: string; label: string; view: 'outer' | 'inner' | 'knee'; rule: 'ankle' | 'foot' | 'knee' | 'no'; note: string };
export function ottawa(part: 'ankle' | 'knee', sore: OPoint[], p: OttawaIn, bend = true): { film: ('ankle' | 'foot' | 'knee')[]; why: string[] } {
  const film = new Set<'ankle' | 'foot' | 'knee'>(); const why: string[] = [];
  if (part === 'ankle') {
    sore.forEach((s) => { if (s.rule === 'ankle' || s.rule === 'foot') { film.add(s.rule); why.push(s.label); } });
    if (!p.steps) { film.add('ankle'); why.push('cannot take 4 steps'); }
  } else {
    if (p.age >= 55) { film.add('knee'); why.push('age 55 or over'); }
    if (sore.some((s) => s.id === 'fibhead')) { film.add('knee'); why.push('fibular head is tender'); }
    if (sore.some((s) => s.id === 'patella') && sore.length === 1) { film.add('knee'); why.push('patella is the only tender bone'); }
    if (!bend) { film.add('knee'); why.push('cannot bend to 90 degrees'); }
    if (!p.steps) { film.add('knee'); why.push('cannot take 4 steps'); }
  }
  return { film: [...film], why };
}

/* ── 9. limb blood flow ── */
export const abi = (ankle: number, arm: number) => (arm > 0 ? round(ankle / arm, 2) : 0);

/* ── 10. nursemaid: 100 children, first try ── */
export const FAIL = { pron: 9.2, sup: 26.4 };

export const TESTS: SelfTest[] = [
  ['Delta pressure 70 - 45 mmHg', deltaP(70, 45), 25, 0],
  ['Ankle-brachial index 96/128', abi(96, 128), 0.75, 0.001],
  ['Volar tilt of a joint line that falls 5.8 px over 30 px', tiltDeg([0, 105.83], [30, 100]), 11, 0],
  ['Radial inclination 25 up over 62 across', inclination([0, 25], [62, 0]), 22, 0],
  ['Elbow centers present at 6 years (C, R, I)', centersAt(6).length, 3, 0],
  ['Cefazolin 30 mg/kg at 20 kg', cefazolinChild(20), 600, 0],
  ['Cefazolin cap at 80 kg', cefazolinChild(80), 2000, 0],
  ['Line through the middle third of the capitellum', ahlThird(141, 138, 14), 2, 0],
  ['Pulled elbow: children treated to avoid one failure', round(100 / (FAIL.sup - FAIL.pron), 0), 6, 0],
  ['Straight bone edge halfway between knots', edgeAt([[0, 4], [10, 8]], 5), 6, 0.001],
  ['Allowed forearm angle at 8 years', shaftLimit(8), 15, 0],
  ['Rad helper: sine of 30 degrees', Math.sin(rad(30)), 0.5, 1e-9],
];

/* ── bones for the fracture builder: left limb, midline to the left of the front view, front of the limb to the left of the side view ── */
export interface Part { b: EdgeBone; x: number; y: number; up?: string[]; low?: string[]; hole?: [number, number, number, number]; faint?: boolean }
const B = (len: number, L: P2[], R: P2[], cn?: [number, number, number]): EdgeBone => ({ len, L, R, ...(cn ? { canal: cn } : {}) });
const circ = (x: number, y: number, r: number) => `M${x - r},${y}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0Z`;
export const BONES: Record<BoneId, { ap: Part[]; lat: Part[]; len: number; soft: number }> = {
  humerus: { len: 215, soft: 58, ap: [{ x: 0, y: 0, hole: [-2, 191, 8, 5], b: B(215, [[0, 0], [2, -7], [9, -16], [20, -19], [31, -14], [44, -8], [70, -7], [140, -7], [165, -9], [184, -17], [192, -21], [200, -17], [209, -14], [215, -8]], [[0, 2], [2, 8], [11, 14], [24, 12], [45, 8], [88, 8.5], [140, 7], [168, 10], [190, 16], [200, 15], [210, 13], [215, 8]], [42, 174, 2.6]) }],
    lat: [{ x: 0, y: 0, b: B(215, [[0, 0], [3, -9], [15, -15], [28, -11], [45, -7], [140, -7], [170, -6], [190, -8], [204, -17], [212, -15], [215, -9]], [[0, 2], [3, 11], [15, 14], [28, 10], [45, 7], [140, 7], [170, 6], [186, 6], [200, 3], [211, -2], [215, -6]], [42, 178, 2.4]) }] },
  forearm: { len: 208, soft: 74, ap: [{ x: 13, y: 0, b: B(206, [[0, -5], [2, -8], [8, -8], [13, -5], [21, -5], [29, -8.5], [38, -5], [90, -2.5], [150, -4.5], [176, -9], [190, -13], [197, -13], [200, -8], [206, 8]], [[0, 5], [2, 8], [8, 8], [13, 5], [30, 5], [90, 9], [150, 7], [176, 10], [194, 13], [206, 13]], [24, 178, 2]) }, { x: -13, y: -15, b: B(214, [[0, -5], [4, -9], [16, -9], [26, -8], [45, -5], [180, -4], [200, -5], [208, -5], [214, -2]], [[0, 5], [4, 8], [11, 7], [15, 4], [20, 9], [30, 6], [45, 4.5], [180, 4], [198, 6], [208, 6], [214, 1]], [40, 188, 1.9]) }],
    lat: [{ x: 7, y: -15, faint: true, b: B(214, [[0, 0], [3, -6], [10, -4], [18, -2], [25, -11], [32, -8], [50, -5], [190, -4], [206, -5], [214, -2]], [[0, 6], [4, 9], [20, 8], [45, 5], [190, 4], [206, 5], [214, 1]], [48, 190, 1.8]) }, { x: -5, y: 0, b: B(206, [[0, -5], [2, -8], [8, -8], [13, -5], [40, -5], [120, -5], [170, -7], [192, -10], [203, -10], [206, -8]], [[0, 5], [2, 8], [8, 8], [13, 5], [40, 5], [120, 6], [170, 8], [190, 11], [199, 11], [206, 6]], [24, 178, 2]) }] },
  femur: { len: 225, soft: 88, ap: [{ x: 6, y: 0, up: [circ(-24, 3, 13), 'M-14,-1L4,9L9,20L0,36L-9,31L-26,13Z'], hole: [0, 223, 6, 5], b: B(225, [[0, 6], [2, 2], [10, 0], [30, -6], [36, -10], [42, -12], [51, -8], [70, -7.5], [160, -8], [185, -13], [203, -22], [214, -23], [222, -18], [225, -12]], [[0, 9], [3, 14], [14, 17], [26, 15], [45, 9], [70, 8], [160, 8.5], [187, 14], [205, 21], [215, 22], [222, 18], [225, 12]], [52, 184, 2.8]) }],
    lat: [{ x: 0, y: 0, up: [circ(-9, 2, 12.5), 'M-14,-5L4,4L6,24L-9,24L-20,8Z'], b: B(225, [[0, -4], [5, -9], [30, -10], [60, -11], [110, -14], [160, -11], [190, -10], [205, -12], [216, -9], [225, 0]], [[0, 4], [5, 8], [30, 6], [60, 4], [110, 1.5], [160, 5], [188, 14], [204, 24], [215, 24], [222, 18], [225, 10]], [40, 182, 2.8]) }] },
  leg: { len: 222, soft: 82, ap: [{ x: 21, y: 9, faint: true, b: B(215, [[0, -1], [3, -5], [10, -6], [20, -4], [35, -3], [170, -3], [188, -5], [200, -6], [211, -4], [215, 0]], [[0, 1], [3, 5], [10, 6], [20, 4], [35, 3], [170, 3], [188, 5], [200, 6.5], [210, 5], [215, 2]], [30, 184, 1.3]) }, { x: -6, y: 0, up: ['M-7,2L-3,-4L0,1L3,-4L7,2Z'], b: B(220, [[0, -17], [2, -22], [8, -23], [18, -17], [40, -10], [80, -8.5], [160, -8], [190, -12], [204, -16], [214, -17], [220, -14]], [[0, 18], [2, 22], [9, 22], [20, 16], [40, 10], [80, 8.5], [160, 8], [190, 12], [203, 15], [208, 14], [209.5, -7], [220, -10]], [32, 188, 2.8]) }],
    lat: [{ x: 14, y: 9, faint: true, b: B(215, [[0, -1], [3, -5], [10, -6], [20, -4], [35, -3], [170, -3], [195, -5], [211, -4], [215, 0]], [[0, 1], [3, 5], [10, 6], [20, 4], [35, 3], [170, 3], [195, 6], [210, 5], [215, 2]], [30, 184, 1.3]) }, { x: -4, y: 0, b: B(214, [[0, -14], [2, -18], [10, -17], [18, -18], [27, -13], [46, -9], [100, -9], [170, -8], [195, -11], [208, -12], [214, -10]], [[0, 16], [2, 19], [12, 17], [30, 10], [60, 8], [160, 8], [195, 11], [208, 13], [214, 13]], [38, 186, 2.8]) }] },
};
/** The same bone bent smoothly along its length (plastic bow). */
export const bowed = (b: EdgeBone, k: number): EdgeBone => { const ys = Array.from({ length: 41 }, (_, i) => (i / 40) * b.len); const f = (e: P2[]): P2[] => ys.map((y) => [y, edgeAt(e, y) + k * Math.sin((Math.PI * y) / b.len)]); return { ...b, L: f(b.L), R: f(b.R) }; };
export type Bend = 'torus' | 'greenstick' | 'bow' | 'complete';
export const newBend = (seed: number): { kind: Bend; age: number; angle: number } => { const r = rng(seed * 19 + 4); return { kind: pick(r, ['torus', 'greenstick', 'bow', 'complete'] as const), age: 3 + Math.floor(r() * 11), angle: pick(r, [10, 15, 20, 25] as const) }; };
export interface Pull { story: string; ok: boolean; why: string }
const PULLS: Pull[] = [
  { story: 'Lifted over a curb by one hand. Arm hangs still, palm toward the belly. No swelling.', ok: true, why: 'A pull, a still arm, no swelling: the full picture.' },
  { story: 'Fell off the sofa onto a straight arm. The elbow is puffy and tender at the back.', ok: false, why: 'A fall and swelling mean a supracondylar fracture until the film says no.' },
  { story: 'Swung by both hands in play. Will not reach for a cookie with the left. No tender bone.', ok: true, why: 'Swinging is a classic pull. He protects the arm but nothing on the bone hurts.' },
  { story: 'Yanked away from a hot stove by the forearm. Holds the elbow slightly bent. No swelling, no burn.', ok: true, why: 'A pull with the arm straight. The story fits the injury.' },
  { story: 'Nobody saw what happened. The arm is not used, the middle of the upper arm is tender.', ok: false, why: 'Tender shaft and no story: film, and think about child protection if nothing fits.' },
  { story: 'Two correct tries 10 minutes apart. Still will not use the arm.', ok: false, why: 'After two failed tries, film the elbow and look for another cause.' },
  { story: 'Slipped on the stairs and was caught by the wrist. Plays with the other hand only. No swelling, nothing tender.', ok: true, why: 'Caught by the wrist is a pull along a straight arm, not a fall onto it.' },
  { story: 'Not using the arm since yesterday, temperature 39.1 \u00b0C (102.4 \u00b0F), cries when the elbow moves.', ok: false, why: 'Fever and a painful joint: infection of the joint comes first.' },
];
export const newPull = (seed: number): Pull & { age: number } => { const r = rng(seed * 23 + 8); const x = PULLS[(seed * 3) % PULLS.length]; return { ...x, age: 1 + Math.floor(r() * 4) }; };
