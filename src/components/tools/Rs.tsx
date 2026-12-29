/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Monitor } from '@/components/ed/Monitor';
import { EcgStrip } from '@/components/ed/Ecg';
import { Echo, EchoLine, Sector } from '@/components/ed/Ultrasound';
import { BodyMap } from '@/components/skin/BodyMap';
import type { RhythmSpec } from '@/lib/ecg';
import type { Age } from '@/lib/body';
import { pathOf } from '@/lib/plot';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  BVM, EFFORT, airPerO2, amiodarone, anaphylaxisAt, arrestEpi, bagMask, childFlow, circulation, clamp, codeAct, codeGrade, codeTick, cprPressure, delivered, dripRate, imEpi, ladderStep, lowSystolic, newCode, rand, round, rox, roxCut, shockEnergy, shockable, shuffle, stay,
  type AnaVital, type Code, type CodeAct, type CodeCase, type Device, type LadderCase, type LadderState, type StayIn, type Support, type Who,
} from '@/lib/clinical/rs';

/* ───────────── shared bits */
const C = { red: 'hsl(355 72% 52%)', blue: 'hsl(210 80% 52%)', green: 'hsl(152 60% 40%)', amber: 'hsl(36 90% 48%)', violet: 'hsl(268 55% 58%)' };
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function Opt({ onClick, children, state, disabled, pressed }: { onClick: () => void; children: ReactNode; state?: 'right' | 'wrong' | null; disabled?: boolean; pressed?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={pressed}
      className={cn('min-w-0 rounded-xl border px-3 py-2 text-left text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', !disabled && 'hover:border-primary hover:bg-primary/5', pressed && 'border-primary bg-primary/10', state === 'right' && 'border-emerald-500 bg-emerald-500/10', state === 'wrong' && 'border-rose-500 bg-rose-500/10', disabled && !state && 'opacity-60')}>
      {state === 'right' ? '✓ ' : state === 'wrong' ? '✗ ' : ''}{children}
    </button>
  );
}
const judge = (picked: string | null, me: string, right: string) => (!picked ? null : me === right ? 'right' as const : me === picked ? 'wrong' as const : null);
const Head = ({ left, right }: { left: ReactNode; right: ReactNode }) => <div className="mb-2 flex items-center justify-between gap-2 text-xs text-muted-foreground"><span>{left}</span><span className="tabular-nums">{right}</span></div>;
const Clock = ({ c, label, max }: { c: { running: boolean; setRunning: (v: boolean) => void }; label: string; max?: boolean }) => (
  <Button variant={c.running ? 'outline' : 'primary'} onClick={() => c.setRunning(!c.running)} disabled={max}>{c.running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{c.running ? 'Pause clock' : label}</Button>
);

/* Schematic heart from the tip: dashed line = end of filling, black = end of the squeeze. */
type HeartId = 'normal' | 'empty' | 'weak' | 'fluid' | 'rvbig' | 'still';
const HEARTS: Record<HeartId, { lv: number; ef: number; rv: number; rim: number; say: string }> = {
  normal: { lv: 27, ef: 0.36, rv: 19, rim: 0, say: 'Good squeeze, normal size, no fluid around it.' },
  empty: { lv: 18, ef: 0.72, rv: 13, rim: 0, say: 'Small chamber, walls almost touch: squeezing hard on very little.' },
  weak: { lv: 36, ef: 0.09, rv: 20, rim: 0, say: 'Large left chamber that barely moves.' },
  fluid: { lv: 21, ef: 0.42, rv: 9, rim: 17, say: 'Dark rim all around the heart; the right side is pushed in.' },
  rvbig: { lv: 17, ef: 0.45, rv: 32, rim: 0, say: 'Right chamber larger than the left.' },
  still: { lv: 28, ef: 0, rv: 21, rim: 0, say: 'No movement at all.' },
};
const ell = (x: number, y: number, a: number, b: number) => `M${x - a},${y} A${a},${b} 0 1 1 ${x + a},${y} A${a},${b} 0 1 1 ${x - a},${y}Z`;
function HeartView({ id }: { id: HeartId }) {
  const h = HEARTS[id]; const k = 1 - h.ef; const lx = 178, rx = 178 - 14 - h.lv - h.rv; const w = h.lv + h.rv + 26; const mid = (lx + h.lv + rx - h.rv) / 2;
  return (
    <Sector probe="phased" depthCm={16} title="Heart ultrasound, view from the tip of the heart" background="dark"
      overlay={<g fontSize={11} fill="#e2e8f0" fontWeight={600}><text x={lx} y={104} textAnchor="middle">LV</text><text x={rx} y={104} textAnchor="middle">RV</text>{h.rim > 0 && <text x={12} y={22} fill="#fde68a">fluid rim</text>}</g>}>
      {h.rim > 0 && <Echo d={ell(mid, 128, w + h.rim, 92 + h.rim * 0.5)} level="anechoic" edge="bright" />}
      <Echo d={ell(mid, 128, w, 90)} level="mid" edge="bright" />
      <Echo d={ell(lx, 104, Math.max(3, h.lv * k), 44 * (1 - h.ef * 0.5))} level="anechoic" />
      <Echo d={ell(rx, 106, Math.max(3, h.rv * (1 - h.ef * 0.6)), 40 * (1 - h.ef * 0.4))} level="anechoic" />
      <path d={ell(lx, 104, h.lv, 46)} fill="none" stroke="#fff" strokeDasharray="4 3" strokeWidth={1.2} /><path d={ell(rx, 106, h.rv, 42)} fill="none" stroke="#fff" strokeDasharray="4 3" strokeWidth={1.2} />
      <Echo d={ell(mid + 21, 182, 17, 17)} level="anechoic" /><Echo d={ell(mid - 21, 182, 15, 16)} level="anechoic" />
      <EchoLine d={`M${lx - 20},156 L${lx},163 L${lx + 20},156`} /><EchoLine d={`M${rx - 16},154 L${rx},161 L${rx + 16},154`} />
    </Sector>
  );
}
type IvcId = 'flat' | 'mid' | 'full';
const IvcView = ({ id }: { id: IvcId }) => {
  const r = id === 'flat' ? 6 : id === 'mid' ? 13 : 21; const c = id === 'flat' ? 1.5 : id === 'mid' ? 7 : 20;
  return (
    <Sector probe="curved" depthCm={14} title="Vena cava ultrasound, long view" background="mid" overlay={<text x={150} y={96} fontSize={11} fontWeight={600} fill="#e2e8f0" textAnchor="middle">liver</text>}>
      <Echo d={ell(250, 140, 34, 40)} level="anechoic" edge="bright" />
      <Echo d={`M10,${136 - r} L226,${128 - r} L226,${128 + r} L10,${136 + r}Z`} level="anechoic" edge="bright" />
      {c < r - 2 && <path d={`M60,${134 - r} Q130,${132 - c} 215,${128 - r} M60,${134 + r} Q130,${132 + c} 215,${128 + r}`} fill="none" stroke="#fff" strokeDasharray="4 3" strokeWidth={1.3} />}
    </Sector>
  );
};
const IVC_SAY: Record<IvcId, string> = { flat: 'Thin, and it collapses with each breath (dashed).', mid: 'Middle size, narrows with a breath.', full: 'Wide, and it does not change with a breath.' };
type LungId = 'dry' | 'wet' | 'still';
const LungView = ({ id }: { id: LungId }) => (
  <Sector probe="linear" depthCm={6} title="Lung ultrasound between two ribs" background="dark">
    <Echo d="M40,14 H260 V52 H40Z" level="mid" /><Echo d={ell(62, 58, 24, 9)} level="white" /><Echo d={ell(238, 58, 24, 9)} level="white" />
    <EchoLine d="M88,76 H212" w={4} />
    {id !== 'wet' && [118, 160, 202].map((y, i) => <EchoLine key={y} d={`M96,${y} H204`} w={2} o={0.7 - i * 0.18} />)}
    {id === 'wet' && [104, 132, 158, 190].map((x) => <path key={x} d={`M${x - 3},78 L${x + 3},78 L${x + 9},232 L${x - 9},232Z`} fill="#e5e7eb" opacity={0.75} />)}
    {id === 'still' && <g stroke="#fca5a5" strokeWidth={2}>{[100, 125, 150, 175, 200].map((x) => <line key={x} x1={x} x2={x} y1={68} y2={84} />)}</g>}
  </Sector>
);
const LUNG_SAY: Record<LungId, string> = { dry: 'Lung slides; even horizontal lines: dry.', wet: 'Bright streaks from the lung line to the bottom: wet.', still: 'The lung line does not slide (red ticks stay put).' };

/* ═════════════ cpr-quality ═════════════ */
const CPR_SET = [
  { n: 'Textbook', v: { rate: 110, depth: 5.5, lean: 0, pause: 8 } }, { n: 'Too fast, too shallow', v: { rate: 145, depth: 3.5, lean: 0.1, pause: 10 } },
  { n: 'Leaning', v: { rate: 112, depth: 5.2, lean: 0.8, pause: 10 } }, { n: 'Long rhythm checks', v: { rate: 110, depth: 5.5, lean: 0, pause: 35 } },
];
function CprQuality() {
  const [v, setV] = useState(CPR_SET[1].v); const c = useClock({ rate: 0.6 });
  const r = useMemo(() => cprPressure(v), [v]); const best = useMemo(() => cprPressure(CPR_SET[0].v), []);
  const phase = c.running ? 0.5 - 0.5 * Math.cos((c.t * v.rate * 2 * Math.PI) / 60) : 1;
  const px = 7; const sy = 46 + (v.lean * 1.6 + (v.depth - v.lean * 1.6) * phase) * px; const goal = 46 + 5 * px, deep = 46 + 6 * px;
  const say: string[] = [];
  if (v.rate < 100) say.push('Rate below 100: too few strokes to hold a pressure.'); if (v.rate > 120) say.push('Rate above 120: the heart has no time to fill, and depth fades.');
  if (v.depth < 5) say.push('Depth under 5 cm (2 in) in an adult.'); if (v.depth > 6) say.push('Deeper than 6 cm: more injury, no more flow.');
  if (v.lean > 0.2) say.push('Leaning between strokes keeps the chest from springing back, so the right heart stays full and the coronary gap shrinks.'); if (v.pause > 10) say.push('Pause above 10 seconds: the curve falls to the floor and needs many strokes to climb back.');
  const pct = Math.round(r.fraction * 100);
  return (
    <Frame id="cpr-quality" title="Four levers under your hands" sub="Adult chest in cross-section. Set the levers and watch the pressure that feeds the heart." src={['rs-bls', 'rs-als']}>
      <div className="mb-3 flex flex-wrap gap-2">{CPR_SET.map((s) => <Opt key={s.n} pressed={JSON.stringify(s.v) === JSON.stringify(v)} onClick={() => setV(s.v)}>{s.n}</Opt>)}</div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 340 190" className="h-auto w-full" role="img" aria-label="Chest in cross-section during a compression">
            <title>Chest in cross-section during a compression</title>
            <rect x={10} y={168} width={320} height={10} rx={3} fill="currentColor" className="text-muted-foreground" opacity={0.35} /><text x={170} y={187} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">firm surface</text>
            <path d={`M60,${sy} Q30,${110 + (sy - 46) * 0.2} 62,164 H278 Q310,${110 + (sy - 46) * 0.2} 280,${sy} Z`} fill="hsl(20 45% 62% / .35)" stroke="hsl(20 40% 45%)" strokeWidth={2} />
            <ellipse cx={92} cy={(sy + 164) / 2 + 6} rx={26} ry={Math.max(14, (150 - sy) / 2)} fill="hsl(340 40% 70% / .5)" /><ellipse cx={248} cy={(sy + 164) / 2 + 6} rx={26} ry={Math.max(14, (150 - sy) / 2)} fill="hsl(340 40% 70% / .5)" />
            <rect x={148} y={140} width={44} height={22} rx={6} fill="hsl(45 25% 80%)" stroke="hsl(45 15% 45%)" /><text x={170} y={155} fontSize={10} textAnchor="middle" fill="#3f3a2e">spine</text>
            <ellipse cx={170} cy={(sy + 14 + 138) / 2} rx={38 + (sy - 46) * 0.25} ry={Math.max(8, (138 - sy - 16) / 2)} fill={C.red} opacity={0.85} /><text x={170} y={(sy + 14 + 138) / 2 + 4} fontSize={11} fontWeight={600} textAnchor="middle" fill="#fff">heart</text>
            <rect x={130} y={sy} width={80} height={10} rx={4} fill="hsl(45 25% 85%)" stroke="hsl(45 15% 45%)" />
            <rect x={138} y={sy - 24} width={64} height={22} rx={9} fill="hsl(25 40% 55%)" stroke="hsl(25 40% 35%)" /><text x={170} y={sy - 9} fontSize={10} textAnchor="middle" fill="#fff">hands</text>
            <g strokeDasharray="4 3" strokeWidth={1.4}><line x1={8} x2={128} y1={46} y2={46} stroke="currentColor" opacity={0.5} /><line x1={212} x2={332} y1={goal} y2={goal} stroke={C.green} /><line x1={212} x2={332} y1={deep} y2={deep} stroke={C.amber} /></g>
            <text x={8} y={42} fontSize={10} fill="currentColor">rest</text><text x={332} y={goal - 3} fontSize={10} textAnchor="end" fill={C.green}>5 cm</text><text x={332} y={deep + 11} fontSize={10} textAnchor="end" fill={C.amber}>6 cm</text>
          </svg>
          <Clock c={c} label="Show the strokes (slowed)" />
        </div>
        <div className="space-y-3">
          <Slider label="Rate" value={v.rate} min={60} max={160} unit=" /min" onChange={(rate) => setV({ ...v, rate })} />
          <Slider label="Depth" value={v.depth} min={2} max={7} step={0.1} unit=" cm" onChange={(depth) => setV({ ...v, depth })} />
          <Slider label="Weight left on the chest between strokes" value={Math.round(v.lean * 100)} min={0} max={100} unit="%" onChange={(x) => setV({ ...v, lean: x / 100 })} />
          <Slider label="Pause at each rhythm check" value={v.pause} min={0} max={50} unit=" s" onChange={(pause) => setV({ ...v, pause })} />
        </div>
      </div>
      <Plot h={190} x={[0, 240]} y={[0, 110]} xTicks={[0, 60, 120, 180, 240]} yTicks={[0, 50, 100]} xLabel="seconds of CPR" yLabel="% of best" title="Coronary pressure over two cycles">
        {(sx, sy2) => <>
          {[1, 2].map((k) => <rect key={k} x={sx(120 * k - v.pause)} y={sy2(110)} width={Math.max(0, sx(120 * k) - sx(120 * k - v.pause))} height={sy2(0) - sy2(110)} fill={C.red} opacity={0.12} />)}
          <path d={pathOf(best.pts, sx, sy2)} fill="none" stroke={C.green} strokeWidth={1.5} strokeDasharray="4 3" /><path d={pathOf(r.pts, sx, sy2)} fill="none" stroke={C.red} strokeWidth={2.4} />
          <text x={sx(4)} y={sy2(103)} fontSize={10} fill={C.green}>textbook (dashed)</text><text x={sx(238)} y={sy2(103)} fontSize={10} textAnchor="end" fill={C.red}>you</text>
        </>}
      </Plot>
      <div className="my-3 grid grid-cols-2 gap-2 sm:grid-cols-3"><Stat label="Average pressure, % of textbook" value={`${Math.round((r.mean / best.mean) * 100)}%`} tone={r.mean / best.mean > 0.85 ? C.green : C.red} /><Stat label="Compression fraction" value={`${pct}%`} tone={pct >= 80 ? C.green : pct >= 60 ? C.amber : C.red} /><Stat label="Strokes per minute, pauses counted" value={Math.round(v.rate * r.fraction)} /></div>
      <Verdict tone={say.length === 0 ? 'ok' : say.length > 1 ? 'stop' : 'warn'} title={say.length ? 'What costs flow here' : 'Good CPR: 100 to 120, 5 to 6 cm, full recoil, short pauses'}>{say.length ? say.join(' ') : 'Fraction of at least 60% is the floor for adults; strong teams pass 80%.'} The curve is a teaching model; its shape, slow climb and fast fall, is the point.</Verdict>
    </Frame>
  );
}

/* ═════════════ code-run ═════════════ */
const CODES: CodeCase[] = [
  { id: 'vf', title: 'Adult, chest pain', who: 'adult', kg: 80, story: 'A 58-year-old man clutched his chest and fell in triage. Pads are on.', first: 'vf', need: 190, cause: 'heart', hint: 'Chest pain, then collapse.', breath: false },
  { id: 'k', title: 'Adult, missed dialysis', who: 'adult', kg: 66, story: 'A 63-year-old woman missed two dialysis sessions. Weak all morning, now no pulse.', first: 'pea', need: 170, cause: 'k', hint: 'Fistula in the arm. Last potassium 7.6 mEq/L.', breath: false },
  { id: 'baby', title: 'Infant, bronchiolitis', who: 'infant', kg: 5, story: 'A 3-month-old with bronchiolitis had longer and longer pauses. Now limp, gray lips, no pulse.', first: 'asystole', need: 120, cause: 'o2', hint: 'He stopped breathing before his heart stopped.', breath: true },
  { id: 'teen', title: 'Child, collapse at soccer', who: 'child', kg: 32, story: 'A 9-year-old girl fell while running. No contact. Her uncle died young.', first: 'vf', need: 170, cause: 'heart', hint: 'Collapse during exercise.', breath: false },
];
const CAUSES = [{ id: 'k', l: 'Calcium for high potassium' }, { id: 'o2', l: 'Oxygen, open airway, chest rising' }, { id: 'vol', l: 'Fluid or blood, fast' }, { id: 'ptx', l: 'Decompress the chest' }, { id: 'heart', l: 'Call the cath lab or ECMO team' }];
const SPEC: Record<Code['rhythm'], RhythmSpec> = { vf: { kind: 'vf', amp: 1 }, pvt: { kind: 'vt', rate: 190 }, pea: { kind: 'sinus', rate: 44, beat: { qrs: 170, qt: 520, pAmp: 0 } }, asystole: { kind: 'asystole' }, rosc: { kind: 'sinus', rate: 112 } };
/** Sway of the trace while hands are on the chest. */
const Sway = ({ press }: { press: number }) => {
  const d = Array.from({ length: 161 }, (_, i) => `${i ? 'L' : 'M'}${i * 2},${(34 - 18 * Math.sin((i / 160) * Math.PI * 18) + 5 * Math.sin(i * 1.7)).toFixed(1)}`).join('');
  const p = Array.from({ length: 161 }, (_, i) => { const s = Math.sin((i / 160) * Math.PI * 18); return `${i ? 'L' : 'M'}${i * 2},${(92 - (press / 28) * 26 * Math.max(0, s)).toFixed(1)}`; }).join('');
  return (
    <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-white" role="group" aria-label="Monitor during compressions">
      <svg viewBox="0 0 320 106" className="h-auto w-full" aria-hidden><path d={d} fill="none" stroke="#4ade80" strokeWidth={1.6} /><path d={p} fill="none" stroke="#38bdf8" strokeWidth={1.6} /></svg>
      <div className="mt-1 text-xs text-slate-300">Compressions shake the trace: the rhythm cannot be read. The blue waves are your strokes, not a pulse.</div>
    </div>
  );
};
function CodeRun() {
  const [k, setK] = useState(0); const cs = CODES[k]; const [s, setS] = useState<Code>(() => newCode(CODES[0])); const [coach, setCoach] = useState(true); const [j, setJ] = useState(2);
  const c = useClock({ rate: 6, max: 1200 }); const { setRunning } = c;
  useEffect(() => { setS((x) => { let y = x; while (!y.done && c.t - y.t > 60) y = codeTick(y, cs, y.t + 60); return codeTick(y, cs, c.t); }); }, [c.t, cs]);
  useEffect(() => { if (s.done) setRunning(false); }, [s.done, setRunning]);
  const start = (i: number) => { setK(i); setS(newCode(CODES[i])); c.reset(); setJ(CODES[i].who === 'adult' ? 2 : 1); };
  const act = (a: CodeAct) => { if (s.done) return; setS((x) => codeAct(x, cs, a)); if (!c.running) c.setRunning(true); };
  const adult = cs.who === 'adult'; const list = adult ? [50, 100, 150, 200] : [1, 2, 4, 12].map((p) => round(p * cs.kg)); const joules = list[Math.min(j, list.length - 1)];
  const epi = arrestEpi(cs.kg, adult); const etco2 = s.rhythm === 'rosc' ? 42 : Math.round(3 + s.press * 0.95); const n = s.shocks.length + 1; const E = shockEnergy(cs.kg, n);
  const last = Math.max(s.onSince, s.swaps[s.swaps.length - 1] ?? 0); const lastEpi = s.epi[s.epi.length - 1]; const lastShock = s.shocks[s.shocks.length - 1]?.t;
  const tip = s.done ? '' : !s.on && s.t < 2 ? 'Hands on the chest first.' : !s.on && s.t - s.offSince > 8 ? 'Ten seconds are nearly up. Hands back on.'
    : cs.breath && s.breaths === null ? 'This child ran out of oxygen. Start breaths.' : shockable(s.rhythm) && !s.shocks.length ? 'Pads are on. Pause, read, shock.'
    : !shockable(s.rhythm) && !s.epi.length ? 'No shock will help this rhythm. Epinephrine now.' : s.on && s.t - last > 120 ? 'Two minutes are up: change the compressor, and look at the rhythm.'
    : shockable(s.rhythm) && s.on && lastShock !== undefined && s.t - lastShock >= 120 ? 'Time for the next look.' : shockable(s.rhythm) && s.shocks.length === 2 && !s.epi.length ? 'Two shocks have failed: epinephrine.'
    : shockable(s.rhythm) && s.shocks.length >= 3 && !s.anti.length ? 'Three shocks have failed: amiodarone.' : !shockable(s.rhythm) && s.fixed === null ? `Find the cause. ${cs.hint}` : lastEpi !== undefined && s.t - lastEpi > 180 ? 'Epinephrine is due again (every 3 to 5 minutes).' : 'Good. Keep the strokes going.';
  const marks = s.done ? codeGrade(s, cs) : []; const good = marks.filter((m) => m.ok).length; const T = Math.max(240, s.t);
  const KIND = { cpr: C.green, pause: C.amber, shock: C.violet, drug: C.blue, cause: C.green, rosc: C.green, bad: C.red } as const;
  return (
    <Frame id="code-run" title="Run the code" sub="One minute on the wall lasts ten seconds here. Each patient needs real work: nobody comes back after a single step." src={['rs-alg', 'rs-palg', 'rs-bls', 'rs-pals', 'rs-andersen']}>
      <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4">{CODES.map((x, i) => <Opt key={x.id} pressed={i === k} onClick={() => start(i)}>{x.title}</Opt>)}</div>
      <div className="mb-3 rounded-xl border p-3 text-sm"><b>{cs.kg} kg. </b>{cs.story}</div>
      <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
        <div className="min-w-0 space-y-2">
          {s.on && !s.done ? <Sway press={s.press} /> : <Monitor v={{ hr: s.rhythm === 'pea' ? 44 : s.rhythm === 'rosc' ? 112 : 0, sbp: s.rhythm === 'rosc' ? (adult ? 96 : 84) : 0, dbp: s.rhythm === 'rosc' ? 54 : 0, spo2: s.rhythm === 'rosc' ? 94 : 0, rr: s.breaths !== null || s.airway !== null ? (adult ? 10 : 24) : 0, etco2: s.airway !== null ? etco2 : undefined }} rhythm={SPEC[s.rhythm]} pulse={s.rhythm === 'rosc'} label="Monitor with hands off the chest" />}
          <div className="grid grid-cols-3 gap-2"><Stat label="Clock" value={mmss(s.t)} /><Stat label="Hands on" value={s.t > 1 ? `${Math.round((s.handsOn / s.t) * 100)}%` : '0%'} tone={s.t > 5 && s.handsOn / s.t < 0.6 ? C.red : undefined} /><Stat label="ETCO2" value={s.airway !== null || s.done ? etco2 : 'not on'} /></div>
          <svg viewBox="0 0 320 56" className="h-auto w-full" role="img" aria-label="Pressure feeding the heart"><title>Pressure feeding the heart</title>
            <text x={0} y={11} fontSize={10} fill="currentColor">Pressure feeding the heart muscle</text>
            <rect x={0} y={18} width={320} height={14} rx={7} fill="currentColor" className="text-muted-foreground" opacity={0.2} /><rect x={0} y={18} width={clamp((s.press / 28) * 320, 0, 320)} height={14} rx={7} fill={s.press > 15 ? C.green : s.press > 8 ? C.amber : C.red} />
            <text x={0} y={47} fontSize={10} fill="currentColor" className="text-muted-foreground">low</text><text x={320} y={47} fontSize={10} textAnchor="end" fill="currentColor" className="text-muted-foreground">best with epinephrine</text>
          </svg>
        </div>
        <div className="min-w-0 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => act({ a: s.on ? 'pause' : 'cpr' })} disabled={s.done}>{s.on ? 'Hands off, read' : 'Compress'}</Button><Button variant="soft" onClick={() => act({ a: 'swap' })} disabled={s.done || !s.on}>Swap person</Button>
            <Button variant="soft" onClick={() => act({ a: 'breath' })} disabled={s.done || s.breaths !== null}>{s.breaths !== null ? 'Breaths on' : `Breaths ${adult ? '30:2' : '15:2'}`}</Button><Button variant="soft" onClick={() => act({ a: 'airway' })} disabled={s.done || s.airway !== null}>{s.airway !== null ? 'CO2 trace on' : 'CO2 trace'}</Button>
            <Button variant="soft" onClick={() => act({ a: 'epi' })} disabled={s.done}><span>Epinephrine {epi.mg} mg</span></Button><Button variant="soft" onClick={() => act({ a: 'anti' })} disabled={s.done}><span>Amiodarone {amiodarone(cs.kg, s.anti.length + 1, adult)} mg</span></Button>
          </div>
          <div className="rounded-xl border p-2">
            <div className="mb-1 text-xs text-muted-foreground">Energy for shock {n}</div>
            <div className="flex flex-wrap gap-1.5">{list.map((x, i) => <button key={x} type="button" aria-pressed={joules === x} onClick={() => setJ(i)} className={cn('rounded-lg border px-2.5 py-1 text-sm tabular-nums', joules === x ? 'border-primary bg-primary/10 font-semibold' : 'hover:bg-muted')}>{x} J</button>)}<Button className="ml-auto px-3 py-1" onClick={() => act({ a: 'shock', j: joules })} disabled={s.done}>Shock</Button></div>
          </div>
          <div className="rounded-xl border p-2"><div className="mb-1 text-xs text-muted-foreground">Treat a cause</div><div className="flex flex-wrap gap-1.5">{CAUSES.map((x) => <button key={x.id} type="button" disabled={s.done} onClick={() => act({ a: 'cause', id: x.id })} className="rounded-lg border px-2 py-1 text-left text-xs hover:bg-muted disabled:opacity-50">{x.l}</button>)}</div></div>
          <div className="flex flex-wrap gap-2"><Clock c={c} label={s.t > 0 ? 'Go on' : 'Start clock'} max={s.done} /><Button variant="outline" onClick={() => c.setT(Math.min(1200, c.t + 30))} disabled={s.done}>+30 s</Button><Button variant="outline" onClick={() => start(k)}><RotateCcw className="h-4 w-4" /> Reset</Button></div>
        </div>
      </div>
      <div className="mt-3"><Toggle label="Coach in your ear" on={coach} onChange={setCoach} hint="Turn off for a real test" /></div>
      {coach && !s.done && <p className="mt-2 text-sm font-medium" aria-live="polite">{tip}</p>}
      <svg viewBox="0 0 340 58" className="mt-3 h-auto w-full" role="img" aria-label="Timeline of the code"><title>Timeline of the code</title>
        <line x1={10} x2={330} y1={34} y2={34} stroke="currentColor" opacity={0.4} />
        {Array.from({ length: Math.floor(T / 120) + 1 }, (_, i) => i * 120).filter((_, i) => T < 900 || i % 2 === 0).map((x) => <g key={x}><line x1={10 + (x / T) * 320} x2={10 + (x / T) * 320} y1={30} y2={38} stroke="currentColor" opacity={0.6} /><text x={10 + (x / T) * 320} y={52} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{x / 60}</text></g>)}
        {s.log.map((e, i) => <circle key={i} cx={10 + (Math.min(e.t, T) / T) * 320} cy={e.kind === 'cpr' || e.kind === 'pause' ? 34 : 18} r={e.kind === 'cpr' || e.kind === 'pause' ? 2.5 : 5} fill={KIND[e.kind]}><title>{`${mmss(e.t)} ${e.what}`}</title></circle>)}
        <text x={330} y={11} fontSize={10} textAnchor="end" fill="currentColor" className="text-muted-foreground">minutes</text>
      </svg>
      {s.log.length > 0 && <details className="text-sm" open={s.done}><summary className="cursor-pointer text-muted-foreground">Log ({s.log.length})</summary><ol className="mt-1 max-h-40 space-y-0.5 overflow-y-auto text-xs">{s.log.map((e, i) => <li key={i} className="flex gap-2"><span className="w-10 shrink-0 tabular-nums text-muted-foreground">{mmss(e.t)}</span><span style={{ color: e.kind === 'bad' ? C.red : undefined }}>{e.what}</span></li>)}</ol></details>}
      {!s.done && s.t > 60 && <Button className="mt-2" variant="ghost" onClick={() => act({ a: 'stop' })}>End the run and grade it</Button>}
      {s.done && (
        <div className="fade-in mt-3 space-y-2" aria-live="polite">
          <Verdict tone={s.rhythm === 'rosc' ? 'ok' : 'warn'} title={s.rhythm === 'rosc' ? `Pulse back at ${mmss(s.t)}. ${good} of ${marks.length} against the 2025 guideline` : `Stopped at ${mmss(s.t)}. ${good} of ${marks.length} against the 2025 guideline`}>{s.rhythm === 'rosc' ? 'Now: mean pressure at least 65 in an adult (above the 10th percentile in a child), SpO2 90 to 98%, normal CO2, 12-lead ECG, no fever.' : `What this patient needed: ${CAUSES.find((x) => x.id === cs.cause)?.l.toLowerCase()}, on top of good compressions${shockable(cs.first) ? `, shocks at ${adult ? 'the energy of the maker' : `${E.per} J/kg`} and drugs after failed shocks` : ' and early epinephrine'}.`}</Verdict>
          <ul className="space-y-1.5">{marks.map((m) => <li key={m.what} className="rounded-xl border p-2 text-sm"><b style={{ color: m.ok ? C.green : C.red }}>{m.ok ? '✓' : '✗'} {m.what}.</b> <span className="text-muted-foreground">{m.why}</span></li>)}</ul>
        </div>
      )}
    </Frame>
  );
}

/* ═════════════ h-and-t ═════════════ */
interface HT { id: string; name: string; stories: [string, string]; spec: RhythmSpec; view: ReactNode; seen: string; lab: string; fix: string; bad: [string, string]; why: string }
const HTS: HT[] = [
  { id: 'vol', name: 'Hypovolemia', stories: ['31-year-old, 7 weeks pregnant, sudden belly pain, then gray and pulseless.', '2-year-old, four days of diarrhea, sunken eyes, stopped crying an hour ago.'], spec: { kind: 'sinus', rate: 142 }, view: <HeartView id="empty" />, seen: 'Small, empty, hard-working heart.', lab: 'Hemoglobin may still be normal in the first hour.', fix: 'Fill fast: blood if bleeding, crystalloid if dry', bad: ['Bicarbonate 1 mEq/kg', 'Drain the pericardium'], why: 'A fast narrow rhythm with an empty heart means that the tank ran dry. Stop the loss at the same time.' },
  { id: 'o2', name: 'Hypoxia', stories: ['8-month-old with bronchiolitis, longer and longer pauses, then limp.', '70-year-old choked at dinner. Blue lips and nail beds before the pulse went.'], spec: { kind: 'sinus', rate: 34 }, view: <HeartView id="normal" />, seen: 'Normal shape, slow and fading.', lab: 'SpO2 was 60% before the pulse was lost.', fix: 'Open the airway, breaths with 100% oxygen', bad: ['Atropine and wait', 'Calcium chloride'], why: 'A slow narrow rhythm after low oxygen is a heart starved of oxygen. In children it is the most common road to arrest.' },
  { id: 'k', name: 'High potassium', stories: ['56-year-old on dialysis, missed two sessions, weak legs since morning.', '15-year-old, crushed under a wall for six hours, arrests minutes after release.'], spec: { kind: 'vt', rate: 62 }, view: <HeartView id="weak" />, seen: 'Slow, weak squeeze.', lab: 'Blood gas potassium 8.1 mEq/L.', fix: 'IV calcium, then shift the potassium', bad: ['Amiodarone 300 mg', 'Needle in the chest'], why: 'Very wide and slow in the right story is potassium until proven otherwise. Calcium in this arrest is a weak recommendation (2b), but it targets the cause.' },
  { id: 'cold', name: 'Hypothermia', stories: ['42-year-old found in a canal in January after a night outside.', '10-year-old fell through ice, under for 15 minutes.'], spec: { kind: 'vf', amp: 0.45 }, view: <HeartView id="still" />, seen: 'No movement.', lab: 'Core temperature 24.8 °C (76.6 °F).', fix: 'Rewarm, best by ECMO, while CPR goes on', bad: ['Stop: no movement on ultrasound', 'Tension decompression'], why: 'A cold brain survives longer. Do not call the end on standstill or time alone while the core is this cold.' },
  { id: 'ptx', name: 'Tension pneumothorax', stories: ['24-year-old with asthma on a ventilator. Pressure alarms, then no pulse.', '14-year-old thrown from an ATV, chest bruised on the right, trachea to the left.'], spec: { kind: 'sinus', rate: 128 }, view: <LungView id="still" />, seen: 'The lung line does not slide on the right.', lab: 'Bag suddenly hard to squeeze.', fix: 'Decompress that side now, then a chest tube', bad: ['Portable chest film first', 'Fluid 30 mL/kg'], why: 'Air under pressure folds the great veins. The finger or needle comes before the film.' },
  { id: 'tamp', name: 'Tamponade', stories: ['68-year-old, three days after a pacemaker, faint, neck veins full, then pulseless.', '17-year-old stabbed left of the breastbone.'], spec: { kind: 'sinus', rate: 124 }, view: <HeartView id="fluid" />, seen: 'Dark rim, right side pushed in.', lab: 'Neck veins stay full during CPR.', fix: 'Drain it; open the chest if stabbed', bad: ['Dobutamine infusion', 'Shock at 200 J'], why: 'An organized rhythm, full veins and a rim of fluid. Compressions move little blood until the sac is open.' },
  { id: 'lung', name: 'Lung clot', stories: ['45-year-old, plaster on the leg for three weeks, sudden breathlessness, then collapse.', '19-year-old on the pill, long flight yesterday, faint, then pulseless.'], spec: { kind: 'sinus', rate: 118 }, view: <HeartView id="rvbig" />, seen: 'Right chamber bigger than the left.', lab: 'ETCO2 stays very low in spite of good strokes.', fix: 'Call the clot team at once (treatment: Cardio Master)', bad: ['Adenosine 6 mg', 'Calcium gluconate'], why: 'The right heart pushes against a plug. A large right side can also appear in any long arrest, so the story has to fit.' },
  { id: 'heart', name: 'Coronary clot', stories: ['59-year-old with an hour of chest pressure, collapses in front of you.', '47-year-old smoker, jaw pain at the gym.'], spec: { kind: 'vf', amp: 1 }, view: <HeartView id="weak" />, seen: 'Quivering, no squeeze.', lab: 'ECG by the crew: ST elevation V1 to V4.', fix: 'Shock, then the cath lab after a pulse, or ECMO', bad: ['Glucagon', 'Rewarm to 37 °C'], why: 'VF after chest pain is a blocked artery until shown otherwise. Shock first, open the artery next.' },
  { id: 'tox', name: 'Toxin', stories: ['36-year-old who took her amitriptyline all at once, drowsy, seizure, then no pulse.', '3-year-old found with an open bottle of grandmother\'s antidepressant.'], spec: { kind: 'vt', rate: 118 }, view: <HeartView id="weak" />, seen: 'Weak squeeze.', lab: 'Wide QRS and a tall R in aVR before the arrest.', fix: 'Sodium bicarbonate, and long CPR', bad: ['Physostigmine', 'Calcium alone, then stop'], why: 'A sodium channel blocker widens the QRS; sodium bicarbonate is its antidote. Young hearts recover, so go on longer. Later, a kind and direct safety talk.' },
  { id: 'glu', name: 'Low glucose', stories: ['6-week-old, poor feeding for two days, seizure in the car, then limp.', '4-year-old with a fatty acid disorder, vomiting since last night.'], spec: { kind: 'sinus', rate: 48 }, view: <HeartView id="normal" />, seen: 'Normal shape, slow.', lab: 'Bedside glucose 18 mg/dL (1.0 mmol/L).', fix: 'IV or IO dextrose', bad: ['Insulin', 'Vancomycin and wait'], why: 'The child algorithm lists low glucose among the causes. A drop of blood finds it, and babies have small stores.' },
];
function HAndT() {
  const [seed, setSeed] = useState(3); const [k, setK] = useState(0); const [who, setWho] = useState<string | null>(null); const [fix, setFix] = useState<string | null>(null); const [pts, setPts] = useState({ g: 0, n: 0 });
  const order = useMemo(() => shuffle(HTS.length, seed), [seed]); const x = HTS[order[k % HTS.length]]; const cs = seed * 37 + k;
  const story = x.stories[rand(cs + 1)() < 0.5 ? 0 : 1];
  const opts = useMemo(() => { const rest = HTS.filter((h) => h.id !== x.id); const pick = shuffle(rest.length, cs + 2).slice(0, 4).map((i) => rest[i]); const all = [x, ...pick]; return shuffle(all.length, cs + 3).map((i) => all[i]); }, [x, cs]);
  const fixes = useMemo(() => { const all = [x.fix, ...x.bad]; return shuffle(3, cs + 4).map((i) => all[i]); }, [x, cs]);
  const next = () => { setWho(null); setFix(null); if (k + 1 >= HTS.length) { setK(0); setSeed(seed + 1); } else setK(k + 1); };
  return (
    <Frame id="h-and-t" title="Why did this heart stop?" sub="Story, strip, one look with the probe, one lab hint. Name the cause, then the fix." src={['rs-alg', 'rs-palg', 'rs-special', 'rs-als']}>
      <Head left={`Arrest ${k + 1} of ${HTS.length}`} right={`${pts.g} of ${pts.n} right`} />
      <div className="mb-3 rounded-xl border p-3 text-sm font-medium">{story}</div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="min-w-0 space-y-2"><EcgStrip spec={x.spec} ms={5000} seed={cs % 9 + 1} title="Rhythm at the last check, no pulse" /><p className="text-xs text-muted-foreground">No pulse with this strip.</p><p className="rounded-xl bg-muted/60 p-2 text-sm"><b>Hint:</b> {x.lab}</p></div>
        <div className="min-w-0">{x.view}<p className="mt-1 text-center text-xs text-muted-foreground">{x.seen}</p></div>
      </div>
      <div className="mt-3 text-sm font-medium">1. The cause</div>
      <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-3">{opts.map((o) => <Opt key={o.id} disabled={!!who} state={judge(who, o.id, x.id)} onClick={() => { if (who) return; setWho(o.id); setPts((p) => ({ g: p.g + (o.id === x.id ? 1 : 0), n: p.n + 1 })); }}>{o.name}</Opt>)}</div>
      {who && <><div className="mt-3 text-sm font-medium">2. The fix, on top of CPR</div><div className="mt-1 grid gap-2 sm:grid-cols-3">{fixes.map((o) => <Opt key={o} disabled={!!fix} state={judge(fix, o, x.fix)} onClick={() => { if (fix) return; setFix(o); setPts((p) => ({ g: p.g + (o === x.fix ? 1 : 0), n: p.n + 1 })); }}>{o}</Opt>)}</div></>}
      {fix && <div className="fade-in mt-3 space-y-2"><Verdict tone={who === x.id && fix === x.fix ? 'ok' : 'warn'} title={x.name}>{x.why}</Verdict><Button onClick={next}>Next arrest</Button></div>}
    </Frame>
  );
}

/* ═════════════ shock-sorter ═════════════ */
type Kind = 'empty' | 'pump' | 'block' | 'wide';
const KINDS: { id: Kind; l: string; s: string }[] = [{ id: 'empty', l: 'Hypovolemic', s: 'empty tank' }, { id: 'pump', l: 'Cardiogenic', s: 'weak pump' }, { id: 'block', l: 'Obstructive', s: 'blocked flow' }, { id: 'wide', l: 'Distributive', s: 'wide pipes' }];
interface SP { id: string; name: string; kind: Kind; ages: [number, number]; unit?: 'mo'; story: string; hr: number; map: number; pp: number; spo2: number; rr: number; temp: number; skin: string; cold: boolean; neck: 0 | 1 | 2; heart: HeartId; ivc: IvcId; lung: LungId; f: [number, number, number]; fix: string; bad: [string, string]; why: string }
const SPS: SP[] = [
  { id: 'gi', name: 'Bleeding ulcer', kind: 'empty', ages: [48, 70], story: 'Black stools for two days, faint on the toilet. Takes ibuprofen daily.', hr: 126, map: 58, pp: 22, spo2: 97, rr: 24, temp: 36.4, skin: 'cold, clammy, pale palms', cold: true, neck: 0, heart: 'empty', ivc: 'flat', lung: 'dry', f: [-1, 1, 1], fix: 'Blood, and stop the bleeding', bad: ['Norepinephrine alone', 'Dobutamine'], why: 'Flat veins, small hard-working heart, cold skin. Salt water dilutes what is left; blood and an endoscope fix it.' },
  { id: 'dehy', name: 'Gastroenteritis with severe dehydration', kind: 'empty', ages: [7, 20], unit: 'mo', story: 'Watery stools for 3 days, no wet diaper since last night, sunken eyes, no tears.', hr: 188, map: 62, pp: 26, spo2: 98, rr: 46, temp: 37.4, skin: 'cool legs, refill 5 s', cold: true, neck: 0, heart: 'empty', ivc: 'flat', lung: 'dry', f: [-1, 1, 1], fix: '10 to 20 mL/kg, look again, repeat', bad: ['Maintenance fluid and review tomorrow', 'Epinephrine infusion first'], why: 'The pressure still holds because the child squeezes every vessel. Refill, pulse and cool legs already say shock.' },
  { id: 'mi', name: 'Infarct with a failing left heart', kind: 'pump', ages: [58, 80], story: 'Chest pressure since the morning, now breathless and gray. Cannot lie down.', hr: 112, map: 60, pp: 20, spo2: 87, rr: 32, temp: 36.6, skin: 'cold, sweaty', cold: true, neck: 2, heart: 'weak', ivc: 'full', lung: 'wet', f: [1, -1, 1], fix: 'Norepinephrine and the cath lab', bad: ['30 mL/kg of crystalloid', 'Metoprolol'], why: 'Full veins and wet lungs with a heart that barely moves. More fluid drowns him; opening the artery is the cure.' },
  { id: 'myo', name: 'Viral myocarditis', kind: 'pump', ages: [3, 12], story: 'A cold last week, vomiting for two days. Looked worse after a fluid bolus, now grunting.', hr: 172, map: 52, pp: 20, spo2: 92, rr: 48, temp: 37.8, skin: 'cool, mottled', cold: true, neck: 2, heart: 'weak', ivc: 'full', lung: 'wet', f: [1, -1, 1], fix: 'Stop fluid, epinephrine, cardiac ICU', bad: ['Another 20 mL/kg', 'Phenylephrine'], why: 'Vomiting misleads. A big heart that does not squeeze, a growing liver and wet lungs mean the pump is the problem.' },
  { id: 'tamp', name: 'Tamponade', kind: 'block', ages: [40, 72], story: 'Lung cancer. More breathless over a week, faint today when standing.', hr: 122, map: 64, pp: 16, spo2: 95, rr: 28, temp: 36.7, skin: 'cool', cold: true, neck: 2, heart: 'fluid', ivc: 'full', lung: 'dry', f: [1, 0, 1], fix: 'Drain the fluid', bad: ['Furosemide', 'High mask pressure'], why: 'Full veins with dry lungs is a block. The dark rim names it. Diuretics and high chest pressure take away the last filling.' },
  { id: 'ptx', name: 'Tension pneumothorax', kind: 'block', ages: [15, 30], story: 'Hit by a car door. Fighting for air, chest does not move on the left.', hr: 138, map: 50, pp: 22, spo2: 82, rr: 40, temp: 36.5, skin: 'cold, gray lips', cold: true, neck: 2, heart: 'empty', ivc: 'full', lung: 'still', f: [1, 0, 1], fix: 'Decompress the left chest', bad: ['Chest film, then decide', 'Two liters of crystalloid'], why: 'The vena cava is full, the heart gets nothing, and the lung does not slide. Air is the plug. No film first.' },
  { id: 'sep', name: 'Septic shock', kind: 'wide', ages: [62, 84], story: 'Burning urine for four days, shaking since dawn, confused.', hr: 116, map: 53, pp: 48, spo2: 94, rr: 28, temp: 39.3, skin: 'warm, flushed palms', cold: false, neck: 0, heart: 'normal', ivc: 'mid', lung: 'dry', f: [-1, 1, -1], fix: 'Fluid, antibiotics, early norepinephrine', bad: ['Wait for the urine culture', 'Dopamine first'], why: 'Warm skin with a wide gap between systolic and diastolic: the pipes are open. Later in sepsis the skin turns cold.' },
  { id: 'kidsep', name: 'Meningococcal sepsis', kind: 'wide', ages: [2, 6], story: 'Fever since last night, leg pain, new purple spots. Hard to wake.', hr: 176, map: 46, pp: 24, spo2: 95, rr: 44, temp: 39.8, skin: 'cold feet, refill 6 s, purple spots', cold: true, neck: 0, heart: 'normal', ivc: 'flat', lung: 'dry', f: [-1, 0, -1], fix: 'Antibiotic now, boluses, then epinephrine', bad: ['Lumbar puncture first', 'Wait for platelets'], why: 'Septic children are often cold: they clamp the skin while vessels inside leak. Do not wait for warm skin to say sepsis.' },
  { id: 'ana', name: 'Anaphylaxis', kind: 'wide', ages: [14, 40], story: 'Shrimp at lunch, 10 minutes later faint and vomiting. No rash.', hr: 134, map: 47, pp: 40, spo2: 93, rr: 30, temp: 36.8, skin: 'warm, then pale', cold: false, neck: 0, heart: 'empty', ivc: 'flat', lung: 'dry', f: [-1, 1, -1], fix: 'Epinephrine IM in the thigh', bad: ['Diphenhydramine IV', 'Norepinephrine infusion first'], why: 'Vessels open and leak within minutes. Clean skin does not exclude it when the pressure falls after a likely trigger.' },
  { id: 'neuro', name: 'Neurogenic shock', kind: 'wide', ages: [17, 45], story: 'Dived into shallow water. Cannot move arms or legs. No belly or chest injury found.', hr: 48, map: 52, pp: 34, spo2: 95, rr: 22, temp: 35.9, skin: 'warm and dry below the neck', cold: false, neck: 0, heart: 'normal', ivc: 'mid', lung: 'dry', f: [0, -1, -1], fix: 'Exclude bleeding, then a pressor', bad: ['Stop the search for blood', 'A beta blocker'], why: 'Low pressure with a slow heart after a high cord injury. The nerve drive to vessels and heart is cut.' },
];
const Bar3 = ({ v, label }: { v: number; label: string }) => <div className="rounded-xl bg-muted/60 p-2 text-center text-xs"><div className="text-lg font-bold" style={{ color: v > 0 ? C.red : v < 0 ? C.blue : undefined }}>{v > 0 ? '↑ high' : v < 0 ? '↓ low' : '→ normal'}</div>{label}</div>;
function ShockSorter() {
  const [seed, setSeed] = useState(6); const [k, setK] = useState(0); const [kind, setKind] = useState<string | null>(null); const [fix, setFix] = useState<string | null>(null); const [pts, setPts] = useState({ g: 0, n: 0 }); const [tile, setTile] = useState<'heart' | 'ivc' | 'lung'>('heart');
  const order = useMemo(() => shuffle(SPS.length, seed), [seed]); const x = SPS[order[k % SPS.length]]; const cs = seed * 41 + k;
  const p = useMemo(() => { const r = rand(cs); const age = Math.round(x.ages[0] + r() * (x.ages[1] - x.ages[0])); const hr = Math.round(x.hr + (r() - 0.5) * 12), m = x.map + (r() - 0.5) * 6, pp = x.pp + (r() - 0.5) * 5; return { age, hr, sbp: Math.round(m + (2 * pp) / 3), dbp: Math.round(m - pp / 3), tone: Math.floor(r() * 6) }; }, [x, cs]);
  const yrs = x.unit ? p.age / 12 : p.age; const body: Age = yrs < 2 ? 'infant' : yrs < 13 ? 'child' : 'adult';
  const fixes = useMemo(() => { const a = [x.fix, ...x.bad]; return shuffle(3, cs + 7).map((i) => a[i]); }, [x, cs]);
  const next = () => { setKind(null); setFix(null); setTile('heart'); if (k + 1 >= SPS.length) { setK(0); setSeed(seed + 1); } else setK(k + 1); };
  const limb: Record<string, number> = x.cold ? { palm: 1, wrist: 0.7, forearmF: 0.45, foot: 1, ankle: 0.8, shin: 0.5, midface: 0.5 } : { palm: 0.8, foot: 0.7, cheeks: 0.8 };
  return (
    <Frame id="shock-sorter" title="Which part has failed?" sub="Skin, neck veins, monitor, probe. Name the kind of shock, then the first treatment." src={['rs-esicm', 'rs-pocus', 'rs-sscped', 'rs-ssc']}>
      <Head left={`Patient ${k + 1} of ${SPS.length}`} right={`${pts.g} of ${pts.n} right`} />
      <div className="grid gap-4 md:grid-cols-[1.35fr_1fr]">
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border p-3 text-sm"><b>{p.age} {x.unit ? 'months' : 'years'} old. </b>{x.story}</div>
          <Monitor v={{ hr: p.hr, sbp: p.sbp, dbp: p.dbp, spo2: x.spo2, rr: x.rr, tempC: x.temp }} seed={cs % 7 + 1} alarm={{ bp: p.sbp < lowSystolic(yrs), spo2: x.spo2 < 92 }} />
          <div className="text-xs text-muted-foreground">Lowest systolic for this age: {lowSystolic(yrs)} mmHg.</div>
          <Segmented label="Probe" value={tile} onChange={setTile} options={[{ v: 'heart', l: 'Heart' }, { v: 'ivc', l: 'Vena cava' }, { v: 'lung', l: 'Lung' }]} />
          {tile === 'heart' ? <HeartView id={x.heart} /> : tile === 'ivc' ? <IvcView id={x.ivc} /> : <LungView id={x.lung} />}
          <p className="text-center text-xs text-muted-foreground">{tile === 'heart' ? HEARTS[x.heart].say : tile === 'ivc' ? IVC_SAY[x.ivc] : LUNG_SAY[x.lung]}</p>
        </div>
        <div className="min-w-0 space-y-3">
          <BodyMap age={body} views={['front']} tone={p.tone} marks={limb} hue={x.cold ? 'gray' : 'red'} title={x.cold ? 'Cool, gray hands and feet' : 'Warm, flushed skin'} className="max-w-[170px]" />
          <p className="text-sm"><b>Skin:</b> {x.skin}. <b>Neck veins:</b> {['flat', 'normal', 'full, up to the jaw'][x.neck]}.</p>
          <div className="grid grid-cols-2 gap-2">{KINDS.map((o) => <Opt key={o.id} disabled={!!kind} state={judge(kind, o.id, x.kind)} onClick={() => { if (kind) return; setKind(o.id); setPts((q) => ({ g: q.g + (o.id === x.kind ? 1 : 0), n: q.n + 1 })); }}><b>{o.l}</b><span className="block text-xs text-muted-foreground">{o.s}</span></Opt>)}</div>
          {kind && <div className="fade-in space-y-2"><div className="text-sm font-medium">First treatment</div>{fixes.map((o) => <div key={o} className="grid"><Opt disabled={!!fix} state={judge(fix, o, x.fix)} onClick={() => { if (fix) return; setFix(o); setPts((q) => ({ g: q.g + (o === x.fix ? 1 : 0), n: q.n + 1 })); }}>{o}</Opt></div>)}</div>}
        </div>
      </div>
      {fix && <div className="fade-in mt-3 space-y-3"><div className="grid grid-cols-3 gap-2"><Bar3 v={x.f[0]} label="Filling of the heart" /><Bar3 v={x.f[1]} label="Squeeze" /><Bar3 v={x.f[2]} label="Vessel resistance" /></div><Verdict tone={kind === x.kind && fix === x.fix ? 'ok' : 'warn'} title={`${x.name}: ${KINDS.find((o) => o.id === x.kind)?.l.toLowerCase()} shock`}>{x.why}</Verdict><Button onClick={next}>Next patient</Button></div>}
    </Frame>
  );
}

/* ═════════════ pressure-lab ═════════════ */
const LABS = [
  { n: 'Healthy', v: { vol: 1, squeeze: 1, hr: 75, svr: 1100, block: 0 }, say: 'Tank full, pump strong, pipes half open.' },
  { n: 'Bleeding, held', v: { vol: 0.4, squeeze: 1.1, hr: 125, svr: 1600, block: 0 }, say: 'A tight circulation hides the loss. This is how children look until late.' },
  { n: 'Sepsis', v: { vol: 0.75, squeeze: 0.95, hr: 118, svr: 700, block: 0 }, say: 'Wide pipes, leaking tank. Flow can look normal while pressure is low.' },
  { n: 'Failing pump', v: { vol: 1.25, squeeze: 0.26, hr: 105, svr: 1700, block: 0 }, say: 'Tight pipes make the weak pump work harder.' },
  { n: 'Tamponade', v: { vol: 1, squeeze: 1.1, hr: 122, svr: 1400, block: 0.62 }, say: 'Full veins in the neck, empty heart.' },
  { n: 'Very fast rhythm', v: { vol: 1, squeeze: 0.9, hr: 230, svr: 1300, block: 0 }, say: 'No time to fill between beats.' },
];
function PressureLab() {
  const [v, setV] = useState(LABS[2].v); const [name, setName] = useState(2); const [hist, setHist] = useState<{ what: string; from: number; to: number }[]>([]);
  const r = circulation(v); const set = (p: Partial<typeof v>) => { setV({ ...v, ...p }); };
  const treat = (what: string, p: Partial<typeof v>) => { const nv = { ...v, ...p }; setHist((h) => [...h.slice(-3), { what, from: Math.round(r.map), to: Math.round(circulation(nv).map) }]); setV(nv); };
  const level = clamp(v.vol, 0, 1.5) / 1.5; const pump = clamp(v.squeeze, 0, 1.5) / 1.5; const gap = clamp(4 + (2400 - v.svr) / 95, 3, 24); const flow = clamp(r.co, 0.5, 10);
  const lh = 92 * level; const low = r.map < 65; const lowFlow = r.co < 3.5;
  return (
    <Frame id="pressure-lab" title="Tank, pump and pipes" sub="Pressure is flow times resistance. Break one part, then treat it and see which lever pays." src={['rs-esicm', 'rs-pressors']}>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{LABS.map((s, i) => <Opt key={s.n} pressed={name === i} onClick={() => { setV(s.v); setName(i); setHist([]); }}>{s.n}</Opt>)}</div>
      <div className="grid gap-4 md:grid-cols-[1.15fr_1fr]">
        <div className="min-w-0">
          <svg viewBox="0 0 340 212" className="h-auto w-full" role="img" aria-label="Circulation drawn as tank, pump and pipes">
            <title>Circulation drawn as tank, pump and pipes</title>
            <rect x={14} y={38} width={84} height={106} rx={8} fill="none" stroke="currentColor" strokeWidth={2} /><rect x={18} y={140 - lh} width={76} height={lh} rx={4} fill="hsl(356 65% 52% / .75)" /><text x={56} y={26} fontSize={11} textAnchor="middle" fill="currentColor" fontWeight={600}>Tank (veins)</text>
            <path d="M98,130 H142" stroke={C.red} strokeWidth={14} opacity={0.75} />{v.block > 0.05 && <rect x={112} y={118} width={12} height={24 * clamp(v.block + 0.25, 0, 1)} fill="hsl(var(--foreground))" rx={2} />}{v.block > 0.05 && <text x={118} y={158} fontSize={10} textAnchor="middle" fill="currentColor">block</text>}
            <circle cx={170} cy={124} r={30} fill="hsl(356 65% 52% / .18)" stroke={C.red} strokeWidth={3} /><circle cx={170} cy={124} r={6 + 22 * pump} fill={C.red} opacity={0.8} /><text x={170} y={80} fontSize={11} textAnchor="middle" fill="currentColor" fontWeight={600}>Pump</text><text x={170} y={172} fontSize={10} textAnchor="middle" fill="currentColor">{Math.round(v.hr)}/min, {Math.round(r.sv)} mL a beat</text>
            <path d="M200,124 H234" stroke={C.red} strokeWidth={12} opacity={0.75} />
            <text x={286} y={52} fontSize={11} textAnchor="middle" fill="currentColor" fontWeight={600}>Pipes (arterioles)</text>
            <path d={`M234,${124 - 16} H256 Q266,${124 - 16} 272,${124 - gap / 2} H300 Q306,${124 - 16} 316,${124 - 16} H330 V${124 + 16} H316 Q306,${124 + 16} 300,${124 + gap / 2} H272 Q266,${124 + 16} 256,${124 + 16} H234Z`} fill="hsl(356 65% 52% / .3)" stroke="currentColor" strokeWidth={1.6} />
            {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={242 + i * 19} cy={124} r={1.4 + flow * 0.32} fill={C.red} />)}
            <text x={286} y={158} fontSize={10} textAnchor="middle" fill="currentColor">{v.svr < 800 ? 'wide open' : v.svr > 1500 ? 'clamped' : 'half open'}</text>
            <path d="M328,142 V194 H40 V146" fill="none" stroke="hsl(215 45% 50%)" strokeWidth={6} opacity={0.55} /><text x={184} y={208} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">back to the tank</text>
          </svg>
          <div className="grid grid-cols-3 gap-2"><Stat label="MAP, mmHg" value={Math.round(r.map)} tone={low ? C.red : C.green} /><Stat label="Flow, L/min" value={r.co.toFixed(1)} tone={lowFlow ? C.red : C.green} /><Stat label="Neck vein pressure" value={`${Math.round(r.cvp)}`} tone={r.cvp > 12 ? C.amber : undefined} /></div>
        </div>
        <div className="space-y-2.5">
          <Slider label="Blood volume" value={Math.round(v.vol * 100)} min={20} max={150} unit="%" onChange={(x) => set({ vol: x / 100 })} />
          <Slider label="Squeeze" value={Math.round(v.squeeze * 100)} min={10} max={150} unit="%" onChange={(x) => set({ squeeze: x / 100 })} />
          <Slider label="Heart rate" value={v.hr} min={30} max={250} unit=" /min" onChange={(hr) => set({ hr })} />
          <Slider label="Resistance" value={v.svr} min={300} max={2400} step={20} unit=" dyn·s·cm⁻⁵" onChange={(svr) => set({ svr })} />
          <Slider label="Blockage before the pump" value={Math.round(v.block * 100)} min={0} max={90} unit="%" onChange={(x) => set({ block: x / 100 })} />
        </div>
      </div>
      <p className="my-3 text-sm text-muted-foreground">{LABS[name].say}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="soft" onClick={() => treat('Fluid', { vol: clamp(v.vol + 0.15, 0.2, 1.5) })}>Fluid bolus</Button><Button variant="soft" onClick={() => treat('Norepinephrine', { svr: clamp(Math.round((v.svr * 1.3) / 20) * 20, 300, 2400), squeeze: clamp(v.squeeze * 1.05, 0.1, 1.5) })}>Norepinephrine</Button><Button variant="soft" onClick={() => treat('Inotrope', { squeeze: clamp(v.squeeze * 1.35, 0.1, 1.5), svr: clamp(Math.round((v.svr * 0.92) / 20) * 20, 300, 2400) })}>Inotrope</Button><Button variant="soft" onClick={() => treat('Rhythm fixed', { hr: 95 })}>Fix the rhythm</Button><Button variant="soft" onClick={() => treat('Block released', { block: 0 })}>Release the block</Button>
      </div>
      {hist.length > 0 && <ul className="mt-2 flex flex-wrap gap-1.5 text-xs">{hist.map((h, i) => <li key={i} className="rounded-lg bg-muted px-2 py-1 tabular-nums">{h.what}: MAP {h.from} → {h.to}</li>)}</ul>}
      <div className="mt-3"><Verdict tone={low ? 'stop' : lowFlow ? 'warn' : 'ok'} title={low ? 'Pressure too low for brain, heart and kidney' : lowFlow ? 'Pressure looks fine, flow does not: this is shock too' : 'Pressure and flow are both there'}>{v.block > 0.3 ? 'With a blockage only its release changes much. ' : ''}{v.squeeze < 0.5 && v.svr > 1500 ? 'Tightening the pipes further raises the number and can cut the flow. ' : ''}{v.hr > 180 ? 'Above about 150 to 180 per minute in an adult the pump has no time to fill. ' : ''}MAP = flow × resistance / 80 + venous pressure = {r.co.toFixed(1)} × {v.svr} / 80 + {Math.round(r.cvp)}. Teaching model, adult size.</Verdict></div>
    </Frame>
  );
}

