/* eslint-disable react-refresh/only-export-components */
import { useId, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Cite } from '@/components/ui/Cite';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Monitor } from '@/components/ed/Monitor';
import { Echo, EchoLine, Sector } from '@/components/ed/Ultrasound';
import { pathOf } from '@/lib/plot';
import { TONES, clampTone, rng } from '@/lib/skin';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  AGENTS, FIELDS, FUNDI, RED_WHERE, SCANS, STAINS, aczChild, afterRelease, anglePressure, babyDrugs, clampEy, corneaHaze, deal, globeDrugs, hyphemaGrade, iopBand, laserReady, lidDrugs, lidKid, orbitCall, orbitIop, phOk, redEye, retinaRisk, washLitres, washPh, washing,
  type Agent, type AngleDrug, type AngleLog, type EyeScan, type Field, type Fundus, type RedDx, type Release, type Stain, type WashLog, type Where,
} from '@/lib/clinical/ey';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
const BLUE = 'hsl(212 75% 52%)';
const VIOLET = 'hsl(275 55% 56%)';
const f1 = (v: number) => v.toFixed(1);
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
function Chip({ on, onClick, children, disabled, tone }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong' }) {
  return <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
}
function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}
    </div>
  );
}
const Bullets = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
/** Running score for guess-first tools. */
function useQuiz<T extends string>(first = 1) {
  const [seed, setSeed] = useState(first); const [guess, setGuess] = useState<T | null>(null); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
  return { seed, guess, n, ok, answer: (g: T, right: T) => { if (guess) return; setGuess(g); setN((v) => v + 1); if (g === right) setOk((v) => v + 1); }, next: () => { setSeed((s) => s + 1); setGuess(null); } };
}
function Guess<T extends string>({ q, options, right, ask }: { q: ReturnType<typeof useQuiz<T>>; options: { v: T; l: string }[]; right: T; ask: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm"><span className="font-medium">{ask}</span><span className="shrink-0 text-xs text-muted-foreground" aria-live="polite">{q.ok} of {q.n} right</span></div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => <Chip key={o.v} on={q.guess === o.v} disabled={!!q.guess} tone={q.guess ? (o.v === right ? 'right' : o.v === q.guess ? 'wrong' : undefined) : undefined} onClick={() => q.answer(o.v, right)}>{o.l}</Chip>)}
      </div>
    </div>
  );
}
const NextBtn = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <Button variant="outline" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;

/* ═════════════ THE EYE KIT ═════════════ */

/* ── front view: a patient's right eye as you face it (inner corner on your right); flip for the left */
interface FrontLook {
  tone?: number; iris?: number; open?: number; puff?: number; red?: 'none' | 'diffuse' | 'ring' | 'sector'; redK?: number;
  haze?: number; pupil?: number; shape?: 'round' | 'oval' | 'peaked' | 'small-odd'; level?: { kind: 'pus' | 'blood'; f: number };
  water?: boolean; pus?: boolean; chemosis?: number; spots?: boolean; white?: { x: number; y: number; r: number }; speck?: { x: number; y: number };
  blue?: boolean; stain?: Stain; gx?: number; gy?: number; seed?: number; flip?: boolean; bulge?: number;
}
const irisFill = (h: number) => (h < 60 ? `hsl(${h} 50% 25%)` : h > 150 ? `hsl(${h} 38% 50%)` : `hsl(${h} 28% 36%)`);
const irisLine = (h: number) => (h < 60 ? `hsl(${h} 55% 38%)` : `hsl(${h} 45% 72%)`);
function lidPath(o: number) { return { up: `C100,${f1(112 - 80 * o)} 222,${f1(110 - 86 * o)} 292,107`, lo: `C234,${f1(109 + 60 * o)} 110,${f1(112 + 64 * o)} 46,112` }; }
function vessels(seed: number, red: NonNullable<FrontLook['red']>, k: number) {
  const R = rng(seed + 60); const out: { d: string; w: number }[] = []; const n = Math.round(red === 'none' ? 5 : 12 + 26 * k);
  for (let i = 0; i < n; i += 1) {
    const side = i % 2 ? 1 : -1; const a = (R() - 0.5) * 1.9; const sx = 170 + side * (118 - Math.abs(a) * 26), sy = 104 + a * 48; const stop = red === 'none' ? 78 : 52 + R() * 16;
    const ex = 170 + side * stop * Math.cos(a * 0.75), ey = 102 + stop * Math.sin(a * 0.75) * 0.9; let d = `M${f1(sx)},${f1(sy)}`; const m = 5;
    for (let j = 1; j <= m; j += 1) { const u = j / m; d += ` Q${f1(sx + (ex - sx) * (u - 0.1) + (R() - 0.5) * 9)},${f1(sy + (ey - sy) * (u - 0.1) + (R() - 0.5) * 11)} ${f1(sx + (ex - sx) * u)},${f1(sy + (ey - sy) * u + (R() - 0.5) * 4)}`; }
    out.push({ d, w: 0.5 + R() * (red === 'none' ? 0.3 : 1.1) });
  }
  return out;
}
const blobPath = (x: number, y: number, r: number, seed: number, rough = 0.28) => { const R = rng(seed); const n = 11; let d = ''; for (let i = 0; i <= n; i += 1) { const a = ((i % n) / n) * Math.PI * 2; const rr = r * (1 - rough / 2 + rough * (i % n === 0 ? 0.5 : R())); d += `${i ? 'L' : 'M'}${f1(x + rr * Math.cos(a))},${f1(y + rr * Math.sin(a) * 0.85)}`; } return `${d}Z`; };
/** Branching herpes line with bulbs at the ends. */
function dendrite(x: number, y: number, seed: number) {
  const R = rng(seed + 8); const seg: string[] = []; const tips: [number, number][] = [];
  const grow = (px: number, py: number, a: number, len: number, depth: number) => { const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len; seg.push(`M${f1(px)},${f1(py)} Q${f1((px + ex) / 2 + (R() - 0.5) * 5)},${f1((py + ey) / 2 + (R() - 0.5) * 5)} ${f1(ex)},${f1(ey)}`); if (depth === 0) { tips.push([ex, ey]); return; } grow(ex, ey, a - 0.5 - R() * 0.4, len * 0.68, depth - 1); grow(ex, ey, a + 0.5 + R() * 0.4, len * 0.68, depth - 1); };
  grow(x, y, 0.5 + R(), 13, 2); grow(x, y, 3.4 + R(), 12, 2); return { seg, tips };
}
const stainAt = (seed: number): [number, number, () => number] => { const R = rng(seed + 70); const x = 158 + R() * 26, y = 98 + R() * 16; return [x, y, R]; };
function StainMark({ kind, seed, c }: { kind: Stain; seed: number; c: string }) {
  const [x, y, R] = stainAt(seed);
  if (kind === 'abrasion') return <path d={blobPath(x, y, 15 + R() * 5, seed + 3, 0.5)} fill={c} opacity={0.92} />;
  if (kind === 'ulcer') return <g><circle cx={x} cy={y} r={17} fill={c} opacity={0.35} /><path d={blobPath(x, y, 11, seed + 3, 0.15)} fill={c} /></g>;
  if (kind === 'dendrite') { const t = dendrite(x, y, seed); return <g stroke={c} fill="none" strokeWidth={2.6} strokeLinecap="round">{t.seg.map((d) => <path key={d} d={d} />)}{t.tips.map(([a, b]) => <circle key={`${f1(a)}-${f1(b)}`} cx={a} cy={b} r={2.8} fill={c} stroke="none" />)}</g>; }
  if (kind === 'lines') return <g stroke={c} strokeWidth={1.7} strokeLinecap="round">{[0, 1, 2, 3, 4, 5].map((i) => { const lx = 146 + i * 9 + R() * 4; const ly = 66 + R() * 8; return <line key={i} x1={lx} x2={lx + (R() - 0.5) * 3} y1={ly} y2={ly + 20 + R() * 22} />; })}</g>;
  if (kind === 'seidel') return <g><path d={`M${f1(x - 7)},${f1(y - 14)} Q${f1(x)},${f1(y - 11)} ${f1(x + 6)},${f1(y - 5)}`} stroke={c} strokeWidth={3} fill="none" strokeLinecap="round" /><path d={`M${f1(x)},${f1(y - 9)} C${f1(x + 5)},${f1(y + 8)} ${f1(x - 5)},${f1(y + 20)} ${f1(x + 3)},${f1(y + 38)}`} stroke={c} strokeWidth={9} opacity={0.45} fill="none" strokeLinecap="round" /><path d={`M${f1(x)},${f1(y - 9)} C${f1(x + 5)},${f1(y + 8)} ${f1(x - 5)},${f1(y + 20)} ${f1(x + 3)},${f1(y + 38)}`} stroke="hsl(222 70% 16%)" strokeWidth={4} fill="none" strokeLinecap="round" /></g>;
  return null;
}
function EyeFront({ look, title, className, children }: { look: FrontLook; title: string; className?: string; children?: ReactNode }) {
  const id = useId().replace(/:/g, '');
  const L = { tone: 2, iris: 28, open: 0.9, puff: 0, red: 'none' as const, redK: 0, haze: 0, pupil: 15, shape: 'round' as const, chemosis: 0, gx: 0, gy: 0, seed: 1, bulge: 0, ...look };
  const t = TONES[clampTone(L.tone)]; const open = clampEy(L.open + L.bulge * 0.16 - L.puff * 0.45, 0.07, 1.14); const p = lidPath(open); const slit = `M46,112 ${p.up} ${p.lo}Z`;
  const cx = 170 + L.gx, cy = 101 + L.gy; const pr = clampEy(L.pupil, 5, 34); const V = useMemo(() => vessels(L.seed, L.red, L.redK), [L.seed, L.red, L.redK]);
  const spokes = useMemo(() => { const R = rng(L.seed + 5); return Array.from({ length: 46 }, (_, i) => ({ a: (i / 46) * Math.PI * 2 + R() * 0.08, r: 0.72 + R() * 0.24 })); }, [L.seed]);
  const inkD = 'hsl(222 70% 16%)'; const skin = L.blue ? 'hsl(225 60% 20%)' : t.base; const crease = L.blue ? 'hsl(225 60% 11%)' : t.line; const glow = 'hsl(95 100% 58%)';
  const pupil = L.shape === 'oval' ? <ellipse cx={cx} cy={cy} rx={pr * 0.84} ry={pr * 1.08} /> : L.shape === 'peaked' ? <path d={`M${cx - pr},${cy - 3} A${pr},${pr} 0 1 1 ${cx + pr},${cy - 3} Q${cx + pr * 0.7},${cy + pr * 0.9} ${cx + 5},${cy + 43} Q${cx - pr * 0.8},${cy + pr * 0.9} ${cx - pr},${cy - 3}Z`} /> : L.shape === 'small-odd' ? <path d={blobPath(cx, cy, pr * 1.1, L.seed + 2, 0.4)} /> : <circle cx={cx} cy={cy} r={pr} />;
  const lv = L.level ? clampEy(L.level.f, 0, 1) : 0; const ly = cy + 44 - 88 * lv; const half = Math.sqrt(Math.max(0, 44 * 44 - (ly - cy) ** 2));
  return (
    <svg viewBox="0 0 340 206" className={cn('h-auto w-full', className)} role="img" aria-label={title}>
      <title>{title}</title>
      <defs>
        <clipPath id={`${id}f`}><rect x={0} y={0} width={340} height={206} rx={14} /></clipPath>
        <radialGradient id={`${id}s`} cx="50%" cy="45%" r="62%"><stop offset="0.45" stopColor="#fff" stopOpacity={0} /><stop offset="1" stopColor="#5b3a36" stopOpacity={0.34} /></radialGradient>
      </defs>
      <g clipPath={`url(#${id}f)`}>
        <g transform={L.flip ? 'translate(340 0) scale(-1 1)' : undefined}>
          <rect x={30} y={10} width={280} height={186} fill={L.blue ? 'hsl(225 58% 34%)' : L.red === 'diffuse' ? `hsl(355 ${f1(30 + 40 * L.redK)}% ${f1(95 - 13 * L.redK)}%)` : 'hsl(30 22% 95%)'} />
          <g>
            {L.red === 'sector' && !L.blue && <path d="M46,60 H124 Q112,104 128,160 H40Z" fill="hsl(345 65% 48%)" opacity={0.55} />}
            <g fill="none" stroke={L.blue ? 'hsl(225 60% 18%)' : L.red === 'sector' ? 'hsl(340 65% 38%)' : 'hsl(355 70% 47%)'} strokeLinecap="round" opacity={L.red === 'none' ? 0.35 : L.red === 'ring' ? 0.45 : 0.85}>{V.map((v, i) => <path key={i} d={v.d} strokeWidth={v.w} />)}</g>
            <path d="M276,96 Q300,100 292,112 Q276,120 270,108Z" fill={L.blue ? 'hsl(225 50% 26%)' : 'hsl(352 62% 70%)'} />
            {L.chemosis > 0 && <path d={`M50,116 C96,${f1(150 - 16 * L.chemosis)} 230,${f1(152 - 18 * L.chemosis)} 286,112 L286,190 L50,190Z`} fill={L.blue ? 'hsl(225 50% 30%)' : 'hsl(8 70% 80%)'} opacity={0.85} stroke="hsl(355 55% 62%)" strokeWidth={0.8} />}
            {L.red === 'ring' && !L.blue && <g stroke="hsl(335 62% 42%)" strokeWidth={1.7} strokeLinecap="round" opacity={0.4 + 0.5 * L.redK}>{Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * Math.PI * 2; const l = 8 + ((i * 7) % 5) * 2.2; return <line key={i} x1={f1(cx + 47 * Math.cos(a))} y1={f1(cy + 47 * Math.sin(a))} x2={f1(cx + (47 + l) * Math.cos(a + 0.05))} y2={f1(cy + (47 + l) * Math.sin(a + 0.05))} />; })}</g>}
            <circle cx={cx} cy={cy} r={46} fill={L.blue ? 'hsl(225 60% 22%)' : 'hsl(210 12% 28%)'} opacity={0.75} />
            <circle cx={cx} cy={cy} r={43.5} fill={L.blue ? 'hsl(225 62% 27%)' : irisFill(L.iris)} />
            <g stroke={L.blue ? 'hsl(225 60% 38%)' : irisLine(L.iris)} strokeWidth={1} opacity={0.7}>{spokes.map((s, i) => { const r0 = pr + 3; const r2 = Math.max(r0 + 2, 43 * s.r); return <line key={i} x1={f1(cx + r0 * Math.cos(s.a))} y1={f1(cy + r0 * Math.sin(s.a))} x2={f1(cx + r2 * Math.cos(s.a))} y2={f1(cy + r2 * Math.sin(s.a))} />; })}</g>
            <circle cx={cx} cy={cy} r={Math.min(40, pr + 6)} fill="none" stroke={L.blue ? 'hsl(225 60% 36%)' : irisLine(L.iris)} strokeWidth={1.4} opacity={0.6} />
            <g fill={L.blue ? 'hsl(225 70% 9%)' : '#0b0a0c'}>{pupil}</g>
            <g>
              {lv > 0 && <g><path d={lv >= 0.99 ? `M${cx - 44},${cy} a44,44 0 1 0 88,0 a44,44 0 1 0 -88,0Z` : `M${f1(cx - half)},${f1(ly)} A44,44 0 ${lv > 0.5 ? 1 : 0} 0 ${f1(cx + half)},${f1(ly)}Z`} fill={L.blue ? 'hsl(215 45% 48%)' : L.level?.kind === 'pus' ? 'hsl(52 55% 88%)' : lv >= 1 ? 'hsl(355 70% 24%)' : 'hsl(356 78% 36%)'} opacity={0.95} /></g>}
              {L.haze > 0 && <circle cx={cx} cy={cy} r={45} fill={L.blue ? 'hsl(215 55% 52%)' : 'hsl(195 25% 84%)'} opacity={0.72 * L.haze} />}
              {L.white && <g><circle cx={L.white.x + L.gx} cy={L.white.y + L.gy} r={L.white.r * 1.5} fill="hsl(50 25% 90%)" opacity={0.4} /><circle cx={L.white.x + L.gx} cy={L.white.y + L.gy} r={L.white.r} fill="hsl(50 30% 93%)" opacity={0.92} /></g>}
              {L.blue && L.stain && <StainMark kind={L.stain} seed={L.seed} c={glow} />}
              {L.speck && <g><circle cx={L.speck.x} cy={L.speck.y} r={4.6} fill="hsl(24 75% 40%)" opacity={0.6} /><circle cx={L.speck.x} cy={L.speck.y} r={2.3} fill="#141414" /></g>}
            </g>
            {!L.blue && <path d={`M${cx - 24},${cy - 27} q10,-9 20,-7 l-2,13 q-9,0 -15,5Z`} fill="#fff" opacity={0.85 - 0.6 * L.haze} />}
            {L.water && <path d="M54,120 Q160,176 288,116 L288,130 Q170,190 54,130Z" fill="#dff1ff" opacity={0.55} />}
            {L.pus && <g fill="hsl(54 62% 72%)">{[[92, 134], [118, 142], [150, 148], [190, 148], [226, 140], [262, 122], [276, 108]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y - (1 - open) * 26} rx={11 + (i % 3) * 3} ry={5 + (i % 2) * 2} />)}</g>}
            <path d={`M46,112 ${p.up}`} fill="none" stroke="#000" strokeOpacity={0.24} strokeWidth={9} />
          </g>
          <path d={`M0,0 V206 H340 V0Z ${slit}`} fill={skin} />
          {L.puff > 0 && !L.blue && <path d={`M170,${f1(26 - 14 * L.puff)} C70,${f1(20 - 12 * L.puff)} 14,70 20,118 C26,176 90,196 170,196 C256,196 316,172 322,112 C326,64 268,${f1(22 - 12 * L.puff)} 170,${f1(26 - 14 * L.puff)}Z ${slit}`} fill="hsl(355 65% 45%)" opacity={0.14 + 0.26 * L.puff} />}
          <path d={`M38,${f1(100 - 12 * L.puff)} C96,${f1(6 + 28 * (1 - open) - 14 * L.puff)} 232,${f1(2 + 28 * (1 - open) - 14 * L.puff)} 302,${f1(94 - 10 * L.puff)}`} fill="none" stroke={crease} strokeWidth={2.4} opacity={0.75} />
          <path d="M70,170 C130,192 214,190 268,164" fill="none" stroke={crease} strokeWidth={1.6} opacity={0.4} />
          <path d={`M46,112 ${p.up}`} fill="none" stroke={L.blue ? inkD : 'hsl(8 40% 42%)'} strokeWidth={3} strokeLinecap="round" />
          <path d={`M292,107 ${p.lo}`} fill="none" stroke={L.blue ? inkD : 'hsl(8 45% 58%)'} strokeWidth={2.4} strokeLinecap="round" />
          <g stroke={L.blue ? '#050a1c' : '#1c1412'} strokeWidth={1.5} strokeLinecap="round" fill="none">{Array.from({ length: 22 }, (_, i) => { const u = 0.05 + (i / 21) * 0.84; const v = 1 - u; const x = v * v * v * 46 + 3 * v * v * u * 100 + 3 * v * u * u * 222 + u * u * u * 292; const y = v * v * v * 112 + 3 * v * v * u * (112 - 80 * open) + 3 * v * u * u * (110 - 86 * open) + u * u * u * 107; const lean = (u - 0.55) * 14; return <path key={i} d={`M${f1(x)},${f1(y)} q${f1(lean * 0.3)},-8 ${f1(lean)},-15`} />; })}</g>
          <g stroke={L.blue ? '#050a1c' : '#1c1412'} strokeWidth={1} strokeLinecap="round" opacity={0.7}>{Array.from({ length: 13 }, (_, i) => { const u = 0.14 + (i / 12) * 0.7; const v = 1 - u; const x = v * v * v * 292 + 3 * v * v * u * 234 + 3 * v * u * u * 110 + u * u * u * 46; const y = v * v * v * 107 + 3 * v * v * u * (109 + 60 * open) + 3 * v * u * u * (112 + 64 * open) + u * u * u * 112; return <line key={i} x1={f1(x)} y1={f1(y)} x2={f1(x + (0.5 - u) * 8)} y2={f1(y + 7)} />; })}</g>
          {L.spots && !L.blue && [[70, 24], [92, 14], [120, 26], [148, 12], [182, 22], [214, 12], [240, 28], [270, 18], [312, 74], [324, 96], [300, 48]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={9} fill="hsl(355 65% 45%)" opacity={0.4} /><circle cx={x} cy={y} r={i % 3 ? 4.4 : 5.6} fill={i % 3 ? 'hsl(45 60% 84%)' : 'hsl(12 50% 28%)'} stroke="hsl(355 45% 45%)" strokeWidth={0.7} /></g>)}
          {!L.blue && <rect width={340} height={206} fill={`url(#${id}s)`} />}
        </g>
        {children}
      </g>
    </svg>
  );
}

