/* eslint-disable react-refresh/only-export-components */
import { Fragment, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { LongBone, XrayFrame } from '@/components/ed/Xray';
import type { P2 } from '@/lib/bones';
import { pathOf } from '@/lib/plot';
import { rng } from '@/lib/skin';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  BONES, CENTERS, bowed, newBend, newPull, FAIL, SH_SHARE, abi, ahlThird, ankleStable, cefazolinChild, centersAt, clamp, compartmentCall, curve, cut, deltaP, dense, edgeAt, fragments, fxUrgent, grown, gustilo, inclination, incomplete, canal, newAnkle, newFx, newSalter, newWrist, oneYear, ottawa, outline, phoneLine, pick, poly, radiusFix, round, shaftLimit, swell, third, tiltDeg,
  type AnkleFx, type Bend, type BoneId, type Fx, type OPoint, type Part, type Pattern, type SH, type Weber, type WristDx,
} from '@/lib/clinical/bo';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
const BLUE = 'hsl(212 75% 52%)';
const VIOLET = 'hsl(275 55% 56%)';
const CYAN = '#5fd4ee';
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
const Next = ({ onClick, children = 'Next patient' }: { onClick: () => void; children?: ReactNode }) => <div className="mt-2 flex justify-end"><Button onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button></div>;

/* ═════════════ film parts ═════════════ */
const FILM = '#0b0f13';
/** Bone on film: one bright outline around the union of the shapes, gray inside, darker marrow canal. */
function Bone({ d, inner = [], sw = 1.5, o = 1, fill = '#a3aeb7' }: { d: string[]; inner?: (string | undefined)[]; sw?: number; o?: number; fill?: string }) {
  return (
    <g opacity={o}>
      {d.map((p, i) => <path key={`s${i}`} d={p} fill="#f2f5f8" stroke="#f2f5f8" strokeWidth={sw * 2} strokeLinejoin="round" />)}
      {d.map((p, i) => <path key={`f${i}`} d={p} fill={fill} />)}
      {inner.map((p, i) => (p ? <path key={`c${i}`} d={p} fill="#6c7780" /> : null))}
    </g>
  );
}
const Dark = ({ d, w = 2 }: { d: string; w?: number }) => <path d={d} fill="none" stroke={FILM} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
const Tag = ({ x, y, children, a = 'middle', c = '#dbe3ea', s = 10 }: { x: number; y: number; children: string; a?: 'start' | 'middle' | 'end'; c?: string; s?: number }) => <text x={x} y={y} fontSize={s} fontWeight={600} fill={c} textAnchor={a}>{children}</text>;
/** Clips a drawing to its film. */
const Clip = ({ id, w, h, children }: { id: string; w: number; h: number; children: ReactNode }) => <><defs><clipPath id={id}><rect width={w} height={h} rx={10} /></clipPath></defs><g clipPath={`url(#${id})`}>{children}</g></>;

/* ── shaft films for the builder ── */
function ShaftView({ bone, view, fx, title, bow = 0 }: { bone: BoneId; view: 'ap' | 'lat'; fx: Fx; title: string; bow?: number }) {
  const B = BONES[bone]; const parts = bow ? B[view].map((p) => ({ ...p, b: bowed(p.b, bow) })) : B[view]; const y = fx.at * B.len; const top = 24;
  const shaft = parts.find((p) => !p.faint) ?? parts[0]; const w = edgeAt(shaft.b.R, clamp(y - shaft.y, 0, shaft.b.len)) - edgeAt(shaft.b.L, clamp(y - shaft.y, 0, shaft.b.len));
  const ang = view === 'ap' ? fx.angle : fx.tilt; const whole = fx.kind === 'torus' || bow !== 0; const green = fx.kind === 'greenstick';
  const sh = view === 'ap' ? (fx.shift / 100) * w : 0; const up = -fx.short * 0.55;
  const move = green ? undefined : `translate(${sh.toFixed(1)} ${up.toFixed(1)}) rotate(${ang} 0 ${y})`;
  const at = (p: Part, k: ReactNode) => <g transform={`translate(${p.x} ${p.y})`}>{k}</g>;
  const cid = `bo-${view}-${bone}`;
  return (
    <XrayFrame w={150} h={270} title={title} marker={view === 'ap' ? 'L' : ''} className="h-auto w-full">
      <Clip id={cid} w={150} h={270}>
        <g transform={`translate(75 ${top})`}>
          <g opacity={0.2} stroke="#9fb0c0" fill="#9fb0c0">
            <path d={`M0,-40 V${y}`} strokeWidth={B.soft} fill="none" /><circle cx={0} cy={y} r={B.soft / 2} stroke="none" />
            <path transform={whole ? undefined : `translate(${sh.toFixed(1)} 0) rotate(${ang} 0 ${y})`} d={`M0,${y} V320`} strokeWidth={B.soft} fill="none" />
          </g>
          {parts.map((p, i) => {
            const yy = clamp(y - p.y, 8, p.b.len - 8); const hole = p.hole && <ellipse cx={p.hole[0]} cy={p.hole[1]} rx={p.hole[2]} ry={p.hole[3]} fill="#5d6870" />;
            if (whole) return <Fragment key={i}>{at(p, <><Bone d={[outline(p.b, bow ? undefined : { at: yy, k: i === 0 && parts.length > 1 && view === 'lat' ? 0.6 : 2.8 }), ...(p.up ?? [])]} inner={[canal(p.b)]} sw={1.2} />{hole}</>)}</Fragment>;
            const f = fragments(p.b, yy, green ? 'transverse' : fx.kind);
            const bend = `rotate(${ang} ${(p.x + f.x + (ang >= 0 ? -1 : 1) * f.w).toFixed(1)} ${y})`;
            return (
              <Fragment key={i}>
                <g transform={green ? bend : move}>{at(p, <><Bone d={[f.lower]} inner={[f.lowerCanal]} sw={1.2} />{hole}</>)}</g>
                {at(p, <Bone d={[f.upper, ...(p.up ?? [])]} inner={[f.upperCanal]} sw={1.2} />)}
                {f.wedge && <g transform={`translate(${(sh * 0.5 + (ang >= 0 ? 1 : -1) * f.w * 0.9).toFixed(1)} ${(up / 2).toFixed(1)}) rotate(${10 + ang / 2} 0 ${y})`}>{at(p, <Bone d={[f.wedge]} sw={1} />)}</g>}
              </Fragment>
            );
          })}
        </g>
      </Clip>
      <Tag x={8} y={16} a="start">{view === 'ap' ? 'front' : 'side'}</Tag>
      <Tag x={8} y={262} a="start" s={9} c="#9db0bf">{view === 'ap' ? '\u2190 midline' : '\u2190 front of limb'}</Tag>
    </XrayFrame>
  );
}

/* ── wrist, left hand seen from the back; right view: palm to the left ── */
const C_ = (p: number[][]) => curve(p as P2[]);
const RAD_PA: P2[] = [[118, 262], [118, 225], [113, 202], [105, 183], [101, 171], [102, 160], [118, 156], [134, 149], [150, 140], [165, 133], [169, 143], [164, 165], [154, 188], [146, 212], [143, 235], [143, 262]];
const RAD_LAT: P2[] = [[88, 262], [88, 218], [85, 194], [80, 174], [79, 157], [90, 159], [102, 158], [113, 154], [122, 148], [122, 162], [117, 188], [112, 216], [112, 262]];
const cutY = (p: P2[], y: number, slope: number, keep: 'top' | 'bottom') => { const a: P2 = [40, y - slope], b: P2 = [200, y + slope]; return poly(keep === 'top' ? cut(dense(p), a, b) : cut(dense(p), b, a)); };
const LUN_LAT = C_([[82, 129], [84, 141], [90, 150], [99, 153], [108, 149], [115, 139], [115, 125], [109, 131], [101, 137], [92, 136]]);
export interface WristGeo { dx: WristDx; tilt: number; short: number; at: number }
function WristPA({ g, measure, mark }: { g: WristGeo; measure?: boolean; mark?: boolean }) {
  const broken = g.dx === 'colles' || g.dx === 'smith'; const lost = broken ? clamp(Math.abs(g.tilt - 11) * 0.35, 0, 12) : 0; const s = g.short * 1.86;
  const mv = broken ? `translate(${g.dx === 'colles' ? 4 : 2} ${s.toFixed(1)}) rotate(${lost.toFixed(1)} 130 190)` : undefined;
  const peri = g.dx === 'perilunate', lun = g.dx === 'lunate'; const row = peri ? 'translate(-2 11)' : lun ? 'translate(0 7)' : undefined;
  const t = g.at; const fx: P2 = [138 + 25 * t, 140 - 38 * t];
  const mc = (len: number, w: number) => ({ len, shaft: w * 0.56, prox: w, dist: w * 1.1, flareP: len * 0.3, flareD: len * 0.3, capP: 4, capD: 9 });
  const rot = (p: P2): P2 => { const a = (lost * Math.PI) / 180; const x = p[0] - 130, y = p[1] - 190; return broken ? [130 + x * Math.cos(a) - y * Math.sin(a) + 4, 190 + x * Math.sin(a) + y * Math.cos(a) + s] : p; };
  const u = rot([102, 160]), st = rot([166, 133]);
  return (
    <XrayFrame w={240} h={250} title={`Wrist from the front, ${measure ? 'with measuring lines' : 'generated film'}`} marker="L" className="h-auto w-full">
      <Clip id="bo-wpa" w={240} h={250}>
        <path d="M58,250 C58,190 50,170 52,120 C54,70 60,40 58,0 L172,0 C178,30 200,20 214,0 L236,16 C214,56 196,84 184,120 C178,150 166,190 162,250Z" fill="#9fb0c0" opacity={0.2} />
        <Bone d={[C_([[78, 262], [79, 222], [77, 197], [72, 181], [70, 170], [74, 163], [84, 161], [94, 163], [98, 171], [95, 184], [93, 204], [94, 262]]), 'M70,171L68,156L72,153L78,164Z']} inner={[C_([[82, 262], [83, 215], [84, 195], [88, 195], [89, 215], [90, 262]])]} />
        {broken ? <Bone d={[cutY(RAD_PA, 194, 3, 'bottom')]} inner={['M123,262L123,222L138,222L138,262Z']} /> : <Bone d={[poly(dense(RAD_PA))]} inner={['M123,262L122,212L139,212L138,262Z']} />}
        <g transform={mv}>
          {broken && <Bone d={[cutY(RAD_PA, 192, 3, 'top')]} />}
          <g transform={row}>
            <LongBone shape={mc(92, 12)} x={176} y={74} rot={217} /><LongBone shape={mc(126, 12)} x={146} y={81} rot={184} /><LongBone shape={mc(122, 11.5)} x={122} y={86} rot={180} /><LongBone shape={mc(110, 10)} x={101} y={86} rot={176} /><LongBone shape={mc(102, 10)} x={83} y={89} rot={170} />
            <Bone d={[C_([[156, 88], [158, 78], [170, 74], [182, 80], [181, 90], [170, 93], [162, 92]])]} />
            <Bone d={[C_([[137, 94], [138, 86], [147, 83], [153, 89], [151, 98], [145, 104], [138, 101]])]} />
            <Bone d={[C_([[111, 118], [116, 124], [125, 124], [132, 116], [134, 103], [131, 91], [121, 87], [110, 90], [107, 101]])]} />
            <Bone d={[C_([[103, 126], [106, 114], [105, 100], [104, 90], [92, 88], [79, 92], [78, 100], [86, 111], [96, 121]])]} /><ellipse cx={92} cy={100} rx={5} ry={4} fill="none" stroke="#f2f5f8" strokeWidth={1.4} />
            <Bone d={[C_([[76, 131], [82, 122], [92, 122], [97, 130], [94, 142], [85, 145], [77, 140]])]} /><circle cx={82} cy={131} r={6.5} fill="#c4cdd4" stroke="#f2f5f8" strokeWidth={1.2} />
            <Bone d={[C_([[131, 138], [134, 127], [141, 119], [147, 110], [153, 101], [162, 95], [170, 100], [170, 110], [162, 118], [158, 127], [152, 138], [143, 146], [134, 146]])]} />
            {g.dx === 'scaphoid' && <Dark w={2.2} d={`M${fx[0] - 13},${fx[1] - 7} l8,3 l4,4 l7,2 l9,6`} />}
          </g>
          <Bone d={[peri || lun ? C_([[98, 151], [104, 138], [114, 127], [123, 137], [129, 150], [114, 154]]) : C_([[99, 143], [103, 132], [113, 128], [124, 131], [128, 141], [124, 150], [112, 153], [102, 151]])]} o={peri || lun ? 0.92 : 1} />
        </g>
        {measure && <g stroke={CYAN} strokeWidth={1.6} fill="none"><path d={`M${u[0]},${u[1]} L${st[0]},${st[1]}`} /><path d={`M${u[0]},${u[1]} H${st[0] + 12}`} strokeDasharray="4 3" /><path d={`M${st[0]},${st[1]} H${st[0] + 12}`} strokeDasharray="4 3" /><path d={`M${st[0] + 9},${st[1] + 1} V${u[1] - 1}`} stroke={AMBER} strokeWidth={2.4} /></g>}
        {mark && g.dx === 'scaphoid' && <circle cx={fx[0]} cy={fx[1]} r={17} fill="none" stroke={AMBER} strokeWidth={2.4} />}
        {mark && (peri || lun) && <circle cx={114} cy={142} r={21} fill="none" stroke={AMBER} strokeWidth={2.4} />}
        {mark && broken && <ellipse cx={132} cy={198} rx={38} ry={14} fill="none" stroke={AMBER} strokeWidth={2.4} />}
      </Clip>
      {measure && <><Tag x={236} y={u[1] - 8} a="end" c={AMBER}>{`${round((u[1] - st[1]) / 1.86)} mm`}</Tag><Tag x={8} y={150} a="start" c={CYAN}>{`${inclination(u, st)}\u00b0`}</Tag></>}
      <Tag x={8} y={16} a="start">front</Tag><Tag x={234} y={240} a="end" s={9} c="#9db0bf">{'thumb side \u2192'}</Tag>
    </XrayFrame>
  );
}
function WristLat({ g, measure, mark }: { g: WristGeo; measure?: boolean; mark?: boolean }) {
  const broken = g.dx === 'colles' || g.dx === 'smith'; const turn = broken ? 11 - g.tilt : 0; const s = g.short * 1.86; const dx = g.dx === 'colles' ? 7 : g.dx === 'smith' ? -8 : 0;
  const mv = broken ? `translate(${dx} ${s.toFixed(1)}) rotate(${turn} 100 192)` : undefined;
  const rot = (p: P2): P2 => { const a = (turn * Math.PI) / 180; const x = p[0] - 100, y = p[1] - 192; return broken ? [100 + x * Math.cos(a) - y * Math.sin(a) + dx, 192 + x * Math.sin(a) + y * Math.cos(a) + s] : p; };
  const v = rot([79, 156.3]), d = rot([122, 148]); const peri = g.dx === 'perilunate', lun = g.dx === 'lunate';
  const cap = peri ? 'translate(27 11)' : lun ? 'translate(2 15)' : undefined;
  const ext = (a: P2, b: P2, k: number): P2 => [b[0] + (b[0] - a[0]) * k, b[1] + (b[1] - a[1]) * k];
  const p1 = ext(d, v, 0.55), p2 = ext(v, d, 0.55);
  return (
    <XrayFrame w={200} h={250} title={`Wrist from the side, ${measure ? 'with measuring lines' : 'generated film'}`} marker="L" className="h-auto w-full">
      <Clip id="bo-wlat" w={200} h={250}>
        <g opacity={0.2} fill="#9fb0c0"><path transform={mv} d={`M62,200 C58,150 54,110 62,60 C64,30 66,10 64,-60 L130,-60 C132,50 ${peri ? 156 : 138},100 ${peri ? 152 : 138},140 C138,160 136,180 134,200Z`} /><path d="M63,186 L66,250 L132,250 L135,186Z" /></g>
        <Bone o={0.75} d={[C_([[98, 262], [100, 215], [101, 185], [100, 170], [108, 163], [117, 168], [119, 184], [117, 215], [117, 262]])]} />
        {broken ? <Bone d={[cutY(RAD_LAT, 196, dx > 0 ? -5 : 5, 'bottom')]} inner={['M92,262L92,220L108,220L108,262Z']} /> : <Bone d={[poly(dense(RAD_LAT))]} inner={['M92,262L92,206L108,206L108,262Z']} />}
        <g transform={mv}>
          {broken && <Bone d={[cutY(RAD_LAT, 191, dx > 0 ? -5 : 5, 'top')]} />}
          <Bone o={0.45} d={[C_([[96, 146], [88, 138], [80, 124], [73, 110], [75, 101], [84, 103], [92, 114], [100, 128], [105, 140]])]} />
          <Bone o={0.55} d={[C_([[72, 122], [77, 116], [84, 120], [84, 129], [77, 132]])]} />
          <g transform={cap}>
            <LongBone shape={{ len: 118, shaft: 7, prox: 12, dist: 12, flareP: 30, flareD: 30, capP: 4, capD: 10 }} x={100} y={80} rot={180} />
            <Bone d={[C_([[87, 122], [90, 131], [99, 135], [108, 130], [112, 120], [111, 104], [114, 90], [107, 82], [92, 82], [86, 91], [88, 106]])]} />
          </g>
          <g transform={lun ? 'translate(-27 -2) rotate(-82 99 140)' : undefined}><Bone d={[LUN_LAT]} fill="#bcc6cd" /></g>
        </g>
        {measure && <g stroke={CYAN} strokeWidth={1.8} fill="none"><path d={`M${p1[0]},${p1[1]} L${p2[0]},${p2[1]}`} /><path d="M100,240 V60" strokeDasharray="4 3" opacity={0.7} /><path d={`M${((v[0] + d[0]) / 2 - 42).toFixed(1)},${((v[1] + d[1]) / 2).toFixed(1)} h84`} strokeDasharray="4 3" opacity={0.7} /></g>}
        {mark && (peri || lun) && <g fill="none" strokeWidth={2.2}><path d="M100,240 V60" stroke={CYAN} strokeDasharray="5 4" /><path d={peri ? 'M127,142 m-17,0 a17,17 0 1 0 34,0 a17,17 0 1 0 -34,0' : 'M72,138 m-20,0 a20,22 0 1 0 40,0 a20,22 0 1 0 -40,0'} stroke={AMBER} /></g>}
      </Clip>
      <Tag x={8} y={16} a="start">side</Tag><Tag x={8} y={242} a="start" s={9} c="#9db0bf">{'\u2190 palm'}</Tag><Tag x={192} y={242} a="end" s={9} c="#9db0bf">{'back \u2192'}</Tag>
      {measure && <Tag x={8} y={34} a="start" c={CYAN}>{`${Math.abs(tiltDeg(v, d))}\u00b0 to the ${tiltDeg(v, d) >= 0 ? 'palm' : 'back'}`}</Tag>}
    </XrayFrame>
  );
}