/* ═════════════ pressor-drip ═════════════ */
interface Drug { id: string; n: string; per: 'mcg/kg/min' | 'mcg/min' | 'units/min'; lo: number; hi: number; step: number; start: number; bags: { l: string; c: number }[]; child: boolean; job: string; src: string }
const DRUGS: Drug[] = [
  { id: 'ne', n: 'Norepinephrine', per: 'mcg/kg/min', lo: 0.01, hi: 1, step: 0.01, start: 0.1, bags: [{ l: '4 mg / 250 mL', c: 16 }, { l: '8 mg / 250 mL', c: 32 }, { l: '16 mg / 250 mL', c: 64 }], child: true, job: 'First choice in septic and most other shock. The label starts adults at 8 to 12 mcg/min.', src: 'FDA label (bags); children: hospital card, start 0.05' },
  { id: 'epi', n: 'Epinephrine', per: 'mcg/kg/min', lo: 0.01, hi: 2, step: 0.01, start: 0.05, bags: [{ l: '1 mg / 250 mL', c: 4 }, { l: '4 mg / 250 mL', c: 16 }], child: true, job: 'Refractory anaphylaxis (0.05 to 0.1), septic shock with a weak heart. Label range in septic shock 0.05 to 2.', src: 'FDA label; MSD Manual (1 mg in 250 mL)' },
  { id: 'vaso', n: 'Vasopressin', per: 'units/min', lo: 0.01, hi: 0.07, step: 0.01, start: 0.03, bags: [{ l: '20 units / 100 mL', c: 0.2 }, { l: '40 units / 100 mL', c: 0.4 }], child: false, job: 'Added to norepinephrine in septic shock. Fixed dose, not by weight. Label 0.01 to 0.07.', src: 'FDA label' },
  { id: 'phe', n: 'Phenylephrine', per: 'mcg/kg/min', lo: 0.5, hi: 6, step: 0.1, start: 0.5, bags: [{ l: '40 mg / 250 mL', c: 160 }, { l: '20 mg / 250 mL', c: 80 }], child: false, job: 'Tightens vessels only. The heart may slow and output may fall.', src: 'FDA label' },
  { id: 'dob', n: 'Dobutamine', per: 'mcg/kg/min', lo: 2, hi: 20, step: 0.5, start: 5, bags: [{ l: '500 mg / 250 mL', c: 2000 }, { l: '250 mg / 250 mL', c: 1000 }], child: false, job: 'Squeeze for a weak heart. Can drop the pressure: have norepinephrine running.', src: 'StatPearls' },
];
function PressorDrip() {
  const [id, setId] = useState('ne'); const d = DRUGS.find((x) => x.id === id) ?? DRUGS[0]; const [kg, setKg] = useState(70); const [dose, setDose] = useState(0.1); const [b, setB] = useState(0);
  const bag = d.bags[Math.min(b, d.bags.length - 1)]; const D = clamp(dose, d.lo, d.hi); const weight = d.per === 'mcg/kg/min'; const rate = dripRate(D, weight ? kg : 1, bag.c); const total = weight ? D * kg : D; const unit = d.per === 'units/min' ? 'units' : 'mcg';
  const pick = (x: Drug) => { setId(x.id); setDose(x.start); setB(0); }; const digits = d.step < 0.1 ? 2 : 1; const child = kg < 40; const slow = rate < 1;
  const c = useClock({ rate: 1 }); const every = clamp(60 / Math.max(rate / 3, 0.5), 0.25, 8); const drop = c.running ? (c.t % every) / every : 0.35;
  return (
    <Frame id="pressor-drip" title="From dose to pump rate" sub="Drug, weight, bag. The arithmetic is written out, so you can check a pump at the bedside." src={['rs-norepi', 'rs-epilbl', 'rs-vaso', 'rs-phenyl', 'rs-pressors', 'rs-ccmc', 'rs-msdana', 'rs-ssc']}>
      <div className="mb-3 flex flex-wrap gap-2">{DRUGS.map((x) => <Opt key={x.id} pressed={x.id === id} onClick={() => pick(x)}>{x.n}</Opt>)}</div>
      <div className="grid gap-4 md:grid-cols-[1fr_1.1fr]">
        <div className="min-w-0 space-y-3">
          <Slider label="Weight" value={kg} min={3} max={160} unit=" kg" onChange={setKg} hint={weight ? undefined : 'Not used: this drug has a fixed dose'} />
          <Slider label="Dose" value={round(D, digits)} min={d.lo} max={d.hi} step={d.step} unit={` ${d.per}`} onChange={setDose} />
          <Segmented label="Bag" value={String(Math.min(b, d.bags.length - 1))} onChange={(x) => setB(Number(x))} options={d.bags.map((x, i) => ({ v: String(i), l: x.l }))} />
          <div className="flex flex-wrap gap-2"><Button variant="soft" onClick={() => { setId('ne'); setKg(80); setDose(0.1); setB(0); }}>Adult, sepsis</Button><Button variant="soft" onClick={() => { setId('epi'); setKg(14); setDose(0.05); setB(1); }}>Child, 14 kg</Button><Button variant="soft" onClick={() => { setId('epi'); setKg(60); setDose(0.1); setB(0); }}>Anaphylaxis</Button></div>
        </div>
        <div className="min-w-0">
          <svg viewBox="0 0 340 190" className="h-auto w-full" role="img" aria-label="Bag, drip chamber, pump and arm vein">
            <title>Bag, drip chamber, pump and arm vein</title>
            <path d="M24,14 H92 Q98,14 98,22 V88 Q98,104 70,108 H46 Q18,104 18,88 V22 Q18,14 24,14Z" fill="hsl(200 60% 60% / .25)" stroke="currentColor" strokeWidth={1.6} /><text x={58} y={44} fontSize={11} fontWeight={600} textAnchor="middle" fill="currentColor">{d.n.length > 11 ? `${d.n.slice(0, 9)}.` : d.n}</text><text x={58} y={62} fontSize={10} textAnchor="middle" fill="currentColor">{bag.l.split(' / ')[0]}</text><text x={58} y={76} fontSize={10} textAnchor="middle" fill="currentColor">in {bag.l.split(' / ')[1]}</text>
            <rect x={48} y={108} width={20} height={30} rx={4} fill="none" stroke="currentColor" /><circle cx={58} cy={112 + drop * 20} r={2.6} fill={C.blue} /><path d="M58,138 V166 Q58,176 70,176 H120" fill="none" stroke={C.blue} strokeWidth={3} />
            <rect x={120} y={112} width={104} height={70} rx={9} fill="#0f172a" stroke="#475569" /><text x={172} y={130} fontSize={10} textAnchor="middle" fill="#94a3b8">pump, mL/h</text><text x={172} y={160} fontSize={24} fontWeight={700} textAnchor="middle" fill={slow ? '#fbbf24' : '#4ade80'}>{rate >= 100 ? Math.round(rate) : rate.toFixed(1)}</text>
            <path d="M224,150 H262" stroke={C.blue} strokeWidth={3} /><path d="M236,60 Q262,80 262,120 V188 H328 V112 Q328,70 296,40Z" fill="hsl(24 45% 55% / .35)" stroke="hsl(24 40% 40%)" /><path d="M296,60 Q290,110 294,186" fill="none" stroke="hsl(215 55% 45%)" strokeWidth={4} /><path d="M262,150 L290,140" stroke="currentColor" strokeWidth={2} /><text x={284} y={26} fontSize={10} textAnchor="middle" fill="currentColor">vein at or above</text><text x={284} y={37} fontSize={10} textAnchor="middle" fill="currentColor">the elbow crease</text>
          </svg>
          <Clock c={c} label="Run the drip" />
        </div>
      </div>
      <div className="mt-3 rounded-xl border p-3 text-sm tabular-nums" aria-live="polite">
        <div>1. Dose per minute: {weight ? `${round(D, digits)} × ${kg} kg = ` : ''}<b>{round(total, 2)} {unit}/min</b></div>
        <div>2. Per hour: {round(total, 2)} × 60 = {round(total * 60, 1)} {unit}/h</div>
        <div>3. Bag: {bag.l} = {bag.c} {unit}/mL</div>
        <div>4. Rate: {round(total * 60, 1)} ÷ {bag.c} = <b>{rate >= 100 ? Math.round(rate) : rate.toFixed(1)} mL/h</b></div>
      </div>
      <div className="mt-3 space-y-2"><p className="text-sm">{d.job} <span className="text-muted-foreground">Source: {d.src}.</span></p>
        <Verdict tone={child && !d.child ? 'warn' : slow || rate > 150 ? 'warn' : 'info'} title={child && !d.child ? 'The dose here is an adult dose' : slow ? 'Under 1 mL/h: a pump delivers this in jerks' : rate > 150 ? 'A lot of fluid: use a stronger bag' : 'Before you press start'}>{child && !d.child ? 'No child dose was checked for this drug here. Epinephrine and norepinephrine are the two to reach for in children. ' : slow ? 'Use a weaker mix or a carrier line. ' : rate > 150 ? 'Double strength halves the rate. ' : ''}{child ? 'Small children get syringe pumps with your hospital\'s standard mix: put its strength in the formula. ' : ''}Mixes differ between hospitals, so read the bag. Free-flowing cannula, not in the hand or foot. Check the site often, and know where the phentolamine is.</Verdict></div>
    </Frame>
  );
}

