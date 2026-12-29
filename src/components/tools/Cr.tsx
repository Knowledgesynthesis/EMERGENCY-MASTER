/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Monitor } from '@/components/ed/Monitor';
import { Echo, EchoLine, Enhance, Sector, Shadow } from '@/components/ed/Ultrasound';
import { BODY_H, BODY_W, regions, type Shape } from '@/lib/body';
import { pathOf } from '@/lib/plot';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  GRADES, HEART_DX, PATHS, SLOTS, SOFT, VIEWS, arteryOpen, bladderMl, blob, bump, checksDue, clamp, crossAt, echoMicros, efClass, epssMm, epssWide, ivcIndex, ivcOf, kidCapacity, lossDb, makeEfast, makeHeart, makeLeg, makeRestraint, makeSoft, missingSlots, mitral, orderHours, reachCm, rng, shuffle, speakSec, squeeze, systolicScale, tip, tipPlace, veinOpen, viewPositive, wavelengthMm,
  type Efast, type HeartDx, type HeartState, type Host, type LegSite, type Path, type Slot, type SoftCase, type SoftKind, type View,
} from '@/lib/clinical/cr';

const RED = 'hsl(352 72% 50%)', AMBER = 'hsl(38 92% 45%)', GREEN = 'hsl(150 60% 36%)', BLUE = 'hsl(212 75% 52%)';
const INK = '#f4f6f8';
const Note = ({ children }: { children: ReactNode }) => <p className="mt-2 text-xs text-muted-foreground">{children}</p>;
function Pick({ on, tone, disabled, onClick, children, label }: { on?: boolean; tone?: 'ok' | 'bad'; disabled?: boolean; onClick: () => void; children: ReactNode; label?: string }) {
  return <button type="button" aria-label={label} aria-pressed={!!on} disabled={disabled} onClick={onClick} className={cn('min-w-0 rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'ok' && 'ring-2 ring-emerald-500', tone === 'bad' && 'ring-2 ring-rose-500', disabled && !on && !tone && 'opacity-60')}>{children}</button>;
}
const Score = ({ right, total }: { right: number; total: number }) => <span className="text-xs text-muted-foreground" aria-live="polite">Score {right} of {total}</span>;
function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs"><span className="text-muted-foreground">Try:</span>{items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}</div>;
}
/** Seeded guess-first game state. */
function useGame(start = 1) {
  const [seed, setSeed] = useState(start); const [guess, setGuess] = useState<string | null>(null); const [right, setRight] = useState(0); const [total, setTotal] = useState(0);
  return { seed, guess, right, total, answer: (g: string, ok: boolean) => { if (guess !== null) return; setGuess(g); setTotal((n) => n + 1); if (ok) setRight((n) => n + 1); }, next: () => { setSeed((s) => s + 1); setGuess(null); } };
}
/** Picks for a quiz: marks right and wrong after the guess. */
function Choices({ items, guess, right, onPick }: { items: { id: string; l: string }[]; guess: string | null; right: string; onPick: (id: string) => void }) {
  return <div className="flex flex-wrap gap-1.5">{items.map((i) => <Pick key={i.id} on={guess === i.id} disabled={guess !== null} tone={guess === null ? undefined : i.id === right ? 'ok' : guess === i.id ? 'bad' : undefined} onClick={() => onPick(i.id)}>{i.l}</Pick>)}</div>;
}
const RunButton = ({ clock }: { clock: ReturnType<typeof useClock> }) => <Button variant="outline" onClick={() => clock.setRunning(!clock.running)}>{clock.running ? <><Pause className="h-4 w-4" /> Freeze</> : <><Play className="h-4 w-4" /> Play</>}</Button>;

/* ───────────── pictures, all in the 300 x 240 frame of Sector ───────────── */
/** Depth zoom around the probe and gain as a veil. */
function Knobs({ native, depth, gain, children }: { native: number; depth: number; gain: number; children: ReactNode }) {
  const k = native / Math.max(1, depth);
  return <><g transform={`translate(150 16) scale(${k.toFixed(3)}) translate(-150 -16)`}>{children}</g>{gain > 50 && <rect width={300} height={240} fill="#fff" opacity={((gain - 50) / 50) * 0.62} />}{gain < 50 && <rect width={300} height={240} fill="#000" opacity={((50 - gain) / 50) * 0.85} />}</>;
}
const Tag = ({ x, y, children, end }: { x: number; y: number; children: string; end?: boolean }) => <text x={x} y={y} fontSize={11} fontWeight={600} fill={INK} stroke="#000" strokeWidth={2.5} paintOrder="stroke" textAnchor={end ? 'end' : 'start'}>{children}</text>;

/** Right (liver) or left (spleen) flank view. Head is to the left. */
function Flank({ left, fluid, chest, shift }: { left?: boolean; fluid: number; chest?: boolean; shift: number }) {
  const w = fluid >= 0.45 ? 5 + fluid * 13 : 0; const tipW = fluid > 0 ? 10 + fluid * 26 : 0;
  const organ = left ? 'M62,52 C100,18 168,22 196,74 C196,100 170,112 138,124 C108,138 78,150 66,140 C50,118 48,74 62,52Z' : 'M44,46 C92,-6 214,6 252,96 C246,112 212,112 178,124 C138,140 98,170 66,186 C42,150 32,88 44,46Z';
  const kx = left ? 178 : 176, ky = left ? 146 : 158;
  return (
    <g transform={`translate(${(1 - shift) * 62} 0)`}>
      <Echo level="dark" d="M-120,0 H420 V240 H-120Z" />
      {/* bowel gas and loops toward the feet */}
      <Echo level="mid" d="M240,60 C290,60 340,90 400,80 V240 H250 C268,190 262,130 240,60Z" o={0.55} /><EchoLine d="M286,112 C300,104 316,106 326,114" w={3} o={0.7} /><Shadow x={306} y={116} w={34} />
      {/* chest: gray haze of air, or black fluid */}
      <Echo level={chest ? 'anechoic' : 'mid'} o={chest ? 1 : 0.6} d="M-120,0 H40 C26,60 30,150 66,206 L40,240 H-120Z" />
      {!chest && [0, 1, 2, 3].map((i) => <EchoLine key={i} d={`M${-70 + i * 6},${40 + i * 44} C${-30 + i * 5},${50 + i * 44} ${0 + i * 8},${60 + i * 44} ${26 + i * 4},${44 + i * 44}`} w={3} o={0.16} />)}
      {/* spine: bright steps under the diaphragm; it goes on above it only through fluid */}
      {Array.from({ length: 11 }, (_, i) => i).filter((i) => chest || i >= 4).map((i) => <g key={i}><EchoLine d={`M${-62 + i * 34},212 q12,-9 24,0`} w={3.5} o={0.8} /><Shadow x={-50 + i * 34} y={214} w={18} /></g>)}
      <Echo level="mid" d={organ} edge="mid" /><path d={organ} fill="#fff" opacity={left ? 0.1 : 0.05} />
      {!left && <><Echo level="dark" d="M96,60 q22,-8 38,6 q-18,8 -38,-6Z" /><Echo level="dark" d="M150,78 q16,-2 26,10 q-18,2 -26,-10Z" /></>}
      <Echo level="dark" edge="bright" d={blob(kx, ky, left ? 60 : 64, 27, -20)} /><Echo level="mid" d={blob(kx, ky, left ? 54 : 58, 22, -20)} o={0.55} /><Echo level="bright" d={blob(kx, ky, 34, 8, -20)} o={0.8} />
      <EchoLine d="M40,20 C24,76 30,150 68,204" w={3.5} />
      {w > 0 && !left && <Echo level="anechoic" d={`M74,184 C112,162 142,${142 - w * 0.2} 180,${127 - w * 0.3} C210,115 238,108 252,96 L258,${98 + w * 0.7} C236,${112 + w * 0.55} 212,${116 + w * 0.6} 184,${127 + w * 0.6} C150,${142 + w * 0.6} 116,${164 + w * 0.5} 74,184Z`} />}
      {tipW > 0 && !left && <Echo level="anechoic" d={`M246,90 C256,96 ${262 + tipW},${92 - tipW * 0.2} ${268 + tipW},${108 + tipW * 0.3} C${252 + tipW * 0.6},${124 + tipW * 0.4} 244,${118 + tipW * 0.4} 236,110 C246,108 250,102 246,90Z`} />}
      {fluid > 0 && left && <Echo level="anechoic" d={`M58,54 C44,80 46,118 66,142 C${52 - fluid * 8},148 ${40 - fluid * 6},${120} ${40 - fluid * 5},92 C${38 - fluid * 4},66 48,40 72,${32 - fluid * 6} C${96},18 128,18 150,28 C118,24 80,32 58,54Z`} />}
      {w > 0 && left && <Echo level="anechoic" d={`M138,124 C166,114 194,104 197,78 L${204 + w * 0.6},${96 + w * 0.3} C198,${114 + w * 0.3} 168,${120 + w * 0.5} 142,${130 + w * 0.5}Z`} />}
    </g>
  );
}
/** Pelvis, cross-section. */
function Pelvis({ fluid }: { fluid: number }) {
  const f = fluid * 26;
  return (
    <>
      <Echo level="dark" d="M-60,0 H360 V240 H-60Z" /><Echo level="mid" d="M-60,0 H360 V40 C240,34 60,34 -60,40Z" o={0.7} />
      <Enhance x={150} y={122} w={130} />
      <Echo level="anechoic" edge="bright" d="M82,56 C110,42 190,42 218,56 C232,84 220,114 196,122 C166,130 134,130 104,122 C80,114 68,84 82,56Z" />
      {f > 0 && <Echo level="anechoic" d={`M66,${112} C88,134 120,138 150,138 C180,138 212,134 234,112 L${244},${126 + f * 0.3} C216,${142 + f} 190,${136 + f * 0.4} 172,${142 + f} C156,${140 + f * 0.6} 140,${142 + f} 124,${142 + f * 0.8} C104,${138 + f * 0.4} 84,${142 + f * 0.7} 58,${124 + f * 0.3}Z`} />}
      <Echo level="mid" edge="bright" d={blob(150, 166 + f * 0.6, 46, 22)} o={0.85} /><Echo level="bright" d={blob(150, 166 + f * 0.6, 20, 4)} o={0.6} />
      <EchoLine d={`M112,${212 + f * 0.2} C130,200 170,200 188,${212 + f * 0.2}`} w={3} o={0.7} /><Shadow x={150} y={214} w={60} />
    </>
  );
}
type HeartView = 'plax' | 'psax' | 'a4c' | 'subx';
/** Beating heart. phase 0..1 of one beat. */
function HeartPic({ view, s, phase }: { view: HeartView; s: HeartState; phase: number }) {
  const c = squeeze(phase); const k = 1 - (1 - systolicScale(s.ef)) * c; const m = mitral(phase); const e = s.fluid * 17; const rv = 0.5 + 0.7 * s.rv;
  const p = ((phase % 1) + 1) % 1; const dent = s.tight ? (p > 0.42 && p < 0.86 ? Math.sin((Math.PI * (p - 0.42)) / 0.44) : 0) : 0; const flat = clamp((s.rv - 0.6) / 0.4, 0, 1) * 0.45;
  const rk = 1 - 0.16 * c; const z = clamp(1.25 - 0.0045 * s.ef, 0.85, 1.2); const sway = s.fluid > 0.7 ? 3 * Math.sin(2 * Math.PI * phase) : 0;
  if (view === 'plax') {
    const ry = 4 + 21 * rv; const lvTop = 139 - 29 * z * k + flat * 14; const gap = 3 + epssMm(s.ef) * 1.3; const ty = 148 + (Math.min(142, lvTop + gap) - 148) * m;
    return (
      <>
        <Echo level="dark" d="M0,0 H300 V240 H0Z" /><Echo level="mid" d="M100,0 H200 L212,34 H88Z" o={0.6} />
        <Echo level="anechoic" edge="white" d={blob(134, 122, 100 + e, 70 + e, 6)} />
        <g transform={`translate(0 ${sway.toFixed(1)})`}>
          <Echo level="mid" d={blob(134, 122, 98, 68, 6)} /><Echo level="mid" d={blob(214, 136, 40, 46)} />
          <Echo level="anechoic" d={blob(118, 55 + ry, 60, ry * rk, 5, (d) => Math.max(0.1, 1 - 1.15 * dent * bump(d, 262, 58)))} />
          <Echo level="anechoic" d={blob(110, 139 + flat * 10, 62 * (0.45 + 0.55 * k), (29 * z - flat * 14) * k, 6)} />
          <Echo level="anechoic" d={blob(168, 146, 20, 17)} /><Echo level="anechoic" edge="mid" d={blob(212, 150, 30, 25 - 3 * (1 - c))} />
          <Echo level="anechoic" d="M164,110 C188,98 214,86 238,80 C256,80 262,96 252,104 C228,108 204,118 176,132Z" /><EchoLine d="M164,110 C188,98 214,86 238,80" w={2.5} o={0.8} /><EchoLine d="M180,130 C206,117 230,108 252,104" w={2.5} o={0.8} />
          <EchoLine d={c > 0.3 ? 'M184,103 L190,118' : 'M178,116 L196,110'} w={1.6} />
          <EchoLine d={`M181,129 Q${172},${(132 + (ty - 132) * 0.6).toFixed(1)} ${(162 - 16 * m).toFixed(1)},${ty.toFixed(1)}`} w={2.6} /><EchoLine d={`M178,172 Q168,166 ${(162 - 6 * m).toFixed(1)},${(150 + 12 * m).toFixed(1)}`} w={2.2} />
        </g>
        <Echo level="anechoic" edge="bright" d={blob(218, 204, 11, 11)} />
      </>
    );
  }
  if (view === 'psax') {
    const mod = (d: number) => 1 - flat * bump(d, 200, 62);
    return (
      <>
        <Echo level="dark" d="M0,0 H300 V240 H0Z" /><Echo level="mid" d="M104,0 H196 L208,36 H92Z" o={0.6} />
        <Echo level="anechoic" edge="white" d={blob(150, 126, 88 + e, 76 + e)} />
        <g transform={`translate(0 ${sway.toFixed(1)})`}>
          <Echo level="mid" d={blob(150, 126, 86, 74)} />
          <Echo level="anechoic" d={blob(117 + 5 * s.rv, 107, (22 + 24 * rv) * rk, 38 + 12 * rv, 24, (d) => Math.max(0.3, 1 - 0.62 * dent * bump(d, 200, 80)))} />
          <Echo level="mid" d={blob(170, 134, 58, 56, 0, mod)} edge="mid" /><path d={blob(170, 134, 58, 56, 0, mod)} fill="#fff" opacity={0.1} />
          <Echo level="anechoic" d={blob(170, 134, 40 * z * k, 38 * z * k, 0, mod)} />
          <Echo level="mid" d={blob(170 - 20 * k, 134 + 22 * k, 7, 7)} /><Echo level="mid" d={blob(170 + 22 * k, 134 + 20 * k, 7, 7)} />
        </g>
      </>
    );
  }
  if (view === 'a4c') {
    const up = c * (s.ef / 60) * 9; const rvr = Math.max(8, 30.6 * rv - 5.7) * rk; const lift = 14 * m;
    return (
      <>
        <Echo level="dark" d="M0,0 H300 V240 H0Z" />
        <Echo level="anechoic" edge="white" d={blob(150, 126, 74 + e, 88 + e * 0.8)} />
        <g transform={`translate(${sway.toFixed(1)} 0)`}>
          <Echo level="mid" d={blob(150, 126, 72, 86)} />
          <Echo level="anechoic" d={blob(182 + flat * 8, 106, (25 * z - flat * 8) * k, 50 * (0.6 + 0.4 * k))} /><Echo level="anechoic" d={blob(143 - rvr, 114, rvr, 42, -6, (d) => Math.max(0.1, 1 - 1.1 * dent * bump(d, 184, 56)))} />
          <Echo level="anechoic" d={blob(184, 178, 26, 20)} /><Echo level="anechoic" d={blob(118, 178, 24 + 4 * s.rv, 20, 0, (d) => Math.max(0.2, 1 - 0.8 * (s.tight ? c : 0) * bump(d, 170, 56)))} />
          <EchoLine d={`M160,${(156 - up).toFixed(1)} L${(181 - 8 * m).toFixed(1)},${(152 - up - lift).toFixed(1)} M208,${(156 - up).toFixed(1)} L${(185 + 9 * m).toFixed(1)},${(152 - up - lift).toFixed(1)}`} w={2.4} />
          <EchoLine d={`M95,${(156 - up * 1.3).toFixed(1)} L${(115 - 7 * m).toFixed(1)},${(153 - up * 1.3 - lift * 0.8).toFixed(1)} M142,${(156 - up * 1.3).toFixed(1)} L${(120 + 8 * m).toFixed(1)},${(153 - up * 1.3 - lift * 0.8).toFixed(1)}`} w={2.4} />
        </g>
      </>
    );
  }
  return (
    <>
      <Echo level="dark" d="M-60,0 H360 V240 H-60Z" /><Echo level="mid" d="M-60,0 H360 V30 C260,52 180,58 120,84 C80,102 40,150 -60,160Z" /><Echo level="dark" d="M108,44 q18,-6 34,4 q-18,8 -34,-4Z" />
      <Echo level="anechoic" edge="white" d={blob(166, 140, 98 + e, 60 + e, -16)} />
      <g transform={`translate(0 ${sway.toFixed(1)})`}>
        <Echo level="mid" d={blob(166, 140, 96, 58, -16)} />
        <Echo level="anechoic" d={blob(166, 111 + flat * 8, 54, (2 + 20 * rv) * rk, -18, (d) => Math.max(0.1, 1 - 1.15 * dent * bump(d, 262, 58)))} />
        <Echo level="anechoic" d={blob(192, 151 + flat * 8, 52 * (0.45 + 0.55 * k), 23 * z * k, -16)} />
        <Echo level="anechoic" d={blob(102, 148, 24, 20)} /><Echo level="anechoic" d={blob(128, 180, 22, 15, -10)} />
        <EchoLine d={`M124,132 L${(134 + 10 * m).toFixed(1)},${(134 - 8 * m).toFixed(1)} M116,166 L${(136 + 6 * m).toFixed(1)},${(150 + 6 * m).toFixed(1)}`} w={2.2} /><EchoLine d={`M146,168 L${(156 + 8 * m).toFixed(1)},${(166 - 5 * m).toFixed(1)}`} w={2.2} />
      </g>
    </>
  );
}
/** Front of the chest. edge: x where sliding starts (0 = all sliding, 300 = none). */
function LungPic({ edge, breath }: { edge: number; breath: number }) {
  const dx = breath * 14; const mark = [96, 116, 131, 158, 176, 197];
  return (
    <>
      <Echo level="mid" d="M0,14 H300 V240 H0Z" o={0.7} /><Echo level="bright" d="M0,14 H300 V22 H0Z" /><Echo level="dark" d="M0,34 H300 V62 H0Z" o={0.8} />
      {[42, 50, 57].map((y) => <EchoLine key={y} d={`M0,${y} C90,${y + 5} 200,${y - 4} 300,${y + 2}`} w={1} o={0.4} />)}
      <Echo level="mid" d="M0,88 H300 V240 H0Z" />
      <EchoLine d="M78,88 H222" w={3.5} /><EchoLine d="M84,162 H216" w={2} o={0.45} /><EchoLine d="M92,232 H208" w={2} o={0.25} />
      {mark.map((x, i) => { const live = x > edge; return <g key={x} opacity={live ? 0.85 : 0}><path d={`M${(x + dx).toFixed(1)},88 l-1.4,${18 + (i % 3) * 12} l2.8,0Z`} fill="#f4f6f8" opacity={0.45} /><EchoLine d={`M${(x + dx - 7).toFixed(1)},88 h9`} w={5} /></g>; })}
      <EchoLine d="M40,70 C54,58 70,60 80,74" w={4} /><Shadow x={60} y={74} w={44} /><EchoLine d="M220,74 C230,60 246,58 260,70" w={4} /><Shadow x={240} y={74} w={44} />
    </>
  );
}
/** M-mode strip: straight lines above the pleura, sand below when the lung slides. */
function MMode({ slides, point }: { slides: boolean; point?: boolean }) {
  const dots = useMemo(() => { const r = rng(77); return Array.from({ length: 420 }, (_, i) => ({ i, x: r() * 300, y: 34 + r() * 38, o: 0.25 + r() * 0.6 })); }, []);
  const title = point ? 'M-mode: sand and bars take turns, a lung point' : slides ? 'M-mode: seashore, the lung slides' : 'M-mode: bar code, no sliding';
  const sand = (x: number) => (point ? Math.floor(x / 60) % 2 === 0 : slides);
  return (
    <svg viewBox="0 0 300 76" className="mx-auto mt-1 h-auto w-full max-w-md" role="img" aria-label={title}><title>{title}</title><rect width={300} height={76} rx={6} fill="#101214" />
      {[6, 12, 18, 25].map((y) => <line key={y} x1={0} x2={300} y1={y} y2={y} stroke="#9aa1a8" strokeWidth={1.2} opacity={0.7} />)}<line x1={0} x2={300} y1={31} y2={31} stroke="#fff" strokeWidth={2.5} />
      {dots.filter((d) => sand(d.x)).map((d) => <rect key={d.i} x={d.x} y={d.y} width={2} height={1.4} fill="#e6eaee" opacity={d.o} />)}
      {[0, 1, 2, 3, 4].filter((b) => !sand(b * 60 + 30)).map((b) => <g key={b}>{[37, 43, 49, 55, 61, 67, 73].map((y) => <line key={y} x1={b * 60} x2={b * 60 + 60} y1={y} y2={y} stroke="#c3c9cf" strokeWidth={1.4} opacity={0.75} />)}</g>)}
    </svg>
  );
}

/* ───────────── efast-trainer ───────────── */
const drawShape = (s: Shape, k: number) => { const transform = s.rot ? `rotate(${s.rot[0]} ${s.rot[1]} ${s.rot[2]})` : undefined; return s.t === 'r' ? <rect key={k} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} transform={transform} /> : <ellipse key={k} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} transform={transform} />; };
function ProbeMap({ host, at, calls, onPick }: { host: Host; at: View; calls: Partial<Record<View, boolean>>; onPick: (v: View) => void }) {
  const rs = regions(host, 'front'); const box = (id: string) => { const s = rs.find((r) => r.id === id)?.shapes[0]; return s && s.t === 'r' ? s : { x: 45, y: 60, w: 40, h: 40 }; };
  const ch = box('chest'), gr = box('groin'); const c = BODY_W / 2; const low = ch.y + ch.h;
  const spot: Record<View, [number, number]> = { lungR: [c - ch.w * 0.25, ch.y + ch.h * 0.38], lungL: [c + ch.w * 0.25, ch.y + ch.h * 0.38], ruq: [ch.x + 1, low + 2], luq: [ch.x + ch.w - 1, low - 1], heart: [c, low + 3], pelvis: [c, gr.y + 1] };
  const title = 'Mannequin with six places for the probe';
  return (
    <svg viewBox={`8 0 ${BODY_W - 16} ${BODY_H * 0.72}`} className="mx-auto h-auto w-full max-w-[210px]" role="group" aria-label={title}><title>{title}</title>
      <g className="fill-muted stroke-border" strokeWidth={0.8}>{rs.map((r) => <g key={r.id}>{r.shapes.map(drawShape)}</g>)}</g>
      {VIEWS.map((v, i) => { const [x, y] = spot[v.id]; const on = v.id === at; const call = calls[v.id]; return (
        <g key={v.id} role="button" tabIndex={0} aria-label={`Probe on ${v.name}`} aria-pressed={on} className="cursor-pointer outline-none" onClick={() => onPick(v.id)} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onPick(v.id); } }}>
          <circle cx={x} cy={y} r={7.6} fill={on ? BLUE : 'hsl(var(--card))'} stroke={call === undefined ? BLUE : call ? RED : GREEN} strokeWidth={2} />
          <text x={x} y={y + 3} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={on ? '#fff' : 'hsl(var(--foreground))'}>{call === undefined ? i + 1 : call ? '+' : '−'}</text>
        </g>); })}
      <text x={14} y={12} fontSize={7.5} className="fill-current text-muted-foreground">patient’s right</text>
    </svg>
  );
}
function EfastPic({ c, view, shift, depth, gain, t }: { c: Efast; view: View; shift: number; depth: number; gain: number; t: number }) {
  const v = VIEWS.find((x) => x.id === view)!; const kid = c.host === 'child'; const native = kid ? Math.round(v.depth * 0.6) : v.depth; const beat = c.hr / 60;
  const lung = view === 'lungR' || view === 'lungL'; const air = (view === 'lungR' && c.air === 'R') || (view === 'lungL' && c.air === 'L');
  const title = `${v.name}, ${depth} centimeters deep`;
  return (
    <>
      <Sector probe={lung ? 'linear' : 'curved'} depthCm={depth} title={title} background="dark" overlay={<circle cx={lung ? 32 : 88} cy={14} r={4} fill={BLUE} />}>
        <Knobs native={native} depth={depth} gain={gain}>
          {view === 'ruq' && <Flank fluid={c.fluid.ruq} chest={c.hemothorax} shift={shift} />}{view === 'luq' && <Flank left fluid={c.fluid.luq} shift={shift} />}{view === 'pelvis' && <Pelvis fluid={c.fluid.pelvis} />}
          {view === 'heart' && <HeartPic view="subx" s={{ ef: c.unstable ? 72 : 62, rv: 0.3, fluid: c.fluid.heart, tight: c.fluid.heart > 0, hr: c.hr }} phase={t * beat} />}
          {lung && <LungPic edge={air ? 300 : 0} breath={Math.sin((t * Math.PI * 2 * c.rr) / 60)} />}
        </Knobs>
      </Sector>
      {lung && <MMode slides={!air} />}
    </>
  );
}
function EfastTrainer() {
  const [host, setHost] = useState<Host>('adult'); const [seed, setSeed] = useState(6); const [view, setView] = useState<View>('ruq'); const [shift, setShift] = useState<'0' | '1' | '2'>('1'); const [depth, setDepth] = useState(16); const [gain, setGain] = useState(50);
  const [calls, setCalls] = useState<Partial<Record<View, boolean>>>({}); const [path, setPath] = useState<Path | null>(null); const [score, setScore] = useState([0, 0]);
  const clock = useClock({ start: true }); const c = useMemo(() => makeEfast(seed, host), [seed, host]);
  const nat = (v: View, h: Host) => { const d = VIEWS.find((x) => x.id === v)!.depth; return h === 'child' ? Math.round(d * 0.6) : d; };
  const go = (v: View) => { setView(v); setDepth(nat(v, host)); }; const reset = (s: number, h: Host) => { setSeed(s); setHost(h); setCalls({}); setPath(null); setView('ruq'); setShift('1'); setDepth(nat('ruq', h)); setGain(50); };
  const lung = view === 'lungR' || view === 'lungL'; const V = VIEWS.find((x) => x.id === view)!; const flank = view === 'ruq' || view === 'luq'; const n = nat(view, host);
  const missed = VIEWS.filter((v) => calls[v.id] !== undefined && calls[v.id] !== viewPositive(c, v.id)); const unseen = VIEWS.filter((v) => calls[v.id] === undefined && viewPositive(c, v.id));
  const decide = (p: Path) => { if (path) return; setPath(p); setScore(([a, b]) => [a + (p === c.path ? 1 : 0), b + 1]); };
  return (
    <Frame id="efast-trainer" title="Run the eFAST" sub="Place the probe, slide it, set depth and gain, call each view, then choose what happens next" src={['cr-merck', 'cr-branney', 'cr-lobo', 'cr-fast']}>
      <div className="mb-3 flex flex-wrap items-end gap-2"><div className="min-w-0 flex-1"><Segmented label="Patient" value={host} onChange={(h) => reset(seed, h)} options={[{ v: 'adult', l: 'Adult' }, { v: 'child', l: 'Child, 7 y' }]} /></div><Button variant="outline" onClick={() => reset(seed + 1, host)}><Shuffle className="h-4 w-4" /> New patient</Button></div>
      <p className="mb-2 rounded-xl bg-muted/60 p-2.5 text-sm font-medium">{c.story}</p>
      <div className="grid gap-3 md:grid-cols-[1fr_1.7fr]">
        <div className="min-w-0"><ProbeMap host={host} at={view} calls={calls} onPick={go} /><Monitor v={{ hr: c.hr, sbp: c.sbp, dbp: c.dbp, spo2: c.spo2, rr: c.rr }} alarm={{ hr: c.unstable, bp: c.unstable, spo2: c.spo2 < 92, rr: c.unstable }} /></div>
        <div className="min-w-0 space-y-2">
          <div className="text-sm"><b>{V.name}.</b> <span className="text-muted-foreground">{V.ask}</span></div>
          <EfastPic c={c} view={view} shift={Number(shift)} depth={depth} gain={gain} t={clock.t} />
          {flank && <Segmented label="Slide the probe" value={shift} onChange={setShift} options={[{ v: '0', l: 'To the head' }, { v: '1', l: 'Middle' }, { v: '2', l: 'To the feet' }]} />}
          <div className="grid grid-cols-2 gap-3"><Slider label="Depth" value={clamp(depth, Math.round(n * 0.6), n * 2)} min={Math.round(n * 0.6)} max={n * 2} unit=" cm" onChange={setDepth} /><Slider label="Gain" value={gain} min={10} max={95} unit="%" onChange={setGain} /></div>
          <div className="flex flex-wrap items-center gap-1.5"><Pick on={calls[view] === true} onClick={() => setCalls({ ...calls, [view]: true })} disabled={!!path}>{lung ? 'Air: no sliding' : 'Positive'}</Pick><Pick on={calls[view] === false} onClick={() => setCalls({ ...calls, [view]: false })} disabled={!!path}>{lung ? 'Slides' : 'Clean'}</Pick><RunButton clock={clock} /></div>
          {(gain > 70 || gain < 30) && <p className="text-xs text-muted-foreground">{gain > 70 ? 'Too much gain: black fluid turns gray and disappears.' : 'Too little gain: everything looks like fluid.'}</p>}
        </div>
      </div>
      <div className="mt-3"><div className="mb-1 flex justify-between text-sm font-medium"><span>What happens next?</span><Score right={score[0]} total={score[1]} /></div><Choices items={(Object.keys(PATHS) as Path[]).map((p) => ({ id: p, l: PATHS[p] }))} guess={path} right={c.path} onPick={(p) => decide(p as Path)} /></div>
      {path && <div className="mt-3"><Verdict tone={path === c.path ? 'ok' : 'stop'} title={path === c.path ? 'Right path.' : `Better: ${PATHS[c.path].toLowerCase()}.`}>{c.why}{c.ml > 0 && c.path !== 'watch' && ` About ${c.ml} mL lies in the belly.`}{c.hemothorax && ' The right base also shows blood: the spine is visible above the diaphragm.'}{missed.length > 0 && ` Misread: ${missed.map((v) => v.name.toLowerCase()).join(', ')}.`}{unseen.length > 0 && ` Never called, yet positive: ${unseen.map((v) => v.name.toLowerCase()).join(', ')}.`}</Verdict></div>}
      <Note>In the flank views the head is on the left. Small collections show at the liver tip first: slide to the feet. Pictures are generated, not patient scans.</Note>
    </Frame>
  );
}

