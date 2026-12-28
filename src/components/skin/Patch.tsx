/* eslint-disable react-refresh/only-export-components */
import { useId, useMemo, type ReactNode } from 'react';
import { TONES, blob, clampTone, lesionColor, mix, rng, type Hue } from '@/lib/skin';
import { useProgress } from '@/store/progress';
import { useLabelScale } from '@/lib/svgScale';
import { cn } from '@/lib/utils';

export type LesionKind =
  | 'macule' | 'papule' | 'flatpapule' | 'pearly' | 'umbilicated' | 'nodule' | 'plaque' | 'wheal'
  | 'vesicle' | 'bulla' | 'flaccid' | 'pustule' | 'erosion' | 'ulcer' | 'crust' | 'target' | 'atypicaltarget'
  | 'ring' | 'burrow' | 'streak' | 'excoriation' | 'purpura' | 'spider' | 'vessels' | 'open' | 'closed'
  | 'lichenified' | 'atrophy' | 'scar' | 'keloid' | 'hair' | 'brokenhair';

export interface Lesion {
  k: LesionKind; x: number; y: number; r: number;
  /** main color; default depends on the kind */
  hue?: Hue;
  /** color strength 0 to 1 */
  s?: number;
  /** outline irregularity 0 to 1 */
  irr?: number;
  seed?: number;
  /** stretch in x */
  aspect?: number;
  /** rotation in degrees */
  rot?: number;
  scale?: 'silvery' | 'fine' | 'greasy' | 'collarette' | 'honey' | 'hemorrhagic' | 'leading' | 'keratotic';
  /** soft (ill-defined) edge */
  soft?: boolean;
  /** halo of erythema around the lesion */
  flare?: number;
}

/** Straight chain of lesions helper: n copies between two points. */
export const line = (n: number, x1: number, y1: number, x2: number, y2: number, l: Omit<Lesion, 'x' | 'y'>): Lesion[] =>
  Array.from({ length: n }, (_, i) => ({ ...l, x: x1 + ((x2 - x1) * i) / Math.max(1, n - 1), y: y1 + ((y2 - y1) * i) / Math.max(1, n - 1), seed: (l.seed ?? 1) + i * 17 }));

const DEF: Partial<Record<LesionKind, Hue>> = { macule: 'red', purpura: 'violet', scar: 'pale', atrophy: 'pale', papule: 'red', umbilicated: 'skin', pearly: 'skin', closed: 'skin', open: 'skin', lichenified: 'brown', flatpapule: 'violet' };

function Scale({ l, tone, uid }: { l: Lesion; tone: number; uid: string }) {
  const t = TONES[tone]; const R = rng((l.seed ?? 1) + 91); const a = l.aspect ?? 1;
  if (!l.scale) return null;
  if (l.scale === 'collarette' || l.scale === 'leading') {
    const q = l.scale === 'collarette' ? 0.74 : 0.93;
    return <path d={blob(l.x, l.y, l.r * q, (l.irr ?? 0.15) * 0.8, l.seed ?? 1, a)} fill="none" stroke={t.scale} strokeWidth={Math.max(1, l.r * 0.07)} strokeDasharray={`${l.r * 0.3} ${l.r * 0.09}`} opacity={0.85} />;
  }
  const col = l.scale === 'honey' ? '#d99a2b' : l.scale === 'hemorrhagic' ? '#3d1013' : l.scale === 'greasy' ? mix(t.scale, '#d9b04a', 0.55) : t.scale;
  const n = Math.round(Math.min(46, Math.max(6, l.r * (l.scale === 'fine' ? 1.4 : 1))));
  const size = l.scale === 'fine' ? 0.055 : l.scale === 'keratotic' ? 0.24 : 0.17;
  const reach = l.scale === 'silvery' || l.scale === 'honey' ? 0.86 : 0.92;
  return (
    <g clipPath={`url(#${uid})`} opacity={l.scale === 'fine' ? 0.7 : 0.9}>
      {Array.from({ length: n }, (_, i) => {
        const an = R() * Math.PI * 2, d = Math.sqrt(R()) * l.r * reach, r = Math.max(0.7, l.r * size * (0.6 + R() * 0.8));
        return <path key={i} d={blob(l.x + Math.cos(an) * d * a, l.y + Math.sin(an) * d, r, 0.7, i + 3, 1.2, 7)} fill={col} stroke={mix(col, t.line, 0.35)} strokeWidth={0.35} opacity={0.65 + R() * 0.35} />;
      })}
    </g>
  );
}