/* ── front chamber in section: cornea, iris, lens, angle */
function FrontSection({ bow, pupil, haze, hole, flow, t, labels = true }: { bow: number; pupil: number; haze: number; hole: boolean; flow: boolean; t: number; labels?: boolean }) {
  const b = clampEy(bow, 0, 1); const pr = clampEy(pupil, 10, 40); const closed = b > 0.72;
  const iris = (s: 1 | -1) => { const X = (x: number) => 170 + s * (x - 170); const ctrlX = 112 - 34 * b, ctrlY = 128 - 82 * b; const ex = 170 - pr, ey = 131; return `M${X(64)},130 Q${f1(X(ctrlX))},${f1(ctrlY)} ${f1(X(ex))},${ey}`; };
  const dots = [0, 0.2, 0.4, 0.6, 0.8].map((o) => (o + t * 0.12) % 1);
  const way = (u: number, s: 1 | -1): [number, number] => { const X = (x: number) => 170 + s * (x - 170); const P: [number, number][] = closed && !hole ? [[78, 152], [100, 142], [126, 132 - 14 * b], [104, 122 - 20 * b], [84, 142]] : hole ? [[78, 152], [92, 138], [98, 118 - 26 * b * 0.2], [92, 100], [74, 116]] : [[78, 152], [120, 141], [170 - pr + 8, 133], [150, 92], [74, 116]]; const k = Math.min(P.length - 2, Math.floor(u * (P.length - 1))); const w = u * (P.length - 1) - k; return [X(P[k][0] + (P[k + 1][0] - P[k][0]) * w), P[k][1] + (P[k + 1][1] - P[k][1]) * w]; };
  return (
    <svg viewBox="0 0 340 230" className="h-auto w-full" role="img" aria-label="Front of the eye in section">
      <title>{closed ? 'Front of the eye in section: the iris lies against the cornea and the drain is shut' : 'Front of the eye in section: the drain is open'}</title>
      <path d="M52,150 A118,113 0 0 1 288,150 L276,150 A106,101 0 0 0 64,150Z" fill={`hsl(200 ${f1(60 - 40 * haze)}% ${f1(80 - 4 * haze)}%)`} fillOpacity={0.45 + 0.5 * haze} stroke="hsl(205 40% 45%)" strokeWidth={1.4} />
      <path d="M64,150 A106,101 0 0 1 276,150 L276,160 H64Z" fill="hsl(200 90% 70%)" fillOpacity={0.16} />
      <path d="M52,150 C40,168 32,190 30,214 H42 C46,192 52,176 64,152Z M288,150 C300,168 308,190 310,214 H298 C294,192 288,176 276,152Z" fill="hsl(30 20% 86%)" stroke="hsl(30 15% 55%)" strokeWidth={1.2} />
      {([1, -1] as const).map((s) => <g key={s}><path d={s === 1 ? 'M62,136 Q88,138 92,152 Q80,170 56,178Z' : 'M278,136 Q252,138 248,152 Q260,170 284,178Z'} fill="hsl(15 45% 48%)" />{[-6, 0, 6].map((k) => <line key={k} x1={170 - s * 80} y1={152 + k} x2={170 - s * 64} y2={166 + k} stroke="currentColor" strokeOpacity={0.45} strokeWidth={0.9} />)}</g>)}
      <ellipse cx={170} cy={166} rx={68} ry={35} fill="hsl(48 70% 82%)" stroke="hsl(45 45% 50%)" strokeWidth={1.5} /><ellipse cx={170} cy={166} rx={44} ry={21} fill="hsl(48 65% 75%)" opacity={0.7} />
      {([1, -1] as const).map((s) => <path key={s} d={iris(s)} fill="none" stroke="hsl(25 50% 30%)" strokeWidth={8} strokeLinecap="round" />)}
      {hole && ([1, -1] as const).map((s) => <circle key={s} cx={170 - s * 78} cy={f1(121 - 30 * b)} r={5} fill="hsl(200 90% 88%)" stroke="hsl(150 60% 38%)" strokeWidth={1.5} />)}
      {([1, -1] as const).map((s) => <circle key={s} cx={170 - s * 104} cy={118} r={6.5} fill={closed ? RED : GREEN} stroke="#fff" strokeWidth={1.4} />)}
      {flow && ([1, -1] as const).map((s) => dots.map((u, i) => { const [x, y] = way(u, s); return <circle key={`${s}${i}`} cx={f1(x)} cy={f1(y)} r={2.6} fill={BLUE} />; }))}
      {labels && (
        <g fontSize={10.5} fill="currentColor" className="text-muted-foreground">
          <text x={170} y={30} textAnchor="middle">cornea{haze > 0.3 ? ', swollen and foggy' : ''}</text><text x={170} y={190} textAnchor="middle" fill="hsl(40 60% 26%)">lens</text>
          <text x={4} y={100} fill={closed ? RED : GREEN} fontWeight={700}>drain</text><text x={4} y={112} fill={closed ? RED : GREEN} fontWeight={700}>{closed ? 'shut' : 'open'}</text><text x={170} y={224} textAnchor="middle">fluid is made here</text><path d="M118,220 L84,170 M222,220 L256,170" stroke="currentColor" strokeWidth={0.8} fill="none" /><path d="M134,78 L118,102" stroke="currentColor" strokeWidth={0.8} /><text x={142} y={74} textAnchor="middle">iris</text>
        </g>
      )}
    </svg>
  );
}

/* ── back of the eye. Right eye: disc to the right of the macula; flip for the left */
type P2 = [number, number];
const bez = (a: P2, b: P2, c: P2, d: P2, u: number): P2 => { const v = 1 - u; return [v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * d[0], v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * d[1]]; };
const ARC: [P2, P2, P2, P2][] = [
  [[206, 143], [196, 88], [138, 62], [52, 92]], [[206, 151], [196, 212], [138, 238], [52, 206]],
  [[208, 143], [214, 104], [244, 78], [276, 72]], [[208, 151], [214, 192], [244, 216], [274, 226]],
];
function vesselPath(k: number, wig: number, seed: number, off: number, from = 0, to = 1) {
  const [a, b, c, d] = ARC[k]; const R = rng(seed + k * 9 + 3); const ph = R() * 6; let s = '';
  for (let i = 0; i <= 36; i += 1) { const u = from + ((to - from) * i) / 36; const [x, y] = bez(a, b, c, d, u); const w = Math.sin(u * 34 + ph) * wig * Math.min(1, u * 5); s += `${i ? 'L' : 'M'}${f1(x + off * 0.5 + w * 0.3)},${f1(y + (k % 2 ? -off : off) + w)}`; }
  return s;
}
function twig(k: number, u: number, side: number, len: number, wig: number, seed: number) {
  const [a, b, c, d] = ARC[k]; const [x, y] = bez(a, b, c, d, u), [x2, y2] = bez(a, b, c, d, Math.min(1, u + 0.03)); const an = Math.atan2(y2 - y, x2 - x) + side * 0.75; const R = rng(seed + k * 40 + Math.round(u * 100)); let s = `M${f1(x)},${f1(y)}`;
  for (let i = 1; i <= 10; i += 1) { const q = (i / 10) * len; const bend = side * -0.55 * (i / 10); s += ` L${f1(x + Math.cos(an + bend) * q + Math.sin(i * 1.9) * wig * 0.4)},${f1(y + Math.sin(an + bend) * q + Math.cos(i * 2.1 + R()) * wig * 0.4)}`; } return s;
}
function FundusView({ kind, seed = 1, dark = 0, flip = false, title, labels = false }: { kind: Fundus; seed?: number; dark?: number; flip?: boolean; title: string; labels?: boolean }) {
  const id = useId().replace(/:/g, ''); const R = rng(seed * 7 + 21);
  const pale = kind === 'crao'; const vein = kind === 'crvo' ? 6.4 : kind === 'papilledema' ? 5 : 3.8; const art = pale ? 1.1 : 2.4; const wig = kind === 'crvo' ? 5.2 : kind === 'papilledema' ? 1.8 : 0.6;
  const bg = pale ? `hsl(36 ${50 - 10 * dark}% ${72 - 14 * dark}%)` : `hsl(${17 - 3 * dark} ${72 - 14 * dark}% ${50 - 20 * dark}%)`; const vc = pale ? 'hsl(352 50% 34%)' : 'hsl(352 66% 26%)', ac = pale ? 'hsl(4 50% 46%)' : 'hsl(4 72% 42%)';
  const swollen = kind === 'papilledema' || kind === 'crvo'; const flames = kind === 'crvo' ? 92 : kind === 'papilledema' ? 13 : 0;
  const twigs = [0, 1, 2, 3].flatMap((k) => [0.28, 0.45, 0.62, 0.78].map((u, i) => ({ k, u: u + R() * 0.07, s: i % 2 ? 1 : -1, l: (k < 2 ? 46 : 26) - i * 4 + R() * 10 })));
  const T = ({ x, y, tx, ty, a, children }: { x: number; y: number; tx: number; ty: number; a: 'start' | 'middle' | 'end'; children: string }) => { const X = (v: number) => (flip ? 300 - v : v); const an = flip ? (a === 'start' ? 'end' : a === 'end' ? 'start' : a) : a; return <g><line x1={X(x)} y1={y} x2={X(tx)} y2={ty > y ? ty - 9 : ty + 3} stroke="#fff" strokeWidth={1.2} /><text x={X(tx)} y={ty} textAnchor={an} fontSize={12} fontWeight={700} fill="#fff" stroke="#000" strokeWidth={3} paintOrder="stroke">{children}</text></g>; };
  return (
    <svg viewBox="0 0 300 300" className="mx-auto h-auto w-full max-w-[330px] rounded-2xl" role="img" aria-label={title}>
      <title>{title}</title>
      <defs>
        <radialGradient id={`${id}v`} cx="48%" cy="50%" r="54%"><stop offset="0.55" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.5} /></radialGradient>
        <radialGradient id={`${id}d`}><stop offset="0" stopColor="hsl(38 85% 80%)" /><stop offset="0.6" stopColor="hsl(28 82% 70%)" /><stop offset="1" stopColor="hsl(18 75% 58%)" stopOpacity={0} /></radialGradient>
      </defs>
      <g>
        <g transform={flip ? 'translate(300 0) scale(-1 1)' : undefined}>
          <rect width={300} height={300} fill={bg} />
          <ellipse cx={116} cy={152} rx={34} ry={30} fill={pale ? 'hsl(42 55% 82%)' : 'hsl(12 70% 22%)'} opacity={pale ? 0.8 : 0.3} />
          <circle cx={116} cy={152} r={pale ? 9 : 5} fill={pale ? 'hsl(357 78% 42%)' : 'hsl(8 75% 16%)'} opacity={pale ? 0.95 : 0.55} />
          {kind !== 'vitreous' && !pale && <circle cx={114} cy={150} r={1.6} fill="#fff" opacity={0.75} />}
          {swollen ? <g><circle cx={207} cy={147} r={36} fill={`url(#${id}d)`} /><g stroke="hsl(24 80% 66%)" strokeWidth={1.6} opacity={0.7}>{Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * Math.PI * 2; const l = 27 + ((i * 5) % 4) * 2.4; return <line key={i} x1={f1(207 + 16 * Math.cos(a))} y1={f1(147 + 16 * Math.sin(a))} x2={f1(207 + l * Math.cos(a))} y2={f1(147 + l * Math.sin(a))} />; })}</g><circle cx={207} cy={147} r={19} fill="hsl(22 82% 68%)" /></g>
            : <g><ellipse cx={207} cy={147} rx={18} ry={20.5} fill={pale ? 'hsl(42 60% 84%)' : 'hsl(30 82% 72%)'} stroke="hsl(20 55% 40%)" strokeWidth={1.1} /><ellipse cx={204} cy={147} rx={7} ry={8} fill="hsl(46 85% 92%)" /></g>}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {twigs.map((g, i) => <path key={`t${i}`} d={twig(g.k, g.u, g.s, g.l, wig, seed)} stroke={i % 2 ? vc : ac} strokeWidth={(i % 2 ? vein * 0.42 : art * 0.55)} opacity={0.85} />)}
            {[0, 1, 2, 3].map((k) => <path key={`v${k}`} d={vesselPath(k, wig, seed, 3)} stroke={vc} strokeWidth={vein} strokeDasharray={pale ? '9 3' : undefined} />)}
            {[0, 1, 2, 3].map((k) => <path key={`a${k}`} d={vesselPath(k, 0.6, seed + 4, -4)} stroke={ac} strokeWidth={art} strokeDasharray={pale ? '7 4' : undefined} />)}
          </g>
          {flames > 0 && <g>{Array.from({ length: flames }, (_, i) => { const a = R() * Math.PI * 2; const near = kind === 'papilledema'; const d = near ? 25 + R() * 12 : 30 + R() * 140; const x = 207 + d * Math.cos(a), y = 147 + d * Math.sin(a) * 0.95; const l = near ? 5 + R() * 4 : 6 + R() * 11; return <ellipse key={i} cx={f1(x)} cy={f1(y)} rx={f1(l)} ry={f1(1.4 + R() * (near ? 0.8 : 2.4))} transform={`rotate(${f1((a * 180) / Math.PI)} ${f1(x)} ${f1(y)})`} fill="hsl(355 78% 26%)" opacity={0.85} />; })}</g>}
          {kind === 'crvo' && [[170, 96], [150, 205], [240, 196]].map(([x, y]) => <path key={x} d={blobPath(x, y, 8, x, 0.4)} fill="hsl(45 45% 90%)" opacity={0.85} />)}
          {kind === 'detachment' && (
            <g>
              <path d="M0,0 H190 C178,44 150,58 132,86 C112,118 70,116 48,140 C28,160 10,166 0,170Z" fill="hsl(200 14% 66%)" opacity={0.93} />
              <g fill="none" stroke="hsl(205 16% 46%)" strokeWidth={2.4} opacity={0.7}><path d="M178,30 C140,56 118,60 96,96 C76,116 40,118 20,144" /><path d="M150,24 C124,40 96,56 74,86 C56,104 30,108 12,124" /><path d="M116,18 C90,34 70,50 46,78" /></g>
              <path d="M132,86 C112,118 70,116 48,140 C28,160 10,166 0,170" fill="none" stroke="hsl(200 20% 88%)" strokeWidth={3} />
              <g fill="none" stroke={vc} strokeLinecap="round"><path d="M136,82 C122,70 116,84 100,72 C86,62 78,80 60,74 C46,70 40,84 26,80" strokeWidth={3.4} /><path d="M104,74 C98,56 88,54 84,38" strokeWidth={2} /></g>
              <path d="M78,42 C78,24 104,22 106,40 C98,34 88,36 78,42Z" fill="hsl(8 82% 44%)" stroke="#fff" strokeWidth={1.2} />
            </g>
          )}
          {kind === 'vitreous' && <g><rect width={300} height={300} fill="hsl(4 60% 16%)" opacity={0.66} />{Array.from({ length: 15 }, (_, i) => <path key={i} d={blobPath(50 + R() * 190, 60 + R() * 200, 12 + R() * 28, seed + i, 0.6)} fill="hsl(358 70% 11%)" opacity={0.5 + R() * 0.35} />)}<path d="M30,206 C90,186 190,200 280,190 V300 H20Z" fill="hsl(357 75% 13%)" opacity={0.9} /></g>}
          <rect width={300} height={300} fill={`url(#${id}v)`} />
          <path d="M0,0 V300 H300 V0Z M10,150 A140,140 0 0 1 290,150 A140,140 0 0 1 10,150Z" fill="#050404" />
        </g>
      </g>
      {labels && kind === 'normal' && <><T x={207} y={128} tx={216} ty={58} a="middle">sharp disc</T><T x={116} y={164} tx={110} ty={250} a="middle">macula</T></>}
      {labels && kind === 'crao' && <><T x={116} y={161} tx={112} ty={256} a="middle">cherry-red spot</T><T x={150} y={82} tx={150} ty={40} a="middle">thread vessels</T></>}
      {labels && kind === 'crvo' && <><T x={150} y={90} tx={128} ty={36} a="middle">blood in all quarters</T><T x={150} y={220} tx={140} ty={272} a="middle">wide, winding veins</T></>}
      {labels && kind === 'papilledema' && <><T x={222} y={120} tx={196} ty={46} a="middle">blurred, raised rim</T></>}
      {labels && kind === 'detachment' && <><T x={92} y={34} tx={196} ty={32} a="middle">tear</T><T x={70} y={118} tx={106} ty={200} a="middle">gray fold</T></>}
      {labels && kind === 'vitreous' && <T x={150} y={210} tx={150} ty={150} a="middle">blood hides the view</T>}
    </svg>
  );
}