/* ───────────── physics-lab ───────────── */
type Target = 'fluid' | 'stone' | 'gas' | 'mirror' | 'edge';
const TARGETS: { v: Target; l: string; t: string }[] = [
  { v: 'fluid', l: 'Fluid', t: 'Enhancement. Fluid takes little from the beam, so tissue behind it looks brighter. It tells you: this is liquid.' }, { v: 'stone', l: 'Stone', t: 'Clean shadow. Stone and bone send the sound back or absorb it. Behind them the picture is black.' },
  { v: 'gas', l: 'Gas', t: 'Reverberation and dirty shadow. Sound bounces between gas and probe and draws evenly spaced false lines.' }, { v: 'mirror', l: 'Diaphragm', t: 'Mirror. The curved diaphragm throws the beam back into the liver, so liver appears a second time where lung should be.' }, { v: 'edge', l: 'Round edge', t: 'Edge shadow. The beam bends at the side of a round structure, and a thin dark line falls from each side.' },
];
function PhysicsLab() {
  const [mhz, setMhz] = useState(5); const [cm, setCm] = useState(6); const [gain, setGain] = useState(50); const [target, setTarget] = useState<Target>('fluid');
  const depth = cm <= 3 ? 5 : cm <= 7 ? 10 : 16; const y = 16 + (cm / depth) * 208; const reach = reachCm(mhz); const blur = clamp(3.2 - mhz * 0.26, 0, 3); const seen = clamp(1.25 - cm / reach, 0, 1); const deadY = 16 + (Math.min(depth, reach) / depth) * 208;
  const pts = Array.from({ length: 33 }, (_, i) => ({ x: i / 2, y: Math.max(0, 100 - lossDb(mhz, i / 2)) }));
  const T = TARGETS.find((x) => x.v === target)!;
  return (
    <Frame id="physics-lab" title="Physics lab" sub="Change the sound, move the target, and see where each false picture comes from" src={['cr-physics', 'cr-loss']}>
      <Presets items={[{ l: 'Vein, 10 MHz at 1 cm', v: [10, 1, 'fluid'] as const }, { l: 'Gallstone, 3.5 MHz at 7 cm', v: [3.5, 7, 'stone'] as const }, { l: 'Liver dome, 3 MHz at 12 cm', v: [3, 12, 'mirror'] as const }]} onPick={([f, d, k]) => { setMhz(f); setCm(d); setTarget(k); }} />
      <Segmented value={target} onChange={setTarget} options={TARGETS.map((x) => ({ v: x.v, l: x.l }))} label="Target in the beam" />
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0">
          <Sector probe={mhz >= 7 ? 'linear' : 'curved'} depthCm={depth} title={`${T.l} at ${cm} centimeters with ${mhz} megahertz`} background="mid">
            <Knobs native={16} depth={16} gain={gain}>
              <Echo level="mid" d="M0,0 H300 V240 H0Z" />{[50, 88, 131, 176, 214].map((yy, i) => <EchoLine key={yy} d={`M0,${yy} C90,${yy + 6 - i * 2} 210,${yy - 5} 300,${yy + 3}`} w={1 + blur * 0.8} o={0.3} />)}
              <g opacity={seen} style={blur > 0.2 ? { filter: `blur(${blur.toFixed(1)}px)` } : undefined}>
                {target === 'fluid' && <><Enhance x={150} y={y + 12} w={54} /><Echo level="anechoic" edge="bright" d={blob(150, y, 30, 15)} /></>}
                {target === 'stone' && <><Shadow x={150} y={y + 2} w={30} /><EchoLine d={`M136,${y} Q150,${y - 9} 164,${y}`} w={5} /></>}
                {target === 'gas' && <><Shadow x={150} y={y + 2} w={44} /><Echo level="mid" d={`M128,${y} H172 L182,240 H118Z`} o={0.45} /><EchoLine d={`M130,${y} H170`} w={5} />{[1, 2, 3, 4].map((i) => <EchoLine key={i} d={`M${132 - i},${(y + i * 17).toFixed(1)} H${168 + i}`} w={3} o={0.7 / i} />)}</>}
                {target === 'mirror' && <><Echo level="bright" d={blob(118, Math.max(30, y - 34), 11, 8)} o={0.8} /><EchoLine d={`M40,${y + 20} Q150,${y - 40} 262,${y + 14}`} w={4.5} /><Echo level="bright" d={blob(118, y + 26, 11, 8)} o={0.4} /></>}
                {target === 'edge' && <><Echo level="dark" edge="bright" d={blob(150, y, 28, 18)} /><path d={`M121,${y} L124,${y} L112,240 L105,240Z M176,${y} L179,${y} L195,240 L188,240Z`} fill="#000" opacity={0.8} /></>}
              </g>
              {deadY < 224 && <rect x={0} y={deadY} width={300} height={240 - deadY} fill="#000" opacity={0.75} />}
            </Knobs>
          </Sector>
          <p className="mt-2 text-sm" aria-live="polite">{T.t}</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Frequency" value={mhz} min={2} max={15} step={0.5} unit=" MHz" onChange={setMhz} /><Slider label="Depth of the target" value={cm} min={1} max={14} step={0.5} unit=" cm" onChange={setCm} /><Slider label="Gain" value={gain} min={10} max={95} unit="%" onChange={setGain} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3"><Stat label="Wavelength" value={`${wavelengthMm(mhz).toFixed(2)} mm`} /><Stat label="Echo is back after" value={`${Math.round(echoMicros(cm))} µs`} /><Stat label="Lost on the way" value={`${Math.round(lossDb(mhz, cm))} dB`} tone={cm > reach ? RED : undefined} /></div>
          <Plot w={320} h={150} x={[0, 16]} y={[0, 100]} xLabel="depth, cm" yLabel="range left, dB" xTicks={[0, 4, 8, 12, 16]} yTicks={[0, 50, 100]} title="Range left for the echo at each depth, in decibels">{(sx, sy) => <><path d={pathOf(pts.map((p) => [p.x, p.y] as [number, number]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.5} /><circle cx={sx(cm)} cy={sy(Math.max(0, 100 - lossDb(mhz, cm)))} r={5} fill={cm > reach ? RED : BLUE} /></>}</Plot>
          <Verdict tone={cm > reach ? 'stop' : blur > 1.6 ? 'warn' : 'ok'} title={cm > reach ? 'Too deep for this frequency.' : blur > 1.6 ? 'Deep enough, but coarse.' : 'Good match.'}>{cm > reach ? `At ${mhz} MHz the usable range in this model ends near ${reach.toFixed(0)} cm. Choose a lower frequency; gain cannot bring back an echo that never returned.` : blur > 1.6 ? 'Details smaller than a millimeter blur. For skin and veins choose 7 MHz or more.' : 'The echo is strong enough and the detail is fine enough for this depth.'}</Verdict>
        </div>
      </div>
      <Note>Model: 1,540 m/s; about 1 dB lost per cm of depth per MHz; a machine that uses a range of 100 dB.</Note>
    </Frame>
  );
}

/* ───────────── heart-windows ───────────── */
const HV: { v: HeartView; l: string; tip: string }[] = [
  { v: 'plax', l: 'Parasternal long', tip: 'Left of the breastbone, 3rd to 4th space. Right ventricle on top, left ventricle to the left, aorta and left atrium to the right. The round vessel below is the descending aorta.' }, { v: 'psax', l: 'Short axis', tip: 'Turn 90 degrees. The left ventricle is a ring with two muscle heads, the right ventricle a crescent on its side.' },
  { v: 'a4c', l: 'Apical four-chamber', tip: 'From the tip. Left side of the heart is on the right of the screen. The best view to compare the two ventricles.' }, { v: 'subx', l: 'Below the xiphoid', tip: 'Through the liver. Fluid shows first between liver and right ventricle. The view for arrest and trauma.' },
];
function IvcPic({ s, phase }: { s: HeartState; phase: number }) {
  const v = ivcOf(s); const w = (v.max - (v.max - v.min) * (0.5 - 0.5 * Math.cos(2 * Math.PI * phase))) * 17; const title = `Vena cava ${v.max.toFixed(1)} centimeters, ${Math.round(ivcIndex(v.max, v.min) * 100)} percent collapse with a sniff`;
  return (
    <svg viewBox="0 0 300 110" className="mx-auto h-auto w-full max-w-md" role="img" aria-label={title}><title>{title}</title><rect width={300} height={110} rx={8} fill="#101214" /><rect x={6} y={6} width={288} height={98} rx={6} fill="#43494e" />
      <path d={`M6,${60 - w / 2} H190 C214,${58 - w / 2} 224,28 250,24 H294 V96 H250 C226,94 214,${64 + w / 2} 190,${60 + w / 2} H6Z`} fill="#050607" stroke="#b4babf" strokeWidth={2} />
      <Tag x={14} y={20}>vena cava</Tag><Tag x={284} y={50} end>right atrium</Tag><Tag x={14} y={100}>{`sniff: ${Math.round(ivcIndex(v.max, v.min) * 100)}% collapse`}</Tag></svg>
  );
}
function HeartWindows() {
  const [mode, setMode] = useState<'set' | 'quiz'>('set'); const [view, setView] = useState<HeartView>('plax'); const g = useGame(3); const clock = useClock({ start: true });
  const [own, setOwn] = useState<HeartState>({ ef: 60, rv: 0.3, fluid: 0, tight: false, hr: 76 }); const [names, setNames] = useState(true);
  const q = useMemo(() => makeHeart(g.seed), [g.seed]); const s = mode === 'quiz' ? q.s : own; const phase = (clock.t * s.hr) / 60; const show = mode === 'set' || g.guess !== null; const V = HV.find((x) => x.v === view)!; const mm = epssMm(s.ef); const iv = ivcOf(s);
  const label = names && show;
  return (
    <Frame id="heart-windows" title="Four windows on a beating heart" sub="Change the squeeze, the right side and the fluid, then read hearts you have not seen" src={['cr-ase', 'cr-epss', 'cr-tamp']}>
      <Segmented value={mode} onChange={setMode} options={[{ v: 'set', l: 'Build a heart' }, { v: 'quiz', l: 'Read a heart' }]} />
      <div className="mt-2"><Segmented value={view} onChange={setView} options={HV.map((x) => ({ v: x.v, l: x.l }))} /></div>
      <div className="mt-3 grid gap-3 md:grid-cols-[1.35fr_1fr]">
        <div className="min-w-0">
          <Sector probe="phased" depthCm={16} title={`${V.l} view of a generated heart`} background="dark" overlay={label ? <g>
            {view === 'plax' && <><Tag x={92} y={80}>RV</Tag><Tag x={84} y={140}>LV</Tag><Tag x={204} y={156}>LA</Tag><Tag x={202} y={104}>Ao</Tag></>}{view === 'psax' && <><Tag x={90} y={102}>RV</Tag><Tag x={162} y={138}>LV</Tag></>}
            {view === 'a4c' && <><Tag x={108} y={122}>RV</Tag><Tag x={174} y={116}>LV</Tag><Tag x={108} y={186}>RA</Tag><Tag x={176} y={186}>LA</Tag></>}{view === 'subx' && <><Tag x={112} y={34}>liver</Tag><Tag x={158} y={112}>RV</Tag><Tag x={196} y={154}>LV</Tag><Tag x={92} y={154}>RA</Tag></>}
          </g> : undefined}><HeartPic view={view} s={s} phase={phase} /></Sector>
          <IvcPic s={s} phase={clock.t / 4} />
          <div className="mt-2 flex flex-wrap items-center gap-2"><RunButton clock={clock} />{mode === 'set' && <Pick on={names} onClick={() => setNames(!names)}>Names</Pick>}<span className="text-xs text-muted-foreground">Heart rate {s.hr}</span></div>
          <p className="mt-2 text-xs text-muted-foreground">{V.tip}</p>
        </div>
        <div className="min-w-0 space-y-3">
          {mode === 'set' ? <>
            <Presets items={[{ l: 'Normal', v: { ef: 60, rv: 0.3, fluid: 0, tight: false, hr: 76 } }, { l: 'Failing', v: { ef: 18, rv: 0.4, fluid: 0, tight: false, hr: 108 } }, { l: 'Bleeding', v: { ef: 80, rv: 0.15, fluid: 0, tight: false, hr: 134 } }, { l: 'Tamponade', v: { ef: 64, rv: 0.3, fluid: 0.85, tight: true, hr: 126 } }, { l: 'Child, 6 y', v: { ef: 65, rv: 0.3, fluid: 0, tight: false, hr: 98 } }]} onPick={setOwn} />
            <Slider label="Ejection fraction" value={own.ef} min={10} max={85} unit="%" onChange={(ef) => setOwn({ ...own, ef })} /><Slider label="Size of the right ventricle" value={Math.round(own.rv * 100)} min={0} max={100} unit="%" onChange={(x) => setOwn({ ...own, rv: x / 100 })} />
            <Slider label="Fluid around the heart" value={Math.round(own.fluid * 100)} min={0} max={100} unit="%" onChange={(x) => setOwn({ ...own, fluid: x / 100, tight: own.tight && x > 0 })} /><Slider label="Heart rate" value={own.hr} min={45} max={180} unit="/min" onChange={(hr) => setOwn({ ...own, hr })} />
            <Toggle label="The fluid came fast: high pressure in the sac" on={own.tight} onChange={(tight) => setOwn({ ...own, tight, fluid: tight ? Math.max(0.3, own.fluid) : own.fluid })} />
          </> : <><div className="flex justify-between text-sm font-medium"><span>What do you see?</span><Score right={g.right} total={g.total} /></div><p className="text-xs text-muted-foreground">Look through all four windows and the vena cava before you answer.</p>
            <Choices items={(Object.keys(HEART_DX) as HeartDx[]).map((k) => ({ id: k, l: HEART_DX[k].l }))} guess={g.guess} right={q.dx} onPick={(id) => g.answer(id, id === q.dx)} /></>}
          {show && <>
            <div className="grid grid-cols-2 gap-2"><Stat label="Squeeze" value={efClass(s.ef)} tone={s.ef <= 30 ? RED : s.ef < 50 ? AMBER : undefined} /><Stat label="Leaflet to septum" value={`${mm.toFixed(0)} mm`} tone={epssWide(mm) ? RED : GREEN} /></div>
            {mode === 'quiz' ? <Verdict tone={g.guess === q.dx ? 'ok' : 'stop'} title={HEART_DX[q.dx].l}>{HEART_DX[q.dx].why}</Verdict> : <Verdict tone={s.tight ? 'stop' : s.ef <= 30 || s.rv > 0.7 || s.fluid > 0 ? 'warn' : 'ok'} title={s.tight ? 'The right side caves in while the mitral valve is open.' : s.ef <= 30 ? 'The pump is weak.' : s.rv > 0.7 ? 'The right side is as large as the left.' : s.fluid > 0 ? 'Fluid, but the heart still fills.' : s.ef > 70 ? 'The walls nearly touch.' : 'Nothing alarming.'}>{s.tight ? `With a vena cava of ${iv.max.toFixed(1)} cm that hardly moves, this is tamponade in a patient with low pressure.` : epssWide(mm) ? 'A gap over 7 mm caught every ejection fraction of 30% or less, but about half of the hearts above 30% also crossed it.' : s.rv > 0.7 ? HEART_DX.right.why : s.fluid > 0 ? HEART_DX.effusion.why : s.ef > 70 ? HEART_DX.hyper.why : 'A small gap argues against severe pump failure.'}</Verdict>}
          </>}
          {mode === 'quiz' && g.guess !== null && <Button onClick={g.next}><Shuffle className="h-4 w-4" /> Next heart</Button>}
        </div>
      </div>
      <Note>Model heart. The gap in millimeters follows a straight line drawn through 7 mm at 40%; a real gap scatters widely.</Note>
    </Frame>
  );
}

/* ───────────── squeeze-the-vein ───────────── */
const LEG: Record<LegSite, { l: string; sub: string; y: number }> = { groin: { l: 'Groin', sub: 'common femoral vein, beside the artery', y: 34 }, thigh: { l: 'Mid thigh', sub: 'femoral vein, below the artery', y: 92 }, knee: { l: 'Back of the knee', sub: 'popliteal vein, on top of the artery', y: 150 } };
function LegPic({ site, seen, onPick }: { site: LegSite; seen: LegSite[]; onPick: (s: LegSite) => void }) {
  const title = 'Leg veins with three places to press';
  return (
    <svg viewBox="0 0 166 215" className="mx-auto h-auto w-full max-w-[185px]" role="group" aria-label={title}><title>{title}</title>
      <path d="M22,6 H104 C106,50 98,100 90,140 C92,170 86,196 80,212 H46 C38,190 34,166 38,140 C28,96 20,50 22,6Z" className="fill-muted stroke-border" strokeWidth={1} />
      <path d="M72,6 C70,40 68,90 64,146 C62,166 58,180 54,210 M65,150 C68,170 70,184 72,210 M64,160 C64,178 63,192 63,210" fill="none" stroke="hsl(212 60% 48%)" strokeWidth={5} strokeLinecap="round" /><path d="M71,38 C84,50 90,70 88,104" fill="none" stroke="hsl(212 60% 62%)" strokeWidth={3} /><path d="M71,46 C58,56 52,70 50,86" fill="none" stroke="hsl(212 60% 48%)" strokeWidth={4} />
      {(Object.keys(LEG) as LegSite[]).map((k, i) => <g key={k} role="button" tabIndex={0} aria-label={`Press at: ${LEG[k].l}`} aria-pressed={k === site} className="cursor-pointer outline-none" onClick={() => onPick(k)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(k); } }}><rect x={46} y={LEG[k].y - 6} width={44} height={12} rx={6} fill={k === site ? BLUE : 'hsl(var(--card))'} stroke={seen.includes(k) ? GREEN : BLUE} strokeWidth={2} /><text x={68} y={LEG[k].y + 3.5} textAnchor="middle" fontSize={9} fontWeight={700} fill={k === site ? '#fff' : 'hsl(var(--foreground))'}>{seen.includes(k) ? '✓' : i + 1}</text></g>)}
      <text x={108} y={74} fontSize={9} className="fill-current text-muted-foreground">great</text><text x={108} y={84} fontSize={9} className="fill-current text-muted-foreground">saphenous</text>
    </svg>
  );
}
function SqueezeVein() {
  const g = useGame(5); const [site, setSite] = useState<LegSite>('groin'); const [press, setPress] = useState(0); const [seen, setSeen] = useState<LegSite[]>([]); const leg = useMemo(() => makeLeg(g.seed), [g.seed]);
  const clot = leg.clot === site; const vo = veinOpen(press, clot); const ao = arteryOpen(press); const vh = Math.max(2, 25 * vo); const right = leg.clot ?? 'none';
  const vx = site === 'groin' ? 172 : site === 'thigh' ? 146 : 150, vy = site === 'groin' ? 112 : site === 'thigh' ? 148 : 92; const ax = site === 'groin' ? 116 : 150, ay = site === 'groin' ? 108 : site === 'thigh' ? 100 : 142; const down = press * 0.16;
  const push = (v: number) => { setPress(v); if (v >= 60 && !seen.includes(site)) setSeen([...seen, site]); };
  const next = () => { g.next(); setSite('groin'); setPress(0); setSeen([]); };
  return (
    <Frame id="squeeze-the-vein" title="Squeeze the vein" sub="Press until the artery dents. A healthy vein closes; a clotted one stays open" src={['cr-dvthow', 'cr-dvt23', 'cr-dvtiso']}>
      <p className="mb-2 rounded-xl bg-muted/60 p-2.5 text-sm font-medium">{leg.story}</p>
      <div className="grid gap-3 sm:grid-cols-[1fr_1.9fr]">
        <LegPic site={site} seen={seen} onPick={(k) => { setSite(k); setPress(0); }} />
        <div className="min-w-0 space-y-2">
          <div className="text-sm"><b>{LEG[site].l}:</b> <span className="text-muted-foreground">{LEG[site].sub}</span></div>
          <Sector probe="linear" depthCm={4} title={`${LEG[site].l}, probe pressure ${press} percent`} background="mid" overlay={<><Tag x={ax - 44} y={ay + 24}>artery</Tag><Tag x={vx + 28} y={vy + 22 - down * 0.4}>vein</Tag></>}>
            <Echo level="mid" d="M0,0 H300 V240 H0Z" /><Echo level="bright" d={`M0,14 H300 V${22} H0Z`} /><Echo level="dark" d={`M0,${50 - down * 0.4} H300 V${78 - down * 0.7} H0Z`} o={0.6} />{[58, 66, 74, 170, 186, 206].map((y) => <EchoLine key={y} d={`M0,${y - down * 0.6} C80,${y + 5 - down * 0.7} 210,${y - 5 - down * 0.7} 300,${y - down * 0.6}`} w={1.2} o={0.4} />)}
            <Enhance x={vx} y={vy + 6} w={clot ? 30 : 40 * vo + 2} />
            <Echo level="anechoic" edge="white" d={blob(ax, ay - down * 0.3, 17 + (1 - ao) * 6, 17 * ao)} />
            <Echo level={clot && leg.clotGray ? 'mid' : 'anechoic'} edge="bright" d={blob(vx, vy - down * 0.4 - (25 - vh) * 0.2, 25 + (1 - vo) * 9, vh)} />{clot && leg.clotGray && <Echo level="bright" d={blob(vx - 3, vy - down * 0.4, 13, 7)} o={0.35} />}
            {site === 'groin' && <Echo level="anechoic" edge="bright" d={blob(214, 78 - down * 0.5, 9, Math.max(1.5, 7 * veinOpen(press, false)))} />}
          </Sector>
          <Slider label="Pressure on the probe" value={press} min={0} max={100} unit="%" onChange={push} />
          <p className="text-xs" aria-live="polite">{press < 60 ? 'Not enough yet: the artery is still round.' : clot ? 'The artery dents, the vein does not close.' : 'The artery dents and the vein is a flat line. Open here.'}</p>
        </div>
      </div>
      <div className="mt-3"><div className="mb-1 flex justify-between text-sm font-medium"><span>Where is the clot?</span><Score right={g.right} total={g.total} /></div><Choices items={[...(Object.keys(LEG) as LegSite[]).map((k) => ({ id: k as string, l: LEG[k].l })), { id: 'none', l: 'No clot at these places' }]} guess={g.guess} right={right} onPick={(id) => g.answer(id, id === right)} /></div>
      {g.guess !== null && <div className="mt-3 space-y-2"><Verdict tone={g.guess === right ? 'ok' : 'stop'} title={leg.clot ? `Clot at: ${LEG[leg.clot].l.toLowerCase()}.` : 'All three places closed.'}>{leg.clot === 'thigh' ? 'A scan of groin and knee alone would have missed this one. Isolated thigh clots made up 6.3% of all clots in one ED series.' : leg.clot ? `${leg.clotGray ? 'The clot is gray here' : 'This clot is black, like flowing blood'}: only pressure shows it. Groin and knee together find most clots.` : 'A limited scan still misses about 4%. If your suspicion is real, add a D-dimer or repeat in 7 days.'}{seen.length < 3 && ` You pressed hard enough at ${seen.length} of 3 places.`}</Verdict><Button onClick={next}><Shuffle className="h-4 w-4" /> Next leg</Button></div>}
      <Note>Teaching game: clots in the thigh alone appear here far more often than in life.</Note>
    </Frame>
  );
}