/* ═════════════ oxygen-devices ═════════════ */
const DEV: { id: Device; n: string; lo: number; hi: number; def: number; sets?: number[]; pub: string }[] = [
  { id: 'nasal', n: 'Nasal cannula', lo: 1, hi: 6, def: 4, pub: '24 to 44%' }, { id: 'simple', n: 'Simple mask', lo: 1, hi: 10, def: 8, pub: '35 to 55%' }, { id: 'venturi', n: 'Venturi mask', lo: 2, hi: 15, def: 4, sets: [0.24, 0.28, 0.35, 0.4, 0.5], pub: '24 to 50%, fixed by the jet' },
  { id: 'reservoir', n: 'Reservoir mask', lo: 5, hi: 15, def: 15, pub: '60 to 90%' }, { id: 'hfnc', n: 'High flow', lo: 10, hi: 60, def: 50, sets: [0.3, 0.4, 0.6, 0.8, 1], pub: '21 to 100%' },
];
function OxygenDevices() {
  const [id, setId] = useState<Device>('nasal'); const [flow, setFlow] = useState(4); const [set, setSet] = useState(0.28); const [eff, setEff] = useState(2);
  const d = DEV.find((x) => x.id === id) ?? DEV[0]; const f = clamp(flow, d.lo, d.hi); const F = d.sets ? (d.sets.includes(set) ? set : d.sets[1]) : 0.21; const r = delivered(id, f, F, eff); const e = EFFORT[eff];
  const pick = (x: Device) => { const n = DEV.find((q) => q.id === x) ?? DEV[0]; setId(x); setFlow(n.def); if (n.sets) setSet(n.sets[1]); };
  const pct = Math.round(r.fio2 * 100); const supply = Math.min(r.supply, r.peak);
  const curve = Array.from({ length: 61 }, (_, i) => [i / 60, r.peak * Math.sin((i / 60) * Math.PI)] as [number, number]);
  const rebreathe = id === 'simple' && f < 5; const flat = id === 'reservoir' && f < r.mv;
  return (
    <Frame id="oxygen-devices" title="What reaches the lungs" sub="One breath in, drawn as flow. Blue comes from the device. Gray is room air pulled in to fill the rest." src={['rs-ucsf', 'rs-bts', 'rs-nc', 'rs-qld']}>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-5">{DEV.map((x) => <Opt key={x.id} pressed={x.id === id} onClick={() => pick(x.id)}>{x.n}</Opt>)}</div>
      <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
        <Plot h={230} x={[0, 1]} y={[0, 75]} yTicks={[0, 15, 30, 45, 60, 75]} xLabel="one breath in" yLabel="flow, L/min" title={`Flow of one breath and supply from the ${d.n.toLowerCase()}`}>
          {(sx, sy) => <>
            <path d={`${pathOf(curve, sx, sy)} Z`} fill="hsl(215 12% 60% / .45)" stroke="none" />
            <path d={`${pathOf(curve.map(([a, b]) => [a, Math.min(b, supply)] as [number, number]), sx, sy)} Z`} fill="hsl(205 85% 52% / .6)" stroke="none" />
            <path d={pathOf(curve, sx, sy)} fill="none" stroke="currentColor" strokeWidth={2} />
            <line x1={sx(0)} x2={sx(1)} y1={sy(Math.min(r.supply, 74))} y2={sy(Math.min(r.supply, 74))} stroke={C.blue} strokeWidth={2} strokeDasharray="5 3" />
            <text x={sx(0.5)} y={sy(supply / 2) + 4} fontSize={11} textAnchor="middle" fill="#fff" fontWeight={600}>{supply > 8 ? 'from the device' : ''}</text>
            {r.air > 9 && <text x={sx(0.5)} y={sy(supply + r.air * 0.45) + 4} fontSize={11} textAnchor="middle" fill="currentColor" fontWeight={600}>room air</text>}
            <text x={sx(1) - 2} y={sy(Math.min(r.supply, 74)) + (r.supply > 66 ? 12 : -5)} fontSize={10} textAnchor="end" fill={C.blue}>supply {Math.round(r.supply)} L/min</text>
          </>}
        </Plot>
        <div className="space-y-3">
          <Segmented label="Breathing" value={String(eff)} onChange={(x) => setEff(Number(x))} options={EFFORT.map((x, i) => ({ v: String(i), l: x.name }))} />
          <Slider label={id === 'hfnc' ? 'Total flow' : 'Oxygen flow'} value={f} min={d.lo} max={d.hi} unit=" L/min" onChange={setFlow} />
          {d.sets && <Segmented label={id === 'venturi' ? 'Jet' : 'Dial'} value={String(F)} onChange={(x) => setSet(Number(x))} options={d.sets.map((x) => ({ v: String(x), l: `${Math.round(x * 100)}%` }))} />}
          <div className="grid grid-cols-2 gap-2"><Stat label="Delivered, model" value={`${pct}%`} tone={C.blue} /><Stat label="Published range" value={<span className="text-base">{d.pub}</span>} /></div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={rebreathe || flat ? 'stop' : r.air > r.peak * 0.4 ? 'warn' : 'ok'} title={rebreathe ? 'Too little flow for a mask: exhaled CO2 stays inside' : flat ? 'The bag collapses between breaths' : `${e.name}: peak ${e.peak} L/min, rate ${e.rr}`}>{rebreathe ? 'Use at least 5 L/min, or a cannula. ' : flat ? 'Turn the flow up until the bag stays at least partly full. ' : ''}{id === 'venturi' ? `At ${Math.round(F * 100)}% each liter of oxygen drags in ${airPerO2(F).toFixed(1)} L of air, so ${f} L/min becomes ${Math.round(r.supply)} L/min in total. Above 30 breaths a minute raise the flow by up to half; the percentage does not change.` : id === 'hfnc' ? 'High flow feeds most of the breath, so the dial is close to the truth. In a child up to 15 kg start at 2 L/kg/min.' : id === 'nasal' ? 'The flow is fixed. When the patient breathes harder, the same oxygen is thinned with more room air.' : 'The faster and deeper the breath, the more room air slips in around the edge.'}</Verdict></div>
    </Frame>
  );
}