/* ── shoulder, left ── */
export type ShoulderDx = 'normal' | 'anterior' | 'posterior' | 'inferior';
const HUM_OUT = C_([[-17, -17], [-5, -24], [8, -22], [18, -18], [25, -7], [25, 7], [19, 24], [15, 46], [14, 90], [14, 150], [-8, 150], [-8, 90], [-8, 50], [-12, 28], [-22, 13], [-24, -2]]);
const HUM_IN = C_([[-22, -11], [-14, -21], [0, -25], [14, -21], [22, -11], [24, 3], [18, 17], [12, 32], [11, 90], [11, 150], [-11, 150], [-11, 90], [-12, 32], [-18, 17], [-24, 3]]);
function ShoulderAP({ dx, mark, p }: { dx: ShoulderDx; mark?: boolean; p?: number }) {
  const q = clamp(p ?? 0, 0, 1); const t = p !== undefined ? `translate(${134 + 33 * q} ${122 - 24 * q}) rotate(${-20 + 20 * q})` : { normal: 'translate(167 98)', anterior: 'translate(134 122) rotate(-20)', posterior: 'translate(174 98)', inferior: 'translate(152 142) rotate(-148)' }[dx];
  return (
    <XrayFrame w={240} h={230} title={mark ? `Front view of the left shoulder: ${dx}` : 'Front view of a left shoulder, generated film'} marker="L" className="h-auto w-full">
      <Clip id="bo-sap" w={240} h={230}>
        <path d={dx === 'inferior' ? 'M0,24 C60,30 120,24 150,28 L200,0 L240,0 L240,70 C214,110 176,150 150,176 C130,200 124,230 124,230 L0,230Z' : 'M0,24 C60,34 120,26 156,30 C196,36 210,70 212,110 L216,230 L0,230Z'} fill="#9fb0c0" opacity={0.2} />
        <path d="M0,60 C40,62 82,110 92,230 L0,230Z" fill="#05080b" opacity={0.75} />
        <g stroke="#aeb9c1" strokeWidth={6} fill="none" opacity={0.6}>{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M0,${70 + i * 34} C34,${62 + i * 34} 66,${78 + i * 34} ${82 + i * 5},${104 + i * 34}`} />)}</g>
        <Bone o={0.8} d={[C_([[108, 74], [92, 66], [84, 78], [88, 120], [98, 168], [110, 206], [118, 190], [128, 150], [136, 122], [140, 112], [138, 84], [126, 78]])]} fill="#7d8892" />
        <Bone d={[C_([[8, 58], [40, 50], [80, 54], [120, 46], [156, 40], [160, 47], [124, 56], [82, 65], [42, 61], [10, 70]])]} inner={[]} />
        <Bone d={[C_([[96, 78], [118, 66], [146, 53], [172, 48], [186, 54], [184, 62], [168, 62], [148, 66], [124, 80], [104, 88]])]} o={0.9} />
        <ellipse cx={139} cy={98} rx={5.5} ry={19} fill="#a3aeb7" stroke="#f2f5f8" strokeWidth={2.2} />
        <g transform={t}><Bone d={[dx === 'posterior' ? HUM_IN : HUM_OUT]} inner={['M-4,150L-4,58L7,58L8,150Z']} /></g>
        <Bone d={[C_([[122, 80], [126, 70], [138, 67], [146, 73], [144, 82], [135, 82], [128, 86]])]} fill="#c4cdd4" />
        {mark && dx !== 'normal' && <ellipse cx={139} cy={98} rx={12} ry={26} fill="none" stroke={AMBER} strokeWidth={2.4} strokeDasharray="5 4" />}
      </Clip>
      <Tag x={8} y={16} a="start">front</Tag>
      {mark && dx !== 'normal' && <Tag x={232} y={222} a="end" c={AMBER} s={9.5}>{dx === 'posterior' ? 'round head, wide gap' : 'empty socket'}</Tag>}
    </XrayFrame>
  );
}
function ShoulderY({ dx, mark }: { dx: ShoulderDx; mark?: boolean }) {
  const [x, y] = { normal: [100, 100], anterior: [64, 116], posterior: [138, 104], inferior: [98, 146] }[dx] as P2;
  return (
    <XrayFrame w={200} h={230} title={mark ? `Y view: head ${dx === 'normal' ? 'on the socket' : dx}` : 'Y view of the shoulder, generated film'} marker="L" className="h-auto w-full">
      <Clip id="bo-sy" w={200} h={230}>
        <path d="M30,230 C24,150 26,70 60,44 C90,24 130,26 150,48 C176,80 176,160 172,230Z" fill="#9fb0c0" opacity={0.2} />
        <Bone o={0.85} d={[dx === 'inferior' ? C_([[x - 24, y], [x - 16, y + 17], [x, y + 24], [x + 16, y + 17], [x + 24, y], [x + 16, y - 18], [x + 12, y - 60], [x + 11, -10], [x - 11, -10], [x - 12, y - 60], [x - 16, y - 18]]) : C_([[x - 24, y], [x - 17, y - 17], [x, y - 24], [x + 17, y - 17], [x + 24, y], [x + 17, y + 18], [x + 12, y + 40], [x + 11, 240], [x - 11, 240], [x - 12, y + 40], [x - 17, y + 18]])]} />
        <Bone d={[C_([[95, 98], [105, 98], [106, 130], [102, 180], [98, 214], [92, 214], [91, 180], [93, 130]])]} fill="#c4cdd4" />
        <Bone d={[C_([[98, 104], [84, 84], [66, 72], [60, 78], [70, 92], [92, 112]])]} fill="#c4cdd4" />
        <Bone d={[C_([[100, 104], [118, 80], [140, 62], [158, 58], [160, 66], [146, 76], [126, 92], [108, 112]])]} fill="#c4cdd4" />
        <circle cx={100} cy={103} r={5} fill="#e9eef2" />
        {mark && <><circle cx={100} cy={102} r={27} fill="none" stroke={CYAN} strokeWidth={1.8} strokeDasharray="4 4" />{dx !== 'normal' && <circle cx={x} cy={y} r={27} fill="none" stroke={AMBER} strokeWidth={2.4} />}</>}
      </Clip>
      <Tag x={8} y={16} a="start">Y view</Tag><Tag x={10} y={60} a="start" s={9} c="#9db0bf">front</Tag><Tag x={190} y={50} a="end" s={9} c="#9db0bf">back</Tag>
      <Tag x={42} y={74} s={9}>coracoid</Tag><Tag x={166} y={82} s={9}>acromion</Tag>
    </XrayFrame>
  );
}

/* ── growth plate films: distal radius (fingers up) and distal tibia (foot down) ── */
interface Plate { w: number; h: number; meta: P2[]; epi: P2[]; plate: number; up: boolean; x0: number; x1: number; split: number }
const PLATES: Record<'radius' | 'tibia', Plate> = {
  radius: { w: 220, h: 220, up: true, plate: 100, x0: 74, x1: 160, split: 112,
    meta: [[74, 103], [95, 106], [118, 104], [140, 106], [160, 101], [157, 118], [148, 145], [142, 180], [142, 232], [96, 232], [96, 180], [88, 145], [77, 118]],
    epi: [[76, 97], [73, 86], [80, 77], [100, 74], [122, 67], [142, 55], [156, 51], [162, 60], [161, 82], [158, 95], [140, 99], [118, 97], [95, 99]] },
  tibia: { w: 220, h: 220, up: false, plate: 122, x0: 62, x1: 146, split: 110,
    meta: [[88, -14], [134, -14], [134, 50], [138, 85], [147, 118], [128, 121], [104, 117], [82, 121], [62, 118], [70, 85], [86, 50]],
    epi: [[62, 126], [82, 129], [104, 125], [128, 129], [147, 126], [149, 144], [144, 157], [120, 155], [96, 159], [90, 164], [84, 184], [74, 190], [66, 180], [60, 150]] },
};
function SalterFilm({ type, site, flip, k, reveal }: { type: SH; site: 'radius' | 'tibia'; flip: boolean; k: number; reveal: boolean }) {
  const P = PLATES[site]; const s = P.up ? 1 : -1; // direction from plate toward the shaft
  const xs = P.split; const dir = 1; const far = P.x1 + 14;
  const meta = dense(P.meta), epi = dense(P.epi); const c1: P2 = [xs, P.plate], c2: P2 = [far, P.plate + s * 46];
  const keepA = (p: P2[]) => (s > 0 ? cut(p, c2, c1) : cut(p, c1, c2)); const keepB = (p: P2[]) => (s > 0 ? cut(p, c1, c2) : cut(p, c2, c1));
  const mRest = keepB(meta), mCorner = keepA(meta); // corner = beyond the slanted line, next to the plate
  const vert: [P2, P2] = [[xs, 300], [xs, -100]]; const eL = cut(epi, vert[0], vert[1]), eR = cut(epi, vert[1], vert[0]);
  const out = 4 + 7 * k;
  const move = type === 1 || type === 2 ? `translate(${dir * out} ${-s * 2})` : type === 3 ? `translate(${(out * 0.8).toFixed(1)} ${-s * 2.5})` : type === 4 ? `translate(${(out * 0.6).toFixed(1)} ${s * (4 + 4 * k)})` : undefined;
  const crush = type === 5 ? `rotate(${s * -5} ${P.x0} ${P.plate}) translate(0 ${s * 2})` : undefined;
  const line = `M${P.x0 - 4},${P.plate} H${P.x1 + 4}`; const toCorner = `M${P.x0 - 4},${P.plate} H${xs} L${P.x1 + 6},${P.plate + s * 33}`;
  const joint = P.up ? 60 : 166; const red: Record<SH, string[]> = { 1: [line], 2: [toCorner], 3: [`M${P.x1 + 4},${P.plate} H${xs} V${joint}`], 4: [`M${P.x1 + 6},${P.plate + s * 33} L${xs},${P.plate} V${joint}`], 5: [line] };
  const partner = site === 'radius'
    ? <><Bone d={[C_([[38, 232], [38, 170], [32, 130], [34, 118], [54, 117], [60, 128], [56, 170], [56, 232]])]} /><Bone d={[C_([[34, 111], [32, 102], [35, 92], [40, 99], [54, 99], [57, 110], [46, 113]])]} /></>
    : <><Bone d={[C_([[160, -14], [174, -14], [175, 60], [178, 100], [180, 136], [162, 136], [159, 100]])]} /><Bone d={[C_([[161, 142], [180, 142], [183, 164], [176, 190], [168, 192], [161, 170]])]} /></>;
  const next = site === 'radius'
    ? <><Bone d={[C_([[78, 62], [82, 46], [96, 42], [106, 50], [106, 62], [92, 68]])]} /><Bone d={[C_([[112, 58], [114, 44], [128, 30], [146, 18], [156, 24], [150, 40], [132, 54], [120, 62]])]} /></>
    : <Bone d={[C_([[92, 172], [100, 166], [122, 163], [146, 165], [156, 178], [158, 206], [140, 232], [100, 232], [90, 204]])]} />;
  return (
    <XrayFrame w={P.w} h={P.h} title={reveal ? `Salter-Harris type ${type}, distal ${site}` : `Growth plate film of the distal ${site}`} marker={flip ? 'R' : 'L'} className="mx-auto h-auto w-full max-w-sm">
      <Clip id={`bo-sh-${site}`} w={P.w} h={P.h}>
        <g transform={flip ? `translate(${P.w} 0) scale(-1 1)` : undefined}>
          <path d={site === 'radius' ? 'M14,230 C10,150 14,60 30,-10 L196,-10 C200,50 186,150 172,230Z' : 'M40,-10 C50,60 40,130 36,230 L206,230 C206,150 194,70 192,-10Z'} fill="#9fb0c0" opacity={0.2} />
          {partner}
          <Bone d={[poly(type === 2 || type === 4 ? mRest : meta)]} />
          {(type === 3 || type === 4) && <Bone d={[poly(eL)]} />}
          <g transform={move ?? crush}>
            {type === 2 && <Bone d={[poly(mCorner)]} />}
            {type === 4 && <Bone d={[poly(mCorner)]} />}
            <Bone d={[poly(type === 3 || type === 4 ? eR : epi)]} />
          </g>
          <g transform={type <= 2 ? move : undefined}>{next}</g>
          {reveal && red[type].map((d) => <path key={d} d={d} fill="none" stroke={RED} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={type === 5 ? '3 6' : undefined} />)}
        </g>
      </Clip>
    </XrayFrame>
  );
}

/* ── child elbow ── */
export type Gart = 0 | 1 | 2 | 3;
interface ElbowIn { age: number; gart?: Gart; monteggia?: boolean; fat?: boolean; lines?: boolean }
export const capAt = (age: number): { x: number; y: number; r: number } => ({ x: 156 + clamp(5 - age, 0, 5) * 0.8, y: 145, r: 4 + 9 * grown(age, 1) });
const HUM_LAT: P2[] = [[156, -14], [156, 40], [156, 80], [154, 100], [149, 116], [146, 125], [154, 132], [170, 132], [180, 124], [180, 108], [176, 90], [175, 40], [175, -14]];
function ElbowLat({ age, gart = 0, monteggia, fat, lines }: ElbowIn) {
  const c = capAt(age); const yb = 106; const pivot: P2 = [177, yb]; const turn = gart === 2 ? -22 : gart === 3 ? -12 : 0; const sh: P2 = gart === 3 ? [27, -13] : [0, 0];
  const go = (p: P2): P2 => { const a = (turn * Math.PI) / 180; const x = p[0] - pivot[0], y = p[1] - pivot[1]; return [pivot[0] + x * Math.cos(a) - y * Math.sin(a) + sh[0], pivot[1] + x * Math.sin(a) + y * Math.cos(a) + sh[1]]; };
  const cc = go([c.x, c.y]); const fore: P2 = [cc[0] - c.x, cc[1] - c.y]; const third_ = ahlThird(156, cc[0], c.r);
  const dist = <><Bone d={[poly(gart >= 2 ? cut(dense(HUM_LAT), [230, yb + 4], [110, yb - 2]) : dense(HUM_LAT))]} /><path d="M160,118 C166,112 172,112 176,117" fill="none" stroke="#f2f5f8" strokeWidth={1.4} opacity={0.7} />
    {age >= 5 && <circle cx={183} cy={122} r={1.5 + 4 * grown(age, 5)} fill="#a3aeb7" stroke="#f2f5f8" strokeWidth={1.4} />}
    {age >= 7 && <ellipse cx={167} cy={146} rx={2 + 7 * grown(age, 7)} ry={2 + 8 * grown(age, 7)} fill="#8e99a3" stroke="#f2f5f8" strokeWidth={1.3} />}
    {age >= 11 && <circle cx={166} cy={128} r={1.5 + 3 * grown(age, 11)} fill="#c4cdd4" stroke="#f2f5f8" strokeWidth={1.2} />}
    {age >= 1 && <circle cx={c.x} cy={c.y} r={c.r} fill="#a3aeb7" stroke="#f2f5f8" strokeWidth={1.6} />}</>;
  const rad = monteggia ? 'translate(-8 -22) rotate(-3 60 146)' : undefined; const ulnaBroken = monteggia;
  const ULNA: P2[] = [[-70, 164], [60, 164], [120, 163], [138, 160], [144, 156], [150, 162], [162, 165], [172, 161], [179, 152], [183, 141], [194, 139], [202, 150], [199, 168], [184, 180], [140, 181], [90, 180], [40, 180], [-70, 181]];
  return (
    <XrayFrame w={240} h={220} title={`Side view of a child elbow at ${age} years, generated`} marker="L" className="h-auto w-full">
      <Clip id="bo-el" w={240} h={220}>
        <g opacity={0.22} fill="#9fb0c0"><path d="M126,-10 C128,40 126,80 118,112 C80,116 40,120 -10,122 L-10,206 C60,210 140,212 196,204 C226,190 226,150 212,110 C206,70 206,30 206,-10Z" /></g>
        {(fat || gart > 0) && <><path d={C_([[154, 72], [147, 86], [137, 102], [139, 110], [148, 110], [153, 98]])} fill="#030507" /><path d={C_([[178, 78], [186, 88], [193, 102], [190, 110], [182, 110], [179, 98]])} fill="#030507" /></>}
        {gart >= 2 && <Bone d={[poly(cut(dense(HUM_LAT), [110, yb - 4], [230, yb + 2]))]} />}
        <g transform={gart >= 2 ? `translate(${sh[0]} ${sh[1]}) rotate(${turn} ${pivot[0]} ${pivot[1]})` : undefined}>{dist}</g>
        {gart === 1 && <Dark d={`M153,${yb - 2} l6,2 l5,-2 l5,3 l9,-1`} w={1.7} />}
        <g transform={`translate(${fore[0].toFixed(1)} ${fore[1].toFixed(1)})`}>
          {ulnaBroken ? <><Bone d={[poly(cut(dense(ULNA), [66, 0], [60, 240]))]} /><g transform="rotate(11 64 172)"><Bone d={[poly(cut(dense(ULNA), [60, 240], [66, 0]))]} /></g></> : <Bone d={[poly(dense(ULNA))]} />}
          {age >= 9 && <ellipse cx={201} cy={143} rx={2 + 3 * grown(age, 9)} ry={3 + 6 * grown(age, 9)} fill="#c4cdd4" stroke="#f2f5f8" strokeWidth={1.3} />}
          <g transform={rad}><Bone d={[C_([[-70, 141], [50, 140], [92, 140], [112, 138], [126, 136], [130, 145], [126, 154], [112, 153], [92, 152], [50, 153], [-70, 154]])]} />
            {age >= 3 && <ellipse cx={135} cy={145} rx={1.5 + 1.8 * grown(age, 3)} ry={3 + 6 * grown(age, 3)} fill="#a3aeb7" stroke="#f2f5f8" strokeWidth={1.4} />}
            {lines && <path d="M20,146.5 L214,144.5" stroke={monteggia ? RED : AMBER} strokeWidth={1.8} strokeDasharray="6 4" />}</g>
        </g>
        {lines && <path d="M156,4 V196" stroke={third_ === 2 || (third_ === 1 && age < 5) ? '#58d68d' : RED} strokeWidth={2} />}
      </Clip>
      <Tag x={8} y={16} a="start">side</Tag><Tag x={8} y={214} a="start" s={9} c="#9db0bf">{'\u2190 front'}</Tag>
    </XrayFrame>
  );
}
function ElbowFront({ age, hot }: { age: number; hot: string | null }) {
  const g = (id: string) => grown(age, CENTERS.find((c) => c.id === id)?.at ?? 99); const on = (id: string) => age >= (CENTERS.find((c) => c.id === id)?.at ?? 99);
  const ring = (id: string) => (hot === id ? { stroke: AMBER, strokeWidth: 3 } : { stroke: '#f2f5f8', strokeWidth: 1.5 });
  const lab = (id: string, x: number, y: number) => on(id) && <Tag key={id} x={x} y={y} c={hot === id ? AMBER : '#e9eef2'} s={11}>{id}</Tag>;
  return (
    <XrayFrame w={200} h={220} title={`Front view of a child elbow at ${age} years, generated`} marker="L" className="h-auto w-full">
      <Clip id="bo-ef" w={200} h={220}>
        <path d="M58,-10 C60,50 36,90 36,130 C38,170 54,200 58,230 L152,230 C156,190 166,160 164,126 C162,90 142,50 142,-10Z" fill="#9fb0c0" opacity={0.2} />
        <Bone d={[C_([[86, -14], [86, 50], [80, 82], [64, 108], [62, 118], [72, 125], [100, 124], [126, 126], [138, 118], [136, 106], [122, 84], [114, 50], [114, -14]])]} inner={['M92,-14L92,56L108,56L108,-14Z']} /><ellipse cx={100} cy={106} rx={11} ry={7} fill="#5d6870" />
        <Bone d={[C_([[74, 152], [90, 156], [106, 152], [108, 164], [102, 182], [98, 234], [78, 234], [76, 184], [72, 164]])]} />
        <Bone d={[C_([[112, 170], [124, 169], [135, 170], [133, 182], [128, 196], [128, 234], [116, 234], [116, 196], [113, 182]])]} />
        {on('C') && <ellipse cx={122} cy={140} rx={3 + 11 * g('C')} ry={3 + 9 * g('C')} fill="#a3aeb7" {...ring('C')} />}
        {on('T') && <ellipse cx={90} cy={140} rx={3 + 12 * g('T')} ry={2 + 7 * g('T')} fill="#a3aeb7" {...ring('T')} />}
        {on('I') && <ellipse cx={56} cy={122} rx={2 + 4.5 * g('I')} ry={3 + 7 * g('I')} fill="#a3aeb7" {...ring('I')} />}
        {on('E') && <ellipse cx={146} cy={122} rx={2 + 3 * g('E')} ry={3 + 7 * g('E')} fill="#a3aeb7" {...ring('E')} />}
        {on('R') && <ellipse cx={123.5} cy={160} rx={4 + 9 * g('R')} ry={1.5 + 3 * g('R')} fill="#a3aeb7" {...ring('R')} />}
        {on('O') && <ellipse cx={98} cy={118} rx={3 + 9 * g('O')} ry={2 + 5 * g('O')} fill="#c4cdd4" opacity={0.9} {...ring('O')} />}
      </Clip>
      {lab('C', 122, 144)}{lab('T', 90, 144)}{lab('I', 42, 126)}{lab('E', 162, 126)}{lab('R', 148, 164)}{lab('O', 98, 122)}
      <Tag x={8} y={16} a="start">front</Tag><Tag x={8} y={214} a="start" s={9} c="#9db0bf">{'\u2190 inner side'}</Tag>
    </XrayFrame>
  );
}

/* ── ankle, mortise view ── */
const TIB_M: P2[] = [[92, -14], [91, 60], [84, 112], [74, 146], [70, 166], [72, 190], [78, 203], [86, 201], [91, 188], [94, 174], [104, 171], [122, 169], [142, 172], [149, 166], [150, 146], [142, 110], [138, 60], [138, -14]];
const FIB_M: P2[] = [[158, -14], [158, 80], [156, 130], [155, 160], [157, 186], [162, 208], [168, 216], [174, 208], [177, 184], [174, 158], [170, 130], [169, 80], [169, -14]];
function AnkleFilm({ a, measure }: { a: AnkleFx; measure?: boolean }) {
  const push = clamp(a.medial - 3, 0, 8) * 1.7; const tf = clamp(a.tibfib - 3.6, 0, 8) * 1.7; const f = dense(FIB_M); const br = a.weber === 'A' ? 190 : a.weber === 'B' ? 152 : a.weber === 'C' ? 104 : 0;
  const slope = a.weber === 'B' ? -14 : a.weber === 'A' ? 1 : -7; const p1: P2 = [140, br - slope], p2: P2 = [190, br + slope];
  const dist = a.weber === 'A' ? 'translate(1.5 3)' : `translate(${Math.max(push, tf).toFixed(1)} 0)${br && push > 0 ? ` rotate(-3 165 ${br})` : ''}`;
  const m: P2[] = dense(TIB_M); const mL = cut(m, [60, 184], [100, 182]), mR = cut(m, [100, 182], [60, 184]);
  return (
    <XrayFrame w={240} h={250} title="Mortise view of the left ankle, generated" marker="L" className="mx-auto h-auto w-full max-w-sm">
      <Clip id="bo-ank" w={240} h={250}>
        <path d="M66,-10 C68,70 50,130 48,180 C46,220 60,250 60,260 L196,260 C204,220 206,180 200,140 C194,90 194,40 194,-10Z" fill="#9fb0c0" opacity={0.2} />
        <g transform={`translate(${push.toFixed(1)} 0)`}><Bone d={[C_([[97, 183], [104, 177], [122, 175], [142, 177], [149, 184], [152, 206], [150, 228], [138, 238], [108, 238], [96, 228], [94, 206]])]} /><Bone d={[C_([[100, 246], [122, 240], [150, 244], [160, 262], [90, 262]])]} /></g>
        {a.malleolus ? <><Bone d={[poly(mL)]} inner={['M104,-14L106,96L128,96L128,-14Z']} /><g transform={`translate(${(push * 0.4 - 1).toFixed(1)} 5)`}><Bone d={[poly(mR)]} /></g></> : <Bone d={[poly(m)]} inner={['M104,-14L106,96L128,96L128,-14Z']} />}
        {br ? <><g transform={dist}><Bone d={[poly(cut(f, p2, p1))]} /></g><Bone d={[poly(cut(f, p1, p2))]} inner={['M162,-14L162,70L166,70L166,-14Z']} /></> : <g transform={`translate(${tf.toFixed(1)} 0)`}><Bone d={[poly(f)]} inner={['M162,-14L162,120L166,120L166,-14Z']} /></g>}
        {measure && <g strokeWidth={2.6}><path d={`M91.5,190 h${(3.4 + push).toFixed(1)}`} stroke={AMBER} /><path d={`M150,154 h${(5.5 + Math.max(tf, br ? push : 0)).toFixed(1)}`} stroke={CYAN} /><path d="M74,170 H184" stroke="#fff" strokeWidth={1} strokeDasharray="3 4" opacity={0.6} /></g>}
      </Clip>
      {measure && <><Tag x={8} y={222} a="start" c={AMBER} s={9.5}>{`inner gap ${a.medial} mm`}</Tag><Tag x={234} y={140} a="end" c={CYAN} s={9.5}>{`${a.tibfib} mm`}</Tag><Tag x={234} y={166} a="end" s={9} c="#c9d3db">joint line</Tag></>}
      <Tag x={8} y={16} a="start">mortise</Tag><Tag x={8} y={242} a="start" s={9} c="#9db0bf">{'\u2190 inner side'}</Tag>
    </XrayFrame>
  );
}
/** Knee end of the leg: shows or hides the high fibula break. */
function KneeEnd({ broken }: { broken: boolean }) {
  const f = dense([[150, 44], [158, 38], [166, 44], [168, 58], [162, 76], [160, 120], [160, 170], [152, 170], [152, 120], [151, 76], [147, 58]] as P2[]);
  return (
    <XrayFrame w={220} h={160} title="Film of the knee end of the lower leg, generated" marker="L" className="mx-auto h-auto w-full max-w-sm">
      <Clip id="bo-ke" w={220} h={160}>
        <path d="M44,-10 C50,40 60,80 66,170 L186,170 C190,100 196,50 196,-10Z" fill="#9fb0c0" opacity={0.2} />
        <Bone d={[C_([[66, -12], [66, 6], [76, 16], [96, 15], [104, 8], [112, 15], [134, 16], [144, 6], [144, -12]])]} />
        {broken ? <><Bone d={[poly(cut(f, [140, 100], [180, 76]))]} /><g transform="translate(5 3) rotate(-3 156 88)"><Bone d={[poly(cut(f, [180, 76], [140, 100]))]} /></g></> : <Bone d={[poly(f)]} />}
        <Bone d={[C_([[62, 34], [66, 27], [98, 28], [102, 22], [106, 27], [110, 22], [114, 28], [146, 27], [149, 36], [142, 52], [128, 74], [124, 110], [124, 172], [88, 172], [88, 110], [82, 74], [68, 52]])]} inner={['M95,172L95,96L117,96L117,172Z']} />
      </Clip>
      <Tag x={8} y={16} a="start">knee end</Tag>
    </XrayFrame>
  );
}

/* ── hip, left, front view ── */
export type HipDx = 'normal' | 'neck' | 'inter' | 'posterior' | 'anterior';
const femUp = (lt: number): P2[] => [[16, -19], [26, -10], [36, -2], [44, 2], [50, -5], [60, -8], [69, 2], [73, 20], [69, 44], [64, 70], [62, 110], [62, 170], [36, 170], [36, 100], [35, 80], [31 - lt * 0.3, 68], [27 - lt, 60], [28, 48], [20, 36], [8, 24]];
const headD = 'M-25,0a25,25 0 1 0 50,0a25,25 0 1 0 -50,0Z';
function HipFilm({ dx, mark }: { dx: HipDx; mark?: boolean }) {
  const C: P2 = [118, 108]; const p = dense(femUp(dx === 'neck' ? 7 : dx === 'anterior' ? 8 : dx === 'posterior' ? -2 : 3));
  const n1: P2 = [38, -20], n2: P2 = [4, 34]; const i1: P2 = [78, -2], i2: P2 = [16, 70]; const at = (t: string, k: ReactNode) => <g transform={`translate(${C[0]} ${C[1]}) ${t}`}>{k}</g>; const cv = 'M44,170L44,92L55,92L55,170Z';
  return (
    <XrayFrame w={250} h={250} title={mark ? `Left hip: ${dx}` : 'Front view of a left hip, generated film'} marker="L" className="h-auto w-full">
      <Clip id="bo-hip" w={250} h={250}>
        <path d="M0,0 L190,0 C214,50 228,110 226,170 L222,250 L70,250 C64,220 30,208 0,206Z" fill="#9fb0c0" opacity={0.2} />
        <Bone d={[C_([[-20, 20], [30, 26], [60, 12], [110, -14], [158, 8], [170, 40], [160, 62], [152, 78], [150, 92], [130, 80], [104, 84], [90, 102], [90, 122], [102, 138], [116, 142], [122, 160], [116, 190], [100, 206], [84, 204], [70, 184], [44, 172], [10, 176], [-20, 170], [-20, 146], [10, 140], [40, 128], [58, 112], [62, 92], [54, 66], [30, 50], [-20, 48]])]} fill="#8d98a1" />
        <ellipse cx={74} cy={156} rx={23} ry={15} fill="#1a2128" stroke="#f2f5f8" strokeWidth={1.4} transform="rotate(28 74 156)" />
        <circle cx={C[0]} cy={C[1]} r={29} fill="#141a20" /><path d="M147,94 A31,31 0 1 0 128,137" fill="none" stroke="#f2f5f8" strokeWidth={3} />
        {dx === 'normal' && at('', <Bone d={[headD, poly(p)]} inner={[cv]} />)}
        {dx === 'neck' && <>{at('rotate(-14)', <Bone d={[headD, poly(cut(p, n2, n1))]} />)}{at('translate(10 -17)', <Bone d={[poly(cut(p, n1, n2))]} inner={[cv]} />)}</>}
        {dx === 'inter' && <>{at('translate(6 -12) rotate(9 50 60)', <Bone d={[poly(cut(p, i1, i2))]} inner={[cv]} />)}{at('rotate(8)', <Bone d={[headD, poly(cut(p, i2, i1))]} />)}</>}
        {dx === 'posterior' && at('translate(24 -32) rotate(13) scale(.94)', <Bone d={[headD, poly(p)]} inner={[cv]} />)}
        {dx === 'anterior' && at('translate(-34 40) rotate(-30) scale(1.04)', <Bone d={[headD, poly(p)]} inner={[cv]} />)}
        {mark && dx !== 'normal' && (dx === 'neck' ? <ellipse cx={C[0] + 24} cy={C[1] + 2} rx={17} ry={34} fill="none" stroke={AMBER} strokeWidth={2.4} transform={`rotate(-38 ${C[0] + 24} ${C[1] + 2})`} /> : dx === 'inter' ? <ellipse cx={C[0] + 50} cy={C[1] + 26} rx={16} ry={48} fill="none" stroke={AMBER} strokeWidth={2.4} transform={`rotate(40 ${C[0] + 50} ${C[1] + 26})`} /> : <circle cx={C[0]} cy={C[1]} r={34} fill="none" stroke={AMBER} strokeWidth={2.4} strokeDasharray="6 4" />)}
      </Clip>
      <Tag x={8} y={16} a="start">front</Tag><Tag x={8} y={242} a="start" s={9} c="#9db0bf">{'\u2190 midline'}</Tag>
    </XrayFrame>
  );
}

/* ═════════════ 1a. fracture builder ═════════════ */
const FX0: Fx = { bone: 'leg', at: 0.5, kind: 'oblique', shift: 50, angle: 15, tilt: 10, short: 10, open: 0, pulse: true, numb: false };
const KINDS: { v: Pattern; l: string }[] = [{ v: 'transverse', l: 'Transverse' }, { v: 'oblique', l: 'Oblique' }, { v: 'spiral', l: 'Spiral' }, { v: 'comminuted', l: 'Comminuted' }, { v: 'greenstick', l: 'Greenstick' }, { v: 'torus', l: 'Torus' }];
const KIND_WHY: Record<Pattern, string> = { transverse: 'straight across: a direct blow or a bend', oblique: 'a slant: bend plus load along the bone; it slides short', spiral: 'a twist: the line winds along the shaft', comminuted: 'more than two pieces: high energy', greenstick: 'one cortex cracked, the other bent: a child', torus: 'both cortices bulge, nothing broken through: a child' };
const Films = ({ fx }: { fx: Fx }) => <div className="grid grid-cols-2 gap-2"><ShaftView bone={fx.bone} view="ap" fx={fx} title={`Front view, ${fx.bone}, generated`} /><ShaftView bone={fx.bone} view="lat" fx={fx} title={`Side view, ${fx.bone}, generated`} /></div>;
function BuilderFree() {
  const [fx, setFx] = useState<Fx>(FX0); const set = (p: Partial<Fx>) => setFx((f) => ({ ...f, ...p })); const kid = incomplete(fx.kind); const urg = fxUrgent(fx);
  return (
    <>
      <Presets onPick={setFx} items={[{ l: 'Car bumper', v: { ...FX0, kind: 'comminuted', shift: 75, angle: -15, open: 6, short: 15 } }, { l: 'Off-ended, looks fine from the front', v: { ...FX0, bone: 'femur', kind: 'transverse', shift: 0, angle: 0, tilt: -25, short: 0 } }, { l: 'Playground wrist', v: { ...FX0, bone: 'forearm', kind: 'torus', at: 0.84, shift: 0, angle: 0, tilt: 0, short: 0 } }, { l: 'Arm wrestler', v: { ...FX0, bone: 'humerus', kind: 'spiral', at: 0.7, shift: 25, angle: 10, tilt: 0, short: 5, numb: true } }]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0"><Films fx={fx} /></div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Bone" value={fx.bone} onChange={(bone) => set({ bone })} options={[{ v: 'humerus', l: 'Humerus' }, { v: 'forearm', l: 'Forearm' }, { v: 'femur', l: 'Femur' }, { v: 'leg', l: 'Tibia' }]} />
          <div className="flex flex-wrap gap-1.5">{KINDS.map((k) => <Chip key={k.v} on={fx.kind === k.v} onClick={() => set({ kind: k.v })}>{k.l}</Chip>)}</div>
          <Slider label="Place along the shaft" value={Math.round(fx.at * 100)} min={25} max={85} unit="%" onChange={(v) => set({ at: v / 100 })} hint={`${third(fx.at)} third`} />
          {!kid && <Slider label="Shift" value={fx.shift} min={-110} max={110} step={5} unit="%" onChange={(shift) => set({ shift })} hint="distal part, percent of bone width; minus is toward the midline" />}
          {fx.kind !== 'torus' && <div className="grid grid-cols-2 gap-3"><Slider label="Angle, front" value={fx.angle} min={-35} max={35} unit={'\u00b0'} onChange={(angle) => set({ angle })} /><Slider label="Angle, side" value={fx.tilt} min={-35} max={35} unit={'\u00b0'} onChange={(tilt) => set({ tilt })} /></div>}
          {!kid && <Slider label="Shortening" value={fx.short} min={0} max={40} step={5} unit=" mm" onChange={(short) => set({ short })} />}
          <Slider label="Wound over the break" value={fx.open} min={0} max={15} step={0.5} unit=" cm" onChange={(open) => set({ open })} />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Pulse beyond it is weak" on={!fx.pulse} onChange={(v) => set({ pulse: !v })} /><Toggle label="Numb beyond it" on={fx.numb} onChange={(numb) => set({ numb })} /></div>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <div className="rounded-xl border-2 border-primary/40 p-3 text-sm" aria-live="polite"><span className="font-semibold">On the phone: </span>{phoneLine(fx)}</div>
        <Verdict tone={urg.length ? 'stop' : 'info'} title={urg.length ? 'Act before the call ends' : 'Splint, relief, orthopedics as the shape demands'}>
          {urg.length ? <Bullets items={urg} /> : <span>Pattern: {KIND_WHY[fx.kind]}. Rotation does not show here: compare the foot or the fingertips with the other side.</span>}
          {fx.open > 0 && <p className="mt-1">By size alone this is type {gustilo(fx.open)}; heavy contamination or damage makes it III. First dose: adult cefazolin 2 g IV; child 30 mg/kg, for example {cefazolinChild(20)} mg at 20 kg, never over 2,000 mg.</p>}
        </Verdict>
      </div>
    </>
  );
}
type BAsk = 'pattern' | 'front' | 'side';
function BuilderQuiz() {
  const q = useQuiz<string>(4); const fx = useMemo(() => { const f = newFx(q.seed); const ask = (['pattern', 'front', 'side'] as BAsk[])[q.seed % 3]; return ask !== 'pattern' && f.kind === 'torus' ? { ...f, kind: 'greenstick' as Pattern, angle: 15, tilt: 10 } : ask === 'side' && f.tilt === 0 ? { ...f, tilt: q.seed % 2 ? 15 : -15 } : f; }, [q.seed]);
  const ask = (['pattern', 'front', 'side'] as BAsk[])[q.seed % 3];
  const right = ask === 'pattern' ? fx.kind : ask === 'front' ? (fx.angle > 0 ? 'varus' : 'valgus') : fx.tilt > 0 ? 'post' : 'ant';
  const opts = ask === 'pattern' ? KINDS : ask === 'front' ? [{ v: 'varus', l: 'Apex lateral (varus)' }, { v: 'valgus', l: 'Apex medial (valgus)' }] : [{ v: 'ant', l: 'Apex anterior' }, { v: 'post', l: 'Apex posterior' }];
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="min-w-0"><Films fx={fx} /></div>
      <div className="min-w-0 space-y-3">
        <Guess q={q} options={opts} right={right} ask={ask === 'pattern' ? 'Name the pattern.' : ask === 'front' ? 'Front view: which way does the apex point?' : 'Side view: which way does the apex point?'} />
        {q.guess && <Verdict tone={q.guess === right ? 'ok' : 'warn'} title={ask === 'pattern' ? `${KINDS.find((k) => k.v === fx.kind)?.l}: ${KIND_WHY[fx.kind]}` : ask === 'front' ? `The distal part swings ${fx.angle > 0 ? 'to the midline, so the point faces out' : 'away from the midline, so the point faces in'}` : `The distal part tips ${fx.tilt > 0 ? 'forward, so the point faces back' : 'back, so the point faces forward'}`}><b>The call: </b>{phoneLine(fx)}</Verdict>}
        <Next onClick={q.next}>Next film</Next>
      </div>
    </div>
  );
}
function FractureBuilder() {
  const [m, setM] = useState<'build' | 'quiz'>('build');
  return (
    <Frame id="fracture-builder" title="Break it, then say it" sub="Move the pieces. Both films redraw and the sentence for the phone call writes itself." src={['bo-merckfx', 'bo-timing', 'bo-chopabx', 'bo-uams']}>
      <div className="mb-3"><Segmented value={m} onChange={setM} options={[{ v: 'build', l: 'Build a fracture' }, { v: 'quiz', l: 'Read new films' }]} /></div>
      {m === 'build' ? <BuilderFree /> : <BuilderQuiz />}
    </Frame>
  );
}

/* ═════════════ 1b. splints ═════════════ */
type Spl = 'ulnar' | 'spica' | 'volar' | 'sugar' | 'longarm' | 'mallet' | 'buddy' | 'sling' | 'ankle' | 'stirrup' | 'knee' | 'traction';
const SPL: Record<Spl, { l: string; pos: string; care: string }> = {
  ulnar: { l: 'Ulnar gutter', pos: 'Wrist slightly back, knuckles bent 70 to 90 degrees, finger joints 5 to 10', care: 'Bent knuckles keep their side ligaments long, so the hand does not stiffen.' },
  spica: { l: 'Thumb spica', pos: 'Wrist back 25 degrees, thumb as if holding a can', care: 'The thumb must be inside, because its muscles pull on the scaphoid.' },
  volar: { l: 'Volar forearm', pos: 'Wrist slightly back, fingers free', care: 'Does not stop turning of the forearm: not for unstable radius fractures.' },
  sugar: { l: 'Sugar tong', pos: 'Forearm neutral, wrist slightly back, slab around the elbow', care: 'Limits turning. Leaves room to swell. Under a week, then a cast.' },
  longarm: { l: 'Long arm posterior', pos: 'Elbow 90 degrees (20 to 40 for a displaced supracondylar fracture)', care: 'Pad the elbow point. Recheck pulse and the OK sign.' },
  mallet: { l: 'Straight splint on the end joint', pos: 'End joint straight or a hair back, middle joint free', care: '8 weeks without one bend. A bend restarts the clock.' },
  buddy: { l: 'Buddy tape', pos: 'Taped to its neighbor above and below the joint', care: 'Moves all day. 3 to 4 weeks. Never for a rotated finger.' },
  sling: { l: 'Sling', pos: 'Forearm level, hand a little higher', care: 'Clavicle 4 to 6 weeks for comfort. Shoulder over 40 years: 5 to 7 days only.' },
  ankle: { l: 'Posterior ankle', pos: 'Ankle 90 degrees', care: 'Stop 2 inches below the fibular head to spare the peroneal nerve.' },
  stirrup: { l: 'Stirrup', pos: 'Ankle 90 degrees, slab under the heel up both sides', care: 'For sprains a lace-up brace works better.' },
  knee: { l: 'Knee immobilizer', pos: 'Knee almost straight', care: 'Holds a torn quadriceps, patellar tendon or patella until surgery.' },
  traction: { l: 'Traction splint', pos: 'Steady pull on the ankle against the pelvis', care: 'Never with a broken tibia in the same leg.' },
};
const SPLX: { t: string; r: Spl; o: Spl[]; why: string }[] = [
  { t: 'Boxer: fifth metacarpal neck, bent 25 degrees, not rotated', r: 'ulnar', o: ['volar', 'spica', 'buddy'], why: 'Holds the little and ring finger rays with the knuckles bent.' },
  { t: 'Fall on the hand, tender snuffbox, normal films', r: 'spica', o: ['volar', 'ulnar', 'sugar'], why: 'A hidden scaphoid fracture is treated as real until MRI or a 1-week recheck.' },
  { t: 'Colles fracture, just reduced', r: 'sugar', o: ['volar', 'spica', 'sling'], why: 'It must stop turning of the forearm, and a fresh wrist needs room to swell.' },
  { t: 'Age 7, buckle fracture of the distal radius', r: 'volar', o: ['longarm', 'sugar', 'spica'], why: 'A removable splint or a bandage is enough: the fracture cannot slip.' },
  { t: 'Both forearm bones broken at mid shaft, age 12', r: 'longarm', o: ['volar', 'spica', 'sling'], why: 'Hold the joint above and below: elbow and wrist.' },
  { t: 'Ball hit the fingertip; the end joint droops', r: 'mallet', o: ['buddy', 'ulnar', 'volar'], why: 'The extensor slip heals only if its ends touch day and night.' },
  { t: 'Ring finger, proximal phalanx shaft, 5 degrees, not rotated', r: 'buddy', o: ['mallet', 'spica', 'sugar'], why: 'Stable and under 10 degrees: early movement wins.' },
  { t: 'Middle third of the clavicle, skin not tented', r: 'sling', o: ['longarm', 'sugar', 'volar'], why: 'Figure-of-eight braces are no better than a plain sling.' },
  { t: 'Bimalleolar ankle fracture, reduced, surgery tomorrow', r: 'ankle', o: ['knee', 'traction', 'buddy'], why: 'Holds the foot at a right angle under the tibia with room to swell.' },
  { t: 'Small outer malleolus fracture (Weber A), stable', r: 'stirrup', o: ['knee', 'traction', 'sling'], why: 'Blocks side-to-side tilt and lets the ankle be.' },
  { t: 'Cannot raise the straight leg, gap above the patella', r: 'knee', o: ['stirrup', 'ankle', 'traction'], why: 'A torn quadriceps tendon needs the knee straight until repair.' },
  { t: 'Closed mid-shaft femur fracture, tibia whole, long transport', r: 'traction', o: ['knee', 'ankle', 'stirrup'], why: 'Length closes the space in the thigh that can hold 1.5 L of blood, and it stops the pain.' },
];
const SKIN = 'hsl(26 38% 68%)';
const Limb = ({ d, w }: { d: string; w: number }) => <path d={d} fill="none" stroke={SKIN} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
const Slab = ({ d, w = 10, o = 0.92 }: { d: string; w?: number; o?: number }) => <path d={d} fill="none" stroke="hsl(200 65% 48%)" strokeOpacity={o} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
const Joint = ({ x, y, held }: { x: number; y: number; held: boolean }) => <circle cx={x} cy={y} r={6} fill={held ? RED : 'none'} stroke={held ? '#fff' : 'currentColor'} strokeOpacity={held ? 1 : 0.55} strokeWidth={1.6} strokeDasharray={held ? undefined : '2 2'} />;
function SplintArt({ k }: { k: Spl }) {
  const arm = k === 'sugar' || k === 'longarm' || k === 'volar' || k === 'spica' || k === 'sling';
  const body = arm ? (
    <><Limb d="M96,24 L100,128" w={42} /><Limb d="M100,132 L226,132" w={34} /><Limb d="M226,132 L262,130" w={28} /><Limb d="M262,132 L298,136" w={19} /><Limb d="M238,120 L268,104" w={11} />
      {k === 'longarm' && <Slab d="M72,30 L74,150 Q76,156 86,156 L240,154" />}
      {k === 'sugar' && <><Slab d="M250,112 L124,112" /><Slab d="M250,152 L92,154 Q74,152 74,128" /></>}
      {k === 'volar' && <Slab d="M136,152 L262,150" />}
      {k === 'spica' && <Slab d="M138,112 L232,112 L268,96" w={12} />}
      {k === 'sling' && <><path d="M72,112 L262,118 L258,160 Q170,176 74,158Z" fill="hsl(200 65% 48%)" opacity={0.75} /><path d="M80,112 L108,6 L252,118" stroke="hsl(200 65% 48%)" strokeWidth={6} fill="none" /></>}
      <Joint x={100} y={132} held={k !== 'volar' && k !== 'spica'} /><Joint x={228} y={132} held={k !== 'sling'} />{k === 'spica' && <Joint x={248} y={114} held />}</>
  ) : k === 'ulnar' ? (
    <><Limb d="M10,132 L122,118" w={40} /><Limb d="M122,118 L188,92" w={36} /><Limb d="M190,92 L206,142 L212,182" w={19} /><Slab d="M34,132 L122,121 L190,96 L205,140 L210,176" w={27} o={0.45} /><Joint x={122} y={118} held /><Joint x={190} y={92} held /><Joint x={206} y={142} held /></>
  ) : k === 'mallet' ? (
    <><Limb d="M14,112 L110,108" w={42} /><Limb d="M110,106 L188,104 L244,104 L290,104" w={26} /><Slab d="M226,88 L298,88" w={9} /><path d="M232,84 V124 M288,84 V124" stroke="hsl(200 40% 75%)" strokeWidth={8} opacity={0.85} /><Joint x={114} y={106} held={false} /><Joint x={190} y={104} held={false} /><Joint x={250} y={104} held /></>
  ) : k === 'buddy' ? (
    <><Limb d="M10,110 L100,110" w={92} /><Limb d="M110,88 L282,86" w={26} /><Limb d="M110,118 L290,116" w={27} /><Limb d="M100,146 L250,146" w={24} />{[150, 224].map((x) => <rect key={x} x={x} y={72} width={22} height={59} rx={5} fill="hsl(200 65% 48%)" opacity={0.85} />)}<Joint x={116} y={118} held={false} /><Joint x={196} y={117} held={false} /><Joint x={256} y={116} held={false} /></>
  ) : k === 'ankle' || k === 'stirrup' ? (
    <><Limb d="M128,8 L128,150" w={48} /><Limb d="M122,164 L222,172" w={34} /><Limb d="M106,166 L128,160" w={36} />{k === 'ankle' ? <Slab d="M97,34 L92,150 Q88,190 112,192 L240,194" /> : <><Slab d="M128,20 L126,186" w={24} o={0.55} /><Slab d="M108,192 L146,192" w={8} /></>}<Joint x={128} y={156} held /><circle cx={146} cy={20} r={5} fill="none" stroke="currentColor" strokeWidth={1.5} /><text x={160} y={24} fontSize={11} fill="currentColor">fibular head: keep off</text></>
  ) : (
    <><Limb d="M8,96 L156,92" w={60} /><Limb d="M156,94 L276,104" w={42} /><Limb d="M282,108 L290,74" w={24} />{k === 'knee' ? <><Slab d="M36,130 L262,130" /><path d="M70,64 V128 M120,64 V128 M196,72 V128 M242,80 V128" stroke="hsl(200 40% 75%)" strokeWidth={9} opacity={0.8} /></> : <><Slab d="M20,136 L312,136 L312,96" w={7} /><path d="M296,100 H312 M22,64 V134" stroke={AMBER} strokeWidth={5} /><path d="M270,56 h34 l-7,-5 m7,5 l-7,5" stroke={AMBER} strokeWidth={2.5} fill="none" /></>}<Joint x={156} y={92} held /><Joint x={14} y={96} held={k === 'traction'} /></>
  );
  return <svg viewBox="0 0 320 204" className="h-auto w-full" role="img" aria-label={`${SPL[k].l} on the limb`}><title>{`${SPL[k].l}: joints held are filled red`}</title>{body}</svg>;
}
function SplintPicker() {
  const [mode, setMode] = useState<'quiz' | 'all'>('quiz'); const [see, setSee] = useState<Spl>('sugar'); const q = useQuiz<Spl>(2);
  const it = SPLX[(q.seed * 5) % SPLX.length]; const opts = useMemo(() => { const r = rng(q.seed + 90); const a: Spl[] = [it.r, ...it.o]; for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.map((v) => ({ v, l: SPL[v].l })); }, [q.seed, it]);
  const show: Spl = mode === 'all' ? see : q.guess ? it.r : see;
  return (
    <Frame id="splint-picker" title="Which splint?" sub="Pick for the injury. The drawing shows the position and which joints are held." src={['bo-splints', 'bo-finger', 'bo-scaph', 'bo-femur']}>
      <div className="mb-3"><Segmented value={mode} onChange={setMode} options={[{ v: 'quiz', l: 'Match the injury' }, { v: 'all', l: 'See every splint' }]} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          {mode === 'quiz' ? (
            <>
              <div className="mb-3 rounded-xl border-2 border-dashed p-3 font-medium">{it.t}</div>
              <Guess q={q} options={opts} right={it.r} ask="Which one holds it?" />
              {q.guess && <div className="mt-3"><Verdict tone={q.guess === it.r ? 'ok' : 'warn'} title={SPL[it.r].l}>{it.why}</Verdict></div>}
              <Next onClick={q.next}>Next injury</Next>
            </>
          ) : <div className="flex flex-wrap gap-1.5">{(Object.keys(SPL) as Spl[]).map((k) => <Chip key={k} on={see === k} onClick={() => setSee(k)}>{SPL[k].l}</Chip>)}</div>}
        </div>
        <div className="min-w-0">
          {mode === 'quiz' && !q.guess ? <p className="rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">Rule: hold the joint above and the joint below. For a hand or finger, hold only what must rest and let the rest move.</p> : (
            <><SplintArt k={show} /><p className="mt-1 text-xs text-muted-foreground">Red dot: joint held. Dashed ring: joint free.</p>
              <div className="mt-2 rounded-xl bg-muted/50 p-3 text-sm" aria-live="polite"><b>{SPL[show].l}.</b> {SPL[show].pos}. {SPL[show].care}</div></>
          )}
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Every splint: pad bone, no closed ring in the first days, pulse and feeling before and after, and a clear line on when to come back: more pain, tingling, blue or cold.</p>
    </Frame>
  );
}

/* ═════════════ 1c. compartment lab ═════════════ */
type Cmp = 'ant' | 'lat' | 'deep' | 'sup';
const CMP: Record<Cmp, { l: string; nerve: string; stretch: string; weak: string; d: string; lx: number; ly: number }> = {
  ant: { l: 'Anterior', nerve: 'deep peroneal: numb first web of the foot', stretch: 'bend the toes down', weak: 'cannot lift the foot and toes', d: C_([[150, 66], [172, 32], [214, 40], [238, 72], [228, 96], [212, 106], [140, 110], [134, 100]]), lx: 184, ly: 74 },
  lat: { l: 'Lateral', nerve: 'superficial peroneal: numb top of the foot', stretch: 'turn the sole in', weak: 'cannot turn the sole out', d: C_([[244, 72], [268, 92], [276, 124], [262, 146], [244, 138], [236, 118], [234, 98]]), lx: 257, ly: 112 },
  deep: { l: 'Deep posterior', nerve: 'tibial: numb sole', stretch: 'bend the toes up', weak: 'cannot curl the toes', d: C_([[112, 126], [140, 118], [206, 118], [226, 140], [206, 158], [160, 162], [118, 154], [104, 140]]), lx: 164, ly: 142 },
  sup: { l: 'Superficial posterior', nerve: 'sural: numb outer edge of the foot', stretch: 'bend the ankle up', weak: 'weak push down', d: C_([[72, 128], [98, 150], [124, 164], [166, 172], [214, 166], [248, 150], [238, 186], [204, 208], [156, 214], [108, 204], [78, 176]]), lx: 162, ly: 194 },
};
function LegSlice({ hit, p, dia, onPick }: { hit: Cmp; p: number; dia: number; onPick: (c: Cmp) => void }) {
  const heat = clamp((p - 10) / 40, 0, 1); const bad = compartmentCall(dia, p) === 'cut';
  return (
    <svg viewBox="0 0 320 236" className="h-auto w-full" role="img" aria-label="Cross-section of the left lower leg with four compartments">
      <title>{`Left lower leg cut across, ${CMP[hit].l} compartment at ${Math.round(p)} mmHg`}</title>
      <ellipse cx={168} cy={120} rx={122} ry={106} fill="hsl(38 60% 78%)" stroke="hsl(26 40% 52%)" strokeWidth={4} />
      {(Object.keys(CMP) as Cmp[]).map((k) => <path key={k} d={CMP[k].d} role="button" tabIndex={0} aria-label={`Choose the ${CMP[k].l} compartment`} onClick={() => onPick(k)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(k); } }} className="cursor-pointer" fill={k === hit ? (bad ? `hsl(${330 - 60 * heat} 35% ${50 - 14 * heat}%)` : `hsl(355 60% ${60 - 8 * heat}%)`) : 'hsl(355 55% 66%)'} stroke={k === hit ? RED : 'hsl(30 30% 92%)'} strokeWidth={k === hit ? 3 + 5 * heat : 3} />)}
      <path d={C_([[82, 74], [112, 60], [146, 62], [132, 96], [112, 122], [92, 108]])} fill="hsl(44 40% 90%)" stroke="hsl(40 25% 55%)" strokeWidth={2} />
      <path d={C_([[100, 80], [122, 74], [118, 96], [108, 104]])} fill="hsl(20 50% 72%)" />
      <circle cx={225} cy={112} r={11} fill="hsl(44 40% 90%)" stroke="hsl(40 25% 55%)" strokeWidth={2} /><path d="M130,112 L214,112" stroke="hsl(30 30% 92%)" strokeWidth={3} />
      <g fontSize={11} fontWeight={700} textAnchor="middle" pointerEvents="none"><text x={114} y={56} fill="#3b2a1a">tibia</text><text x={225} y={116} fill="#3b2a1a" fontSize={9}>fib</text>{(Object.keys(CMP) as Cmp[]).map((k) => <text key={k} x={CMP[k].lx} y={CMP[k].ly} fill="#fff" fontSize={k === 'lat' ? 9.5 : 11}>{k === 'sup' ? 'superficial post.' : k === 'deep' ? 'deep posterior' : k === 'lat' ? 'lateral' : 'anterior'}</text>)}</g>
      <g fontSize={10} fill="currentColor" className="text-muted-foreground"><text x={160} y={11} textAnchor="middle">front</text><text x={2} y={122}>inner</text><text x={318} y={122} textAnchor="end">outer</text></g>
    </svg>
  );
}
function CompartmentLab() {
  const [hit, setHit] = useState<Cmp>('ant'); const [top, setTop] = useState(55); const [dia, setDia] = useState(70); const [mute, setMute] = useState(false);
  const c = useClock({ rate: 0.8, max: 11 }); const now = clamp(c.t + 5, 0, 16); const p = swell(now, top); const d = deltaP(dia, p); const call = compartmentCall(dia, p);
  const cross = top > dia - 30 ? -5 * Math.log(1 - (dia - 30 - 10) / Math.max(0.1, top - 10)) : null; const under = cross !== null && Number.isFinite(cross) ? Math.max(0, now - Math.max(0, cross)) : 0; const past = d < 30;
  const signs = [{ t: 'Pain out of proportion, more medicine', on: d < 45 }, { t: `Pain on stretch: ${CMP[hit].stretch}`, on: past }, { t: `Tingling: ${CMP[hit].nerve}`, on: past && under > 1 }, { t: `Weakness: ${CMP[hit].weak}`, on: past && under > 4 }, { t: 'Pale, no pulse: far too late', on: past && under > 8 }];
  const pts = Array.from({ length: 65 }, (_, i) => [i / 4, swell(i / 4, top)] as [number, number]);
  return (
    <Frame id="compartment-lab" title="The tight compartment" sub="Tap a compartment, run the clock, and watch the gap between diastolic and tissue pressure close." src={['bo-boast10', 'bo-mcq', 'bo-hand2']}>
      <Presets onPick={(v: { top: number; dia: number; mute: boolean }) => { setTop(v.top); setDia(v.dia); setMute(v.mute); c.setT(0); }} items={[{ l: 'Tibia fracture, awake', v: { top: 55, dia: 70, mute: false } }, { l: 'Same leg, low pressure', v: { top: 40, dia: 48, mute: true } }, { l: 'Swollen, not dangerous', v: { top: 30, dia: 80, mute: false } }]} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><LegSlice hit={hit} p={p} dia={dia} onPick={setHit} />
          <p className="text-sm"><b>{CMP[hit].l}</b>: {CMP[hit].nerve}; {CMP[hit].weak}.</p></div>
        <div className="min-w-0 space-y-3">
          <Plot w={340} h={190} x={[0, 16]} y={[0, 100]} xLabel="hours after injury (model)" yLabel="mmHg" xTicks={[0, 4, 8, 12, 16]} yTicks={[0, 20, 40, 60, 80, 100]} title="Compartment pressure against diastolic pressure">
            {(sx, sy) => <>
              <rect x={sx(0)} width={sx(16) - sx(0)} y={sy(Math.max(0, dia))} height={Math.max(0, sy(Math.max(0, dia - 30)) - sy(dia))} fill={RED} opacity={0.14} />
              <path d={`M${sx(0)},${sy(dia)} H${sx(16)}`} stroke={BLUE} strokeWidth={2} /><text x={sx(15.8)} y={sy(dia) - 4} fontSize={10} textAnchor="end" fill={BLUE}>diastolic</text>
              <path d={`M${sx(0)},${sy(dia - 30)} H${sx(16)}`} stroke={RED} strokeWidth={1.5} strokeDasharray="5 4" /><text x={sx(0.3)} y={sy(dia - 30) - 4} fontSize={10} fill={RED}>30 below: act</text>
              <path d={pathOf(pts, sx, sy)} fill="none" stroke={VIOLET} strokeWidth={2.5} /><circle cx={sx(now)} cy={sy(p)} r={5} fill={VIOLET} stroke="#fff" />
            </>}
          </Plot>
          <div className="flex flex-wrap gap-2"><Button variant="soft" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Run</>}</Button><Button variant="outline" onClick={c.reset}><RotateCcw className="h-4 w-4" /> Reset</Button></div>
          <Slider label="Time" value={round(now, 1)} min={0} max={16} step={0.5} unit=" h" onChange={(v) => c.setT(v - 5)} />
          <Slider label="How far it swells" value={top} min={15} max={80} step={5} unit=" mmHg" onChange={setTop} />
          <Slider label="Diastolic pressure" value={dia} min={40} max={100} step={2} unit=" mmHg" onChange={setDia} />
          <Toggle label="Cannot tell you (sedated, blocked, very young)" on={mute} onChange={setMute} />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="Compartment" value={`${Math.round(p)} mmHg`} tone={VIOLET} /><Stat label="Delta" value={`${dia} - ${Math.round(p)} = ${dia - Math.round(p)}`} tone={call === 'cut' ? RED : call === 'watch' ? AMBER : GREEN} /><Stat label="Signs you can use" value={mute ? 'none' : `${signs.filter((s) => s.on).length} of 5`} /></div>
      <ol className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">{signs.map((s, i) => <li key={i} className={cn('rounded-lg border px-2 py-1', s.on && !mute ? 'border-rose-500/50 bg-rose-500/10' : 'text-muted-foreground')}>{i + 1}. {s.t} <b>{mute ? '(hidden)' : s.on ? 'present' : ''}</b></li>)}</ol>
      <div className="mt-3"><Verdict tone={call === 'cut' ? 'stop' : call === 'watch' ? 'warn' : 'ok'} title={call === 'cut' ? 'Delta under 30: surgeon and operating room now' : call === 'watch' ? 'Close: open every dressing, look again within 30 minutes' : 'Blood still gets in. Check every hour'}>{call === 'cut' ? (mute ? 'This patient cannot complain. Only the needle speaks, which is why risk patients who are sedated or blocked get measured.' : 'With clear signs no needle is needed. Split everything to skin, leg at heart level, not higher.') : 'One low number does not end the watch: the curve still climbs, and a fall in blood pressure closes the gap from above.'} The order of the signs is what is taught; the hours are a model, because real legs differ.</Verdict></div>
    </Frame>
  );
}

/* ═════════════ 2a. Salter-Harris ═════════════ */
const SHI: Record<SH, { l: string; hint: string; risk: number; act: string }> = {
  1: { l: 'I: through the plate', hint: 'The whole epiphysis slides; no bone is cut', risk: 1, act: 'Closed reduction if it has moved, cast. If it has not moved the film is normal: tender plate, splint, examine again.' },
  2: { l: 'II: plate and metaphysis', hint: 'A corner of the shaft side comes along', risk: 2, act: 'Closed reduction, cast, early film check. At the distal radius growth stopped early in 0 to 4.3%.' },
  3: { l: 'III: plate and epiphysis', hint: 'The line runs into the joint', risk: 3, act: 'Joint surface must line up: orthopedics today, often a screw.' },
  4: { l: 'IV: through everything', hint: 'Shaft side, plate, and joint in one line', risk: 4, act: 'Orthopedics today, open reduction and fixation as a rule. A step lets bone bridge the plate.' },
  5: { l: 'V: crushed', hint: 'No line. The plate is thinner on one side', risk: 5, act: 'Child orthopedics. The film looks almost normal; the diagnosis is often made when growth stops.' },
};
function SalterTool() {
  const [m, setM] = useState<'quiz' | 'look'>('quiz'); const [ty, setTy] = useState<SH>(2); const [site, setSite] = useState<'radius' | 'tibia'>('radius'); const [k, setK] = useState(60);
  const q = useQuiz<string>(3); const s = useMemo(() => newSalter(q.seed), [q.seed]); const T = (m === 'quiz' ? s.type : ty) as SH; const show = m === 'look' || !!q.guess;
  return (
    <Frame id="salter-harris" title="Where did the plate break?" sub="New films of a child’s wrist and ankle. Follow the dark line, then name the type." src={['bo-shtypes', 'bo-physis', 'bo-sh2']}>
      <div className="mb-3"><Segmented value={m} onChange={setM} options={[{ v: 'quiz', l: 'Read new films' }, { v: 'look', l: 'Compare the five types' }]} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">{m === 'quiz' ? <SalterFilm type={s.type} site={s.site} flip={s.flip} k={s.k} reveal={show} /> : <SalterFilm type={ty} site={site} flip={false} k={k / 100} reveal />}
          <p className="mt-1 text-center text-xs text-muted-foreground">{(m === 'quiz' ? s.site : site) === 'radius' ? 'Distal radius: fingers up, thumb side next to the higher edge' : 'Distal tibia: foot down, inner ankle next to the long tip'}</p></div>
        <div className="min-w-0 space-y-3">
          {m === 'quiz' ? <><Guess q={q} right={String(s.type)} ask="Which Salter-Harris type?" options={([1, 2, 3, 4, 5] as SH[]).map((t) => ({ v: String(t), l: ['I', 'II', 'III', 'IV', 'V'][t - 1] }))} /><Next onClick={q.next}>Next child</Next></>
            : <><div className="flex flex-wrap gap-1.5">{([1, 2, 3, 4, 5] as SH[]).map((t) => <Chip key={t} on={ty === t} onClick={() => setTy(t)}>{SHI[t].l}</Chip>)}</div><Segmented label="Bone" value={site} onChange={setSite} options={[{ v: 'radius', l: 'Distal radius' }, { v: 'tibia', l: 'Distal tibia' }]} />{ty !== 5 && <Slider label="How far it moved" value={k} min={0} max={100} step={10} unit="%" onChange={setK} />}</>}
          {show ? (
            <><Verdict tone={T >= 3 ? 'stop' : 'info'} title={`Type ${SHI[T].l}, ${SH_SHARE[T]}`}>{SHI[T].hint}. {SHI[T].act}</Verdict>
              <div><div className="mb-1 text-xs text-muted-foreground">Risk of growth trouble rises with the type</div><div className="flex gap-1">{[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-3 flex-1 rounded" style={{ background: i <= SHI[T].risk ? `hsl(${130 - i * 26} 65% 48%)` : 'hsl(var(--muted))' }} />)}</div></div></>
          ) : <p className="rounded-xl bg-muted/50 p-3 text-sm text-muted-foreground">Ask in order: does the line leave the plate toward the shaft? Toward the joint? Both? Neither, but the plate is thin? With no fracture line at all, compare the width of the plate from one side to the other.</p>}
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ 2b. the child's elbow ═════════════ */
const GART: Record<Gart, { l: string; t: string; act: string; tone: 'ok' | 'warn' | 'stop' }> = {
  0: { l: 'No fracture', t: 'Line through the middle third, no fat pad', act: 'Normal. If the child will not use the arm, think of a pulled elbow.', tone: 'ok' },
  1: { l: 'I: crack only', t: 'Fat pads up, line still normal', act: 'Long arm cast at 90 degrees for 3 to 4 weeks. Often no crack is visible: the back fat pad alone counts (76% had a fracture).', tone: 'warn' },
  2: { l: 'II: tilted', t: 'Capitellum behind the line, back cortex still joined', act: 'Splint at 20 to 40 degrees. Orthopedics today: reduction, often pins.', tone: 'warn' },
  3: { l: 'III: off', t: 'No contact between the pieces', act: 'Pulse, color, OK sign. Splint at 20 to 40 degrees. Reduction and pins. White hand: operating room now.', tone: 'stop' },
};
function ChildElbow() {
  const [tab, setTab] = useState<'grow' | 'lines'>('lines'); const [age, setAge] = useState(6); const [hot, setHot] = useState<string | null>(null);
  const [g, setG] = useState<Gart>(2); const [mont, setMont] = useState(false); const [lines, setLines] = useState(true);
  const have = centersAt(age); const nx = CENTERS.find((c) => c.at > age); const cap = capAt(age); const th = ahlThird(156, cap.x, cap.r);
  return (
    <Frame id="child-elbow" title="The growing elbow" sub="Centers appear in one order. Two lines and a dark stripe find the fracture that you cannot see." src={['bo-elbowfilm', 'bo-critoe', 'bo-supra', 'bo-fatpad', 'bo-elbow']}>
      <div className="mb-3"><Segmented value={tab} onChange={setTab} options={[{ v: 'lines', l: 'Lines and fractures' }, { v: 'grow', l: 'Which center when' }]} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">{tab === 'grow' ? <div className="grid grid-cols-2 gap-2"><ElbowFront age={age} hot={hot} /><ElbowLat age={age} /></div> : <ElbowLat age={age} gart={mont ? 0 : g} monteggia={mont} lines={lines} />}</div>
        <div className="min-w-0 space-y-3">
          <Slider label="Age" value={age} min={0} max={14} unit=" years" onChange={setAge} />
          {tab === 'grow' ? (
            <>
              <div className="grid gap-1.5">{CENTERS.map((c) => <button key={c.id} type="button" onClick={() => setHot(hot === c.id ? null : c.id)} aria-pressed={hot === c.id} className={cn('flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-sm', hot === c.id && 'border-primary bg-primary/10', age < c.at && 'opacity-50')}><span><b>{c.id}</b> {c.name}</span><span className="text-xs text-muted-foreground">about {c.at} y; range {c.range}</span></button>)}</div>
              <Verdict tone="info" title={`At ${age}: ${have.length ? have.map((c) => c.id).join(', ') : 'no center yet'}`}>{nx ? `Next: ${nx.name.toLowerCase()}, about ${nx.at} years.` : 'All six are there and begin to fuse.'} {age >= 5 && age < 8 ? 'If you see a "trochlea" and no internal epicondyle, the epicondyle has been pulled into the joint.' : 'Sources differ by a year or two, and girls run ahead. Trust the order.'}</Verdict>
            </>
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5">{([0, 1, 2, 3] as Gart[]).map((k) => <Chip key={k} on={!mont && g === k} onClick={() => { setG(k); setMont(false); }}>{GART[k].l}</Chip>)}<Chip on={mont} onClick={() => setMont(true)}>Monteggia</Chip></div>
              <Toggle label="Draw the two lines" on={lines} onChange={setLines} hint="Upright: along the front of the humerus. Dashed: up the middle of the radius" />
              {mont ? <Verdict tone="stop" title="The radius line misses the capitellum">The ulna is broken and the radial head has jumped out in front: Monteggia. Easy to miss when the film stops at the forearm. Film the elbow in every ulna fracture. Orthopedics today.</Verdict>
                : <Verdict tone={GART[g].tone} title={g === 0 ? GART[0].t : `Gartland ${GART[g].l}. ${GART[g].t}`}>{GART[g].act}</Verdict>}
              <p className="text-sm text-muted-foreground">{age === 0 ? 'Under 1 year the capitellum is still cartilage: the film cannot show the line. Ultrasound or a film of the other side helps.' : `At ${age} years the line should cross the ${th === 1 ? 'front or middle' : 'middle'} third of the capitellum. ${age < 5 ? 'Under 5, a quarter of normal elbows fall outside the middle third.' : 'In the study behind the rule, every child of 5 or more did.'}`}</p>
            </>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ 2c. bend or break ═════════════ */
const BEND: Record<Bend, { l: string; see: string }> = {
  torus: { l: 'Torus (buckle)', see: 'Both cortices bulge near the wrist. No line runs across.' },
  greenstick: { l: 'Greenstick', see: 'One cortex has opened, the other only bends.' },
  bow: { l: 'Plastic bow', see: 'The whole shaft curves and there is no line at all. Compare with the other arm.' },
  complete: { l: 'Complete', see: 'Both cortices are through, and the end has slid off.' },
};
const bendFx = (k: Bend, angle: number): Fx => ({ ...FX0, bone: 'forearm', kind: k === 'torus' ? 'torus' : k === 'greenstick' ? 'greenstick' : 'transverse', at: k === 'torus' ? 0.84 : k === 'complete' ? 0.8 : 0.55, shift: k === 'complete' ? 100 : 0, angle, tilt: k === 'torus' ? 0 : -Math.round(angle * 0.7), short: k === 'complete' ? 15 : 0 });
const BendFilms = ({ k, angle }: { k: Bend; angle: number }) => { const fx = bendFx(k, angle); const b = k === 'bow' ? -Math.max(2, angle * 0.8) : 0; return <div className="grid grid-cols-2 gap-2"><ShaftView bone="forearm" view="ap" fx={fx} bow={b} title="Child forearm, front view, generated" /><ShaftView bone="forearm" view="lat" fx={fx} bow={b} title="Child forearm, side view, generated" /></div>; };
function BendOrBreak() {
  const [m, setM] = useState<'quiz' | 'plan'>('plan'); const [k, setK] = useState<Bend>('greenstick'); const [age, setAge] = useState(8); const [angle, setAngle] = useState(20); const [later, setLater] = useState(false);
  const q = useQuiz<Bend>(2); const n = useMemo(() => newBend(q.seed), [q.seed]);
  const K = m === 'quiz' ? n.kind : k, A = m === 'quiz' ? n.age : age, G = m === 'quiz' ? n.angle : angle; const lim = shaftLimit(A); const open = m === 'plan' || !!q.guess; const young = A <= 9; const shown = m === 'plan' && later && young && K !== 'torus' ? oneYear(G) : G;
  const plan: { tone: 'ok' | 'warn' | 'info'; t: string; b: string } = K === 'torus' ? { tone: 'ok', t: 'Bandage or removable splint, home, no repeat film', b: 'FORCE, 965 children of 4 to 15: pain at day 3 was 3.21 with a bandage and 3.14 with rigid immobilization, difference -0.10 (95% CI -0.37 to 0.17). Function was the same over 6 weeks.' }
    : K === 'complete' ? (A >= 4 && A <= 10 ? { tone: 'info', t: 'Badly displaced wrist, age 4 to 10: a cast first is now a real option', b: 'CRAFFT 2026, 750 children: arm score at 3 months 1.64 points lower with a cast alone (95% CI 0.44 to 2.84), a small gap that did not last. It did not prove the two equal. Surgery brought wound and pressure problems. Decide with orthopedics and the family; many US centers still reduce.' } : A > 10 ? { tone: 'warn', t: 'Reduce: little growth is left to straighten it', b: 'CRAFFT stopped at 10 years. Older children keep more of the bend.' } : { tone: 'info', t: 'Orthopedics: under 4 years was not studied in CRAFFT', b: 'Young bone near the wrist straightens well. Check that the story fits the injury.' })
      : G < lim ? { tone: 'ok', t: `${G} degrees is within the limit for ${A} years (under ${lim})`, b: 'Cast with the elbow included, check films in the first weeks. No rotation is accepted at any age.' } : { tone: 'warn', t: `${G} degrees is over the limit for ${A} years (under ${lim})`, b: K === 'bow' ? 'A bow does not remodel as well as it looks, and it can lock the turning of the forearm. Orthopedics for slow, steady straightening.' : 'Reduction with relief on board (see Numbing and Sedation), then a molded cast.' };
  return (
    <Frame id="bend-or-break" title="Bend, buckle or break" sub="Young bone fails in four ways. The type and the age decide, not how bad it looks." src={['bo-force', 'bo-crafft', 'bo-ao', 'bo-remodel']}>
      <div className="mb-3"><Segmented value={m} onChange={setM} options={[{ v: 'plan', l: 'Set age and angle' }, { v: 'quiz', l: 'Read new films' }]} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><BendFilms k={K} angle={shown} />{m === 'plan' && later && K !== 'torus' && <p className="mt-1 text-center text-xs text-muted-foreground">{young ? `One year on: about ${shown} degrees (cohort mean, 12 fell to 4)` : 'After 10 years of age, less straightening is expected'}</p>}</div>
        <div className="min-w-0 space-y-3">
          {m === 'quiz' ? <><p className="text-sm font-medium">{n.age}-year-old, fall on the hand.</p><Guess q={q} right={n.kind} ask="How did it fail?" options={(Object.keys(BEND) as Bend[]).map((v) => ({ v, l: BEND[v].l }))} /><Next onClick={q.next}>Next child</Next></>
            : <><div className="flex flex-wrap gap-1.5">{(Object.keys(BEND) as Bend[]).map((v) => <Chip key={v} on={k === v} onClick={() => setK(v)}>{BEND[v].l}</Chip>)}</div><Slider label="Age" value={age} min={2} max={15} unit=" years" onChange={setAge} />{k !== 'torus' && <><Slider label="Angle" value={angle} min={0} max={35} unit={'\u00b0'} onChange={setAngle} /><Toggle label="One year later, not reduced" on={later} onChange={setLater} /></>}</>}
          {open && <><p className="text-sm"><b>{BEND[K].l}.</b> {BEND[K].see}</p><Verdict tone={plan.tone} title={plan.t}>{plan.b}</Verdict></>}
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ 2d. pulled elbow ═════════════ */
function PulledElbowArt({ turn }: { turn: number }) {
  const back = turn >= 70; const k = back ? 1 : turn / 70; const ly = back ? 128 : 96 + 6 * k; const rx = back ? 19 : 25;
  return (
    <svg viewBox="0 0 320 210" className="h-auto w-full" role="img" aria-label="Cut-away of the elbow with the ring ligament">
      <title>{back ? 'Ring ligament back around the neck of the radius' : 'Ring ligament slipped over the radial head into the joint'}</title>
      <path d={C_([[56, 0], [58, 40], [40, 66], [54, 84], [84, 80], [112, 86], [132, 72], [126, 48], [104, 30], [102, 0]])} fill="hsl(44 40% 88%)" stroke="hsl(40 25% 50%)" strokeWidth={2} />
      <path d={C_([[42, 92], [60, 100], [76, 90], [82, 104], [74, 130], [72, 210], [44, 210], [42, 130]])} fill="hsl(44 40% 88%)" stroke="hsl(40 25% 50%)" strokeWidth={2} />
      <g><path d={C_([[92, 97], [112, 94], [132, 97], [134, 110], [124, 122], [122, 146], [126, 176], [128, 212], [98, 212], [98, 176], [102, 146], [100, 122], [90, 110]])} fill="hsl(44 40% 88%)" stroke="hsl(40 25% 50%)" strokeWidth={2} />
        <path d={`M${112 - 10 + k * 14},128 q6,30 0,60`} fill="none" stroke="hsl(40 25% 60%)" strokeWidth={2} /></g>
      <ellipse cx={112} cy={ly} rx={rx} ry={back ? 7 : 6} fill="none" stroke={back ? GREEN : RED} strokeWidth={7} opacity={0.85} />
      <g fontSize={11} fill="currentColor"><text x={142} y={30}>humerus</text><text x={142} y={ly + 4} fontWeight={700} fill={back ? GREEN : RED}>{back ? 'ring around the neck' : 'ring trapped in the joint'}</text><text x={142} y={166}>radius</text><text x={6} y={166}>ulna</text></g>
      <g transform="translate(262 186)"><rect x={-26} y={-12} width={52} height={24} rx={11} fill={SKIN} transform={`rotate(${-90 + turn * 1.6})`} /><circle cx={0} cy={0} r={3} fill={RED} /></g><text x={262} y={150} fontSize={10} textAnchor="middle" fill="currentColor">{turn < 35 ? 'palm to belly' : turn < 70 ? 'turning down' : 'palm down, firm'}</text>
    </svg>
  );
}
function Nursemaid() {
  const [turn, setTurn] = useState(0); const [way, setWay] = useState<'pron' | 'sup'>('pron'); const q = useQuiz<'reduce' | 'film'>(1); const c = useMemo(() => newPull(q.seed), [q.seed]); const right = c.ok ? 'reduce' : 'film';
  const miss = Math.round(FAIL[way]);
  return (
    <Frame id="nursemaid" title="Pulled elbow: reduce or film?" sub="First decide from the story. Then put the ring back." src={['bo-pulled', 'bo-supra']}>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border-2 border-dashed p-3 text-sm"><b>{c.age} {c.age === 1 ? 'year' : 'years'}.</b> {c.story}</div>
          <Guess q={q} right={right} ask="What now?" options={[{ v: 'reduce', l: 'Reduce, no film' }, { v: 'film', l: 'Look further first' }]} />
          {q.guess && <Verdict tone={q.guess === right ? 'ok' : 'warn'} title={c.ok ? 'Reduce now' : 'Do not twist this arm yet'}>{c.why}</Verdict>}
          <Next onClick={q.next}>Next child</Next>
        </div>
        <div className="min-w-0 space-y-3">
          <PulledElbowArt turn={turn} />
          <Slider label="Turn the palm down (hyperpronation)" value={turn} min={0} max={100} unit="%" onChange={setTurn} hint="One hand holds the elbow with a finger on the radial head, the other turns the wrist." />
          <p className="text-sm" aria-live="polite">{turn >= 70 ? 'A click under your finger. Step back, offer a toy with that hand, and wait some minutes.' : 'Keep turning, firmly and without a jerk.'}</p>
        </div>
      </div>
      <div className="mt-4 border-t pt-3">
        <Segmented value={way} onChange={setWay} options={[{ v: 'pron', l: 'Palm down (hyperpronation)' }, { v: 'sup', l: 'Palm up and bend' }]} />
        <div className="mt-2 grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <svg viewBox="0 0 306 128" className="h-auto w-full" role="img" aria-label="100 children, first try"><title>{`Of 100 children, ${miss} are not fixed at the first try`}</title>{Array.from({ length: 100 }, (_, i) => { const bad = i >= 100 - miss; const x = 8 + (i % 20) * 15.2, y = 14 + Math.floor(i / 20) * 25; return <g key={i}><circle cx={x} cy={y - 4} r={4} fill={bad ? RED : GREEN} /><path d={`M${x},${y} v10 M${x - 5},${bad ? y + 9 : y - 3} L${x},${y + 3} L${x + 5},${y - 3}`} stroke={bad ? RED : GREEN} strokeWidth={2} fill="none" /></g>; })}</svg>
          <p className="text-sm"><b>{FAIL[way]}%</b> fail at the first try with this method. Eight trials, 811 children: risk ratio 0.35 (95% CI 0.25 to 0.50) in favor of palm down, so six children treated spare one failed try. The trials were small and not blinded.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ 3a. wrist ═════════════ */
const WR: Record<WristDx, { l: string; see: string; act: string; tone: 'ok' | 'warn' | 'stop' }> = {
  normal: { l: 'Normal', see: 'Smooth radius joint tipped to the palm, three smooth arcs across the wrist bones, and radius, lunate and capitate in one line.', act: 'Press the snuffbox anyway. Tender: thumb spica, MRI or a recheck at 1 week.', tone: 'ok' },
  colles: { l: 'Colles', see: 'Break across the end of the radius; the joint tips to the back of the hand.', act: 'Reduce with a block, sugar tong splint, side view, test the median nerve.', tone: 'warn' },
  smith: { l: 'Smith', see: 'Break across the end of the radius; the end slides and tips to the palm.', act: 'Unstable: reduce, splint, orthopedics within days. Many need a plate.', tone: 'warn' },
  scaphoid: { l: 'Scaphoid', see: 'A dark line across the waist of the scaphoid, just under the thumb.', act: 'Thumb spica and hand follow-up. The blood enters at the far end, so the near pole can die.', tone: 'warn' },
  perilunate: { l: 'Perilunate dislocation', see: 'Side view: the lunate still sits on the radius, but its cup is empty and the capitate stands behind it.', act: 'Test the median nerve. Reduce now with relief on board, sugar tong splint, orthopedics at once.', tone: 'stop' },
  lunate: { l: 'Lunate dislocation', see: 'Side view: the lunate has tipped into the palm like a spilled teacup; the capitate sits over the radius.', act: 'Test the median nerve. Reduce now, sugar tong splint, orthopedics at once.', tone: 'stop' },
};
function WristFilm() {
  const [m, setM] = useState<'quiz' | 'measure'>('quiz'); const q = useQuiz<WristDx>(3); const g = useMemo(() => newWrist(q.seed), [q.seed]); const [rule, setRule] = useState(false);
  const [tilt, setTilt] = useState(-18); const [short, setShort] = useState(4); const [stp, setStp] = useState(0); const [age, setAge] = useState(48);
  const mg: WristGeo = { dx: tilt < 5 || short > 0 ? 'colles' : tilt > 17 ? 'smith' : 'normal', tilt, short, at: 0.5 }; const why = radiusFix(tilt, short, stp);
  return (
    <Frame id="wrist-film" title="Read the wrist" sub="A new wrist each time, front and side. Trace the radius joint, then the lunate." src={['bo-drnorm', 'bo-aaosdr', 'bo-perilun', 'bo-scaph']}>
      <div className="mb-3"><Segmented value={m} onChange={setM} options={[{ v: 'quiz', l: 'Read new films' }, { v: 'measure', l: 'Measure and decide' }]} /></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="grid min-w-0 grid-cols-[1.2fr_1fr] items-start gap-2">{m === 'quiz' ? <><WristPA g={g} measure={rule} mark={!!q.guess} /><WristLat g={g} measure={rule} mark={!!q.guess} /></> : <><WristPA g={mg} measure /><WristLat g={mg} measure /></>}</div>
        <div className="min-w-0 space-y-3">
          {m === 'quiz' ? (
            <>
              <p className="text-sm">{g.age}-year-old, fall on the left hand.</p>
              <Guess q={q} right={g.dx} ask="What do you see?" options={(Object.keys(WR) as WristDx[]).map((v) => ({ v, l: WR[v].l }))} />
              <Toggle label="Show the measuring lines" on={rule} onChange={setRule} />
              {q.guess && <Verdict tone={WR[g.dx].tone} title={WR[g.dx].l}>{WR[g.dx].see} {WR[g.dx].act}{(g.dx === 'colles' || g.dx === 'smith') && (g.age >= 65 ? ' At 65 or over, surgery does not improve long-term function.' : '')}</Verdict>}
              <Next onClick={q.next}>Next wrist</Next>
            </>
          ) : (
            <>
              <Presets onPick={(v: number[]) => { setTilt(v[0]); setShort(v[1]); setStp(v[2]); setAge(v[3]); }} items={[{ l: 'After a good reduction', v: [4, 1, 0, 48] }, { l: 'Slipped at one week', v: [-18, 4, 0, 48] }, { l: 'Same film, age 78', v: [-18, 4, 0, 78] }]} />
              <Slider label="Joint tilt" value={tilt} min={-35} max={35} unit={'\u00b0'} onChange={setTilt} hint="plus: to the palm (normal 11); minus: to the back of the hand" />
              <Slider label="Shortening" value={short} min={0} max={8} unit=" mm" onChange={setShort} />
              <Slider label="Step in the joint" value={stp} min={0} max={5} step={0.5} unit=" mm" onChange={setStp} hint="best seen on CT; not drawn here" />
              <Slider label="Age" value={age} min={18} max={95} unit=" years" onChange={setAge} />
              <Verdict tone={age >= 65 ? 'info' : why.length ? 'warn' : 'ok'} title={age >= 65 ? '65 or over: a cast is sound even when the film is not perfect' : why.length ? 'Over the limit after reduction: surgery helps' : 'Within the limits: splint, then cast'}>{why.length ? <Bullets items={why} /> : <span>Limits after reduction, under 65: 10 degrees to the back, 3 mm short, 2 mm step.</span>}{age >= 65 && <span> Surgery makes a better film without better long-term function. Talk about demands, pain and risk.</span>}</Verdict>
            </>
          )}
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Normal: joint tilt 11 degrees to the palm, slope 22 degrees on the front view, styloid 14 mm above the inner corner.</p>
    </Frame>
  );
}

/* ═════════════ 3b. shoulder ═════════════ */
const SHO: Record<ShoulderDx, { l: string; arm: string; act: string }> = {
  normal: { l: 'In the joint', arm: 'Moves, though it may hurt', act: 'Look for a tuberosity or clavicle fracture, or a joint tear at the end of the collarbone.' },
  anterior: { l: 'Anterior', arm: 'Held slightly out; sharp corner under the acromion', act: 'At least 95% of all. Axillary nerve first. Then the gentlest method that you know well.' },
  posterior: { l: 'Posterior', arm: 'Across the body, turned in, will not turn out', act: 'After a seizure or shock. The front view looks almost normal: 73% were missed at first. Steady pull along the arm.' },
  inferior: { l: 'Inferior', arm: 'Stuck overhead', act: 'Rare. Check pulse and axillary nerve. Traction in line with the raised arm.' },
};
const TECH = {
  er: { l: 'External rotation', unit: 'degrees turned out', max: 110, lo: 70, steps: ['Lying or sitting, elbow at the side, bent to 90 degrees', 'Turn the forearm out slowly, over 5 to 10 minutes', 'Stop at pain or spasm, wait, go on', 'It slips in between 70 and 110 degrees, often without a clunk'], no: 'Arm stuck out to the side: choose another method.' },
  fares: { l: 'FARES', unit: 'degrees raised', max: 120, lo: 80, steps: ['Lying flat, arm straight, hold the wrist, gentle pull', 'Swing 5 cm up and down, 2 times a second, without stopping', 'Raise the arm sideways little by little', 'At 90 degrees turn the palm up and go on; in by 120'], no: 'Do not add countertraction.' },
} as const;
type Tech = keyof typeof TECH;
function ShoulderBack() {
  const [m, setM] = useState<'quiz' | 'reduce'>('quiz'); const q = useQuiz<ShoulderDx>(2); const [y, setY] = useState(false); const [tech, setTech] = useState<Tech>('er'); const [deg, setDeg] = useState(20); const [nerve, setNerve] = useState(false);
  const dx = useMemo(() => pick(rng(q.seed * 29 + 1), ['anterior', 'posterior', 'anterior', 'inferior', 'posterior', 'normal'] as const), [q.seed]) as ShoulderDx; const T = TECH[tech]; const goal = T.lo + ((q.seed * 13) % (T.max - T.lo - 9)); const p = deg >= goal ? 1 : clamp(deg / goal, 0, 1) * 0.35;
  return (
    <Frame id="shoulder-back" title="Shoulder: see it, name it, put it back" sub="Read the front view, ask for the second one, then reduce." src={['bo-shoulder', 'bo-reduce', 'bo-hennepin', 'bo-fares', 'bo-posterior']}>
      <div className="mb-3"><Segmented value={m} onChange={setM} options={[{ v: 'quiz', l: 'Read new shoulders' }, { v: 'reduce', l: 'Reduce an anterior one' }]} /></div>
      {m === 'quiz' ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid min-w-0 grid-cols-2 items-start gap-2"><ShoulderAP dx={dx} mark={!!q.guess} />{y || q.guess ? <ShoulderY dx={dx} mark={!!q.guess} /> : <button type="button" onClick={() => setY(true)} className="flex h-full min-h-[9rem] w-full items-center justify-center rounded-xl border-2 border-dashed p-2 text-sm font-medium hover:border-primary">Take the Y view</button>}</div>
          <div className="min-w-0 space-y-3">
            <p className="text-sm"><b>The arm:</b> {SHO[dx].arm}.</p>
            <Guess q={q} right={dx} ask="Where is the head?" options={(Object.keys(SHO) as ShoulderDx[]).map((v) => ({ v, l: SHO[v].l }))} />
            {q.guess && <Verdict tone={dx === 'normal' ? 'ok' : dx === 'posterior' ? 'stop' : 'warn'} title={SHO[dx].l}>{SHO[dx].act}{!y && dx === 'posterior' ? ' You called it without the second view. In life, take it every time.' : ''}</Verdict>}
            <Next onClick={() => { q.next(); setY(false); }}>Next shoulder</Next>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="min-w-0"><ShoulderAP dx={p === 1 ? 'normal' : 'anterior'} p={p} /><p className="mt-1 text-center text-sm font-medium" aria-live="polite">{p === 1 ? 'In. Test the nerve again, film, sling.' : 'Still under the coracoid'}</p></div>
          <div className="min-w-0 space-y-3">
            <Toggle label="Deltoid patch, wrist, OK sign and pulse tested and written down" on={nerve} onChange={setNerve} />
            <Segmented value={tech} onChange={(v) => { setTech(v); setDeg(20); }} options={(Object.keys(TECH) as Tech[]).map((v) => ({ v, l: TECH[v].l }))} />
            {nerve ? <Slider label={T.l} value={deg} min={0} max={T.max} step={5} unit={'\u00b0'} onChange={setDeg} hint={T.unit} /> : <Verdict tone="warn" title="Nerve and pulse first">If a nerve is out afterwards, you must know whether the fall or the pull did it.</Verdict>}
            <ol className="list-decimal space-y-1 pl-5 text-sm">{T.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <p className="text-sm text-muted-foreground">{T.no} No method works every time: after 2 or 3 failed tries call orthopedics. Never a foot in the armpit, never Kocher. Orthopedics first: a child, an open joint, older than 7 to 10 days, a broken neck of the humerus, or a tuberosity piece over 1 cm away. Relief: <Go id="numbing">Numbing</Go>.</p>
          </div>
        </div>
      )}
    </Frame>
  );
}

/* ═════════════ 3c. hand exam ═════════════ */
type HT = 'index' | 'little' | 'web' | 'ok' | 'spread' | 'lift' | 'tip' | 'mid' | 'end';
type HX = 'median' | 'ulnar' | 'radial' | 'ain' | 'fdp' | 'slip' | 'mallet';
const HTEST: { id: HT; l: string; fine: string }[] = [
  { id: 'index', l: 'Touch the index fingertip', fine: 'feels it' }, { id: 'little', l: 'Touch the little fingertip', fine: 'feels it' }, { id: 'web', l: 'Touch the back of the first web', fine: 'feels it' },
  { id: 'ok', l: 'Make a round OK sign', fine: 'round' }, { id: 'spread', l: 'Spread the fingers against you', fine: 'strong' }, { id: 'lift', l: 'Lift the wrist', fine: 'strong' },
  { id: 'tip', l: 'Hold the middle joint, bend the tip', fine: 'bends' }, { id: 'mid', l: 'Elson: middle joint over the edge, push up', fine: 'middle joint pushes, end joint floppy' }, { id: 'end', l: 'Straighten the end joint', fine: 'straight' },
];
const HDX: Record<HX, { l: string; story: string; bad: Partial<Record<HT, string>>; zone: 'median' | 'ulnar' | 'radial' | null; why: string }> = {
  median: { l: 'Median nerve at the wrist', story: 'Broken window, deep cut across the middle of the wrist.', bad: { index: 'numb' }, zone: 'median', why: 'Numb thumb, index, middle and half the ring finger. At the wrist the branch for the OK sign has already left higher up, so the sign can stay round.' },
  ulnar: { l: 'Ulnar nerve at the wrist', story: 'Knife slip, cut on the little finger side of the wrist.', bad: { little: 'numb', spread: 'cannot spread' }, zone: 'ulnar', why: 'It feeds the little finger and half the ring finger, and nearly all the small muscles that spread the fingers.' },
  radial: { l: 'Radial nerve in the arm', story: 'Spiral break of the humerus after arm wrestling.', bad: { web: 'numb', lift: 'wrist drops' }, zone: 'radial', why: 'Wrist drop and a numb back of the hand. 11.8% of humeral shaft fractures do this; 88% recover, most without surgery.' },
  ain: { l: 'Anterior interosseous nerve', story: 'Age 7, supracondylar fracture of the elbow.', bad: { ok: 'flat: the tips do not bend' }, zone: null, why: 'A motor branch of the median nerve: no numb skin at all. Only the OK sign shows it.' },
  fdp: { l: 'Deep flexor tendon', story: 'Grabbed a jersey; the ring finger snapped straight.', bad: { tip: 'tip does not bend' }, zone: null, why: 'Jersey finger. The end joint cannot bend while the middle joint still can. Repair within 7 to 10 days.' },
  slip: { l: 'Central slip', story: 'Middle joint of the finger hit by a basketball, swollen on top.', bad: { mid: 'end joint goes stiff and straight' }, zone: null, why: 'Elson test. The side bands pull on the end joint because the middle slip is torn. Splint the middle joint straight, refer.' },
  mallet: { l: 'End of the extensor tendon', story: 'Fingertip jammed while tucking in a sheet.', bad: { end: 'droops' }, zone: null, why: 'Mallet finger. End joint straight for 8 weeks without a break. Refer if over a third of the joint surface is broken off.' },
};
const FING: { d: string; w: number; z: 'median' | 'ulnar' | 'split' }[] = [{ d: 'M46,104 L35,60', w: 16, z: 'ulnar' }, { d: 'M62,98 L58,36', w: 18, z: 'split' }, { d: 'M81,96 L82,24', w: 19, z: 'median' }, { d: 'M99,100 L108,38', w: 18, z: 'median' }, { d: 'M100,156 L139,110', w: 20, z: 'median' }];
const PALM = C_([[37, 114], [41, 98], [56, 94], [78, 92], [100, 93], [111, 101], [113, 122], [112, 148], [106, 170], [98, 188], [98, 218], [54, 218], [53, 188], [42, 166], [37, 142]]);
function HandMap({ side, zone, done, onTap }: { side: 'palm' | 'back'; zone: 'median' | 'ulnar' | 'radial' | null; done: Set<HT>; onTap: (t: HT) => void }) {
  const col = { median: 'hsl(212 75% 52% / .7)', ulnar: 'hsl(38 92% 46% / .75)', radial: 'hsl(275 55% 56% / .7)' }; const id = `bo-hand-${side}`;
  const paint = (z: 'median' | 'ulnar' | 'radial') => zone === z;
  const dot = (t: HT, x: number, y: number, l: string) => <g key={t} role="button" tabIndex={0} aria-label={l} onClick={() => onTap(t)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(t); } }} className="cursor-pointer"><circle cx={x} cy={y} r={12} fill="transparent" /><circle cx={x} cy={y} r={6.5} fill={done.has(t) ? '#fff' : RED} stroke={done.has(t) ? RED : '#fff'} strokeWidth={2} /></g>;
  return (
    <svg viewBox="0 0 160 222" className="h-auto w-full" role="img" aria-label={side === 'palm' ? 'Right hand, palm' : 'Right hand, back'}>
      <title>{side === 'palm' ? 'Right hand, palm side' : 'Right hand, back'}</title>
      <defs><clipPath id={id}><path d={PALM} /></clipPath></defs>
      <g transform={side === 'back' ? 'translate(160 0) scale(-1 1)' : undefined}>
        <path d={PALM} fill={SKIN} />{FING.map((f) => <Limb key={f.d} d={f.d} w={f.w} />)}
        {side === 'palm' ? <>
          {paint('median') && <><path clipPath={`url(#${id})`} d="M62,90 H120 V190 H80Z" fill={col.median} />{FING.filter((f) => f.z === 'median').map((f) => <path key={f.d} d={f.d} fill="none" stroke={col.median} strokeWidth={f.w} strokeLinecap="round" />)}<path d="M66,98 L62,36" fill="none" stroke={col.median} strokeWidth={9} strokeLinecap="round" /></>}
          {paint('ulnar') && <><path clipPath={`url(#${id})`} d="M30,90 H62 L78,190 H30Z" fill={col.ulnar} /><path d={FING[0].d} fill="none" stroke={col.ulnar} strokeWidth={16} strokeLinecap="round" /><path d="M58,98 L54,36" fill="none" stroke={col.ulnar} strokeWidth={9} strokeLinecap="round" /></>}
        </> : <>
          {paint('radial') && <><path clipPath={`url(#${id})`} d="M66,88 H120 V200 H76Z" fill={col.radial} /><path d="M100,156 L128,122" fill="none" stroke={col.radial} strokeWidth={20} strokeLinecap="round" /><path d="M81,96 L81.6,66 M99,100 L103.6,70" fill="none" stroke={col.radial} strokeWidth={18} /></>}
          {paint('median') && <path d="M82,50 L82,24 M105,58 L108,38" fill="none" stroke={col.median} strokeWidth={18} strokeLinecap="round" />}
          {paint('ulnar') && <><path clipPath={`url(#${id})`} d="M30,90 H66 L70,200 H30Z" fill={col.ulnar} /><path d={FING[0].d} fill="none" stroke={col.ulnar} strokeWidth={16} strokeLinecap="round" /></>}
          {FING.map((f) => { const [x, y] = f.d.split('L')[1].split(',').map(Number); return <ellipse key={f.d} cx={x} cy={y - 1} rx={5} ry={6} fill="hsl(20 45% 82%)" />; })}
        </>}
        {side === 'palm' ? <>{dot('index', 108, 40, 'Touch the index fingertip')}{dot('little', 35, 62, 'Touch the little fingertip')}</> : dot('web', 108, 132, 'Touch the back of the first web')}
      </g>
      <text x={80} y={12} fontSize={11} textAnchor="middle" fill="currentColor">{side === 'palm' ? 'right palm' : 'right, back'}</text>
    </svg>
  );
}
function HandExam() {
  const q = useQuiz<HX>(1); const [done, setDone] = useState<HT[]>([]); const dx = useMemo(() => (Object.keys(HDX) as HX[])[(q.seed * 3) % 7], [q.seed]); const D = HDX[dx];
  const tap = (t: HT) => { if (!done.includes(t)) setDone([...done, t]); };
  return (
    <Frame id="hand-exam" title="What did the cut take?" sub="Tap a red dot to test touch, or choose a movement. Name the structure with as few tests as you can." src={['bo-nerves', 'bo-finger', 'bo-supra', 'bo-hand2']}>
      <div className="mb-3 rounded-xl border-2 border-dashed p-3 text-sm font-medium">{D.story}</div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><div className="grid grid-cols-2 gap-2"><HandMap side="palm" zone={q.guess ? D.zone : null} done={new Set(done)} onTap={tap} /><HandMap side="back" zone={q.guess ? D.zone : null} done={new Set(done)} onTap={tap} /></div>
          {q.guess && <p className="text-center text-xs text-muted-foreground">{D.zone ? 'Shaded: skin that lost feeling' : 'No skin is numb in this one'}</p>}</div>
        <div className="min-w-0 space-y-3">
          <div className="grid gap-1.5">{HTEST.map((t) => { const seen = done.includes(t.id); const bad = D.bad[t.id]; return <button key={t.id} type="button" onClick={() => tap(t.id)} aria-pressed={seen} className={cn('flex flex-wrap items-center justify-between gap-x-2 rounded-lg border px-2.5 py-1.5 text-left text-sm transition', !seen && 'hover:border-primary', seen && bad && 'border-rose-500 bg-rose-500/10')}><span>{t.l}</span><span className={cn('text-xs font-semibold', seen && bad ? 'text-rose-600 dark:text-rose-300' : 'text-muted-foreground')}>{seen ? bad ?? t.fine : 'test'}</span></button>; })}</div>
          <Guess q={q} right={dx} ask="What is torn?" options={(Object.keys(HDX) as HX[]).map((v) => ({ v, l: HDX[v].l }))} />
          {q.guess && <Verdict tone={q.guess === dx ? 'ok' : 'warn'} title={`${D.l} (${done.length} ${done.length === 1 ? 'test' : 'tests'} used)`}>{D.why}</Verdict>}
          <Next onClick={() => { q.next(); setDone([]); }}>Next hand</Next>
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Test feeling before you numb. Last check for every hand: make a fist. All fingertips point to the scaphoid; a finger that crosses is rotated and needs reduction. Bent, swollen and sore along the whole tendon: sheath infection, surgeon today.</p>
    </Frame>
  );
}

/* ═════════════ 4a. Ottawa ═════════════ */
const OP: (OPoint & { x: number; y: number })[] = [
  { id: 'latmal', label: 'outer malleolus, back edge', view: 'outer', rule: 'ankle', note: 'Last 6 cm of the fibula, back edge.', x: 209, y: 92 },
  { id: 'lattip', label: 'outer malleolus, tip', view: 'outer', rule: 'ankle', note: 'The very tip counts.', x: 200, y: 130 },
  { id: 'atfl', label: 'ligament in front of the outer malleolus', view: 'outer', rule: 'no', note: 'The usual sprain. Not a rule point.', x: 172, y: 118 },
  { id: 'fifth', label: 'base of the fifth metatarsal', view: 'outer', rule: 'foot', note: 'Where the short peroneal tendon pulls a piece off.', x: 122, y: 172 },
  { id: 'heel', label: 'back of the heel', view: 'outer', rule: 'no', note: 'Not a rule point. After a fall from a height, film the heel and the spine anyway.', x: 252, y: 152 },
  { id: 'medmal', label: 'inner malleolus, back edge', view: 'inner', rule: 'ankle', note: 'Last 6 cm of the tibia, back edge.', x: 102, y: 86 },
  { id: 'medtip', label: 'inner malleolus, tip', view: 'inner', rule: 'ankle', note: 'The tip counts.', x: 122, y: 122 },
  { id: 'nav', label: 'navicular', view: 'inner', rule: 'foot', note: 'The bump in front of and below the inner malleolus.', x: 184, y: 132 },
  { id: 'toe', label: 'big toe joint', view: 'inner', rule: 'no', note: 'Outside the rule. Film the toe if it is crooked.', x: 278, y: 180 },
  { id: 'patella', label: 'patella', view: 'knee', rule: 'knee', note: 'Counts only when it is the ONLY tender bone.', x: 150, y: 84 },
  { id: 'fibhead', label: 'head of the fibula', view: 'knee', rule: 'knee', note: 'Counts always. Test foot lift too.', x: 209, y: 142 },
  { id: 'joint', label: 'inner joint line', view: 'knee', rule: 'no', note: 'Meniscus or ligament. Not a rule point, and it cancels the lone patella.', x: 94, y: 120 },
  { id: 'tuber', label: 'bump of the tibia', view: 'knee', rule: 'no', note: 'Not a rule point. In a jumping teenager think of a pulled-off growth plate and film it.', x: 150, y: 164 },
];
const Bn = ({ p }: { p: number[][] }) => <path d={C_(p)} fill="hsl(43 42% 87%)" stroke="hsl(36 26% 46%)" strokeWidth={1.6} />;
const FOOT_SKIN = [[166, -10], [160, 60], [142, 98], [96, 118], [46, 158], [18, 178], [14, 194], [40, 202], [120, 194], [200, 196], [256, 192], [274, 170], [266, 140], [238, 112], [226, 60], [226, -10]];
const FootBones = ({ inner }: { inner: boolean }) => (
  <>
    <path d={C_(FOOT_SKIN)} fill={SKIN} opacity={0.35} />
    {!inner && <Bn p={[[168, -8], [168, 60], [160, 92], [164, 106], [190, 110], [214, 104], [217, 92], [208, 60], [206, -8]]} />}
    <Bn p={[[146, 118], [158, 104], [190, 108], [212, 110], [216, 122], [204, 134], [178, 137], [156, 134], [142, 128]]} />
    <Bn p={[[168, 140], [200, 138], [222, 126], [250, 132], [262, 148], [259, 172], [240, 182], [206, 174], [176, 172], [152, 168], [150, 152]]} />
    <Bn p={[[128, 117], [139, 113], [143, 128], [138, 142], [127, 138]]} />
    {!inner && <Bn p={[[120, 144], [146, 146], [149, 164], [128, 170], [114, 160]]} />}
    <Bn p={[[102, 126], [125, 119], [125, 138], [108, 144], [98, 138]]} />
    <Bn p={[[98, 128], [96, 142], [66, 164], [44, 180], [36, 174], [52, 158], [78, 140]]} />
    {!inner && <><Bn p={[[116, 148], [112, 158], [84, 174], [62, 184], [54, 179], [74, 166], [98, 152]]} /><Bn p={[[112, 162], [130, 170], [126, 178], [104, 180], [80, 188], [68, 186], [74, 179], [94, 172]]} /></>}
    <Bn p={[[40, 176], [42, 186], [28, 190], [18, 188], [20, 181], [30, 178]]} />
    {inner ? <Bn p={[[168, -8], [168, 60], [158, 96], [166, 108], [186, 112], [198, 126], [210, 124], [218, 104], [218, 84], [208, 60], [206, -8]]} /> : <Bn p={[[194, -8], [194, 60], [189, 92], [189, 116], [197, 134], [206, 132], [213, 112], [212, 90], [207, 60], [207, -8]]} />}
  </>
);
function OttawaView({ view, sore, onTap }: { view: 'outer' | 'inner' | 'knee'; sore: string[]; onTap?: (id: string) => void }) {
  return (
    <svg viewBox="0 0 320 210" className="h-auto w-full rounded-xl bg-muted/40" role="img" aria-label={`${view} view with points to press`}>
      <title>{view === 'knee' ? 'Left knee from the front' : `Left ankle, ${view} side`}</title>
      {view === 'outer' && <FootBones inner={false} />}
      {view === 'inner' && <g transform="translate(320 0) scale(-1 1)"><FootBones inner /></g>}
      {view === 'knee' && <>
        <path d={C_([[84, -10], [76, 60], [80, 110], [92, 160], [96, 220], [208, 220], [220, 160], [226, 110], [224, 60], [214, -10]])} fill={SKIN} opacity={0.35} />
        <Bn p={[[120, -8], [120, 40], [104, 74], [98, 98], [110, 114], [134, 112], [150, 100], [166, 112], [192, 114], [204, 98], [198, 74], [180, 40], [180, -8]]} />
        <Bn p={[[200, 136], [208, 130], [218, 137], [217, 152], [210, 166], [209, 220], [201, 220], [201, 166], [197, 150]]} />
        <Bn p={[[98, 128], [104, 120], [140, 122], [150, 117], [160, 122], [198, 121], [204, 130], [194, 148], [178, 172], [174, 220], [128, 220], [126, 172], [108, 148]]} />
        <Bn p={[[150, 58], [170, 66], [174, 84], [160, 104], [150, 109], [140, 104], [126, 84], [130, 66]]} />
      </>}
      {OP.filter((p) => p.view === view).map((p) => { const on = sore.includes(p.id); return <g key={p.id} role={onTap ? 'button' : undefined} tabIndex={onTap ? 0 : undefined} aria-label={onTap ? `Press: ${p.label}` : undefined} aria-pressed={onTap ? on : undefined} onClick={() => onTap?.(p.id)} onKeyDown={(e) => { if (onTap && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onTap(p.id); } }} className={onTap ? 'cursor-pointer' : undefined}><circle cx={p.x} cy={p.y} r={16} fill="transparent" /><circle cx={p.x} cy={p.y} r={9} fill={on ? RED : 'hsl(212 75% 52% / .25)'} stroke={on ? '#fff' : BLUE} strokeWidth={2} />{on && <path d={`M${p.x - 4},${p.y - 4} l8,8 M${p.x + 4},${p.y - 4} l-8,8`} stroke="#fff" strokeWidth={2.2} />}</g>; })}
      <g fontSize={11} fill="currentColor" className="text-muted-foreground"><text x={8} y={16}>{view === 'knee' ? 'left knee, front' : view === 'outer' ? 'outer side' : 'inner side'}</text></g>
    </svg>
  );
}
type OAns = 'none' | 'ankle' | 'foot' | 'both' | 'knee' | 'off';
const OANS: Record<OAns, string> = { none: 'No film', ankle: 'Ankle film', foot: 'Foot film', both: 'Ankle and foot', knee: 'Knee film', off: 'The rule does not apply' };
interface OCase { part: 'ankle' | 'knee'; age: number; steps: boolean; bend: boolean; sore: string[]; off: string | null }
const newOtt = (seed: number): OCase => {
  const r = rng(seed * 31 + 6); const part = r() < 0.65 ? 'ankle' : 'knee'; const pool = OP.filter((p) => (p.view === 'knee') === (part === 'knee')); const n = 1 + Math.floor(r() * 2); const sore = new Set<string>(); while (sore.size < n) sore.add(pick(r, pool).id);
  const off = r() < 0.18 ? pick(r, ['smells of alcohol and is hard to examine', 'has a broken arm that hurts more', 'has diabetes and numb feet'] as const) : null;
  return { part, age: pick(r, [7, 12, 16, 24, 35, 48, 61, 72] as const), steps: r() > 0.3, bend: r() > 0.25, sore: [...sore], off };
};
const ansOf = (film: string[]): OAns => (film.length === 0 ? 'none' : film.length === 2 ? 'both' : (film[0] as OAns));
function OttawaTap() {
  const [m, setM] = useState<'tap' | 'quiz'>('tap'); const [part, setPart] = useState<'ankle' | 'knee'>('ankle'); const [sore, setSore] = useState<string[]>(['atfl']); const [steps, setSteps] = useState(true); const [bend, setBend] = useState(true); const [age, setAge] = useState(26); const [clear, setClear] = useState(true); const [last, setLast] = useState('atfl');
  const q = useQuiz<OAns>(2); const k = useMemo(() => newOtt(q.seed), [q.seed]); const get = (ids: string[]) => OP.filter((p) => ids.includes(p.id));
  const mine = get(sore).filter((p) => (p.view === 'knee') === (part === 'knee')); const R = ottawa(part, mine, { age, steps, clear }, bend); const Q = ottawa(k.part, get(k.sore), { age: k.age, steps: k.steps, clear: !k.off }, k.bend); const right: OAns = k.off ? 'off' : ansOf(Q.film);
  const tap = (id: string) => { setSore((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])); setLast(id); }; const L = OP.find((p) => p.id === last); const lowRisk = part === 'ankle' && age >= 3 && age <= 16 && mine.length > 0 && mine.every((p) => p.id === 'lattip' || p.id === 'atfl');
  const kid = age < 5;
  return (
    <Frame id="ottawa-tap" title="Press, walk, decide" sub="Tap what hurts. The Ottawa rules answer: film or no film." src={['bo-oarcrit', 'bo-oar', 'bo-oarkid', 'bo-okr', 'bo-okrkid', 'bo-lrar']}>
      <div className="mb-3"><Segmented value={m} onChange={setM} options={[{ v: 'tap', l: 'Examine' }, { v: 'quiz', l: 'New patients' }]} /></div>
      {m === 'tap' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="min-w-0 space-y-2">{part === 'ankle' ? <><OttawaView view="outer" sore={sore} onTap={tap} /><OttawaView view="inner" sore={sore} onTap={tap} /></> : <OttawaView view="knee" sore={sore} onTap={tap} />}</div>
          <div className="min-w-0 space-y-3">
            <Segmented value={part} onChange={(v) => { setPart(v); setLast(v === 'knee' ? 'patella' : 'atfl'); }} options={[{ v: 'ankle', l: 'Ankle and foot' }, { v: 'knee', l: 'Knee' }]} />
            <Slider label="Age" value={age} min={2} max={90} unit=" years" onChange={setAge} />
            <Toggle label="Took 4 steps, then and now" hint="Limping counts" on={steps} onChange={setSteps} />
            {part === 'knee' && <Toggle label="Bends to 90 degrees" on={bend} onChange={setBend} />}
            <Toggle label="Sober, calm, feels the foot, no worse injury elsewhere" on={clear} onChange={setClear} />
            {L && <p className="rounded-xl bg-muted/50 p-2.5 text-sm" aria-live="polite"><b>{L.label.charAt(0).toUpperCase() + L.label.slice(1)}.</b> {L.note}</p>}
            {!clear ? <Verdict tone="warn" title="The rule does not apply">Pain and walking cannot be trusted here. Decide by judgment, and film when in doubt.</Verdict>
              : <Verdict tone={R.film.length ? 'warn' : 'ok'} title={R.film.length ? `Film: ${R.film.join(' and ')}` : 'No film needed'}>{R.why.length ? <Bullets items={R.why} /> : <span>No rule point is tender and the patient walks. Brace, early movement, back if no better in a week.</span>}{kid && <span> Under {part === 'ankle' ? '5 or 6' : '5'} years the evidence is thin: lean on your own exam.</span>}</Verdict>}
            {lowRisk && clear && <Verdict tone="info" title="Child, pain only at the end of the outer fibula">Low Risk Ankle Rule, 3 to 16 years, within 72 hours: a film can be skipped (sensitivity 100%, 95% CI 85.4 to 100). What it lets pass heals in a brace.</Verdict>}
            <p className="text-sm text-muted-foreground">{part === 'ankle' ? 'Misses about 2 in 100 fractures (pooled sensitivity 97.6%, 95% CI 96.4 to 98.9; children over 5, 98.5%). A positive rule is common and does not mean a fracture.' : 'Children 2 to 16: sensitivity 100% (95% CI 94.9 to 100), specificity 43% in 750. One smaller study missed 1 of 13.'}</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="min-w-0 space-y-2">{k.part === 'ankle' ? <><OttawaView view="outer" sore={k.sore} /><OttawaView view="inner" sore={k.sore} /></> : <OttawaView view="knee" sore={k.sore} />}</div>
          <div className="min-w-0 space-y-3">
            <p className="rounded-xl border-2 border-dashed p-3 text-sm">{k.age} years, twisted {k.part} 2 hours ago. Tender: {get(k.sore).map((p) => p.label).join(', ')}. {k.steps ? 'Took 4 steps then and now, limping.' : 'Cannot take 4 steps.'}{k.part === 'knee' ? (k.bend ? ' Bends past 90 degrees.' : ' Stops at 60 degrees of bend.') : ''}{k.off ? ` The patient ${k.off}.` : ''}</p>
            <Guess q={q} right={right} ask="Your order?" options={(k.part === 'ankle' ? (['none', 'ankle', 'foot', 'both', 'off'] as OAns[]) : (['none', 'knee', 'off'] as OAns[])).map((v) => ({ v, l: OANS[v] }))} />
            {q.guess && <Verdict tone={q.guess === right ? 'ok' : 'warn'} title={OANS[right]}>{k.off ? 'The rules were built on patients who could be examined. This one falls outside.' : Q.why.length ? `Because: ${Q.why.join('; ')}.` : `No rule point.${get(k.sore).length ? ` ${get(k.sore)[0].note}` : ''}`}{k.part === 'ankle' && !k.steps && !k.off ? ' No 4 steps opens the ankle film; it opens the foot film too when the midfoot hurts.' : ''}</Verdict>}
            <Next onClick={q.next} />
          </div>
        </div>
      )}
    </Frame>
  );
}