/* ───────────── needle-to-vein ───────────── */
function NeedleToVein() {
  const [plane, setPlane] = useState<'short' | 'long'>('short'); const [angle, setAngle] = useState(35); const [len, setLen] = useState(9); const [probe, setProbe] = useState(8); const [off, setOff] = useState(0); const [top, setTop] = useState(6); const [width, setWidth] = useState(5);
  const p = tip(len, angle); const place = tipPlace(p.z, top, width); const hit = crossAt(probe, len, angle); const isTip = hit !== null && p.x - probe < 1; const S = 9; const Y = (z: number) => 34 + z * S; const X = (x: number) => 30 + x * S; const inPlane = Math.abs(off) <= 1; const veinSeen = Math.abs(off) <= width / 2;
  const uy = (z: number) => 22 + z * 9.2; const ux = (x: number) => 50 + x * 7.4;
  const tone = place === 'in' ? 'ok' : place === 'through' ? 'stop' : 'info';
  return (
    <Frame id="needle-to-vein" title="Needle to vein" sub="The same needle seen from the side and on the screen. Is that dot the tip?" src={['cr-vein', 'cr-axis', 'cr-kidiv']}>
      <Presets items={[{ l: 'Arm vein, adult', v: [6, 5, 35] as const }, { l: 'Child, 3 y', v: [4, 4, 30] as const }, { l: 'Deep vein', v: [14, 5, 45] as const }, { l: 'Neck vein', v: [10, 11, 45] as const }]} onPick={([t, w, a]) => { setTop(t); setWidth(w); setAngle(a); setLen(4); setProbe(6); setOff(0); }} />
      <Segmented value={plane} onChange={setPlane} options={[{ v: 'short', l: 'Across the vein (dot)' }, { v: 'long', l: 'In line (whole needle)' }]} />
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0"><div className="mb-1 text-sm font-medium">From the side</div>
          <svg viewBox="0 0 330 300" className="mx-auto h-auto w-full max-w-md" role="img" aria-label="Side view of skin, vein, needle and probe"><title>Side view of skin, vein, needle and probe</title>
            <rect x={0} y={34} width={330} height={266} rx={8} fill="hsl(28 45% 72% / .35)" /><line x1={0} x2={330} y1={34} y2={34} stroke="hsl(28 45% 45%)" strokeWidth={3} />
            <rect x={0} y={Y(top)} width={330} height={width * S} fill="hsl(212 60% 48% / .45)" stroke="hsl(212 60% 48%)" strokeWidth={2} /><text x={322} y={Math.min(294, Y(top) + width * S - 6)} textAnchor="end" fontSize={11} fill="currentColor">vein</text>
            {plane === 'short' ? <><line x1={X(probe)} x2={X(probe)} y1={34} y2={300} stroke={AMBER} strokeWidth={3} strokeDasharray="6 4" /><rect x={X(probe) - 12} y={6} width={24} height={26} rx={4} fill={AMBER} /></> : <><rect x={X(0)} y={34} width={250} height={266} fill={AMBER} opacity={0.12} /><rect x={X(4)} y={6} width={190} height={26} rx={4} fill={AMBER} opacity={inPlane ? 1 : 0.45} /></>}
            <line x1={X(-3 * Math.cos((angle * Math.PI) / 180))} y1={Y(-3 * Math.sin((angle * Math.PI) / 180))} x2={X(p.x)} y2={Y(p.z)} stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" /><circle cx={X(p.x)} cy={Y(p.z)} r={5} fill={place === 'in' ? GREEN : place === 'through' ? RED : BLUE} />
          </svg>
        </div>
        <div className="min-w-0"><div className="mb-1 text-sm font-medium">On the screen</div>
          <Sector probe="linear" depthCm={2.2} title={plane === 'short' ? 'Cross-section: vein as a circle, needle as a dot' : 'Long section: vein as a band'} background="mid">
            <Echo level="mid" d="M0,0 H300 V240 H0Z" /><Echo level="bright" d="M0,14 H300 V20 H0Z" />{[40, 62, 130, 186, 210].map((y) => <EchoLine key={y} d={`M0,${y} C90,${y + 5} 210,${y - 5} 300,${y}`} w={1.1} o={0.35} />)}
            {plane === 'short' ? <><Enhance x={150} y={uy(top + width)} w={width * 8} /><Echo level="anechoic" edge="bright" d={blob(150, uy(top + width / 2), width * 4.9, width * 4.6)} />{hit !== null && uy(hit) < 232 && <><circle cx={150} cy={uy(hit)} r={3.6} fill="#fff" /><path d={`M147,${uy(hit) + 5} h6 l2,40 h-10Z`} fill="#fff" opacity={0.25} /></>}</>
              : <>{veinSeen && <Echo level="anechoic" edge="bright" d={`M-4,${uy(top)} H304 V${uy(top + width)} H-4Z`} />}{inPlane && <><EchoLine d={`M${ux(0)},${uy(0)} L${ux(p.x).toFixed(1)},${uy(p.z).toFixed(1)}`} w={3.5} />{[1, 2].map((i) => <EchoLine key={i} d={`M${ux(1)},${uy(0) + i * 11} L${ux(p.x).toFixed(1)},${(uy(p.z) + i * 11).toFixed(1)}`} w={1.5} o={0.3 / i} />)}</>}</>}
          </Sector>
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Needle pushed in" value={len} min={0} max={28} step={0.5} unit=" mm" onChange={setLen} /><Slider label="Angle to the skin" value={angle} min={15} max={65} unit="°" onChange={setAngle} />
        {plane === 'short' ? <Slider label="Probe distance from the skin entry" value={probe} min={2} max={24} step={0.5} unit=" mm" onChange={setProbe} /> : <Slider label="Probe off the line" value={off} min={-4} max={4} step={0.5} unit=" mm" onChange={setOff} />}
        <div className="grid grid-cols-2 gap-3"><Slider label="Vein depth" value={top} min={2} max={16} unit=" mm" onChange={setTop} /><Slider label="Vein width" value={width} min={2} max={12} unit=" mm" onChange={setWidth} /></div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Verdict tone={tone} title={place === 'in' ? 'Tip inside the vein.' : place === 'through' ? 'Tip through the back wall.' : 'Tip still above the vein.'}>{plane === 'short' ? (hit === null ? 'The needle has not reached the plane of the probe, so the screen shows nothing.' : isTip ? 'The dot is the tip. Slide the probe a little away until the dot is gone, then push until it returns. Repeat.' : `The dot is the shaft: the tip is ${(p.x - probe).toFixed(0)} mm further on and ${(p.z - hit).toFixed(0)} mm deeper than the dot.`) : inPlane ? 'The whole needle is in the picture, tip included.' : `The probe has slid off by ${Math.abs(off)} mm: the needle is gone from the screen. Stop pushing and find it again.`}</Verdict>
        <Verdict tone={width >= 4 && top >= 3 && top <= 15 ? 'ok' : 'warn'} title={width >= 4 && top >= 3 && top <= 15 ? 'A good vein to choose.' : 'A hard vein.'}>First-try success was 63% in veins at least 4 mm wide and 39% in thinner ones, and best at a depth of 3 to 15 mm.{top > 12 ? ' For a deep vein use a longer catheter.' : ''}</Verdict>
      </div>
    </Frame>
  );
}

