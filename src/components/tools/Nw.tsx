/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Cite } from '@/components/ui/Cite';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Monitor } from '@/components/ed/Monitor';
import { regions, BODY_H, BODY_W } from '@/lib/body';
import { pathOf } from '@/lib/plot';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  COMA, CORD, DESK, FLAGS, GCS_TEXT, LESIONS, STEP, WEAK, backCase, bellTaper, breathAt, clamp, confusedCase, countAt, doxyDose, egris, egrisBand, gcsPatient, gcsPupils, gcsSum, gcsWrite, neuro, pullAt, residual, residualFlag, round, rule203040, shuffle, stage, vcAt, weakCase,
  type Breath, type Desk, type Flag, type Grp, type Kid, type Lesion, type Motor, type Neuro, type Part, type Press, type Site, type Step, type Weak,
} from '@/lib/clinical/nw';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
const BLUE = 'hsl(212 75% 52%)';
const VIOLET = 'hsl(275 55% 56%)';
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
function Chip({ on, onClick, children, disabled, tone, label }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong'; label?: string }) {
  return <button type="button" aria-pressed={on} aria-label={label} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
}
function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}
    </div>
  );
}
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
const NextBtn = ({ onClick, l = 'Next patient' }: { onClick: () => void; l?: string }) => <Button variant="outline" onClick={onClick}><Shuffle className="h-4 w-4" /> {l}</Button>;
const Row = ({ k, v }: { k: string; v: ReactNode }) => <div className="flex gap-2 border-b py-1 text-sm last:border-0"><span className="w-20 shrink-0 text-muted-foreground">{k}</span><span className="min-w-0 font-medium">{v}</span></div>;

/* ───────────── 1a. coma exam ───────────── */
const LES: Record<Lesion, { n: string; short: string; why: string; next: string }> = {
  metabolic: { n: 'Whole brain, no lesion', short: 'Whole brain', why: 'Every cell is short of sugar, oxygen or clean blood, or is infected. The light reflex is the last to go: pupils equal and reacting, eyes roving, doll’s eyes full.', next: 'Glucose, oxygen, CO2, temperature, sodium, liver, infection, silent seizure. A drug effect can look like this: see the poisoning page.' },
  hemisphere: { n: 'Right hemisphere, large', short: 'Right half', why: 'Left arm and leg are weak and the eyes look TOWARD the lesion. One half alone does not cause coma: this one is swelling onto the other.', next: 'CT now, stroke and neurosurgery call.' },
  uncal: { n: 'Right temporal lobe pushed down', short: 'Shift, right', why: 'The temporal lobe slides over the edge and squeezes the third nerve: the pupil on that side blows and the eye cannot turn in.', next: 'Head up 30 degrees, treat the pressure, CT, neurosurgery. Minutes count.' },
  midbrain: { n: 'Midbrain', short: 'Midbrain', why: 'Both light and sympathetic paths end here: pupils mid-size and fixed. Arms extend, breathing runs fast.', next: 'CT and vessel imaging: central shift or a blocked basilar artery.' },
  pons: { n: 'Pons', short: 'Pons', why: 'The sympathetic path is cut, so pupils are about 1 mm, yet they still react under a lens. The center for side gaze is here: doll’s eyes are gone.', next: 'CT for a bleed, vessel imaging for a basilar clot. A drug can also shrink pupils: see the poisoning page.' },
  medulla: { n: 'Medulla', short: 'Medulla', why: 'The last stop. Breathing comes in ragged gasps, limbs are limp, pressure falls.', next: 'Support breathing at once. See Intubation.' },
  locked: { n: 'Locked-in: front of the pons', short: 'Locked-in', why: 'NOT coma. The paths to face, arms and legs are cut, but the arousal center behind them works. Eyes open, up-and-down gaze kept: ask for "look up".', next: 'Tell the patient what you are doing. Vessel imaging: a basilar clot may be removable.' },
};
const BREATH: Record<Breath, string> = { steady: 'Even', waxing: 'Grows, fades, stops, starts again (Cheyne-Stokes)', fast: 'Fast and deep without a pause', gasp: 'Held in, then a pause (apneustic)', ragged: 'Ragged gasps of any size' };
const MOTOR: Record<Motor, string> = { 'obeys-eyes': 'No limb moves. Eyes go up when asked', localizes: 'Hand comes up to push you off (5)', flexes: 'Slow bend, fist to the chest (3)', extends: 'Arm straightens and turns in (2)', flaccid: 'Nothing moves (1)' };