/** One lesion. Lit from the top left. */
export function LesionMark({ l, tone, g, i }: { l: Lesion; tone: number; g: string; i: number }) {
  const t = TONES[tone]; const hue = l.hue ?? DEF[l.k] ?? 'red'; const s = l.s ?? 0.75; const c = lesionColor(tone, hue, s);
  const seed = l.seed ?? 1; const irr = l.irr ?? 0.12; const a = l.aspect ?? 1; const uid = `${g}c${i}`; const { x, y, r } = l;
  const d = blob(x, y, r, irr, seed, a);
  const dome = (k = 1) => <><path d={d} fill={`url(#${g}hi)`} opacity={0.85 * k} /><path d={d} fill={`url(#${g}lo)`} opacity={0.75 * k} /></>;
  const shadow = <path d={blob(x + r * 0.1, y + r * 0.16, r * 1.03, irr, seed, a)} fill="#000" opacity={0.16} />;
  const flare = l.flare ? <path d={blob(x, y, r * (1 + l.flare), irr * 1.2, seed + 5, a)} fill={lesionColor(tone, 'red', 0.62)} opacity={0.6} filter={`url(#${g}bl)`} /> : null;
  const fluid = (tint: string, op: number) => <><path d={d} fill={tint} opacity={op} /><path d={d} fill="none" stroke={mix(t.line, '#ffffff', 0.25)} strokeWidth={0.6} opacity={0.7} /><ellipse cx={x - r * 0.33 * a} cy={y - r * 0.38} rx={r * 0.24} ry={r * 0.13} fill="#fff" opacity={0.85} transform={`rotate(-28 ${x - r * 0.33 * a} ${y - r * 0.38})`} /></>;
  let body: ReactNode;
  switch (l.k) {
    case 'macule': body = <path d={d} fill={c} opacity={l.soft ? 0.85 : 0.95} filter={l.soft ? `url(#${g}bl)` : undefined} />; break;
    case 'purpura': body = <path d={d} fill={c} opacity={0.95} />; break;
    case 'papule': body = <>{shadow}<path d={d} fill={c} />{dome()}</>; break;
    case 'nodule': body = <><path d={blob(x + r * 0.12, y + r * 0.2, r * 1.08, irr, seed, a)} fill="#000" opacity={0.2} filter={`url(#${g}bl)`} /><path d={d} fill={c} filter={l.soft ? `url(#${g}bl)` : undefined} />{dome(l.soft ? 0.7 : 1)}</>; break;
    case 'flatpapule': {
      const n = 6; const pts = Array.from({ length: n }, (_, k) => { const an = (k / n) * Math.PI * 2 + (seed % 6) * 0.2; return `${(x + Math.cos(an) * r * a).toFixed(1)},${(y + Math.sin(an) * r).toFixed(1)}`; }).join(' ');
      body = <><polygon points={pts} transform={`translate(${r * 0.1} ${r * 0.14})`} fill="#000" opacity={0.18} /><polygon points={pts} fill={c} stroke={mix(c, '#000000', 0.2)} strokeWidth={0.5} /><polygon points={pts} fill="#fff" opacity={0.14} /><path d={`M${x - r * 0.6},${y + r * 0.1} L${x - r * 0.1},${y - r * 0.2} L${x + r * 0.5},${y}`} stroke={mix(c, '#ffffff', 0.6)} strokeWidth={0.7} fill="none" opacity={0.8} /></>; break;
    }
    case 'pearly': body = <>{shadow}<path d={d} fill={mix(c, '#ffe9e4', 0.35)} />{dome()}<path d={blob(x, y, r * 0.86, irr, seed, a)} fill="none" stroke="#fff" strokeWidth={r * 0.09} opacity={0.35} /><Vessels x={x} y={y} r={r * 0.8} seed={seed} w={Math.max(0.5, r * 0.035)} color={lesionColor(tone, 'red', 0.95)} /></>; break;
    case 'umbilicated': body = <>{shadow}<path d={d} fill={mix(c, '#fff3ea', 0.35)} />{dome()}<ellipse cx={x} cy={y} rx={r * 0.28} ry={r * 0.22} fill={mix(c, '#000000', 0.35)} /><ellipse cx={x} cy={y - r * 0.04} rx={r * 0.17} ry={r * 0.12} fill="#fdf3e4" opacity={0.9} /></>; break;
    case 'plaque': body = <>{shadow}<path d={d} fill={c} filter={l.soft ? `url(#${g}bl)` : undefined} />{!l.soft && <path d={d} fill="none" stroke={mix(c, '#000000', 0.18)} strokeWidth={0.8} />}<path d={d} fill={`url(#${g}hi)`} opacity={0.3} /></>; break;
    case 'wheal': body = <><path d={blob(x, y, r * 1.35, irr * 1.3, seed + 2, a)} fill={lesionColor(tone, 'red', 0.6)} opacity={0.75} filter={`url(#${g}bl)`} />{shadow}<path d={d} fill={mix(lesionColor(tone, 'red', 0.3), '#ffffff', 0.12)} />{dome(0.7)}</>; break;
    case 'vesicle': case 'bulla': body = <>{shadow}{fluid(mix(t.base, l.hue === 'violet' ? '#5a1028' : '#f7e6b8', l.hue === 'violet' ? 0.7 : 0.5), 0.9)}</>; break;
    case 'flaccid': body = <>{shadow}<path d={d} fill={mix(t.base, '#e9d3a6', 0.4)} opacity={0.85} /><path d={`M${x - r * a * 0.7},${y - r * 0.1} Q${x - r * 0.2},${y + r * 0.35} ${x + r * 0.25},${y} T${x + r * a * 0.75},${y + r * 0.1}`} fill="none" stroke={mix(t.line, '#ffffff', 0.35)} strokeWidth={0.9} opacity={0.8} /><path d={`M${x - r * a * 0.4},${y - r * 0.5} Q${x},${y - r * 0.2} ${x + r * a * 0.4},${y - r * 0.45}`} fill="none" stroke="#fff" strokeWidth={0.8} opacity={0.5} /><path d={blob(x + r * 0.45 * a, y + r * 0.45, r * 0.42, 0.4, seed + 3)} fill={lesionColor(tone, 'red', 0.85)} opacity={0.85} /></>; break;
    case 'pustule': body = <>{shadow}<path d={d} fill="#f4ecc0" /><path d={d} fill="none" stroke={mix('#f4ecc0', t.line, 0.5)} strokeWidth={0.5} />{dome(0.6)}</>; break;
    case 'erosion': body = <><path d={d} fill={mix('#c63d3d', t.base, 0.25)} /><path d={blob(x, y, r * 0.8, irr, seed, a)} fill="#fff" opacity={0.12} /><path d={d} fill="none" stroke={t.scale} strokeWidth={1} opacity={0.6} strokeDasharray={`${r * 0.5} ${r * 0.25}`} /></>; break;
    case 'ulcer': body = <><path d={blob(x, y, r * 1.12, irr, seed, a)} fill={c} /><path d={d} fill="#6e1f22" /><path d={blob(x + r * 0.08, y + r * 0.1, r * 0.78, irr * 1.4, seed + 4, a)} fill="#a83a35" /><path d={blob(x - r * 0.15, y + r * 0.1, r * 0.35, 0.6, seed + 9)} fill="#d9c07a" opacity={0.8} /></>; break;
    case 'crust': body = <><path d={d} fill={mix(l.hue ? c : '#c98a2c', '#6b3b12', 0.15)} stroke="#7a4a17" strokeWidth={0.6} />{dome(0.4)}</>; break;
    case 'target': body = <><path d={d} fill={lesionColor(tone, 'red', 0.8)} /><path d={blob(x, y, r * 0.68, irr, seed + 1, a)} fill={mix(lesionColor(tone, 'red', 0.2), '#ffffff', tone > 3 ? 0.1 : 0.28)} /><path d={blob(x, y, r * 0.4, irr, seed + 2, a)} fill={lesionColor(tone, 'violet', 0.85)} /><path d={d} fill={`url(#${g}hi)`} opacity={0.35} /></>; break;
    case 'atypicaltarget': body = <><path d={d} fill={lesionColor(tone, 'red', 0.6)} filter={`url(#${g}bl)`} /><path d={blob(x, y, r * 0.52, irr * 1.5, seed + 2, a)} fill={lesionColor(tone, 'violet', 0.75)} filter={`url(#${g}bl)`} /></>; break;
    case 'ring': body = <><path d={d} fill={lesionColor(tone, hue, s * 0.25)} /><path d={blob(x, y, r * 0.88, irr, seed, a)} fill="none" stroke="#000" strokeOpacity={0.16} strokeWidth={r * 0.24} transform={`translate(${r * 0.04} ${r * 0.06})`} /><path d={blob(x, y, r * 0.88, irr, seed, a)} fill="none" stroke={c} strokeWidth={r * 0.22} /></>; break;
    case 'burrow': body = <path d={`M${x - r},${y} q${r * 0.4},${-r * 0.35} ${r * 0.8},0 t${r * 0.8},${-r * 0.05} t${r * 0.4},${r * 0.1}`} fill="none" stroke={mix(t.line, '#8a8178', 0.4)} strokeWidth={Math.max(1, r * 0.1)} strokeLinecap="round" transform={`rotate(${l.rot ?? 0} ${x} ${y})`} />; break;
    case 'streak': case 'excoriation': body = <g transform={`rotate(${l.rot ?? 0} ${x} ${y})`}><path d={blob(x, y, Math.max(1.2, r * 0.13), 0.5, seed, Math.max(2, r / Math.max(1.2, r * 0.13)))} fill={l.k === 'streak' ? c : lesionColor(tone, 'red', 0.9)} opacity={0.92} />{l.k === 'excoriation' && <path d={blob(x, y, Math.max(0.6, r * 0.05), 0.8, seed + 3, 10)} fill="#4a1512" opacity={0.8} />}</g>; break;
    case 'spider': body = <><Vessels x={x} y={y} r={r} seed={seed} w={Math.max(0.5, r * 0.05)} color={lesionColor(tone, 'red', 0.95)} n={9} /><circle cx={x} cy={y} r={Math.max(1, r * 0.14)} fill={lesionColor(tone, 'red', 1)} /></>; break;
    case 'vessels': body = <Vessels x={x} y={y} r={r} seed={seed} w={Math.max(0.4, r * 0.03)} color={lesionColor(tone, l.hue ?? 'red', 0.9)} n={6} />; break;
    case 'open': body = <><path d={d} fill={lesionColor(tone, 'skin', 1)} />{dome(0.6)}<circle cx={x} cy={y} r={r * 0.5} fill="#1c1310" /><circle cx={x - r * 0.1} cy={y - r * 0.12} r={r * 0.17} fill="#5b4638" /></>; break;
    case 'closed': body = <>{shadow}<path d={d} fill={mix(t.base, '#fff7e8', 0.55)} />{dome(0.7)}</>; break;
    case 'lichenified': body = <><path d={d} fill={lesionColor(tone, hue, s * 0.55)} filter={`url(#${g}bl)`} /><path d={d} fill={`url(#${g}lx)`} opacity={0.75} /></>; break;
    case 'atrophy': body = <><path d={d} fill={mix(t.base, '#fff4ee', 0.45)} opacity={0.9} /><path d={d} fill="none" stroke={lesionColor(tone, 'violet', 0.35)} strokeWidth={1} opacity={0.8} />{Array.from({ length: 5 }, (_, k) => <path key={k} d={`M${x - r * a * 0.6},${y - r * 0.5 + k * r * 0.25} q${r * a * 0.6},${r * 0.12} ${r * a * 1.2},0`} stroke={t.line} strokeWidth={0.35} fill="none" opacity={0.5} />)}</>; break;
    case 'scar': body = <><path d={d} fill={c} /><path d={d} fill="#fff" opacity={0.1} /></>; break;
    case 'keloid': body = <><path d={blob(x + r * 0.1, y + r * 0.18, r * 1.05, irr * 2, seed, a)} fill="#000" opacity={0.22} /><path d={blob(x, y, r, irr * 2, seed, a)} fill={lesionColor(tone, l.hue ?? 'violet', 0.4)} /><path d={blob(x, y, r, irr * 2, seed, a)} fill={`url(#${g}hi)`} /></>; break;
    case 'hair': body = <path d={`M${x},${y} q${r * 0.25},${-r * 0.6} ${Math.cos(((l.rot ?? -70) * Math.PI) / 180) * r},${Math.sin(((l.rot ?? -70) * Math.PI) / 180) * r}`} fill="none" stroke={l.hue ? c : '#1d1310'} strokeWidth={0.8} strokeLinecap="round" />; break;
    case 'brokenhair': body = <><circle cx={x} cy={y} r={Math.max(0.8, r * 0.3)} fill="#120b09" /><path d={`M${x},${y} l${r * 0.3},${-r * 0.7}`} stroke="#1d1310" strokeWidth={1} /></>; break;
  }
  const turned = l.rot && !['burrow', 'streak', 'excoriation', 'hair'].includes(l.k) ? `rotate(${l.rot} ${x} ${y})` : undefined;
  return <g transform={turned}>{l.scale && <clipPath id={uid}><path d={d} /></clipPath>}{flare}{body}<Scale l={l} tone={tone} uid={uid} /></g>;
}