/* ───────────── kidney-scan ───────────── */
type Look = 'hydro' | 'cyst' | 'pelvis' | 'vessel';
const LOOKS: { v: Look; l: string; t: string }[] = [
  { v: 'hydro', l: 'Hydronephrosis', t: 'Black branches meet in the center.' }, { v: 'cyst', l: 'Cyst', t: 'Round, at the edge, on its own. It does not join the center.' }, { v: 'pelvis', l: 'Pelvis outside the kidney', t: 'Black funnel at the exit, but the cups stay thin. A normal variant in about 10%.' }, { v: 'vessel', l: 'Vessels', t: 'Thin dark lines in the center that fill with color.' },
];
function KidneyPic({ look, grade, color }: { look: Look; grade: number; color: boolean }) {
  const g = look === 'hydro' ? grade : 0; const wall = [30, 28, 23, 11][g] ?? 30; const cal: [number, number, number][] = [[92, 112, 200], [118, 92, 240], [150, 84, 270], [184, 90, 300], [210, 108, 340], [112, 146, 150], [186, 146, 30]];
  return (
    <>
      <Echo level="dark" d="M0,0 H300 V240 H0Z" /><Echo level="mid" d="M0,0 H300 V60 C230,92 80,40 0,84Z" />
      {g > 0 && <Enhance x={150} y={176} w={g * 30} />}<Echo level="dark" edge="bright" d={blob(150, 122, 104, 56, 4)} /><Echo level="mid" d={blob(150, 122, 99, 51, 4)} o={0.6} />
      <Echo level="bright" d={blob(150, 122, 104 - wall * 1.35, 56 - wall, 4)} o={g === 3 ? 0.35 : 0.8} />
      {g > 0 && <><Echo level="anechoic" d={blob(150, 124, [0, 26, 46, 80][g], [0, 6, 14, 36][g], 4)} />{cal.map(([x, y], i) => <g key={i}><Echo level="anechoic" d={blob(150 + (x - 150) * [0, 0.62, 0.84, 0.92][g], 122 + (y - 120) * [0, 0.62, 0.84, 0.9][g], [0, 7, 14, 24][g], [0, 4, 11, 17][g], 0)} /><path d={`M150,124 L${150 + (x - 150) * [0, 0.62, 0.84, 0.92][g]},${122 + (y - 120) * [0, 0.62, 0.84, 0.9][g]}`} stroke="#050607" strokeWidth={[0, 4, 9, 18][g]} /></g>)}</>}
      {g === 3 && cal.slice(0, 5).map(([x, y], i) => <EchoLine key={i} d={`M${150 + (x - 150) * 0.42 + 10},${122 + (y - 120) * 0.5} L${150 + (x - 150) * 0.72 + 14},${122 + (y - 120) * 0.98}`} w={2} o={0.5} />)}
      {look === 'cyst' && <><Enhance x={222} y={112} w={42} /><Echo level="anechoic" edge="bright" d={blob(222, 90, 25, 24)} /></>}
      {look === 'pelvis' && <Echo level="anechoic" edge="bright" d="M140,124 C146,142 142,160 130,174 C122,190 176,196 178,176 C176,160 162,144 160,124Z" />}
      {(look === 'vessel' || color) && <g fill="none" strokeLinecap="round">{[[116, 116, 146, 126], [186, 112, 154, 126], [128, 140, 148, 128], [176, 138, 154, 128]].map(([x1, y1, x2, y2], i) => <path key={i} d={`M${x1},${y1} L${x2},${y2}`} stroke={look === 'vessel' && !color ? '#050607' : i % 2 ? '#e0483e' : '#3f7de0'} strokeWidth={look === 'vessel' ? 7 : 3} opacity={g > 0 ? 0 : 1} />)}</g>}
      {color && look === 'hydro' && g > 0 && <g fill="none" stroke="#e0483e" strokeWidth={3}><path d={blob(150, 122, 96, 48, 4)} strokeDasharray="6 22" /></g>}
    </>
  );
}
function KidneyScan() {
  const [mode, setMode] = useState<'see' | 'quiz'>('see'); const [look, setLook] = useState<Look>('hydro'); const [grade, setGrade] = useState(2); const [color, setColor] = useState(false); const g = useGame(2);
  const q = useMemo(() => { const r = rng(g.seed * 29 + 4); const n = Math.floor(r() * 7); return n < 4 ? { look: 'hydro' as Look, grade: n } : { look: (['cyst', 'pelvis', 'vessel'] as Look[])[n - 4], grade: 0 }; }, [g.seed]);
  const cur = mode === 'quiz' ? q : { look, grade }; const id = q.look === 'hydro' ? `h${q.grade}` : q.look; const G = ['Bright center, no black gap. A stone can still be there, above all in a dry patient.', 'The pelvis and cups open, but the cups keep their shape.', 'Cups are round and joined: a bear paw.', 'Big black balloon, thin rim of kidney. This has lasted, or the block is tight.'];
  return (
    <Frame id="kidney-scan" title="Is this kidney blocked?" sub="Slide through the grades, then meet the look-alikes" src={['cr-renal', 'cr-hydro']}>
      <Segmented value={mode} onChange={(m) => { setMode(m); setColor(false); }} options={[{ v: 'see', l: 'Look' }, { v: 'quiz', l: 'Guess' }]} />
      <div className="mt-3 grid gap-3 md:grid-cols-[1.3fr_1fr]">
        <Sector probe="curved" depthCm={12} title="Long view of a generated kidney" background="dark"><KidneyPic look={cur.look} grade={cur.grade} color={color} /></Sector>
        <div className="min-w-0 space-y-3">
          {mode === 'see' ? <><Segmented label="What is black?" value={look} onChange={setLook} options={LOOKS.map((x) => ({ v: x.v, l: x.l }))} />{look === 'hydro' && <Slider label={`Grade: ${GRADES[grade]}`} value={grade} min={0} max={3} onChange={setGrade} />}<Toggle label="Color Doppler" on={color} onChange={setColor} hint="Flow fills vessels. Urine stays black." />
            <Verdict tone={look !== 'hydro' ? 'info' : grade === 0 ? 'ok' : grade === 3 ? 'stop' : 'warn'} title={look === 'hydro' ? `${GRADES[grade]}${grade ? ' hydronephrosis' : ' seen'}` : LOOKS.find((x) => x.v === look)!.l}>{look === 'hydro' ? G[grade] : LOOKS.find((x) => x.v === look)!.t}</Verdict></>
            : <><div className="flex justify-between text-sm font-medium"><span>Your reading?</span><Score right={g.right} total={g.total} /></div><Toggle label="Color Doppler" on={color} onChange={setColor} /><Choices items={[...GRADES.map((l, i) => ({ id: `h${i}`, l: i ? `${l} hydronephrosis` : 'No dilatation' })), ...LOOKS.slice(1).map((x) => ({ id: x.v as string, l: x.l }))]} guess={g.guess} right={id} onPick={(k) => g.answer(k, k === id)} />
              {g.guess !== null && <><Verdict tone={g.guess === id ? 'ok' : 'stop'} title={q.look === 'hydro' ? (q.grade ? `${GRADES[q.grade]} hydronephrosis` : 'No dilatation') : LOOKS.find((x) => x.v === q.look)!.l}>{q.look === 'hydro' ? G[q.grade] : LOOKS.find((x) => x.v === q.look)!.t}</Verdict><Button onClick={() => { g.next(); setColor(false); }}><Shuffle className="h-4 w-4" /> Next kidney</Button></>}</>}
          <p className="text-xs text-muted-foreground">Both sides mildly open? Scan again after the bladder is empty. Past 60 with flank pain? Aorta next.</p>
        </div>
      </div>
      <Note>Point-of-care scans found hydronephrosis with 77% sensitivity and 72% specificity in a prospective ED study.</Note>
    </Frame>
  );
}