/* ═════════════ 4b. ankle ═════════════ */
const WEB: Record<Weber, string> = { none: 'No fibula fracture', A: 'Weber A: below the joint line', B: 'Weber B: at the joint line', C: 'Weber C: above the joint line', high: 'Near the knee (Maisonneuve)' };
function AnkleTool() {
  const [m, setM] = useState<'quiz' | 'set'>('quiz'); const q = useQuiz<'ok' | 'bad'>(4); const [knee, setKnee] = useState(false); const [a, setA] = useState<AnkleFx>({ weber: 'B', medial: 3.4, tibfib: 4, malleolus: false });
  const g = useMemo(() => newAnkle(q.seed), [q.seed]); const S = ankleStable(m === 'quiz' ? g : a); const right = S.ok ? 'ok' : 'bad'; const see = m === 'quiz' ? !!q.guess : true; const cur = m === 'quiz' ? g : a;
  return (
    <Frame id="ankle-film" title="Is this ankle stable?" sub="Count the breaks in the ring. A torn ligament is a break that you measure." src={['bo-mcs', 'bo-weber', 'bo-ankle']}>
      <div className="mb-3"><Segmented value={m} onChange={setM} options={[{ v: 'quiz', l: 'Read new ankles' }, { v: 'set', l: 'Build an ankle' }]} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2"><AnkleFilm a={cur} measure={see} />{(knee || (see && cur.weber === 'high')) && <KneeEnd broken={cur.weber === 'high'} />}</div>
        <div className="min-w-0 space-y-3">
          {m === 'quiz' ? <>
            {!knee && !q.guess && <Button variant="outline" onClick={() => setKnee(true)}>Film the knee end of the fibula</Button>}
            <Guess q={q} right={right} ask="Stable or not?" options={[{ v: 'ok', l: 'Stable: boot and walk' }, { v: 'bad', l: 'Unstable: reduce and refer' }]} />
          </> : <>
            <div className="flex flex-wrap gap-1.5">{(Object.keys(WEB) as Weber[]).map((w) => <Chip key={w} on={a.weber === w} onClick={() => setA({ ...a, weber: w })}>{WEB[w]}</Chip>)}</div>
            <Slider label="Inner gap (medial clear space)" value={a.medial} min={2} max={10} step={0.2} unit=" mm" onChange={(medial) => setA({ ...a, medial })} />
            <Slider label="Gap between tibia and fibula" value={a.tibfib} min={3} max={11} step={0.2} unit=" mm" onChange={(tibfib) => setA({ ...a, tibfib })} />
            <Toggle label="Inner malleolus broken" on={a.malleolus} onChange={(malleolus) => setA({ ...a, malleolus })} />
          </>}
          {see && <Verdict tone={S.ok ? 'ok' : 'stop'} title={S.ok ? `${WEB[cur.weber]}. Stable` : `${WEB[cur.weber]}. Unstable`}>{S.ok ? (cur.weber === 'none' ? 'No break seen and both gaps are normal: a sprain. Brace and early movement.' : cur.weber === 'A' ? 'One break, inner side whole. Walking boot.' : cur.weber === 'C' ? '' : 'One break so far. Check the inner side: if it is swollen, film again under load or stress, because a deltoid tear can hide.') : <><Bullets items={S.why} /><p className="mt-1">Reduce if the talus is out, posterior splint at 90 degrees, orthopedics. Two breaks in the ring usually need surgery.</p></>}</Verdict>}
          {m === 'quiz' && <Next onClick={() => { q.next(); setKnee(false); }}>Next ankle</Next>}
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Limits: inner gap over 5 mm, or over 4 mm and 1 mm wider than the gap on top; tibia to fibula over 6 mm. A normal fibula with a wide inner gap means that the break is higher: film the knee end.</p>
    </Frame>
  );
}