function BrainCut({ lesion }: { lesion: Lesion | null }) {
  const hit = (l: Lesion[]) => !!lesion && l.includes(lesion);
  const f = (on: boolean, base: string) => (on ? 'hsl(350 72% 55%)' : base);
  const both = lesion === 'metabolic';
  return (
    <svg viewBox="0 0 340 214" className="h-auto w-full" role="img" aria-label="Side cut through the brain">
      <title>{lesion ? `Brain cut from the side, lesion: ${LES[lesion].n}` : 'Brain cut from the side, lesion hidden'}</title>
      <path d="M46,104 C38,52 92,18 158,20 C226,20 268,56 262,104 C258,128 236,134 214,130 C188,126 176,112 160,112 C140,112 128,126 104,130 C74,134 50,128 46,104Z" fill={f(hit(['hemisphere']) || both, 'hsl(18 45% 76%)')} fillOpacity={both ? 0.45 : 0.9} stroke="hsl(18 35% 45%)" strokeWidth={1.4} />
      {[[74, 62, 100, 50], [96, 88, 124, 74], [140, 40, 160, 60], [180, 40, 190, 64], [214, 58, 200, 82], [228, 92, 208, 104], [70, 104, 92, 108]].map(([a, b, c, d]) => <path key={`${a}-${b}`} d={`M${a},${b} Q${(a + c) / 2 + 8},${(b + d) / 2 - 8} ${c},${d}`} fill="none" stroke="hsl(18 35% 45%)" strokeOpacity={0.6} strokeWidth={1.4} />)}
      <path d="M104,92 Q158,66 210,94" fill="none" stroke="hsl(40 40% 92%)" strokeWidth={8} strokeLinecap="round" />
      <ellipse cx={158} cy={108} rx={23} ry={12} fill="hsl(18 40% 64%)" stroke="hsl(18 35% 45%)" />
      <path d="M196,132 C232,128 258,142 254,162 C248,182 206,180 190,166 C182,156 182,138 196,132Z" fill="hsl(18 40% 68%)" stroke="hsl(18 35% 45%)" />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M190,${148 + i * 5} Q${222 + i * 3},${138 + i * 8} ${248 - i * 3},${148 + i * 7}`} fill="none" stroke="hsl(18 35% 45%)" strokeOpacity={0.5} />)}
      <rect x={150} y={117} width={26} height={21} rx={6} fill={f(hit(['midbrain']), 'hsl(18 40% 70%)')} stroke="hsl(18 35% 45%)" />
      <path d="M150,138 C134,142 132,164 150,170 L176,168 L178,138Z" fill={f(hit(['pons']), 'hsl(18 40% 70%)')} stroke="hsl(18 35% 45%)" />
      {lesion === 'locked' && <path d="M150,139 C135,143 133,163 150,169 L156,168 L156,139Z" fill={RED} />}
      <path d="M152,170 L176,168 L170,208 L158,208Z" fill={f(hit(['medulla']), 'hsl(18 40% 70%)')} stroke="hsl(18 35% 45%)" />
      {lesion === 'uncal' && <g><path d="M106,122 C120,116 140,120 148,128 C138,136 118,138 106,132Z" fill={RED} /><path d="M112,104 L132,120 M132,120 l-9,-2 M132,120 l-2,-9" stroke={RED} strokeWidth={2.4} fill="none" /></g>}
      <path d="M170,166 C173,150 172,130 164,112" stroke={lesion === 'locked' || !lesion ? 'hsl(150 60% 38%)' : both || hit(['midbrain', 'pons', 'medulla', 'uncal']) ? 'hsl(0 0% 55%)' : 'hsl(150 60% 38%)'} strokeWidth={3} strokeDasharray="2 3" fill="none" />
      <g fontSize={10.5} fill="currentColor" className="text-muted-foreground">
        <text x={272} y={60}>both</text><text x={272} y={72}>halves</text>
        <text x={112} y={148} textAnchor="end">midbrain</text><path d="M114,144 L148,130" stroke="currentColor" strokeOpacity={0.5} /><text x={128} y={166} textAnchor="end">pons</text><text x={148} y={196} textAnchor="end">medulla</text>
        <text x={262} y={160}>cerebellum</text><text x={186} y={206} fill={GREEN}>dotted: arousal path</text>
      </g>
    </svg>
  );
}
function Eyes({ les, light, turn, t }: { les: Lesion; light: 'none' | 'R' | 'L'; turn: number; t: number }) {
  const s = COMA[les]; const rove = s.rove ? 0.35 * Math.sin(t * 0.8) : 0;
  const off = (i: 0 | 1) => {
    let o = clamp(s.rest * 0.6 * (1 - Math.abs(turn) * s.doll[i]) + rove - turn * s.doll[i], -1, 1);
    if (les === 'uncal' && i === 0) o = Math.min(-0.25, o - 0.35); // right eye cannot turn in
    return clamp(o, -1, 1) * 17;
  };
  const eye = (i: 0 | 1, cx: number) => {
    const small = light !== 'none' && s.reacts[i]; const mm = small ? Math.max(1, s.mm[i] * 0.6) : s.mm[i];
    const x = cx + off(i); const lit = (light === 'R' && i === 0) || (light === 'L' && i === 1);
    return (
      <g key={i}>
        <clipPath id={`nw-eye-${i}`}><path d={`M${cx - 52},74 Q${cx},34 ${cx + 52},74 Q${cx},108 ${cx - 52},74Z`} /></clipPath>
        <g clipPath={`url(#nw-eye-${i})`}><rect x={cx - 54} y={30} width={108} height={82} fill="#f7f4ef" /><circle cx={x} cy={72} r={27} fill="hsl(24 45% 34%)" /><circle cx={x} cy={72} r={round(mm * 2.3, 1)} fill="#0b0b0c" />{lit && <circle cx={x} cy={72} r={30} fill="#fff7c2" fillOpacity={0.35} />}<circle cx={x + 7} cy={64} r={3} fill="#fff" /></g>
        <path d={`M${cx - 52},74 Q${cx},34 ${cx + 52},74 Q${cx},108 ${cx - 52},74Z`} fill="none" stroke="currentColor" strokeWidth={2} />
        <path d={`M${cx - 48},36 Q${cx},14 ${cx + 48},34`} fill="none" stroke="currentColor" strokeOpacity={0.5} strokeWidth={5} strokeLinecap="round" />
        <text x={cx} y={126} textAnchor="middle" fontSize={11} fill="currentColor" fontWeight={600}>{`${mm < 1.5 ? 'about 1' : round(mm, 0)} mm${light !== 'none' ? (s.reacts[i] ? ', reacts' : ', FIXED') : ''}`}</text>
      </g>
    );
  };
  return (
    <svg viewBox="0 0 340 146" className="h-auto w-full rounded-lg bg-muted/40" role="img" aria-label="The two eyes, seen from in front">
      <title>{'The two eyes, seen from in front'}</title>
      <text x={10} y={14} fontSize={10} fill="currentColor" className="text-muted-foreground">patient’s right</text><text x={330} y={14} textAnchor="end" fontSize={10} fill="currentColor" className="text-muted-foreground">patient’s left</text>
      {eye(0, 92)}{eye(1, 248)}
      <path d={`M170,${138} h${turn * 60}`} stroke={BLUE} strokeWidth={3} />{Math.abs(turn) > 0.15 && <circle cx={170 + turn * 60} cy={138} r={4} fill={BLUE} />}
      <text x={turn > 0.05 ? 160 : 180} y={142} textAnchor={turn > 0.05 ? 'end' : 'start'} fontSize={10} fill={BLUE}>nose points</text>
    </svg>
  );
}
function Arms({ les, press }: { les: Lesion; press: boolean }) {
  const s = COMA[les];
  const pose = (side: 0 | 1): Motor | 'rest' => { if (!press) return 'rest'; if (s.weak === 'left' && side === 0) return 'localizes'; return s.motor; };
  const P: Record<string, [number, number][]> = { rest: [[0, 0], [-7, 36], [-8, 70], [-7, 82]], localizes: [[0, 0], [-10, 34], [18, -6], [28, -14]], flexes: [[0, 0], [-7, 34], [24, 18], [31, 26]], extends: [[0, 0], [-3, 38], [-5, 78], [-15, 86]], flaccid: [[0, 0], [-7, 36], [-8, 70], [-7, 82]], 'obeys-eyes': [[0, 0], [-7, 36], [-8, 70], [-7, 82]] };
  return (
    <svg viewBox="0 0 340 124" className="h-auto w-full" role="img" aria-label="Diagram of arm joints after nail-bed pressure">
      <title>{'Diagram of arm joints after nail-bed pressure'}</title>
      <path d="M128,26 H212" stroke="currentColor" strokeOpacity={0.35} strokeWidth={10} strokeLinecap="round" /><path d="M170,26 V110" stroke="currentColor" strokeOpacity={0.2} strokeWidth={26} strokeLinecap="round" />
      {([0, 1] as const).map((i) => { const k = pose(i); const x0 = i ? 212 : 128, m = i ? -1 : 1; const pts = P[k].map(([x, y]) => [x0 + x * m, 26 + y]); return (
        <g key={i}><path d={pts.map(([x, y], j) => `${j ? 'L' : 'M'}${x},${y}`).join(' ')} fill="none" stroke={press && (k === 'extends' || k === 'flexes') ? RED : press && k === 'localizes' ? GREEN : 'currentColor'} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />{pts.slice(0, 3).map(([x, y], j) => <circle key={j} cx={x} cy={y} r={3} fill="hsl(var(--background))" />)}
          <text x={i ? 334 : 6} y={60} textAnchor={i ? 'end' : 'start'} fontSize={11} fontWeight={600} fill="currentColor">{!press ? 'at rest' : k === 'localizes' ? 'reaches: 5' : k === 'flexes' ? 'flexor: 3' : k === 'extends' ? 'extensor: 2' : 'no move'}</text><text x={i ? 334 : 6} y={74} textAnchor={i ? 'end' : 'start'} fontSize={10} fill="currentColor" className="text-muted-foreground">{i ? 'left arm' : 'right arm'}</text></g>
      ); })}
    </svg>
  );
}
function BreathTrace({ p, t }: { p: Breath; t: number }) {
  const d = useMemo(() => pathOf(Array.from({ length: 401 }, (_, i) => [i * 0.15, breathAt(p, i * 0.15)] as [number, number]), (v) => 8 + v * 5.4, (v) => 52 - v * 40), [p]);
  const x = 8 + (t % 60) * 5.4;
  return (
    <svg viewBox="0 0 340 74" className="h-auto w-full rounded-lg bg-slate-950" role="img" aria-label="Breathing trace, 60 seconds">
      <title>{'Breathing trace, 60 seconds'}</title>
      <path d={d} fill="none" stroke="#facc15" strokeWidth={1.7} /><line x1={x} x2={x} y1={6} y2={56} stroke="#94a3b8" /><circle cx={x} cy={52 - breathAt(p, t % 60) * 40} r={3.5} fill="#facc15" />
      <text x={8} y={69} fontSize={10} fill="#94a3b8">breaths, 60 seconds</text>
    </svg>
  );
}
function ComaExam() {
  const [mode, setMode] = useState<'explore' | 'guess'>('explore'); const [les, setLes] = useState<Lesion>('metabolic');
  const [light, setLight] = useState<'none' | 'R' | 'L'>('none'); const [turn, setTurn] = useState(0); const [press, setPress] = useState(false);
  const q = useQuiz<Lesion>(3); const c = useClock({ rate: 1 });
  const hidden = shuffle(LESIONS, 5 + Math.floor((q.seed - 1) / LESIONS.length))[(q.seed - 1) % LESIONS.length] ?? 'pons';
  const cur = mode === 'explore' ? les : hidden; const s = COMA[cur]; const show = mode === 'explore' || !!q.guess;
  const clear = () => { setLight('none'); setTurn(0); setPress(false); };
  return (
    <Frame id="coma-exam" title="Examine the coma" sub="Move the lesion, or let it hide. Shine the light, turn the head, press a nail bed, watch a minute of breathing." src={['nw-coma', 'nw-four']}>
      <Segmented value={mode} onChange={(v) => { setMode(v); clear(); }} options={[{ v: 'explore', l: 'Move the lesion' }, { v: 'guess', l: 'Find the lesion' }]} />
      {mode === 'explore' && <div className="mt-3 flex flex-wrap gap-1.5">{LESIONS.map((l) => <Chip key={l} on={les === l} onClick={() => setLes(l)}>{LES[l].short}</Chip>)}</div>}
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <BrainCut lesion={show ? cur : null} />
          <BreathTrace p={s.breath} t={c.t} />
          <div className="flex flex-wrap items-center gap-2 text-sm"><Button variant="soft" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Run the minute</>}</Button><span className="min-w-0 flex-1 text-muted-foreground">{BREATH[s.breath]}</span></div>
        </div>
        <div className="min-w-0 space-y-3">
          <Eyes les={cur} light={light} turn={turn} t={c.t} />
          <Segmented label="Penlight" value={light} onChange={setLight} options={[{ v: 'none', l: 'Off' }, { v: 'R', l: 'Right eye' }, { v: 'L', l: 'Left eye' }]} />
          <Slider label="Turn the head (never with a possible neck injury)" value={turn} min={-1} max={1} step={0.1} onChange={setTurn} hint="Left on the slider: nose to the patient’s right" />
          <Arms les={cur} press={press} />
          <Button variant={press ? 'primary' : 'soft'} onClick={() => setPress(!press)}>{press ? 'Release' : 'Press the nail beds'}</Button>
        </div>
      </div>
      <div className="mt-3 rounded-xl bg-muted/50 px-3 py-1">
        <Row k="Eyes open" v={s.awake ? 'Yes, blinks and looks up when asked' : 'No'} />
        <Row k="Gaze" v={s.rove ? 'Roving slowly together' : s.rest < 0 ? 'Both held to the patient’s right' : cur === 'uncal' ? 'Right eye down and out' : 'Midline'} />
        <Row k="Doll’s eyes" v={Math.abs(turn) < 0.3 ? 'Turn the head to test' : cur === 'uncal' ? 'Left eye rolls fully, right eye does not turn in' : s.doll[0] >= 1 ? 'Full: eyes roll against the turn' : s.doll[0] > 0 ? 'Weak' : 'Absent: eyes ride with the head'} />
        <Row k="Nail bed" v={press ? (s.weak === 'left' ? `Right: ${MOTOR.localizes}. Left: ${MOTOR[s.motor]}` : MOTOR[s.motor]) : 'Press to test'} />
      </div>
      {mode === 'guess' && <div className="mt-3"><Guess q={q} ask="Where is the lesion?" right={hidden} options={LESIONS.map((l) => ({ v: l, l: LES[l].short }))} /></div>}
      {show && <div className="mt-3"><Verdict tone={cur === 'metabolic' ? 'info' : cur === 'locked' ? 'warn' : 'stop'} title={LES[cur].n}>{LES[cur].why} <b>Next:</b> {LES[cur].next}</Verdict></div>}
      {mode === 'guess' && q.guess && <div className="mt-3"><NextBtn onClick={() => { q.next(); clear(); }} /></div>}
    </Frame>
  );
}