/* ───────────── bladder-volume ───────────── */
function BladderVolume() {
  const [w, setW] = useState(10); const [d, setD] = useState(8); const [h, setH] = useState(9); const [who, setWho] = useState<'adult' | 'child'>('adult'); const [age, setAge] = useState(6); const [voided, setVoided] = useState(false);
  const lo = bladderMl(w, d, h), hi = bladderMl(w, d, h, 0.72); const cap = kidCapacity(age); const S = 8.4; const pct = (lo / cap) * 100; const cy = 54 + (d * S) / 2;
  const v = who === 'child' ? { tone: pct < 10 ? 'warn' as const : pct > 130 ? 'stop' as const : 'ok' as const, t: pct < 10 ? 'Nearly empty: do not catheterize yet.' : pct > 130 ? 'Fuller than expected for this age.' : 'Enough urine to collect.', b: `Expected capacity at ${age} years: 30 + 30 x ${age} = ${cap} mL. This bladder holds about ${Math.round(pct)}% of it. ${pct < 10 ? 'Give fluid, wait, look again.' : pct > 130 ? 'Ask about pain, constipation and leg weakness.' : 'Seeing urine first raised first-try catheter success from 72% to 98% in young children.'}` }
    : { tone: voided ? (lo >= 100 ? 'warn' as const : 'ok' as const) : lo >= 400 ? 'warn' as const : 'info' as const, t: voided ? (lo >= 100 ? 'Urine is left behind.' : 'Empties well.') : lo >= 400 ? 'A full bladder.' : 'Not full.', b: voided ? 'A residual of 100 mL or more suggests that the outlet or the nerve does not work. Ask about the prostate, medicines, back pain and saddle numbness.' : lo >= 400 ? 'With pain and no urine this is retention: catheter now. Without pain, let the patient void and measure again.' : 'If the patient cannot pass urine, the problem lies higher or the patient is dry.' };
  const Pic = ({ side }: { side: boolean }) => { const a = side ? h : w; const rx = Math.min(98, (a * S) / 2), ry = (d * S) / 2; const col = side ? '#facc15' : '#38bdf8'; return (
    <Sector probe="curved" depthCm={20} title={side ? 'Bladder in long section' : 'Bladder in cross-section'} background="dark" overlay={<g stroke={col} fill={col}><line x1={150 - rx} x2={150 + rx} y1={cy} y2={cy} strokeWidth={1.5} strokeDasharray="4 3" />{[-rx, rx].map((q) => <circle key={q} cx={150 + q} cy={cy} r={3} />)}{!side && <><line x1={150} x2={150} y1={cy - ry} y2={cy + ry} stroke="#4ade80" strokeWidth={1.5} strokeDasharray="4 3" />{[-ry, ry].map((q) => <circle key={q} cx={150} cy={cy + q} r={3} fill="#4ade80" stroke="none" />)}</>}<g stroke="none"><Tag x={12} y={20}>{side ? `height ${h} cm` : `width ${w} cm`}</Tag>{!side && <Tag x={230} y={20}>{`depth ${d}`}</Tag>}</g></g>}>
      <Echo level="dark" d="M0,0 H300 V240 H0Z" /><Echo level="mid" d="M0,0 H300 V44 C220,38 80,38 0,44Z" o={0.7} /><Enhance x={150} y={Math.min(230, cy + ry * 0.7)} w={rx * 1.5} /><Echo level="anechoic" edge="bright" d={blob(150, cy, rx, ry, side ? 6 : 0, (deg) => (side ? 1 + 0.08 * bump(deg, 20, 50) - 0.1 * bump(deg, 150, 60) : 1 + 0.06 * (bump(deg, 40, 40) + bump(deg, 140, 40))))} />
    </Sector>); };
  return (
    <Frame id="bladder-volume" title="How much is in the bladder?" sub="Three calipers, two planes, one honest range" src={['cr-renal', 'cr-bladder', 'cr-capkid', 'cr-cath']}>
      <Presets items={[{ l: 'Cannot pass urine', v: [12, 10, 11, 'adult', 6, false] as const }, { l: 'After voiding, 78 y', v: [7, 5, 7, 'adult', 6, true] as const }, { l: 'Infant before catheter', v: [2, 1, 2, 'child', 0, false] as const }, { l: '6-year-old', v: [7, 6, 8, 'child', 6, false] as const }]} onPick={([a, b, c, p, y, u]) => { setW(a); setD(b); setH(c); setWho(p); setAge(y); setVoided(u); }} />
      <div className="grid gap-3 sm:grid-cols-2">{Pic({ side: false })}{Pic({ side: true })}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3"><Slider label="Width" value={w} min={1} max={16} step={0.5} unit=" cm" onChange={setW} /><Slider label="Depth, front to back" value={d} min={1} max={14} step={0.5} unit=" cm" onChange={setD} /><Slider label="Height, top to bottom" value={h} min={1} max={16} step={0.5} unit=" cm" onChange={setH} /></div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0 space-y-3"><Segmented value={who} onChange={setWho} options={[{ v: 'adult', l: 'Adult' }, { v: 'child', l: 'Child' }]} />{who === 'child' ? <Slider label="Age" value={age} min={0} max={12} unit=" years" onChange={setAge} /> : <Toggle label="Measured after voiding" on={voided} onChange={setVoided} />}</div>
        <div className="grid grid-cols-2 gap-2"><Stat label={`${w} x ${d} x ${h} x 0.52`} value={`${Math.round(lo)} mL`} /><Stat label="with 0.72, best fit" value={`${Math.round(hi)} mL`} /></div>
      </div>
      <div className="mt-3"><Verdict tone={v.tone} title={v.t}>{v.b}</Verdict></div>
      <Note>0.52 is the factor for a perfect ellipsoid. In measured bladders 0.72 fitted best, with a mean error of 17%.</Note>
    </Frame>
  );
}

/* ───────────── pus-or-not ───────────── */
function SoftPic({ c, press, color, t }: { c: SoftCase; press: number; color: boolean; t: number }) {
  const r = rng(c.seed * 31 + 7); const wet = c.kind === 'cellulitis' || c.kind === 'abscess' || c.kind === 'gas'; const { x, y, size: s } = c; const dn = press * 0.14; const sw = Math.sin(t * 2.4) * (press / 100);
  const lob = Array.from({ length: 22 }, (_, i) => ({ i, x: 44 + (i % 6) * 38 + (Math.floor(i / 6) % 2) * 18 + r() * 10, y: 41 + Math.floor(i / 6) * 27 + r() * 9, a: 11 + r() * 10, b: 8 + r() * 5, q: (r() - 0.5) * 34 }));
  const pulse = 1 + 0.07 * Math.sin(t * 7.5);
  return (
    <>
      <Echo level={wet ? 'dark' : 'mid'} d="M0,0 H300 V240 H0Z" /><Echo level="bright" d={`M0,14 H300 V${wet ? 32 : 24} H0Z`} o={wet ? 0.85 : 1} />
      {wet ? lob.map((l) => <Echo key={l.i} level="bright" o={0.6} d={blob(l.x, l.y - dn * 0.5, l.a, l.b, l.q)} />) : [40, 56, 76, 98, 120].map((yy, i) => <EchoLine key={yy} d={`M0,${yy} C80,${yy + 7 - i} 220,${yy - 6 + i} 300,${yy + 2}`} w={1.3} o={0.45} />)}
      <Echo level="dark" d="M0,164 H300 V240 H0Z" /><EchoLine d="M0,164 C90,160 210,168 300,163" w={c.kind === 'gas' ? 6 : 3} />{[180, 194, 210, 226].map((yy) => <EchoLine key={yy} d={`M0,${yy} C100,${yy + 4} 200,${yy - 4} 300,${yy}`} w={1.2} o={0.4} />)}
      {c.kind === 'abscess' && <><Enhance x={x} y={y + s * 0.7} w={s * 2} /><Echo level={c.gray ? 'mid' : 'dark'} edge="mid" d={blob(x, y - dn * 0.4, s * 1.35 + press * 0.05, s * (1 - press * 0.002), 0, (d) => 1 + 0.1 * Math.sin((d * Math.PI) / 45 + c.seed))} />{!c.gray && <Echo level="anechoic" d={blob(x, y - dn * 0.4, s * 1.05, s * 0.72)} o={0.6} />}{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={x + Math.cos(i * 2.4 + sw * 2) * s * (0.25 + (i % 4) * 0.2)} cy={y - dn * 0.4 + Math.sin(i * 2.4 + sw * 2) * s * (0.15 + (i % 4) * 0.16)} r={1.7} fill="#dfe4e8" opacity={0.6} />)}</>}
      {c.kind === 'gas' && <><Echo level="anechoic" d={`M20,163 C90,${150} 210,${152} 284,162 L284,167 C210,160 90,158 20,168Z`} />{[0, 1, 2, 3, 4, 5].map((i) => { const gx = x - 52 + i * 21, gy = 136 + (i % 3) * 8; return <g key={i}><Echo level="mid" o={0.55} d={`M${gx - 6},${gy} H${gx + 6} L${gx + 9},240 H${gx - 9}Z`} /><EchoLine d={`M${gx - 5},${gy} h10`} w={4} />{[1, 2, 3].map((k) => <EchoLine key={k} d={`M${gx - 5},${gy + k * 11} h10`} w={1.8} o={0.5 / k} />)}</g>; })}</>}
      {c.kind === 'node' && <><Echo level="dark" edge="mid" d={blob(x, y, s * 1.4, s * 0.72, -8)} /><Echo level="bright" d={blob(x, y, s * 0.75, s * 0.26, -8)} o={0.85} /></>}
      {c.kind === 'foreign' && <><Echo level="dark" d={blob(x, y, 36, 11, 12)} /><Shadow x={x} y={y + 3} w={46} /><EchoLine d={`M${x - 25},${y - 5} L${x + 25},${y + 6}`} w={4.5} /></>}
      {c.kind === 'vessel' && <><Enhance x={x} y={y + s * 0.8} w={s * 1.8} /><Echo level="anechoic" edge="bright" d={blob(x, y, s * 1.15 * pulse, s * 0.95 * pulse * (1 - press * 0.0018))} /></>}
      {color && <g><path d="M96,60 H222 V150 H96Z" fill="none" stroke="#fff" strokeWidth={1} opacity={0.6} />
        {c.kind === 'vessel' && <><path d={blob(x - s * 0.4, y, s * 0.6 * pulse, s * 0.78 * pulse)} fill="#d8352a" opacity={0.6 + 0.3 * pulse - 0.2} /><path d={blob(x + s * 0.45, y, s * 0.6 * pulse, s * 0.78 * pulse)} fill="#2f66d0" opacity={0.75} /></>}
        {c.kind === 'node' && <path d={`M${x},${y + s * 0.8} C${x - 4},${y + 8} ${x - 2},${y + 4} ${x},${y} M${x},${y + 3} L${x - 14},${y - 4} M${x},${y + 3} L${x + 14},${y - 5}`} stroke="#d8352a" strokeWidth={3} fill="none" />}
        {(c.kind === 'abscess' || c.kind === 'cellulitis') && [0, 1, 2, 3, 4].map((i) => <circle key={i} cx={x + Math.cos(i * 1.25) * s * 1.55} cy={clamp(y + Math.sin(i * 1.25) * s * 1.2, 62, 148)} r={2.4} fill={i % 2 ? '#d8352a' : '#2f66d0'} />)}</g>}
    </>
  );
}
function PusOrNot() {
  const g = useGame(4); const [press, setPress] = useState(0); const [color, setColor] = useState(false); const clock = useClock({ start: true }); const c = useMemo(() => makeSoft(g.seed), [g.seed]);
  return (
    <Frame id="pus-or-not" title="Pus or not?" sub="Endless lumps and red skin. Press, add color, then decide before you pick up a blade" src={['cr-pus', 'cr-soft', 'cr-nf', 'cr-fb']}>
      <p className="mb-2 rounded-xl bg-muted/60 p-2.5 text-sm font-medium">{c.story}</p>
      <div className="grid gap-3 md:grid-cols-[1.3fr_1fr]">
        <div className="min-w-0"><Sector probe="linear" depthCm={4} title="Generated soft tissue scan" background="mid"><SoftPic c={c} press={press} color={color} t={clock.t} /></Sector><div className="mt-2 space-y-2"><Slider label="Press with the probe" value={press} min={0} max={100} unit="%" onChange={setPress} /><div className="flex flex-wrap gap-2"><Pick on={color} onClick={() => setColor(!color)}>Color Doppler</Pick><RunButton clock={clock} /></div></div></div>
        <div className="min-w-0 space-y-3"><div className="flex justify-between text-sm font-medium"><span>What is it?</span><Score right={g.right} total={g.total} /></div>
          <Choices items={(Object.keys(SOFT) as SoftKind[]).map((k) => ({ id: k, l: SOFT[k].l }))} guess={g.guess} right={c.kind} onPick={(k) => g.answer(k, k === c.kind)} />
          {g.guess !== null && <><Verdict tone={g.guess === c.kind ? 'ok' : 'stop'} title={SOFT[c.kind].l}>{SOFT[c.kind].look} <b>Next:</b> {SOFT[c.kind].next}</Verdict>{(c.kind === 'vessel' || c.kind === 'node') && g.guess === 'abscess' && <p className="text-sm font-medium">You were about to cut a {c.kind === 'vessel' ? 'vessel' : 'lymph node'}. Color first, every time.</p>}<Button onClick={() => { g.next(); setPress(0); setColor(false); }}><Shuffle className="h-4 w-4" /> Next patient</Button></>}
          <p className="text-xs text-muted-foreground">Ultrasound found abscesses with 97% sensitivity and 83% specificity; four of the six studies were in children.</p></div>
      </div>
    </Frame>
  );
}