/* ═════════════ support-ladder ═════════════ */
interface LC extends LadderCase { who: string; kg: number; story: string; best: Support[]; target: [number, number]; roxOk: boolean; normalRr: number; words: string; fail: string }
const st = (rr: number, spo2: number, co2: number, work: number, fio2: number): LadderState => ({ rr, spo2, co2, work, fio2 });
const LADDER: LC[] = [
  { id: 'pna', who: 'Adult, pneumonia', kg: 74, story: '52-year-old, three days of fever, full sentences are gone. Chest film white on both sides.', start: st(36, 84, 31, 72, 0.21), goal: { nasal: st(38, 86, 31, 78, 0.36), reservoir: st(35, 92, 32, 72, 0.7), hfnc: st(26, 95, 35, 48, 0.6), cpap: st(28, 95, 35, 56, 0.6), bilevel: st(29, 94, 34, 58, 0.6) }, tau: 14, tires: 1.1, best: ['hfnc'], target: [92, 98], roxOk: true, normalRr: 24, words: 'Low oxygen, low CO2: an oxygen problem. High flow feeds the big breaths and is the usual first step.', fail: 'This lung is too sick for support by mask or prongs.' },
  { id: 'copd', who: 'Adult, COPD', kg: 66, story: '70-year-old smoker with a cold. Purses lips, a little sleepy. Gas: pH 7.27, PaCO2 72.', start: st(30, 82, 72, 74, 0.21), goal: { nasal: st(29, 90, 80, 74, 0.28), reservoir: st(22, 99, 100, 70, 0.75), hfnc: st(27, 92, 73, 63, 0.35), cpap: st(27, 91, 72, 62, 0.35), bilevel: st(20, 91, 54, 40, 0.3) }, tau: 18, tires: 1, best: ['bilevel'], target: [88, 92], roxOk: false, normalRr: 24, words: 'CO2 is high and the pH is low: a pump problem. Bilevel moves air; the target is 88 to 92%.', fail: 'CO2 climbs in spite of bilevel support, and he will not wake.' },
  { id: 'edema', who: 'Adult, wet lungs', kg: 82, story: '77-year-old woke up drowning. Pink foam, BP 190/110, crackles to the top.', start: st(38, 81, 42, 80, 0.21), goal: { nasal: st(39, 84, 44, 84, 0.36), reservoir: st(36, 90, 44, 78, 0.7), hfnc: st(30, 93, 41, 62, 0.6), cpap: st(22, 96, 39, 38, 0.5), bilevel: st(22, 96, 38, 38, 0.5) }, tau: 9, tires: 1.5, best: ['cpap', 'bilevel'], target: [92, 98], roxOk: false, normalRr: 24, words: 'Pressure pushes water back and unloads the heart. CPAP or bilevel both work, beside nitrates.', fail: 'The heart is failing outright; mask pressure is not enough.' },
  { id: 'bronch', who: 'Infant, bronchiolitis', kg: 6, story: '4-month-old, day 3 of a cold. Head bobs, ribs pull in, feeds half.', start: st(68, 87, 46, 74, 0.21), goal: { nasal: st(64, 92, 47, 68, 0.3), reservoir: st(65, 94, 48, 70, 0.6), hfnc: st(48, 96, 42, 44, 0.35), cpap: st(46, 96, 41, 40, 0.35), bilevel: st(47, 96, 41, 42, 0.35) }, tau: 16, tires: 1.2, best: ['hfnc', 'cpap'], target: [92, 98], roxOk: false, normalRr: 50, words: `Start at 2 L/kg/min: ${childFlow(6)} L/min for 6 kg. A cannula first is fair when the baby works less hard.`, fail: 'Pauses and a rising oxygen need: exhaustion.' },
];
const SUPS: { id: Support; l: string }[] = [{ id: 'nasal', l: 'Cannula' }, { id: 'reservoir', l: 'Reservoir mask' }, { id: 'hfnc', l: 'High flow' }, { id: 'cpap', l: 'CPAP' }, { id: 'bilevel', l: 'Bilevel' }];
type LRow = LadderState & { fatigue: number; t: number; sup: Support | null };
function SupportLadder() {
  const [seed, setSeed] = useState(2); const [k, setK] = useState(0); const cs = LADDER[k]; const hard = rand(seed * 17 + k)() < 0.45;
  const first = (i: number): LRow => ({ ...LADDER[i].start, fatigue: 12, t: 0, sup: null });
  const [rows, setRows] = useState<LRow[]>(() => [first(0)]); const [sup, setSup] = useState<Support | null>(null); const [end, setEnd] = useState<string | null>(null);
  const c = useClock({ rate: 4, max: 180 }); const { setRunning } = c; const s = rows[rows.length - 1]; const minute = Math.floor(c.t);
  useEffect(() => {
    if (!sup) return;
    setRows((rs) => {
      let out = rs; let cur = rs[rs.length - 1];
      const g = cs.goal; const worse = (x: LadderState): LadderState => ({ ...x, work: Math.min(98, x.work + 28), spo2: x.spo2 - 5, rr: x.rr * 1.12, co2: x.co2 + 6, fio2: Math.min(1, x.fio2 + 0.25) });
      const used: LadderCase = hard ? { ...cs, goal: { nasal: worse(g.nasal), reservoir: worse(g.reservoir), hfnc: worse(g.hfnc), cpap: worse(g.cpap), bilevel: worse(g.bilevel) } } : cs;
      while (cur.t < minute) { cur = { ...ladderStep(cur, used, sup), t: cur.t + 1, sup }; out = [...out, cur]; }
      return out;
    });
  }, [minute, sup, cs, hard]);
  const arrest = s.fatigue >= 97; useEffect(() => { if (arrest) { setRunning(false); setEnd((e) => e ?? 'arrest'); } }, [arrest, setRunning]);
  const start = (i: number, sd = seed) => { setK(i); setSeed(sd); setRows([first(i)]); setSup(null); setEnd(null); c.reset(); };
  const choose = (x: Support) => { if (end) return; setSup(x); if (!c.running) c.setRunning(true); };
  const call = () => { if (end) return; setRunning(false); setEnd('call'); };
  const settle = () => { if (end) return; setRunning(false); setEnd('settle'); };
  const rx = rox(s.spo2, s.fio2, s.rr); const hours = s.t / 60; const showRox = cs.roxOk && sup === 'hfnc'; const tiring = s.fatigue > 50; const child = cs.id === 'bronch';
  const switches = rows.reduce<{ t: number; sup: Support }[]>((a, r) => (r.sup && (!a.length || a[a.length - 1].sup !== r.sup) ? [...a, { t: r.t, sup: r.sup }] : a), []);
  const tMax = Math.max(60, s.t); const step = tMax > 120 ? 40 : 20;
  const good = sup !== null && cs.best.includes(sup); const settled = s.work < 60 && s.spo2 >= cs.target[0] && s.fatigue < 50;
  const res = !end ? null : end === 'arrest' ? { tone: 'stop' as const, t: 'He stopped breathing before help came', b: 'The rate fell while the CO2 rose. Call the airway team at the first sign of tiring. Now: mask ventilation, see Intubation.' }
    : end === 'call' ? (hard || tiring ? { tone: 'ok' as const, t: `Right call at ${s.t} min`, b: `${cs.fail} Keep the best support running while the team prepares.` } : { tone: 'warn' as const, t: `Called at ${s.t} min; this patient still had room`, b: good ? 'An early call harms nobody, but the numbers were moving the right way. Warn the team and look again in 15 minutes.' : `Try the right step first. ${cs.words}` })
    : settled && !hard ? { tone: 'ok' as const, t: `Settled at ${s.t} min`, b: cs.words } : { tone: 'stop' as const, t: 'Not settled', b: `${hard ? cs.fail : cs.words} Work of breathing ${Math.round(s.work)}%, SpO2 ${Math.round(s.spo2)}%.` };
  return (
    <Frame id="support-ladder" title="Climb the ladder, or call" sub="Choose support, let time pass, read the trend. Some patients settle. Some fail on the best choice, and you must see it." src={['rs-rox', 'rs-florali', 'rs-soho', 'rs-btsniv', 'rs-qld', 'rs-paris', 'rs-bts']}>
      <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4">{LADDER.map((x, i) => <Opt key={x.id} pressed={i === k} onClick={() => start(i, seed + 1)}>{x.who}</Opt>)}</div>
      <div className="mb-3 rounded-xl border p-3 text-sm">{cs.story} <span className="text-muted-foreground">Target SpO2 {cs.target[0]} to {cs.target[1]}%.</span></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Monitor v={{ hr: Math.round((child ? 150 : 98) + s.work * 0.25), sbp: child ? 88 : 132, dbp: child ? 48 : 78, spo2: Math.round(s.spo2), rr: Math.round(s.rr), etco2: Math.round(s.co2) }} alarm={{ spo2: s.spo2 < cs.target[0], rr: s.rr > cs.normalRr * 1.2, etco2: s.co2 > 50 }} seed={k + 1} />
          <div className="rounded-xl bg-muted/60 p-2 text-sm"><b>You see:</b> {s.fatigue > 75 ? 'eyes half shut, belly and chest out of step, nods instead of answers.' : tiring ? (child ? 'pauses, no more crying, head drops with each breath.' : 'single words, sweat, shoulders lifting less than before.') : s.work > 60 ? 'pulling with neck and ribs, awake and worried.' : 'breathing easier, looks around.'}</div>
          <div className="grid grid-cols-3 gap-2"><Stat label="Time" value={`${s.t} min`} /><Stat label="FiO2" value={`${Math.round(s.fio2 * 100)}%`} /><Stat label="ROX" value={showRox ? rx.toFixed(1) : 'n/a'} tone={showRox ? (rx < roxCut(hours) ? C.red : rx >= 4.88 ? C.green : C.amber) : undefined} /></div>
        </div>
        <div className="min-w-0">
          <Plot h={250} x={[0, tMax]} y={[0, 110]} xTicks={Array.from({ length: Math.floor(tMax / step) + 1 }, (_, i) => i * step)} yTicks={[0, 25, 50, 75, 100]} xLabel="minutes" title="Trend of saturation, rate and carbon dioxide">
            {(sx, sy) => <>
              <rect x={sx(0)} y={sy(cs.target[1])} width={sx(tMax) - sx(0)} height={sy(cs.target[0]) - sy(cs.target[1])} fill={C.blue} opacity={0.14} />
              {switches.map((w) => <g key={`${w.t}${w.sup}`}><line x1={sx(w.t)} x2={sx(w.t)} y1={sy(110)} y2={sy(0)} stroke="currentColor" opacity={0.35} strokeDasharray="3 3" /><text x={clamp(sx(w.t) + 3, 0, 270)} y={sy(4)} fontSize={10} fill="currentColor">{SUPS.find((u) => u.id === w.sup)?.l}</text></g>)}
              <path d={pathOf(rows.map((r) => [r.t, r.spo2]), sx, sy)} fill="none" stroke={C.blue} strokeWidth={2.4} /><path d={pathOf(rows.map((r) => [r.t, r.rr]), sx, sy)} fill="none" stroke={C.amber} strokeWidth={2.4} /><path d={pathOf(rows.map((r) => [r.t, r.co2]), sx, sy)} fill="none" stroke={C.violet} strokeWidth={2.4} strokeDasharray="6 3" />
              {([[s.spo2, C.blue], [s.rr, C.amber], [s.co2, C.violet]] as const).map(([y, col]) => <circle key={col} cx={sx(s.t)} cy={sy(y)} r={4} fill={col} />)}
            </>}
          </Plot>
          <div className="flex flex-wrap gap-3 text-xs"><span style={{ color: C.blue }}>━ SpO2 %</span><span style={{ color: C.amber }}>━ rate /min</span><span style={{ color: C.violet }}>╍ PaCO2 mmHg</span></div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">{SUPS.map((x) => <Opt key={x.id} pressed={sup === x.id} disabled={!!end} onClick={() => choose(x.id)}>{x.l}</Opt>)}</div>
      <div className="mt-2 flex flex-wrap gap-2"><Clock c={c} label={sup ? 'Let time pass' : 'Pick support first'} max={!sup || !!end || c.t >= 180} /><Button variant="outline" disabled={!sup || !!end} onClick={() => c.setT(Math.min(180, c.t + 15))}>+15 min</Button><Button variant="outline" onClick={settle} disabled={!sup || !!end}>Settled: move on</Button><Button onClick={call} disabled={!!end}>Call the airway team</Button><Button variant="ghost" onClick={() => start(k, seed + 1)}><RotateCcw className="h-4 w-4" /> New run</Button></div>
      {res && <div className="fade-in mt-3"><Verdict tone={res.tone} title={res.t}>{res.b}</Verdict></div>}
      {showRox && !end && <p className="mt-2 text-xs text-muted-foreground">ROX = ({Math.round(s.spo2)} / {s.fio2.toFixed(2)}) / {Math.round(s.rr)}. The cut-offs belong to 2, 6 and 12 hours in adults with pneumonia; before that, read the trend. The course is a teaching model.</p>}
    </Frame>
  );
}