/* ═════════════ 4c. hip ═════════════ */
const HIP: Record<HipDx, { l: string; leg: string; act: string; short: number; turn: number; lean: number; tone: 'ok' | 'warn' | 'stop' }> = {
  normal: { l: 'No fracture seen', leg: 'Legs match', act: 'If an older patient still cannot stand: MRI. 2 to 10% of hip fractures hide on the first film, and CT can miss up to 30%.', short: 0, turn: 12, lean: 0, tone: 'warn' },
  neck: { l: 'Femoral neck', leg: 'Short, turned out', act: 'Block now, surgery within 24 hours. The blood to the head may be cut, so many older patients get a new head.', short: 16, turn: 62, lean: 2, tone: 'warn' },
  inter: { l: 'Intertrochanteric', leg: 'Short, turned out, a lot', act: 'Block now, surgery within 24 hours. More blood in the thigh: repeat the hemoglobin.', short: 22, turn: 80, lean: 3, tone: 'warn' },
  posterior: { l: 'Posterior dislocation', leg: 'Short, turned in, pulled across', act: 'Test foot lift (sciatic nerve). Back in within 6 hours, then CT of the socket: about 70% have a break there.', short: 24, turn: -40, lean: -12, tone: 'stop' },
  anterior: { l: 'Anterior dislocation', leg: 'Out to the side, turned out', act: 'Rare. Test pulse and knee straightening. Back in within 6 hours, then CT.', short: 0, turn: 66, lean: 20, tone: 'stop' },
};
function LegsView({ dx }: { dx: HipDx }) {
  const L = HIP[dx]; const len = 132 - L.short; const foot = (x: number, y: number, t: number) => <g transform={`translate(${x} ${y}) rotate(${-t})`}><path d="M-10,-6 C-12,10 -9,30 0,32 C9,30 12,10 10,-6Z" fill={SKIN} stroke="hsl(26 30% 45%)" strokeWidth={1.4} /><path d="M0,30 v7" stroke={RED} strokeWidth={3} /></g>;
  const a = (L.lean * Math.PI) / 180; const x = 136 + Math.sin(a) * len, y = 26 + Math.cos(a) * len;
  return (
    <svg viewBox="0 0 220 216" className="h-auto w-full rounded-xl bg-muted/40" role="img" aria-label={`Legs: ${L.leg}`}>
      <title>{`Legs from the front: ${L.leg}`}</title>
      <path d="M56,10 H164 Q170,24 160,34 H60 Q50,24 56,10Z" fill="hsl(200 25% 60%)" opacity={0.6} />
      <Limb d="M84,34 L84,150" w={26} /><Limb d={`M136,34 L${x.toFixed(1)},${(y - 8).toFixed(1)}`} w={26} />
      {foot(84, 158, -12)}{foot(x, y, L.turn)}
      <path d={`M20,190 H200`} stroke="currentColor" strokeOpacity={0.25} strokeDasharray="4 4" />
      <g fontSize={11} fill="currentColor"><text x={84} y={210} textAnchor="middle">right</text><text x={clamp(x, 120, 200)} y={210} textAnchor="middle" fontWeight={700}>left</text></g>
    </svg>
  );
}
function HipTool() {
  const q = useQuiz<HipDx>(2); const [leg, setLeg] = useState(true); const c = useMemo(() => { const r = rng(q.seed * 37 + 3); const dx = pick(r, ['neck', 'inter', 'posterior', 'anterior', 'normal', 'neck', 'posterior'] as const) as HipDx; const old = dx === 'neck' || dx === 'inter' || dx === 'normal'; return { dx, age: old ? 70 + Math.floor(r() * 25) : 18 + Math.floor(r() * 35), how: old ? 'fell from standing' : dx === 'posterior' ? 'knee hit the dashboard' : 'thrown from a motorcycle, legs apart' }; }, [q.seed]);
  return (
    <Frame id="hip-film" title="The leg tells you, the film proves it" sub="Look at the length and the toes before the film." src={['bo-hip', 'bo-hipdis', 'bo-occult', 'bo-hipblock', 'bo-hipsurg']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid min-w-0 grid-cols-2 items-start gap-2">{leg ? <LegsView dx={c.dx} /> : <div className="rounded-xl bg-muted/40 p-3 text-sm">Leg hidden</div>}<HipFilm dx={c.dx} mark={!!q.guess} /></div>
        <div className="min-w-0 space-y-3">
          <p className="rounded-xl border-2 border-dashed p-3 text-sm">{c.age} years, {c.how}. Cannot stand.</p>
          <Toggle label="Show the legs" on={leg} onChange={setLeg} hint="Turn it off to read the film alone" />
          <Guess q={q} right={c.dx} ask="What is it?" options={(Object.keys(HIP) as HipDx[]).map((v) => ({ v, l: HIP[v].l }))} />
          {q.guess && <Verdict tone={HIP[c.dx].tone} title={`${HIP[c.dx].l}: ${HIP[c.dx].leg.toLowerCase()}`}>{HIP[c.dx].act}</Verdict>}
          <Next onClick={q.next} />
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Nerve block for a hip fracture: pain on movement falls by about 2.5 points of 10 within 30 minutes, and for every 100 patients who would become confused without a block, 67 do with one (RR 0.67, 95% CI 0.50 to 0.90). How to do it: <Go id="numbing">Numbing</Go>.</p>
    </Frame>
  );
}

/* ═════════════ 4d. knee dislocation ═════════════ */
function KneeArtery({ out, torn }: { out: boolean; torn: boolean }) {
  const dx = out ? -34 : 0;
  return (
    <svg viewBox="0 0 280 236" className="h-auto w-full rounded-xl bg-muted/40" role="img" aria-label="Side view of the knee with the popliteal artery">
      <title>{out ? 'Tibia in front of the femur, artery stretched' : 'Knee in place, artery behind it'}</title>
      <path d={`M88,0 C78,60 74,90 ${74 + dx * 0.5},120 C${80 + dx},170 ${86 + dx},210 ${88 + dx},236 L${184 + dx},236 C${196 + dx},190 206,140 204,110 C202,70 196,30 190,0Z`} fill={SKIN} opacity={0.35} />
      <Bn p={[[116, -8], [116, 50], [110, 80], [106, 100], [116, 114], [136, 116], [160, 114], [174, 98], [168, 78], [152, 56], [148, -8]]} />
      <g transform={`translate(${dx} ${out ? -6 : 0})`}><Bn p={[[104, 128], [112, 122], [160, 124], [170, 132], [160, 150], [150, 180], [148, 244], [116, 244], [114, 180], [102, 158], [100, 142]]} /><Bn p={[[158, 146], [168, 142], [174, 150], [170, 166], [168, 244], [160, 244], [160, 168]]} /></g>
      <Bn p={[[88, 72], [98, 66], [102, 84], [98, 100], [88, 94], [84, 82]]} />
      <path d={`M166,-6 C178,40 192,70 190,104 C188,130 ${178 + dx * 0.4},140 ${176 + dx * 0.7},160 L${174 + dx},240`} fill="none" stroke="hsl(356 75% 48%)" strokeWidth={9} strokeLinecap="round" />
      {torn && <><circle cx={186 + dx * 0.15} cy={126} r={13} fill="none" stroke={AMBER} strokeWidth={3} /><path d={`M${180 + dx * 0.2},118 l10,14`} stroke="#fff" strokeWidth={3} /></>}
      <g fontSize={11} fill="currentColor"><text x={8} y={16}>front</text><text x={272} y={16} textAnchor="end">back</text><text x={208} y={92} fill="hsl(356 75% 48%)" fontWeight={700}>popliteal</text><text x={208} y={105} fill="hsl(356 75% 48%)" fontWeight={700}>artery</text></g>
    </svg>
  );
}
function PulseCheck() {
  const [ank, setAnk] = useState(102); const [arm, setArm] = useState(128); const [hrs, setHrs] = useState(2); const [out, setOut] = useState(false); const [pulse, setPulse] = useState(true); const [hard, setHard] = useState(false);
  const v = abi(ank, arm); const bad = v <= 0.9 || hard || !pulse; const left = Math.max(0, 8 - hrs); const gx = (k: number) => 20 + ((clamp(k, 0.2, 1.4) - 0.2) / 1.2) * 300;
  return (
    <Frame id="pulse-check" title="After a knee dislocation: is the artery whole?" sub="Set two pressures. The index speaks where the pulse lies." src={['bo-abi', 'bo-kneedis']}>
      <Presets onPick={(p: number[]) => { setAnk(p[0]); setArm(p[1]); setHrs(p[2]); setOut(p[3] === 1); setPulse(p[4] === 1); setHard(p[5] === 1); }} items={[{ l: 'Slipped back, pulse felt', v: [102, 128, 2, 0, 1, 0] }, { l: 'Still out, cold foot', v: [40, 124, 3, 1, 0, 1] }, { l: 'Loose knee, normal index', v: [122, 126, 1, 0, 1, 0] }, { l: 'Drop at 6 hours', v: [84, 120, 6, 0, 1, 0] }]} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <KneeArtery out={out} torn={bad} />
          <svg viewBox="0 0 340 62" className="h-auto w-full" role="img" aria-label={`Ankle-brachial index ${v}`}><title>{`Ankle-brachial index ${v}`}</title><rect x={gx(0.2)} y={20} width={gx(0.9) - gx(0.2)} height={14} rx={4} fill={RED} opacity={0.5} /><rect x={gx(0.9)} y={20} width={gx(1.4) - gx(0.9)} height={14} rx={4} fill={GREEN} opacity={0.5} /><path d={`M${gx(v)},38 l-7,11 h14Z M${gx(v)},14 V38`} fill="currentColor" stroke="currentColor" strokeWidth={2} /><g fontSize={11} fill="currentColor"><text x={gx(0.9)} y={14} textAnchor="middle" fontWeight={700}>0.90</text><text x={24} y={31} fill="#fff" fontSize={10}>artery at risk</text><text x={gx(1.4) - 4} y={31} textAnchor="end" fill="#fff" fontSize={10}>watch</text><text x={gx(0.2)} y={58} fontSize={10}>0.2</text><text x={gx(1.4)} y={58} fontSize={10} textAnchor="end">1.4</text></g></svg>
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Ankle systolic (injured leg)" value={ank} min={0} max={180} step={2} unit=" mmHg" onChange={setAnk} />
          <Slider label="Arm systolic" value={arm} min={70} max={200} step={2} unit=" mmHg" onChange={setArm} />
          <Slider label="Since the injury" value={hrs} min={0} max={14} step={0.5} unit=" h" onChange={setHrs} />
          <Toggle label="Knee still out of place" on={out} onChange={setOut} /><Toggle label="Foot pulse felt" on={pulse} onChange={setPulse} /><Toggle label="Cold foot, growing swelling or a thrill" on={hard} onChange={setHard} />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2"><Stat label="Index = ankle / arm" value={`${ank} / ${arm} = ${v.toFixed(2)}`} tone={v <= 0.9 ? RED : GREEN} /><Stat label="Left of the 8 hours" value={hrs >= 8 ? 'none' : `${left} h`} tone={left < 3 ? RED : undefined} /></div>
      <div className="mt-3"><Verdict tone={bad ? 'stop' : 'warn'} title={out ? 'Pull it straight now, then measure again' : bad ? 'Vascular surgeon now, CT angiography on the way' : 'Admit, splint, repeat pulse and index'}>
        {out ? 'Steady pull along the leg brings most knees back. Pulse, index and foot lift before and after.' : bad ? `${hard || !pulse ? 'Hard signs or no pulse: do not let a scan delay the operating room. ' : ''}Under 0.90, all 11 of 11 patients in the prospective study had an artery that needed surgery${pulse ? ', and a felt pulse does not argue against it' : ''}. After 8 hours without repair many more legs are lost.` : 'At 0.90 or more, none of 27 patients had an artery that needed surgery. A torn inner layer can still clot later, so nobody goes home tonight, and some centers scan everyone.'} Test the peroneal nerve: lift the foot. The study had 38 patients.
      </Verdict></div>
    </Frame>
  );
}

export const TOOLS_BO: Record<string, () => ReactElement> = {
  'fracture-builder': () => <FractureBuilder />,
  'splint-picker': () => <SplintPicker />,
  'compartment-lab': () => <CompartmentLab />,
  'salter-harris': () => <SalterTool />,
  'child-elbow': () => <ChildElbow />,
  'bend-or-break': () => <BendOrBreak />,
  'nursemaid': () => <Nursemaid />,
  'wrist-film': () => <WristFilm />,
  'shoulder-back': () => <ShoulderBack />,
  'hand-exam': () => <HandExam />,
  'ottawa-tap': () => <OttawaTap />,
  'ankle-film': () => <AnkleTool />,
  'hip-film': () => <HipTool />,
  'pulse-check': () => <PulseCheck />,
};