/* ── both eyes, looking where you tell them. The hurt eye is the patient's left (on your right) */
type Gaze = 'mid' | 'up' | 'down' | 'left' | 'right';
const GAZE: Record<Gaze, P2> = { mid: [0, 0], up: [0, -20], down: [0, 17], left: [-34, 0], right: [34, 0] };
function Pair({ gaze, base, bad, move, title }: { gaze: Gaze; base: FrontLook; bad: FrontLook; move: (g: Gaze) => number; title: string }) {
  const [x, y] = GAZE[gaze]; const m = move(gaze);
  return (
    <div className="grid grid-cols-2 gap-2">
      <figure><EyeFront look={{ ...base, gx: x, gy: y }} title={`${title}: healthy right eye`} /><figcaption className="mt-1 text-center text-xs text-muted-foreground">right eye, healthy</figcaption></figure>
      <figure><EyeFront look={{ ...base, ...bad, flip: true, gx: -x * m, gy: y * m }} title={`${title}: affected left eye`} /><figcaption className="mt-1 text-center text-xs text-muted-foreground">left eye, affected</figcaption></figure>
    </div>
  );
}
function GazeBar({ gaze, set }: { gaze: Gaze; set: (g: Gaze) => void }) {
  return <Segmented label="Ask the patient to look (your side)" value={gaze} onChange={set} options={[{ v: 'left', l: 'Left' }, { v: 'up', l: 'Up' }, { v: 'mid', l: 'Ahead' }, { v: 'down', l: 'Down' }, { v: 'right', l: 'Right' }]} />;
}

/* ── one orbit cut across, seen from above; the front of the face is at the top, the nose on the left */
interface OrbitLook { push?: number; blood?: number; lids?: number; fat?: number; wallPus?: number; pus?: number; vein?: boolean; cut?: Release; ruptured?: boolean }
function OrbitSection({ push = 0, blood = 0, lids = 0, fat = 0, wallPus = 0, pus = 0, vein = false, cut = 'none', ruptured = false, title }: OrbitLook & { title: string }) {
  const u = clampEy(push, 0, 1); const cy = 100 - 24 * u; const slack = 20 * (1 - u); const bl = clampEy(blood, 0, 1); const free = cut !== 'none';
  return (
    <svg viewBox="0 0 340 262" className="h-auto w-full" role="img" aria-label={title}>
      <title>{title}</title>
      <path d="M64,78 L86,74 L172,226 L160,234 L60,200Z" fill="hsl(200 25% 88%)" stroke="hsl(35 25% 55%)" strokeWidth={1.4} />
      {[[72, 96, 11], [84, 118, 12], [74, 142, 11], [98, 146, 11], [86, 168, 11], [112, 172, 10], [76, 190, 10], [104, 196, 10], [128, 198, 9]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={wallPus > 0 || pus > 0 || fat > 0 ? 'hsl(62 40% 70%)' : 'hsl(205 40% 95%)'} stroke="hsl(35 25% 60%)" strokeWidth={1.2} />)}
      <path d="M86,74 L172,226 H190 L268,100 L230,58 Q170,26 118,48Z" fill={fat > 0 ? `hsl(${f1(48 - 34 * fat)} 75% ${f1(80 - 8 * fat)}%)` : 'hsl(48 75% 82%)'} />
      <path d="M268,100 L190,226 H204 L286,108Z" fill="hsl(38 25% 74%)" stroke="hsl(35 25% 50%)" strokeWidth={1.2} />
      <path d="M86,74 L172,226" stroke="hsl(35 30% 48%)" strokeWidth={2.6} />
      <ellipse cx={181} cy={240} rx={28} ry={14} fill={vein ? RED : 'hsl(215 45% 70%)'} stroke="hsl(215 40% 45%)" strokeWidth={1.2} />
      {bl > 0 && <path d={blobPath(172, 162, 14 + 34 * bl, 5, 0.22)} fill="hsl(355 75% 34%)" opacity={0.9} />}
      <path d={`M${f1(134 - 2 * u)},${f1(cy + 12)} Q${f1(120 + 14 * wallPus)},150 174,222`} fill="none" stroke="hsl(4 55% 52%)" strokeWidth={9} strokeLinecap="round" />
      <path d={`M206,${f1(cy + 12)} Q222,150 188,222`} fill="none" stroke="hsl(4 55% 52%)" strokeWidth={9} strokeLinecap="round" />
      <path d={`M171,${f1(cy + 38)} C${f1(171 + slack)},${f1(cy + 62)} ${f1(171 - slack)},${f1(cy + 88)} 181,226`} fill="none" stroke="hsl(45 70% 58%)" strokeWidth={11} strokeLinecap="round" /><path d={`M171,${f1(cy + 38)} C${f1(171 + slack)},${f1(cy + 62)} ${f1(171 - slack)},${f1(cy + 88)} 181,226`} fill="none" stroke="hsl(45 80% 78%)" strokeWidth={4.5} strokeLinecap="round" />
      {wallPus > 0 && <path d={`M96,92 Q${f1(112 + 34 * wallPus)},${f1(116 + 6 * wallPus)} 142,172Z`} fill="hsl(62 65% 60%)" stroke="hsl(40 60% 38%)" strokeWidth={1.4} />}
      {pus > 0 && <path d={blobPath(150, 158, 20, 9, 0.3)} fill="hsl(62 65% 60%)" stroke="hsl(40 60% 38%)" strokeWidth={1.4} />}
      <g>
        <path d={`M150,${f1(cy - 34)} Q170,${f1(cy - 58)} 190,${f1(cy - 34)}`} fill="hsl(200 80% 88%)" stroke="hsl(205 40% 45%)" strokeWidth={1.6} />
        <path d={ruptured ? `M134,${f1(cy)} a37,38 0 0 1 72,-6 l-12,8 l14,6 a37,34 0 0 1 -74,-8Z` : `M133,${f1(cy)} a37,${f1(38 - 5 * bl * u)} 0 1 1 74,0 a37,${f1(38 - 7 * bl)} 0 1 1 -74,0Z`} fill="hsl(200 45% 92%)" stroke="hsl(205 30% 38%)" strokeWidth={2.4} />
        <ellipse cx={170} cy={f1(cy - 24)} rx={15} ry={7} fill="hsl(48 70% 80%)" stroke="hsl(45 45% 50%)" strokeWidth={1} /><path d={`M144,${f1(cy - 28)} H157 M183,${f1(cy - 28)} H196`} stroke="hsl(25 50% 30%)" strokeWidth={3.4} />
      </g>
      <path d={`M86,74 Q100,${f1(58 - 14 * u)} 128,${f1(cy - 48 - 4 * lids)} Q152,${f1(cy - 66 - 10 * lids)} 168,${f1(cy - 63 - 9 * lids)}`} fill="none" stroke={lids > 0 ? 'hsl(355 60% 58%)' : 'hsl(20 45% 60%)'} strokeWidth={8 + 11 * lids} strokeLinecap="round" />
      <path d={`M174,${f1(cy - 63 - 9 * lids)} Q196,${f1(cy - 64 - 8 * lids)} ${free ? '222,30' : `232,${f1(66 - 8 * u)}`}`} fill="none" stroke={lids > 0 ? 'hsl(355 60% 58%)' : 'hsl(20 45% 60%)'} strokeWidth={8 + 11 * lids} strokeLinecap="round" />
      {!free && <path d={`M234,${f1(68 - 8 * u)} L266,98`} stroke={u > 0.55 ? RED : 'hsl(265 40% 55%)'} strokeWidth={5} strokeLinecap="round" />}
      {free && <g stroke="hsl(265 40% 55%)" strokeWidth={5} strokeLinecap="round"><path d="M228,38 l8,6" /><path d="M258,88 l8,10" /></g>}
      <g fontSize={10.5} fill="currentColor" className="text-muted-foreground">
        <text x={4} y={14}>front of the face</text><text x={4} y={64}>nose side</text><text x={30} y={222}>sinus</text>
        <text x={334} y={64} textAnchor="end">{free ? 'lid cord cut' : 'lid cord'}</text><path d="M286,68 L258,80" stroke="currentColor" strokeWidth={0.8} />
        <text x={334} y={158} textAnchor="end">bone</text><text x={334} y={186} textAnchor="end">optic nerve</text><path d="M276,182 L184,196" stroke="currentColor" strokeWidth={0.8} /><text x={334} y={246} textAnchor="end">vein pool behind</text><path d="M250,243 L212,241" stroke="currentColor" strokeWidth={0.8} />
      </g>
    </svg>
  );
}

