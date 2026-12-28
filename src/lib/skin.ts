// Shared palette and geometry for every skin drawing. Deterministic: same inputs, same picture.

export type Hue = 'red' | 'violet' | 'brown' | 'black' | 'blue' | 'white' | 'pale' | 'yellow' | 'orange' | 'gray' | 'skin';

/** Six drawing tones, light to dark. They illustrate Fitzpatrick I to VI; the phototype itself is defined by burning and tanning, not by color. */
export const TONES: { id: string; name: string; base: string; hues: Record<Exclude<Hue, 'skin'>, string>; scale: string; line: string }[] = [
  { id: 'I', name: 'very light', base: '#f6ddcf', scale: '#ffffff', line: '#b98a74', hues: { red: '#dc4a45', violet: '#7d2352', brown: '#9a6238', black: '#2a1a16', blue: '#5d7396', white: '#fffdfb', pale: '#fdf0e8', yellow: '#e8b84a', orange: '#d4812f', gray: '#9d968f' } },
  { id: 'II', name: 'light', base: '#edcab1', scale: '#ffffff', line: '#a9785c', hues: { red: '#d0433e', violet: '#74204c', brown: '#8a5530', black: '#271814', blue: '#566b8d', white: '#fffaf5', pale: '#f9e4d6', yellow: '#dfae42', orange: '#c9762a', gray: '#928a83' } },
  { id: 'III', name: 'light brown', base: '#d9a783', scale: '#fdf8f2', line: '#8e5f43', hues: { red: '#bd3f3a', violet: '#681d46', brown: '#744524', black: '#231512', blue: '#4d6180', white: '#fff4ea', pale: '#edcbb0', yellow: '#d3a23c', orange: '#b86a27', gray: '#857b73' } },
  { id: 'IV', name: 'brown', base: '#b67d56', scale: '#f4ece3', line: '#6f452c', hues: { red: '#9c3633', violet: '#561a3d', brown: '#5b341b', black: '#1f1210', blue: '#435470', white: '#ffeede', pale: '#d5a581', yellow: '#c39336', orange: '#9f5a22', gray: '#756a62' } },
  { id: 'V', name: 'dark brown', base: '#7f5038', scale: '#d9cdc2', line: '#4a2c1d', hues: { red: '#7a2c38', violet: '#401430', brown: '#3f2314', black: '#170d0b', blue: '#36455e', white: '#fbe6d4', pale: '#a87a5c', yellow: '#ab8031', orange: '#83491c', gray: '#625750' } },
  { id: 'VI', name: 'very dark', base: '#4a2e24', scale: '#b9aca2', line: '#2a1812', hues: { red: '#5c2138', violet: '#250b1d', brown: '#281510', black: '#0c0606', blue: '#2a374c', white: '#f6dfcb', pale: '#77523f', yellow: '#8e6a2a', orange: '#633716', gray: '#4e4540' } },
];
export const clampTone = (t: number) => (Number.isFinite(t) ? Math.min(TONES.length - 1, Math.max(0, Math.round(t))) : 3);

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Mix two #rrggbb colors; k = 0 gives a, k = 1 gives b. */
export function mix(a: string, b: string, k: number) {
  const A = hex(a), B = hex(b), q = Math.min(1, Math.max(0, k));
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * q).toString(16).padStart(2, '0')).join('')}`;
}
/** The color a lesion of this hue takes on this skin tone at strength k (0 to 1). */
export function lesionColor(tone: number, hue: Hue, k = 0.75) {
  const t = TONES[clampTone(tone)];
  return hue === 'skin' ? mix(t.base, t.line, 0.12 * k) : mix(t.base, t.hues[hue], k);
}

/** Seeded random numbers in [0, 1). */
export function rng(seed: number) {
  // scramble first: with a plain start, small seeds all give a first number near zero
  let s = ((Math.imul((Math.floor(Math.abs(seed)) >>> 0) + 1, 2654435761) >>> 0) % 2147483646) + 1;
  return () => { s = (s * 48271) % 2147483647; return (s - 1) / 2147483646; };
}

/** Closed smooth outline around (cx, cy). irr 0 = circle, 1 = very irregular. aspect stretches x. */
export function blob(cx: number, cy: number, r: number, irr = 0.15, seed = 1, aspect = 1, n = 12) {
  const R = rng(seed);
  const p = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2; const q = r * (1 + (R() - 0.5) * 2 * irr * 0.6);
    return [cx + Math.cos(a) * q * aspect, cy + Math.sin(a) * q];
  });
  const f = (v: number) => v.toFixed(1);
  let d = `M${f(p[0][0])},${f(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)},${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)},${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])},${f(c[1])}`;
  }
  return `${d}Z`;
}

/** Up to n spots inside a box, at least gap apart, with radius between r0 and r1. */
export function scatter(n: number, seed: number, box: { x: number; y: number; w: number; h: number }, r0: number, r1: number, gap = 2) {
  const R = rng(seed); const out: { x: number; y: number; r: number; seed: number }[] = [];
  for (let tries = 0; tries < n * 40 && out.length < n; tries++) {
    const r = r0 + R() * (r1 - r0); const x = box.x + r + R() * Math.max(0, box.w - 2 * r); const y = box.y + r + R() * Math.max(0, box.h - 2 * r);
    if (out.every((o) => Math.hypot(o.x - x, o.y - y) > o.r + r + gap)) out.push({ x, y, r, seed: Math.floor(R() * 1e6) });
  }
  return out;
}
/** Spots in a tight group (herpes, insect bites in a row, satellites). */
export function cluster(n: number, seed: number, cx: number, cy: number, spread: number, r0: number, r1: number) {
  return scatter(n, seed, { x: cx - spread, y: cy - spread, w: spread * 2, h: spread * 2 }, r0, r1, 0.5);
}