/* ═════════════ bvm-lab ═════════════ */
const BVM_SET: { n: string; v: { who: Who; angle: number; mlkg: number; time: number; rate: number; hands: 1 | 2; oral: boolean } }[] = [
  { n: 'Infant, flat on the bed', v: { who: 'infant', angle: -20, mlkg: 8, time: 1, rate: 25, hands: 1, oral: false } }, { n: 'Infant, head too far back', v: { who: 'infant', angle: 42, mlkg: 8, time: 1, rate: 25, hands: 2, oral: false } },
  { n: 'Adult, panic squeeze', v: { who: 'adult', angle: 30, mlkg: 13, time: 0.4, rate: 32, hands: 1, oral: true } }, { n: 'Adult, done well', v: { who: 'adult', angle: 30, mlkg: 7, time: 1, rate: 10, hands: 2, oral: true } },
];
function BvmLab() {
  const [v, setV] = useState(BVM_SET[0].v); const set = (p: Partial<typeof v>) => setV({ ...v, ...p }); const r = bagMask(v); const b = BVM[v.who]; const c = useClock({ rate: 1 });
  const cyc = 60 / v.rate; const p = c.running ? (c.t % cyc) : v.time; const swell = p < v.time ? Math.sin((p / v.time) * (Math.PI / 2)) : Math.exp(-(p - v.time) * 3); const lung = clamp(r.lung / 7, 0, 1.4) * swell;
  const big = v.who === 'infant' ? 1.28 : v.who === 'child' ? 1.1 : 1; const wide = 2 + 9 * r.open; const hx = 96, hy = 92;
  const say: string[] = [];
  if (r.off > 6) say.push(v.angle < b.angle[0] ? (v.who === 'adult' ? 'The neck is not extended: the tongue closes the airway. Bring the ear level with the breastbone.' : 'The big back of the head bends the neck. Put padding behind the shoulders.') : 'Too far back: the airway is stretched and narrowed.');
  if (v.hands === 1) say.push('One hand leaks. Use two hands and let someone else squeeze.'); if (v.time < 0.8) say.push('Too fast a squeeze: spread it over 1 second.'); if (v.mlkg > 9) say.push('Too big a breath. Stop when the chest starts to rise.'); if (v.mlkg < 5) say.push('Small breath: watch whether the chest rises at all.');
  if (v.rate > b.rate[1] * 1.25) say.push(`Too many breaths: ${b.rate[0] === b.rate[1] ? b.rate[0] : `${b.rate[0]} to ${b.rate[1]}`} per minute here.`); if (v.rate < b.rate[0] * 0.8) say.push(`Too few breaths: ${b.rate[0] === b.rate[1] ? b.rate[0] : `${b.rate[0]} to ${b.rate[1]}`} per minute here.`);
  const cap = Array.from({ length: 200 }, (_, i) => { const x = (i / 199) * 12; const q = (x % cyc); const ex = v.time + 0.15; const h = r.lung < 1.2 ? 0 : (r.co2 / 80) * 46; const y = q < ex ? 0 : q < ex + 0.25 ? h * ((q - ex) / 0.25) : h; return `${i ? 'L' : 'M'}${(i / 199) * 320},${(56 - y).toFixed(1)}`; }).join('');
  return (
    <Frame id="bvm-lab" title="The mask, the neck and the squeeze" sub="Side view. Set the head, the hands and the breath. Air goes to the chest or to the stomach." src={['rs-bvm', 'rs-bls', 'rs-pbls']}>
      <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4">{BVM_SET.map((s) => <Opt key={s.n} pressed={JSON.stringify(s.v) === JSON.stringify(v)} onClick={() => setV(s.v)}>{s.n}</Opt>)}</div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 340 210" className="h-auto w-full" role="img" aria-label="Side view of head, airway, chest and stomach">
            <title>Side view of head, airway, chest and stomach</title>
            <rect x={0} y={172} width={340} height={8} rx={3} fill="currentColor" opacity={0.25} />
            {v.who !== 'adult' && v.angle >= b.angle[0] && <rect x={132} y={160} width={58} height={13} rx={5} fill={C.green} opacity={0.7} />}{v.who === 'adult' && v.angle >= b.angle[0] && <rect x={48} y={146} width={62} height={27} rx={6} fill={C.green} opacity={0.6} />}
            <path d={`M128,${112 - lung * 6} Q190,${84 - lung * 26} 252,${104 - lung * 8} Q300,${106 - r.stomach * 26} 336,112 V168 H128Z`} fill="hsl(24 45% 60% / .28)" stroke="hsl(24 35% 45%)" strokeWidth={1.8} />
            <ellipse cx={188} cy={128 - lung * 5} rx={36 + lung * 5} ry={15 + lung * 15} fill="hsl(205 80% 60% / .55)" stroke={C.blue} /><text x={188} y={131} fontSize={10} textAnchor="middle" fill="currentColor">lung</text>
            <ellipse cx={282} cy={140 - r.stomach * 6} rx={18 + r.stomach * 20} ry={10 + r.stomach * 18} fill={r.stomach > 0.15 ? 'hsl(36 90% 55% / .6)' : 'hsl(36 40% 60% / .35)'} stroke={C.amber} /><text x={282} y={165} fontSize={10} textAnchor="middle" fill="currentColor">stomach</text>
            <path d={`M118,${116} Q136,120 154,124`} fill="none" stroke={C.blue} strokeWidth={wide} strokeLinecap="round" opacity={0.7} /><path d="M118,128 Q190,166 264,148" fill="none" stroke={C.amber} strokeWidth={2 + r.stomach * 7} strokeLinecap="round" opacity={0.7} />
            <g transform={`rotate(${-(v.angle - (v.who === 'adult' ? 30 : v.who === 'child' ? 16 : 5)) * 0.8} ${hx + 18} ${hy + 30})`}>
              <ellipse cx={hx - 14 * big} cy={hy + 12} rx={36 * big} ry={33 * big} fill="hsl(24 45% 60%)" opacity={0.55} stroke="hsl(24 35% 40%)" />
              <path d={`M${hx - 8},${hy - 24 * big} l10,-11 l10,14 Z`} fill="hsl(24 45% 60%)" stroke="hsl(24 35% 40%)" />
              <path d={`M${hx + 6},${hy - 30} L${hx + 40},${hy - 4} L${hx + 24},${hy + 12} L${hx - 10},${hy - 18}Z`} fill="hsl(190 60% 70% / .8)" stroke="hsl(190 60% 35%)" strokeWidth={1.5} /><path d={`M${hx + 24},${hy - 18} L${hx + 38},${hy - 38}`} stroke="hsl(190 60% 35%)" strokeWidth={7} strokeLinecap="round" />
              <path d={`M${hx + 14},${hy - 2} Q${hx + 14},${hy + 18} ${hx + 24},${hy + 26}`} fill="none" stroke={C.blue} strokeWidth={wide} strokeLinecap="round" opacity={0.7} />
              {v.hands === 2 && <path d={`M${hx - 2},${hy - 28} L${hx + 30},${hy + 14}`} stroke="hsl(24 40% 35%)" strokeWidth={6} strokeLinecap="round" opacity={0.75} />}
            </g>
            {v.hands === 1 && <text x={170} y={62} fontSize={10} fill={C.red}>leak at the mask edge</text>}
            <text x={6} y={198} fontSize={10} fill="currentColor" className="text-muted-foreground">airway open {Math.round(r.open * 100)}%</text><text x={334} y={198} fontSize={10} textAnchor="end" fill="currentColor" className="text-muted-foreground">green: padding</text>
          </svg>
          <svg viewBox="0 0 320 64" className="h-auto w-full rounded-lg bg-slate-950" role="img" aria-label="Carbon dioxide trace"><title>Carbon dioxide trace</title><path d={cap} fill="none" stroke="#e2e8f0" strokeWidth={1.8} /><text x={314} y={12} fontSize={10} textAnchor="end" fill="#e2e8f0">{r.lung < 1.2 ? 'no CO2 trace' : `CO2 ${Math.round(r.co2)} mmHg`}</text></svg>
          <div className="mt-2"><Clock c={c} label="Breathe" /></div>
        </div>
        <div className="space-y-3">
          <Segmented label="Patient" value={v.who} onChange={(who) => set({ who, rate: BVM[who].rate[0] })} options={[{ v: 'infant', l: 'Infant 6 kg' }, { v: 'child', l: 'Child 20 kg' }, { v: 'adult', l: 'Adult 70 kg' }]} />
          <Slider label="Head tilt" value={v.angle} min={-30} max={60} unit="°" onChange={(angle) => set({ angle })} hint="0 = face level with the ceiling" />
          <Slider label="Size of breath" value={v.mlkg} min={3} max={16} unit=" mL/kg" onChange={(mlkg) => set({ mlkg })} />
          <Slider label="Squeeze time" value={v.time} min={0.3} max={1.5} step={0.1} unit=" s" onChange={(time) => set({ time })} />
          <Slider label="Breaths" value={v.rate} min={6} max={40} unit=" /min" onChange={(rate) => set({ rate })} />
          <Segmented label="Hands on the mask" value={String(v.hands)} onChange={(x) => set({ hands: x === '2' ? 2 : 1 })} options={[{ v: '1', l: 'One' }, { v: '2', l: 'Two, helper squeezes' }]} />
          <Toggle label="Oral airway (no gag)" on={v.oral} onChange={(oral) => set({ oral })} />
        </div>
      </div>
      <div className="my-3 grid grid-cols-3 gap-2"><Stat label="Reaches the lungs" value={`${r.ml} mL`} tone={r.lung >= 5 && r.lung <= 9 ? C.green : C.red} /><Stat label="Mask pressure, model" value={`${Math.round(r.pressure)}`} tone={r.pressure > 20 ? C.red : C.green} /><Stat label="Air to stomach" value={r.stomach < 0.05 ? 'none' : r.stomach < 0.4 ? 'some' : 'a lot'} tone={r.stomach < 0.05 ? C.green : C.red} /></div>
      <Verdict tone={!say.length ? 'ok' : r.lung < 3 || r.stomach > 0.4 ? 'stop' : 'warn'} title={!say.length ? 'The chest rises, the stomach stays flat' : r.lung < 3 ? 'The chest hardly moves' : 'Fix this'}>{say.length ? say.join(' ') : 'Position first, two-hand seal, one second in, just enough to lift the chest.'}</Verdict>
    </Frame>
  );
}