/* ═════════════ 1. the eye desk ═════════════ */
const RED_NAME: Record<RedDx, string> = { viral: 'Viral conjunctivitis', bacterial: 'Bacterial conjunctivitis', allergic: 'Allergic conjunctivitis', keratitis: 'Corneal ulcer', iritis: 'Iritis (anterior uveitis)', angle: 'Acute angle closure', scleritis: 'Scleritis', zoster: 'Zoster of the eye', newborn: 'Gonococcal eye, newborn' };
const RED_WHY: Record<RedDx, { why: string; act: string[]; src: string[] }> = {
  viral: { why: 'Watery, gritty, both eyes one after the other, with sharp vision, a clear cornea and a normal pupil. All vital signs of the eye are normal.', act: ['Artificial tears, cold cloths, antihistamine drops for itch', 'Wash hands, own towel, no contact lenses until clear', 'Back if pain, light hurts or vision drops'], src: ['ey-aafpconj'] },
  bacterial: { why: 'Thick discharge that glues the lids shut, in a child, with normal vision and a clear cornea. No single sign proves a germ.', act: ['Antibiotic drops raise the cure rate by 26% over placebo, so they are fair, not urgent', 'Trimethoprim-polymyxin B: 1 drop every 3 hours, at most 6 a day, 7 to 10 days, from 2 months of age', 'A script to fill later if no better halves antibiotic use'], src: ['ey-aafpconj', 'ey-polytrim'] },
  allergic: { why: 'Itch in both eyes, swollen clear membrane, puffy lids and a season. Nothing hurts and vision is sharp.', act: ['Antihistamine drops that also calm mast cells', 'Cold cloths; stop the rubbing'], src: ['ey-aafpconj'] },
  keratitis: { why: 'A white spot that takes up stain, low vision and pain in a lens wearer. A pale level of pus sits at the bottom of the chamber.', act: ['Lens out, and keep the lens and case for culture', 'Eye doctor now: scrape and culture if over 2 mm, deep or near the center of sight', 'Fluoroquinolone drops every hour around the clock; seen again every day'], src: ['ey-ulcer'] },
  iritis: { why: 'Redness rings the cornea, the pupil is smaller by 1 mm or more, and light hurts as the pupil narrows, even light shone in the other eye.', act: ['Eye doctor within a day for the slit lamp, steroid drops and a pupil-widening drop', 'Do not start steroid drops yourself before herpes and an ulcer are ruled out'], src: ['ey-aafpconj', 'ey-aafppain'] },
  angle: { why: 'Foggy cornea, a mid-wide pupil that does not move, and a hard eye far above 21 mmHg. Vomiting and headache can hide the eye.', act: ['Timolol, brimonidine and acetazolamide now, eye doctor now', 'Laser hole in the iris when the cornea clears'], src: ['ey-msdangle', 'ey-aaoangle'] },
  scleritis: { why: 'Deep boring pain that wakes the patient, a violet-red patch, sore to touch, in someone with rheumatoid disease.', act: ['Eye doctor within a day', 'Look for the body-wide disease behind it'], src: ['ey-aafppain'] },
  zoster: { why: 'Blisters stop at the midline and one sits on the nose tip, supplied by the same nerve branch as the eye. That sign triples the risk of eye disease.', act: ['Valacyclovir 1 g three times a day for 7 days (adult)', 'Eye doctor the same day or the next: half have eye involvement'], src: ['ey-msdzoster', 'ey-wikizoster', 'ey-valtrex'] },
  newborn: { why: 'Flooding pus with tight lids on day 2 to 5 of life is gonococcus until proved otherwise. It can pierce the cornea.', act: ['Culture and Gram stain, admit', 'Ceftriaxone 25 to 50 mg/kg once, IV or IM, 250 mg at most', 'Treat mother and partners; test for chlamydia'], src: ['ey-cdcgon'] },
};
const WHERE: { v: Where; l: string }[] = [{ v: 'now', l: 'Eye doctor now' }, { v: 'day', l: 'Eye doctor within a day' }, { v: 'home', l: 'Home with advice' }];
type Test = 'va' | 'pupil' | 'iop' | 'pain' | 'stain';
function redLook(e: ReturnType<typeof redEye>, blue: boolean): FrontLook {
  const base: FrontLook = { tone: e.tone, iris: e.iris, pupil: e.pupilR, seed: e.seed, blue }; const [sx, sy] = stainAt(e.seed);
  switch (e.dx) {
    case 'viral': return { ...base, red: 'diffuse', redK: 0.7, water: true, puff: 0.15 };
    case 'bacterial': return { ...base, red: 'diffuse', redK: 0.8, pus: true, puff: 0.2 };
    case 'allergic': return { ...base, red: 'diffuse', redK: 0.3, chemosis: 1, water: true, puff: 0.35 };
    case 'keratitis': return { ...base, red: 'ring', redK: 1, white: { x: sx, y: sy, r: 10 }, level: { kind: 'pus', f: 0.16 }, stain: 'ulcer', puff: 0.2 };
    case 'iritis': return { ...base, red: 'ring', redK: 1, shape: 'small-odd' };
    case 'angle': return { ...base, red: 'ring', redK: 1, haze: 0.62, shape: 'oval' };
    case 'scleritis': return { ...base, red: 'sector', redK: 1 };
    case 'zoster': return { ...base, red: 'ring', redK: 0.4, spots: true, stain: 'dendrite', puff: 0.35 };
    default: return { ...base, red: 'diffuse', redK: 1, pus: true, puff: 1.05 };
  }
}
function EyeDesk() {
  const q = useQuiz<RedDx>(1); const [seen, setSeen] = useState<Test[]>(['va']); const [blue, setBlue] = useState(false); const [place, setPlace] = useState<Where | null>(null); const [placed, setPlaced] = useState({ n: 0, ok: 0 }); const [nkg, setNkg] = useState(3.2); const bd = babyDrugs(nkg);
  const e = useMemo(() => redEye(q.seed), [q.seed]); const w = RED_WHY[e.dx]; const right = RED_WHERE[e.dx]; const done = q.guess !== null && place !== null;
  const look = (k: Test) => { setSeen((s) => (s.includes(k) ? s : [...s, k])); if (k === 'stain') setBlue(true); };
  const next = () => { q.next(); setSeen(['va']); setBlue(false); setPlace(null); };
  const rows: [Test, string, string][] = [['va', 'Vision', e.va], ['pupil', 'Pupil', e.pupil], ['iop', 'Pressure', e.iop === null ? 'Not measured in this child' : `${e.iop} mmHg`], ['pain', 'Pain and light', `${e.pain}. Light: ${e.light.toLowerCase()}`], ['stain', 'Blue light and stain', e.stain]];
  return (
    <Frame id="eye-desk" title="The eye desk" sub="A new red eye every time. Look, test, name it, then decide where the patient goes." src={['ey-aafpconj', 'ey-aafppain', 'ey-msdangle', 'ey-cdcgon']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <EyeFront look={redLook(e, blue)} title={q.guess ? `Red eye: ${RED_NAME[e.dx]}` : 'A red eye to name'} />
          <div className="mt-2 flex flex-wrap items-center gap-2"><Segmented value={blue ? 'b' : 'w'} onChange={(v) => { setBlue(v === 'b'); if (v === 'b') look('stain'); }} options={[{ v: 'w', l: 'White light' }, { v: 'b', l: 'Blue light + stain' }]} /></div>
          <p className="mt-2 text-sm"><b>{e.who}.</b> {e.story}{e.both ? ' Both eyes are involved.' : ''}</p>
        </div>
        <div className="space-y-3">
          <div className="grid gap-1.5">
            {rows.map(([k, l, v]) => seen.includes(k)
              ? <div key={k} className="flex justify-between gap-3 rounded-lg bg-muted/60 px-3 py-1.5 text-sm"><span className="shrink-0 text-muted-foreground">{l}</span><span className="text-right font-medium">{v}</span></div>
              : <button key={k} type="button" onClick={() => look(k)} className="rounded-lg border border-dashed px-3 py-1.5 text-left text-sm transition hover:border-primary hover:bg-primary/5">Test: {l.toLowerCase()}</button>)}
          </div>
          <Guess q={q} right={e.dx} ask="What is it?" options={(Object.keys(RED_NAME) as RedDx[]).map((v) => ({ v, l: RED_NAME[v] }))} />
          {q.guess && <div><div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">Where does this patient go?</span><span className="text-xs text-muted-foreground">{placed.ok} of {placed.n} placed right</span></div><div className="flex flex-wrap gap-1.5">{WHERE.map((o) => <Chip key={o.v} on={place === o.v} disabled={!!place} tone={place ? (o.v === right ? 'right' : o.v === place ? 'wrong' : undefined) : undefined} onClick={() => { setPlace(o.v); setPlaced((p) => ({ n: p.n + 1, ok: p.ok + (o.v === right ? 1 : 0) })); }}>{o.l}</Chip>)}</div></div>}
        </div>
      </div>
      {done && <div className="mt-3 space-y-3"><Verdict tone={right === 'now' ? 'stop' : right === 'day' ? 'warn' : 'ok'} title={`${RED_NAME[e.dx]}: ${WHERE.find((x) => x.v === right)?.l.toLowerCase()}`}><p className="mb-1.5">{w.why}</p><Bullets items={w.act} /><Cite ids={w.src} className="mt-2" /></Verdict>{e.dx === 'newborn' && <div className="grid gap-3 rounded-xl border p-3 text-sm sm:grid-cols-2"><Slider label="Baby’s weight" value={nkg} min={1.5} max={5} step={0.1} unit=" kg" onChange={setNkg} /><div><b>Ceftriaxone once:</b> {bd.ceftriaxone[0]} to {bd.ceftriaxone[1]} mg.<br /><b>If chlamydia (day 5 to 12):</b> erythromycin {bd.erythroPerDose} mg by mouth, 4 times a day, 14 days.<br /><b>If herpes blisters:</b> acyclovir {bd.acyclovir} mg IV every 8 hours.</div></div>}<NextBtn onClick={next}>Next eye</NextBtn></div>}
    </Frame>
  );
}

/* ═════════════ 2. angle closure ═════════════ */
const ANGLE_DRUG: Record<AngleDrug, { l: string; dose: string; how: string }> = {
  timolol: { l: 'Timolol', dose: '0.5%, 1 drop, again after 30 min', how: 'Less fluid made. Works from about 20 minutes. Not in asthma or heart block.' },
  brimonidine: { l: 'Brimonidine', dose: '0.15 or 0.2%, 1 drop, again after 15 min', how: 'Less fluid made. Not in infants.' },
  acetazolamide: { l: 'Acetazolamide', dose: '500 mg by mouth, or IV if vomiting; then 250 mg every 6 h', how: 'Less fluid made. Works from about 90 minutes, peak at 2 to 3 hours.' },
  pilocarpine: { l: 'Pilocarpine', dose: '2 to 4%, 1 drop, again after 15 min', how: 'Narrows the pupil and pulls the iris off the drain. The starved pupil muscle cannot answer above 40 to 50 mmHg.' },
  laser: { l: 'Laser hole', dose: 'by the eye doctor, once the cornea is clear', how: 'Fluid bypasses the pupil, the iris falls back and the drain opens. The cure.' },
};
function AngleClosure() {
  const [tab, setTab] = useState<'shut' | 'treat'>('shut'); const [pupil, setPupil] = useState(14); const [p0, setP0] = useState(62); const [log, setLog] = useState<AngleLog>({}); const [sickle, setSickle] = useState(false); const [kg, setKg] = useState(20);
  const c = useClock({ rate: 8, max: 240 }); const anim = useClock({ rate: 1, start: true });
  const t = Math.round(c.t); const p = anglePressure(p0, log, t); const haze = corneaHaze(p); const lasered = log.laser !== undefined; const pilo = log.pilocarpine !== undefined && p < 38;
  const bowQuiet = clampEy(1 - Math.abs(pupil - 25) / 14, 0.32, 1); const blocked = bowQuiet > 0.72;
  const curve = useMemo(() => Array.from({ length: 121 }, (_, i) => [i * 2, anglePressure(p0, log, i * 2)] as P2), [p0, log]);
  const give = (d: AngleDrug) => setLog((l) => (l[d] !== undefined ? l : { ...l, [d]: t })); const reset = () => { setLog({}); c.reset(); }; const acz = aczChild(kg);
  return (
    <Frame id="angle-closure" title="Acute angle closure: shut the drain, then open it" sub="Dim the room and watch the iris bow forward. Then treat against the clock." src={['ey-msdangle', 'ey-aaoangle', 'ey-ppp', 'ey-acz']}>
      <Segmented value={tab} onChange={setTab} options={[{ v: 'shut', l: 'How it shuts' }, { v: 'treat', l: 'Treat it' }]} />
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <FrontSection bow={tab === 'shut' ? bowQuiet : lasered ? 0.08 : pilo ? 0.58 : 0.92} pupil={tab === 'shut' ? pupil : pilo || lasered ? 15 : 25} haze={tab === 'shut' ? (blocked ? 0.35 : 0) : haze} hole={tab === 'treat' && lasered} flow t={anim.t} />
        {tab === 'shut' ? (
          <div className="space-y-3">
            <Slider label="Pupil in a small, long-sighted eye" value={pupil} min={10} max={38} unit="" onChange={setPupil} hint="10 = bright room, 38 = wide drops" />
            <Verdict tone={blocked ? 'stop' : 'ok'} title={blocked ? 'Mid-wide pupil: block' : pupil < 25 ? 'Bright light: fluid slips through the pupil' : 'Fully wide: the iris edge lifts off the lens'}>{blocked ? 'The iris edge sits tight on the lens. Fluid collects behind it, the iris bows forward and lies on the drain. Pressure climbs within hours, usually to 40 to 80 mmHg.' : pupil < 25 ? 'The space is narrow but open. This eye is quiet until the pupil stops half-way.' : 'The block often comes as the pupil passes back through half-way, so a wide pupil in a narrow eye is not safe either.'}</Verdict>
            <Bullets items={['Who: older, long-sighted, female, Asian descent, family history', 'Triggers: a dark room, widening drops, antihistamines and other anticholinergics, decongestant pills', 'Seen: hazy cornea, red ring, fixed oval pupil, halos, headache, vomiting']} />
            <Button variant="soft" onClick={() => anim.setRunning(!anim.running)}>{anim.running ? <><Pause className="h-4 w-4" /> Stop the flow</> : <><Play className="h-4 w-4" /> Run the flow</>}</Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2"><Stat label="Minutes" value={t} /><Stat label="Pressure" value={`${Math.round(p)}`} tone={p > 40 ? RED : p > 21 ? AMBER : GREEN} /><Stat label="Cornea" value={haze > 0.45 ? 'foggy' : haze > 0.1 ? 'clearing' : 'clear'} /></div>
            <div className="flex flex-wrap gap-2"><Button variant="soft" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Run the clock</>}</Button><Button variant="outline" onClick={() => c.setT(Math.min(240, c.t + 30))}>+30 min</Button><Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" /> Reset</Button></div>
            <div className="grid gap-1.5">{(Object.keys(ANGLE_DRUG) as AngleDrug[]).map((d) => { const given = log[d]; const no = d === 'laser' && !laserReady(p); const risk = d === 'acetazolamide' && sickle; return (
              <button key={d} type="button" disabled={given !== undefined || no || risk} onClick={() => give(d)} className={cn('rounded-xl border px-3 py-1.5 text-left text-sm transition', given !== undefined ? 'border-emerald-500/60 bg-emerald-500/10' : no || risk ? 'opacity-60' : 'hover:border-primary hover:bg-primary/5')}>
                <span className="font-semibold">{ANGLE_DRUG[d].l}</span> <span className="text-muted-foreground">{given !== undefined ? `given at ${given} min` : no ? 'cornea still too foggy' : risk ? 'avoid in sickle cell disease' : ANGLE_DRUG[d].dose}</span>
                {given !== undefined && <span className="block text-xs text-muted-foreground">{ANGLE_DRUG[d].dose}. {ANGLE_DRUG[d].how}{d === 'pilocarpine' && p > 42 ? ' Too high now: no effect yet.' : ''}</span>}
              </button>); })}</div>
          </div>
        )}
      </div>
      {tab === 'treat' && (
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <Plot x={[0, 240]} y={[0, 80]} xTicks={[0, 60, 120, 180, 240]} yTicks={[0, 21, 40, 60, 80]} xLabel="minutes" yLabel="pressure, mmHg" title="Eye pressure after treatment, teaching model">{(sx, sy) => <g><rect x={sx(0)} y={sy(21)} width={sx(240) - sx(0)} height={sy(8) - sy(21)} fill={GREEN} opacity={0.16} /><path d={pathOf(curve, sx, sy)} fill="none" stroke={VIOLET} strokeOpacity={0.35} strokeWidth={2} strokeDasharray="4 3" /><path d={pathOf(curve.filter((q) => q[0] <= t).concat([[t, p]]), sx, sy)} fill="none" stroke={VIOLET} strokeWidth={3} /><circle cx={sx(t)} cy={sy(p)} r={5} fill={VIOLET} />{(Object.keys(log) as AngleDrug[]).map((d, i) => <g key={d}><line x1={sx(log[d] ?? 0)} x2={sx(log[d] ?? 0)} y1={sy(78 - i * 7)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.35} /><text x={sx(log[d] ?? 0) + 3} y={sy(76 - i * 7)} fontSize={10} fill="currentColor">{ANGLE_DRUG[d].l}</text></g>)}</g>}</Plot>
          <div className="space-y-3">
            <Verdict tone={lasered ? 'ok' : p > 40 ? 'stop' : p > 21 ? 'warn' : 'info'} title={lasered ? 'Drain open. Now the other eye.' : Object.keys(log).length === 0 ? 'Each hour at this pressure costs optic nerve' : p > 40 ? 'Still above 40: call the eye doctor again' : 'Pressure is falling: book the laser'}>{lasered ? 'The fellow eye has the same narrow angle. One manual puts its risk of an attack at 80% without naming a period, so it gets a laser hole too.' : 'Give timolol, brimonidine and acetazolamide together, lay the patient flat, treat pain and vomiting. Recheck the pressure before pilocarpine.'}</Verdict>
            <Slider label="Pressure at the start" value={p0} min={42} max={80} unit=" mmHg" onChange={setP0} />
            <Toggle label="Sickle cell disease or trait" on={sickle} onChange={(v) => { setSickle(v); if (v) setLog((l) => { const n = { ...l }; delete n.acetazolamide; return n; }); }} hint="Acetazolamide makes the front chamber acid and cells sickle there" />
            <Slider label="A child with high eye pressure: weight" value={kg} min={5} max={60} unit=" kg" onChange={setKg} />
            <p className="text-sm">Acetazolamide IV 5 to 10 mg/kg every 6 hours: <b>{acz[0] === acz[1] ? `${acz[0]} mg` : `${acz[0]} to ${acz[1]} mg`}</b> a dose. The source prints no child maximum; this tool stops at the adult 500 mg.</p>
          </div>
        </div>
      )}
      <p className="mt-3 text-xs text-muted-foreground">Onset times are published. The size of each fall is a teaching model.</p>
    </Frame>
  );
}

/* ═════════════ 3. in front of or behind the septum ═════════════ */
const STAGE = ['In front of the septum: lids only', 'Orbital cellulitis: the fat behind the septum is infected', 'Abscess between sinus wall and its lining', 'Abscess inside the orbit', 'Clot and infection in the cavernous sinus'];
function PreseptalOrbital() {
  const [seed, setSeed] = useState(1); const [gaze, setGaze] = useState<Gaze>('mid'); const [call, setCall] = useState<'ct' | 'wait' | 'none' | null>(null); const [score, setScore] = useState({ n: 0, ok: 0 }); const [shown, setShown] = useState<number | null>(null); const [kg, setKg] = useState<number | null>(null);
  const k = useMemo(() => lidKid(seed), [seed]); const right = k.ct === 'now' ? 'ct' : k.ct; const stage = shown ?? k.stage; const w = kg ?? k.kg; const d = lidDrugs(w); const orb = stage > 1;
  const pick = (v: 'ct' | 'wait' | 'none') => { if (call) return; setCall(v); setScore((s) => ({ n: s.n + 1, ok: s.ok + (v === right ? 1 : 0) })); };
  const next = () => { setSeed((s) => s + 1); setCall(null); setShown(null); setKg(null); setGaze('mid'); };
  return (
    <Frame id="preseptal-orbital" title="Swollen lid: in front of or behind the septum?" sub="Lift the lid and move the eyes. The scan opens after your answer." src={['ey-cps', 'ey-vumc']}>
      <p className="mb-2 text-sm"><b>{k.age}-year-old {k.sex}, {k.kg} kg.</b> {k.story} You hold the lid open.</p>
      <Pair gaze={gaze} title="Looking around" base={{ tone: k.tone, iris: 26, seed: seed + 2, pupil: 14 }} bad={{ puff: k.dx === 'preseptal' ? 0.72 : 0.62, red: k.dx === 'orbital' ? 'diffuse' : 'none', redK: 0.6, chemosis: k.dx === 'orbital' ? 1 : 0, bulge: k.proptosis / 3 }} move={() => k.move} />
      <div className="mt-2"><GazeBar gaze={gaze} set={setGaze} /></div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Temperature" value={`${k.fever.toFixed(1)} °C`} tone={k.fever >= 38 ? RED : undefined} /><Stat label="Vision, bad eye" value={k.va} tone={k.rapd ? RED : undefined} /><Stat label="Pain on moving" value={k.painMove ? 'yes' : 'no'} tone={k.painMove ? RED : undefined} /><Stat label="Swinging light" value={k.rapd ? 'pupil widens' : 'normal'} tone={k.rapd ? RED : undefined} /></div>
      <div className="mt-3"><div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">CT of the orbits?</span><span className="text-xs text-muted-foreground" aria-live="polite">{score.ok} of {score.n} right</span></div>
        <div className="flex flex-wrap gap-1.5">{([['none', 'No CT: preseptal, tablets'], ['wait', 'IV drugs, CT if no better in 24 to 36 h'], ['ct', 'CT now, IV drugs now']] as const).map(([v, l]) => <Chip key={v} on={call === v} disabled={!!call} tone={call ? (v === right ? 'right' : v === call ? 'wrong' : undefined) : undefined} onClick={() => pick(v)}>{l}</Chip>)}</div></div>
      {call && (
        <div className="mt-3 space-y-3">
          <Verdict tone={k.ct === 'now' ? 'stop' : k.ct === 'wait' ? 'warn' : 'ok'} title={k.ct === 'now' ? 'Optic nerve in danger: scan now' : k.ct === 'wait' ? 'Orbital cellulitis without a danger sign' : 'Preseptal: the eye itself is well'}>{k.ct === 'now' ? 'The eye bulges, hardly moves, sees poorly and the pupil widens to light. Pus is pressing on the nerve. Call eye surgery and ENT while the scan is arranged.' : k.ct === 'wait' ? 'Moving hurts and falls short, but vision and pupil are normal. Admit, IV drugs, eye checks around the clock. Canadian guidance accepts waiting 24 to 36 hours with the scan if no risk factor is there; many US teams scan at the door.' : 'Full painless movement, no bulge, sharp vision. Fever does not separate the two. Recheck within a day or two and return at once if moving the eye hurts.'}</Verdict>
          <div className="grid gap-4 lg:grid-cols-2">
            <div><OrbitSection title={`Orbit from above: ${STAGE[stage - 1]}`} push={[0, 0.3, 0.6, 0.75, 0.6][stage - 1]} lids={stage === 1 ? 1 : 0.7} fat={orb ? 0.8 : 0} wallPus={stage === 3 ? 1 : 0} pus={stage === 4 ? 1 : 0} vein={stage === 5} /><Slider label="Move the infection back, stage" value={stage} min={1} max={5} onChange={setShown} hint={STAGE[stage - 1]} /></div>
            <div className="space-y-2 text-sm">
              <Slider label="Weight" value={w} min={5} max={70} unit=" kg" onChange={setKg} />
              {orb ? <div className="rounded-xl bg-muted/60 p-3"><b>IV, first line:</b> ampicillin-sulbactam {d.ampsulb} mg of ampicillin (75 mg/kg, 2 g at most) every 6 hours, 10 to 14 days in all; 2 to 3 weeks with an abscess.{stage === 5 && <span className="mt-1.5 block"><b>Spread to the head:</b> vancomycin, plus ceftriaxone {d.ceftriaxone} mg (50 mg/kg, 2 g) every 12 hours, plus metronidazole {d.metronidazole} mg (10 mg/kg, 500 mg) every 8 hours.</span>}{stage >= 3 && stage < 5 && <span className="mt-1.5 block"><b>Surgeon:</b> vision at risk or an abscess over 1 cm. Most small collections under the lining settle on drugs.</span>}</div>
                : <div className="rounded-xl bg-muted/60 p-3"><b>By mouth, 5 to 7 days.</b><span className="mt-1 block">Bite or scratch: cephalexin {d.cephalexin} mg (20 mg/kg, 1 g at most) every 8 hours.</span><span className="mt-1 block">No wound, runny nose: amoxicillin-clavulanate {d.amoxclav} mg of amoxicillin (45 mg/kg, 2 g at most) every 12 hours.</span></div>}
              <p className="text-xs text-muted-foreground">Doses from the Vanderbilt children’s hospital guideline, July 2026. Local resistance decides on MRSA cover.</p>
            </div>
          </div>
          <NextBtn onClick={next}>Next child</NextBtn>
        </div>
      )}
    </Frame>
  );
}

/* ═════════════ 4. through their eyes ═════════════ */
type Spot = 'front' | 'gel' | 'retina' | 'nerve' | 'chiasm' | 'cortex' | 'none';
interface FieldInfo { name: string; both: boolean; pace: string; pain: string; pupil: string; spot: Spot; why: string; act: string; when: Where; src: string[] }
const FIELD: Record<Field, FieldInfo> = {
  curtain: { name: 'Retinal detachment', both: false, pace: 'Spreading over hours, flashes first', pain: 'None', pupil: 'RAPD if large', spot: 'retina', why: 'Fluid passes through a tear and lifts the retina. The lens turns the picture over, so a tear above and outside darkens the field below and inside.', act: 'Ultrasound at the bedside, eye surgeon today. If the center still sees, surgery can save it.', when: 'now', src: ['ey-cmaj', 'ey-pocus'] },
  central: { name: 'Optic neuritis', both: false, pace: 'Over days', pain: 'Yes, when the eye moves', pupil: 'RAPD', spot: 'nerve', why: 'The nerve is inflamed. The center goes first and red looks washed out, more than the letter chart suggests. In two of three the disc looks normal, since the trouble is behind the eye.', act: 'MRI of brain and orbits with contrast; neurology or eye doctor for high-dose steroid. Low-dose prednisone alone does not help vision.', when: 'day', src: ['ey-msdon'] },
  black: { name: 'Central retinal artery block', both: false, pace: 'In seconds', pain: 'None', pupil: 'RAPD', spot: 'retina', why: 'The inner retina lost its blood supply. A small island can survive to the side when an extra artery feeds it.', act: 'This is a stroke: stroke call, brain and vessel scans, ECG, glucose. Age 50 or over: ESR, CRP and platelets for giant cell arteritis.', when: 'now', src: ['ey-aha'] },
  hemi: { name: 'Stroke of the visual cortex', both: true, pace: 'In seconds', pain: 'None', pupil: 'Normal', spot: 'cortex', why: 'The same half is gone in both eyes, so the lesion is behind the crossing. Patients say “my left eye is bad”. Cover each eye in turn to prove both are affected.', act: 'Stroke call now.', when: 'now', src: ['ey-fields'] },
  floaters: { name: 'Vitreous detachment', both: false, pace: 'Suddenly: specks, a ring, flashes to the side', pain: 'None', pupil: 'Normal', spot: 'gel', why: 'The aging gel shrinks and pulls off the retina. The tug makes flashes. About 14% have a tear at that moment.', act: 'Field loss: same day. Vision down, blood or pigment: within 24 hours. Neither: within a week, and again at 6 weeks.', when: 'day', src: ['ey-cmaj'] },
  bleed: { name: 'Vitreous hemorrhage', both: false, pace: 'Minutes to hours: smoke, cobwebs, then fog', pain: 'None', pupil: 'Normal unless the retina is off', spot: 'gel', why: 'Blood in the gel throws moving shadows. Diabetes and a torn retina are the causes to find. The view is blocked, so look with ultrasound.', act: 'Ultrasound for a detachment behind the blood; eye doctor within 24 hours, now if the retina is off.', when: 'day', src: ['ey-cmaj', 'ey-pocus'] },
  altitude: { name: 'Ischemic optic nerve (think giant cell arteritis)', both: false, pace: 'Suddenly, often on waking', pain: 'Ask for headache, sore scalp, jaw pain', pupil: 'RAPD', spot: 'nerve', why: 'Upper and lower halves of the disc have their own supply, so half the field goes, cut along a horizontal line.', act: 'Age 50 or over: ESR and CRP. With suspicion of giant cell arteritis, methylprednisolone 500 to 1,000 mg IV today, biopsy later. The other eye is at stake.', when: 'now', src: ['ey-gca', 'ey-fields'] },
  bitemporal: { name: 'Pressure on the chiasm', both: true, pace: 'Months; sudden with bleeding into a pituitary tumor', pain: 'Thunderclap headache if it bleeds', pupil: 'Often normal', spot: 'chiasm', why: 'Crossing fibers serve the outer half of each field. A mass in the middle takes both outer halves. In a child, ask about growth and thirst.', act: 'MRI. Sudden headache or double vision: same hour, with steroid cover and surgery on call.', when: 'day', src: ['ey-fields'] },
  halos: { name: 'Acute angle closure', both: false, pace: 'Over hours, in the evening', pain: 'Severe, with vomiting', pupil: 'Mid-wide, fixed', spot: 'front', why: 'High pressure waterlogs the cornea. The fog scatters light into colored rings.', act: 'Pressure check, drops and acetazolamide now.', when: 'now', src: ['ey-msdangle'] },
  tunnel: { name: 'Tunnel that does not fit', both: true, pace: 'Sudden, after stress or a school exam', pain: 'None or odd', pupil: 'Normal, no RAPD', spot: 'none', why: 'A true field widens with distance, like a flashlight beam. A tube that is as wide at 2 meters as at 1 meter breaks optics and points to functional loss. Pupils and eye backs are normal.', act: 'Kind, plain talk: the eyes are healthy and sight will return. A real cause can sit beside it, so an eye doctor still looks. In a child ask about school, home and safety.', when: 'day', src: [] },
};
function Scene() {
  return (
    <g>
      <rect width={320} height={200} fill="hsl(205 75% 78%)" /><circle cx={262} cy={30} r={14} fill="hsl(46 95% 62%)" />
      <path d="M0,118 L46,74 L92,118Z" fill="hsl(12 60% 45%)" /><rect x={8} y={116} width={76} height={42} fill="hsl(38 60% 78%)" /><rect x={18} y={126} width={16} height={14} fill="hsl(205 60% 45%)" /><rect x={56} y={126} width={14} height={32} fill="hsl(25 45% 35%)" />
      <rect x={228} y={60} width={92} height={98} fill="hsl(215 18% 62%)" />{[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={236 + c * 21} y={68 + r * 26} width={13} height={16} fill={(r + c) % 3 ? 'hsl(48 85% 70%)' : 'hsl(215 25% 35%)'} />))}
      <rect y={156} width={320} height={44} fill="hsl(220 8% 38%)" /><path d="M0,178 H320" stroke="#fff" strokeWidth={3} strokeDasharray="22 14" />
      <rect x={122} y={70} width={5} height={88} fill="hsl(130 25% 28%)" /><circle cx={124} cy={58} r={30} fill="hsl(128 45% 38%)" />
      <rect x={157} y={84} width={5} height={74} fill="hsl(215 10% 45%)" /><path d="M150,56 h20 l13,13 v20 l-13,13 h-20 l-13,-13 v-20Z" fill="hsl(356 78% 46%)" stroke="#fff" strokeWidth={2.4} /><text x={160} y={84} textAnchor="middle" fontSize={13} fontWeight={800} fill="#fff">STOP</text>
      <rect x={205} y={42} width={4} height={116} fill="hsl(215 12% 30%)" /><circle cx={207} cy={38} r={8} fill="hsl(50 100% 80%)" stroke="hsl(215 12% 30%)" strokeWidth={1.5} />
      <path d="M22,176 q2,-16 18,-17 l10,-10 h30 l12,11 q16,1 16,16Z" fill="hsl(215 75% 48%)" /><path d="M52,151 h13 v9 h-22Z M69,151 h10 l9,9 h-19Z" fill="hsl(200 70% 88%)" /><circle cx={44} cy={177} r={8} fill="#161616" /><circle cx={90} cy={177} r={8} fill="#161616" />
      <path d="M246,168 q0,-10 12,-10 h12 l4,-7 l4,7 q5,3 2,9 l-3,8 h-4 v-5 h-14 v5 h-5 v-5 q-10,2 -12,-10 q4,6 4,8Z" fill="hsl(28 65% 42%)" />
    </g>
  );
}
function EyeView({ field, k, side, mirror, t }: { field: Field; k: number; side: 'R' | 'L'; mirror: boolean; t: number }) {
  const id = useId().replace(/:/g, ''); const F = FIELD[field]; const badSide = mirror ? 'L' : 'R'; const hit = F.both || side === badSide; const v = clampEy(k, 0.1, 1);
  const sway = Math.sin(t * 1.6) * 7; const night = 'hsl(225 25% 6%)';
  const over = () => {
    switch (field) {
      case 'curtain': { const x = 60 + 190 * v; return <path d={`M0,${f1(170 - 170 * v)} C${f1(x * 0.35)},${f1(150 - 120 * v)} ${f1(x * 0.6)},${f1(120 + 10 * Math.sin(t) - 40 * v)} ${f1(x * 0.8)},${f1(160 - 20 * v)} S${f1(x)},190 ${f1(x + 24)},200 H0Z`} fill={night} opacity={0.93} />; }
      case 'central': return <g><rect width={320} height={200} fill="hsl(40 8% 62%)" opacity={0.42 * v} /><ellipse cx={160} cy={98} rx={30 + 72 * v} ry={24 + 54 * v} fill={`url(#${id}g)`} /></g>;
      case 'black': return <g><rect width={320} height={200} fill={night} opacity={0.55 + 0.42 * v} />{v < 0.95 && <ellipse cx={272} cy={104} rx={30} ry={38} fill="hsl(205 40% 70%)" opacity={0.3 * (1 - v) + 0.12} />}</g>;
      case 'hemi': return <rect width={160 - 60 * (1 - v)} height={200} fill={night} opacity={0.95} />;
      case 'bitemporal': { const w = 150 * v; return side === 'R' ? <rect x={320 - w} width={w} height={200} fill={night} opacity={0.95} /> : <rect width={w} height={200} fill={night} opacity={0.95} />; }
      case 'altitude': return <path d={`M0,${f1(200 - 100 * v)} H320 V200 H0Z`} fill={night} opacity={0.95} />;
      case 'tunnel': return <path d={`M0,0H320V200H0Z M160,${f1(98 - (90 - 56 * v))} a${f1(90 - 56 * v)},${f1(90 - 56 * v)} 0 1 0 0.1,0Z`} fillRule="evenodd" fill={night} opacity={0.95} />;
      case 'floaters': return <g transform={`translate(${f1(sway)} ${f1(sway * 0.6)})`} fill="none" stroke="hsl(220 15% 14%)" strokeWidth={2.4} strokeLinecap="round" opacity={0.8}>{Array.from({ length: Math.round(5 + 15 * v) }, (_, i) => { const x = (i * 71 + 40) % 290 + 14, y = (i * 47 + 30) % 170 + 14; return i % 3 === 0 ? <path key={i} d={`M${x},${y} q10,-12 18,-2 t16,4`} /> : <circle key={i} cx={x} cy={y} r={1.6 + (i % 3)} fill="hsl(220 15% 14%)" />; })}<ellipse cx={176} cy={112} rx={22} ry={18} strokeWidth={3} opacity={0.65} /></g>;
      case 'bleed': return <g><rect width={320} height={200} fill="hsl(8 55% 22%)" opacity={0.25 + 0.5 * v} /><g transform={`translate(${f1(sway * 1.4)} ${f1(sway * 0.5)})`} fill="hsl(5 65% 12%)" opacity={0.75}>{Array.from({ length: Math.round(5 + 9 * v) }, (_, i) => <path key={i} d={blobPath((i * 83 + 30) % 300 + 10, (i * 59 + 20) % 180 + 10, 9 + (i % 4) * 8 * v, i + 3, 0.7)} />)}</g></g>;
      default: return <g><rect width={320} height={200} fill="hsl(200 20% 88%)" opacity={0.3 + 0.38 * v} />{[[207, 38, 1], [262, 30, 1.2]].map(([x, y, s]) => <g key={x} fill="none" strokeWidth={4.5} opacity={0.85}><circle cx={x} cy={y} r={20 * s} stroke="hsl(275 70% 65%)" /><circle cx={x} cy={y} r={25 * s} stroke="hsl(200 85% 60%)" /><circle cx={x} cy={y} r={30 * s} stroke="hsl(110 60% 55%)" /><circle cx={x} cy={y} r={35 * s} stroke="hsl(48 95% 58%)" /><circle cx={x} cy={y} r={40 * s} stroke="hsl(10 85% 58%)" /></g>)}</g>;
    }
  };
  const flash = field === 'floaters' && hit && Math.sin(t * 5) > 0.86;
  return (
    <figure>
      <svg viewBox="0 0 320 200" className="h-auto w-full rounded-xl" role="img" aria-label={`View of the ${side === 'R' ? 'right' : 'left'} eye`}>
        <title>{`View of the ${side === 'R' ? 'right' : 'left'} eye${hit ? ', part of it lost' : ', full'}`}</title>
        <defs><radialGradient id={`${id}g`}><stop offset="0.35" stopColor="hsl(230 8% 26%)" stopOpacity={0.96} /><stop offset="1" stopColor="hsl(230 8% 40%)" stopOpacity={0} /></radialGradient><clipPath id={`${id}c`}><rect width={320} height={200} rx={12} /></clipPath></defs>
        <g clipPath={`url(#${id}c)`}><Scene />{hit && <g transform={mirror && field !== 'bitemporal' && field !== 'halos' ? 'translate(320 0) scale(-1 1)' : undefined}>{over()}{flash && <path d="M296,30 Q316,100 296,170" fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" />}</g>}</g>
      </svg>
      <figcaption className="mt-1 text-center text-xs text-muted-foreground">{side === 'R' ? 'right eye open, left covered' : 'left eye open, right covered'}</figcaption>
    </figure>
  );
}
function Pathway({ spot, mirror }: { spot: Spot; mirror: boolean }) {
  const s = mirror ? -1 : 1; const X = (x: number) => 150 + s * (x - 150);
  const mark: Record<Spot, P2[]> = { front: [[214, 24]], gel: [[214, 44]], retina: [[220, 60]], nerve: [[196, 82]], chiasm: [[150, 112]], cortex: [[178, 208]], none: [] };
  return (
    <svg viewBox="0 0 300 250" className="mx-auto h-auto w-full max-w-[300px]" role="img" aria-label="Path of sight from above">
      <title>{'Path of sight from above, with the place of the lesion'}</title>
      <path d="M150,66 C62,66 40,120 44,168 C48,216 100,234 150,234 C200,234 252,216 256,168 C260,120 238,66 150,66Z" fill="currentColor" opacity={0.07} />
      <g fill="none" strokeWidth={4} strokeLinecap="round"><path d="M82,64 C96,92 124,104 142,110 C120,132 96,140 94,158 C92,184 112,206 134,214" stroke={BLUE} /><path d="M218,64 C204,92 176,104 158,110 C180,132 204,140 206,158 C208,184 188,206 166,214" stroke={AMBER} /><path d="M92,60 C108,84 132,100 150,110 C176,126 192,134 196,152 C198,180 184,198 164,206" stroke={BLUE} strokeDasharray="6 5" /><path d="M208,60 C192,84 168,100 150,110 C124,126 108,134 104,152 C102,180 116,198 136,206" stroke={AMBER} strokeDasharray="6 5" /></g>
      {[86, 214].map((x) => <g key={x}><circle cx={x} cy={42} r={24} fill="hsl(200 40% 94%)" stroke="hsl(205 30% 45%)" strokeWidth={2} /><path d={`M${x - 10},21 Q${x},10 ${x + 10},21`} fill="hsl(200 70% 85%)" stroke="hsl(205 30% 45%)" strokeWidth={1.4} /></g>)}
      <ellipse cx={132} cy={216} rx={17} ry={12} fill={BLUE} opacity={0.35} /><ellipse cx={168} cy={216} rx={17} ry={12} fill={AMBER} opacity={0.35} />
      <g fontSize={11} fill="currentColor" className="text-muted-foreground"><text x={150} y={46} textAnchor="middle">eyes</text><text x={18} y={92}>optic nerve</text><text x={196} y={122}>crossing</text><text x={150} y={246} textAnchor="middle">visual cortex</text></g>
      {mark[spot].map(([x, y]) => <g key={x}><circle cx={X(x)} cy={y} r={13} fill="none" stroke={RED} strokeWidth={4} /><circle cx={X(x)} cy={y} r={4} fill={RED} /></g>)}
    </svg>
  );
}
function ThroughTheirEyes() {
  const q = useQuiz<Field>(0); const [free, setFree] = useState<Field | null>(null); const [k, setK] = useState(70); const c = useClock({ rate: 1, start: true });
  const field = free ?? deal(FIELDS, q.seed); const F = FIELD[field]; const mirror = free === null ? q.seed % 3 === 1 : false; const open = free !== null || q.guess !== null;
  return (
    <Frame id="through-their-eyes" title="Through their eyes" sub="The same street, seen by the patient. Cover one eye, then the other. Match the loss to its place." src={['ey-fields', 'ey-cmaj', 'ey-aha', 'ey-msdon']}>
      <Segmented value={free === null ? 'quiz' : 'free'} onChange={(v) => setFree(v === 'quiz' ? null : field)} options={[{ v: 'quiz', l: 'Guess' }, { v: 'free', l: 'Explore' }]} />
      {free !== null && <div className="mt-2 flex flex-wrap gap-1.5">{FIELDS.map((f) => <Chip key={f} on={free === f} onClick={() => setFree(f)}>{FIELD[f].name}</Chip>)}</div>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><EyeView field={field} k={k / 100} side="L" mirror={mirror} t={c.t} /><EyeView field={field} k={k / 100} side="R" mirror={mirror} t={c.t} /></div>
      <div className="mt-2 grid gap-3 sm:grid-cols-2"><Slider label="How far it has gone" value={k} min={20} max={100} step={5} unit="%" onChange={setK} /><div className="flex items-end"><Button variant="soft" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Hold still</> : <><Play className="h-4 w-4" /> Let things drift</>}</Button></div></div>
      <div className="mt-3 grid grid-cols-1 gap-1.5 text-sm sm:grid-cols-3"><div className="rounded-lg bg-muted/60 px-3 py-1.5"><span className="text-muted-foreground">Pace: </span>{F.pace}</div><div className="rounded-lg bg-muted/60 px-3 py-1.5"><span className="text-muted-foreground">Pain: </span>{F.pain}</div><div className="rounded-lg bg-muted/60 px-3 py-1.5"><span className="text-muted-foreground">Pupils: </span>{F.pupil}</div></div>
      {free === null && <div className="mt-3"><Guess q={q} right={field} ask="What causes this?" options={FIELDS.map((v) => ({ v, l: FIELD[v].name }))} /></div>}
      {open && (
        <div className="mt-3 grid gap-4 sm:grid-cols-[1fr_260px]">
          <div className="space-y-3"><Verdict tone={F.when === 'now' ? 'stop' : 'warn'} title={`${F.name}: ${F.when === 'now' ? 'act now' : 'seen within a day'}`}><p>{F.why}</p><p className="mt-1.5"><b>Next: </b>{F.act}</p><Cite ids={F.src} className="mt-1.5" /></Verdict><p className="text-sm text-muted-foreground">{F.both ? 'Both eyes lose something: the problem sits at the crossing or behind it.' : 'One eye loses something: the problem sits in front of the crossing.'} More on strokes: <Go id="stroke">Stroke</Go>.</p>{free === null && <NextBtn onClick={q.next}>Next patient</NextBtn>}</div>
          <Pathway spot={F.spot} mirror={mirror} />
        </div>
      )}
    </Frame>
  );
}

/* ═════════════ 5. fundus reader ═════════════ */
const FUNDUS: Record<Fundus, { name: string; clue: string; why: string; act: string; src: string[] }> = {
  normal: { name: 'Normal', clue: 'Vision 20/25, equal pupils.', why: 'Sharp disc rim, pale cup, smooth vessels that cross the rim in plain view, a dark macula with a pinpoint of light.', act: 'A normal back of the eye with real vision loss and an RAPD fits nerve disease behind the eye: two of three with optic neuritis look like this.', src: ['ey-msdon'] },
  crao: { name: 'Central retinal artery block', clue: 'Sees hand motion since 40 minutes ago. No pain. RAPD.', why: 'The inner retina is pale and swollen, the vessels are threads with broken columns, and the thin center lets the red layer behind shine through: the cherry-red spot. Early on, the retina can still look normal.', act: 'Stroke call. About 30% have a fresh brain infarct at the same time.', src: ['ey-aha'] },
  crvo: { name: 'Central retinal vein block', clue: 'Woke with blurred vision, 20/200. No pain.', why: 'Blood cannot leave: veins swell and wind, and flame-shaped bleeding fills all four quarters. The disc is swollen, pale spots mark starved nerve fibers.', act: 'Check pressure, glucose and blood pressure. Eye doctor within a day or so. Injections into the eye treat the swelling, and new vessels can shut the drain in the months after.', src: ['ey-crvo'] },
  papilledema: { name: 'Papilledema', clue: 'Headache worse lying down, brief gray-outs. Vision 20/20.', why: 'Pressure in the skull pushes along the nerve sheath. The rim is raised and blurred, buries the vessels, and small splinter bleeds sit beside it. Both eyes show it. Sharp vision early does not reassure.', act: 'Blood pressure, then brain imaging with veins today, then a spinal tap with opening pressure.', src: ['ey-iih'] },
  detachment: { name: 'Retinal detachment', clue: 'Flashes for 3 days, now a shadow from below.', why: 'A gray, folded sheet with dark winding vessels stands in front of the red background. The horseshoe tear let fluid under it. The macula here is still flat.', act: 'Eye surgeon today. Nothing by mouth. An attached center is the reason to hurry.', src: ['ey-cmaj'] },
  vitreous: { name: 'Vitreous hemorrhage', clue: 'Diabetes for 20 years. Smoke, then fog within an hour.', why: 'You cannot see in, and that is the finding: no clear red reflex, dark clots, blood settling below.', act: 'Ultrasound for a detachment behind the blood. Head up. Eye doctor within 24 hours.', src: ['ey-cmaj', 'ey-pocus'] },
};
function FundusReader() {
  const q = useQuiz<Fundus>(0); const [free, setFree] = useState<Fundus | null>(null); const kind = free ?? deal(FUNDI, q.seed); const x = FUNDUS[kind]; const open = free !== null || q.guess !== null;
  const dark = (q.seed * 37 % 100) / 100; const flip = q.seed % 2 === 1;
  return (
    <Frame id="fundus-reader" title="Read the back of the eye" sub="A new drawing each time, in light and dark eyes, right and left." src={['ey-aha', 'ey-iih', 'ey-cmaj', 'ey-msdon']}>
      <div className="mb-3"><Segmented value={free === null ? 'quiz' : 'free'} onChange={(v) => setFree(v === 'quiz' ? null : kind)} options={[{ v: 'quiz', l: 'Guess' }, { v: 'free', l: 'Compare all six' }]} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><FundusView kind={kind} seed={q.seed + 1} dark={dark} flip={flip} labels={open} title={open ? `Back of the eye: ${x.name}` : 'Back of the eye to read'} /><p className="mt-1 text-center text-xs text-muted-foreground">{flip ? 'Left' : 'Right'} eye. The disc lies on the nose side.</p></div>
        <div className="space-y-3">
          <p className="text-sm"><b>Story:</b> {x.clue}</p>
          {free === null ? <Guess q={q} right={kind} ask="What do you see?" options={FUNDI.map((v) => ({ v, l: FUNDUS[v].name }))} /> : <div className="flex flex-wrap gap-1.5">{FUNDI.map((v) => <Chip key={v} on={free === v} onClick={() => setFree(v)}>{FUNDUS[v].name}</Chip>)}</div>}
          {open && <Verdict tone={kind === 'normal' ? 'ok' : kind === 'crvo' || kind === 'vitreous' ? 'warn' : 'stop'} title={x.name}><p>{x.why}</p><p className="mt-1.5"><b>Next: </b>{x.act}</p><Cite ids={x.src} className="mt-1.5" /></Verdict>}
          {open && free === null && <NextBtn onClick={q.next}>Next eye</NextBtn>}
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ 6. ultrasound of the eye ═════════════ */
const SCAN: Record<EyeScan, { name: string; why: string; act: string }> = {
  normal: { name: 'Normal eye', why: 'The gel is black, the back wall is one smooth line, and the nerve is a dark band behind it.', act: 'A normal scan does not rule out an artery block or a small tear at the edge.' },
  detached: { name: 'Retinal detachment', why: 'A thick, bright, folded line that stays tied to the disc, even as the eye swings. Sensitivity 94%, specificity 94% in emergency hands.', act: 'Eye surgeon today.' },
  pvd: { name: 'Vitreous detachment', why: 'A thin faint line that sways freely and passes in front of the disc without holding on to it. Easy to miss: sensitivity 67%. Turn the gain up.', act: 'Dilated exam for a tear, timed by symptoms.' },
  bleed: { name: 'Vitreous hemorrhage', why: 'Drifting gray specks that swirl like a snow globe when the eye moves. At low gain they vanish. Sensitivity 90%, specificity 92%.', act: 'Search behind the blood for a tethered line; eye doctor within 24 hours.' },
  lens: { name: 'Lens dislocation', why: 'The bright oval is not behind the iris but floating in the gel. Sensitivity 97%, specificity 99%, from two studies.', act: 'Injury, or Marfan syndrome and homocystinuria in a child or teen. Eye doctor today.' },
  sheath: { name: 'Wide nerve sheath', why: 'Fluid under pressure from the skull fills the sleeve around the nerve. Measured 3 mm behind the eye, over 5 mm is the usual line; studies used 4.8 to 5.9 mm.', act: 'A hint of high skull pressure, not a proof. Scan the head.' },
};
function EyeProbe() {
  const q = useQuiz<EyeScan>(0); const [free, setFree] = useState<EyeScan | null>(null); const [gain, setGain] = useState(5); const [depth, setDepth] = useState(1); const c = useClock({ rate: 1, start: true });
  const kind = free ?? deal(SCANS, q.seed); const S = SCAN[kind]; const open = free !== null || q.guess !== null;
  const R = rng(q.seed * 5 + 9); const full = kind === 'sheath' ? 5.6 + R() * 0.8 : 3.9 + R() * 0.7; const wide = (d: number) => full * (1 - 0.055 * Math.abs(d - 3)); const mm = wide(depth); const px = 6.5;
  const sw = Math.sin(c.t * 1.7) * 9; const late = Math.sin(c.t * 1.7 - 0.9) * 13; const g = gain / 10; const cy = 186 + depth * px;
  const side = (s: 1 | -1) => [0, 1, 2, 3, 4, 5, 6].map((d) => `${f1(150 + sw * 0.25 + (s * wide(d) * px) / 2)},${f1(186 + d * px)}`).join(' L');
  return (
    <Frame id="eye-probe" title="Ultrasound of the eye" sub="Plenty of gel on the closed lid, no pressure. Let the eye swing, change the gain, then name it." src={['ey-pocus', 'ey-pocusrev']}>
      <div className="mb-3"><Segmented value={free === null ? 'quiz' : 'free'} onChange={(v) => setFree(v === 'quiz' ? null : kind)} options={[{ v: 'quiz', l: 'Guess' }, { v: 'free', l: 'Compare all six' }]} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Sector probe="linear" depthCm={3.4} background="mid" title={open ? `Eye ultrasound: ${S.name}` : 'Eye ultrasound to read'} overlay={<g><line x1={f1(150 - (mm * px) / 2)} x2={f1(150 + (mm * px) / 2)} y1={cy} y2={cy} stroke="#ffd166" strokeWidth={2} /><text x={196} y={cy + 4} fontSize={11} fontWeight={700} fill="#ffd166">{`${mm.toFixed(1)} mm`}</text></g>}>
            <Echo d="M40,14 H260 V30 Q150,20 40,30Z" level="dark" />
            <Echo d="M72,108 a78,78 0 1 1 156,0 a78,78 0 1 1 -156,0Z" level="anechoic" edge="bright" />
            <EchoLine d="M112,41 Q150,16 188,41" w={2.6} /><EchoLine d="M98,58 L128,56 M172,56 L202,58" w={3.2} />
            {kind !== 'lens' && <Echo d="M118,60 Q150,44 182,60 Q150,82 118,60Z" level="anechoic" edge="bright" />}
            {kind === 'lens' && <Echo d={`M${f1(150 + late)},146 q32,-16 60,4 q-30,20 -60,-4Z`} level="dark" edge="bright" />}
            <Echo d={`M${side(1)} L${side(-1).split(' L').reverse().join(' L')}Z`} level="dark" /><Echo d={`M${f1(150 + sw * 0.25 + (wide(6) * px) / 2)},224 L${f1(150 + sw * 0.25 - (wide(6) * px) / 2)},224 L144,240 H158Z`} level="dark" />
            <EchoLine d={`M${side(1)}`} w={1.6} o={0.75} /><EchoLine d={`M${side(-1)}`} w={1.6} o={0.75} />
            {kind === 'sheath' && <EchoLine d="M138,185 Q150,174 162,185" w={3} />}
            {kind === 'detached' && <g><EchoLine d={`M148,184 C${f1(132 + sw)},156 ${f1(98 + sw)},146 ${f1(108 + sw * 0.8)},116 S84,96 80,82`} w={3.6} /><EchoLine d={`M152,184 C${f1(168 + sw)},152 ${f1(204 + sw)},150 ${f1(192 + sw * 0.8)},118 S212,102 220,84`} w={3.6} /></g>}
            {kind === 'pvd' && <EchoLine d={`M80,128 C${f1(108 + late)},${f1(162 + late * 0.3)} ${f1(160 + late)},${f1(136 - late * 0.4)} ${f1(178 + late)},${f1(156 + late * 0.3)} S214,142 222,124`} w={1.5} o={clampEy(g * 1.1 - 0.12, 0.05, 1)} />}
            {kind === 'bleed' && <g fill="#c9ced2" opacity={clampEy(g * 1.2 - 0.18, 0.02, 0.95)}>{Array.from({ length: 90 }, (_, i) => { const a = i * 2.4 + c.t * 0.22 * (i % 2 ? 1 : 0.6); const r = 64 * Math.sqrt(((i * 37) % 90) / 90); const x = 150 + r * Math.cos(a) + late * 0.7, y = Math.min(178, 118 + r * 0.82 * Math.sin(a)); return <circle key={i} cx={f1(x)} cy={f1(y)} r={1.3 + (i % 4) * 0.7} />; })}</g>}
          </Sector>
          <div className="mt-2 grid gap-2"><Slider label="Gain" value={gain} min={1} max={10} onChange={setGain} hint="Turn it up to search the gel, down to judge the retina" /><Slider label="Ruler: distance behind the eye" value={depth} min={0} max={6} step={0.5} unit=" mm" onChange={setDepth} hint={depth === 3 ? 'Right place for the sheath' : 'Sheath width is read 3 mm behind the eye'} /></div>
          <div className="mt-2"><Button variant="soft" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Eye still</> : <><Play className="h-4 w-4" /> Look left and right</>}</Button></div>
        </div>
        <div className="space-y-3">
          {free === null ? <Guess q={q} right={kind} ask="Name the scan" options={SCANS.map((v) => ({ v, l: SCAN[v].name }))} /> : <div className="flex flex-wrap gap-1.5">{SCANS.map((v) => <Chip key={v} on={free === v} onClick={() => setFree(v)}>{SCAN[v].name}</Chip>)}</div>}
          {open && <Verdict tone={kind === 'normal' ? 'ok' : kind === 'pvd' ? 'warn' : 'stop'} title={S.name}><p>{S.why}</p><p className="mt-1.5"><b>Next: </b>{S.act}</p></Verdict>}
          {open && free === null && <NextBtn onClick={() => { q.next(); setDepth(1); }}>Next scan</NextBtn>}
          <Verdict tone="info" title="Never on a torn globe">Peaked pupil, soft eye, dark tissue in the white, high-speed metal: no probe, no pressure reading. Shield it and call.</Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ 7. wash clock ═════════════ */
const PH_HUE = [0, 4, 10, 18, 28, 42, 62, 100, 145, 185, 210, 232, 255, 275, 290];
function PhStrip({ ph, live }: { ph: number; live: boolean }) {
  const x = (v: number) => 14 + (v / 14) * 312;
  return (
    <svg viewBox="0 0 340 62" className="h-auto w-full" role="img" aria-label="pH paper">
      <title>{live ? `pH paper reads ${ph.toFixed(1)}` : 'pH paper, not read yet'}</title>
      {Array.from({ length: 14 }, (_, i) => <rect key={i} x={x(i)} y={22} width={22.4} height={18} fill={`hsl(${PH_HUE[i]} 70% ${i === 6 || i === 7 ? 48 : 52}%)`} />)}
      <rect x={x(7)} y={18} width={Math.max(4, x(7.2) - x(7))} height={26} fill="none" stroke="currentColor" strokeWidth={2} />
      <g fontSize={10} fill="currentColor" className="text-muted-foreground">{[1, 4, 7, 10, 13].map((v) => <text key={v} x={x(v)} y={56} textAnchor="middle">{v}</text>)}</g>
      {live && <g><path d={`M${f1(x(ph))},20 l-6,-9 h12Z`} fill="currentColor" /><text x={clampEy(x(ph) + 10, 24, 300)} y={13} fontSize={12} fontWeight={700} fill="currentColor">{ph.toFixed(1)}</text></g>}
    </svg>
  );
}
function WashClock() {
  const [agent, setAgent] = useState<Agent>('drain'); const [lph, setLph] = useState(2.5); const [log, setLog] = useState<WashLog>({ on: [], sweep: null }); const c = useClock({ rate: 2, max: 120 });
  const t = Math.floor(c.t * 2) / 2; const A = AGENTS[agent]; const on = washing(log, t); const last = log.on[log.on.length - 1]; const started = log.on.length > 0; const stopAt = last?.[1] ?? null; const wait = !on && stopAt !== null ? t - stopAt : 0;
  const ph = washPh(agent, log, t, lph); const L = washLitres(log, t, lph); const washed = log.on.reduce((s, [a, b]) => s + Math.max(0, Math.min(t, b ?? t) - a), 0); const valid = !on && stopAt !== null && wait >= 5; const ok = valid && phOk(ph);
  const curve = useMemo(() => Array.from({ length: Math.floor(t / 2) + 1 }, (_, i) => [i * 2, washPh(agent, log, i * 2, lph)] as P2).concat([[t, washPh(agent, log, t, lph)]]), [agent, log, t, lph]);
  const toggle = () => { if (t >= 120) return; setLog((l) => { const e = l.on[l.on.length - 1]; if (e && e[1] === null) return { ...l, on: [...l.on.slice(0, -1), [e[0], t]] }; return { ...l, on: [...l.on, [t, null]] }; }); if (!c.running) c.setRunning(true); };
  const reset = (a: Agent = agent) => { setAgent(a); setLog({ on: [], sweep: null }); c.reset(); }; const delay = started ? log.on[0][0] : t; const harm = clampEy((A.alkali ? delay / 20 : delay / 45) * (Math.abs(A.ph - 7) / 6), 0, 1);
  const v = !started ? { tone: 'stop' as const, title: 'Water now, questions later', b: 'Any clean water will do, tap water too. Do not wait for a doctor, a history or a vision test.' }
    : on ? washed < 30 ? { tone: 'warn' as const, title: `Keep washing: ${Math.round(washed)} of at least 30 minutes`, b: log.sweep === null ? 'Numb the eye, then turn the lids and sweep the pockets. Solid bits keep leaking.' : 'Have the patient look in all directions under the stream.' } : { tone: 'info' as const, title: 'Stop, wait 5 minutes, then test', b: 'Paper dipped into fresh saline reads the saline, not the eye.' }
      : !valid ? { tone: 'info' as const, title: `Waiting: ${wait.toFixed(0)} of 5 minutes`, b: 'The tissue is still giving back what it soaked up.' }
        : ok ? { tone: 'ok' as const, title: `pH ${ph.toFixed(1)}: in range`, b: 'Test once more later, since it can drift back. Then vision, stain, pressure, and look for a white rim around the cornea: lost vessels there predict the worst burns.' }
          : { tone: 'stop' as const, title: `pH ${ph.toFixed(1)}: outside 7.0 to 7.2. Wash again.`, b: A.solid && log.sweep === null ? 'It climbs because grit is still under the upper lid. Turn the lid and sweep.' : `${A.alkali ? 'Alkali' : 'Acid'} stored in the cornea came back out.` };
  return (
    <Frame id="wash-clock" title="The wash clock" sub="Chemical in the eye. Start the water, stop, wait, test. The pH decides when you are done." src={['ey-msdburn', 'ey-wikiburn']}>
      <Presets items={(Object.keys(AGENTS) as Agent[]).map((a) => ({ l: AGENTS[a].name, v: a }))} onPick={reset} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <EyeFront title={`Eye burned by ${A.name.toLowerCase()}`} look={{ tone: 3, iris: 30, seed: 4, red: 'diffuse', redK: 0.9 - 0.5 * harm, haze: 0.75 * harm, chemosis: 0.8, water: on, puff: 0.2, speck: A.solid && log.sweep === null ? { x: 188, y: 66 } : undefined }}>
            {on && <g stroke="hsl(205 90% 62%)" strokeWidth={5} strokeLinecap="round" opacity={0.75}>{[0, 1, 2].map((i) => <path key={i} d={`M${250 + i * 9},0 Q${f1(226 + i * 6 + Math.sin(c.t * 3 + i) * 3)},56 ${150 + i * 14},${104 + i * 8}`} fill="none" />)}</g>}
          </EyeFront>
          <PhStrip ph={ph} live={valid || !started} />
          <div className="grid grid-cols-3 gap-2"><Stat label="Minutes since splash" value={Math.round(t)} /><Stat label="Minutes washed" value={Math.round(washed)} /><Stat label="Liters run" value={L.toFixed(1)} /></div>
        </div>
        <div className="space-y-3">
          <p className="text-sm"><b>{A.name}, pH {A.ph}.</b> {A.alkali ? 'Alkali dissolves fat in the cell walls and sinks in fast. It keeps coming out for an hour or more.' : 'Acid clots the surface proteins, and the clot slows it down. Hydrofluoric acid is the exception: it goes deep.'}</p>
          <div className="flex flex-wrap gap-2"><Button onClick={toggle}>{on ? 'Stop the water' : started ? 'Wash again' : 'Start the water'}</Button><Button variant="outline" disabled={log.sweep !== null || !started} onClick={() => setLog((l) => ({ ...l, sweep: t }))}>{log.sweep !== null ? 'Lids swept' : 'Turn lids and sweep'}</Button><Button variant="soft" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Clock</>}</Button><Button variant="outline" onClick={() => c.setT(Math.min(120, c.t + 5))}>+5 min</Button><Button variant="outline" onClick={() => reset()}><RotateCcw className="h-4 w-4" /> Reset</Button></div>
          <Slider label="Flow" value={lph} min={1} max={4} step={0.5} unit=" L per hour" onChange={setLph} hint="1 to 2 liters over the first 30 minutes is 2 to 4 L per hour" />
          <Verdict tone={v.tone} title={v.title}>{v.b}</Verdict>
          <Plot x={[0, 120]} y={[0, 14]} xTicks={[0, 30, 60, 90, 120]} yTicks={[0, 4, 7, 10, 14]} h={190} xLabel="minutes" yLabel="surface pH" title="Surface pH over time, teaching model">{(sx, sy) => <g>{log.on.map(([a, b], i) => <rect key={i} x={sx(a)} y={sy(14)} width={Math.max(0, sx(Math.min(t, b ?? t)) - sx(a))} height={sy(0) - sy(14)} fill={BLUE} opacity={0.14} />)}<line x1={sx(0)} x2={sx(120)} y1={sy(7.1)} y2={sy(7.1)} stroke={GREEN} strokeWidth={4} strokeOpacity={0.5} /><path d={pathOf(curve, sx, sy)} fill="none" stroke={VIOLET} strokeWidth={2.6} /><circle cx={sx(t)} cy={sy(ph)} r={4} fill={VIOLET} /></g>}</Plot>
          <p className="text-xs text-muted-foreground">Blue bands: water running. The curve is a teaching model, not a measured eye.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ 8. pressure behind the eye ═════════════ */
function OrbitPressure() {
  const [size, setSize] = useState(11); const [rupture, setRupture] = useState(false); const [rel, setRel] = useState<{ k: Release; at: number }>({ k: 'none', at: 0 }); const [drugs, setDrugs] = useState(false); const c = useClock({ rate: 3, max: 150 }); const t = Math.floor(c.t);
  const at = (m: number) => { const p = orbitIop(1 + (size - 1) * Math.min(1, m / 15)); const q = rel.k !== 'none' && m >= rel.at ? afterRelease(p, rel.k) : p; return drugs ? Math.max(12, q - 2) : q; };
  const pts = Array.from({ length: t + 1 }, (_, m) => at(m)); const p = pts[t]; const bad = pts.filter((x) => x > 40).length; const ml = 1 + (size - 1) * Math.min(1, t / 15); const rapd = bad >= 5; const free = rel.k !== 'none'; const tense = p > 30; const push = clampEy((p - 15) / 45 + (free ? 0.3 : 0), 0, 1); const call = orbitCall({ iop: p, rapd: rapd && !free, rupture, tense }); const risk = retinaRisk(bad);
  const reset = () => { setRel({ k: 'none', at: 0 }); setDrugs(false); c.reset(); };
  const V = { globe: { tone: 'stop' as const, title: 'Torn globe: do not cut, do not press', b: 'Hard shield, no pressure reading, antibiotics, eye surgeon now. Pressure from outside can push the contents out.' }, cut: { tone: 'stop' as const, title: `${p} mmHg: release now, scan later`, b: 'Over 40 mmHg behind an intact globe is the line. The diagnosis is made by hand and eye. CT costs retina.' }, likely: { tone: 'stop' as const, title: 'RAPD and a hard orbit: release is likely needed', b: 'Do not wait for a number if you have no tonometer.' }, consult: { tone: 'warn' as const, title: free ? 'Nerve still at risk: eye surgeon at the bedside' : 'Call the eye surgeon now, recheck every few minutes', b: 'Over 30 mmHg needs an emergency consult. Head up, no blood thinner, no nose blowing.' }, watch: { tone: 'ok' as const, title: free ? 'Pressure is down' : 'Room to watch', b: free ? 'Recheck vision, pupil and pressure. The lid corner heals well or is repaired later.' : 'Normal is 8 to 21 mmHg. Recheck: bleeding can go on, above all on blood thinners.' } }[call];
  return (
    <Frame id="orbit-pressure" title="Blood behind the eye" sub="The orbit is a bony cone with a lid for a door. Let it bleed, then decide: scan, drugs, or open the door." src={['ey-ocs']}>
      <Presets items={[{ l: 'Fist, small bleed', v: [5, false] as [number, boolean] }, { l: 'Fall on apixaban', v: [12, false] as [number, boolean] }, { l: 'Bat, peaked pupil', v: [12, true] as [number, boolean] }]} onPick={([s, r]) => { setSize(s); setRupture(r); reset(); c.setT(12); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <OrbitSection title={`Orbit from above: ${Math.round(ml)} mL of blood, ${p} mmHg`} push={push} blood={ml / 15} cut={rel.k} ruptured={rupture} lids={0.5} />
          <EyeFront title="The injured eye from the front" className="mx-auto max-w-[260px]" look={{ tone: 4, iris: 24, seed: 9, red: 'sector', redK: 1, bulge: push, pupil: rapd ? 23 : 15, chemosis: p > 30 ? 1 : 0.4, puff: 0.12, shape: rupture ? 'peaked' : 'round', flip: true }} />
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2"><Stat label="Pressure" value={rupture ? 'not taken' : p} tone={p > 40 ? RED : p > 30 ? AMBER : undefined} /><Stat label="Minutes" value={t} /><Stat label="Swinging light" value={rapd ? 'RAPD' : 'normal'} tone={rapd ? RED : undefined} /></div>
          <svg viewBox="0 0 340 58" className="h-auto w-full" role="img" aria-label="Minutes above 40 mmHg"><title>{`${bad} minutes above 40 mmHg`}</title>
            {[[0, 60, GREEN], [60, 90, AMBER], [90, 150, RED]].map(([a, b, col]) => <rect key={String(a)} x={10 + Number(a) * 2.13} y={20} width={(Number(b) - Number(a)) * 2.13 - 1} height={14} fill={String(col)} opacity={0.4} />)}
            <rect x={10} y={20} width={bad * 2.13} height={14} fill={risk === 'late' ? RED : risk === 'closing' ? AMBER : GREEN} /><g fontSize={10.5} fill="currentColor"><text x={10} y={13} fontWeight={700}>{bad} min of starved retina</text>{[0, 60, 90, 120].map((m) => <text key={m} x={10 + m * 2.13} y={48} textAnchor={m ? 'middle' : 'start'}>{m}</text>)}</g></svg>
          <p className="text-xs text-muted-foreground">{risk === 'early' ? 'Sight can still return.' : risk === 'closing' ? 'The window is closing.' : 'Past 90 to 120 minutes: high risk of permanent blindness. Still release it: some recover hours later.'}</p>
          <div className="flex flex-wrap gap-2"><Button variant="soft" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Let it bleed</>}</Button><Button variant="outline" onClick={() => c.setT(Math.min(150, c.t + 35))}>Send to CT (35 min)</Button><Button variant="outline" disabled={drugs} onClick={() => setDrugs(true)}>Mannitol, acetazolamide</Button><Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" /> Reset</Button></div>
          <div className="flex flex-wrap gap-2"><Button disabled={rupture || rel.k !== 'none'} onClick={() => setRel({ k: 'canthotomy', at: t })}>Cut the lid corner</Button><Button disabled={rupture || rel.k === 'both'} onClick={() => setRel((r) => ({ k: 'both', at: r.k === 'none' ? t : r.at }))}>Corner and lower lid cord</Button></div>
          <Verdict tone={V.tone} title={V.title}>{V.b}{drugs && !free && ' Drugs alone do little here.'}{rel.k === 'canthotomy' && p > 21 ? ' The corner cut alone gives about 14 mmHg. Freeing the lower cord as well gives about 30.' : ''}</Verdict>
          <Slider label="Size of the bleed" value={size} min={2} max={15} unit=" mL" onChange={setSize} /><Toggle label="Signs of a torn globe" on={rupture} onChange={(v) => { setRupture(v); if (v) setRel({ k: 'none', at: 0 }); }} hint="Peaked pupil, dark tissue showing, flat front chamber" />
          <p className="text-xs text-muted-foreground">Pressure per mL is a teaching curve; the thresholds, the drop after each cut and the minutes are published.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ 9. stain reader and blood in the front chamber ═════════════ */
const STAIN: Record<Stain, { name: string; story: string; why: string; act: string }> = {
  abrasion: { name: 'Corneal abrasion', story: 'A toddler’s fingernail this morning. Tears, squeezes the lid shut, vision 20/30.', why: 'One patch with a ragged edge that glows at once. The cornea under white light is clear.', act: 'Antibiotic ointment and pain relief, no patch, recheck in a day or two if not better. Contact lens wearer: cover Pseudomonas and see an eye doctor.' },
  lines: { name: 'Something under the upper lid', story: 'Grinding without glasses. Every blink scratches.', why: 'Fine upright scratches in the upper cornea: a bit stuck to the lid’s inner face rakes the eye with each blink.', act: 'Turn the upper lid, lift the bit off with a wet swab. Was it metal on metal? Then think inside the eye: CT without contrast.' },
  dendrite: { name: 'Herpes simplex keratitis', story: 'Third red eye in two years, always the same side. Little pain.', why: 'A branching line with a knob at each tip. Feeling on the cornea is often dulled.', act: 'Eye doctor the same day for antiviral treatment. No steroid drops and no numbing drops to take home.' },
  ulcer: { name: 'Corneal ulcer', story: 'Slept in contact lenses. Pain 8 of 10, discharge, 20/100.', why: 'The stain fills a round pit, and white light shows a white spot in the same place. A plain abrasion has no white spot.', act: 'Eye doctor now, culture, fluoroquinolone drops every hour. No patch.' },
  seidel: { name: 'Leaking globe (Seidel sign)', story: 'A nail flew off the hammer. The pupil points down like a teardrop.', why: 'Clear fluid washes a dark stream through the green dye: water from inside the eye is escaping.', act: 'Hands off. Hard shield, no drops or ointment, no pressure reading, nothing by mouth, antiemetic, antibiotics, tetanus, CT, surgeon.' },
  clear: { name: 'No uptake', story: 'Red, watery, gritty since a cold. Vision 20/20.', why: 'The surface is whole. Tears glow faintly along the lower lid only.', act: 'Pain or poor vision with no stain: check pupil and pressure for iritis and angle closure.' },
};
function StainReader() {
  const [tab, setTab] = useState<'stain' | 'blood'>('stain'); const q = useQuiz<Stain>(0); const kind = deal(STAINS, q.seed); const S = STAIN[kind]; const [blue, setBlue] = useState(true); const [kg, setKg] = useState(20); const [age, setAge] = useState(30);
  const [fill, setFill] = useState(30); const [sickle, setSickle] = useState(false); const [iop, setIop] = useState(27); const [sx, sy] = stainAt(q.seed + 3); const g = globeDrugs(kg); const grade = hyphemaGrade(fill / 100); const band = iopBand(iop); const cut = sickle ? iop > 25 : iop >= 50;
  return (
    <Frame id="stain-reader" title="Blue light, green dye, red blood" sub="Read endless stain patterns. Then fill the front chamber with blood and grade it." src={['ey-openglobe', 'ey-acepabr', 'ey-ulcer', 'ey-hyphema']}>
      <Segmented value={tab} onChange={setTab} options={[{ v: 'stain', l: 'Stain patterns' }, { v: 'blood', l: 'Blood in front (hyphema)' }]} />
      {tab === 'stain' ? (
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div className="space-y-2"><EyeFront title={q.guess ? `Stained eye: ${S.name}` : 'Stained eye to read'} look={{ tone: q.seed % 6, iris: [28, 205, 95][q.seed % 3], seed: q.seed + 3, blue, stain: kind === 'clear' ? undefined : kind, red: kind === 'clear' ? 'diffuse' : 'ring', redK: 0.6, white: kind === 'ulcer' ? { x: sx, y: sy, r: 10 } : undefined, shape: kind === 'seidel' ? 'peaked' : 'round', pupil: 13, water: true }} />
            <Segmented value={blue ? 'b' : 'w'} onChange={(v) => setBlue(v === 'b')} options={[{ v: 'b', l: 'Blue light + stain' }, { v: 'w', l: 'White light' }]} /><p className="text-sm"><b>Story:</b> {S.story}</p></div>
          <div className="space-y-3">
            <Guess q={q} right={kind} ask="What does the stain say?" options={STAINS.map((v) => ({ v, l: STAIN[v].name }))} />
            {q.guess && <Verdict tone={kind === 'seidel' || kind === 'ulcer' ? 'stop' : kind === 'clear' ? 'info' : 'warn'} title={S.name}><p>{S.why}</p><p className="mt-1.5"><b>Next: </b>{S.act}</p></Verdict>}
            {q.guess && kind === 'seidel' && <div className="space-y-2 rounded-xl border p-3 text-sm"><Slider label="Weight" value={kg} min={5} max={100} unit=" kg" onChange={setKg} /><p>Vancomycin <b>{g.vanc} mg</b> IV (15 mg/kg, 1,500 at most) plus ceftazidime <b>{g.ceftaz} mg</b> IV (50 mg/kg, 2,000 at most). Ondansetron <b>{g.ondansetron} mg</b> IV (0.15 mg/kg, 12 at most): vomiting raises eye pressure.</p></div>}
            {q.guess && kind === 'abrasion' && <div className="space-y-2 rounded-xl border p-3 text-sm"><Slider label="Age: numbing drops to go?" value={age} min={2} max={80} unit=" years" onChange={setAge} /><p>{age < 18 ? <><b>No.</b> The 2024 emergency medicine consensus advises against them in children and teens: no evidence either way.</> : <><b>Allowed for a simple abrasion:</b> 1 drop up to every 30 minutes, 24 hours only, 1.5 to 2 mL in the bottle, then throw it away. Not with a contact lens ulcer, a foreign body, herpes, a chemical, recent eye surgery, or injury over 2 days old.</>}</p></div>}
            {q.guess && <NextBtn onClick={() => { q.next(); setBlue(true); }}>Next stain</NextBtn>}
          </div>
        </div>
      ) : (
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div className="space-y-2"><EyeFront title={`Hyphema, grade ${grade}`} look={{ tone: 5, iris: 200, seed: 12, red: 'ring', redK: 0.5, pupil: 14, level: { kind: 'blood', f: fill / 100 } }} /><Slider label="Front chamber filled with blood" value={fill} min={0} max={100} unit="%" onChange={setFill} hint="Sit the patient up: loose cells settle to a level" /></div>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2"><Stat label="Grade" value={fill === 0 ? '0 (cells only)' : grade} /><Stat label="Pressure" value={`${iop} mmHg`} tone={band === 'normal' ? GREEN : band === 'raised' ? AMBER : RED} /></div>
            <Slider label="Eye pressure" value={iop} min={6} max={60} unit=" mmHg" onChange={setIop} /><Toggle label="Sickle cell disease or trait" on={sickle} onChange={setSickle} hint="Ask every patient of African, Mediterranean, Middle Eastern or Indian descent; test if unknown" />
            <Verdict tone={cut ? 'stop' : grade >= 3 || iop > 21 ? 'warn' : 'info'} title={cut ? (sickle ? 'Over 25 mmHg with sickle cells: 24 hours, then surgery' : '50 mmHg or more: surgery if it lasts beyond 5 days') : grade >= 3 ? 'Half full or more: higher risk of a second bleed' : 'Shield, head up 45 degrees, quiet days'}>{sickle ? 'Sickled cells clog the drain and starve the nerve at pressures others tolerate. Avoid acetazolamide and mannitol.' : 'Second bleeds come within the first 5 days in roughly 5 to 10%. No aspirin or ibuprofen.'} Rule out a torn globe first.</Verdict>
            <Bullets items={['Grade 1: under a third. Grade 2: a third to a half. Grade 3: over half. Grade 4: full; if black, “eight-ball”', 'Eye doctor today, then regular checks: the drain can scar and glaucoma can come years later']} />
          </div>
        </div>
      )}
    </Frame>
  );
}

/* ═════════════ 10. trapdoor ═════════════ */
function CoronalOrbit({ kid, up }: { kid: boolean; up: boolean }) {
  const gy = up && !kid ? -4 : 0;
  return (
    <svg viewBox="0 0 340 236" className="h-auto w-full" role="img" aria-label="Orbit from the front in section">
      <title>{kid ? 'Orbit in section: the floor snapped back on the muscle' : 'Orbit in section: the floor hangs open into the sinus'}</title>
      <path d="M78,66 Q88,22 170,20 Q254,22 262,66 L258,132 Q252,150 236,152 L104,152 Q86,150 82,132Z" fill="hsl(48 75% 82%)" stroke="hsl(35 28% 48%)" strokeWidth={7} strokeLinejoin="round" />
      <path d="M104,158 H238 L222,220 Q170,236 122,220Z" fill={kid ? 'hsl(205 35% 92%)' : 'hsl(205 30% 84%)'} stroke="hsl(35 28% 55%)" strokeWidth={4} />
      {!kid && <path d="M124,190 Q170,200 222,190 L222,220 Q170,236 122,220Z" fill="hsl(355 65% 38%)" opacity={0.75} />}
      <circle cx={170} cy={86 + gy} r={41} fill="hsl(200 45% 93%)" stroke="hsl(205 30% 40%)" strokeWidth={2.2} /><circle cx={170} cy={86 + gy} r={30} fill="hsl(205 60% 86%)" opacity={0.6} />
      {[[170, 36, 22, 6], [116, 88, 6, 20], [224, 88, 6, 20]].map(([x, y, a, b]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx={a} ry={b} fill="hsl(4 55% 52%)" />)}
      {kid ? <g><path d="M96,152 H158 M182,152 H244" stroke="hsl(38 30% 60%)" strokeWidth={7} /><path d="M158,150 L183,157" stroke="hsl(38 30% 60%)" strokeWidth={7} strokeLinecap="round" /><path d="M150,138 Q170,132 190,138 Q186,150 175,152 Q182,166 170,172 Q160,166 167,152 Q154,150 150,138Z" fill="hsl(4 58% 46%)" stroke="#fff" strokeWidth={1.2} /><circle cx={171} cy={153} r={19} fill="none" stroke={RED} strokeWidth={2.4} strokeDasharray="4 3" /></g>
        : <g><path d="M136,152 H204" stroke="hsl(205 30% 84%)" strokeWidth={9} /><path d="M136,154 L150,182 M204,154 L192,180" stroke="hsl(38 30% 60%)" strokeWidth={6} strokeLinecap="round" /><path d="M138,150 Q150,176 170,182 Q190,176 202,150Z" fill="hsl(48 75% 76%)" stroke="hsl(40 45% 55%)" strokeWidth={1} /><ellipse cx={170} cy={143} rx={20} ry={7} fill="hsl(4 55% 50%)" /></g>}
      <g fontSize={11} fill="currentColor" className="text-muted-foreground"><text x={336} y={30} textAnchor="end">orbit</text><text x={336} y={204} textAnchor="end">cheek sinus</text><text x={4} y={150}>floor</text><path d="M34,146 L92,150" stroke="currentColor" strokeWidth={0.8} /><text x={4} y={182} fill={RED} fontWeight={700}>{kid ? 'muscle' : 'fat hangs'}</text><text x={4} y={195} fill={RED} fontWeight={700}>{kid ? 'pinched' : 'through'}</text><path d={kid ? 'M54,180 L150,158' : 'M62,184 L146,172'} stroke={RED} strokeWidth={1} /></g>
    </svg>
  );
}
function Trapdoor() {
  const [kid, setKid] = useState(true); const [gaze, setGaze] = useState<Gaze>('mid'); const [plan, setPlan] = useState<'home' | 'now' | 'week' | null>(null); const right = kid ? 'now' : 'week';
  const hr = kid ? (gaze === 'up' ? 52 : gaze === 'mid' ? 78 : gaze === 'down' ? 68 : 74) : 84; const set = (k: boolean) => { setKid(k); setGaze('mid'); setPlan(null); };
  return (
    <Frame id="trapdoor" title="The trapdoor" sub="Two punches, two ages. Ask each to look up and watch the eye and the pulse." src={['ey-trap']}>
      <Segmented value={kid ? 'k' : 'a'} onChange={(v) => set(v === 'k')} options={[{ v: 'k', l: 'Ravi, 9 years' }, { v: 'a', l: 'Paul, 42 years' }]} />
      <p className="my-2 text-sm">{kid ? 'Elbow to the eye at soccer. Vomited three times, pale, wants to lie still. The eye looks almost untouched, so triage wrote “concussion”.' : 'Fist to the eye last night. Black, swollen lid, numb cheek, sees double when looking up. Eats and jokes.'}</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <div><Pair gaze={gaze} title={kid ? 'Boy after an elbow' : 'Man after a fist'} base={{ tone: kid ? 3 : 1, iris: kid ? 24 : 205, seed: 6, pupil: 14 }} bad={kid ? {} : { puff: 0.35, red: 'sector', redK: 0.8 }} move={(g) => (kid ? (g === 'up' ? 0.08 : g === 'down' ? 0.45 : 1) : g === 'up' ? 0.75 : 1)} /><div className="mt-2"><GazeBar gaze={gaze} set={setGaze} /></div><div className="mt-3"><Monitor v={{ hr, sbp: kid ? (gaze === 'up' ? 84 : 102) : 132, dbp: kid ? 60 : 80, spo2: 99, rr: 18 }} alarm={{ hr: hr < 60 }} label="Monitor while the eyes move" /></div></div>
        <div className="space-y-3">
          <CoronalOrbit kid={kid} up={gaze === 'up'} />
          <Verdict tone={hr < 60 ? 'stop' : gaze === 'up' ? 'warn' : 'info'} title={gaze !== 'up' ? 'Now ask them to look up' : kid ? 'The left eye stops dead, the pulse drops to 52' : 'Slightly short upward, pulse steady'}>{gaze !== 'up' ? 'Hold the head still and move a finger or a toy.' : kid ? 'Pulling on the pinched muscle fires the nerve loop from eye to heart: slow pulse, nausea, fainting. Let the child look ahead again; it settles.' : 'Swelling and bruised fat limit the eye a little. Nothing is pinched.'}</Verdict>
          <div><div className="mb-1.5 text-sm font-medium">Your plan?</div><div className="flex flex-wrap gap-1.5">{([['home', 'Head injury sheet, home'], ['now', 'CT and surgeon now, operate within 24 h'], ['week', 'CT, ice, clinic within a week or two']] as const).map(([v, l]) => <Chip key={v} on={plan === v} disabled={!!plan} tone={plan ? (v === right ? 'right' : v === plan ? 'wrong' : undefined) : undefined} onClick={() => setPlan(v)}>{l}</Chip>)}</div></div>
          {plan && <Verdict tone={kid ? 'stop' : 'ok'} title={kid ? 'White eye, sick child: muscle dying in a crack' : 'An open floor can wait'}>{kid ? 'Young bone bends, cracks and springs shut on the muscle. The film can look normal: CT clearly showed the caught muscle in only 4 of 9 operated children in one series, so trust the exam. The advice there is surgery as soon as possible, within 24 hours at best.' : 'Adult bone shatters and stays open. Rule out a torn globe, check vision and pupil, tell him not to blow his nose, and book him. Come back for falling vision or a hard, bulging eye.'}</Verdict>}
          {plan && <Button variant="outline" onClick={() => set(!kid)}>See the {kid ? 'adult' : 'child'}</Button>}
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">In that series 5 of 9 operated children vomited and 3 had a slow pulse. A head injury can sit beside it: see <Go id="head-injury">Head injury</Go>.</p>
    </Frame>
  );
}

export const TOOLS_EY: Record<string, () => ReactElement> = {
  'eye-desk': () => <EyeDesk />,
  'angle-closure': () => <AngleClosure />,
  'preseptal-orbital': () => <PreseptalOrbital />,
  'through-their-eyes': () => <ThroughTheirEyes />,
  'fundus-reader': () => <FundusReader />,
  'eye-probe': () => <EyeProbe />,
  'wash-clock': () => <WashClock />,
  'orbit-pressure': () => <OrbitPressure />,
  'stain-reader': () => <StainReader />,
  'trapdoor': () => <Trapdoor />,
};