/* ───────────── 1b. Glasgow Coma Scale lab ───────────── */
const PART: Record<Part, string> = { e: 'Eyes', v: 'Voice', m: 'Movement' };
const MAX: Record<Part, number> = { e: 4, v: 5, m: 6 };
function GcsLab() {
  const [kid, setKid] = useState<Kid>('adult'); const [seed, setSeed] = useState(1); const [a, setA] = useState<Record<Part, number | 'nt' | null>>({ e: null, v: null, m: null }); const [done, setDone] = useState(false); const [n, setN] = useState(0); const [ok, setOk] = useState(0); const [pup, setPup] = useState<'0' | '1' | '2'>('0');
  const p = useMemo(() => gcsPatient(seed, kid), [seed, kid]);
  const reset = () => { setA({ e: null, v: null, m: null }); setDone(false); setPup('0'); };
  const parts: Part[] = ['e', 'v', 'm']; const right = (k: Part) => (p[k] === null ? 'nt' : p[k]);
  const ready = parts.every((k) => a[k] !== null); const score = parts.filter((k) => a[k] === right(k)).length; const sum = gcsSum(p.e, p.v, p.m);
  const say: Record<Part, string> = { e: p.eSay, v: p.vSay, m: p.mSay };
  return (
    <Frame id="gcs-lab" title="Score what you see" sub="Endless patients. Read each response, tap its rung, then check. NT means not testable." src={['nw-gcs', 'nw-gcskid', 'nw-gcsp']}>
      <Segmented value={kid} onChange={(v) => { setKid(v); reset(); }} options={[{ v: 'adult', l: 'Adult and older child' }, { v: 'infant', l: 'Baby' }]} />
      <div className="mt-3 flex items-baseline justify-between text-sm"><span className="font-semibold">{p.who}</span><span className="text-xs text-muted-foreground" aria-live="polite">{ok} of {n} parts right</span></div>
      <div className="mt-2 grid gap-3 md:grid-cols-3">
        {parts.map((k) => (
          <div key={k} className="min-w-0 rounded-xl border p-2.5">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{PART[k]}</div>
            <p className="mt-1 min-h-[3.5rem] text-sm">{say[k]}</p>
            <div className="space-y-1">
              {Array.from({ length: MAX[k] }, (_, i) => MAX[k] - i).map((pt) => (
                <button key={pt} type="button" disabled={done} aria-pressed={a[k] === pt} onClick={() => setA({ ...a, [k]: pt })} className={cn('flex w-full items-center gap-2 rounded-lg border px-2 py-1 text-left text-xs transition', a[k] === pt ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', done && right(k) === pt && 'border-emerald-500 ring-2 ring-emerald-500', done && a[k] === pt && right(k) !== pt && 'border-rose-500 ring-2 ring-rose-500')}>
                  <span className="flex h-5 shrink-0 items-center justify-center rounded text-[11px] font-bold text-white" style={{ width: 16 + pt * 5, background: `hsl(${(pt / MAX[k]) * 140} 60% 38%)` }}>{pt}</span>{done || n < 6 ? GCS_TEXT[kid][k][pt] : `rung ${pt}`}
                </button>
              ))}
              <button type="button" disabled={done} aria-pressed={a[k] === 'nt'} onClick={() => setA({ ...a, [k]: 'nt' })} className={cn('w-full rounded-lg border border-dashed px-2 py-1 text-left text-xs', a[k] === 'nt' ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', done && right(k) === 'nt' && 'border-emerald-500 ring-2 ring-emerald-500', done && a[k] === 'nt' && right(k) !== 'nt' && 'border-rose-500 ring-2 ring-rose-500')}>NT: cannot be tested</button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2"><Button disabled={!ready || done} onClick={() => { setDone(true); setN((v) => v + 3); setOk((v) => v + score); }}>Check</Button><NextBtn onClick={() => { setSeed((s) => s + 1); reset(); }} /></div>
      {done && (
        <div className="mt-3 space-y-3">
          <Verdict tone={score === 3 ? 'ok' : 'warn'} title={`${gcsWrite(p.e, p.v, p.m)}${sum === null ? ': no total' : `, total ${sum}`}`}>
            {p.trap ?? (sum !== null && sum <= 8 ? 'Eight or less is coma territory. Watch the airway: snoring, vomit, slow breaths. See Intubation.' : sum !== null && sum <= 12 ? 'Clearly altered. Find the cause and repeat the score: the change over 30 minutes says more than one number.' : 'Near normal is not normal. Say what is missing in words.')}
          </Verdict>
          {sum !== null && <div className="grid gap-3 sm:grid-cols-2"><Segmented label="Pupils that do not react to light" value={pup} onChange={setPup} options={[{ v: '0', l: 'None' }, { v: '1', l: 'One' }, { v: '2', l: 'Both' }]} /><Stat label={`GCS-Pupils = ${sum} - ${pup}`} value={gcsPupils(sum, Number(pup))} tone={gcsPupils(sum, Number(pup)) <= 8 ? RED : undefined} /></div>}
          {n >= 6 && <p className="text-xs text-muted-foreground">From now on the words are hidden until you check.</p>}
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 1c. confused: what next ───────────── */
const LINK: Partial<Record<string, { id: string; l: string }>> = { 'low-sugar': { id: 'glucose-hormones', l: 'Glucose doses' }, 'toddler-sugar': { id: 'glucose-hormones', l: 'Glucose doses' }, co2: { id: 'asthma-copd', l: 'Asthma and COPD' }, subdural: { id: 'head-injury', l: 'Head injury' }, 'infant-head': { id: 'child-protection', l: 'Child protection' }, meningitis: { id: 'meningitis', l: 'Meningitis' }, 'silent-seizure': { id: 'seizure', l: 'Seizure' }, intussusception: { id: 'child-vomiting', l: 'The vomiting child' }, delirium: { id: 'agitation-capacity', l: 'Agitation' } };
function ConfusionCauses() {
  const q = useQuiz<Step>(1); const c = useMemo(() => confusedCase(q.seed), [q.seed]);
  const opts = useMemo(() => shuffle([c.step, ...c.others], q.seed * 3 + 1), [c, q.seed]); const link = LINK[c.key];
  const low = c.v.spo2 < 92;
  return (
    <Frame id="confusion-causes" title="Confused: what now?" sub="Thirteen kinds of patient, new numbers each time. Choose the one next step." src={['nw-coma', 'nw-kidcoma', 'nw-gedct']}>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="min-w-0"><Monitor v={c.v} seed={q.seed} alarm={{ spo2: low, rr: c.v.rr <= 10, temp: c.v.tempC >= 38.5 }} label={`Monitor: ${c.who}`} /></div>
        <div className="min-w-0">
          <div className="font-semibold">{c.who}</div><p className="mt-1 text-sm">{c.story}</p>
          <div className="mt-2 rounded-xl bg-muted/50 px-3 py-1">{c.labs.map(([k, v, f]) => <div key={k} className="flex justify-between gap-2 border-b py-1 text-sm last:border-0"><span className="text-muted-foreground">{k}</span><span className="font-semibold tabular-nums" style={{ color: f ? RED : undefined }}>{v}{f ? (f === 'high' ? ' (high)' : ' (low)') : ''}</span></div>)}</div>
        </div>
      </div>
      <div className="mt-3"><Guess q={q} ask="Next step?" right={c.step} options={opts.map((o) => ({ v: o, l: STEP[o] }))} /></div>
      {q.guess && <div className="mt-3 space-y-3"><Verdict tone={q.guess === c.step ? 'ok' : 'warn'} title={STEP[c.step]}>{c.why}{link && <> <Go id={link.id}>{link.l}</Go></>}</Verdict><Cite ids={c.src} /><NextBtn onClick={q.next} /></div>}
    </Frame>
  );
}

/* ───────────── 2a. weakness map ───────────── */
const SITES: Site[] = ['brain', 'cord', 'horn', 'root', 'cauda', 'nerve', 'junction', 'muscle'];
const SITE: Record<Site, { n: string; time: string; think: string; test: string; why: string; go?: { id: string; l: string } }> = {
  brain: { n: 'Brain, one half', time: 'seconds (stroke), days (abscess, tumor)', think: 'Stroke, bleed, abscess, tumor, after a seizure', test: 'Glucose, CT and vessel imaging', why: 'The motor path crosses in the brainstem, so a right-brain lesion weakens the LEFT face, arm and leg. The forehead gets wires from both halves and is spared.', go: { id: 'stroke', l: 'Stroke' } },
  cord: { n: 'Spinal cord', time: 'minutes (bleed), hours to days (abscess, myelitis), weeks (tumor)', think: 'Pressure from disc, pus, blood or tumor; myelitis; injury', test: 'MRI of the whole spine now, bladder scan', why: 'Everything below the break is cut off on both sides: power, feeling, bladder. Brisk reflexes come later; in the first days cord shock makes the legs limp.', go: { id: 'back-pain', l: 'Back pain' } },
  horn: { n: 'Front horn of the cord', time: 'hours to days, after a cold', think: 'Acute flaccid myelitis, polio, West Nile virus', test: 'MRI of the cord, stool and airway swabs, report it', why: 'Only the motor cells die. The limb is limp and without reflexes, but feeling is normal. Usually one-sided.' },
  root: { n: 'One nerve root (L5 here)', time: 'sudden or days, with shooting pain', think: 'Disc, shingles, tumor', test: 'None in week one if mild and stable', why: 'One strip of skin and the muscles of that root: big toe and foot up. The knee and ankle jerks belong to L4 and S1, so they stay.', go: { id: 'back-pain', l: 'Back pain' } },
  cauda: { n: 'Cauda equina, the roots below the cord', time: 'hours to days', think: 'Large disc, abscess, tumor, blood', test: 'MRI within hours, bladder scan', why: 'Many roots at once: numb saddle, silent full bladder, lost ankle jerks, limp feet on both sides. No brisk reflexes: these are nerves, not cord.', go: { id: 'back-pain', l: 'Back pain' } },
  nerve: { n: 'Many nerves (Guillain-Barré)', time: 'days, peak within 4 weeks', think: 'Guillain-Barré syndrome, tick paralysis (faster, feeling normal)', test: 'Vital capacity and NIF, scalp check, then spinal fluid', why: 'The longest nerves fail first, so it climbs from the feet. Reflexes vanish early. Feeling tingles more than it is lost.' },
  junction: { n: 'Nerve to muscle junction', time: 'hours (botulism), weeks (myasthenia)', think: 'Myasthenia, botulism, some drugs', test: 'Pupils, ice on the lid, vital capacity', why: 'Muscles in constant use fail first: lids, eyes, jaw, throat. The wires are fine, so reflexes and feeling are normal. Wide slow pupils and dry mouth say botulism.' },
  muscle: { n: 'Muscle', time: 'hours (potassium), weeks (inflammation)', think: 'Low or high potassium, myositis, muscle breakdown, thyroid', test: 'Potassium, ECG, creatine kinase, urine color', why: 'Big muscles near the trunk go first: cannot rise from a chair or lift the arms. Feeling is normal and reflexes last till late.', go: { id: 'potassium', l: 'Potassium' } },
};
const GROUP: Record<string, Grp> = { forehead: 'face', cheeks: 'face', midface: 'face', chin: 'face', axilla: 'armProx', armF: 'armProx', antecubital: 'armProx', forearmF: 'armDist', wrist: 'armDist', palm: 'armDist', chest: 'trunk', abdomen: 'trunk', thighF: 'legProx', knee: 'legProx', shin: 'legDist', ankle: 'legDist', foot: 'legDist' };
const LEVEL_AT: Record<string, number> = { C4: 0.02, C6: 0.08, T1: 0.12, T4: 0.32, T10: 0.74, L1: 0.98 };
/** The front mannequin with each side colored on its own. */
function SideBody({ kind, x, site }: { kind: 'power' | 'numb'; x: Neuro; site: Site | null }) {
  const R = useMemo(() => regions('adult', 'front'), []);
  const tone = kind === 'power' ? 350 : 215; const src = x[kind];
  const val = (g: Grp, side: 0 | 1) => (kind === 'power' ? (5 - src[g][side]) / 5 : src[g][side]);
  const col = (k: number) => (k > 0.02 ? `hsl(${tone} 72% ${Math.round(74 - 28 * k)}%)` : 'hsl(var(--muted))');
  const trunkS = R.filter((r) => r.id === 'chest' || r.id === 'abdomen').flatMap((r) => r.shapes).flatMap((s) => (s.t === 'r' ? [s] : [])); const top = Math.min(...trunkS.map((s) => s.y)), bot = Math.max(...trunkS.map((s) => s.y + s.h)); const tx = Math.min(...trunkS.map((s) => s.x)), tw = Math.max(...trunkS.map((s) => s.w));
  const cut = x.level ? top + (bot - top) * (LEVEL_AT[x.level] ?? 0) : null;
  const name = kind === 'power' ? 'Power lost, by side' : 'Feeling lost, by side';
  return (
    <svg viewBox={`-22 0 ${BODY_W + 44} ${BODY_H + 16}`} className="mx-auto h-auto w-full max-w-[210px]" role="img" aria-label={name}>
      <title>{name}</title>
      {R.map((r) => {
        const g = GROUP[r.id];
        return (
          <g key={r.id} stroke="hsl(var(--foreground))" strokeOpacity={0.35} strokeWidth={0.6}>
            {r.shapes.map((s, i) => {
              const pair = r.shapes.length === 2; const spare = r.id === 'forehead' && site === 'brain' && kind === 'power';
              const v = (side: 0 | 1) => { if (r.id === 'groin') return kind === 'numb' && x.saddle ? 1 : 0; if (!g || spare) return 0; if (x.level && g === 'trunk') return 0; return val(g, side); };
              const k = v(pair ? (i as 0 | 1) : 0); const k2 = pair ? k : v(1); const tr = s.rot ? `rotate(${s.rot[0]} ${s.rot[1]} ${s.rot[2]})` : undefined;
              return s.t === 'r'
                ? <g key={i} transform={tr}><rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} fill={col(k)} />{!pair && k2 !== k && <rect x={s.x + s.w / 2} y={s.y} width={s.w / 2} height={s.h} rx={Math.min(s.rx, 2)} fill={col(k2)} />}</g>
                : <g key={i} transform={tr}><ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill={col(k)} />{!pair && k2 !== k && <path d={`M${s.cx},${s.cy - s.ry} A${s.rx},${s.ry} 0 0 1 ${s.cx},${s.cy + s.ry}Z`} fill={col(k2)} />}</g>;
            })}
          </g>
        );
      })}
      {cut !== null && cut < bot - 3 && val('trunk', 0) > 0 && <rect x={tx + 1.5} y={cut} width={tw - 3} height={bot - cut} rx={4} fill={col(kind === 'numb' ? 1 : val('trunk', 0))} />}
      {cut !== null && <g><path d={`M0,${cut} H${BODY_W}`} stroke={AMBER} strokeWidth={1.6} strokeDasharray="4 3" />{kind === 'numb' && <text x={BODY_W + 2} y={cut + 4} fontSize={11} fontWeight={700} fill={AMBER}>{x.level}</text>}</g>}
      {kind === 'power' && ([['armProx', 78], ['armDist', 122], ['legProx', 158], ['legDist', 208]] as [Grp, number][]).map(([g, y]) => ([0, 1] as const).map((side) => <text key={`${g}${side}`} x={side ? BODY_W + 18 : -18} y={y} textAnchor={side ? 'end' : 'start'} fontSize={12} fontWeight={700} fill={x.power[g][side] < 5 ? RED : 'currentColor'}>{x.power[g][side]}</text>))}
      <text x={-20} y={BODY_H + 12} fontSize={9.5} fill="currentColor" className="text-muted-foreground">right</text><text x={BODY_W + 20} y={BODY_H + 12} textAnchor="end" fontSize={9.5} fill="currentColor" className="text-muted-foreground">left</text>
    </svg>
  );
}
function Wiring({ site, onPick }: { site: Site | null; onPick?: (s: Site) => void }) {
  const at: Record<Site, [number, number, string]> = { brain: [44, 34, 'brain'], cord: [44, 92, 'cord'], horn: [112, 92, 'front horn'], root: [172, 92, 'root'], cauda: [44, 142, 'cauda'], nerve: [226, 92, 'nerve'], junction: [270, 92, 'junction'], muscle: [312, 62, 'muscle'] };
  const dot = (s: Site) => { const [x, y] = at[s]; const on = site === s; return (
    <g key={s} {...(onPick ? { role: 'button', tabIndex: 0, 'aria-label': `Put the lesion at: ${SITE[s].n}`, 'aria-pressed': on, className: 'cursor-pointer outline-none', onClick: () => onPick(s), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(s); } } } : {})}>
      <circle cx={x} cy={y} r={13} fill={on ? RED : 'hsl(var(--background))'} stroke={on ? RED : 'hsl(var(--primary))'} strokeWidth={2} />
      {on ? <path d={`M${x - 5},${y - 5} l10,10 M${x + 5},${y - 5} l-10,10`} stroke="#fff" strokeWidth={2.6} strokeLinecap="round" /> : <circle cx={x} cy={y} r={3.5} fill="hsl(var(--primary))" />}
    </g>
  ); };
  return (
    <svg viewBox="0 0 340 168" className="h-auto w-full" role={onPick ? 'group' : 'img'} aria-label="The motor path from brain to muscle">
      <title>{'The motor path from brain to muscle'}</title>
      <path d="M10,36 C8,8 80,8 78,36 C76,54 56,54 50,60 L38,60 C32,54 12,54 10,36Z" fill="hsl(18 45% 78%)" stroke="hsl(18 35% 45%)" />
      <path d="M44,60 V126" stroke="hsl(42 50% 62%)" strokeWidth={15} /><path d="M36,126 V162 M41,126 V164 M47,126 V164 M52,126 V162" stroke="hsl(42 50% 58%)" strokeWidth={2.6} />
      <ellipse cx={112} cy={92} rx={32} ry={25} fill="hsl(42 55% 80%)" stroke="hsl(42 35% 45%)" /><path d="M94,76 L106,90 L118,90 L130,76 L122,96 L132,110 L117,100 L107,100 L92,110 L102,96Z" fill="hsl(12 25% 62%)" />
      <path d="M52,92 H80" stroke="currentColor" strokeOpacity={0.4} strokeDasharray="3 3" /><path d="M132,106 Q152,112 172,92 H270" stroke="hsl(42 60% 52%)" strokeWidth={4} fill="none" />
      <path d="M284,30 C276,60 284,100 298,132 C318,120 336,86 326,30 C314,22 296,22 284,30Z" fill="hsl(5 60% 64%)" stroke="hsl(5 45% 40%)" />{[0, 1, 2, 3].map((i) => <path key={i} d={`M${292 + i * 9},30 Q${288 + i * 8},76 ${298 + i * 3},126`} stroke="hsl(5 45% 40%)" strokeOpacity={0.4} fill="none" />)}
      {SITES.map(dot)}
      <g fontSize={10.5} fill="currentColor" className="text-muted-foreground"><text x={84} y={22}>brain</text><text x={64} y={74}>cord</text><text x={112} y={132} textAnchor="middle">front horn</text><text x={172} y={122} textAnchor="middle">root</text><text x={224} y={122} textAnchor="middle">nerve</text><text x={270} y={150} textAnchor="middle">junction</text><path d="M270,138 V108" stroke="currentColor" strokeOpacity={0.4} /><text x={282} y={18}>muscle</text><text x={64} y={158}>cauda equina</text></g>
    </svg>
  );
}
const plus = (v: number) => (v === 0 ? '0' : `${v}+`);
function Reflexes({ x }: { x: Neuro }) {
  return (
    <div className="grid grid-cols-3 gap-2 text-center text-sm">
      {([['Biceps', x.reflex.biceps], ['Knee', x.reflex.knee], ['Ankle', x.reflex.ankle]] as [string, [number, number]][]).map(([l, p]) => <div key={l} className="rounded-xl bg-muted/50 px-1 py-1.5"><div className="text-xs text-muted-foreground">{l}: R, L</div><div className="font-bold tabular-nums">{([0, 1] as const).map((i) => <span key={i} className="px-1.5" style={{ color: p[i] === 0 || p[i] >= 3 ? RED : undefined }}>{plus(p[i])}</span>)}</div></div>)}
    </div>
  );
}
function WeaknessMap() {
  const [mode, setMode] = useState<'explore' | 'guess'>('explore'); const [site, setSite] = useState<Site>('cord'); const [lv, setLv] = useState(3); const [early, setEarly] = useState(false);
  const q = useQuiz<Site>(1); const hid = shuffle(SITES, 9 + Math.floor((q.seed - 1) / SITES.length))[(q.seed - 1) % SITES.length] ?? 'nerve';
  const cur = mode === 'explore' ? site : hid; const level = mode === 'explore' ? lv : (q.seed * 7) % CORD.length; const x = neuro(cur, level, mode === 'explore' ? early : q.seed % 3 === 0); const show = mode === 'explore' || !!q.guess; const I = SITE[cur];
  const toe = x.toes[0] === x.toes[1] ? `both ${x.toes[0] === 'mute' ? 'silent' : x.toes[0]}` : `right ${x.toes[0]}, left ${x.toes[1]}`;
  return (
    <Frame id="weakness-map" title="Break the wire" sub="Put the lesion anywhere from brain to muscle and read the body. Then work backward." src={['nw-cord', 'nw-gbs10', 'nw-bot']}>
      <Segmented value={mode} onChange={setMode} options={[{ v: 'explore', l: 'Move the break' }, { v: 'guess', l: 'Find the break' }]} />
      <div className="mt-3"><Wiring site={show ? cur : null} onPick={mode === 'explore' ? setSite : undefined} /></div>
      {mode === 'explore' && <div className="mt-2 flex flex-wrap gap-1.5">{SITES.map((s) => <Chip key={s} on={site === s} onClick={() => setSite(s)}>{SITE[s].n.split(',')[0].split(' (')[0]}</Chip>)}</div>}
      {mode === 'explore' && (site === 'cord' || site === 'brain') && <div className="mt-3 grid gap-3 sm:grid-cols-2">{site === 'cord' && <Slider label={`Cord level: ${CORD[lv]}`} value={lv} min={0} max={CORD.length - 1} onChange={setLv} hint={lv === 0 ? 'C3 to C5 drive the diaphragm: breathing fails' : 'Left is higher'} />}<Toggle label="First hours to days" hint="Reflexes are low before they turn brisk" on={early} onChange={setEarly} /></div>}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="min-w-0"><div className="text-center text-xs font-semibold">Power, 0 to 5</div><SideBody kind="power" x={x} site={cur} /></div>
        <div className="min-w-0"><div className="text-center text-xs font-semibold">Feeling lost</div><SideBody kind="numb" x={x} site={cur} /></div>
      </div>
      <div className="mt-3"><Reflexes x={x} /></div>
      <div className="mt-2 rounded-xl bg-muted/50 px-3 py-1"><Row k="Big toes" v={toe} /><Row k="Bladder" v={x.bladder} /><Row k="Face" v={x.power.face[0] === 5 && x.power.face[1] === 5 ? 'normal' : cur === 'brain' ? 'left lower half weak, forehead moves' : cur === 'junction' ? 'lids droop, eyes and jaw tire' : 'weak on both sides'} /><Row k="Onset" v={I.time} /></div>
      {mode === 'guess' && <div className="mt-3"><Guess q={q} ask="Where is the break?" right={hid} options={SITES.map((s) => ({ v: s, l: SITE[s].n.split(' (')[0] }))} /></div>}
      {show && <div className="mt-3"><Verdict tone={cur === 'cord' || cur === 'cauda' || cur === 'brain' ? 'stop' : cur === 'root' ? 'info' : 'warn'} title={I.n}>{I.why}<br /><b>Think:</b> {I.think}. <b>First test:</b> {I.test}. {I.go && <Go id={I.go.id}>{I.go.l}</Go>}</Verdict></div>}
      {mode === 'guess' && q.guess && <div className="mt-3"><NextBtn onClick={q.next} /></div>}
    </Frame>
  );
}

/* ───────────── 2b. breathing reserve ───────────── */
function BreathReserve() {
  const [kg, setKg] = useState(70); const [start, setStart] = useState(38); const [fall, setFall] = useState(60); const [h, setH] = useState(6); const [push, setPush] = useState(60);
  const [days, setDays] = useState(3); const [bulb, setBulb] = useState(true); const [mrc, setMrc] = useState(38);
  const cnt = useClock({ rate: 2, max: 60 });
  const vc = vcAt(start, fall, h); const pull = pullAt(vc); const target = countAt(vc); const lost = start > 0 ? ((start - vc) / start) * 100 : 0; const r = rule203040(vc, pull, push, lost);
  const hours = Array.from({ length: 49 }, (_, i) => i); const alarm = hours.find((x) => { const v = vcAt(start, fall, x); return v < 20 || ((start - v) / start) * 100 > 30; }); const sat = round(clamp(vc >= 10 ? 98 - Math.max(0, 14 - vc) * 0.4 : 96 - (10 - vc) * 2.2, 70, 98)); const co2 = round(clamp(vc >= 15 ? 40 : 40 + (15 - vc) * 3, 38, 90));
  const eg = egris(days, bulb, mrc); const band = egrisBand(eg); const counted = Math.min(target, Math.floor(cnt.t));
  const set = (v: { kg: number; start: number; fall: number; h: number }) => { setKg(v.kg); setStart(v.start); setFall(v.fall); setH(v.h); cnt.reset(); };
  return (
    <Frame id="breath-reserve" title="Will the breathing hold?" sub="Guillain-Barré over 48 hours. Move the clock: the reserve falls long before the saturation does." src={['nw-lawn', 'nw-eannps', 'nw-egrisval']}>
      <Presets onPick={set} items={[{ l: 'Slow, strong', v: { kg: 64, start: 55, fall: 10, h: 24 } }, { l: 'Fast fall', v: { kg: 80, start: 42, fall: 90, h: 9 } }, { l: 'Arrives late', v: { kg: 58, start: 21, fall: 40, h: 4 } }, { l: 'Teen, 45 kg', v: { kg: 45, start: 50, fall: 50, h: 16 } }]} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <Plot w={340} h={220} x={[0, 48]} y={[0, 70]} xLabel="hours since arrival" yLabel="vital capacity, mL/kg" xTicks={[0, 12, 24, 36, 48]} yTicks={[0, 10, 20, 40, 60]} title="Vital capacity over 48 hours">
            {(sx, sy) => <g>
              <rect x={sx(0)} y={sy(20)} width={sx(48) - sx(0)} height={sy(0) - sy(20)} fill={RED} fillOpacity={0.12} /><path d={`M${sx(0)},${sy(20)} H${sx(48)}`} stroke={RED} strokeWidth={1.6} strokeDasharray="5 3" /><text x={sx(1)} y={sy(20) - 4} fontSize={10.5} fill={RED}>20: intensive care, plan the airway</text>
              <path d={`M${sx(0)},${sy(10)} H${sx(48)}`} stroke={RED} strokeWidth={1.6} /><text x={sx(1)} y={sy(10) + 12} fontSize={10.5} fill={RED}>10: ventilator almost certain</text>
              <path d={pathOf(hours.map((x) => [x, Math.min(70, vcAt(start, fall, x))]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.6} />
              {alarm !== undefined && <g><path d={`M${sx(alarm)},${sy(0)} V${sy(68)}`} stroke={AMBER} strokeWidth={1.6} /><text x={clamp(sx(alarm) + 4, 48, 250)} y={sy(64)} fontSize={10.5} fontWeight={700} fill={AMBER}>rule fires: hour {alarm}</text></g>}
              <circle cx={sx(h)} cy={sy(Math.min(70, vc))} r={6} fill={BLUE} stroke="#fff" strokeWidth={1.5} />
            </g>}
          </Plot>
          <Slider label="Hours since arrival" value={h} min={0} max={48} unit=" h" onChange={(v) => { setH(v); cnt.reset(); }} />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-3 gap-2"><Stat label="Vital capacity" value={`${round(vc * kg / 1000, 2)} L`} tone={r.vc ? RED : undefined} /><Stat label="mL/kg" value={round(vc, 1)} tone={r.vc ? RED : undefined} /><Stat label="NIF, cm H2O" value={`-${pull}`} tone={r.pull ? RED : undefined} /><Stat label="Lost since start" value={`${round(lost)}%`} tone={r.fall ? RED : undefined} /><Stat label="SpO2" value={`${sat}%`} tone={sat < 92 ? RED : GREEN} /><Stat label="PCO2, mmHg" value={co2} tone={co2 > 45 ? RED : GREEN} /></div>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border p-3"><div className="w-16 text-center text-4xl font-bold tabular-nums" aria-live="polite">{counted}</div><div className="min-w-0 flex-1 text-sm">{counted >= target ? (target < 20 ? 'Out of air. Under 20 is a warning.' : 'Good reserve: 20 or more.') : 'One deep breath, then count aloud, two a second.'}<div className="mt-1.5 flex gap-2"><Button variant="soft" onClick={() => { if (counted >= target) cnt.setT(0); cnt.setRunning(!cnt.running); }}>{cnt.running && counted < target ? 'Pause' : 'Count'}</Button><Button variant="ghost" onClick={() => { cnt.setRunning(false); cnt.setT(target); }}>Show</Button></div></div></div>
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><Slider label="Weight" value={kg} min={20} max={130} unit=" kg" onChange={setKg} /><Slider label="Vital capacity on arrival" value={start} min={12} max={70} unit=" mL/kg" onChange={setStart} /><Slider label="Fall per day" value={fall} min={0} max={100} step={5} unit="%" onChange={setFall} /><Slider label="Push out (MEP)" value={push} min={10} max={120} step={5} unit=" cm H2O" onChange={setPush} /></div>
      <div className="mt-3"><Verdict tone={vc <= 10 ? 'stop' : r.any ? 'warn' : 'ok'} title={vc <= 10 ? 'Ventilator now, planned and calm' : r.any ? `Rule fires: ${[r.vc && 'vital capacity under 20', r.pull && 'pull weaker than 30', r.push && 'push weaker than 40', r.fall && 'lost over 30%'].filter(Boolean).join(', ')}` : 'No limit crossed: repeat every few hours'}>{r.any ? (sat >= 95 ? `Saturation still reads ${sat}%. Do not let it reassure you.` : 'Saturation is falling: this is late.') : 'Watch voice, cough, swallowing and neck strength too: a patient who cannot lift the head off the pillow is close.'} The curve, NIF, count and gases here are a drawn model; the lines are from the papers.</Verdict></div>
      <div className="mt-4 rounded-xl border p-3">
        <div className="text-sm font-semibold">EGRIS: chance of a ventilator in week one</div>
        <div className="mt-2 grid gap-3 sm:grid-cols-3"><Slider label="Days from onset to arrival" value={days} min={0} max={14} onChange={setDays} /><Slider label="Limb power sum (12 groups)" value={mrc} min={0} max={60} unit=" / 60" onChange={setMrc} /><Toggle label="Face or throat weak" on={bulb} onChange={setBulb} /></div>
        <svg viewBox="0 0 340 58" className="mt-2 h-auto w-full" role="img" aria-label="EGRIS bands"><title>{'EGRIS bands'}</title>{[[0, 3, GREEN, '4%'], [3, 2, AMBER, '24%'], [5, 3, RED, '65%']].map(([s, w, c, l]) => <g key={String(l)}><rect x={10 + Number(s) * 40} y={20} width={Number(w) * 40 - 3} height={20} rx={5} fill={String(c)} /><text x={10 + Number(s) * 40 + (Number(w) * 40) / 2} y={34} textAnchor="middle" fontSize={12} fontWeight={700} fill="#fff">{String(l)}</text></g>)}{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <text key={i} x={29 + i * 40} y={53} textAnchor="middle" fontSize={10} fill="currentColor">{i}</text>)}<path d={`M${29 + eg * 40},18 l-6,-10 h12Z`} fill="currentColor" /></svg>
        <p className="text-sm" aria-live="polite"><b>{eg} of 7, {band.l} risk: about {band.p}%.</b> From Dutch patients over 6 years; too high for Europe and North America in a later check.</p>
      </div>
    </Frame>
  );
}

/* ───────────── 2c. bedside weakness cases ───────────── */
const WEAKS = Object.keys(WEAK) as Weak[];
function BedsideWeak() {
  const q = useQuiz<Weak>(1); const [move, setMove] = useState<string | null>(null); const [mOk, setMOk] = useState(0);
  const c = useMemo(() => weakCase(q.seed), [q.seed]); const moves = useMemo(() => shuffle([c.first, ...c.firstWrong], q.seed * 5 + 2), [c, q.seed]);
  const opts = useMemo(() => { const o = shuffle(WEAKS.filter((w) => w !== c.dx), q.seed * 7 + 1).slice(0, 4); return shuffle([c.dx, ...o], q.seed + 77); }, [c.dx, q.seed]);
  return (
    <Frame id="bedside-weak" title="Weak at the bedside" sub="Name the disease, then make the first move. New patients without end." src={['nw-gbs10', 'nw-bot', 'nw-crisis', 'nw-tick']}>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="min-w-0"><div className="font-semibold">{c.who}</div><p className="mt-1 text-sm">{c.story}</p></div>
        <div className="min-w-0 rounded-xl bg-muted/50 px-3 py-1">{c.exam.map(([k, v]) => <Row key={k} k={k} v={v} />)}</div>
      </div>
      <div className="mt-3"><Guess q={q} ask="1. Which disease?" right={c.dx} options={opts.map((w) => ({ v: w, l: WEAK[w] }))} /></div>
      {q.guess && (
        <div className="mt-3 space-y-3">
          <p className="text-sm"><b>{WEAK[c.dx]}.</b> {c.why}</p>
          <div><div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">2. First move?</span><span className="text-xs text-muted-foreground">{mOk} moves right</span></div><div className="flex flex-wrap gap-1.5">{moves.map((m) => <Chip key={m} on={move === m} disabled={!!move} tone={move ? (m === c.first ? 'right' : m === move ? 'wrong' : undefined) : undefined} onClick={() => { setMove(m); if (m === c.first) setMOk((v) => v + 1); }}>{m}</Chip>)}</div></div>
          {move && <><Verdict tone={move === c.first ? 'ok' : 'warn'} title={c.first}><b>Trap:</b> {c.trap}</Verdict><Cite ids={c.src} /><NextBtn onClick={() => { q.next(); setMove(null); }} /></>}
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 2d. face: nerve or brain ───────────── */
type Act = 'rest' | 'brow' | 'shut' | 'smile';
type FaceDx = 'bell' | 'stroke' | 'lyme' | 'zoster';
function Face({ act, dx }: { act: Act; dx: FaceDx }) {
  const nerve = dx !== 'stroke'; // weak side: patient's left, drawn on the right
  const lift = (s: 0 | 1) => (act === 'brow' && (s === 0 || !nerve) ? 11 : 0) - (s === 1 && nerve ? 4 : 0);
  const eye = (s: 0 | 1, cx: number) => { const shut = act === 'shut'; const open = shut ? (s === 0 ? 0 : nerve ? 0.45 : 0.06) : s === 1 && nerve ? 1.1 : 0.9; const h = 13 * open; return (
    <g key={s}><path d={`M${cx - 24},92 Q${cx},${92 - h * 1.5} ${cx + 24},92 Q${cx},${92 + h * 1.1} ${cx - 24},92Z`} fill="#fdfbf7" stroke="hsl(24 30% 25%)" strokeWidth={1.8} />{open > 0.6 && <circle cx={cx} cy={91} r={7.5} fill="hsl(24 40% 26%)" />}{shut && s === 1 && nerve && <path d={`M${cx - 7},${92 - h * 0.6} a7,5 0 0 0 14,0Z`} fill="hsl(24 40% 26%)" />}
      <path d={`M${cx - 25},${70 - lift(s) + (s ? 2 : 4)} Q${cx},${60 - lift(s)} ${cx + 25},${70 - lift(s) + (s ? 4 : 2)}`} stroke="hsl(24 35% 20%)" strokeWidth={5.5} strokeLinecap="round" fill="none" />
      {act === 'brow' && (s === 0 || !nerve) && [0, 1, 2].map((i) => <path key={i} d={`M${cx - 22},${45 - i * 6} q22,-5 44,0`} stroke="hsl(24 35% 30%)" strokeOpacity={0.6} strokeWidth={1.6} fill="none" />)}</g>
  ); };
  const r = act === 'smile' ? -13 : 0; const l = act === 'smile' ? 5 : 6; const wide = act === 'smile' ? 44 : 32;
  return (
    <svg viewBox="0 0 340 226" className="h-auto w-full rounded-lg bg-muted/40" role="img" aria-label="Flat face chart, seen from in front">
      <title>{'Flat face chart, seen from in front'}</title>
      <path d="M92,92 C84,-14 256,-14 248,92 C250,160 212,212 170,214 C128,212 90,160 92,92Z" fill="hsl(24 42% 62%)" stroke="hsl(24 30% 35%)" strokeWidth={1.6} />
      <path d="M90,88 q-14,4 -8,30 q4,10 12,8Z M250,88 q14,4 8,30 q-4,10 -12,8Z" fill="hsl(24 42% 58%)" stroke="hsl(24 30% 35%)" />
      {dx === 'zoster' && [[254, 98], [258, 106], [252, 113], [257, 118]].map(([x, y]) => <circle key={y} cx={x} cy={y} r={3} fill="hsl(350 60% 60%)" stroke="#fff" strokeWidth={0.8} />)}
      {eye(0, 134)}{eye(1, 206)}
      <path d="M170,98 q-9,26 -5,32 q5,4 10,0" stroke="hsl(24 30% 35%)" strokeWidth={2} fill="none" />
      <path d={`M${134 - (act === 'smile' ? 2 : 0)},${136 + r * 0.6} Q140,150 136,164`} stroke="hsl(24 30% 35%)" strokeWidth={1.8} fill="none" /><path d="M208,140 Q206,150 206,160" stroke="hsl(24 30% 35%)" strokeOpacity={0.35} strokeWidth={1.2} fill="none" />
      <path d={`M${170 - wide},${170 + r} Q170,${172 + (act === 'smile' ? 10 : 0)} ${170 + 32},${170 + l}`} stroke="hsl(350 45% 38%)" strokeWidth={5} strokeLinecap="round" fill="none" />
      {act === 'shut' && nerve && <path d="M286,60 L234,86 m9,-9 l-9,9 l12,2" stroke={RED} strokeWidth={2.4} fill="none" />}{act === 'brow' && <path d="M286,40 L236,54 m10,-8 l-10,8 l12,4" stroke={nerve ? RED : GREEN} strokeWidth={2.4} fill="none" />}
      <g fontSize={11} fill="currentColor"><text x={8} y={18}>patient’s right</text><text x={332} y={18} textAnchor="end">patient’s left</text>{act === 'brow' && <text x={332} y={36} textAnchor="end" fontWeight={700} fill={nerve ? RED : GREEN}>{nerve ? 'does not lift' : 'lifts'}</text>}{act === 'shut' && nerve && <text x={332} y={56} textAnchor="end" fontWeight={700} fill={RED}>will not shut</text>}</g>
    </svg>
  );
}
const FACE: Record<FaceDx, { l: string; clue: string[]; why: string }> = {
  bell: { l: 'Bell palsy', clue: ['Woke with it. Pain behind the ear, sounds are too loud.', 'Food tastes odd since yesterday. Eye waters.', 'Pregnant, 33 weeks. Came on over a day.'], why: 'The whole left half is weak, forehead too, and nothing else is wrong. Steroid within 72 hours, protect the eye.' },
  stroke: { l: 'Stroke pathway', clue: ['Began 50 minutes ago. Left arm drifts.', 'Speech is slurred. Drops things from the left hand.', 'Sudden, at breakfast. Bumps into the left door frame.'], why: 'The forehead still lifts: the brain wires it from both halves. Any arm, speech, eye or balance sign means the same. Glucose, CT, stroke call.' },
  lyme: { l: 'Test and treat for Lyme', clue: ['August. Back from camp in Connecticut. Fever and headache last week.', 'July. Lives in Pennsylvania. Tired, sore knees, fever, then the face.', 'September. Large round rash on the thigh 3 weeks ago.'], why: 'Whole half weak, plus season, place and a feverish week: Lyme caused 27 to 34% of facial palsy in children where it is common. Serology and doxycycline.' },
  zoster: { l: 'Shingles of the ear', clue: ['Severe ear pain. The room spins.', 'Hearing is down on that side.', 'Burning ear for 3 days before the face fell.'], why: 'Blisters in the ear with a whole-half palsy: Ramsay Hunt syndrome. This is not Bell palsy: it needs antiviral treatment and an ENT visit the same day.' },
};
const FDX = Object.keys(FACE) as FaceDx[];
function FaceWeak() {
  const [act, setAct] = useState<Act>('brow'); const q = useQuiz<FaceDx>(1); const [age, setAge] = useState(34); const [hrs, setHrs] = useState(20); const [kg, setKg] = useState(24); const [shut, setShut] = useState(false);
  const dx = shuffle(FDX, 3 + Math.floor((q.seed - 1) / 4))[(q.seed - 1) % 4] ?? 'bell'; const clue = FACE[dx].clue[(q.seed * 5) % 3]; const taper = bellTaper(); const child = age < 16;
  return (
    <Frame id="face-weak" title="Half a face: nerve or brain?" sub="Give the commands, look at the forehead, read the clue. Then plan the treatment." src={['nw-bellaao', 'nw-engstrom', 'nw-lymekid', 'nw-lymerx']}>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="min-w-0"><Face act={act} dx={dx} /><div className="mt-2"><Segmented value={act} onChange={setAct} options={[{ v: 'rest', l: 'At rest' }, { v: 'brow', l: 'Lift brows' }, { v: 'shut', l: 'Shut eyes' }, { v: 'smile', l: 'Show teeth' }]} /></div></div>
        <div className="min-w-0 space-y-3"><p className="rounded-xl bg-muted/50 p-3 text-sm">{clue}</p><Guess q={q} ask="What do you do with this face?" right={dx} options={FDX.map((d) => ({ v: d, l: FACE[d].l }))} />{q.guess && <><Verdict tone={dx === 'stroke' ? 'stop' : 'info'} title={FACE[dx].l}>{FACE[dx].why} {dx === 'stroke' && <Go id="stroke">Stroke</Go>}</Verdict><NextBtn l="Next face" onClick={() => { q.next(); setAct('brow'); }} /></>}</div>
      </div>
      <div className="mt-4 rounded-xl border p-3">
        <div className="text-sm font-semibold">Bell palsy: the plan</div>
        <div className="mt-2 grid gap-3 sm:grid-cols-2"><Slider label="Age" value={age} min={1} max={90} unit=" years" onChange={setAge} /><Slider label="Hours since it began" value={hrs} min={1} max={168} unit=" h" onChange={setHrs} />{child && <Slider label="Weight (for a Lyme dose)" value={kg} min={8} max={80} unit=" kg" onChange={setKg} />}<Toggle label="Eye does not close fully" on={shut} onChange={setShut} /></div>
        {!child && hrs <= 72 && <svg viewBox="0 0 340 104" className="mt-3 h-auto w-full" role="img" aria-label="Prednisone dose by day"><title>{'Prednisone dose by day'}</title>{taper.map((d, i) => <g key={i}><rect x={12 + i * 32} y={82 - d} width={26} height={d} rx={3} fill={VIOLET} fillOpacity={0.85} /><text x={25 + i * 32} y={78 - d} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="currentColor">{d}</text><text x={25 + i * 32} y={97} textAnchor="middle" fontSize={10} fill="currentColor" className="text-muted-foreground">{i ? i + 1 : 'day 1'}</text></g>)}</svg>}
        <div className="mt-3"><Verdict tone={hrs > 72 ? 'warn' : 'ok'} title={child ? 'Child: steroid is a choice, not a must' : hrs <= 72 ? 'Prednisone or prednisolone, mg a day as above, 450 mg in all' : 'Past 72 hours: the steroid window of the trials has closed'}>
          {child ? `In 187 children, 99% were well at 6 months with prednisolone and 93% with placebo; at 1 month 49 and 57%. Talk it through with the parents. If Lyme is likely: doxycycline ${doxyDose(kg)} mg twice a day for 14 to 21 days (4.4 mg/kg a day, at most 100 mg a dose).` : hrs <= 72 ? 'Valacyclovir 1,000 mg 3 times a day for 7 days may be added in a severe palsy; alone it does not work. Check glucose if diabetic.' : 'Eye care still matters. Refer sooner if the palsy is complete.'}{' '}{shut ? 'Eye: drops while awake, ointment and tape at night, same-day eye doctor for pain or redness.' : 'Tell them to come back if the lid stops closing.'} See the patient again; refer if not better by 3 months.
        </Verdict></div>
      </div>
    </Frame>
  );
}

/* ───────────── 3a. the spinal canal ───────────── */
interface PressInfo { n: string; from: 'front' | 'back'; cauda: boolean; level: string; color: string; story: string; signs: string[]; act: string; goal: string; two: [string, number, string, number]; twoNote: string; src: string[] }
const PRESS: Record<Press, PressInfo> = {
  disc: { n: 'Big disc, L4-5', from: 'front', cauda: true, level: 'below the cord: roots', color: 'hsl(205 45% 62%)', story: 'Back pain for months, then both legs.', signs: ['Back pain only', 'Sciatica in both legs, ankle jerks fade', 'Numb when wiping, has to push to pass urine', 'Bladder full and silent, dribbles; loose anal tone', 'Limp feet, no feeling in the saddle, no bowel control'], act: 'MRI within 4 hours of asking, surgeon called now.', goal: 'Lasting bladder trouble by time of surgery', two: ['within 48 h', 25, 'after 48 h', 50], twoNote: 'Pooled studies: 24.6% (1.6 to 50.9) against 50.3% (10.3 to 90.4). Wide ranges, same direction.', src: ['nw-girft', 'nw-cesout'] },
  abscess: { n: 'Abscess, T6', from: 'back', cauda: false, level: 'cord, chest level', color: 'hsl(75 55% 55%)', story: 'Diabetes, a boil, ten days of spine pain.', signs: ['Spine sore to tap, maybe no fever', 'Band of pain around the chest', 'Heavy legs, brisk knees, a level on the trunk', 'Cannot pass urine, legs 2/5', 'No movement below the chest'], act: 'Blood cultures, then vancomycin plus ceftriaxone if there is any deficit; drain now. No lumbar puncture.', goal: 'Weakness that stays', two: ['no delay', 13, 'delayed diagnosis', 45], twoNote: '63 patients: odds 5.7 times higher with a delay (1.2 to 27.7).', src: ['nw-davis04', 'nw-seamsd'] },
  metastasis: { n: 'Cancer in the bone, T8', from: 'front', cauda: false, level: 'cord, chest level', color: 'hsl(280 35% 58%)', story: 'Breast cancer 4 years ago. Night pain for weeks.', signs: ['Night pain, worse lying down', 'Pain in a band, stairs feel hard', 'Legs weak, toes up, a level on the trunk', 'Cannot walk alone, bladder failing', 'No movement below the chest'], act: 'Dexamethasone 16 mg now, MRI of the whole spine at the latest within 24 hours.', goal: 'Able to walk after treatment', two: ['surgery + radiation', 84, 'radiation alone', 57], twoNote: 'Randomized trial of 101 patients. Of those who could not walk, 62% against 19% walked again.', src: ['nw-nicecord', 'nw-patchell'] },
  hematoma: { n: 'Bleed in the canal, T10', from: 'back', cauda: false, level: 'cord, lower chest level', color: 'hsl(350 60% 42%)', story: 'On a blood thinner. Sudden stab in the back 3 hours ago.', signs: ['Sudden severe pain', 'Pain around the belly, legs tingle', 'Legs giving way, a level at the navel', 'Cannot stand, cannot pass urine', 'No movement below the navel'], act: 'MRI, reverse the blood thinner, drain at once.', goal: '', two: ['', 0, '', 0], twoNote: 'Signs grow over minutes to hours. No trial compares times: earlier is better.', src: ['nw-msdhem'] },
};
function Canal({ kind, sq }: { kind: Press; sq: number }) {
  const I = PRESS[kind]; const k = clamp(sq, 0, 100) / 100; const cx = 128, cy = 140, rx = 50, ry = 36; const fill = 2 * ry * 0.86 * k; const h = (2 * ry - 6 - fill) / 2; const ry2 = Math.max(4, Math.min(h, 27)); const cyS = I.from === 'front' ? cy + ry - 3 - Math.max(ry2, h) : cy - ry + 3 + Math.max(ry2, h);
  const canal = `M${cx},${cy - ry} C${cx + 34},${cy - ry} ${cx + rx},${cy - 14} ${cx + rx},${cy} C${cx + rx - 4},${cy + 20} ${cx + 18},${cy + ry} ${cx},${cy + ry} C${cx - 18},${cy + ry} ${cx - rx + 4},${cy + 20} ${cx - rx},${cy} C${cx - rx},${cy - 14} ${cx - 34},${cy - ry} ${cx},${cy - ry}Z`;
  const mass = I.from === 'front' ? `M${cx - 60},${cy - ry - 4} H${cx + 60} V${cy - ry + fill * 0.55} Q${cx},${cy - ry + fill * 1.35} ${cx - 60},${cy - ry + fill * 0.55}Z` : `M${cx - 60},${cy + ry + 4} H${cx + 60} V${cy + ry - fill * 0.55} Q${cx},${cy + ry - fill * 1.35} ${cx - 60},${cy + ry - fill * 0.55}Z`;
  const cordRy = Math.min(14, ry2 * 0.72), cordRx = 20 + (14 - cordRy) * 0.7;
  return (
    <svg viewBox="0 0 256 236" className="h-auto w-full" role="img" aria-label="Cut across the spine">
      <title>{`Cut across the spine: ${I.n}, canal ${sq}% filled`}</title>
      <path d={`M${cx - 66},66 C${cx - 70},14 ${cx + 70},14 ${cx + 66},66 C${cx + 64},92 ${cx + 44},100 ${cx},${cy - ry - 2} C${cx - 44},100 ${cx - 64},92 ${cx - 66},66Z`} fill={kind === 'disc' ? 'hsl(205 30% 78%)' : 'hsl(42 38% 82%)'} stroke="hsl(35 25% 45%)" strokeWidth={2} />
      {kind === 'disc' && <ellipse cx={cx} cy={64} rx={34} ry={20} fill="hsl(205 45% 68%)" />}
      {kind === 'metastasis' && [[96, 56, 13], [130, 74, 17], [152, 48, 11], [112, 84, 9]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill={I.color} fillOpacity={0.85} />)}
      {[-1, 1].map((m) => <path key={m} d={`M${cx + m * 50},98 C${cx + m * 62},112 ${cx + m * 62},128 ${cx + m * 58},142 L${cx + m * 98},150 C${cx + m * 106},158 ${cx + m * 98},168 ${cx + m * 88},166 L${cx + m * 52},164 C${cx + m * 36},178 ${cx + m * 18},186 ${cx + m * 9},192 L${cx + m * 9},222 Q${cx},230 ${cx},222 L${cx},180 C${cx + m * 24},176 ${cx + m * 46},160 ${cx + m * 50},140Z`} fill="hsl(42 38% 82%)" stroke="hsl(35 25% 45%)" strokeWidth={1.6} />)}
      <clipPath id="nw-canal"><path d={canal} /></clipPath>
      <path d={canal} fill="hsl(48 70% 88%)" stroke="hsl(35 25% 45%)" strokeWidth={1.4} />
      <g clipPath="url(#nw-canal)">
        <ellipse cx={cx} cy={cyS} rx={40} ry={ry2} fill="hsl(200 70% 86%)" stroke="hsl(210 40% 45%)" strokeWidth={1.6} />
        {I.cauda ? Array.from({ length: 16 }, (_, i) => { const a = i * 2.4; const d = Math.sqrt((i + 0.5) / 16); return <circle key={i} cx={cx + Math.cos(a) * d * 33} cy={cyS + Math.sin(a) * d * Math.max(1, ry2 - 5)} r={3.1} fill={k > 0.6 ? 'hsl(350 55% 58%)' : 'hsl(45 60% 60%)'} stroke="hsl(35 40% 35%)" strokeWidth={0.6} />; })
          : <g><ellipse cx={cx} cy={cyS} rx={cordRx} ry={cordRy} fill={k > 0.6 ? 'hsl(350 50% 74%)' : 'hsl(45 45% 82%)'} stroke="hsl(35 40% 35%)" strokeWidth={1.2} /><path d={`M${cx - cordRx * 0.5},${cyS - cordRy * 0.6} L${cx - 3},${cyS} L${cx - cordRx * 0.5},${cyS + cordRy * 0.6} M${cx + cordRx * 0.5},${cyS - cordRy * 0.6} L${cx + 3},${cyS} L${cx + cordRx * 0.5},${cyS + cordRy * 0.6} M${cx - 4},${cyS} H${cx + 4}`} stroke="hsl(12 25% 48%)" strokeWidth={3} fill="none" strokeLinecap="round" /></g>}
        {k > 0.01 && <path d={mass} fill={I.color} stroke="hsl(0 0% 20%)" strokeOpacity={0.4} />}
      </g>
      <g fontSize={10.5} fill="currentColor" className="text-muted-foreground"><text x={4} y={14}>front</text><text x={4} y={230}>back</text><text x={252} y={14} textAnchor="end">{kind === 'disc' ? 'disc' : 'bone'}</text><text x={252} y={122} textAnchor="end">canal</text></g>
    </svg>
  );
}
function Bladder({ ml }: { ml: number }) {
  const r = 10 + Math.cbrt(ml) * 3.6; const bad = residualFlag(ml);
  return (
    <svg viewBox="0 0 160 150" className="mx-auto h-auto w-full max-w-[190px]" role="img" aria-label="Bladder after voiding">
      <title>{`Bladder after voiding: ${ml} mL left`}</title>
      <ellipse cx={80} cy={74} rx={r * 1.12} ry={r} fill={bad ? 'hsl(45 90% 62%)' : 'hsl(45 70% 80%)'} stroke={bad ? RED : 'hsl(12 40% 55%)'} strokeWidth={4} /><path d={`M74,${74 + r - 1} L78,${88 + r} H82 L86,${74 + r - 1}`} fill="hsl(12 40% 65%)" />
      <ellipse cx={80} cy={74} rx={(10 + Math.cbrt(200) * 3.6) * 1.12} ry={10 + Math.cbrt(200) * 3.6} fill="none" stroke="currentColor" strokeDasharray="4 3" />
      <text x={80} y={79} textAnchor="middle" fontSize={16} fontWeight={700} fill="#1c1917">{ml} mL</text><text x={80} y={147} textAnchor="middle" fontSize={10.5} fill="currentColor">dashed ring: 200 mL</text>
    </svg>
  );
}
function CordWindow() {
  const [kind, setKind] = useState<Press>('disc'); const [sq, setSq] = useState(55); const [late, setLate] = useState<'a' | 'b'>('a');
  const I = PRESS[kind]; const st = stage(sq); const ml = residual(sq); const [a, av, b, bv] = I.two; const pct = late === 'a' ? av : bv;
  return (
    <Frame id="cord-window" title="Fill the canal" sub="Choose what grows, slide it in, and watch the signs come in order. Then see what time costs." src={I.src}>
      <Segmented value={kind} onChange={(v) => { setKind(v); setLate('a'); }} options={[{ v: 'disc', l: 'Disc' }, { v: 'abscess', l: 'Pus' }, { v: 'metastasis', l: 'Cancer' }, { v: 'hematoma', l: 'Blood' }]} />
      <p className="mt-2 text-sm text-muted-foreground"><b className="text-foreground">{I.n}</b> ({I.level}). {I.story}</p>
      <div className="mt-2 grid items-center gap-3 sm:grid-cols-[3fr_2fr]"><div className="mx-auto w-full max-w-[330px] min-w-0"><Canal kind={kind} sq={sq} /></div><div className="min-w-0"><Bladder ml={ml} /></div></div>
      <Slider label="Canal filled" value={sq} min={0} max={100} step={5} unit="%" onChange={setSq} />
      <ol className="mt-3 space-y-1">{I.signs.map((s, i) => <li key={s} className={cn('flex items-start gap-2 rounded-lg px-2 py-1 text-sm transition', i <= st ? (i >= 3 ? 'bg-rose-500/15' : i === 2 ? 'bg-amber-500/15' : 'bg-sky-500/10') : 'opacity-40')}><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-foreground/80 text-[11px] font-bold text-background">{i + 1}</span><span className={cn(i === st && 'font-semibold')}>{s}</span>{i === st && <span className="ml-auto shrink-0 text-xs font-semibold">now</span>}</li>)}</ol>
      <div className="mt-3"><Verdict tone={st >= 3 ? 'stop' : st >= 1 ? 'warn' : 'info'} title={st === 0 ? 'Pain alone: the story decides' : st <= 2 ? 'The window: most to save, act now' : 'Late signs: still an emergency'}>{I.act} {residualFlag(ml) ? `${ml} mL after voiding is over the 200 mL line (sensitivity 94%, specificity 67% for cauda equina syndrome in one study).` : `${ml} mL after voiding is under 200 mL. That does not clear a patient whose story fits.`}</Verdict></div>
      <div className="mt-3 rounded-xl border p-3">
        <div className="text-sm font-semibold">{I.goal || 'What time costs'}</div>
        {av > 0 && <><div className="mt-2"><Segmented value={late} onChange={setLate} options={[{ v: 'a', l: a }, { v: 'b', l: b }]} /></div>
          <svg viewBox="0 0 340 74" className="mt-3 h-auto w-full" role="img" aria-label="People out of 100"><title>{`${pct} of 100 people`}</title>{Array.from({ length: 100 }, (_, i) => <circle key={i} cx={12 + (i % 25) * 13.1} cy={10 + Math.floor(i / 25) * 13} r={4.8} fill={i < pct ? (kind === 'metastasis' ? GREEN : RED) : 'currentColor'} fillOpacity={i < pct ? 1 : 0.18} />)}<text x={8} y={70} fontSize={11.5} fontWeight={700} fill="currentColor">{`${pct} of 100: ${I.goal.toLowerCase()}`}</text></svg></>}
        <p className="mt-1 text-xs text-muted-foreground">{I.twoNote} Bladder volumes and the order of signs here are a drawn model.</p>
      </div>
    </Frame>
  );
}

/* ───────────── 3b. red flag values ───────────── */
function Dots({ n, base, color }: { n: number; base: number; color: string }) {
  return (
    <svg viewBox="0 0 220 236" className="mx-auto h-auto w-full max-w-[250px]" role="img" aria-label="One hundred people with this flag">
      <title>{`${n} of 100 people with this flag`}</title>
      {Array.from({ length: 100 }, (_, i) => { const x = 14 + (i % 10) * 21.4, y = 14 + Math.floor(i / 10) * 21.4; const hit = i < n; return <g key={i}><circle cx={x} cy={y} r={8} fill={hit ? color : 'currentColor'} fillOpacity={hit ? 1 : 0.13} />{hit && <path d={`M${x - 3},${y - 3} l6,6 M${x + 3},${y - 3} l-6,6`} stroke="#fff" strokeWidth={1.8} />}</g>; })}
      <circle cx={14} cy={14} r={10.4} fill="none" stroke="currentColor" strokeWidth={1.4} /><text x={110} y={231} textAnchor="middle" fontSize={10.5} fill="currentColor">ring: chance before the flag, about {base} in 100</text>
    </svg>
  );
}
function RedFlagValue() {
  const [i, setI] = useState(2); const [guess, setGuess] = useState(20); const [seen, setSeen] = useState<Record<string, number>>({});
  const f: Flag = FLAGS[i] ?? FLAGS[0]; const done = seen[f.key]; const known = Object.keys(seen).length; const miss = known ? Object.entries(seen).reduce((s, [k, g]) => s + Math.abs(g - (FLAGS.find((x) => x.key === k)?.p ?? 0)), 0) / known : 0;
  const color = f.of === 'fracture' ? BLUE : VIOLET;
  return (
    <Frame id="red-flag-value" title="What is a red flag worth?" sub="Guess the chance after each flag, then uncover the review’s answer. A cross marks a person with the disease." src={['nw-downie', 'nw-henschke']}>
      <div className="flex flex-wrap gap-1.5">{FLAGS.map((x, k) => <Chip key={x.key} on={k === i} onClick={() => { setI(k); setGuess(20); }}>{x.label}{seen[x.key] !== undefined ? ` : ${x.key === 'weight' ? 'under 3' : x.p}%` : ''}</Chip>)}</div>
      <div className="mt-3 grid items-center gap-4 md:grid-cols-2">
        <div className="min-w-0"><Dots n={done !== undefined ? f.p : guess} base={f.base} color={done !== undefined ? color : 'hsl(220 8% 55%)'} /></div>
        <div className="min-w-0 space-y-3">
          <div className="text-sm">Chance of <b>{f.of === 'fracture' ? 'a broken vertebra' : 'cancer in the spine'}</b> in someone with: <b>{f.label.toLowerCase()}</b></div>
          {done === undefined ? <><Slider label="My guess" value={guess} min={0} max={100} unit=" of 100" onChange={setGuess} /><Button onClick={() => setSeen({ ...seen, [f.key]: guess })}>Uncover</Button></> : <>
            <div className="grid grid-cols-2 gap-2"><Stat label="Review" value={f.key === 'weight' ? 'under 3%' : `${f.p}%`} tone={color} /><Stat label="You said" value={`${done}%`} /></div>
            <Verdict tone={f.p >= 30 ? 'stop' : f.p >= 7 ? 'warn' : 'ok'} title={f.p >= 30 ? 'Image now' : f.p >= 7 ? 'Raises the odds: weigh it with the rest' : 'Too weak to act on alone'}>{f.note}</Verdict></>}
          <p className="text-xs text-muted-foreground" aria-live="polite">{known ? `${known} of ${FLAGS.length} uncovered, off by ${round(miss)} points on average.` : 'In 1,172 people with back pain, 80% had a flag and 0.9% had a serious cause.'}</p>
        </div>
      </div>
      {known > 0 && <svg viewBox={`0 0 340 ${28 + FLAGS.length * 32}`} className="mt-4 h-auto w-full" role="img" aria-label="Chance after each flag with 95% interval"><title>{'Chance after each flag with 95% interval'}</title>
        {[0, 25, 50, 75, 100].map((v) => <g key={v}><path d={`M${12 + v * 3.1},6 V${8 + FLAGS.length * 32}`} stroke="currentColor" strokeOpacity={0.15} /><text x={12 + v * 3.1} y={22 + FLAGS.length * 32} textAnchor="middle" fontSize={10} fill="currentColor">{v}%</text></g>)}
        {FLAGS.map((x, k) => { const y = 16 + k * 32; const open = seen[x.key] !== undefined; const c = x.of === 'fracture' ? BLUE : VIOLET; return <g key={x.key}><text x={14} y={y} fontSize={10.5} fill="currentColor">{x.label}</text>{open && <g><path d={`M${12 + x.lo * 3.1},${y + 10} H${12 + x.hi * 3.1}`} stroke={c} strokeWidth={5} strokeOpacity={0.4} strokeLinecap="round" /><circle cx={12 + x.p * 3.1} cy={y + 10} r={5} fill={c} /></g>}</g>; })}</svg>}
      <div className="mt-2 flex gap-2"><Button variant="outline" onClick={() => { setSeen({}); setGuess(20); }}><RotateCcw className="h-4 w-4" /> Cover all</Button><Button variant="soft" onClick={() => { setI((i + 1) % FLAGS.length); setGuess(20); }}>Next flag</Button></div>
    </Frame>
  );
}

/* ───────────── 3c. back desk ───────────── */
const DESKS = Object.keys(DESK) as Desk[];
function BackDesk() {
  const q = useQuiz<Desk>(1); const c = useMemo(() => backCase(q.seed), [q.seed]);
  return (
    <Frame id="back-desk" title="The back pain desk" sub="Twelve kinds of back, adults and children, new each time. Send each one the right way." src={['nw-acr', 'nw-girft', 'nw-davis11', 'nw-kidback']}>
      <div className="grid gap-3 md:grid-cols-2"><div className="min-w-0"><div className="font-semibold">{c.who}</div><p className="mt-1 text-sm">{c.story}</p></div><div className="min-w-0 rounded-xl bg-muted/50 p-3 text-sm"><span className="font-medium">Exam: </span>{c.exam}</div></div>
      <div className="mt-3"><Guess q={q} ask="First step?" right={c.want} options={DESKS.map((d) => ({ v: d, l: DESK[d] }))} /></div>
      {q.guess && <div className="mt-3 space-y-3"><Verdict tone={c.want === 'home' ? 'ok' : c.want === 'mri' || c.want === 'aorta' ? 'stop' : 'warn'} title={`${q.guess === c.want ? 'Right' : 'Better'}: ${DESK[c.want]}`}>{c.why}</Verdict><p className="text-sm"><b>Plan:</b> {c.plan}</p><Cite ids={c.src} /><NextBtn onClick={q.next} /></div>}
    </Frame>
  );
}

export const TOOLS_NW: Record<string, () => ReactElement> = {
  'coma-exam': () => <ComaExam />,
  'gcs-lab': () => <GcsLab />,
  'confusion-causes': () => <ConfusionCauses />,
  'weakness-map': () => <WeaknessMap />,
  'breath-reserve': () => <BreathReserve />,
  'bedside-weak': () => <BedsideWeak />,
  'face-weak': () => <FaceWeak />,
  'cord-window': () => <CordWindow />,
  'red-flag-value': () => <RedFlagValue />,
  'back-desk': () => <BackDesk />,
};