function Vessels({ x, y, r, seed, w, color, n = 5 }: { x: number; y: number; r: number; seed: number; w: number; color: string; n?: number }) {
  const R = rng(seed + 31);
  return <g fill="none" stroke={color} strokeWidth={w} strokeLinecap="round">{Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 + R() * 0.6; const e = r * (0.65 + R() * 0.35); const m = a + (R() - 0.5) * 0.9; const X = x + Math.cos(a) * e, Y = y + Math.sin(a) * e, MX = x + Math.cos(m) * e * 0.55, MY = y + Math.sin(m) * e * 0.55; return <path key={i} d={`M${x + Math.cos(a) * r * 0.15},${y + Math.sin(a) * r * 0.15} Q${MX},${MY} ${X},${Y} M${MX},${MY} l${Math.cos(a + 0.9) * r * 0.3},${Math.sin(a + 0.9) * r * 0.3}`} />; })}</g>;
}

export interface PatchProps {
  lesions: Lesion[];
  /** what the picture shows, read by screen readers */
  title: string;
  /** 0 to 5; leave out to follow the reader's own choice (ToneBar) */
  tone?: number;
  w?: number; h?: number;
  site?: 'skin' | 'palm' | 'mucosa' | 'scalp';
  /** width in mm the picture stands for: draws a ruler */
  mm?: number;
  className?: string;
  children?: ReactNode;
}

