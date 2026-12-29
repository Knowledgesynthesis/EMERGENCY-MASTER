/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Pause, Pencil, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { SkinPatch, ToneBar, type Lesion } from '@/components/skin/Patch';
import { FaceMap } from '@/components/skin/FaceMap';
import { EcgStrip } from '@/components/ed/Ecg';
import { Monitor } from '@/components/ed/Monitor';
import { regions } from '@/lib/body';
import { dir, qtForRR, type BeatParams, type RhythmSpec } from '@/lib/ecg';
import { pathOf } from '@/lib/plot';
import { TONES, clampTone, lesionColor } from '@/lib/skin';
import { useClock } from '@/lib/useClock';
import { useProgress } from '@/store/progress';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  COOL, FLY, HALF, PRODUCT, REWARM, acetPrevent, acetTreat, arrestRule, ata, between, boyle, clamp, climbFlags, climbRisk, coLevel, coldStage, coldVitals, coolMinutes, coolRate, coolTemp, currentPlan, dcsBy, dexaChild, drownGrade, hope, minutesTo, pickFrom, round, shownSat, snakeSim, stream, submersionScore, toF, trueSat, vialTotal, warmHours, washout,
  type Bite, type CoolId, type CurrentPath, type DiveKind, type Dose, type Lungs, type Product,
} from '@/lib/clinical/ev';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
const BLUE = 'hsl(212 75% 52%)';
const VIOLET = 'hsl(275 55% 56%)';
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
const NextBtn = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <div className="mt-3 flex justify-end"><Button onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button></div>;
const PlayBar = ({ c, label = 'Run' }: { c: ReturnType<typeof useClock>; label?: string }) => (
  <div className="flex flex-wrap gap-2">
    <Button variant="soft" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> {label}</>}</Button>
    <Button variant="outline" onClick={c.reset}><RotateCcw className="h-4 w-4" /> Reset</Button>
  </div>
);
const useTone = () => clampTone(useProgress((s) => s.tone));