/* ═════════════ anaphylaxis-call ═════════════ */
type Sys = 'skin' | 'airway' | 'breath' | 'flow' | 'gut';
const SYS: { id: Sys; l: string }[] = [{ id: 'skin', l: 'Skin, mouth lining' }, { id: 'airway', l: 'Throat' }, { id: 'breath', l: 'Breathing' }, { id: 'flow', l: 'Circulation' }, { id: 'gut', l: 'Gut, severe' }];
interface AC { id: string; ages: [number, number]; unit?: 'mo'; adult: boolean; story: string; sys: Sys[]; trigger: 'known' | 'unsure'; yes: boolean; crit: string; act: 'epi' | 'watch' | 'other'; right: string; wrong: [string, string, string]; why: string; marks: Record<string, number> }
const ACS: AC[] = [
  { id: 'nut', ages: [4, 9], adult: false, story: 'Cashew cookie 10 minutes ago, known allergy. Welts on neck and trunk, hoarse voice, cough.', sys: ['skin', 'airway', 'breath'], trigger: 'known', yes: true, crit: 'Criterion 1: skin plus breathing. The throat alone would meet criterion 2.', act: 'epi', right: '', wrong: ['Cetirizine, then watch', 'Albuterol first', 'Dexamethasone'], why: 'A changed voice is a closing airway. Nothing but epinephrine works on it.', marks: { neck: 0.8, chest: 0.7, abdomen: 0.5, cheeks: 0.4 } },
  { id: 'hives', ages: [6, 40], adult: true, story: 'Itchy welts all over since a viral cold two days ago. Eats, talks, breathes normally.', sys: ['skin'], trigger: 'unsure', yes: false, crit: 'One system only, days not minutes, and no trigger.', act: 'watch', right: 'Antihistamine, home with a warning list', wrong: ['Epinephrine IM', 'Admit for 12 hours', 'Epinephrine infusion'], why: 'Hives alone are not anaphylaxis, however many there are.', marks: { chest: 0.9, abdomen: 0.8, armF: 0.7, thighF: 0.8, cheeks: 0.4 } },
  { id: 'wasp', ages: [35, 66], adult: true, story: 'Wasp sting 5 minutes ago. Tunnel vision, collapse, incontinent. BP 70/40. Clean skin.', sys: ['flow'], trigger: 'known', yes: true, crit: 'Criterion 2: low pressure after a very likely trigger, skin not needed.', act: 'epi', right: '', wrong: ['Tilt the head up and give water', 'Atropine', 'Wait for hives to be sure'], why: 'With sting reactions, collapse can come first and alone.', marks: {} },
  { id: 'egg', ages: [7, 12], unit: 'mo', adult: false, story: 'First scrambled egg. Four vomits in 10 minutes, a few welts on the belly, now floppy and pale.', sys: ['skin', 'gut', 'flow'], trigger: 'known', yes: true, crit: 'Criterion 1: skin plus severe gut signs and poor flow.', act: 'epi', right: '', wrong: ['Oral rehydration', 'Ondansetron, observe', 'Wait for the blood pressure cuff'], why: 'Babies show vomiting, quiet and floppiness. Look at lips, tongue and palms for pallor.', marks: { abdomen: 0.7, cheeks: 0.3 } },
  { id: 'panic', ages: [16, 28], adult: true, story: 'Ate at a new café. Tingling around the mouth and fingers, fear, fast breathing. SpO2 100%, clear chest, BP 128/76, no rash, normal voice.', sys: [], trigger: 'unsure', yes: false, crit: 'No system meets the definition: no wheeze, no low pressure, no swelling.', act: 'other', right: 'Calm coaching, look again in 15 minutes', wrong: ['Epinephrine IM', 'Nebulized epinephrine', 'IV steroid'], why: 'Tingling fingers with fast deep breaths and clear findings fit a panic attack. Look twice, since fear also comes with true anaphylaxis.', marks: {} },
  { id: 'ct', ages: [48, 74], adult: true, story: 'One minute after contrast for a scan: wheeze, flushed, BP 82/44.', sys: ['skin', 'breath', 'flow'], trigger: 'known', yes: true, crit: 'Criterion 1 and criterion 2 are both met.', act: 'epi', right: '', wrong: ['Stop the scan and call the family doctor', 'Hydrocortisone and wait', 'Epinephrine 1 mg IV push'], why: 'Mechanism does not matter at the bedside. Same drug, same dose, IM.', marks: { cheeks: 0.8, neck: 0.8, chest: 0.6 } },
  { id: 'oral', ages: [8, 15], adult: false, story: 'Raw apple in birch season: itchy mouth and a slightly puffy lip. Nothing else in 20 minutes.', sys: ['skin'], trigger: 'known', yes: false, crit: 'Mouth lining only. No second system.', act: 'watch', right: 'Stop the food, antihistamine, watch', wrong: ['Epinephrine IM', 'Lumbar puncture', 'Epinephrine infusion'], why: 'This is the mild pollen-food reaction. Any voice change, wheeze, vomiting or faintness would change the answer.', marks: { chin: 0.7 } },
  { id: 'meat', ages: [38, 68], adult: true, story: 'Woke at 1 am with hives, cramps and three vomits. Burger at 8 pm. Lone star tick bites this summer.', sys: ['skin', 'gut'], trigger: 'known', yes: true, crit: 'Criterion 1: skin plus severe gut symptoms.', act: 'epi', right: '', wrong: ['Antacid and home', 'Antibiotic for food poisoning', 'Famotidine and sleep'], why: 'Alpha-gal reacts 2 to 6 hours after the meat, so the meal is easy to miss.', marks: { chest: 0.7, abdomen: 0.8, thighF: 0.6 } },
  { id: 'faint', ages: [14, 19], adult: false, story: 'Seconds after a vaccine: pale, sweaty, slumps. Pulse 48, BP 84/50. Better within a minute lying down. No rash, no wheeze.', sys: ['flow'], trigger: 'unsure', yes: false, crit: 'Slow pulse, seconds after the needle, quick recovery lying flat: a faint.', act: 'other', right: 'Lie flat, legs up, observe', wrong: ['Epinephrine IM', 'Epinephrine infusion', 'Antihistamine and label as allergic'], why: 'A faint has a slow pulse and pale skin and passes when flat. Anaphylaxis has a fast pulse and does not pass. If in doubt, give epinephrine.', marks: {} },
  { id: 'ace', ages: [54, 78], adult: true, story: 'Lisinopril for two years. Tongue and lips swelling for 4 hours, voice thick. No itch, no welts, BP 150/84.', sys: ['airway'], trigger: 'unsure', yes: false, crit: 'No allergen, slow onset, no itch: bradykinin swelling, not mast cells.', act: 'other', right: 'Airway team now, stop the drug for good', wrong: ['Three doses of epinephrine, then home', 'Antihistamine and discharge', 'Steroid and review tomorrow'], why: 'The threat is the same, the cause is not. Allergy drugs do little here. If you cannot tell the two apart and the airway is closing, epinephrine is still right to try.', marks: { chin: 1 } },
  { id: 'milk', ages: [2, 5], adult: false, story: 'Milk by mistake at daycare, known allergy. Wheeze, SpO2 91%. Skin clear.', sys: ['breath'], trigger: 'known', yes: true, crit: 'Criterion 2: bronchospasm after a known trigger, skin not needed.', act: 'epi', right: '', wrong: ['Albuterol and back to class', 'Wait for hives', 'Prednisolone'], why: 'A known food allergy with sudden wheeze is anaphylaxis, not asthma, until it is over.', marks: {} },
];
const GROW = (y: number) => (y < 1 ? 3.5 + 6 * y : y < 13 ? 2.6 * y + 8 : 0);
function AnaphylaxisCall() {
  const [seed, setSeed] = useState(5); const [k, setK] = useState(0); const [yes, setYes] = useState<string | null>(null); const [act, setAct] = useState<string | null>(null); const [pts, setPts] = useState({ g: 0, n: 0 });
  const order = useMemo(() => shuffle(ACS.length, seed), [seed]); const x = ACS[order[k % ACS.length]]; const cs = seed * 43 + k;
  const p = useMemo(() => { const r = rand(cs); const age = Math.round(x.ages[0] + r() * (x.ages[1] - x.ages[0])); const y = x.unit ? age / 12 : age; const adult = y >= 18; const kg = y < 13 ? Math.round(GROW(y) * (0.93 + r() * 0.16)) : Math.round(52 + r() * 34); return { age, y, adult, kg, tone: Math.floor(r() * 6) }; }, [x, cs]);
  const d = imEpi(p.kg, p.adult); const right = x.act === 'epi' ? `Epinephrine ${d.mg} mg IM, thigh, lie flat` : x.right;
  const opts = useMemo(() => { const a = [right, ...x.wrong]; return shuffle(4, cs + 5).map((i) => a[i]); }, [right, x, cs]);
  const next = () => { setYes(null); setAct(null); if (k + 1 >= ACS.length) { setK(0); setSeed(seed + 1); } else setK(k + 1); };
  const body: Age = p.y < 2 ? 'infant' : p.y < 13 ? 'child' : 'adult'; const truth = x.yes ? 'yes' : 'no';
  return (
    <Frame id="anaphylaxis-call" title="Is it anaphylaxis? What now?" sub="Judge by the systems, not by the amount of rash." src={['rs-wao', 'rs-param', 'rs-alphagal']}>
      <Head left={`Patient ${k + 1} of ${ACS.length}`} right={`${pts.g} of ${pts.n} right`} />
      <div className="grid gap-4 md:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border p-3 text-sm"><b>{p.age} {x.unit ? 'months' : 'years'} old, {p.kg} kg. </b>{x.story}</div>
          <div className="flex flex-wrap gap-1.5">{SYS.map((s) => { const on = x.sys.includes(s.id); return <span key={s.id} className={cn('rounded-full border px-2.5 py-1 text-xs', on ? 'border-rose-500 bg-rose-500/15 font-semibold' : 'text-muted-foreground')}>{on ? '● ' : '○ '}{s.l}</span>; })}</div>
          <div className="text-sm font-medium">1. Anaphylaxis by the 2020 criteria?</div>
          <div className="grid grid-cols-2 gap-2">{([['yes', 'Yes'], ['no', 'No']] as const).map(([id, l]) => <Opt key={id} disabled={!!yes} state={judge(yes, id, truth)} onClick={() => { if (yes) return; setYes(id); setPts((q) => ({ g: q.g + (id === truth ? 1 : 0), n: q.n + 1 })); }}>{l}</Opt>)}</div>
          {yes && <div className="fade-in space-y-2"><p className="text-sm" aria-live="polite"><b>{x.yes ? 'Yes. ' : 'No. '}</b>{x.crit}</p><div className="text-sm font-medium">2. What now?</div><div className="grid gap-2 sm:grid-cols-2">{opts.map((o) => <Opt key={o} disabled={!!act} state={judge(act, o, right)} onClick={() => { if (act) return; setAct(o); setPts((q) => ({ g: q.g + (o === right ? 1 : 0), n: q.n + 1 })); }}>{o}</Opt>)}</div></div>}
        </div>
        <div className="min-w-0"><BodyMap age={body} views={['front']} tone={p.tone} marks={x.marks} hue="red" title={x.sys.includes('skin') ? 'Where the skin shows welts or swelling' : 'No welts on the skin'} className="max-w-[170px]" /><p className="mt-1 text-center text-xs text-muted-foreground">{Object.keys(x.marks).length ? 'marked: welts or swelling' : 'skin clear'}</p></div>
      </div>
      {act && <div className="fade-in mt-3 space-y-2"><Verdict tone={yes === truth && act === right ? 'ok' : 'warn'} title={right}>{x.why}{x.yes ? ` Dose: 0.01 mg/kg × ${p.kg} kg = ${round(p.kg * 0.01, 2)} mg${d.capped ? `, held at the maximum of ${d.mg} mg` : ''}, which is ${d.ml} mL of 1 mg/mL. Again after 5 to 15 minutes if not better.` : ''}</Verdict><Button onClick={next}>Next patient</Button></div>}
    </Frame>
  );
}