/** A square of skin with lesions on it, on any of six skin tones. Coordinates run 0 to w and 0 to h. */
export function SkinPatch({ lesions, title, tone, w = 240, h = 160, site = 'skin', mm, className, children }: PatchProps) {
  const stored = useProgress((s) => s.tone); const T = clampTone(tone ?? stored); const t = TONES[T];
  const g = `p${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const base = site === 'mucosa' ? mix('#d98585', t.base, T > 3 ? 0.45 : 0.15) : site === 'palm' ? mix(t.base, '#f2cdb6', 0.15 + T * 0.09) : t.base;
  const hairs = useMemo(() => { if (site !== 'scalp') return []; const R = rng(11); return Array.from({ length: 150 }, () => ({ x: R() * w, y: R() * h, a: -70 + R() * 30, l: 9 + R() * 8 })); }, [site, w, h]);
  const nice = mm ? [1, 2, 5, 10, 20, 50, 100].filter((v) => v <= mm / 2.5).pop() ?? 1 : 0;
  const [ref, k] = useLabelScale(w); const len = mm ? (nice / mm) * w : 0;
  return (
    <svg ref={ref} viewBox={`0 0 ${w} ${h}`} className={cn('h-auto w-full rounded-xl', className)} role="img" aria-label={title}>
      <title>{title}</title>
      <defs>
        <radialGradient id={`${g}hi`} cx="0.33" cy="0.28" r="0.6"><stop offset="0" stopColor="#fff" stopOpacity="0.6" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.12" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${g}lo`} cx="0.42" cy="0.38" r="0.65"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.32" /></radialGradient>
        <linearGradient id={`${g}bg`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.14" /><stop offset="1" stopColor="#000" stopOpacity="0.1" /></linearGradient>
        <filter id={`${g}bl`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6" /></filter>
        <pattern id={`${g}tx`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><path d="M0 3.5H7M3.5 0V7" stroke={t.line} strokeWidth="0.25" opacity="0.4" /></pattern>
        <pattern id={`${g}lx`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 4H8M4 0V8" stroke={mix(t.line, '#000000', 0.25)} strokeWidth="0.9" opacity="0.75" /></pattern>
      </defs>
      <rect width={w} height={h} fill={base} />
      {site === 'palm' ? Array.from({ length: Math.ceil(h / 4) }, (_, i) => <path key={i} d={`M0,${i * 4} q${w / 4},${-5} ${w / 2},0 t${w / 2},0`} fill="none" stroke={t.line} strokeWidth={0.4} opacity={0.35} />) : site !== 'mucosa' && <rect width={w} height={h} fill={`url(#${g}tx)`} />}
      <rect width={w} height={h} fill={`url(#${g}bg)`} />
      {lesions.map((l, i) => <LesionMark key={i} l={l} tone={T} g={g} i={i} />)}
      {hairs.map((q, i) => <path key={i} d={`M${q.x.toFixed(1)},${q.y.toFixed(1)} l${(Math.cos((q.a * Math.PI) / 180) * q.l).toFixed(1)},${(Math.sin((q.a * Math.PI) / 180) * q.l).toFixed(1)}`} stroke="#1d1310" strokeWidth={0.8} opacity={0.8} />)}
      {children}
      {mm && nice > 0 && <g><rect x={6} y={h - 9 - 8 * k} width={len + 12 + 32 * k} height={5 + 8 * k} rx={3} fill="#000" opacity={0.45} /><path d={`M10,${h - 13} v5 h${len} v-5`} stroke="#fff" fill="none" strokeWidth={k} /><text x={14 + len} y={h - 7} fontSize={8 * k} fill="#fff">{`${nice} mm`}</text></g>}
    </svg>
  );
}

/** Six swatches: the reader's choice of skin tone, shared by every drawing on the site. */
export function ToneBar({ className }: { className?: string }) {
  const tone = useProgress((s) => s.tone); const set = useProgress((s) => s.setTone);
  return (
    <div className={cn('flex flex-wrap items-center gap-2 text-xs text-muted-foreground', className)} role="radiogroup" aria-label="Skin tone of the drawings">
      <span className="w-full sm:w-auto">Show on skin that is</span>
      {TONES.map((t, i) => (
        <button key={t.id} type="button" role="radio" aria-checked={tone === i} aria-label={t.name} title={t.name} onClick={() => set(i)}
          className={cn('h-7 w-7 rounded-full border-2 transition', tone === i ? 'scale-110 border-primary' : 'border-transparent')} style={{ background: t.base }} />
      ))}
    </div>
  );
}