/* ───────────── talk-down ───────────── */
interface Line { t: string; d: number; why: string }
interface Persona { id: string; l: string; who: string; start: number; says: string[]; want: Line[]; check: Line[]; choice: Line[]; cause: string }
const OPEN: Line[] = [{ t: '“I am Dr. Lee, I look after you today. What name do you like to be called?”', d: -1.6, why: 'A name for both of you: contact before content.' }, { t: '“Calm down, please.”', d: 1.3, why: 'It orders a feeling and never works.' }, { t: '“If you go on, security will hold you.”', d: 2, why: 'A threat in the first minute closes the door.' }, { t: '“Hello, I am the doctor.”', d: -0.4, why: 'Fine, but thin. Add your name and ask for theirs.' }];
const LISTEN: Line[] = [{ t: '“So that I get it right: you feel nobody has listened. Is that so?”', d: -1.7, why: 'You said it back. People slow down when they feel heard.' }, { t: '“You are wrong, everyone here has worked hard.”', d: 1.6, why: 'Arguing about facts adds heat. Agree with what is true.' }, { t: '“I hear you.” (looks at the screen)', d: 0.5, why: 'The body says the opposite.' }, { t: '“Anyone who waited like this would be upset.”', d: -1.1, why: 'You agreed with the odds, which is honest and costs nothing.' }];
const LIMIT: Line[] = [{ t: '“I want to help, and I need us both safe. Please put the cup down so we can go on.”', d: -1.3, why: 'A limit with a reason and a way forward.' }, { t: '“Drop it or else!”', d: 1.9, why: 'A dare, not a limit.' }, { t: '(say nothing about the raised cup)', d: 0.8, why: 'An unspoken limit is no limit. Safety comes first.' }, { t: '“Three of us will come closer now.”', d: 1.7, why: 'Crowding cuts off the way out.' }];
const END_LINES: Line[] = [{ t: '“What helped today? What should we do sooner next time?”', d: -0.9, why: 'The debrief turns an event into a plan.' }, { t: '“Good. Do not do that again.”', d: 1, why: 'Shame brings the heat back.' }, { t: '(leave without a word)', d: 0.6, why: 'The person is left with no plan and no ending.' }];
const PEOPLE: Persona[] = [
  { id: 'wait', l: 'Man, 44, kidney stone', who: 'A 44-year-old man paces and shouts in the corridor. He has waited three hours.', start: 6.6, says: ['“I will sue all of you!”', '“Three hours! Nobody cares!”', '“It hurts, all right? It hurts.”', '“Fine. Thank you for listening.”'],
    want: [{ t: '“What do you need most right now?”', d: -1.5, why: 'He needs relief from pain. The shouting was the pain.' }, { t: '“What is your insurance?”', d: 1.4, why: 'Wrong need, wrong time.' }, { t: '“Others are sicker than you.”', d: 1.5, why: 'True or not, it says he does not count.' }], check: [{ t: 'Ask for a pain score, look at the last vital signs', d: -0.9, why: 'Untreated pain is a medical cause of agitation.' }, { t: 'Call it a behavior problem', d: 1.1, why: 'The cause is missed and the pain goes on.' }, { t: 'Order a head CT first', d: 0.4, why: 'No injury, clear thinking: this does not answer the question.' }],
    choice: [{ t: '“Chair or stretcher? The pain medicine comes to you in ten minutes.”', d: -1.7, why: 'Two real choices and a time you can keep.' }, { t: '“You will get it when it is your turn.”', d: 1.2, why: 'No choice, no time.' }, { t: '“I promise you will be home in five minutes.”', d: 0.9, why: 'A broken promise comes back twice as loud.' }], cause: 'Pain and waiting. Relief was the treatment.' },
  { id: 'sugar', l: 'Woman, 58, wet with sweat', who: 'A 58-year-old woman pushes the nurse away. Her skin is wet and she does not know where she is.', start: 7, says: ['“Get off me! Where is my mother?”', '“You are all strangers.”', '“I feel… wrong.”', '“What happened? Was I low again?”'],
    want: [{ t: '“You are in the hospital. You are safe. I am staying with you.”', d: -1.2, why: 'Short, true and repeated. She cannot process more.' }, { t: '“Tell me your full history since last year.”', d: 1.1, why: 'Too much for a brain that is failing.' }, { t: '“Your mother died long ago.”', d: 1.6, why: 'It hurts and does not orient her.' }], check: [{ t: 'Fingerstick glucose now, while one voice talks', d: -2.4, why: 'Confused and sweating: 38 mg/dL. Sugar ends the agitation.' }, { t: 'Ask psychiatry to come', d: 1.3, why: 'New confusion with sweat is medical until shown otherwise.' }, { t: 'Wait for the laboratory', d: 0.9, why: 'Minutes matter for a starving brain.' }],
    choice: [{ t: '“This arm or that arm for the drip?”', d: -1, why: 'Even now a small choice helps.' }, { t: '“Hold still, all of you hold her!”', d: 2, why: 'Force before sugar.' }, { t: '“Sign here first.”', d: 1.1, why: 'She cannot consent now. This is an emergency.' }], cause: 'Low glucose. See the topic on glucose and hormones.' },
  { id: 'teen', l: 'Autistic teenager, 14', who: 'A 14-year-old boy rocks, covers his ears and kicks the door each time the alarm sounds.', start: 6.4, says: ['(hands over ears) “No no no no.”', '“Too loud. Too loud.”', '“Train at 5:10.”', '(points to the headphones and nods)'],
    want: [{ t: 'Ask his mother: “What calms him?” and turn off the alarm', d: -2.1, why: 'She is the expert. The noise was the trigger.' }, { t: '“Look at me when I talk to you.”', d: 1.7, why: 'Eye contact can be painful for him.' }, { t: 'Send his mother out', d: 1.9, why: 'You removed the one safe person.' }], check: [{ t: 'Look for pain: ears, teeth, belly, constipation', d: -1.1, why: 'A new change in behavior is pain until shown otherwise.' }, { t: 'Skip it: this is his autism', d: 1.2, why: 'The label hides a sick child.' }, { t: 'Surprise him with the ear exam', d: 1.8, why: 'Show each step first.' }],
    choice: [{ t: 'Two picture cards: headphones or dark room', d: -1.7, why: 'Two clear choices, no long sentence.' }, { t: 'Explain the whole plan in detail', d: 0.9, why: 'Too many words at once.' }, { t: 'Take away his tablet until he sits', d: 1.8, why: 'It takes away his way to cope.' }], cause: 'Noise, and an ear infection under it.' },
  { id: 'fever', l: 'Man, 79, pulling his lines', who: 'A 79-year-old man pulls out his drip at 3 a.m. Yesterday he was clear. He has a fever.', start: 6.2, says: ['“I must open the shop!”', '“Who are these people?”', '“It is dark. Where are my glasses?”', '“Ah. The hospital. Yes.”'],
    want: [{ t: 'Give him his glasses and hearing aids, light on', d: -1.8, why: 'He could not see or hear where he was.' }, { t: '“There is no shop. Stop it.”', d: 1.5, why: 'Arguing with delirium makes two people upset.' }, { t: 'Put up all bed rails and leave', d: 1.4, why: 'He will climb, and fall from higher.' }], check: [{ t: 'Oxygen, glucose, bladder, source of the fever', d: -1.4, why: 'Sudden, changing attention is delirium. Find the cause.' }, { t: 'Write “dementia” in the chart', d: 1, why: 'Yesterday he was clear. This is new.' }, { t: 'Let him sleep it off', d: 0.9, why: 'Delirium with fever is an emergency.' }],
    choice: [{ t: '“Shall we walk to the toilet, or sit up first?”', d: -1.4, why: 'He needed the toilet. Walking beats tying.' }, { t: '“If you pull it again we tie your hands.”', d: 1.9, why: 'Restraint makes delirium worse and longer.' }, { t: '“Go back to sleep.”', d: 0.7, why: 'His need stays unmet.' }], cause: 'Delirium from infection, with a full bladder and no glasses.' },
];
const STAGES = ['First words', 'Listen', 'Find the want', 'Medical check', 'Set a limit', 'Offer a choice', 'Close'];
function TalkDown() {
  const [who, setWho] = useState('wait'); const [dist, setDist] = useState(1.5); const [hands, setHands] = useState<'open' | 'crossed'>('crossed'); const [voices, setVoices] = useState(1); const [log, setLog] = useState<{ line: Line; a: number }[]>([]); const [round, setRound] = useState(1);
  const P = PEOPLE.find((p) => p.id === who)!; const n = log.length; const a = n ? log[n - 1].a : P.start; const over = a >= 9.5; const done = over || n >= STAGES.length;
  const pool = useMemo(() => shuffle(rng(round * 41 + n * 7 + who.length), [OPEN, LISTEN, P.want, P.check, LIMIT, P.choice, END_LINES][Math.min(n, 6)]), [round, n, who, P]);
  const stance = (dist < 2 ? (2 - dist) * 1.1 : 0) + (hands === 'crossed' ? 0.5 : 0) + (voices - 1) * 0.8; const reset = (w: string) => { setWho(w); setLog([]); setRound((r) => r + 1); };
  const say = (line: Line) => { if (done) return; setLog([...log, { line, a: clamp(a + line.d + stance, 1, 10) }]); }; const face = a > 7.5 ? 0 : a > 5.5 ? 1 : a > 3.5 ? 2 : 3; const pts: [number, number][] = [[0, P.start], ...log.map((l, i) => [i + 1, l.a] as [number, number])];
  const px = 206, dx = px - 34 - dist * 34; const good = log.filter((l) => l.line.d < 0).length;
  return (
    <Frame id="talk-down" title="Talk the person down" sub="Choose where you stand and what you say. The meter answers" src={['cr-beta', 'cr-kidagit']}>
      <Segmented value={who} onChange={reset} options={PEOPLE.map((p) => ({ v: p.id, l: p.l }))} />
      <p className="my-2 rounded-xl bg-muted/60 p-2.5 text-sm font-medium">{P.who}</p>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 320 170" className="mx-auto h-auto w-full max-w-md" role="img" aria-label={`Room from above. You stand ${dist} arm's lengths away`}><title>{`Room from above. You stand ${dist} arm's lengths away`}</title>
            <rect x={4} y={4} width={312} height={162} rx={8} className="fill-muted" stroke="hsl(var(--border))" strokeWidth={3} /><rect x={4} y={66} width={7} height={38} fill="hsl(var(--background))" /><text x={16} y={62} fontSize={11} className="fill-current text-muted-foreground">door</text><rect x={262} y={20} width={36} height={78} rx={6} fill="hsl(var(--card))" stroke="hsl(var(--border))" /><text x={280} y={62} textAnchor="middle" fontSize={11} className="fill-current text-muted-foreground">bed</text>
            <path d={`M${px - 78},19 A102,102 0 0 0 ${px - 78},151`} fill="none" stroke={dist < 2 ? RED : GREEN} strokeWidth={2} strokeDasharray="5 4" /><text x={px - 74} y={24} fontSize={10} fill="currentColor">2 arm’s lengths</text><line x1={dx} x2={px} y1={85} y2={85} stroke="currentColor" strokeDasharray="2 4" opacity={0.5} />
            {[-42, 42].slice(0, voices - 1).map((y) => <circle key={y} cx={Math.max(26, dx - 6)} cy={85 + y} r={11} fill={AMBER} />)}
            <circle cx={Math.max(26, dx)} cy={85} r={13} fill={BLUE} /><text x={Math.max(26, dx)} y={89} textAnchor="middle" fontSize={10} fontWeight={700} fill="#fff">you</text>{hands === 'open' ? <path d={`M${dx + 8},72 q10,-6 14,2 M${dx + 8},98 q10,6 14,-2`} stroke={BLUE} strokeWidth={4} fill="none" strokeLinecap="round" /> : <path d={`M${dx + 12},76 L${dx + 16},94`} stroke={BLUE} strokeWidth={5} strokeLinecap="round" />}
            <circle cx={px} cy={85} r={16} fill={[RED, AMBER, 'hsl(80 55% 42%)', GREEN][face]} /><circle cx={px - 5} cy={81} r={1.8} fill="#fff" /><circle cx={px + 5} cy={81} r={1.8} fill="#fff" /><path d={face < 2 ? `M${px - 6},93 Q${px},${face ? 88 : 86} ${px + 6},93` : `M${px - 6},90 Q${px},${face === 2 ? 92 : 96} ${px + 6},90`} fill="none" stroke="#fff" strokeWidth={2} />
            <text x={162} y={160} textAnchor="middle" fontSize={11} fill="currentColor">{`${dist} arm’s lengths${dist < 2 ? ': too close' : ''}`}</text></svg>
          <div className="mt-2 space-y-2"><Slider label="Distance" value={dist} min={0.5} max={4} step={0.5} unit=" arm’s lengths" onChange={setDist} /><div className="grid grid-cols-2 gap-2"><Segmented label="Hands" value={hands} onChange={setHands} options={[{ v: 'open', l: 'Open' }, { v: 'crossed', l: 'Crossed' }]} /><Segmented label="Voices" value={String(voices)} onChange={(v) => setVoices(Number(v))} options={['1', '2', '3'].map((v) => ({ v, l: v }))} /></div></div>
        </div>
        <div className="min-w-0">
          <Plot w={320} h={150} x={[0, 7]} y={[1, 10]} xLabel="turn" yLabel="arousal" xTicks={[0, 1, 2, 3, 4, 5, 6, 7]} yTicks={[1, 4, 7, 10]} title="Arousal over the talk">{(sx, sy) => <><rect x={sx(0)} y={sy(10)} width={sx(7) - sx(0)} height={sy(9.5) - sy(10)} fill={RED} opacity={0.35} /><path d={pathOf(pts, sx, sy)} fill="none" stroke={a > 7 ? RED : a > 4 ? AMBER : GREEN} strokeWidth={3} />{pts.map(([x, y]) => <circle key={x} cx={sx(x)} cy={sy(y)} r={3.5} fill="currentColor" />)}</>}</Plot>
          <p className="rounded-xl border p-2.5 text-sm italic" aria-live="polite">{P.says[face]}</p>
          {!done && <><div className="mb-1 mt-2 text-sm font-medium">{n + 1}. {STAGES[n]}</div><div className="grid gap-1.5">{pool.map((l) => <Pick key={l.t} onClick={() => say(l)}>{l.t}</Pick>)}</div></>}
          {n > 0 && <p className="mt-2 text-xs"><b>{log[n - 1].line.d < 0 ? 'Good. ' : 'That raised the heat. '}</b>{log[n - 1].line.why}{stance > 0 && !done && ` Your stance adds ${stance.toFixed(1)} each turn: ${[dist < 2 && 'step back', hands === 'crossed' && 'open your hands', voices > 1 && 'let one person talk'].filter(Boolean).join(', ')}.`}</p>}
          {done && <div className="mt-2 space-y-2"><Verdict tone={over ? 'stop' : a < 4 ? 'ok' : 'warn'} title={over ? 'Immediate danger: step out, call the team.' : a < 4 ? 'Calm enough to treat.' : 'Quieter, not calm.'}>{over ? 'Leave a way out, bring trained people, keep one voice. If hands-on is the only way left, face up and watched.' : `${good} of ${n} answers lowered the heat. Cause: ${P.cause}`}</Verdict><Button onClick={() => reset(who)}><RotateCcw className="h-4 w-4" /> Again</Button></div>}
        </div>
      </div>
      <Note>Teaching model: the steps follow the ten Project BETA domains; the size of each effect is invented.</Note>
    </Frame>
  );
}