/* ═════════════ epi-clock ═════════════ */
const EC = [
  { id: 'one', n: 'Quick response', hit: 0.62, resp: 1.15, beta: false, kg: 19, adult: false, say: '5-year-old, peanut' }, { id: 'two', n: 'Needs more', hit: 0.85, resp: 0.62, beta: false, kg: 70, adult: true, say: '34-year-old, shrimp' },
  { id: 'ref', n: 'Refractory', hit: 1, resp: 0.3, beta: false, kg: 58, adult: true, say: '27-year-old, antibiotic by vein' }, { id: 'beta', n: 'On a beta blocker', hit: 0.92, resp: 0.2, beta: true, kg: 76, adult: true, say: '61-year-old, wasp, takes metoprolol' },
];
function EpiClock() {
  const [i, setI] = useState(1); const e = EC[i]; const [kg, setKg] = useState(EC[1].kg); const [doses, setDoses] = useState<number[]>([]); const [fluid, setFluid] = useState<number[]>([]); const [drip, setDrip] = useState<number | null>(null); const [glu, setGlu] = useState<number | null>(null); const [flat, setFlat] = useState(true);
  const c = useClock({ rate: 0.4, max: 45 }); const t = c.t; const d = imEpi(kg, e.adult);
  const at = (x: number): AnaVital & { bad: number } => anaphylaxisAt(x, doses, { hit: e.hit, response: e.resp * (glu !== null && x > glu ? 3 : 1), drip, fluid, flat, dripK: e.beta && !(glu !== null && x > glu) ? 0.45 : 1 });
  const s = at(t); const kid = !e.adult; const sbp = kid ? s.sbp - 20 : s.sbp; const map2 = kid ? 74 : 90; const low = sbp < map2;
  const pts = Array.from({ length: Math.max(2, Math.floor(t * 2) + 1) }, (_, n) => [n / 2, at(n / 2).sbp - (kid ? 20 : 0)] as [number, number]);
  const start = (n: number) => { setI(n); setKg(EC[n].kg); setDoses([]); setFluid([]); setDrip(null); setGlu(null); setFlat(true); c.reset(); };
  const go = () => { if (!c.running && t < 45) c.setRunning(true); };
  const last = doses[doses.length - 1]; const since = last === undefined ? null : t - last; const lo = 0.05 * kg, hi = 0.1 * kg; const mlLo = dripRate(0.05, kg, 4), mlHi = dripRate(0.1, kg, 4);
  const tip = !doses.length ? { tone: 'stop' as const, t: 'Epinephrine now', b: 'Every minute without it the vessels leak and the airway swells.' }
    : !flat ? { tone: 'stop' as const, t: 'Lay the patient flat', b: 'The empty great veins no longer fill the heart when upright.' }
    : s.bad < 0.25 ? { tone: 'ok' as const, t: 'Responding: stay flat, keep watching', b: `${doses.length > 1 ? 'More than one dose' : 'One dose'} so far. IM epinephrine fades, so look again at 5, 10 and 15 minutes.` }
    : doses.length >= 2 && drip === null && since !== null && since >= 5 ? { tone: 'stop' as const, t: 'Refractory: start the infusion', b: `Two correct IM doses have not held.${e.beta && glu === null ? ' Beta blocker on board: add glucagon.' : ''} Another IM dose while it is set up.` }
    : drip !== null ? { tone: 'warn' as const, t: e.beta && glu === null ? 'The infusion meets a blocked receptor' : 'Infusion running: titrate', b: e.beta && glu === null ? 'Glucagon goes around the beta receptor.' : 'Up by 0.05 mcg/kg/min every 2 to 3 minutes. Intensive care.' }
    : since !== null && since >= 5 ? { tone: 'warn' as const, t: 'Five minutes and not better: second dose', b: `Another ${d.mg} mg IM, other thigh or same. Fluid for low pressure.` } : { tone: 'info' as const, t: 'Dose given. Oxygen, IV line, fluid', b: 'Look again at 5 minutes.' };
  return (
    <Frame id="epi-clock" title="Minutes after epinephrine" sub="Watch the pressure, and decide when one dose is not enough. The clock runs at 24 times real speed." src={['rs-wao', 'rs-cmn', 'rs-msdana', 'rs-rcuk', 'rs-phx']}>
      <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4">{EC.map((x, n) => <Opt key={x.id} pressed={n === i} onClick={() => start(n)}><b>{x.n}</b><span className="block text-xs text-muted-foreground">{x.say}</span></Opt>)}</div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2"><Monitor v={{ hr: Math.round(e.beta ? 62 + s.bad * 10 : s.hr + (kid ? 22 : 0)), sbp: Math.round(sbp), dbp: Math.round(sbp * 0.52), spo2: Math.round(s.spo2), rr: Math.round(s.rr + (kid ? 8 : 0)) }} alarm={{ bp: low, spo2: s.spo2 < 92 }} seed={i + 1} />
          <div className="grid grid-cols-3 gap-2"><Stat label="Time" value={`${Math.floor(t)} min`} /><Stat label="Since last dose" value={since === null ? 'none' : `${Math.floor(since)} min`} tone={since !== null && since >= 5 && s.bad > 0.3 ? C.red : undefined} /><Stat label="IM doses" value={doses.length} /></div></div>
        <Plot h={220} x={[0, 45]} y={[20, 140]} xTicks={[0, 5, 10, 15, 30, 45]} yTicks={[40, 60, 80, 100, 120, 140]} xLabel="minutes" yLabel="systolic, mmHg" title="Systolic pressure over time">
          {(sx, sy) => <>
            <line x1={sx(0)} x2={sx(45)} y1={sy(map2)} y2={sy(map2)} stroke={C.red} strokeDasharray="4 3" /><text x={sx(45)} y={sy(map2) + 12} fontSize={10} textAnchor="end" fill={C.red}>low for age: under {map2}</text>
            {last !== undefined && last + 5 < 45 && <rect x={sx(last + 5)} y={sy(140)} width={sx(Math.min(45, last + 15)) - sx(last + 5)} height={sy(20) - sy(140)} fill={C.amber} opacity={0.13} />}
            <path d={pathOf(pts, sx, sy)} fill="none" stroke="currentColor" strokeWidth={2.4} /><circle cx={sx(t)} cy={sy(sbp)} r={4} fill="currentColor" />
            {doses.map((x, n) => <g key={n}><line x1={sx(x)} x2={sx(x)} y1={sy(20)} y2={sy(34)} stroke={C.green} strokeWidth={3} /><text x={sx(x) + 3} y={sy(24)} fontSize={10} fill={C.green}>{n + 1}</text></g>)}
            {drip !== null && <text x={sx(Math.min(drip, 36))} y={sy(132)} fontSize={10} fill={C.blue}>drip</text>}{glu !== null && <text x={sx(Math.min(glu, 34))} y={sy(122)} fontSize={10} fill={C.violet}>glucagon</text>}
          </>}
        </Plot>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Amber band: the 5 to 15 minutes in which to repeat. Teaching curve, not a measured patient.</p>
      <div className="my-3 max-w-md"><Slider label="Weight" value={kg} min={e.adult ? 40 : 7} max={e.adult ? 130 : 40} unit=" kg" onChange={setKg} hint={`IM ${d.mg} mg = ${d.ml} mL of 1 mg/mL${d.capped ? ' (at the maximum)' : ''}`} /></div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => { setDoses((x) => (x.length < 8 ? [...x, t] : x)); go(); }}>IM {d.mg} mg</Button><Button variant="soft" onClick={() => { setFluid((x) => (x.length < 6 ? [...x, t] : x)); go(); }}>Fluid {e.adult ? '1 L' : `${kg * 20} mL`}</Button><Button variant="soft" disabled={drip !== null} onClick={() => { setDrip(t); go(); }}>Infusion</Button><Button variant="soft" disabled={glu !== null} onClick={() => { setGlu(t); go(); }}>Glucagon</Button><Button variant="soft" onClick={() => setFlat(!flat)}>{flat ? 'Sit up' : 'Lie flat'}</Button><Clock c={c} label="Run clock" max={t >= 45} /><Button variant="outline" onClick={() => start(i)}><RotateCcw className="h-4 w-4" /> Reset</Button>
      </div>
      <div className="mt-3 space-y-2"><Verdict tone={tip.tone} title={tip.t}>{tip.b}</Verdict>
        <div className="rounded-xl border p-3 text-sm tabular-nums"><b>Infusion at {kg} kg:</b> 0.05 to 0.1 mcg/kg/min = {round(lo, 1)} to {round(hi, 1)} mcg/min. With 1 mg in 250 mL (4 mcg/mL): {round(mlLo)} to {round(mlHi)} mL/h. <b>Glucagon:</b> {e.adult ? '1 to 5 mg IV over 5 minutes, then 5 to 15 mcg/min' : `20 to 30 mcg/kg = ${round(Math.min(1, kg * 0.02), 2)} to ${round(Math.min(1, kg * 0.03), 2)} mg IV over 5 minutes (maximum 1 mg)`}; only with a beta blocker.</div></div>
    </Frame>
  );
}