/* ───────────── 1a. the cooling race ───────────── */
const tempColor = (t: number) => `hsl(${Math.round(clamp((40.2 - t) * 60 + 25, 0, 210))} 75% 48%)`;
function CoolingRace() {
  const [from, setFrom] = useState(41.5); const [skill, setSkill] = useState(50); const [humid, setHumid] = useState(true); const [delay, setDelay] = useState(0); const [bet, setBet] = useState<CoolId>('tub'); const [ran, setRan] = useState(false);
  const c = useClock({ rate: 3, max: 60 });
  const t = c.t;
  const rows = COOL.map((m) => { const rate = coolRate(m, skill, humid); const need = delay + coolMinutes(from, 39, rate); return { m, rate, need, now: coolTemp(from, rate, t, delay), hot: delay + coolMinutes(from, 40, rate) }; });
  const mine = rows.find((r) => r.m.id === bet) ?? rows[0];
  const best = rows.reduce((a, b) => (b.need < a.need ? b : a));
  const W = 340;
  return (
    <Frame id="cooling-race" title="The cooling race" sub="Five ways to cool one patient. Bet on one, run the clock, see who passes 39 °C before minute 30." src={['ev-acsm', 'ev-heatmerck']}>
      <Presets items={[{ l: 'Football, tub ready', v: [41.5, 80, 0] }, { l: 'Ambulance first (25 min)', v: [41.5, 80, 25] }, { l: 'Clumsy crew', v: [42, 0, 0] }, { l: 'Toddler from a car', v: [41.8, 50, 5] }]} onPick={([a, b, d]) => { setFrom(a); setSkill(b); setDelay(d); c.reset(); setRan(false); }} />
      <div className="mb-2 flex flex-wrap items-center gap-1.5"><span className="text-sm font-medium">Your bet:</span>{COOL.map((m) => <Chip key={m.id} on={bet === m.id} onClick={() => setBet(m.id)}>{m.name}</Chip>)}</div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <svg viewBox={`0 0 ${W} 176`} className="h-auto w-full" role="img" aria-label="Five thermometers falling">
            <title>{`Core temperatures at minute ${Math.round(t)}`}</title>
            <line x1={6} x2={W - 6} y1={24 + ((43 - 39) / 5) * 110} y2={24 + ((43 - 39) / 5) * 110} stroke={GREEN} strokeWidth={1.2} strokeDasharray="5 4" />
            <text x={6} y={24 + 88 - 4} fontSize={10} fill={GREEN}>39 °C</text>
            {rows.map((r, i) => {
              const x = 62 + i * 62; const y = 24 + ((43 - clamp(r.now, 38, 43)) / 5) * 110; const col = tempColor(r.now);
              return (
                <g key={r.m.id}>
                  <rect x={x - 7} y={18} width={14} height={122} rx={7} fill="hsl(var(--muted))" stroke={bet === r.m.id ? 'hsl(var(--primary))' : 'currentColor'} strokeOpacity={bet === r.m.id ? 1 : 0.35} strokeWidth={bet === r.m.id ? 2.2 : 1} />
                  <rect x={x - 4} y={y} width={8} height={Math.max(2, 142 - y)} rx={3} fill={col} />
                  <circle cx={x} cy={144} r={10} fill={col} />
                  <text x={x} y={12} textAnchor="middle" fontSize={11} fontWeight={700} fill="currentColor">{r.now.toFixed(1)}</text>
                  <text x={x} y={168} textAnchor="middle" fontSize={10} fontWeight={bet === r.m.id ? 700 : 400} fill="currentColor">{r.m.name}</text>
                  {r.now <= 39 && <text x={x} y={148} textAnchor="middle" fontSize={10} fontWeight={700} fill="#fff">✓</text>}
                </g>
              );
            })}
          </svg>
          <Plot x={[0, 60]} y={[38, 43]} h={200} xLabel="minutes since collapse" yLabel="core °C" xTicks={[0, 10, 20, 30, 40, 50, 60]} yTicks={[38, 39, 40, 41, 42, 43]} title="Core temperature by cooling method">
            {(sx, sy) => (
              <g>
                <rect x={sx(0)} y={sy(43)} width={sx(30) - sx(0)} height={sy(38) - sy(43)} fill={GREEN} opacity={0.06} />
                <line x1={sx(30)} x2={sx(30)} y1={sy(43)} y2={sy(38)} stroke={RED} strokeDasharray="4 3" />
                <text x={sx(30) + 3} y={sy(42.65)} fontSize={10} fill={RED}>30-minute goal</text>
                <line x1={sx(0)} x2={sx(60)} y1={sy(39)} y2={sy(39)} stroke={GREEN} strokeDasharray="4 3" />
                {rows.map((r) => <path key={r.m.id} d={pathOf(Array.from({ length: 61 }, (_, k): [number, number] => [k, coolTemp(from, r.rate, k, delay)]), sx, sy)} fill="none" stroke={`hsl(${r.m.hue} 70% 48%)`} strokeWidth={bet === r.m.id ? 3 : 1.5} strokeDasharray={r.m.id === 'packs' ? '5 3' : undefined} opacity={bet === r.m.id ? 1 : 0.7} />)}
                <line x1={sx(clamp(t, 0, 60))} x2={sx(clamp(t, 0, 60))} y1={sy(43)} y2={sy(38)} stroke="currentColor" strokeOpacity={0.6} />
              </g>
            )}
          </Plot>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">{rows.map((r) => <span key={r.m.id} className="inline-flex items-center gap-1"><span className="inline-block h-2 w-4 rounded" style={{ background: `hsl(${r.m.hue} 70% 48%)` }} />{r.m.name} {r.rate.toFixed(2)}/min</span>)}</div>
          <div className="mt-2"><PlayBar c={{ ...c, setRunning: (v) => { setRan(true); c.setRunning(v); } }} label="Start the clock" /></div>
          <Slider label="Minute" value={Math.round(t)} min={0} max={60} onChange={(v) => { setRan(true); c.setRunning(false); c.setT(v); }} />
        </div>
        <div className="space-y-3">
          <Slider label="Core at collapse" value={from} min={40} max={43} step={0.1} unit=" °C" onChange={setFrom} hint={`${toF(from).toFixed(1)} °F`} />
          <Slider label="Technique" value={skill} min={0} max={100} step={5} unit="%" onChange={setSkill} hint="Poor: still water, warm towels. Good: stirred ice water, towels changed all the time." />
          <Slider label="Delay before cooling starts" value={delay} min={0} max={30} unit=" min" onChange={setDelay} hint="Loading, driving, waiting for a thermometer" />
          <Toggle label="Humid air" on={humid} onChange={setHumid} hint="Sweat and spray cannot evaporate (drawn: the fan stays at the low end of its range)" />
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Rate, °C per min" value={mine.rate.toFixed(2)} tone={mine.rate >= 0.15 ? GREEN : mine.rate >= 0.08 ? AMBER : RED} />
            <Stat label="Below 39 °C at" value={`${Math.round(mine.need)} min`} tone={mine.need <= 30 ? GREEN : RED} />
            <Stat label="Above 40 °C for" value={`${Math.round(mine.hot)} min`} />
          </div>
          <Verdict tone={mine.need <= 30 ? 'ok' : 'stop'} title={mine.need <= 30 ? `${mine.m.name}: in time` : `${mine.m.name}: too slow, ${Math.round(mine.need - 30)} min over the goal`}>
            <p>{mine.m.why}</p>
            <p className="mt-1 tabular-nums">{delay > 0 ? `${delay} min lost + ` : ''}({from.toFixed(1)} − 39) ÷ {mine.rate.toFixed(2)} = {Math.round(coolMinutes(from, 39, mine.rate))} min of cooling.</p>
          </Verdict>
          {ran && best.m.id !== bet && <p className="text-sm text-muted-foreground" aria-live="polite">Winner here: <b className="text-foreground">{best.m.name}</b>, below 39 °C at minute {Math.round(best.need)}.</p>}
          <p className="text-sm">Take the patient out near 39 °C: the core drifts lower by itself. No fever drugs. Ice packs have no published rate in this source, so their line is an estimate.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 1b. the cold heart ───────────── */
const BANDS: { lo: number; hi: number; l: string; hue: number }[] = [{ lo: 35, hi: 38, l: 'normal', hue: 150 }, { lo: 32, hi: 35, l: 'mild', hue: 190 }, { lo: 28, hi: 32, l: 'moderate', hue: 215 }, { lo: 20, hi: 28, l: 'severe', hue: 260 }];
const SIGNPOST: { t: number; l: string }[] = [{ t: 35, l: 'shivers hard' }, { t: 32, l: 'shivering fades, J waves' }, { t: 30, l: 'no shiver, no epinephrine' }, { t: 28, l: 'a bump can fibrillate' }, { t: 24, l: 'may still have a pulse' }];
function ColdHeart() {
  const [t, setT] = useState(30.5); const [vf, setVf] = useState(false); const [note, setNote] = useState<string | null>(null);
  const st = coldStage(t); const v = coldVitals(t); const rule = arrestRule(t);
  const rr = 60000 / Math.max(14, v.hr); const wide = round(clamp(90 + (32 - Math.min(32, t)) * 5, 90, 150));
  const beat: Partial<BeatParams> = { qrs: wide, qt: Math.round(clamp(qtForRR(440, rr), 360, 720)), pr: Math.round(clamp(160 + (32 - Math.min(32, t)) * 8, 160, 260)), extra: v.j > 0.01 ? [{ w: 'ms', s: wide - 16, p: wide + 10, e: wide + 52, amp: v.j, dir: dir(55, 0.2) }] : [] };
  const af = t < 32 && t >= 22;
  const spec: RhythmSpec = vf ? { kind: 'vf', amp: 0.6 } : af ? { kind: 'af', rate: v.hr, beat, fAmp: 0.03 } : { kind: 'sinus', rate: v.hr, beat };
  const y = (c: number) => 12 + ((38 - c) / 18) * 236;
  const set = (x: number) => { setT(round(clamp(x, 20, 37), 1)); setNote(null); };
  const bump = () => {
    if (vf) return;
    if (t < 28) { setVf(true); setNote('He was rolled onto his side in a hurry. The cold heart fibrillated.'); }
    else setNote(t < 32 ? 'Nothing this time. Below 28 °C the same jolt can start fibrillation, so lift him flat and slowly.' : 'No harm at this temperature.');
  };
  const shock = () => {
    if (!vf) return;
    if (t >= 30) { setVf(false); setNote('The shock works: a warmer heart holds its rhythm.'); } else setNote('Still fibrillating. Below 30 °C most shocks fail: keep up compressions and warm him. UK guidance allows three attempts, the Wilderness Society one, and then you wait for 30 °C.');
  };
  return (
    <Frame id="cold-heart" title="The cold heart" sub="Slide the core temperature. Watch the hump grow, the shivering stop and the rules change." src={['ev-wmscold', 'ev-rcuk', 'ev-rewarm', 'ev-paal']}>
      <Presets items={[{ l: 'Shivering hiker 34 °C', v: 34 }, { l: 'Found indoors 30.5 °C', v: 30.5 }, { l: 'Creek rescue 26 °C', v: 26 }, { l: 'Normal', v: 37 }]} onPick={(x) => { setVf(false); set(x); }} />
      <div className="grid gap-4 md:grid-cols-[200px_1fr]">
        <svg viewBox="0 0 200 262" className="mx-auto h-auto w-full max-w-[240px]" role="img" aria-label="Temperature scale with stages">
          <title>{`Core ${t.toFixed(1)} °C, ${st === 'none' ? 'normal' : st}`}</title>
          {BANDS.map((b) => <g key={b.l}><rect x={34} y={y(b.hi)} width={26} height={y(b.lo) - y(b.hi)} fill={`hsl(${b.hue} 60% 50%)`} opacity={t >= b.lo && t < b.hi ? 0.9 : 0.3} /><text x={47} y={(y(b.hi) + y(b.lo)) / 2} fontSize={10} fontWeight={600} fill={t >= b.lo && t < b.hi ? '#fff' : 'currentColor'} textAnchor="middle" transform={`rotate(-90 47 ${(y(b.hi) + y(b.lo)) / 2})`} dy={3}>{b.l}</text></g>)}
          {[36, 32, 28, 24, 20].map((c) => <text key={c} x={28} y={y(c) + 3} textAnchor="end" fontSize={10} fill="currentColor">{c}</text>)}
          {SIGNPOST.map((s) => <g key={s.t} opacity={t <= s.t ? 1 : 0.4}><line x1={60} x2={70} y1={y(s.t)} y2={y(s.t)} stroke="currentColor" /><text x={73} y={y(s.t) + 3} fontSize={9.5} fontWeight={t <= s.t ? 700 : 400} fill="currentColor">{s.l}</text></g>)}
          <path d={`M60,${y(t)} l9,-5 v10Z`} fill={RED} /><line x1={34} x2={60} y1={y(t)} y2={y(t)} stroke={RED} strokeWidth={2.5} />
        </svg>
        <div className="min-w-0 space-y-3">
          <Slider label="Core temperature" value={t} min={20} max={37} step={0.1} unit=" °C" onChange={set} hint={`${toF(t).toFixed(1)} °F`} />
          <Monitor v={{ hr: vf ? 0 : v.hr, sbp: v.sbp, dbp: Math.round(v.sbp * 0.62), spo2: vf ? 0 : t < 30 ? 86 : 94, rr: vf ? 0 : v.rr, tempC: t }} rhythm={spec} pulse={!vf} alarm={{ temp: t < 35, hr: vf || v.hr < 45, bp: vf || v.sbp < 90 }} />
          <EcgStrip spec={spec} lead="II" title={vf ? 'Ventricular fibrillation in a cold patient' : `Lead II at ${t.toFixed(1)} °C${v.j > 0.05 ? ' with J waves' : ''}`} />
          <div className="flex flex-wrap gap-2">
            <Button variant="soft" onClick={bump} disabled={vf}>Roll him quickly</Button>
            <Button variant="soft" onClick={shock} disabled={!vf}>Shock</Button>
            <Button variant="outline" onClick={() => set(t + 1)}><ArrowUp className="h-4 w-4" /> Warm 1 °C</Button>
          </div>
          {note && <div className="rounded-xl bg-muted/60 p-2.5 text-sm" aria-live="polite">{note}</div>}
        </div>
      </div>
      <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <Verdict tone={st === 'none' ? 'ok' : st === 'mild' ? 'info' : st === 'moderate' ? 'warn' : 'stop'} title={st === 'none' ? 'Normal core' : `${st[0].toUpperCase()}${st.slice(1)} hypothermia`}>
          {st === 'none' ? 'Slide down to start.' : st === 'mild' ? 'Awake and shivering. Dry clothes, blankets, warm sweet drinks if fully alert. Shivering is his own heater.' : st === 'moderate' ? 'Dull, clumsy, shivering fades. Lay him flat, heat the trunk, warmed saline. Nothing by mouth.' : 'Unconscious, stiff, very slow. Feel for a pulse for up to a full minute before compressions.'}
        </Verdict>
        <Verdict tone={rule.tone} title="If the heart stops at this temperature"><b>Epinephrine:</b> {rule.epi}.<br /><b>Shocks:</b> {rule.shock}.</Verdict>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">J wave: the hump right after QRS, here {v.j > 0.05 && !vf ? `about ${round(v.j * 10)} mm high` : 'not visible'}. A computer may call it an infarct. Pulse and pressure follow a teaching curve; the rules are from the guidelines.</p>
    </Frame>
  );
}

/* ───────────── 1c. the way back to 37 ───────────── */
function RewarmPath() {
  const [temp, setTemp] = useState(26); const [arrest, setArrest] = useState(true); const [k, setK] = useState(4.5); const [cpr, setCpr] = useState(70); const [age, setAge] = useState(34); const [male, setMale] = useState(true); const [asph, setAsph] = useState(false); const [stable, setStable] = useState(true);
  const p = hope({ male, asphyxia: asph, age, k, cpr, temp }); const pct = Math.round(p * 100);
  const st = coldStage(temp);
  const needs = arrest || (st === 'severe' && !stable);
  const shown = REWARM.filter((r) => (arrest ? r.invasive === 2 : st === 'mild' ? r.invasive === 0 : true));
  const maxH = 14;
  const gx = (q: number) => 20 + clamp(q, 0, 1) * 300;
  return (
    <Frame id="rewarm-path" title="The way back to 37" sub="How to warm, how long it takes, and in cardiac arrest whether the bypass machine is worth it." src={['ev-hopeq', 'ev-hope', 'ev-rewarm', 'ev-paal', 'ev-coldmerck']}>
      <Presets items={[{ l: 'Fell asleep in snow', v: { temp: 24, arrest: true, k: 4, cpr: 90, age: 29, male: false, asph: false } }, { l: 'Child under ice', v: { temp: 22, arrest: true, k: 7, cpr: 60, age: 6, male: true, asph: true } }, { l: 'Buried in an avalanche', v: { temp: 27, arrest: true, k: 11, cpr: 100, age: 41, male: true, asph: true } }, { l: 'Pulse, 29 °C', v: { temp: 29, arrest: false, k: 4, cpr: 1, age: 76, male: true, asph: false } }]} onPick={(q) => { setTemp(q.temp); setArrest(q.arrest); setK(q.k); setCpr(q.cpr); setAge(q.age); setMale(q.male); setAsph(q.asph); setStable(true); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Core temperature" value={temp} min={18} max={34} step={0.5} unit=" °C" onChange={setTemp} />
          <Toggle label="In cardiac arrest" on={arrest} onChange={setArrest} />
          {arrest ? (
            <>
              <Slider label="Potassium" value={k} min={2} max={14} step={0.1} unit=" mmol/L" onChange={setK} hint="High potassium: cells have died, often before the cooling" />
              <Slider label="CPR until bypass" value={cpr} min={5} max={300} step={5} unit=" min" onChange={setCpr} />
              <Slider label="Age" value={age} min={1} max={90} unit=" years" onChange={setAge} />
              <Segmented label="Sex" value={male ? 'm' : 'f'} options={[{ v: 'm', l: 'Male' }, { v: 'f', l: 'Female' }]} onChange={(v) => setMale(v === 'm')} />
              <Toggle label="Lost air before getting cold" on={asph} onChange={setAsph} hint="Head under water, or buried in snow" />
            </>
          ) : <Toggle label="Stable pressure and rhythm" on={stable} onChange={setStable} hint="Off: pressure below 90 or a ventricular rhythm" />}
        </div>
        <div className="space-y-3">
          {arrest && (
            <svg viewBox="0 0 340 92" className="h-auto w-full" role="img" aria-label="HOPE survival estimate">
              <title>{`HOPE estimate ${pct}%`}</title>
              <text x={20} y={14} fontSize={11} fontWeight={700} fill="currentColor">HOPE: chance to survive on bypass</text>
              <rect x={20} y={34} width={300} height={16} rx={8} fill={GREEN} opacity={0.25} /><rect x={20} y={34} width={30} height={16} rx={8} fill={RED} opacity={0.5} />
              <line x1={50} x2={50} y1={28} y2={56} stroke="currentColor" strokeWidth={1.5} /><text x={54} y={68} fontSize={10} fill="currentColor">10%: warm at or above</text>
              {[0, 50, 100].map((q) => <text key={q} x={gx(q / 100)} y={86} textAnchor="middle" fontSize={10} fill="currentColor">{q}%</text>)}
              <circle cx={gx(p)} cy={42} r={10} fill={p >= 0.1 ? GREEN : RED} stroke="#fff" strokeWidth={2} /><text x={clamp(gx(p), 34, 306)} y={27} textAnchor="middle" fontSize={12} fontWeight={700} fill="currentColor">{pct}%</text>
            </svg>
          )}
          <div className="text-sm font-medium">Hours to reach 32 °C</div>
          <svg viewBox={`0 0 340 ${shown.length * 30 + 22}`} className="h-auto w-full" role="img" aria-label="Hours of rewarming by method">
            <title>{`Hours from ${temp} to 32 °C by method`}</title>
            {shown.map((r, i) => { const h = warmHours(temp, 32, r.rate); const w = (Math.min(maxH, h) / maxH) * 160; return (
              <g key={r.id} transform={`translate(0 ${i * 30})`}>
                <text x={2} y={18} fontSize={10.5} fill="currentColor">{r.name}</text>
                <rect x={130} y={7} width={160} height={14} rx={4} fill="hsl(var(--muted))" /><rect x={130} y={7} width={Math.max(2, w)} height={14} rx={4} fill={`hsl(${r.hue} 65% 48%)`} />
                <text x={334} y={18} textAnchor="end" fontSize={11} fontWeight={700} fill="currentColor">{h < 0.05 ? '0 h' : h < 1 ? `${Math.round(h * 60)} min` : `${h.toFixed(1)} h`}</text>
              </g>); })}
            <text x={2} y={shown.length * 30 + 14} fontSize={9.5} fill="currentColor" className="text-muted-foreground">Middle of the published range; bypass at its 5 °C an hour limit</text>
          </svg>
          {arrest ? (
            <Verdict tone={p >= 0.1 ? 'ok' : 'stop'} title={p >= 0.1 ? 'Keep up CPR, go to a bypass center' : 'Warming on bypass is unlikely to help'}>
              {p >= 0.1 ? 'At 10% about ten patients are warmed to save one. Straight to the center, machine CPR if you have it.' : 'Below 10% the developers advise against bypass. Check that each input is right, above all the potassium sample and whether he lost air first.'}
            </Verdict>
          ) : (
            <Verdict tone={needs ? 'stop' : st === 'mild' ? 'ok' : 'warn'} title={needs ? 'Unstable: transfer to a bypass center before the heart stops' : st === 'mild' ? 'Passive and warm air: fine on the ward' : 'Warm air on the trunk, warmed saline, monitor'}>
              {needs ? 'Below 28 °C with low pressure or ventricular beats, arrest is close. Call now.' : 'About 1 °C an hour is enough when stable. Faster is not better.'}
            </Verdict>
          )}
          {arrest && <p className="text-xs text-muted-foreground tabular-nums">Score = 2.44 − 1.55 (male) − 1.95 (asphyxia) − 0.0191 × age − 2.07 × log₂K − 0.573 × log₂(CPR min) + 0.937 × T − 0.0247 × T². Survival = 1 ÷ (1 + e^−score). Made from 286 patients. {age < 16 ? 'For a child, decide together with the bypass team.' : ''}</p>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2a. drowning by grade ───────────── */
type G = 1 | 2 | 3 | 4 | 5 | 6;
interface GradeInfo { name: string; look: string; die: string; mid: number; act: string; where: string; fill: number; adult: [number, number, number, number, number]; child: [number, number, number, number, number] }
/** vitals: hr, sbp, dbp, spo2, rr */
const GRADE: Record<G, GradeInfo> = {
  1: { name: 'Cough, clear lungs', look: 'Coughs, talks, lungs clear', die: '0%', mid: 0, act: 'Dry, warm, calm. No oxygen needed when the level is normal.', where: 'Watch 6 hours, then home if normal', fill: 0.05, adult: [98, 128, 76, 97, 20], child: [122, 98, 60, 97, 28] },
  2: { name: 'Some crackles', look: 'Crackles at the bases, breathes a bit fast', die: '1%', mid: 1, act: 'Low-flow oxygen to 92 to 96%.', where: 'Watch 6 hours; stay if oxygen is still needed', fill: 0.25, adult: [110, 126, 74, 91, 26], child: [142, 96, 58, 91, 40] },
  3: { name: 'Lung edema, good pressure', look: 'Froth, crackles everywhere, strong pulse', die: '4 to 5%', mid: 4.5, act: 'High-flow oxygen, CPAP; airway team if he tires.', where: 'Intensive care', fill: 0.62, adult: [126, 118, 70, 80, 34], child: [158, 92, 54, 80, 52] },
  4: { name: 'Lung edema, low pressure', look: 'Froth, crackles everywhere, weak pulse, cold skin', die: '18 to 22%', mid: 20, act: 'Pressure breathing, fluids, then a vasopressor.', where: 'Intensive care', fill: 0.72, adult: [138, 74, 40, 74, 36], child: [172, 62, 34, 74, 56] },
  5: { name: 'Not breathing, has a pulse', look: 'No breath, slow pulse felt at the neck', die: '31 to 44%', mid: 38, act: 'Rescue breaths now. The heart stops within minutes without them.', where: 'Intensive care', fill: 0.8, adult: [48, 82, 46, 52, 0], child: [54, 60, 34, 52, 0] },
  6: { name: 'Arrest', look: 'No breath, no pulse', die: '88 to 93%', mid: 90, act: 'Five breaths, then CPR with breaths. Then the defibrillator.', where: 'Intensive care if the pulse returns', fill: 0.86, adult: [0, 0, 0, 0, 0], child: [0, 0, 0, 0, 0] },
};
function DrownedLungs({ fill, froth, title }: { fill: number; froth: boolean; title: string }) {
  const sacs = useMemo(() => { const r = stream(5); const o: { x: number; y: number; r: number; rank: number }[] = []; for (let i = 0; i < 400 && o.length < 74; i++) { const side = r() < 0.5 ? -1 : 1; const x = 100 + side * (16 + r() * 60), y = 46 + r() * 112, q = 6 + r() * 2.5; const inside = ((x - (100 + side * 44)) / 36) ** 2 + ((y - 104) / 62) ** 2 < 0.86 && !(Math.abs(x - 100) > 46 && y < 82); if (inside && o.every((p) => Math.hypot(p.x - x, p.y - y) > p.r + q + 0.4)) o.push({ x, y, r: q, rank: 0 }); } return o.map((s) => ({ ...s, rank: clamp(0.62 * ((162 - s.y) / 116) + 0.38 * r(), 0, 1) })); }, []);
  return (
    <svg viewBox="0 0 200 178" className="mx-auto h-auto w-full max-w-[300px]" role="img" aria-label={title}>
      <title>{title}</title>
      <path d="M92,8 V40 Q92,52 74,60 M108,8 V40 Q108,52 126,60" fill="none" stroke="hsl(205 40% 60%)" strokeWidth={5} strokeLinecap="round" />
      <path d="M90,46 C60,30 22,70 18,130 C16,164 34,170 62,164 C82,160 92,158 92,140Z" fill="hsl(350 60% 75%)" fillOpacity={0.35} stroke="hsl(350 40% 55%)" />
      <path d="M110,46 C140,30 178,70 182,130 C184,164 166,170 138,164 C118,160 108,158 108,140Z" fill="hsl(350 60% 75%)" fillOpacity={0.35} stroke="hsl(350 40% 55%)" />
      {sacs.map((s, i) => { const wet = s.rank < fill; return <circle key={i} cx={s.x} cy={s.y} r={wet ? s.r * 0.72 : s.r} fill={wet ? 'hsl(205 80% 52%)' : 'hsl(350 70% 92%)'} stroke={wet ? 'hsl(210 70% 35%)' : 'hsl(350 45% 62%)'} strokeWidth={0.9} />; })}
      {froth && [[96, 6], [102, 9], [100, 3], [106, 5], [94, 11], [100, 14]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={3.2} fill="hsl(350 80% 92%)" stroke="hsl(350 50% 65%)" strokeWidth={0.7} />)}
    </svg>
  );
}
function DrowningGrade() {
  const [mode, setMode] = useState<'learn' | 'guess'>('learn'); const [g, setG] = useState<G>(2); const [child, setChild] = useState(true); const [hours, setHours] = useState(1);
  const q = useQuiz<string>(3);
  const made = useMemo(() => { const r = stream(q.seed * 37 + 5); const grade = pickFrom(r, [1, 1, 2, 2, 3, 4, 5, 6] as G[]); const kid = r() < 0.7; const age = kid ? between(r, 1, 14) : between(r, 18, 71); const jig = (v: number, d: number) => (v === 0 ? 0 : Math.round(v + (r() - 0.5) * d)); const b = GRADE[grade][kid ? 'child' : 'adult']; return { grade, kid, age, place: pickFrom(r, ['a backyard pool', 'the Gulf at Clearwater', 'a canal in Cape Coral', 'a hotel pool in Kissimmee', 'a spring near High Springs', 'a bathtub']), v: [jig(b[0], 14), jig(b[1], 8), jig(b[2], 6), Math.min(99, jig(b[3], 3)), jig(b[4], 4)] as const }; }, [q.seed]);
  const learn = mode === 'learn'; const cur: G = learn ? g : made.grade; const info = GRADE[cur]; const b = learn ? info[child ? 'child' : 'adult'] : made.v; const show = learn || !!q.guess;
  const easy = cur === 1 || (cur === 2 && hours >= 6);
  const score = submersionScore({ mind: cur <= 3, rate: cur === 1 || easy, easy: cur === 1 || easy, noSupport: cur <= 2, pressure: cur <= 3 });
  const lungs: Lungs = cur === 1 ? 'clear' : cur === 2 ? 'some' : 'edema';
  const check = drownGrade({ lungs, low: cur === 4, breathing: cur < 5, pulse: cur !== 6 });
  const isKid = learn ? child : made.kid;
  return (
    <Frame id="drowning-grade" title="Six grades of drowning" sub="Look, listen, feel the pulse. The grade predicts the outcome and the place of care." src={['ev-jts', 'ev-wmsdrown', 'ev-shenoi', 'ev-aha']}>
      <Segmented value={mode} options={[{ v: 'learn', l: 'Explore the grades' }, { v: 'guess', l: 'New swimmer: grade it' }]} onChange={setMode} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <DrownedLungs fill={info.fill} froth={cur >= 3 && cur <= 5} title={show ? `Lungs in grade ${cur}` : 'Lungs of this swimmer'} />
          <p className="text-center text-xs text-muted-foreground">Pink: air sacs open. Blue: filled or collapsed.</p>
          <Monitor v={{ hr: b[0], sbp: b[1], dbp: b[2], spo2: b[3], rr: b[4] }} pulse={cur !== 6} rhythm={cur === 6 ? { kind: 'asystole' } : undefined} alarm={{ spo2: b[3] < 92, bp: cur === 4 || cur >= 5, rr: cur === 5 || cur === 6 || cur === 3 || cur === 4, hr: cur >= 5 }} />
        </div>
        <div className="space-y-3">
          {learn ? (
            <>
              <div className="flex flex-wrap gap-1.5">{([1, 2, 3, 4, 5, 6] as G[]).map((x) => <Chip key={x} on={g === x} onClick={() => setG(x)}>Grade {x}</Chip>)}</div>
              <Segmented value={child ? 'c' : 'a'} options={[{ v: 'c', l: 'Child, 3 years' }, { v: 'a', l: 'Adult' }]} onChange={(v) => setChild(v === 'c')} />
            </>
          ) : (
            <>
              <p className="text-sm">{made.age === 1 ? 'A 1-year-old' : `${[8, 11, 18].includes(made.age) || (made.age >= 80 && made.age < 90) ? 'An' : 'A'} ${made.age}-year-old`} pulled from {made.place}. <b>{info.look}.</b></p>
              <Guess q={q} ask="Which grade?" right={String(cur)} options={(['1', '2', '3', '4', '5', '6']).map((v) => ({ v, l: `Grade ${v}` }))} />
            </>
          )}
          {show && (
            <>
              <div>
                <div className="mb-1 flex justify-between text-sm"><span className="font-medium">Grade {check}: {info.name}</span><span className="tabular-nums">{info.die} die</span></div>
                <div className="grid grid-cols-6 items-end gap-1" aria-hidden>{([1, 2, 3, 4, 5, 6] as G[]).map((x) => <div key={x} className="text-center text-[10px]"><div className="mx-auto w-full rounded-t" style={{ height: 4 + GRADE[x].mid * 0.6, background: x === cur ? RED : 'hsl(var(--muted-foreground) / .35)' }} />{x}</div>)}</div>
              </div>
              <Verdict tone={cur <= 2 ? 'ok' : cur <= 4 ? 'warn' : 'stop'} title={info.where}><p>{info.look}. {info.act}</p></Verdict>
              {cur <= 2 && <Slider label="Hours since the water" value={hours} min={0} max={10} unit=" hours" onChange={setHours} />}
              {cur <= 2 && (
                <Verdict tone={hours >= (isKid ? 8 : 6) ? 'ok' : hours >= 6 ? 'info' : 'warn'} title={hours >= 6 ? (isKid ? `Submersion score ${score} of 5${hours >= 8 ? ': home if all is normal' : ': likely home at 8 hours'}` : 'Six hours normal: home') : 'Too early to go'}>
                  {hours >= 6 ? 'Normal thinking, breathing and oxygen without support, and an adult who can watch. No drowning strikes days later out of full health.' : `Trouble shows itself in the first hours. ${isKid ? 'The child score looks at 8 hours: thinking, breathing rate, labored breathing, airway support, pressure.' : ''}`}
                </Verdict>
              )}
              {cur >= 5 && <Bullets items={['Breaths before the defibrillator: the heart lacks oxygen, not a shock', 'No abdominal thrusts, no draining', 'Neck collar only after a dive, slide, boat or visible injury']} />}
            </>
          )}
          {!learn && q.guess && <NextBtn onClick={() => { q.next(); setHours(1); }}>Next swimmer</NextBtn>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2b. the dive lab ───────────── */
type DiveDx = 'age' | 'dcs2' | 'dcs1' | 'ear' | 'lung';
const DIVE: Record<DiveDx, { l: string; stories: string[]; why: string; act: string; chamber: boolean }> = {
  age: { l: 'Gas embolism', stories: ['Shot up from 12 m after losing the regulator. Cried out and passed out 2 minutes later.', 'A student in a 3 m training pool held her breath on the way up. Seizure at the surface, then a weak right side.', 'Surfaced, waved, and lost consciousness at minute 6. Pink froth at the lips.'], why: 'Brain signs on surfacing or within 10 minutes: air from a torn lung reached the brain arteries.', act: '100% oxygen, flat, chamber. Even if he wakes up.', chamber: true },
  dcs2: { l: 'Bends, type II', stories: ['Four dives in two days. Three hours after the last: heavy legs and no urge to pass urine.', 'Two deep dives today. After 90 minutes the room spins, he vomits, and one ear is deaf.', 'Five hours after a wreck dive: a band of numbness round the chest and an unsteady walk.'], why: 'Nerve signs after a gap: bubbles in the spinal cord or inner ear. Half begin within an hour, 90% by 6 hours.', act: '100% oxygen, fluids, chamber now. No scan first.', chamber: true },
  dcs1: { l: 'Bends, type I', stories: ['Two hours after a third dive: deep ache in the left shoulder, no injury, full movement.', 'Elbow pain and itchy marbled skin on the belly 4 hours after diving. Strength normal.'], why: 'Joint pain or skin marbling, normal nerves on a careful exam.', act: '100% oxygen and a call to the chamber. Recheck strength and walking each hour: it can move up to type II.', chamber: true },
  ear: { l: 'Ear squeeze', stories: ['Stabbing ear pain at 3 m on the way down. He went on. Now blood behind the drum.', 'A 12-year-old with a cold on her first dive: ear pain while sinking, muffled hearing after.'], why: 'Pain on the way DOWN: the middle ear could not take in air. The commonest diving injury.', act: 'No diving until healed. Ear drops only if the drum is whole. Spinning or deaf: see ENT.', chamber: false },
  lung: { l: 'Burst lung', stories: ['Held his breath on the way up from 6 m. Chest pain, and the skin over the neck crackles. Thinks clearly.', 'Sharp chest pain and a high, tinny voice after a panicked ascent. Nerves normal.'], why: 'Air leaked from overstretched lung into the tissues. No brain signs, so no embolism yet.', act: 'Oxygen, chest film for a collapsed lung, hours of watching for brain signs.', chamber: false },
};
function DiveLab() {
  const [tab, setTab] = useState<'column' | 'story'>('column');
  const [from, setFrom] = useState(20); const [depth, setDepth] = useState(20); const [hold, setHold] = useState(true); const [kind, setKind] = useState<DiveKind>('repeat'); const [after, setAfter] = useState(1);
  const q = useQuiz<DiveDx>(2);
  const s = useMemo(() => { const r = stream(q.seed * 91 + 3); const dx = pickFrom(r, ['age', 'age', 'dcs2', 'dcs2', 'dcs1', 'ear', 'lung'] as DiveDx[]); return { dx, text: pickFrom(r, DIVE[dx].stories), age: between(r, 14, 58) }; }, [q.seed]);
  const vol = boyle(6, from, depth); const free = boyle(1, from, depth); const y = (m: number) => 34 + (m / 40) * 204;
  const cap = 6.3; const burst = hold && vol > cap; const lung = hold ? vol : 6;
  const R = 13 * Math.cbrt(Math.min(24, lung) / 6);
  return (
    <Frame id="dive-lab" title="The dive lab" sub="Pressure squeezes on the way down and stretches on the way up. Then sort divers who feel ill at the dock." src={['ev-dive', 'ev-agetab', 'ev-dcs', 'ev-dan']}>
      <Segmented value={tab} options={[{ v: 'column', l: 'Water column' }, { v: 'story', l: 'Which diver?' }]} onChange={setTab} />
      {tab === 'column' ? (
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <svg viewBox="0 0 320 262" className="h-auto w-full rounded-xl" role="img" aria-label="Diver lungs at depth">
            <title>{`Lungs at ${depth} m hold ${lung.toFixed(1)} liters`}</title>
            <rect width={320} height={34} fill="hsl(200 80% 90%)" /><rect y={34} width={320} height={114} fill="hsl(200 70% 58%)" /><rect y={148} width={320} height={114} fill="hsl(212 70% 38%)" />
            <path d="M0,34 q10,-6 20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0" fill="none" stroke="#fff" strokeWidth={2} />
            {[0, 10, 20, 30, 40].map((m) => <g key={m} fill={m ? '#fff' : '#0f172a'}><line x1={0} x2={10} y1={y(m)} y2={y(m)} stroke={m ? '#fff' : '#0f172a'} /><text x={13} y={y(m) + (m ? 4 : -5)} fontSize={10.5}>{m} m · {ata(m)} atm</text></g>)}
            {hold && depth < from && <line x1={196} x2={196} y1={y(from)} y2={y(depth)} stroke="#fff" strokeDasharray="4 4" />}
            <g transform={`translate(196 ${clamp(y(depth), 30, 226)})`}>
              <path d="M-3,-26 h6 v12 h-6Z" fill="hsl(205 40% 85%)" stroke="#334155" strokeWidth={0.8} />
              <ellipse cx={-R * 0.78} cy={0} rx={R * 0.8} ry={R * 1.15} fill="hsl(350 70% 80%)" stroke={burst ? 'hsl(350 85% 42%)' : 'hsl(350 45% 50%)'} strokeWidth={burst ? 3 : 1.4} strokeDasharray={burst ? '5 3' : undefined} />
              <ellipse cx={R * 0.78} cy={0} rx={R * 0.8} ry={R * 1.15} fill="hsl(350 70% 80%)" stroke={burst ? 'hsl(350 85% 42%)' : 'hsl(350 45% 50%)'} strokeWidth={burst ? 3 : 1.4} strokeDasharray={burst ? '5 3' : undefined} />
              {burst && [[-34, -20], [36, -16], [-40, 6], [40, 10], [0, -34]].map(([a, c]) => <circle key={`${a}${c}`} cx={a} cy={c} r={3.4} fill="#fff" />)}
              <text x={R * 1.8 + 6} y={4} fontSize={13} fontWeight={700} fill="#fff" stroke="#0f172a" strokeWidth={2.5} paintOrder="stroke">{lung.toFixed(1)} L</text>
            </g>
            {!hold && [0, 1, 2, 3].map((i) => <circle key={i} cx={176 - i * 5} cy={clamp(y(depth) - 34 - i * 11, 6, 240)} r={2.5 + i * 0.9} fill="#fff" opacity={0.8} />)}
          </svg>
          <div className="space-y-3">
            <Slider label="Last full breath taken at" value={from} min={1} max={40} unit=" m" onChange={(v) => { setFrom(v); setDepth(Math.min(depth, v)); }} />
            <Slider label="Diver is now at" value={depth} min={0} max={from} unit=" m" onChange={setDepth} hint="Drag to 0 to surface" />
            <Toggle label="Holds the breath" on={hold} onChange={setHold} hint="Off: breathes out all the way up" />
            <div className="grid grid-cols-2 gap-2"><Stat label="Pressure" value={`${ata(depth).toFixed(1)} atm`} /><Stat label="Trapped gas grows" value={`× ${free.toFixed(2)}`} tone={burst ? RED : undefined} /></div>
            <Verdict tone={burst ? 'stop' : 'ok'} title={burst ? 'Overstretched: the lung can tear' : hold && depth === from ? 'Safe while he stays at this depth' : 'No stretch'}>
              <p className="tabular-nums">Boyle: 6 L × {ata(from).toFixed(1)} ÷ {ata(depth).toFixed(1)} = {vol.toFixed(1)} L.</p>
              <p className="mt-1">{burst ? 'The first meters below the surface matter most: from 10 m to 0 the volume doubles. Embolism is described after holding a breath from 1 m.' : 'Breathing out lets the extra gas leave. The same law hurts the ear on the way down.'}</p>
            </Verdict>
          </div>
          <div className="md:col-span-2 grid gap-3 md:grid-cols-2">
            <div>
              <Slider label="Hours since surfacing, first symptom" value={after} min={0} max={24} step={0.5} unit=" h" onChange={setAfter} />
              <Plot x={[0, 24]} y={[0, 100]} h={170} xLabel="hours after surfacing" yLabel="% of bends begun" xTicks={[0, 1, 6, 12, 18, 24]} yTicks={[0, 50, 90]} title="Onset of decompression sickness">
                {(sx, sy) => <g><path d={pathOf([0, 0.25, 0.5, 1, 2, 3, 4, 5, 6, 9, 12, 18, 24].map((h): [number, number] => [h, dcsBy(h)]), sx, sy)} fill="none" stroke={VIOLET} strokeWidth={2.5} /><circle cx={sx(1)} cy={sy(50)} r={4} fill={VIOLET} /><circle cx={sx(6)} cy={sy(90)} r={4} fill={VIOLET} /><line x1={sx(after)} x2={sx(after)} y1={sy(0)} y2={sy(100)} stroke={RED} /></g>}
              </Plot>
            </div>
            <div className="space-y-2">
              <Segmented label="When may he fly?" value={kind} options={[{ v: 'single', l: 'One dive' }, { v: 'repeat', l: 'Repeated' }, { v: 'deco', l: 'With stops' }]} onChange={setKind} />
              <Verdict tone={after >= FLY[kind].h ? 'ok' : 'warn'} title={`Wait at least ${FLY[kind].text}`}>{after >= FLY[kind].h ? 'The wait is over, if he is well.' : `${FLY[kind].h - after} hours to go. Any symptom: no flight at all, call Divers Alert Network, +1-919-684-9111.`}</Verdict>
              <p className="text-sm">{after < 0.2 ? 'Brain signs in the first 10 minutes mean gas embolism, not the bends.' : `By ${after} h about ${Math.round(dcsBy(after))}% of all cases have begun. Two points are published (1 and 6 hours); the line between is drawn.`}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <div className="rounded-xl border-2 border-dashed p-3 text-sm"><b>{s.age} years.</b> {s.text}</div>
          <Guess q={q} ask="What happened?" right={s.dx} options={(Object.keys(DIVE) as DiveDx[]).map((v) => ({ v, l: DIVE[v].l }))} />
          {q.guess && <><Verdict tone={DIVE[s.dx].chamber ? 'stop' : 'info'} title={`${DIVE[s.dx].l}: ${DIVE[s.dx].chamber ? 'chamber' : 'no chamber for this alone'}`}><p>{DIVE[s.dx].why}</p><p className="mt-1">{DIVE[s.dx].act}</p></Verdict><NextBtn onClick={q.next}>Next diver</NextBtn></>}
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 2c. plan the climb ───────────── */
type Sym = 'none' | 'head' | 'brain' | 'lung';
const SYM: Record<Sym, { l: string; tone: 'ok' | 'warn' | 'stop'; t: string; d: string }> = {
  none: { l: 'Feels well', tone: 'ok', t: 'Go on by the plan', d: 'Drink normally, no alcohol and no hard exercise in the first 48 hours.' },
  head: { l: 'Headache, sick', tone: 'warn', t: 'Acute mountain sickness: stay at this height', d: 'Rest, painkiller, treatment dose of acetazolamide. No higher bed until well. Go down if it does not improve.' },
  brain: { l: 'Staggers, confused', tone: 'stop', t: 'Cerebral edema: go down now', d: 'Descend 500 to 1,000 m at any hour, oxygen, dexamethasone. Test: walk heel to toe.' },
  lung: { l: 'Breathless at rest', tone: 'stop', t: 'Lung edema: go down now', d: 'Oxygen to above 90%, keep warm, carry if possible, as effort makes it worse. Nifedipine only if oxygen and descent fail (adult dose).' },
};
const PLANS: { l: string; v: number[] }[] = [{ l: 'Flight to Cusco', v: [100, 3400, 3400, 3400, 3700, 3700, 3400] }, { l: 'Careful trek', v: [1400, 2600, 3000, 3400, 3900, 3900, 4300, 4300] }, { l: 'Racing for the summit', v: [100, 2900, 3700, 4300, 4900] }, { l: 'Colorado ski week', v: [10, 2700, 2700, 2700, 2700] }];
function ClimbPlanner() {
  const [n, setN] = useState<number[]>(PLANS[0].v); const [sel, setSel] = useState(1); const [hist, setHist] = useState<'none' | 'ams' | 'edema'>('none'); const [child, setChild] = useState(true); const [kg, setKg] = useState(24); const [sym, setSym] = useState<Sym>('none');
  const i = clamp(sel, 0, n.length - 1); const f = climbFlags(n); const risk = climbRisk(n, hist); const w = child ? Math.min(kg, 60) : Math.max(kg, 40);
  const bad = (k: number) => f[k].first || f[k].jump || f[k].rest; const set = (d: number) => setN(n.map((v, k) => (k === i ? clamp(v + d, 0, 6000) : v)));
  const top = Math.max(4500, ...n) + 300; const X = (k: number) => 40 + (k * 292) / Math.max(1, n.length); const bw = 292 / Math.max(1, n.length); const Y = (a: number) => 176 - (a / top) * 160;
  const msg = f[i].first ? 'First night above 2,750 m straight from below 1,200 m.' : f[i].jump ? `Up ${f[i].gain} m in one night: more than 500 m above 3,000 m.` : f[i].rest ? 'More than 1,000 m gained since the last extra night: sleep here twice first.' : i === 0 ? 'Home.' : 'This night keeps the rules.';
  return (
    <Frame id="climb-planner" title="Plan the climb" sub="Each bar is a bed. Tap one and move it up or down; broken rules turn red." src={['ev-alt', 'ev-altafp', 'ev-altmsd']}>
      <Presets items={PLANS} onPick={(v) => { setN(v); setSel(1); setSym('none'); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <svg viewBox="0 0 340 200" className="h-auto w-full" role="group" aria-label="Sleeping altitude by night">
            <title>Sleeping altitude by night</title>
            {[0, 1000, 2000, 3000, 4000, 5000, 6000].filter((a) => a <= top).map((a) => <g key={a}><line x1={38} x2={334} y1={Y(a)} y2={Y(a)} stroke="currentColor" strokeOpacity={a === 3000 ? 0.7 : 0.15} strokeDasharray={a === 3000 ? '4 3' : undefined} /><text x={34} y={Y(a) + 3} textAnchor="end" fontSize={9.5} fill="currentColor">{a}</text></g>)}
            {n.map((a, k) => (
              <g key={k} role="button" tabIndex={0} aria-label={`Night ${k}: ${a} m${bad(k) ? ', breaks a rule' : ''}`} aria-pressed={k === i} className="cursor-pointer outline-none" onClick={() => setSel(k)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(k); } }}>
                <rect x={X(k) + 2} y={Y(a)} width={bw - 4} height={Math.max(2, 176 - Y(a))} rx={3} fill={bad(k) ? RED : k === 0 ? 'hsl(var(--muted-foreground))' : a >= 2750 ? BLUE : GREEN} opacity={k === i ? 1 : 0.6} stroke={k === i ? 'currentColor' : 'none'} strokeWidth={1.8} />
                <text x={X(k) + bw / 2} y={Y(a) - 4} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="currentColor">{bad(k) ? '! ' : ''}{a}</text>
                <text x={X(k) + bw / 2} y={189} textAnchor="middle" fontSize={9.5} fill="currentColor">{k === 0 ? 'home' : `n ${k}`}</text>
              </g>))}
          </svg>
          <div className="mt-1 flex flex-wrap gap-2">
            <Button variant="soft" onClick={() => set(100)}><ArrowUp className="h-4 w-4" /> 100 m</Button><Button variant="soft" onClick={() => set(-100)}><ArrowDown className="h-4 w-4" /> 100 m</Button>
            <Button variant="outline" disabled={n.length >= 10} onClick={() => { setN([...n.slice(0, i + 1), n[i], ...n.slice(i + 1)]); setSel(i + 1); }}>Extra night here</Button>
            <Button variant="outline" disabled={n.length <= 2 || i === 0} onClick={() => { setN(n.filter((_, k) => k !== i)); setSel(Math.max(0, i - 1)); }}>Drop night</Button>
          </div>
          <p className="mt-2 text-sm" aria-live="polite"><b>{i === 0 ? 'Home' : `Night ${i}`}, {n[i]} m ({Math.round(n[i] * 3.281).toLocaleString('en-US')} ft).</b> {msg}</p>
          <div className="mt-2"><Segmented label="Earlier trips" value={hist} options={[{ v: 'none', l: 'No illness' }, { v: 'ams', l: 'Bad mountain sickness' }, { v: 'edema', l: 'Brain or lung edema' }]} onChange={setHist} /></div>
        </div>
        <div className="space-y-3">
          <Verdict tone={risk === 'low' ? 'ok' : risk === 'moderate' ? 'warn' : 'stop'} title={`Risk of altitude illness: ${risk}`}>{risk === 'low' ? 'No drug needed. Keep the plan.' : risk === 'moderate' ? 'Add a night low down, or take acetazolamide from the day before.' : 'Change the plan. If it cannot change, acetazolamide from the day before.'}</Verdict>
          <Segmented value={child ? 'c' : 'a'} options={[{ v: 'c', l: 'Child' }, { v: 'a', l: 'Adult' }]} onChange={(v) => { setChild(v === 'c'); setKg(v === 'c' ? 24 : 76); }} />
          <Slider label="Weight" value={w} min={child ? 8 : 40} max={child ? 60 : 130} unit=" kg" onChange={setKg} />
          <div className="overflow-x-auto"><table className="w-full text-sm"><tbody>
            <tr className="border-b"><td className="w-[45%] py-1.5 pr-2 align-top font-medium">Acetazolamide, prevent</td><td className="tabular-nums">{acetPrevent(w, child)} mg every 12 h{child && <span className="block text-xs text-muted-foreground">1.25 mg/kg, max 125</span>}</td></tr>
            <tr className="border-b"><td className="w-[45%] py-1.5 pr-2 align-top font-medium">Acetazolamide, treat</td><td className="tabular-nums">{acetTreat(w, child)} mg every 12 h{child && <span className="block text-xs text-muted-foreground">2.5 mg/kg, max 250</span>}</td></tr>
            <tr className="border-b"><td className="w-[45%] py-1.5 pr-2 align-top font-medium">Dexamethasone, prevent</td><td>{child ? 'Not for children' : '2 mg every 6 h or 4 mg every 12 h'}</td></tr>
            <tr><td className="w-[45%] py-1.5 pr-2 align-top font-medium">Dexamethasone, brain edema</td><td className="tabular-nums">{child ? `${dexaChild(w)} mg every 6 h` : '8 mg, then 4 mg every 6 h'}{child && <span className="block text-xs text-muted-foreground">0.15 mg/kg, max 4</span>}</td></tr>
          </tbody></table></div>
          <div><div className="mb-1 text-sm font-medium">Tonight at {n[i]} m:</div><div className="flex flex-wrap gap-1.5">{(Object.keys(SYM) as Sym[]).map((s) => <Chip key={s} on={sym === s} onClick={() => setSym(s)}>{SYM[s].l}</Chip>)}</div></div>
          {sym !== 'none' && n[i] < 2000 ? <Verdict tone="info" title="Too low for altitude illness">Below about 2,400 m look for another cause: carbon monoxide from the stove, infection, dehydration, low sugar.</Verdict> : <Verdict tone={SYM[sym].tone} title={SYM[sym].t}>{SYM[sym].d}</Verdict>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3a. the line on the leg ───────────── */
const clockText = (h: number) => { const m = Math.round(((19 + h) % 24) * 60) % 1440; const H = Math.floor(m / 60); return `${((H + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${H >= 12 ? 'pm' : 'am'}`; };
const LEG = 'M78,14 C74,60 76,96 82,128 C76,150 74,176 82,206 C86,226 88,240 86,254 C78,266 60,272 56,282 C56,292 74,292 92,290 C108,290 116,284 116,272 C118,254 116,238 118,214 C126,184 130,160 122,134 C130,100 132,58 128,14Z';
const FAT = 'M66,14 C60,60 62,96 70,128 C60,150 58,176 70,206 C74,226 74,240 72,252 C62,264 48,270 46,282 C46,297 72,297 92,296 C114,296 128,288 128,272 C130,254 130,238 132,214 C142,184 146,160 134,134 C144,100 146,58 140,14Z';
const legY = (cm: number) => 256 - (clamp(cm, 0, 62) / 62) * 236;
function Leg({ edge, marks, bruise, bite, tone }: { edge: number; marks: { t: number; edge: number }[]; bruise: number; bite: Bite; tone: number }) {
  const y = legY(edge); const T = TONES[tone]; const wet = lesionColor(tone, 'red', 0.55), purple = lesionColor(tone, 'violet', 0.8);
  return (
    <svg viewBox="0 0 230 304" className="mx-auto h-auto w-full max-w-[320px]" role="img" aria-label="Leg with pen marks at the leading edge">
      <title>{`Swelling reaches ${edge.toFixed(0)} cm above the bite`}</title>
      <defs><clipPath id="ev-leg-swell"><rect x={0} y={y} width={230} height={304 - y} /></clipPath><clipPath id="ev-leg-calm"><rect x={0} y={0} width={230} height={y} /></clipPath></defs>
      <path d={LEG} fill={T.base} stroke={T.line} strokeWidth={1.2} clipPath="url(#ev-leg-calm)" />
      <path d={edge > 0 ? FAT : LEG} fill={edge > 0 ? wet : T.base} fillOpacity={edge > 0 ? 0.95 : 1} stroke={T.line} strokeWidth={1.2} clipPath="url(#ev-leg-swell)" />
      <path d="M92,118 q10,9 22,0 M94,131 q9,5 18,0" fill="none" stroke={T.line} strokeWidth={1.1} />
      {bruise > 0 && [[98, 240, 15], [90, 262, 11], [104, 214, 13], [96, 188, 10]].filter((_, k) => bruise > k).map(([a, b, r]) => <ellipse key={`${a}${b}`} cx={a} cy={b} rx={r} ry={r * 0.75} fill={purple} opacity={0.75} />)}
      {edge > 0 && <line x1={56} x2={148} y1={y} y2={y} stroke={RED} strokeWidth={1.2} strokeDasharray="3 3" />}
      {marks.map((m, k) => { const near = marks.slice(k + 1).some((x) => Math.abs(legY(x.edge) - legY(m.edge)) < 11); return <g key={`${m.t}-${k}`}><path d={`M60,${legY(m.edge)} q42,6 84,0`} fill="none" stroke="#1d4ed8" strokeWidth={2.2} />{!near && <text x={152} y={legY(m.edge) + 4} fontSize={11} fontWeight={700} fill="currentColor">{clockText(m.t)}</text>}</g>; })}
      <g fill={bite === 'dry' ? '#7f1d1d' : '#450a0a'}><circle cx={98} cy={252} r={2.2} /><circle cx={107} cy={252} r={2.2} /></g>
      <text x={4} y={256} fontSize={10.5} fill="currentColor">bite</text><line x1={26} x2={94} y1={252} y2={252} stroke="currentColor" strokeOpacity={0.4} />
      <text x={4} y={126} fontSize={10.5} fill="currentColor">knee</text>
    </svg>
  );
}
const BITES: { v: Bite; l: string }[] = [{ v: 'dry', l: 'Dry' }, { v: 'minimal', l: 'Minimal' }, { v: 'moderate', l: 'Moderate' }, { v: 'severe', l: 'Severe' }];
function SnakeLine() {
  const [bite, setBite] = useState<Bite>('moderate'); const [mystery, setMystery] = useState(0); const [prod, setProd] = useState<Product>('fab'); const [t, setT] = useState(1); const [doses, setDoses] = useState<Dose[]>([]); const [upkeep, setUpkeep] = useState(0); const [marks, setMarks] = useState<{ t: number; edge: number }[]>([{ t: 0, edge: 3 }, { t: 0.5, edge: 5.5 }]); const [kid, setKid] = useState(true);
  const tone = useTone();
  const sim = useMemo(() => snakeSim(bite, prod, doses, t), [bite, prod, doses, t]);
  const now = sim[sim.length - 1]; const P = PRODUCT[prod]; const severe = bite === 'severe'; const vials = doses.reduce((s, d) => s + d.vials, 0);
  const last = marks[marks.length - 1]; const since = last ? t - last.t : t; const moved = last ? now.edge - last.edge : 0;
  const start = (b: Bite, m = 0) => { setBite(b); setMystery(m); setT(0.5); setDoses([]); setUpkeep(0); const first = snakeSim(b, prod, [], 0.5); setMarks(b === 'dry' ? [] : [{ t: 0, edge: first[0].edge }]); };
  const go = (h: number) => setT((x) => Math.min(36, round(x + h, 1)));
  const give = (v: number, up = false) => { setDoses((d) => [...d, { t: round(t, 1), vials: v }]); if (up) setUpkeep((u) => u + 1); };
  const running = doses.some((d) => t - d.t < 1); const treated = doses.length > 0;
  const controlled = bite === 'minimal' ? t >= 3 : bite === 'dry' ? true : now.free <= 0.001 && treated;
  const badLabs = now.plt < 150 || now.fib < 200; const relapse = treated && now.free > 0 && sim.some((p) => p.free === 0);
  const need = !controlled && (bite === 'moderate' || severe);
  const verdict = bite === 'dry' ? { tone: t >= 8 ? 'ok' as const : 'info' as const, h: t >= 8 ? 'Eight hours, nothing: dry bite, home' : 'No swelling yet: watch at least 8 hours', b: 'Fang marks alone need no antivenom. Tetanus, repeat labs before leaving.' }
    : relapse ? { tone: 'warn' as const, h: 'Clotting is failing again', b: 'Fab fragments left the blood before the venom did. Give 2 vials and keep the 6-hour plan. This is why labs are repeated after discharge.' }
    : controlled ? (treated ? { tone: 'ok' as const, h: 'Initial control', b: prod === 'fab' ? `Edge still, labs rising. Now 2 vials every 6 hours for up to 3 doses (${Math.min(3, upkeep)} given).` : 'Edge still, labs rising. Watch at least 18 hours; 4 vials if signs come back.' } : { tone: 'ok' as const, h: 'Stopped by itself', b: 'Minimal bite: 12 to 24 hours of watching with repeat labs. No antivenom.' })
    : running ? { tone: 'info' as const, h: 'Antivenom is running in', b: 'One hour per round. Mark the edge again when it is in.' }
    : need ? { tone: 'stop' as const, h: treated ? 'No control yet: repeat the dose' : 'Venom is moving: give antivenom', b: `${since >= 0.5 && moved >= 1 ? `The edge climbed ${moved.toFixed(0)} cm in ${since < 1 ? `${Math.round(since * 60)} minutes` : `${since.toFixed(1)} hours`}. ` : ''}${badLabs ? 'Platelets or fibrinogen are low. ' : ''}${treated ? `Another ${P.repeat} vials.` : `First dose ${severe ? P.shock : P.first} vials${kid ? ', the same as for an adult' : ''}.`}` }
    : { tone: 'warn' as const, h: 'Small swelling, still moving', b: 'Mark every 15 to 30 minutes. If it keeps climbing or labs fall, treat.' };
  const pct = sim.filter((_, k) => k % 5 === 0 || k === sim.length - 1);
  const xMax = Math.max(6, Math.ceil(t / 6) * 6);
  return (
    <Frame id="snake-line" title="The line on the leg" sub="A pit viper bite at 7 pm. Mark, wait, mark again. Decide when, what and how many vials." src={['ev-uta', 'ev-crofab', 'ev-anavip']}>
      <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs"><span className="text-muted-foreground">Bite:</span>{BITES.map((b) => <Chip key={b.v} on={!mystery && bite === b.v} onClick={() => start(b.v)}>{b.l}</Chip>)}<Button variant="outline" className="px-3 py-1.5 text-xs" onClick={() => start(pickFrom(stream(mystery * 53 + 11), ['dry', 'minimal', 'moderate', 'moderate', 'severe'] as Bite[]), mystery + 1)}><Shuffle className="h-3.5 w-3.5" /> Mystery bite</Button></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Leg edge={now.edge} marks={marks} bruise={bite === 'severe' ? Math.min(4, now.edge / 8) : bite === 'moderate' ? Math.min(2.5, now.edge / 12) : 0} bite={bite} tone={tone} />
          <ToneBar className="mt-2" />
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2"><Stat label="Clock" value={clockText(t)} /><Stat label="Platelets ×10³" value={now.plt} tone={now.plt < 150 ? RED : undefined} /><Stat label="Fibrinogen mg/dL" value={now.fib} tone={now.fib < 200 ? RED : undefined} /></div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setMarks((m) => [...m.slice(-7), { t, edge: now.edge }])} disabled={bite === 'dry'}><Pencil className="h-4 w-4" /> Mark the edge</Button>
            <Button variant="soft" onClick={() => go(0.5)} disabled={t >= 36}>+30 min</Button><Button variant="soft" onClick={() => go(2)} disabled={t >= 36}>+2 h</Button><Button variant="soft" onClick={() => go(6)} disabled={t >= 36}>+6 h</Button>
          </div>
          <Segmented label="Antivenom on the shelf" value={prod} options={[{ v: 'fab', l: 'CroFab (Fab)' }, { v: 'fab2', l: 'Anavip (F(ab’)2)' }]} onChange={(v) => { setProd(v); setDoses([]); setUpkeep(0); }} />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={doses.length >= 12 || running} onClick={() => give(treated ? P.repeat : severe ? P.shock : P.first)}>Give {treated ? P.repeat : severe ? P.shock : P.first} vials</Button>
            <Button variant="outline" disabled={doses.length >= 12 || running || !treated} onClick={() => give(prod === 'fab' ? 2 : 4, true)}>Give {prod === 'fab' ? '2' : '4'} more later</Button>
            <Button variant="outline" onClick={() => start(bite, mystery)}><RotateCcw className="h-4 w-4" /> Restart</Button>
          </div>
          <Toggle label="The patient is a 16 kg child" on={kid} onChange={setKid} hint={kid ? 'Same number of vials. Only the bag of fluid may be smaller.' : 'Adult'} />
          <Verdict tone={verdict.tone} title={verdict.h}>{verdict.b}</Verdict>
          {bite === 'severe' && !controlled && <p className="text-sm">Severe: vomiting, low pressure, bleeding or fast swelling. First dose {prod === 'fab' ? '8 to 12' : '10'} vials.</p>}
          <p className="text-sm tabular-nums">Vials so far: <b>{vials}</b>. If {Math.max(1, doses.length - upkeep) === 1 ? 'one round controls' : `${doses.length - upkeep} rounds control`} it, the whole course is {vialTotal(prod, Math.max(1, doses.length - upkeep), severe, prod === 'fab' ? 3 : 0)} vials{prod === 'fab' ? ', three later doses of 2 included' : ''}.</p>
        </div>
      </div>
      <Plot x={[0, xMax]} y={[0, 110]} h={170} xLabel="hours after the bite" yLabel="% of the first value" xTicks={Array.from({ length: 7 }, (_, k) => (xMax / 6) * k)} yTicks={[0, 50, 100]} title="Platelets and fibrinogen after the bite">
        {(sx, sy) => <g>{doses.map((d, k) => <g key={k}><rect x={sx(d.t)} y={sy(110)} width={Math.max(2, sx(Math.min(xMax, d.t + 1)) - sx(d.t))} height={sy(0) - sy(110)} fill={GREEN} opacity={0.18} /></g>)}<path d={pathOf(pct.map((p): [number, number] => [p.t, (p.plt / 240) * 100]), sx, sy)} fill="none" stroke={RED} strokeWidth={2.4} /><path d={pathOf(pct.map((p): [number, number] => [p.t, (p.fib / 310) * 100]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.4} strokeDasharray="6 3" /></g>}
      </Plot>
      <p className="text-xs text-muted-foreground"><span style={{ color: RED }}>Solid: platelets</span>. <span style={{ color: BLUE }}>Dashed: fibrinogen</span>. Green: antivenom running. The speed of swelling and the lab curves are a teaching model; doses, times and definitions are from the consensus paper and labels.</p>
    </Frame>
  );
}

/* ───────────── 3b. who bit me ───────────── */
type Biter = 'viper' | 'coral' | 'widow' | 'recluse' | 'mrsa' | 'ant' | 'hives' | 'scorp';
interface BiterInfo { l: string; stories: string[]; skin: (r: () => number) => Lesion[]; why: string; act: string; drug: string; places: string[]; plan: PlanId }
type PlanId = 'viperplan' | 'neuro' | 'cramps' | 'wound' | 'drain' | 'leave' | 'epi' | 'pain';
const PLAN: Record<PlanId, string> = { viperplan: 'Mark the edge, labs, pit viper antivenom', neuro: 'Admit 24 h, hourly nerve checks', cramps: 'Opioid and a benzodiazepine; antivenin if severe', wound: 'Wound care only, look for blood breakdown', drain: 'Open and drain the abscess', leave: 'Leave the blisters closed, itch relief', epi: 'Epinephrine into the thigh now', pain: 'Pain relief, watch briefly' };
const FL: Record<string, [number, number]> = { Pensacola: [10, 18], Tallahassee: [47, 20], Jacksonville: [83, 24], Gainesville: [74, 33], Ocala: [77, 41], Orlando: [87, 52], Tampa: [74, 58], 'Fort Myers': [82, 76], Miami: [102, 88], 'Key West': [80, 105] };
const BITER: Record<Biter, BiterInfo> = {
  viper: { l: 'Pit viper', stories: ['Reached under a palmetto for a ball. Instant burning pain; the hand doubled in size within the hour.', 'Walked the dog at dusk in sandals. Two punctures, pain 9 of 10, swelling past the ankle, tingling lips.'], skin: (r) => [{ k: 'macule', x: 122, y: 84, r: 58, hue: 'red', s: 0.55, soft: true, seed: 3 }, { k: 'purpura', x: 116, y: 80, r: 30, hue: 'violet', s: 0.8, irr: 0.4, seed: between(r, 1, 90) }, { k: 'bulla', x: 146, y: 70, r: 11, seed: 5 }, { k: 'erosion', x: 108, y: 84, r: 2.6 }, { k: 'erosion', x: 124, y: 84, r: 2.6 }], why: 'Pain at once, then swelling and bruising that climb. Florida has five pit vipers.', act: 'Rings off, limb raised, no tie, no ice.', drug: 'CroFab 4 to 6 vials or Anavip 10 vials if the edge moves or labs fall. Same in children.', places: ['Ocala', 'Gainesville', 'Tampa', 'Tallahassee', 'Miami'], plan: 'viperplan' },
  coral: { l: 'Coral snake', stories: ['Picked up a thin, shiny snake with red touching yellow. It chewed on a finger. Hardly any pain.', 'Moved leaf litter; a small banded snake with a black snout hung on to the web of his hand. He feels fine.'], skin: () => [{ k: 'erosion', x: 112, y: 80, r: 2 }, { k: 'erosion', x: 122, y: 82, r: 2 }, { k: 'macule', x: 117, y: 81, r: 10, hue: 'red', s: 0.25, soft: true }], why: 'Almost nothing to see. The venom blocks nerves, up to 13 hours later.', act: 'Test eyelids, eye movement, voice, neck strength and breathing volume every hour.', drug: 'Coral antivenin 3 to 5 vials with the first sign, not before (label).', places: ['Gainesville', 'Orlando', 'Fort Myers', 'Miami'], plan: 'neuro' },
  widow: { l: 'Black widow', stories: ['Cleaned the shed. A pinprick, then cramps rolling up into a board-hard belly. Sweating, pressure 164/98.', 'Pulled on an old work boot. Within an hour the thigh and back cramp and one foot is dripping with sweat.'], skin: () => [{ k: 'macule', x: 120, y: 80, r: 26, hue: 'red', s: 0.45, soft: true }, { k: 'macule', x: 120, y: 80, r: 13, hue: 'pale', s: 0.8, soft: true }, { k: 'erosion', x: 118, y: 80, r: 1.6 }, { k: 'erosion', x: 123, y: 80, r: 1.6 }], why: 'Small target mark, sweat round it, cramps that climb. The belly is rigid but not tender in one spot.', act: 'Relief of pain and spasm; watch the pressure.', drug: 'Severe or a small child: one vial of widow antivenin over 15 minutes. Ready for anaphylaxis.', places: ['Pensacola', 'Jacksonville', 'Orlando', 'Tampa'], plan: 'cramps' },
  recluse: { l: 'Brown recluse', stories: ['Back from a week in a cabin in Missouri. Bite on the thigh on Monday; by Wednesday a blue-gray center with a white rim.', 'Unpacked boxes sent from Arkansas. Two days later a dry, sinking dark patch, pain worse than it looks.'], skin: () => [{ k: 'macule', x: 120, y: 82, r: 48, hue: 'red', s: 0.5, irr: 0.35, soft: true, seed: 4 }, { k: 'macule', x: 122, y: 84, r: 30, hue: 'pale', s: 0.9, irr: 0.4, seed: 8 }, { k: 'macule', x: 122, y: 86, r: 17, hue: 'blue', s: 0.85, irr: 0.35, seed: 12 }, { k: 'erosion', x: 122, y: 86, r: 4 }], why: 'Red, white and blue over days, dry, sinking, after contact with the Midwest or south central states.', act: 'Clean, cover, tetanus. Fever, dark urine or pallor in a child: test for blood breakdown.', drug: 'None is proven. No dapsone.', places: ['Orlando', 'Tallahassee', 'Jacksonville'], plan: 'wound' },
  mrsa: { l: 'Skin abscess (MRSA)', stories: ['"A spider got me" on the buttock. Nobody saw it. Three days, hot, yellow center, never left Florida.', 'A wrestler with a painful red lump on the forearm; his teammate had one last week. He blames a spider.'], skin: () => [{ k: 'nodule', x: 120, y: 82, r: 34, hue: 'red', s: 0.8, flare: 1 }, { k: 'pustule', x: 120, y: 78, r: 10 }], why: 'Raised, hot, full of pus, no witness, no travel. That is staph, not a spider.', act: 'Drain it. Antibiotics by size, fever and risk.', drug: 'See Derm Master for the antibiotic choice.', places: ['Tampa', 'Miami', 'Orlando', 'Fort Myers'], plan: 'drain' },
  ant: { l: 'Fire ants', stories: ['Stood on a sandy mound yesterday. Burning at once; today little yellow blisters round the ankle.', 'Toddler sat down in the grass at a picnic. Next morning rows of small pus-like blisters. Plays, no fever.'], skin: (r) => { const a = between(r, 0, 6); return Array.from({ length: 9 }, (_, i): Lesion => ({ k: 'pustule', x: 120 + Math.cos((i + a) * 0.9) * (26 + (i % 3) * 13), y: 80 + Math.sin((i + a) * 0.9) * (20 + (i % 3) * 11), r: 5, flare: 1, seed: i + 2 })); }, why: 'Many stings in rings; a sterile blister the next day.', act: 'It looks like infection and is not. Wash, cool, antihistamine for itch.', drug: 'No antibiotics.', places: ['Pensacola', 'Tallahassee', 'Ocala', 'Miami'], plan: 'leave' },
  hives: { l: 'Sting with anaphylaxis', stories: ['Stung by a wasp 10 minutes ago. Hives all over, hoarse, vomits, pressure 82/44.', 'Fire ant stings at soccer practice. Now wheezing, itching everywhere, dizzy when standing.'], skin: (r) => { const o = between(r, 0, 20); return [[60, 50, 24], [120, 90, 34], [176, 56, 26], [70, 122, 20], [190, 122, 22]].map(([x, y, q], i): Lesion => ({ k: 'wheal', x: x + (o % 7), y, r: q, irr: 0.45, seed: i * 9 + o, s: 0.7 })); }, why: 'Skin plus breathing, gut or pressure within minutes of a sting.', act: 'Lay flat, second dose after 5 minutes if no better.', drug: 'Epinephrine 0.01 mg/kg into the thigh; the Anaphylaxis page has the details. Later: venom shots at the allergist.', places: ['Orlando', 'Jacksonville', 'Miami', 'Tampa'], plan: 'epi' },
  scorp: { l: 'Florida scorpion', stories: ['Shook out a beach towel. Sharp sting on the toe, sore and tingly, nothing else after an hour.', 'Something with pincers in the sink. Thumb hurts like a wasp sting. Eyes, speech and walking normal.'], skin: () => [{ k: 'papule', x: 120, y: 82, r: 6, hue: 'red', s: 0.7 }, { k: 'macule', x: 120, y: 82, r: 18, hue: 'red', s: 0.3, soft: true }], why: 'Local pain only. The dangerous bark scorpion lives in Arizona and nearby.', act: 'Cool pack, simple pain relief.', drug: 'Anascorp is for roving eyes, drooling and thrashing after a bark scorpion, mostly in children.', places: ['Key West', 'Fort Myers', 'Miami', 'Tampa'], plan: 'pain' },
};
function Florida({ place }: { place: string }) {
  const [x, y] = FL[place] ?? FL.Orlando;
  return (
    <svg viewBox="0 0 120 112" className="h-auto w-full max-w-[150px]" role="img" aria-label={`Map of Florida, ${place}`}>
      <title>{`Florida: ${place}`}</title>
      <path d="M4,13 L48,14 L50,18 L78,19 L81,23 L85,19 L88,34 L97,52 L103,70 L105,84 L100,94 L93,91 L85,79 L78,68 L73,60 L71,48 L68,38 L60,29 L52,28 L45,33 L38,29 L26,22 L5,23Z" fill="hsl(110 30% 60%)" fillOpacity={0.4} stroke="currentColor" strokeOpacity={0.6} strokeLinejoin="round" />
      <path d="M100,98 l-4,2 M92,102 l-4,1 M84,104 l-5,1" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
      <circle cx={x} cy={y} r={4.5} fill={RED} stroke="#fff" strokeWidth={1.2} />
      <text x={2} y={76} fontSize={11.5} fontWeight={700} fill="currentColor">{place}</text>
    </svg>
  );
}
function WhoBitMe() {
  const q = useQuiz<Biter>(4); const [plan, setPlan] = useState<PlanId | null>(null); const [planOk, setPlanOk] = useState(0);
  const c = useMemo(() => {
    const r = stream(q.seed * 61 + 9); const id = pickFrom(r, Object.keys(BITER) as Biter[]); const b = BITER[id];
    const others = (Object.keys(BITER) as Biter[]).filter((x) => x !== id); const opts: Biter[] = [id];
    while (opts.length < 4) { const x = pickFrom(r, others); if (!opts.includes(x)) opts.push(x); }
    const plans: PlanId[] = [b.plan]; while (plans.length < 4) { const p = pickFrom(r, Object.keys(PLAN) as PlanId[]); if (!plans.includes(p)) plans.push(p); }
    const mixUp = <T,>(a: T[]) => { const k = Math.floor(r() * a.length); return [...a.slice(k), ...a.slice(0, k)]; };
    return { id, b, text: pickFrom(r, b.stories), place: pickFrom(r, b.places), tone: between(r, 0, 5), skin: b.skin(r), opts: mixUp(opts), plans: mixUp(plans) };
  }, [q.seed]);
  const next = () => { q.next(); setPlan(null); };
  return (
    <Frame id="who-bit-me" title="Who bit me?" sub="A story, a place in Florida, a patch of skin. Name the culprit, then the plan. Skin tone changes with every patient." src={['ev-ufsnake', 'ev-spider', 'ev-coral', 'ev-widow', 'ev-fireant', 'ev-arthro']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <SkinPatch lesions={c.skin} tone={c.tone} title={q.guess ? c.b.l : 'The skin of this patient'} />
          <div className="mt-2 flex items-center gap-3"><Florida place={c.place} /><p className="min-w-0 text-sm">{c.text}</p></div>
        </div>
        <div className="space-y-3">
          <Guess q={q} ask="Who or what?" right={c.id} options={c.opts.map((v) => ({ v, l: BITER[v].l }))} />
          {q.guess && (
            <>
              <Verdict tone={q.guess === c.id ? 'ok' : 'warn'} title={c.b.l}>{c.b.why}</Verdict>
              <div><div className="mb-1 text-sm font-medium">And the plan?</div><div className="flex flex-col gap-1.5">{c.plans.map((p) => <Chip key={p} on={plan === p} disabled={!!plan} tone={plan ? (p === c.b.plan ? 'right' : p === plan ? 'wrong' : undefined) : undefined} onClick={() => { setPlan(p); if (p === c.b.plan) setPlanOk((v) => v + 1); }}>{PLAN[p]}</Chip>)}</div></div>
              {plan && <Verdict tone="info" title={`${plan === c.b.plan ? 'Right' : 'Better'}: ${PLAN[c.b.plan]}`}><p>{c.b.act}</p><p className="mt-1"><b>Drug:</b> {c.b.drug}</p>{c.id === 'hives' && <p className="mt-1"><Go id="anaphylaxis">Open Anaphylaxis</Go></p>}</Verdict>}
              <div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">Plans right: {planOk}</span><Button onClick={next}><Shuffle className="h-4 w-4" /> Next patient</Button></div>
            </>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3c. first aid by the sea ───────────── */
type Sea = 'ray' | 'lion' | 'jelly' | 'pmow' | 'cig' | 'scom';
type SeaAct = 'sea' | 'fresh' | 'lift' | 'hot' | 'ice' | 'vinegar' | 'spine' | 'anti' | 'rub';
const ACT: Record<SeaAct, string> = { sea: 'Rinse with seawater', fresh: 'Rinse with tap water', lift: 'Lift tentacles off', hot: 'Hot water', ice: 'Ice', vinegar: 'Vinegar', spine: 'Look for a spine', anti: 'Antihistamine', rub: 'Rub with sand' };
interface SeaInfo { l: string; story: string; need: SeaAct[]; ok: SeaAct[]; bad: Partial<Record<SeaAct, string>>; after: string; range: [number, number] | null; mins: string }
const SEA: Record<Sea, SeaInfo> = {
  ray: { l: 'Stingray', story: 'Stepped on something flat in knee-deep water. A jagged cut above the ankle, pain far out of proportion.', need: ['hot', 'spine'], ok: ['sea'], bad: { vinegar: 'Vinegar acts on jellyfish stinging cells; a ray has none.', ice: 'Cold leaves the venom active.', rub: 'Sand goes into a deep cut.' }, after: 'Of those given only hot water, 88% were pain free within 30 minutes. A film can miss the spine: look into the wound. Deep wound: antibiotics are reasonable. A sting in the chest or belly is a stab wound.', range: [40, 45], mins: '30 to 90 minutes' },
  lion: { l: 'Lionfish', story: 'Cleaning a speared fish with striped, feathery fins on the dock. Three punctures in the thumb, throbbing to the elbow.', need: ['hot', 'spine'], ok: ['sea'], bad: { vinegar: 'No stinging cells here either.', ice: 'Cold brings no relief from spine venom.', rub: 'It pushes spine pieces deeper.' }, after: 'Heat breaks down the protein venom. Fever or spreading redness later: think of Vibrio.', range: [40, 45], mins: '30 to 90 minutes' },
  jelly: { l: 'Jellyfish', story: 'A child swims into a pale bell. Red whips across the thigh, threads still stuck on.', need: ['sea', 'lift', 'hot'], ok: [], bad: { fresh: 'Fresh water makes unfired stinging cells burst.', vinegar: 'Not recommended for most jellyfish in US coastal waters; in some it fires more cells.', ice: 'It dulls pain a little, but heat works better.', rub: 'Rubbing fires the cells left on the skin.' }, after: 'Hot pack or water at 41 to 45 °C for 20 minutes. Trouble breathing or hives far from the sting: epinephrine.', range: [41, 45], mins: '20 minutes' },
  pmow: { l: 'Portuguese man-of-war', story: 'A blue balloon on the Atlantic beach in winter. Long beaded welts round the arm, strong pain.', need: ['sea', 'lift', 'hot'], ok: ['vinegar'], bad: { fresh: 'Fresh water fires more cells.', ice: 'Heat gives better relief.', rub: 'Rubbing fires the cells left on the skin.' }, after: 'The one Florida sting for which the Red Cross review says vinegar may help. Sources disagree, and seawater with heat is safe either way. Dead ones on the sand still sting.', range: [41, 45], mins: '20 minutes' },
  cig: { l: 'Barracuda dinner', story: 'Diarrhea 5 hours after grilled barracuda. Next day the lips tingle and a cold can of soda burns the hand.', need: [], ok: [], bad: { hot: 'This is a toxin in the meal, not in the skin.', anti: 'Not histamine: antihistamines do not cure it.', vinegar: 'Nothing to rinse.', ice: 'Cold is what hurts.' }, after: 'Ciguatera. No antidote: fluids and symptom relief, report the meal to the health department. Large reef fish carry it, and cooking does not destroy it.', range: null, mins: '' },
  scom: { l: 'Tuna on the pier', story: 'Three friends share warm tuna. Half an hour later all are red, itchy and have a pounding headache.', need: ['anti'], ok: [], bad: { hot: 'No sting to heat.', vinegar: 'Nothing to rinse.', ice: 'Nothing to cool.' }, after: 'Scombroid: histamine made by bacteria in fish kept too warm. Not a fish allergy, as the whole table is ill. Wheeze or low pressure is treated like anaphylaxis.', range: null, mins: '' },
};
function SeaCreature({ id }: { id: Sea }) {
  const w = 'hsl(200 70% 60%)';
  return (
    <svg viewBox="0 0 240 130" className="h-auto w-full rounded-xl" role="img" aria-label={SEA[id].l}>
      <title>{SEA[id].l}</title>
      <rect width={240} height={130} fill={w} opacity={0.35} /><path d="M0,112 q30,-8 60,0 t60,0 t60,0 t60,0 V130 H0Z" fill="hsl(42 60% 70%)" />
      {id === 'ray' && <g><path d="M60,74 C84,40 130,40 154,74 C130,104 84,104 60,74Z" fill="hsl(35 28% 48%)" stroke="hsl(35 30% 28%)" /><path d="M150,74 C178,72 200,64 226,50" fill="none" stroke="hsl(35 30% 32%)" strokeWidth={4} strokeLinecap="round" /><path d="M186,68 l14,-15 l-3,14Z" fill="#fff" stroke="hsl(350 70% 45%)" strokeWidth={1.4} /><circle cx={78} cy={68} r={3} fill="#111" /><circle cx={78} cy={81} r={3} fill="#111" /><text x={166} y={36} fontSize={11} fill="currentColor">barbed spine</text></g>}
      {id === 'lion' && <g><path d="M62,72 C80,46 134,46 158,66 L186,50 L182,74 L188,96 L158,82 C132,98 82,98 62,72Z" fill="hsl(12 70% 56%)" stroke="hsl(12 60% 30%)" />{[84, 98, 112, 126, 140].map((x) => <path key={x} d={`M${x},52 q-4,20 2,41`} stroke="#fff" strokeWidth={4} fill="none" />)}{[78, 90, 102, 114, 126, 138].map((x, i) => <line key={x} x1={x} x2={x - 6 + i * 2} y1={54} y2={14 + (i % 2) * 6} stroke="hsl(12 60% 30%)" strokeWidth={2} />)}{[92, 106, 120].map((x) => <line key={x} x1={x} x2={x + 6} y1={90} y2={112} stroke="hsl(12 60% 40%)" strokeWidth={2} />)}<circle cx={74} cy={68} r={3} fill="#111" /><text x={152} y={30} fontSize={11} fill="currentColor">venom spines</text></g>}
      {id === 'jelly' && <g><path d="M82,56 C82,16 158,16 158,56 Q148,62 139,56 Q130,62 120,56 Q110,62 101,56 Q92,62 82,56Z" fill="hsl(300 40% 82%)" stroke="hsl(300 30% 50%)" />{[90, 102, 114, 126, 138, 150].map((x, i) => <path key={x} d={`M${x},58 q${i % 2 ? 8 : -8},16 0,30 t0,26`} fill="none" stroke="hsl(300 35% 50%)" strokeWidth={1.8} />)}</g>}
      {id === 'pmow' && <g><path d="M74,54 C80,24 132,10 166,46 C158,58 90,62 74,54Z" fill="hsl(230 70% 72%)" stroke="hsl(230 60% 42%)" /><path d="M92,34 Q120,16 150,34" fill="none" stroke="hsl(310 70% 65%)" strokeWidth={4} />{[92, 108, 124, 140].map((x, i) => <path key={x} d={`M${x},58 q${i % 2 ? 10 : -10},18 2,36 t-2,30`} fill="none" stroke="hsl(230 70% 42%)" strokeWidth={2.2} strokeDasharray="1 4" strokeLinecap="round" />)}</g>}
      {id === 'cig' && <g><path d="M36,66 C80,46 156,48 188,64 L214,48 L208,66 L214,86 L188,72 C156,86 80,86 36,66Z" fill="hsl(205 18% 58%)" stroke="hsl(205 25% 30%)" /><path d="M36,66 l24,4" stroke="#111" strokeWidth={1.4} /><circle cx={62} cy={61} r={3} fill="#111" />{[92, 114, 136, 158].map((x) => <circle key={x} cx={x} cy={62 + (x % 3)} r={3} fill="hsl(205 30% 32%)" />)}</g>}
      {id === 'scom' && <g><ellipse cx={120} cy={72} rx={80} ry={34} fill="#fff" stroke="#94a3b8" /><ellipse cx={120} cy={68} rx={60} ry={23} fill="none" stroke="#cbd5e1" /><path d="M82,66 C96,48 146,48 160,66 C150,82 92,82 82,66Z" fill="hsl(352 55% 52%)" stroke="hsl(352 50% 32%)" />{[98, 114, 130, 146].map((x) => <path key={x} d={`M${x},56 q-6,10 0,20`} stroke="hsl(352 60% 72%)" fill="none" strokeWidth={1.8} />)}</g>}
    </svg>
  );
}
function SeaFirstAid() {
  const [id, setId] = useState<Sea>('ray'); const [pick, setPick] = useState<SeaAct[]>([]); const [done, setDone] = useState(false); const [temp, setTemp] = useState(36); const [score, setScore] = useState({ ok: 0, n: 0 });
  const s = SEA[id]; const choose = (x: Sea) => { setId(x); setPick([]); setDone(false); setTemp(36); };
  const toggle = (a: SeaAct) => { if (done) return; setPick((p) => (p.includes(a) ? p.filter((x) => x !== a) : [...p, a])); };
  const wrong = pick.filter((a) => !s.need.includes(a) && !s.ok.includes(a)); const missed = s.need.filter((a) => !pick.includes(a)); const perfect = wrong.length === 0 && missed.length === 0;
  const pain = s.range ? (temp < s.range[0] ? Math.round(clamp(9 - (temp - 20) * 0.14, 5, 9)) : temp <= 45 ? 1 : 2) : 0;
  return (
    <Frame id="sea-first-aid" title="First aid by the sea" sub="Six beach patients. Pick everything you would do, then check." src={['ev-ray', 'ev-lion', 'ev-jelly', 'ev-fish']}>
      <div className="mb-3 flex flex-wrap gap-1.5">{(Object.keys(SEA) as Sea[]).map((x) => <Chip key={x} on={id === x} onClick={() => choose(x)}>{SEA[x].l}</Chip>)}</div>
      <div className="grid gap-4 md:grid-cols-2">
        <div><SeaCreature id={id} /><p className="mt-2 text-sm">{s.story}</p></div>
        <div className="space-y-3">
          <div className="flex items-baseline justify-between text-sm"><span className="font-medium">What would you do?</span><span className="text-xs text-muted-foreground">{score.ok} of {score.n} perfect</span></div>
          <div className="flex flex-wrap gap-1.5">{(Object.keys(ACT) as SeaAct[]).map((a) => <Chip key={a} on={pick.includes(a)} disabled={done} tone={done ? (s.need.includes(a) ? 'right' : pick.includes(a) && !s.ok.includes(a) ? 'wrong' : undefined) : undefined} onClick={() => toggle(a)}>{ACT[a]}</Chip>)}</div>
          {!done ? <Button onClick={() => { setDone(true); setScore((v) => ({ ok: v.ok + Number(perfect), n: v.n + 1 })); }}>{pick.length ? 'Check' : 'None of these'}</Button> : (
            <>
              <Verdict tone={perfect ? 'ok' : 'warn'} title={perfect ? 'Exactly right' : s.need.length ? `Needed: ${s.need.map((a) => ACT[a].toLowerCase()).join(', ')}` : 'None of these helps'}>
                {wrong.length > 0 && <Bullets items={wrong.map((a) => `${ACT[a]}: ${s.bad[a] ?? 'no benefit here.'}`)} />}
                <p className="mt-1">{s.after}</p>
              </Verdict>
              {s.range && (
                <div className="rounded-xl border p-3">
                  <Slider label="Water temperature" value={temp} min={20} max={55} unit=" °C" onChange={setTemp} hint={`${Math.round(toF(temp))} °F. Test with a hand that was not stung.`} />
                  <div className="mt-2 flex items-center gap-2 text-sm"><span className="w-10">Pain</span><div className="h-3 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full" style={{ width: `${pain * 10}%`, background: pain > 4 ? RED : GREEN }} /></div><b className="w-12 text-right tabular-nums">{pain}/10</b></div>
                  <p className="mt-1 text-sm" aria-live="polite">{temp > 45 ? 'Too hot: this scalds, and a numb foot does not feel it.' : temp >= s.range[0] ? `Right range. Keep it there for ${s.mins}, topping up as it cools.` : 'Too cool: no relief yet.'}</p>
                </div>
              )}
              <NextBtn onClick={() => { const k = Object.keys(SEA) as Sea[]; choose(k[(k.indexOf(id) + 1) % k.length]); }}>Next patient</NextBtn>
            </>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4a. the carbon monoxide clock ───────────── */
type CoStart = { c0: number; mask: number; chamber: number | null };
function CoClock() {
  const [c0, setC0] = useState(32); const [mask, setMask] = useState(30); const [useCh, setUseCh] = useState(false); const [chAt, setChAt] = useState(120); const [mode, setMode] = useState<'treat' | 'back'>('treat');
  const [drawn, setDrawn] = useState(9); const [airMin, setAirMin] = useState(40); const [maskMin, setMaskMin] = useState(60);
  const c = useClock({ rate: 12, max: 480 }); const t = c.t;
  const ch = useCh ? Math.max(chAt, mask) : null;
  const now = coLevel(c0, t, mask, ch); const sat = trueSat(now); const shown = shownSat(now);
  const phase = t < mask ? 'air' : ch !== null && t >= ch && t < ch + 90 ? 'chamber' : 'mask';
  const curve = (f: (m: number) => number) => Array.from({ length: 97 }, (_, k): [number, number] => [(k * 5) / 60, f(k * 5)]);
  const reach = (() => { for (let m = 0; m <= 1500; m += 1) if (coLevel(c0, m, mask, ch) <= 3) return m; return 1500; })();
  const co = Math.round(now); const empty = 2;
  const before = clamp((drawn / washout(1, airMin, HALF.air)) / washout(1, maskMin, HALF.mask), 0, 99);
  const pick = (v: CoStart) => { setC0(v.c0); setMask(v.mask); setUseCh(v.chamber !== null); if (v.chamber !== null) setChAt(v.chamber); c.reset(); };
  const hm = (m: number) => (m < 60 ? `${Math.round(m)} min` : `${Math.floor(Math.round(m) / 60)} h ${Math.round(m) % 60} min`);
  return (
    <Frame id="co-clock" title="The carbon monoxide clock" sub="One hundred hemoglobin seats. Run the clock and watch who leaves, while the finger probe says all is well." src={['ev-acepco', 'ev-cdcco', 'ev-comerck']}>
      <Segmented value={mode} options={[{ v: 'treat', l: 'Treat and wash out' }, { v: 'back', l: 'What was it at home?' }]} onChange={(m) => { setMode(m); c.setRunning(false); }} />
      {mode === 'treat' ? (
        <div className="mt-3">
          <Presets items={[{ l: 'Generator, mask at 30 min', v: { c0: 32, mask: 30, chamber: null } }, { l: 'No oxygen for 4 hours', v: { c0: 32, mask: 240, chamber: null } }, { l: 'Pregnant, chamber at 2 h', v: { c0: 24, mask: 20, chamber: 120 } }]} onPick={pick} />
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <div className="grid grid-cols-[1fr_auto] gap-3">
                <svg viewBox="0 0 200 200" className="h-auto w-full" role="img" aria-label="One hundred hemoglobin seats">
                  <title>{`${co} of 100 seats hold carbon monoxide`}</title>
                  {Array.from({ length: 100 }, (_, i) => { const x = 11 + (i % 10) * 19.6, y = 11 + Math.floor(i / 10) * 19.6; const k = i < co ? 'co' : i >= 100 - empty ? 'empty' : 'o2'; return <g key={i}><circle cx={x} cy={y} r={8} fill={k === 'co' ? 'hsl(275 45% 38%)' : k === 'o2' ? 'hsl(350 78% 56%)' : 'hsl(var(--muted))'} stroke={k === 'empty' ? 'currentColor' : 'none'} strokeOpacity={0.4} />{k === 'co' && <text x={x} y={y + 3.2} fontSize={9} textAnchor="middle" fill="#fff" fontWeight={700}>CO</text>}</g>; })}
                  
                </svg>
                <div className="flex w-24 flex-col gap-2">
                  <div className="rounded-xl bg-slate-950 p-2 text-center text-sky-300"><div className="text-[10px]">Finger probe</div><div className="text-2xl font-bold tabular-nums">{shown}%</div></div>
                  <div className="rounded-xl border-2 border-rose-500 p-2 text-center"><div className="text-[10px]">Truly carrying O₂</div><div className="text-2xl font-bold tabular-nums">{sat}%</div></div>
                  <div className="rounded-xl bg-muted p-2 text-center"><div className="text-[10px]">COHb</div><div className="text-2xl font-bold tabular-nums">{now.toFixed(0)}%</div></div>
                </div>
              </div>
              <p className="mt-1 text-xs text-muted-foreground"><span style={{ color: 'hsl(350 78% 50%)' }}>Red</span>: oxygen. Purple “CO”: carbon monoxide. In life both look bright red, which is what fools the probe.</p>
              <div className="mt-2"><PlayBar c={c} label="Start the clock" /></div>
              <Slider label="Time since leaving the source" value={Math.round(t)} min={0} max={480} step={5} unit=" min" onChange={(v) => { c.setRunning(false); c.setT(v); }} hint={`Now: ${phase === 'air' ? 'room air, half gone in 5 hours' : phase === 'mask' ? '100% oxygen by mask, half gone in 85 minutes' : 'chamber, half gone in 20 minutes'}`} />
            </div>
            <div className="space-y-3">
              <Plot x={[0, 8]} y={[0, 50]} h={200} xLabel="hours since leaving" yLabel="COHb %" xTicks={[0, 1, 2, 3, 4, 5, 6, 7, 8]} yTicks={[0, 10, 20, 30, 40, 50]} title="COHb washout">
                {(sx, sy) => <g>
                  {mask > 0 && <rect x={sx(0)} y={sy(50)} width={sx(Math.min(8, mask / 60)) - sx(0)} height={sy(0) - sy(50)} fill={AMBER} opacity={0.12} />}
                  {ch !== null && ch < 480 && <rect x={sx(ch / 60)} y={sy(50)} width={sx(Math.min(8, (ch + 90) / 60)) - sx(ch / 60)} height={sy(0) - sy(50)} fill={BLUE} opacity={0.16} />}
                  <path d={pathOf(curve((m) => washout(c0, m, HALF.air)), sx, sy)} fill="none" stroke="currentColor" strokeOpacity={0.5} strokeDasharray="4 4" strokeWidth={1.6} />
                  <path d={pathOf(curve((m) => coLevel(c0, m, mask, ch)), sx, sy)} fill="none" stroke={VIOLET} strokeWidth={3} />
                  <circle cx={sx(clamp(t / 60, 0, 8))} cy={sy(clamp(now, 0, 50))} r={5} fill={VIOLET} stroke="#fff" strokeWidth={1.5} />
                  <text x={sx(7.9)} y={sy(washout(c0, 450, 300)) - 6} textAnchor="end" fontSize={10} fill="currentColor">room air only</text>
                </g>}
              </Plot>
              <Slider label="COHb on leaving the house" value={c0} min={5} max={50} unit="%" onChange={(v) => { setC0(v); }} />
              <Slider label="Mask goes on at" value={mask} min={0} max={300} step={5} unit=" min" onChange={setMask} />
              <Toggle label="Chamber session (90 min)" on={useCh} onChange={setUseCh} />
              {useCh && <Slider label="Chamber starts at" value={chAt} min={30} max={360} step={10} unit=" min" onChange={setChAt} />}
              <Verdict tone={now > 25 ? 'stop' : now > 9 ? 'warn' : now > 3 ? 'info' : 'ok'} title={now > 25 ? 'Above 25%: call the chamber, but judge by the patient' : now > 9 ? 'Keep the mask on' : now > 3 ? 'Falling: stop by symptoms, not by the number' : 'Back near normal'}>
                {`Reaches 3% after ${reach >= 1500 ? 'more than a day' : hm(reach)}. CDC: 100% oxygen until symptoms are gone, usually 4 to 5 hours, then recheck walking and thinking.`}{t > 0 && t < mask ? ' Every minute without a mask is the slow line.' : ''}
              </Verdict>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <Slider label="COHb in your blood tube" value={drawn} min={1} max={30} unit="%" onChange={setDrawn} />
            <Slider label="Time on room air after leaving" value={airMin} min={0} max={240} step={5} unit=" min" onChange={setAirMin} />
            <Slider label="Time on the oxygen mask" value={maskMin} min={0} max={240} step={5} unit=" min" onChange={setMaskMin} />
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2"><Stat label="In the tube" value={`${drawn}%`} /><Stat label="On leaving, about" value={before >= 75 ? 'over 75%' : `${Math.round(before)}%`} tone={before > 25 ? RED : AMBER} /></div>
            <Verdict tone={before > 25 ? 'stop' : before > 9 ? 'warn' : 'info'} title={before > 25 ? 'A mild number, a heavy exposure' : 'The exposure was higher than the tube says'}>
              <p className="tabular-nums">{drawn} ÷ ½^({airMin}/300) ÷ ½^({maskMin}/85) = {before >= 75 ? 'more than 75' : Math.round(before)}%.</p>
              <p className="mt-1">{before >= 75 ? 'Such a level is rarely survived, so one of the times is wrong.' : 'Write the time of the sample, of the rescue and of the mask next to each level. A normal tube after hours of oxygen excludes nothing.'}</p>
            </Verdict>
            <p className="text-sm text-muted-foreground">Average half-lives; people differ. From 32% to 8% by mask takes {Math.round(minutesTo(32, 8, HALF.mask))} minutes: two halvings of 85.</p>
          </div>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 4b. the patient from the fire ───────────── */
interface FireSign { id: string; l: string; air: 0 | 1 | 2 }
const FIRE: FireSign[] = [{ id: 'stridor', l: 'Stridor', air: 2 }, { id: 'voice', l: 'Voice got hoarse in the last minutes', air: 2 }, { id: 'drool', l: 'Drooling, cannot swallow', air: 2 }, { id: 'soot', l: 'Soot in the mouth', air: 1 }, { id: 'nose', l: 'Burnt nose hair', air: 1 }, { id: 'sputum', l: 'Black sputum', air: 1 }, { id: 'lips', l: 'Burns round the mouth', air: 1 }];
type FireNeed = 'airway' | 'watch' | 'co' | 'burn' | 'home';
const NEED: Record<FireNeed, string> = { airway: 'Airway team now', watch: 'Look at the throat, recheck for 6 hours', co: 'Mask oxygen and blood COHb', burn: 'Call the burn center', home: 'Home with advice' };
function Throat({ swell }: { swell: number }) {
  const w = 26 * (1 - 0.72 * swell);
  return (
    <svg viewBox="0 0 180 176" className="h-auto w-full" role="img" aria-label="Throat seen from above">
      <title>{swell > 0.6 ? 'Throat almost closed by swelling' : swell > 0.2 ? 'Throat with some swelling and soot' : 'Open throat'}</title>
      <ellipse cx={90} cy={88} rx={82} ry={80} fill={swell > 0.2 ? 'hsl(355 62% 58%)' : 'hsl(355 50% 72%)'} />
      <path d={`M40,46 Q90,${18 - swell * 8} 140,46 Q${122 + swell * 8},${74 + swell * 12} 90,${76 + swell * 14} Q${58 - swell * 8},${74 + swell * 12} 40,46Z`} fill="hsl(355 60% 78%)" stroke="hsl(355 45% 45%)" strokeWidth={1.5} />
      <path d={`M90,82 L${90 + w},142 Q90,152 ${90 - w},142Z`} fill="#1a0b0d" />
      <path d={`M90,82 L${90 - w},142 M90,82 L${90 + w},142`} stroke="hsl(40 40% 92%)" strokeWidth={6 + swell * 13} strokeLinecap="round" />
      {swell > 0.05 && [[30, 84], [150, 72], [134, 100], [44, 104], [158, 100], [130, 126], [50, 130], [32, 62]].slice(0, Math.round(3 + swell * 6)).map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={3.4} fill="#1f2937" />)}
      <text x={90} y={52} textAnchor="middle" fontSize={11} fill="#3b0a10">epiglottis</text><text x={90} y={166} textAnchor="middle" fontSize={11} fill="#3b0a10">cords</text>
    </svg>
  );
}
function FirePatient() {
  const [seed, setSeed] = useState(3); const [pick, setPick] = useState<FireNeed[]>([]); const [done, setDone] = useState(false); const [score, setScore] = useState({ ok: 0, n: 0 });
  const p = useMemo(() => {
    const r = stream(seed * 47 + 13); const kind = pickFrom(r, ['bad', 'mid', 'mid', 'co', 'fine'] as const); const kid = r() < 0.5; const age = kid ? between(r, 2, 14) : between(r, 19, 78);
    const danger = FIRE.filter((s) => s.air === 2), hint = FIRE.filter((s) => s.air === 1);
    const signs = kind === 'bad' ? [pickFrom(r, danger), pickFrom(r, hint)] : kind === 'mid' ? hint.filter(() => r() < 0.55).concat(pickFrom(r, hint)).filter((s, i, a) => a.indexOf(s) === i) : [];
    const cohb = kind === 'fine' ? between(r, 0, 1) : kind === 'co' ? between(r, 14, 34) : between(r, 4, 28);
    const closed = kind !== 'fine';
    const story = kind === 'fine' ? 'Stood in the yard behind the barbecue smoke for a few minutes.' : kind === 'co' ? 'Asleep in the room next to a smoldering sofa. No flames near the face.' : pickFrom(r, ['Pulled out of a burning bedroom, door shut.', 'Trapped in a smoky stairwell for 10 minutes.', 'Got out of a burning mobile home through a window.']);
    const mind = kind === 'fine' ? 'Clear' : cohb > 20 ? 'Slow, headache' : kind === 'co' ? 'Headache, sick' : 'Frightened, clear';
    const need: FireNeed[] = kind === 'bad' ? ['airway', 'co', 'burn'] : kind === 'mid' ? ['watch', 'co', 'burn'] : kind === 'co' ? ['co'] : ['home'];
    return { kind, kid, age, signs, cohb, closed, story, mind, need, tone: between(r, 0, 5), swell: kind === 'bad' ? 0.8 : kind === 'mid' ? 0.3 : 0 };
  }, [seed]);
  const ok = pick.length === p.need.length && p.need.every((x) => pick.includes(x)); const has = (id: string) => p.signs.some((s) => s.id === id);
  const check = () => { setDone(true); setScore((v) => ({ ok: v.ok + Number(ok), n: v.n + 1 })); };
  return (
    <Frame id="fire-patient" title="The patient from the fire" sub="Endless arrivals. Read the face, the voice and the story, then pick everything this patient needs." src={['ev-smoke', 'ev-aba', 'ev-cdcco']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="grid grid-cols-2 items-center gap-2">
            <FaceMap tone={p.tone} title={p.signs.length ? `Face with ${p.signs.map((s) => s.l.toLowerCase()).join(', ')}` : 'Clean face'}>
              {has('lips') && <ellipse cx={100} cy={158} rx={36} ry={21} fill={lesionColor(p.tone, 'red', 0.9)} opacity={0.6} />}
              {(has('soot') || has('sputum')) && [[88, 156], [100, 160], [110, 155], [96, 164], [107, 166], [84, 162]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={3} fill="#111827" />)}
              {has('nose') && <g fill="#111827"><ellipse cx={92} cy={137} rx={4.5} ry={3} /><ellipse cx={108} cy={137} rx={4.5} ry={3} /><path d="M86,142 l-4,4 M114,142 l4,4 M94,143 l-1,5 M106,143 l1,5" stroke="#111827" strokeWidth={1.6} /></g>}
              {has('drool') && <path d="M114,161 q8,10 5,24 q-6,-2 -8,-22Z" fill="hsl(205 80% 80%)" stroke="hsl(205 50% 55%)" />}
            </FaceMap>
            {done ? <Throat swell={p.swell} /> : <div className="flex h-full min-h-28 items-center justify-center rounded-xl border-2 border-dashed p-2 text-center text-xs text-muted-foreground">The throat shows after your answer</div>}
          </div>
          <div className="mt-2 rounded-xl bg-muted/60 p-3 text-sm"><b>{p.age} years.</b> {p.story}
            <ul className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5"><li>SpO₂ probe: <b>{shownSat(p.cohb)}%</b></li><li>Mind: <b>{p.mind}</b></li><li>Voice: <b>{has('voice') ? 'hoarse, new' : has('stridor') ? 'noisy breath in' : 'normal'}</b></li><li>Chest film: <b>normal</b></li></ul>
            <p className="mt-1">Mouth and nose: <b>{p.signs.filter((s) => !['voice', 'stridor'].includes(s.id)).map((s) => s.l.toLowerCase()).join(', ') || 'clean'}</b>.</p>
          </div>
        </div>
        <div className="space-y-3">
          <div className="flex items-baseline justify-between text-sm"><span className="font-medium">What does this patient need?</span><span className="text-xs text-muted-foreground" aria-live="polite">{score.ok} of {score.n} complete</span></div>
          <div className="flex flex-col gap-1.5">{(Object.keys(NEED) as FireNeed[]).map((n) => <Chip key={n} on={pick.includes(n)} disabled={done} tone={done ? (p.need.includes(n) ? 'right' : pick.includes(n) ? 'wrong' : undefined) : undefined} onClick={() => setPick((x) => (x.includes(n) ? x.filter((y) => y !== n) : [...x, n]))}>{NEED[n]}</Chip>)}</div>
          {!done ? <Button disabled={!pick.length} onClick={check}>Check</Button> : (
            <>
              <Verdict tone={ok ? 'ok' : 'warn'} title={`${ok ? 'Complete' : 'Compare'}: ${p.need.map((n) => NEED[n].toLowerCase()).join('; ')}`}>
                <p>{p.kind === 'bad' ? 'A changing voice, stridor or drooling means the throat is closing. Clear film and good probe change nothing. The airway steps are on the Intubation page.' : p.kind === 'mid' ? 'Hot smoke reached the airway, but it is open now. If the back of the throat is not swollen 2 to 6 hours after the fire, upper airway injury is unlikely. Lungs can fail after 24 hours.' : p.kind === 'co' ? 'No heat to the airway. The headache is carbon monoxide, which the probe cannot show.' : 'Open air, no signs, clear mind: nothing to treat. Return for cough, breathlessness or headache.'}</p>
                <p className="mt-1 tabular-nums">COHb {p.cohb}%: probe {shownSat(p.cohb)}%, truly carrying oxygen {trueSat(p.cohb)}%.</p>
                {p.kid && p.kind !== 'fine' && <p className="mt-1">Child: the airway is narrower, so the same swelling closes more of it. Burn centers take all children to 14 years.</p>}
              </Verdict>
              <NextBtn onClick={() => { setSeed((s) => s + 1); setPick([]); setDone(false); }}>Next patient</NextBtn>
            </>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4c. the path of the current ───────────── */
const VOLTS: { v: number; l: string }[] = [{ v: 9, l: '9 V battery' }, { v: 120, l: '120 V US outlet' }, { v: 240, l: '240 V dryer, stove' }, { v: 480, l: '480 V workshop' }, { v: 7200, l: '7,200 V street line' }, { v: 25000, l: '25,000 V' }];
const WAY: Record<CurrentPath, { l: string; adult: string; child: string; note: string; heart: boolean }> = {
  handhand: { l: 'Hand to hand', adult: 'M15,135 L27,84 L38,56 Q65,70 92,56 L103,84 L115,135', child: 'M17,143 L30,92 L41,64 Q65,78 89,64 L100,92 L113,143', note: 'Crosses the chest and the heart. Both hands and wrists swell.', heart: true },
  handfoot: { l: 'Hand to foot', adult: 'M15,135 L27,84 L38,56 L60,74 L74,116 L80,184 L80,240', child: 'M17,143 L30,92 L41,64 L60,82 L74,126 L79,190 L79,240', note: 'Down the arm, through the heart, belly and one leg.', heart: true },
  footfoot: { l: 'Foot to foot', adult: 'M50,240 L50,184 L58,122 Q65,112 72,122 L80,184 L80,240', child: 'M51,240 L51,190 L58,134 Q65,124 72,134 L79,190 L79,240', note: 'Step voltage on wet ground. Misses the heart, burns the legs.', heart: false },
  mouth: { l: 'Cord in the mouth', adult: 'M52,33 Q65,39 78,33', child: 'M50,42 Q65,50 80,42', note: 'Arc across the corner of the lips. The tissue looks gray and painless.', heart: false },
  strike: { l: 'Lightning', adult: 'M65,2 L52,40 L44,80 L42,130 L50,240 M65,2 L78,40 L88,84 L84,134 L80,240', child: 'M65,2 L50,50 L42,90 L44,136 L51,240 M65,2 L80,50 L90,92 L82,138 L79,240', note: 'Runs over the skin in milliseconds. It stops the heart and the breathing center, seldom burns deep.', heart: true },
};
function CurrentPathTool() {
  const [vi, setVi] = useState(1); const [path, setPath] = useState<CurrentPath>('handhand'); const [child, setChild] = useState(false); const [f, setF] = useState({ blackout: false, chest: false, ecg: false, urine: false, pregnant: false });
  const tone = useTone(); const T = TONES[tone]; const volt = VOLTS[vi]; const w = WAY[path];
  const out = currentPlan({ volts: volt.v, path, ...f, pregnant: f.pregnant && !child });
  const c = useClock({ rate: 60, max: 100000 }); const dash = -(c.t % 24);
  const pickPath = (p: CurrentPath) => { setPath(p); if (p === 'mouth') { setChild(true); setVi(1); setF({ blackout: false, chest: false, ecg: false, urine: false, pregnant: false }); } };
  const heavy = clamp(Math.log10(volt.v) / 4.4, 0.15, 1);
  const setK = (k: keyof typeof f) => (v: boolean) => setF((x) => ({ ...x, [k]: v }));
  return (
    <Frame id="current-path" title="The path of the current" sub="Pick voltage and path. The skin shows two small marks; the line shows what lies between." src={['ev-vumc', 'ev-elec', 'ev-lightning', 'ev-aba']}>
      <Presets items={[{ l: 'Brief outlet shock', v: { vi: 1, p: 'handhand' as CurrentPath, child: false, b: false, u: false } }, { l: 'Pole on a power line', v: { vi: 4, p: 'handfoot' as CurrentPath, child: false, b: true, u: true } }, { l: 'Toddler and the cord', v: { vi: 1, p: 'mouth' as CurrentPath, child: true, b: false, u: false } }, { l: 'Lightning on the field', v: { vi: 5, p: 'strike' as CurrentPath, child: true, b: true, u: false } }]} onPick={(v) => { setVi(v.vi); setPath(v.p); setChild(v.child); setF({ blackout: v.b, chest: false, ecg: false, urine: v.u, pregnant: false }); }} />
      <div className="grid gap-4 md:grid-cols-[210px_1fr]">
        <div>
          <svg viewBox="0 0 130 254" className="mx-auto h-auto w-full max-w-[230px]" role="img" aria-label="Body chart with the current path">
            <title>{`${w.l}, ${path === 'strike' ? 'lightning' : volt.l}`}</title>
            {regions(child ? 'child' : 'adult', 'front').map((r) => <g key={r.id} fill={T.base} stroke={T.line} strokeWidth={0.5}>{r.shapes.map((s, k) => { const tr = s.rot ? `rotate(${s.rot[0]} ${s.rot[1]} ${s.rot[2]})` : undefined; return s.t === 'r' ? <rect key={k} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} transform={tr} /> : <ellipse key={k} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} transform={tr} />; })}</g>)}
            <path d={child ? 'M66,72 c-5,-6 -13,0 -8,7 l9,10 l8,-10 c4,-7 -4,-13 -9,-7Z' : 'M67,62 c-5,-6 -13,0 -8,7 l9,10 l8,-10 c4,-7 -4,-13 -9,-7Z'} fill={w.heart ? 'hsl(350 80% 48%)' : 'hsl(350 30% 60%)'} opacity={0.85} />
            <path d={child ? w.child : w.adult} fill="none" stroke="hsl(48 100% 50%)" strokeWidth={path === 'mouth' ? 4 : 3 + heavy * 7} strokeOpacity={0.45} strokeLinecap="round" strokeLinejoin="round" />
            <path d={child ? w.child : w.adult} fill="none" stroke="hsl(20 100% 45%)" strokeWidth={2} strokeDasharray="8 4" strokeDashoffset={dash} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="mt-1 flex justify-center"><Button variant="outline" className="px-3 py-1 text-xs" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-3.5 w-3.5" /> Stop flow</> : <><Play className="h-3.5 w-3.5" /> Show flow</>}</Button></div>
        </div>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">{(Object.keys(WAY) as CurrentPath[]).map((p) => <Chip key={p} on={path === p} onClick={() => pickPath(p)}>{WAY[p].l}</Chip>)}</div>
          {path !== 'strike' && <Slider label={volt.l} value={vi} min={0} max={VOLTS.length - 1} onChange={setVi} hint="Drag through the sources. 1,000 V or more is high voltage." />}
          <p className="text-sm">{w.note}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Passed out" on={f.blackout} onChange={setK('blackout')} /><Toggle label="Chest pain" on={f.chest} onChange={setK('chest')} />
            <Toggle label="ECG not normal" on={f.ecg} onChange={setK('ecg')} /><Toggle label="Dark urine or tight limb" on={f.urine} onChange={setK('urine')} />
            <Toggle label="Child" on={child} onChange={setChild} />{!child && <Toggle label="Pregnant" on={f.pregnant} onChange={setK('pregnant')} />}
          </div>
          <div className="grid grid-cols-3 gap-2"><Stat label="ECG" value="Yes" /><Stat label="24 h monitor" value={out.watch ? 'Yes' : 'No'} tone={out.watch ? RED : GREEN} /><Stat label="Burn center" value={out.center ? 'Call' : 'No'} tone={out.center ? RED : GREEN} /></div>
          <Verdict tone={out.home ? (out.center ? 'info' : 'ok') : 'stop'} title={out.home ? (path === 'mouth' ? 'Home possible once he drinks, with a plan for bleeding' : 'Normal exam and ECG: home') : out.watch ? 'Stay: monitor, labs, limb checks' : 'Not home yet'}>
            {out.why.length ? <Bullets items={out.why} /> : 'Brief household shock, no blackout, no symptoms: no troponin, no monitor.'}
            {path === 'mouth' && <p className="mt-1">Up to 1 in 10 lip arteries bleed when the scab falls, 5 to 10 days later. Parents pinch the lip between finger and thumb and come back.</p>}
            {path === 'strike' && <p className="mt-1">On the field: breaths and CPR first for those without signs of life. Check the eardrums. Cold, mottled, weak legs usually recover.</p>}
            {f.urine && <p className="mt-1">Urine goal 1 to 2 mL/kg per hour, limb check every hour, surgeon for a tight limb. Check creatine kinase and potassium.</p>}
          </Verdict>
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_EV: Record<string, () => ReactElement> = {
  'cooling-race': () => <CoolingRace />,
  'cold-heart': () => <ColdHeart />,
  'rewarm-path': () => <RewarmPath />,
  'drowning-grade': () => <DrowningGrade />,
  'dive-lab': () => <DiveLab />,
  'climb-planner': () => <ClimbPlanner />,
  'snake-line': () => <SnakeLine />,
  'who-bit-me': () => <WhoBitMe />,
  'sea-first-aid': () => <SeaFirstAid />,
  'co-clock': () => <CoClock />,
  'fire-patient': () => <FirePatient />,
  'current-path': () => <CurrentPathTool />,
};