/* ───────────── capacity-check ───────────── */
type Ability = 'understand' | 'appreciate' | 'reason' | 'choose';
const ABIL: { id: Ability; l: string; q: string }[] = [{ id: 'understand', l: 'Understand', q: '“Tell me in your own words what is wrong and what we offer.”' }, { id: 'appreciate', l: 'Appreciate', q: '“Do you think this can happen to you?”' }, { id: 'reason', l: 'Reason', q: '“How did you come to this choice?”' }, { id: 'choose', l: 'Choose', q: '“What have you decided?” (asked twice)' }];
interface CapCase { who: string; asks: string; risk: number; act: string; ok: Record<Ability, string>; bad: Record<Ability, string> }
const CAPS: CapCase[] = [
  { who: 'A 61-year-old man with a rising troponin wants to go home.', asks: 'Refuses admission', risk: 0.9, act: 'a heart attack that goes untreated', ok: { understand: '“My heart is short of blood. You want to keep me and open the artery.”', appreciate: '“Yes. I could die tonight.”', reason: '“My wife is dying at home. I will not let her die alone.”', choose: '“I am going home.” Ten minutes later: “I am going home.”' }, bad: { understand: '“You said something about my stomach?”', appreciate: '“It happens to other people. Not to me.”', reason: '“The clock on the wall told me to leave.”', choose: '“I will stay.” Then: “I will go.” Then: “You decide. No, I go.”' } },
  { who: 'A 27-year-old woman refuses a tetanus shot after a small cut.', asks: 'Refuses a vaccine', risk: 0.12, act: 'a small risk of tetanus', ok: { understand: '“The shot protects against lockjaw. The cut could carry it.”', appreciate: '“I could get it, yes. It is rare.”', reason: '“I had a bad reaction as a child. I would rather check my records first.”', choose: '“Not today.” Later: “Not today.”' }, bad: { understand: '“It is a shot for the flu, right?”', appreciate: '“Germs cannot live in my body.”', reason: '“Tuesday shots are cursed.”', choose: '“Yes. No. Maybe. I cannot say.”' } },
  { who: 'An 83-year-old woman with a perforated bowel refuses surgery.', asks: 'Refuses surgery', risk: 0.97, act: 'death within days', ok: { understand: '“There is a hole in my gut. Without an operation I will die.”', appreciate: '“I know that it is me who will die.”', reason: '“I have had a good life. I do not want tubes and months in a bed. My faith carries me.”', choose: '“No operation.” An hour later: “No operation. Keep me comfortable.”' }, bad: { understand: '“You want to look at my hip.”', appreciate: '“The pain is only wind. I am never ill.”', reason: '“The surgeon is my brother in disguise.”', choose: '“Do it.” Then: “Do not.” She drifts off between words.' } },
  { who: 'A 19-year-old with a head injury wants to leave before the CT.', asks: 'Refuses a head CT', risk: 0.7, act: 'bleeding in the head that is found too late', ok: { understand: '“You think I may bleed in my head, and the scan shows it.”', appreciate: '“It could be me. I did black out.”', reason: '“My friend stays with me tonight, and I live five minutes away. I will come back if I vomit.”', choose: '“No scan now.” Later: “No scan now, thanks.”' }, bad: { understand: '“What scan? Who are you?” (third time)', appreciate: '“I have a steel skull.” (he means it)', reason: '“I must leave because the lights are blue.”', choose: '“OK scan.” He stands up. “No scan.” He sits. “What was it?”' } },
];
function CapacityCheck() {
  const g = useGame(2); const [asked, setAsked] = useState<Ability[]>([]);
  const c = useMemo(() => { const r = rng(g.seed * 37 + 11); const s = CAPS[(g.seed + Math.floor(r() * 3)) % CAPS.length]; const k = Math.floor(r() * 7); const miss = k < 4 ? ABIL[k].id : null; return { s, miss }; }, [g.seed]);
  const right = c.miss ?? 'none'; const need = 0.35 + 0.6 * c.s.risk;
  return (
    <Frame id="capacity-check" title="Can this person decide?" sub="Ask the four questions, listen, then name what is missing" src={['cr-cap', 'cr-emtala']}>
      <p className="mb-2 rounded-xl bg-muted/60 p-2.5 text-sm font-medium">{c.s.who}</p>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="min-w-0 space-y-2">{ABIL.map((x) => { const on = asked.includes(x.id); const bad = c.miss === x.id; return <div key={x.id} className={cn('rounded-xl border p-2.5 text-sm', g.guess !== null && on && (bad ? 'border-rose-500' : 'border-emerald-500'))}><button type="button" className="w-full text-left font-medium" aria-expanded={on} onClick={() => !on && setAsked([...asked, x.id])}>{x.q}{!on && <span className="ml-1 text-xs text-primary">tap to ask</span>}</button>{on && <p className="mt-1 italic text-muted-foreground" aria-live="polite">{bad ? c.s.bad[x.id] : c.s.ok[x.id]}</p>}</div>; })}</div>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 320 128" className="mx-auto h-auto w-full max-w-md" role="img" aria-label={`Risk of the choice ${Math.round(c.s.risk * 100)} of 100`}><title>{`Risk of the choice ${Math.round(c.s.risk * 100)} of 100`}</title>
            <path d="M30,82 L300,18 V100 H30Z" fill={AMBER} opacity={0.18} /><path d="M30,82 L300,18" stroke={AMBER} strokeWidth={3} /><line x1={30} x2={300} y1={100} y2={100} stroke="currentColor" /><line x1={30} x2={30} y1={12} y2={100} stroke="currentColor" />
            <line x1={30 + 270 * c.s.risk} x2={30 + 270 * c.s.risk} y1={82 - 64 * c.s.risk} y2={100} stroke={RED} strokeDasharray="4 3" /><circle cx={30 + 270 * c.s.risk} cy={82 - 64 * c.s.risk} r={6} fill={RED} />
            <text x={36} y={18} fontSize={11} fill="currentColor">how sure you must be</text><text x={300} y={116} textAnchor="end" fontSize={11} fill="currentColor">danger of the choice</text><text x={34} y={116} fontSize={11} fill="currentColor">low</text></svg>
          <p className="text-xs text-muted-foreground">{c.s.asks}: the danger is {c.s.act}. {need > 0.75 ? 'Ask twice, on two occasions, before you accept it.' : 'A short, clear talk is enough.'}</p>
          <div className="flex justify-between text-sm font-medium"><span>What is missing?</span><Score right={g.right} total={g.total} /></div>
          <Choices items={[...ABIL.map((x) => ({ id: x.id as string, l: x.l })), { id: 'none', l: 'Nothing: has capacity' }]} guess={g.guess} right={right} onPick={(id) => g.answer(id, id === right)} />
          {g.guess !== null && <><Verdict tone={g.guess === right ? 'ok' : 'stop'} title={c.miss ? `Missing: ${ABIL.find((x) => x.id === c.miss)!.l.toLowerCase()}.` : 'All four abilities are there.'}>{c.miss ? (c.s.risk > 0.5 ? 'Fix what you can (oxygen, sugar, pain, hearing aid, interpreter), explain again, test again. If it stays missing and waiting is dangerous, treat as an emergency and call the health care agent or closest relative.' : 'Explain again in other words, or come back later. The danger is low, so there is time.') : 'Respect the refusal, even if you would choose differently. Offer the next best care, prescriptions and a way back, and write down the talk.'}{asked.length < 4 && ` You answered after ${asked.length} of 4 questions.`}</Verdict><Button onClick={() => { g.next(); setAsked([]); }}><Shuffle className="h-4 w-4" /> Next person</Button></>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── restraint-clock ───────────── */
const RMAX = 180;
function RestraintClock() {
  const [age, setAge] = useState(15); const [seed, setSeed] = useState(3); const clock = useClock({ rate: 6, max: RMAX }); const [checks, setChecks] = useState<number[]>([]); const [exam, setExam] = useState<number | null>(null); const [orders, setOrders] = useState<number[]>([0]); const [out, setOut] = useState<number | null>(null);
  const run = useMemo(() => makeRestraint(seed), [seed]); const t = Math.min(RMAX, clock.t); const now = Math.floor(t); const lim = orderHours(age) * 60; const ends = orders[orders.length - 1] + lim; const end = out ?? now; const over = out !== null || t >= RMAX;
  const heat = (m: number) => clamp(m < run.calmAt ? 9 - 5.5 * (m / run.calmAt) + 0.6 * Math.sin(m / 3.1) : 3.2 - (m - run.calmAt) * 0.05, 1.5, 10); const due = checksDue(end); const hit = Array.from({ length: due }, (_, i) => checks.some((c) => Math.abs(c - (i + 1) * 15) <= 5)); const missed = hit.filter((x) => !x).length - (due > 0 && !hit[due - 1] && end - due * 15 <= 5 && !over ? 1 : 0);
  const X = (m: number) => 16 + (m / RMAX) * 308; const pts = Array.from({ length: Math.floor(end / 2) + 1 }, (_, i) => [i * 2, heat(i * 2)] as [number, number]); const reset = (s: number) => { setSeed(s); setChecks([]); setExam(null); setOrders([0]); setOut(null); clock.reset(); }; const late = Math.max(0, end - run.quietAt); const lapsed = end > ends; const safe = heat(end) < 4;
  return (
    <Frame id="restraint-clock" title="Restraint clock" sub="Every minute has a duty. The best order is the one that ends early. The arousal curve is a teaching model" src={['cr-cms', 'cr-merckres', 'cr-rch']}>
      <div className="mb-3 flex flex-wrap items-end gap-3"><div className="min-w-0 flex-1"><Slider label="Age" value={age} min={5} max={85} unit=" years" onChange={(v) => { setAge(v); reset(seed); }} /></div><Button variant="outline" onClick={() => reset(seed + 1)}><Shuffle className="h-4 w-4" /> New person</Button></div>
      <div className="grid grid-cols-3 gap-2"><Stat label="Longest order" value={`${orderHours(age)} h`} /><Stat label="Order ends at" value={`${ends} min`} tone={lapsed ? RED : undefined} /><Stat label="Clock" value={`${now} min`} /></div>
      <svg viewBox="0 0 340 170" className="mt-3 h-auto w-full" role="img" aria-label={`Timeline at ${now} minutes`}><title>{`Timeline at ${now} minutes`}</title>
        <text x={16} y={14} fontSize={11} fill="currentColor">danger to self or others</text><line x1={16} x2={324} y1={110 - 4 * 9} y2={110 - 4 * 9} stroke={GREEN} strokeDasharray="5 4" /><text x={324} y={110 - 4 * 9 + 13} textAnchor="end" fontSize={10} fill={GREEN}>below this line: release</text>
        <path d={pathOf(pts.map(([m, h]) => [m, h] as [number, number]), X, (h) => 110 - h * 9)} fill="none" stroke={RED} strokeWidth={3} /><line x1={16} x2={324} y1={124} y2={124} stroke="currentColor" strokeWidth={1.5} />
        {Array.from({ length: 12 }, (_, i) => (i + 1) * 15).map((m) => { const i = m / 15 - 1; const past = i < due; const ok = hit[i]; return <g key={m}><circle cx={X(m)} cy={124} r={5.5} fill={past ? (ok ? GREEN : RED) : 'hsl(var(--card))'} stroke="currentColor" strokeWidth={1.2} />{past && <text x={X(m)} y={127.5} textAnchor="middle" fontSize={9} fill="#fff">{ok ? '✓' : '!'}</text>}{m % 30 === 0 && <text x={X(m)} y={144} textAnchor="middle" fontSize={10} fill="currentColor">{m}</text>}</g>; })}
        {ends <= RMAX && <><line x1={X(ends)} x2={X(ends)} y1={22} y2={118} stroke={AMBER} strokeWidth={2} /><text x={X(ends) - 4} y={30} textAnchor="end" fontSize={10} fill={AMBER}>order ends</text></>}{exam !== null && <text x={X(exam)} y={160} textAnchor="middle" fontSize={11} fill={BLUE}>▲ exam</text>}<line x1={X(end)} x2={X(end)} y1={20} y2={132} stroke={BLUE} strokeWidth={2} /></svg>
      <div className="mt-2 flex flex-wrap gap-2">{!over && <Button variant={clock.running ? 'soft' : 'primary'} onClick={() => clock.setRunning(!clock.running)}>{clock.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Start</>}</Button>}
        <Button variant="outline" disabled={over} onClick={() => setChecks([...checks, now])}>Check: breathing, skin, pulses, needs</Button><Button variant="outline" disabled={over || exam !== null} onClick={() => setExam(now)}>See the person face to face</Button><Button variant="outline" disabled={over} onClick={() => setOrders([...orders, now])}>Renew the order</Button><Button variant="outline" disabled={over || now < 1} onClick={() => { setOut(now); clock.setRunning(false); }}>Release</Button><Button variant="ghost" onClick={() => reset(seed)}><RotateCcw className="h-4 w-4" /> Again</Button></div>
      <div className="mt-3">{over ? <Verdict tone={missed === 0 && exam !== null && exam <= 60 && !lapsed && safe && late <= 10 ? 'ok' : 'warn'} title={out === null ? 'Three hours, and nobody released the person.' : !safe ? 'Released while still in danger.' : late <= 10 ? 'Released in time.' : `Released ${late} minutes after calm.`}>{missed > 0 ? `${missed} checks missed. ` : 'All checks done. '}{exam === null ? (end >= 60 ? 'No face-to-face exam within the first hour. ' : 'Do the face-to-face exam within the hour, even after an early release. ') : exam <= 60 ? `Exam at ${exam} minutes. ` : `Exam only at ${exam} minutes: the limit is 60. `}{lapsed ? 'The order had run out. ' : ''}Now debrief with the person and the team.</Verdict> : <Verdict tone={lapsed || missed > 0 ? 'stop' : safe && now > 5 ? 'ok' : 'info'} title={lapsed ? 'The order has run out: renew after an exam, or release.' : missed > 0 ? `${missed} check${missed === 1 ? '' : 's'} missed.` : safe && now > 5 ? 'Calm now. What are you waiting for?' : 'Still dangerous. Keep watching.'}>A quiet person may be calm or may have stopped breathing. Look at the chest first.</Verdict>}</div>
      <Note>Orders: 18 or older 4 h, 9 to 17 years 2 h, under 9 years 1 h, up to 24 h in total. Face up, head raised, someone always present. Six minutes pass each second.</Note>
    </Frame>
  );
}

/* ───────────── handoff-builder ───────────── */
interface HoCase { who: string; lines: Record<Exclude<Slot, 'X'>, string>; junk: string[]; why: string }
const HANDS: HoCase[] = [
  { who: 'Girl, 6, belly pain, waits for an ultrasound', lines: { I: 'Watch closely.', P: '6 years, 21 kg, right-sided belly pain since last night, white count 15, one fluid bolus, pain treated.', A: 'You: read the ultrasound by 20:00 and press on her belly again.', S1: 'If the appendix is not seen and she still hurts, call surgery. If the pain suddenly stops, think of rupture.', S2: 'So: scan by eight, recheck, surgery if unclear or worse. Right?' }, junk: ['Her cousin had the flu in March.', 'The printer in room 4 is broken.'], why: 'The next doctor must know what to do with an unclear scan.' },
  { who: 'Man, 70, chest pain, second troponin pending', lines: { I: 'Watch closely.', P: '70 years, pressure in the chest for two hours, first tracing and troponin normal, aspirin given.', A: 'You: second troponin at 19:30, repeat the tracing if pain returns.', S1: 'If the troponin rises or the ST segment moves, call cardiology at once.', S2: 'So: troponin at half past seven, tracing with pain, cardiology if either changes.' }, junk: ['He prefers window seats.', 'He had his tonsils out in 1962.'], why: 'A pending result without an “if, then” gets lost.' },
  { who: 'Baby boy, 5 weeks, fever', lines: { I: 'Watch closely.', P: '5 weeks, 4.2 kg, 38.4 °C at home, looks well, blood markers raised, urine clean, lumbar puncture done.', A: 'You: spinal fluid count at 21:00, then decide with pediatrics.', S1: 'If he feeds poorly, looks gray or breathes fast, treat for sepsis now and do not wait for results.', S2: 'So: count at nine, sepsis treatment if he looks ill, pediatrics either way.' }, junk: ['The car seat is red.', 'The mother likes the nurse on night shift.'], why: 'Young infants change fast. Say what “worse” looks like.' },
  { who: 'Woman, 34, drunk after a fall, asleep', lines: { I: 'Watch closely.', P: '34 years, alcohol, fell on stairs, small cut on the head sutured, no CT yet.', A: 'You: wake her and examine every 30 minutes, check glucose at 23:00.', S1: 'If she is not clearer by 01:00, vomits or has one wide pupil, CT at once.', S2: 'So: wake every half hour, glucose at eleven, CT if she does not clear.' }, junk: ['She works in a bank.', 'Her phone has a cracked screen.'], why: '“Let her sleep it off” is how a bleed is missed.' },
];
function HandoffBuilder() {
  const g = useGame(1); const [cur, setCur] = useState<Slot>('I'); const [put, setPut] = useState<Record<number, Slot>>({}); const [checked, setChecked] = useState(false);
  const c = useMemo(() => { const r = rng(g.seed * 43 + 3); const h = HANDS[(g.seed - 1) % HANDS.length]; const keys = ['I', 'P', 'A', 'S1', 'S2'] as Exclude<Slot, 'X'>[]; const gone = keys[Math.floor(r() * 5)]; return { h, gone, rows: shuffle(r, [...keys.filter((k) => k !== gone).map((k) => ({ s: k as Slot, t: h.lines[k] })), ...h.junk.map((t) => ({ s: 'X' as Slot, t }))]) }; }, [g.seed]);
  const n = Object.keys(put).length; const wrong = c.rows.filter((r, i) => put[i] !== r.s).length; const text = (['I', 'P', 'A', 'S1', 'S2'] as Exclude<Slot, 'X'>[]).map((k) => c.h.lines[k]).join(' '); const left = missingSlots(c.rows.map((r) => r.s)); const nm = (s: Slot) => SLOTS.find((x) => x.id === s)!;
  return (
    <Frame id="handoff-builder" title="Build the handoff" sub="Sort the notes into I-PASS, throw out the noise, and find the piece nobody said" src={['cr-ipass']}>
      <p className="mb-2 rounded-xl bg-muted/60 p-2.5 text-sm font-medium">{c.h.who}</p>
      <div className="mb-1 text-sm font-medium">1. Choose a box, then tap the notes that belong in it</div>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">{SLOTS.map((s) => <Pick key={s.id} on={cur === s.id} disabled={checked} onClick={() => setCur(s.id)}><b>{s.id === 'X' ? '✕' : s.id[0]}</b> {s.l}<span className="block text-xs font-normal text-muted-foreground">{s.hint}</span></Pick>)}</div>
      <div className="mt-2 grid gap-1.5">{c.rows.map((r, i) => <Pick key={r.t} on={put[i] !== undefined} disabled={checked} tone={checked ? (put[i] === r.s ? 'ok' : 'bad') : undefined} onClick={() => setPut({ ...put, [i]: cur })}>{put[i] !== undefined && <span className="mr-1.5 rounded bg-primary px-1.5 py-0.5 text-xs font-bold text-primary-foreground">{put[i] === 'X' ? '✕' : put[i][0]}</span>}{r.t}{checked && put[i] !== r.s && <span className="block text-xs font-normal">Belongs in: {nm(r.s).l.toLowerCase()}.</span>}</Pick>)}</div>
      {!checked ? <div className="mt-2"><Button disabled={n < c.rows.length} onClick={() => setChecked(true)}>{n < c.rows.length ? `${c.rows.length - n} notes left` : 'Check'}</Button></div> : <p className="mt-2 text-sm" aria-live="polite">{wrong === 0 ? 'All notes in the right box.' : `${wrong} in the wrong box.`}</p>}
      {checked && <div className="mt-3"><div className="mb-1 flex justify-between text-sm font-medium"><span>2. Which piece did nobody say?</span><Score right={g.right} total={g.total} /></div><Choices items={SLOTS.filter((s) => s.id !== 'X').map((s) => ({ id: s.id, l: s.l }))} guess={g.guess} right={c.gone} onPick={(id) => g.answer(id, id === c.gone)} /></div>}
      {g.guess !== null && <div className="mt-3 space-y-2"><Verdict tone={g.guess === c.gone ? 'ok' : 'stop'} title={`Missing: ${left.map((s) => nm(s).l.toLowerCase()).join(', ')}.`}>It could sound like this: “{c.h.lines[c.gone]}” {c.gone === 'S1' && c.h.why}</Verdict><div className="rounded-xl border p-3 text-sm"><div className="mb-1 text-xs font-semibold text-muted-foreground">Read it aloud: about {speakSec(text)} seconds</div>{(['I', 'P', 'A', 'S1', 'S2'] as Exclude<Slot, 'X'>[]).map((k) => <p key={k}><b>{k[0]}</b> {c.h.lines[k]}</p>)}</div><Button onClick={() => { g.next(); setPut({}); setChecked(false); setCur('I'); }}><Shuffle className="h-4 w-4" /> Next patient</Button></div>}
    </Frame>
  );
}

/* ───────────── consult-call ───────────── */
const CALLS: { l: string; steps: string[]; noise: string[]; tip: string }[] = [
  { l: 'Cold hand, child', steps: ['“Dr. Ortiz, emergency department. Is this orthopedics on call?”', '“I need you here now for a 4-year-old with a pulseless hand.”', '“Elbow fracture an hour ago. The hand is pale and cold, pulse not found by Doppler.”', '“Splinted, pain treated, nothing by mouth. Would you add anything before you arrive?”', '“So you come within ten minutes and I call the operating room. Thank you.”'], noise: ['“She was born at 39 weeks and has two brothers.”', '“Sorry to bother you, I know it is late.”', '“The first film was a bit rotated, so we repeated it, and then…”'], tip: 'Ten words after the name, the surgeon is already standing up.' },
  { l: 'Belly, adult', steps: ['“Dr. Chen, emergency department, calling the surgery resident.”', '“I need you to see a 68-year-old with a rigid belly in the next 15 minutes.”', '“Sudden pain two hours ago, pressure 92, free air on CT, lactate 4.”', '“Fluid and antibiotics are running, blood is ready. Do you want anything else first?”', '“You come down now, I tell the operating room. I will call if the pressure falls.”'], noise: ['“He had a colonoscopy in 2009 that was fine.”', '“I am not sure this is for you, but…”', '“His neighbor says that he never complains.”'], tip: 'A number (pressure 92) says more than “quite unwell”.' },
  { l: 'Advice, not a visit', steps: ['“Dr. Haddad, emergency department. Am I speaking with pediatric neurology?”', '“I need advice by phone: can this 3-year-old go home after a first febrile seizure?”', '“Three minutes, both sides, back to normal within half an hour, fever from an ear.”', '“I plan no scan and a visit with his own doctor. Do you agree?”', '“So home tonight, written seizure advice, and you see him if it happens again.”'], noise: ['“The grandmother is very worried and has many questions.”', '“We had three of these today, it is that season.”', '“I looked it up, but I wanted to be sure, you know.”'], tip: 'Say what you want: advice, a visit, or a bed. They are three different calls.' },
];
function ConsultCall() {
  const [k, setK] = useState(0); const [round, setRound] = useState(1); const [said, setSaid] = useState<number[]>([]); const [end, setEnd] = useState(false); const C5 = ['Contact', 'Core question', 'Communicate', 'Collaborate', 'Close the loop']; const c = CALLS[k];
  const all = [...c.steps, ...c.noise]; const order = useMemo(() => shuffle(rng(round * 47 + k), [0, 1, 2, 3, 4, 5, 6, 7]), [round, k]); const secs = speakSec(said.map((i) => all[i]).join(' ')); const noise = said.filter((i) => i >= 5).length; const miss = [0, 1, 2, 3, 4].filter((i) => !said.includes(i)); const core = said.filter((i) => i < 5); const sorted = core.every((v, i) => i === 0 || core[i - 1] < v); const pos = said.indexOf(1);
  const reset = (n: number) => { setK(n); setSaid([]); setEnd(false); setRound((r) => r + 1); };
  return (
    <Frame id="consult-call" title="The 30-second call" sub="Tap the sentences in the order you would say them. Leave out what does not help" src={['cr-five']}>
      <Segmented value={String(k)} onChange={(v) => reset(Number(v))} options={CALLS.map((x, i) => ({ v: String(i), l: x.l }))} />
      <svg viewBox="0 0 340 34" className="mt-3 h-auto w-full" role="img" aria-label={`Call lasts ${secs} seconds`}><title>{`Call lasts ${secs} seconds`}</title><rect x={8} y={8} width={324} height={12} rx={6} className="fill-muted" /><rect x={8} y={8} width={Math.min(324, (secs / 60) * 324)} height={12} rx={6} fill={secs > 40 ? RED : secs > 30 ? AMBER : GREEN} />{[0, 15, 30, 45, 60].map((s) => <text key={s} x={8 + (s / 60) * 324} y={32} fontSize={10} textAnchor={s === 0 ? 'start' : s === 60 ? 'end' : 'middle'} fill="currentColor">{s} s</text>)}<line x1={170} x2={170} y1={4} y2={22} stroke="currentColor" strokeWidth={2} /></svg>
      <div className="mt-2 grid gap-3 md:grid-cols-2">
        <div className="min-w-0"><div className="mb-1 text-sm font-medium">You could say</div><div className="grid gap-1.5">{order.filter((i) => !said.includes(i)).map((i) => <Pick key={i} disabled={end} onClick={() => setSaid([...said, i])}>{all[i]}</Pick>)}{said.length === all.length && <p className="text-sm text-muted-foreground">Everything is in the call.</p>}</div></div>
        <div className="min-w-0"><div className="mb-1 text-sm font-medium">Your call, {secs} seconds</div><ol className="grid gap-1.5">{said.map((i, n) => <li key={i}><Pick on disabled={end} tone={end ? (i >= 5 ? 'bad' : 'ok') : undefined} onClick={() => setSaid(said.filter((x) => x !== i))}><span className="mr-1 text-xs text-muted-foreground">{n + 1}.</span>{all[i]}{end && <span className="block text-xs font-normal">{i >= 5 ? 'Leave this out.' : C5[i]}</span>}</Pick></li>)}{!said.length && <li className="rounded-xl border border-dashed p-3 text-sm text-muted-foreground">It rings. What do you say first?</li>}</ol></div>
      </div>
      <div className="mt-3">{!end ? <Button disabled={said.length < 3} onClick={() => setEnd(true)}>End the call</Button> : <div className="space-y-2"><Verdict tone={!miss.length && !noise && sorted ? 'ok' : 'warn'} title={!miss.length && !noise && sorted ? 'Clear, short, and nothing missing.' : 'The listener had to work.'}>{miss.length > 0 && `Missing: ${miss.map((i) => C5[i].toLowerCase()).join(', ')}. `}{noise > 0 && `${noise} sentence${noise === 1 ? '' : 's'} did not help. `}{pos > 1 && 'The request came late: say it right after your name. '}{!sorted && pos <= 1 && 'The order jumped. '}{c.tip}</Verdict><Button onClick={() => reset((k + 1) % CALLS.length)}><Shuffle className="h-4 w-4" /> Next call</Button></div>}</div>
      <Note>The five Cs name the story before the question. Many teachers put the request second, as here, so that the listener knows what to listen for.</Note>
    </Frame>
  );
}

/* ───────────── safe-to-go ───────────── */
type Row = 'vitals' | 'tests' | 'words' | 'ride' | 'drugs' | 'back' | 'home';
const ROWS: { id: Row; l: string }[] = [{ id: 'vitals', l: 'Last vital signs' }, { id: 'tests', l: 'Tests' }, { id: 'words', l: 'Patient says' }, { id: 'drugs', l: 'Medicine' }, { id: 'ride', l: 'Way home' }, { id: 'home', l: 'At home' }, { id: 'back', l: 'Return advice' }];
interface Go { who: string; hr: [number, number, number]; badHr: [number, number, number]; vs: string; badVs: string; ok: Record<Exclude<Row, 'vitals'>, string>; bad: Record<Exclude<Row, 'vitals'>, string>; fix: Record<Row, string> }
const GOS: Go[] = [
  { who: 'Girl, 3 years, 14 kg, vomiting, now drinking', hr: [148, 124, 112], badHr: [148, 152, 168], vs: '37.2 °C, 26 breaths, capillary refill 1 second', badVs: '37.1 °C, 38 breaths, capillary refill 4 seconds', ok: { tests: 'Glucose 88 mg/dL', words: 'Mother: “Small sips every five minutes. Wet diaper at least every eight hours.”', drugs: '2 mL by oral syringe, line marked, first dose drawn up by mother', ride: 'Grandfather drives, child seat in the car', home: 'Two adults tonight, pharmacy open', back: 'Green vomit, blood, no urine for 8 hours, hard to wake: back here, any time' }, bad: { tests: 'Urine culture sent, no name and no phone number on the plan', words: 'Mother nods. Asked to repeat: “Something about juice?”', drugs: '“One teaspoon as needed”, no syringe, no weight on the paper', ride: 'Bus, 70 minutes, at 11 p.m., child asleep and vomiting', home: 'No running water since Monday', back: '“Come back if worse”' }, fix: { vitals: 'The pulse climbs without fever and the skin refills slowly: she is still dry, or something else is wrong. Examine again.', tests: 'Write who reads the culture, by when, and a working number.', words: 'Teach back once more, with an interpreter if needed.', drugs: 'Dose in mL by weight, hand over an oral syringe, watch one dose.', ride: 'Find a ride or let them stay until morning.', home: 'She cannot rehydrate without water. Social work, or observe overnight.', back: 'Name signs, a time and a place.' } },
  { who: 'Man, 72, chest tightness, feels better', hr: [96, 84, 78], badHr: [96, 102, 112], vs: '132/78, 97% on air, 36.8 °C', badVs: '94/58, 91% on air, 37.6 °C', ok: { tests: 'Two troponins and two tracings, all normal', words: '“It was not a heart attack. If it returns for more than five minutes I call 911.”', drugs: 'No new medicine, old list checked', ride: 'Daughter waits at the door', home: 'Lives with his wife, one flight of stairs, walked it here', back: 'Pain, sweat, breathlessness: 911. Clinic on Thursday at 10' }, bad: { tests: 'First troponin normal, second one “in the lab”', words: '“They said that I had a small heart attack?”', drugs: 'New blood pressure tablet, the same as one he already takes', ride: 'His own car, after a medicine that made him drowsy', home: 'Alone, third floor, could not stand up without help here', back: '“See someone if you feel bad”' }, fix: { vitals: 'Over 65, a pulse above 101, a pressure below 97 or a saturation below 92% each doubled the odds of admission within a week. Find the cause.', tests: 'A result that can change today’s plan is a reason to wait.', words: 'He has the wrong diagnosis in mind. Explain and teach back.', drugs: 'A double dose drops his pressure. Compare with the list he takes now.', ride: 'No driving when drowsy. Call a family member or a taxi.', home: 'Walk him first. If he cannot stand, he cannot go.', back: 'Name signs, a time and a place.' } },
  { who: 'Teenager, 16, asthma attack', hr: [128, 112, 98], badHr: [128, 126, 134], vs: '98% on air, 20 breaths, full sentences', badVs: '92% on air, 32 breaths, short sentences', ok: { tests: 'None pending', words: '“Orange one every day, blue one when tight. If I need blue again within four hours, I come back.”', drugs: 'Inhaler and spacer in hand, technique shown', ride: 'Father drives', home: 'Parents awake, inhalers at home', back: 'Cannot finish a sentence, blue inhaler twice in four hours: come back or 911' }, bad: { tests: 'Chest film read by nobody yet', words: '“I stop the orange one when I feel fine, right?”', drugs: 'Prescription printed, pharmacy opens on Monday', ride: 'Walks home alone at midnight, 6 °C', home: 'No inhaler left and two smokers in the flat, no plan', back: '“Good luck”' }, fix: { vitals: 'Fast breathing and 92% an hour after treatment: this is not over. Treat and observe.', tests: 'Read the film before the patient leaves.', words: 'He will stop the medicine that keeps him well. Teach back.', drugs: 'Give the first days’ supply in hand.', ride: 'Call a parent. Cold air and a walk can start it again.', home: 'Supply an inhaler and a written plan, talk about smoke.', back: 'Name signs, a time and a place.' } },
];
function SafeToGo() {
  const g = useGame(4);
  const c = useMemo(() => { const r = rng(g.seed * 53 + 6); const p = GOS[g.seed % GOS.length]; const i = Math.floor(r() * 9); return { p, bad: i < 7 ? ROWS[i].id : i === 7 ? ('vitals' as Row) : null }; }, [g.seed]); const right = c.bad ?? 'go'; const hr = c.bad === 'vitals' ? c.p.badHr : c.p.hr;
  const txt = (id: Row) => (id === 'vitals' ? `Heart rate ${hr[2]}, ${c.bad === 'vitals' ? c.p.badVs : c.p.vs}` : c.bad === id ? c.p.bad[id] : c.p.ok[id]); const X = (i: number) => 44 + i * 118; const Y = (v: number) => 92 - ((v - 60) / 120) * 74;
  return (
    <Frame id="safe-to-go" title="Safe to go?" sub="Papers are printed. One line may hide the reason to stop. Tap it, or open the door" src={['cr-oldvs', 'cr-kidvs', 'cr-engel', 'cr-teach', 'cr-dose']}>
      <div className="mb-2 flex items-center justify-between gap-2"><p className="text-sm font-semibold">{c.p.who}</p><Score right={g.right} total={g.total} /></div>
      <div className="grid gap-3 md:grid-cols-[1fr_1.4fr]">
        <svg viewBox="0 0 320 124" className="h-auto w-full" role="img" aria-label={`Heart rate ${hr.join(', then ')}`}><title>{`Heart rate ${hr.join(', then ')}`}</title><rect x={1} y={1} width={318} height={122} rx={10} className="fill-muted" /><text x={12} y={16} fontSize={11} fill="currentColor">heart rate during the visit</text>
          {['arrival', 'after treatment', 'now'].map((l, i) => <text key={l} x={X(i)} y={116} textAnchor={i === 2 ? 'end' : 'middle'} dx={i === 2 ? 22 : 0} fontSize={11} fill="currentColor">{l}</text>)}<path d={`M${X(0)},${Y(hr[0])} L${X(1)},${Y(hr[1])} L${X(2)},${Y(hr[2])}`} fill="none" stroke={BLUE} strokeWidth={3} />
          {hr.map((v, i) => <g key={i}><circle cx={X(i)} cy={Y(v)} r={5} fill={g.guess !== null && c.bad === 'vitals' && i === 2 ? RED : BLUE} /><text x={X(i)} y={Y(v) - 9} textAnchor="middle" fontSize={12} fontWeight={700} fill="currentColor">{v}</text></g>)}</svg>
        <div className="grid gap-1.5">{ROWS.map((r) => <Pick key={r.id} on={g.guess === r.id} disabled={g.guess !== null} tone={g.guess === null ? undefined : r.id === right ? 'ok' : g.guess === r.id ? 'bad' : undefined} onClick={() => g.answer(r.id, r.id === right)}><span className="block text-xs font-semibold text-muted-foreground">{r.l}</span>{txt(r.id)}</Pick>)}
          <Pick on={g.guess === 'go'} disabled={g.guess !== null} tone={g.guess === null ? undefined : right === 'go' ? 'ok' : g.guess === 'go' ? 'bad' : undefined} onClick={() => g.answer('go', right === 'go')}><b>Open the door: safe to go</b></Pick></div>
      </div>
      {g.guess !== null && <div className="mt-3 space-y-2"><Verdict tone={g.guess === right ? 'ok' : 'stop'} title={right === 'go' ? 'Safe to go. Nothing was hidden.' : `Stop at: ${ROWS.find((r) => r.id === c.bad)!.l.toLowerCase()}.`}>{c.bad ? c.p.fix[c.bad] : 'Vital signs settled, nothing pending, the plan was said back, and the way home is clear.'}</Verdict><Button onClick={g.next}><Shuffle className="h-4 w-4" /> Next patient</Button></div>}
    </Frame>
  );
}

export const TOOLS_CR: Record<string, () => ReactElement> = {
  'physics-lab': () => <PhysicsLab />,
  'efast-trainer': () => <EfastTrainer />,
  'heart-windows': () => <HeartWindows />,
  'squeeze-the-vein': () => <SqueezeVein />,
  'needle-to-vein': () => <NeedleToVein />,
  'pus-or-not': () => <PusOrNot />,
  'kidney-scan': () => <KidneyScan />,
  'bladder-volume': () => <BladderVolume />,
  'talk-down': () => <TalkDown />,
  'capacity-check': () => <CapacityCheck />,
  'restraint-clock': () => <RestraintClock />,
  'handoff-builder': () => <HandoffBuilder />,
  'consult-call': () => <ConsultCall />,
  'safe-to-go': () => <SafeToGo />,
};