/* ═════════════ biphasic-stay ═════════════ */
const ST0: StayIn = { severe: false, doses: 1, past: false, asthma: false, slow: false, night: false, remote: false, late: false, kit: true, adult: true };
const STAYS: { n: string; v: StayIn }[] = [{ n: 'Mild, one quick dose', v: ST0 }, { n: 'Child, two doses', v: { ...ST0, doses: 2, severe: true } }, { n: 'Brittle asthma, 11 pm', v: { ...ST0, asthma: true, night: true, severe: true } }, { n: 'No device yet', v: { ...ST0, kit: false } }];
function BiphasicStay() {
  const [v, setV] = useState<StayIn>(STAYS[1].v); const r = stay(v); const set = (p: Partial<StayIn>) => setV({ ...v, ...p }); const X = (h: number) => 58 + (h / 24) * 270; const same = JSON.stringify(v);
  const T: { k: 'severe' | 'past' | 'asthma' | 'slow' | 'night' | 'remote' | 'late'; l: string; h?: string }[] = [{ k: 'severe', l: 'Severe reaction', h: 'Low pressure, low oxygen or a closing airway' }, { k: 'past', l: 'Biphasic reaction in the past' }, { k: 'late', l: 'First dose later than 30 minutes after onset' }, { k: 'asthma', l: 'Severe asthma, or severe breathing trouble now' }, { k: 'slow', l: 'Allergen may still be absorbed', h: 'Slow-release drug, large meal' }, { k: 'night', l: 'Late at night, or could not raise the alarm' }, { k: 'remote', l: 'Lives far from emergency care' }];
  return (
    <Frame id="biphasic-stay" title="How long do we watch?" sub="US practice parameter above, NICE 2026 below, on the same clock. Zero is the moment when all symptoms are gone." src={['rs-ccjm', 'rs-param', 'rs-nice']}>
      <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4">{STAYS.map((s) => <Opt key={s.n} pressed={JSON.stringify(s.v) === same} onClick={() => setV(s.v)}>{s.n}</Opt>)}</div>
      <svg viewBox="0 0 340 184" className="h-auto w-full" role="img" aria-label="Hours to observe on a 24-hour line">
        <title>Hours to observe on a 24-hour line</title>
        {[0, 2, 6, 12, 18, 24].map((h) => <g key={h}><line x1={X(h)} x2={X(h)} y1={16} y2={150} stroke="currentColor" opacity={0.18} /><text x={X(h)} y={163} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{h}</text></g>)}<text x={193} y={178} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">hours after symptoms clear</text>
        <path d={pathOf(Array.from({ length: 97 }, (_, i) => { const h = i / 4; return [h, 1.55 * (h / 10.5) * Math.exp(1 - h / 10.5) * Math.exp(-(((h - 10.5) / 13) ** 2))] as [number, number]; }), X, (y) => 58 - y * 24)} fill="none" stroke={C.red} strokeWidth={2} /><circle cx={X(10.5)} cy={21} r={3.5} fill={C.red} /><text x={X(10.5) + 8} y={16} fontSize={10} fill={C.red}>median return 10.5 h (sketch)</text>
        <text x={0} y={90} fontSize={11} fontWeight={600} fill="currentColor">US</text><rect x={X(0)} y={74} width={X(r.usHours) - X(0)} height={24} rx={5} fill={C.blue} opacity={0.85} />{r.usHours > 1 && <path d={`M${X(6)},86 h36 m-7,-6 l7,6 l-7,6`} fill="none" stroke={C.blue} strokeWidth={2.5} />}<text x={X(r.usHours) + (r.usHours > 1 ? 44 : 6)} y={90} fontSize={11} fill="currentColor">{r.usHours > 1 ? '6 h or more' : '1 h without symptoms'}</text>
        <text x={0} y={130} fontSize={11} fontWeight={600} fill="currentColor">NICE</text><rect x={X(0)} y={114} width={X(r.ukHours) - X(0)} height={24} rx={5} fill={C.violet} opacity={0.85} /><text x={X(r.ukHours) + 6} y={130} fontSize={11} fill="currentColor">{r.ukHours === 2 ? '2 h' : `at least ${r.ukHours} h`}</text>
      </svg>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="space-y-2"><Slider label="Doses of epinephrine" value={v.doses} min={1} max={5} onChange={(doses) => set({ doses })} />{T.slice(0, 3).map((x) => <Toggle key={x.k} label={x.l} hint={x.h} on={v[x.k]} onChange={(b) => set({ [x.k]: b })} />)}<Toggle label="Two devices in hand, and trained" on={v.kit} onChange={(kit) => set({ kit })} /></div>
        <div className="space-y-2">{T.slice(3).map((x) => <Toggle key={x.k} label={x.l} hint={x.h} on={v[x.k]} onChange={(b) => set({ [x.k]: b })} />)}<Toggle label="A responsible adult stays with them" on={v.adult} onChange={(adult) => set({ adult })} /></div>
      </div>
      <div className="mt-3 space-y-2">
        <Verdict tone={r.usHours > 1 ? 'warn' : 'ok'} title={`US: ${r.usHours > 1 ? '6 hours or more, or admit' : 'about 1 hour may be enough'}`}>{r.usWhy.length ? `Because of: ${r.usWhy.join(', ')}.` : 'One hour without symptoms had a negative predictive value of 95% for a second reaction.'}{v.asthma || v.remote || v.late ? ' US guidance also asks you to add hours for a late first dose, bad asthma or a long way to help.' : ''}</Verdict>
        <Verdict tone={r.ukHours > 2 ? 'warn' : 'ok'} title={`NICE 2026: ${r.ukHours === 2 ? '2 hours can be considered' : `at least ${r.ukHours} hours`}`}>{r.ukWhy.length ? `Because of: ${r.ukWhy.join(', ')}.${!v.kit || !v.adult ? ' Solve the missing device or companion first; time alone does not.' : ''}` : 'One dose within 30 minutes of onset, response within 5 to 10 minutes, all signs gone, two devices, someone at home.'}</Verdict>
        <p className="text-sm text-muted-foreground">About 6.5% of adults had a second wave across studies (range 0.4 to 20%). Antihistamines and steroids do not prevent it. Two devices and a plan do more than an extra hour.</p>
      </div>
    </Frame>
  );
}

export const TOOLS_RS: Record<string, () => ReactElement> = {
  'cpr-quality': () => <CprQuality />,
  'code-run': () => <CodeRun />,
  'h-and-t': () => <HAndT />,
  'shock-sorter': () => <ShockSorter />,
  'pressure-lab': () => <PressureLab />,
  'pressor-drip': () => <PressorDrip />,
  'oxygen-devices': () => <OxygenDevices />,
  'support-ladder': () => <SupportLadder />,
  'bvm-lab': () => <BvmLab />,
  'anaphylaxis-call': () => <AnaphylaxisCall />,
  'epi-clock': () => <EpiClock />,
  'biphasic-stay': () => <BiphasicStay />,
};
