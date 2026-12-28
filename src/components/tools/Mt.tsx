/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Monitor } from '@/components/ed/Monitor';
import { EcgStrip, TwelveLead } from '@/components/ed/Ecg';
import { kEcgStage, patternStrip, potassiumBeat } from '@/lib/ecg';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  K_AGENTS, K_AGENT_BY_ID, adrogueMadias, anionGap, brainRisk, bwps, bwpsHr, bwpsTemp, childFluids, clamp, classifyCrisis, correctedNa, cpsRate, dextroseDose, dkaResolved, dkaStart, dkaStep, effOsm, freeWaterDeficit, gasCase, girExact, glucagonDose, glucoseAfterInsulin, hhsResolved, hydrocortisone, kAt, kBand, kGate, kReplete, maintenance, measuredFromCorrected, naLimit, naStep, osmoticDose, readGas, round, tbw, threePct, winter,
  type DkaKind, type DkaOrders, type DkaState, type KAgent, type NaState, type Who,
} from '@/lib/clinical/mt';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
const BLUE = 'hsl(212 75% 52%)';
const VIOLET = 'hsl(275 55% 56%)';
const TEAL = 'hsl(180 55% 40%)';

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
const Rows = ({ rows }: { rows: [string, string][] }) => (
  <dl className="divide-y rounded-xl border text-sm">
    {rows.map(([k, v]) => <div key={k} className="flex flex-wrap items-baseline justify-between gap-2 px-3 py-1.5"><dt className="text-muted-foreground">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>)}
  </dl>
);
/** Running score for the guess-first tools. */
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

/* ───────────── 1. DKA or HHS: the 2024 rules on a drawn plane ───────────── */

type Klass = 'dka' | 'hhs' | 'mixed' | 'euglycemic' | 'neither';
const KLASS_LABEL: Record<Klass, string> = { dka: 'DKA', hhs: 'HHS', mixed: 'Both at once', euglycemic: 'Euglycemic DKA', neither: 'Neither' };
function CrisisPlane({ bohb, osm, glucose }: { bohb: number; osm: number; glucose: number }) {
  const sx = (v: number) => 44 + ((clamp(v, 260, 400) - 260) / 140) * 282;
  const sy = (v: number) => 196 - (clamp(v, 0, 9) / 9) * 172;
  return (
    <svg viewBox="0 0 340 232" className="h-auto w-full" role="img" aria-label="Ketones against effective osmolality, with the 2024 zones">
      <title>{`Ketones ${bohb.toFixed(1)} mmol/L and effective osmolality ${Math.round(osm)} mOsm/kg on the 2024 plane`}</title>
      <rect x={sx(260)} y={sy(9)} width={sx(300) - sx(260)} height={sy(3) - sy(9)} fill={RED} opacity={0.12} />
      <rect x={sx(300)} y={sy(9)} width={sx(400) - sx(300)} height={sy(3) - sy(9)} fill={VIOLET} opacity={0.16} />
      <rect x={sx(300)} y={sy(3)} width={sx(400) - sx(300)} height={sy(0) - sy(3)} fill={BLUE} opacity={0.12} />
      <rect x={sx(260)} y={sy(3)} width={sx(300) - sx(260)} height={sy(0) - sy(3)} fill={GREEN} opacity={0.1} />
      <line x1={sx(300)} x2={sx(300)} y1={sy(9)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="4 3" />
      <line x1={sx(260)} x2={sx(400)} y1={sy(3)} y2={sy(3)} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="4 3" />
      <line x1={sx(320)} x2={sx(320)} y1={sy(9)} y2={sy(0)} stroke={AMBER} strokeWidth={1.4} />
      <g className="text-muted-foreground" fontSize={10} fill="currentColor">
        {[260, 280, 300, 320, 340, 360, 380, 400].map((v) => <text key={v} x={sx(v)} y={214} textAnchor="middle">{v}</text>)}
        {[0, 3, 6, 9].map((v) => <text key={v} x={38} y={sy(v) + 3} textAnchor="end">{v}</text>)}
        <text x={sx(330)} y={226} textAnchor="middle">effective osmolality (mOsm/kg)</text>
        <text x={12} y={110} textAnchor="middle" transform="rotate(-90 12 110)">ketones (mmol/L)</text>
        <text x={sx(322)} y={34} fontSize={9}>2009 line: 320</text>
      </g>
      <g fontSize={10} fontWeight={700}>
        <text x={sx(266)} y={sy(8.2)} fill={RED}>DKA</text>
        <text x={sx(304)} y={sy(8.2)} fill={VIOLET}>both</text>
        <text x={sx(304)} y={sy(1.2)} fill={BLUE}>HHS (needs glucose 600+)</text>
        <text x={sx(264)} y={sy(1.2)} fill={GREEN}>neither</text>
      </g>
      <line x1={44} x2={326} y1={sy(0)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.6} />
      <line x1={44} x2={44} y1={sy(9)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.6} />
      <circle cx={sx(osm)} cy={sy(bohb)} r={7} fill={glucose >= 600 ? 'hsl(28 90% 50%)' : 'hsl(212 85% 45%)'} stroke="#fff" strokeWidth={2} />
      <circle cx={sx(osm)} cy={sy(bohb)} r={11} fill="none" stroke="currentColor" strokeOpacity={0.4} />
    </svg>
  );
}
function DkaOrHhs() {
  const [mode, setMode] = useState<'explore' | 'quiz'>('explore');
  const [glucose, setGlucose] = useState(520);
  const [bohb, setBohb] = useState(5.2);
  const [ph, setPh] = useState(7.08);
  const [hco3, setHco3] = useState(9);
  const [na, setNa] = useState(132);
  const [bun, setBun] = useState(26);
  const [dm, setDm] = useState(true);
  const q = useQuiz<Klass>(4);
  const gen = useMemo(() => {
    const r = ((q.seed * 2654435761) % 1000) / 1000;
    const kind = Math.floor(r * 5);
    if (kind === 0) return { glucose: 180 + Math.round(r * 15), bohb: 4.6, ph: 7.12, hco3: 11, na: 137, bun: 18, dm: true };
    if (kind === 1) return { glucose: 980 + Math.round(r * 90), bohb: 1.1, ph: 7.34, hco3: 21, na: 152, bun: 54, dm: true };
    if (kind === 2) return { glucose: 760 + Math.round(r * 60), bohb: 4.9, ph: 7.11, hco3: 9, na: 146, bun: 38, dm: true };
    if (kind === 3) return { glucose: 640 + Math.round(r * 40), bohb: 1.4, ph: 7.38, hco3: 23, na: 141, bun: 20, dm: true };
    return { glucose: 470 + Math.round(r * 50), bohb: 5.8, ph: 7.04, hco3: 7, na: 131, bun: 24, dm: true };
  }, [q.seed]);
  const live = mode === 'explore' ? { glucose, bohb, ph, hco3, na, bun, knownDm: dm } : { ...gen, knownDm: gen.dm };
  const c = classifyCrisis(live);
  const open = mode === 'explore' || !!q.guess;
  const bits = [
    ['D: glucose 200 or more, or known diabetes', c.dkaBits[0]],
    ['K: ketones 3.0 mmol/L or more', c.dkaBits[1]],
    ['A: pH under 7.3 or bicarbonate under 18', c.dkaBits[2]],
    ['HHS: glucose 600 or more', c.hhsBits[0]],
    ['HHS: effective osmolality over 300 or total over 320', c.hhsBits[1]],
    ['HHS: ketones under 3.0', c.hhsBits[2]],
    ['HHS: pH 7.3 or more and bicarbonate 15 or more', c.hhsBits[3]],
  ] as [string, boolean][];
  return (
    <Frame id="dka-or-hhs" title="DKA or HHS, by the 2024 rules" sub="Move the numbers and watch the patient cross the lines, or take a generated patient and class it before the reveal." src={['mt-ada24', 'mt-ccjm']}>
      <Segmented value={mode} onChange={setMode} options={[{ v: 'explore', l: 'Explore' }, { v: 'quiz', l: 'Class the patient' }]} />
      {mode === 'explore' && (
        <div className="mt-3">
          <Presets items={[
            { l: 'Euglycemic DKA', v: { glucose: 182, bohb: 5.4, ph: 7.12, hco3: 10, na: 138, bun: 18 } },
            { l: 'Classic HHS', v: { glucose: 1080, bohb: 1.2, ph: 7.33, hco3: 20, na: 158, bun: 58 } },
            { l: 'Mixed', v: { glucose: 790, bohb: 4.9, ph: 7.11, hco3: 9, na: 146, bun: 38 } },
            { l: 'Ketosis, not acidosis', v: { glucose: 142, bohb: 3.6, ph: 7.37, hco3: 22, na: 139, bun: 14 } },
          ]} onPick={(v) => { setGlucose(v.glucose); setBohb(v.bohb); setPh(v.ph); setHco3(v.hco3); setNa(v.na); setBun(v.bun); }} />
        </div>
      )}
      <div className="mt-2 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <CrisisPlane bohb={live.bohb} osm={c.effOsm} glucose={live.glucose} />
          {mode === 'explore' ? (
            <div className="space-y-2">
              <Slider label="Glucose" value={glucose} min={60} max={1400} step={10} unit=" mg/dL" onChange={setGlucose} />
              <Slider label="Beta-hydroxybutyrate" value={bohb} min={0} max={9} step={0.1} unit=" mmol/L" onChange={setBohb} />
              <div className="grid grid-cols-2 gap-2">
                <Slider label="pH" value={ph} min={6.8} max={7.5} step={0.01} onChange={setPh} />
                <Slider label="Bicarbonate" value={hco3} min={3} max={28} step={1} unit=" mmol/L" onChange={setHco3} />
                <Slider label="Sodium" value={na} min={118} max={170} step={1} unit=" mEq/L" onChange={setNa} />
                <Slider label="Urea nitrogen" value={bun} min={5} max={90} step={1} unit=" mg/dL" onChange={setBun} />
              </div>
              <Toggle label="Known diabetes" on={dm} onChange={setDm} hint="On its own this satisfies the glucose criterion for DKA." />
            </div>
          ) : (
            <div className="space-y-2">
              <Rows rows={[['Glucose', `${live.glucose} mg/dL`], ['Ketones', `${live.bohb.toFixed(1)} mmol/L`], ['pH', live.ph.toFixed(2)], ['Bicarbonate', `${live.hco3} mmol/L`], ['Sodium', `${live.na} mEq/L`], ['Urea nitrogen', `${live.bun} mg/dL`]]} />
              <Guess q={q} right={c.label} ask="What is this?" options={(['dka', 'euglycemic', 'hhs', 'mixed', 'neither'] as Klass[]).map((v) => ({ v, l: KLASS_LABEL[v] }))} />
              <Button variant="outline" onClick={q.next}><Shuffle className="h-4 w-4" /> Next patient</Button>
            </div>
          )}
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Effective osmolality" value={round(c.effOsm)} tone={c.effOsm > 300 ? AMBER : undefined} />
            <Stat label="Total osmolality" value={round(c.totalOsm)} tone={c.totalOsm > 320 ? AMBER : undefined} />
            <Stat label="Corrected sodium" value={round(correctedNa(live.na, live.glucose), 1)} />
            <Stat label="Anion gap (Cl 100 assumed)" value={round(anionGap(live.na, 100, live.hco3))} />
          </div>
          {open && (
            <>
              <Verdict tone={c.label === 'neither' ? 'info' : c.severity === 'severe' || c.label === 'mixed' ? 'stop' : 'warn'} title={c.name}>
                <ul className="list-disc space-y-1 pl-4">{c.why.map((x) => <li key={x}>{x}</li>)}</ul>
              </Verdict>
              <div className="rounded-xl border p-3 text-sm">
                <div className="mb-1 font-semibold">Criteria, one by one</div>
                <ul className="space-y-1">
                  {bits.map(([t, hit]) => (
                    <li key={t} className="flex items-start gap-2">
                      <span aria-hidden className={cn('mt-0.5 inline-block w-4 shrink-0 text-center font-bold', hit ? 'text-emerald-600' : 'text-muted-foreground')}>{hit ? '\u2713' : '\u2715'}</span>
                      <span className={hit ? '' : 'text-muted-foreground'}>{t} <span className="sr-only">{hit ? 'met' : 'not met'}</span></span>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="rounded-xl bg-muted/60 p-3 text-sm"><b>Against the 2009 statement:</b> {c.old2009}</p>
            </>
          )}
          {!open && <p className="rounded-xl border border-dashed p-3 text-sm text-muted-foreground">Choose a class to see the criteria and what the old rules would have called it.</p>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2. The DKA hour: run the patient ───────────── */

const SCENARIOS: { v: DkaKind; l: string }[] = [
  { v: 'adult-dka', l: 'Adult DKA' }, { v: 'child-dka', l: 'Child DKA' }, { v: 'hhs', l: 'HHS' }, { v: 'euglycemic', l: 'Euglycemic' },
];
function DkaRun() {
  const [kind, setKind] = useState<DkaKind>('adult-dka');
  const base = useMemo(() => dkaStart(kind), [kind]);
  const [hist, setHist] = useState<DkaState[]>([base.state]);
  const [orders, setOrders] = useState<DkaOrders>({ fluidMlPerHour: 500, insulinPerKg: 0, kMmolPerHour: 0, dextrose: 0 });
  const [log, setLog] = useState<string[]>([]);
  const st = hist[hist.length - 1];
  const setup = base.setup;
  const reset = (k: DkaKind) => { const b = dkaStart(k); setKind(k); setHist([b.state]); setLog([]); setOrders({ fluidMlPerHour: k === 'child-dka' ? 110 : 500, insulinPerKg: 0, kMmolPerHour: 0, dextrose: 0 }); };
  const na = measuredFromCorrected(st.cNa, st.glucose);
  const osm = effOsm(na, st.glucose);
  const gate = kGate(st.k);
  const next = () => {
    if (st.dead || st.t >= 14) return;
    const s2 = dkaStep(st, orders, setup);
    setHist((h) => [...h, s2]);
    if (s2.events.length) setLog((l) => [...s2.events.map((e) => `Hour ${s2.t}: ${e}`), ...l].slice(0, 8));
  };
  const resolved = kind === 'hhs' ? hhsResolved(st) : dkaResolved(st);
  const series = (f: (s: DkaState) => number) => hist.map((s, i) => [i, f(s)] as [number, number]);
  const alarm = { hr: st.hr > 130 || st.hr < 50, bp: st.sbp < 90, spo2: false, rr: st.rr > 28, gcs: st.gcs < 14 };
  return (
    <Frame id="dka-run" title="Run the hyperglycaemic crisis" sub="Order the fluid, the insulin, the potassium and the dextrose, then move the clock an hour at a time and read what the body does." src={['mt-ada24', 'mt-ispad', 'mt-ccjm']}>
      <Segmented value={kind} onChange={reset} options={SCENARIOS} label="Patient" />
      <p className="mt-2 text-sm text-muted-foreground">{base.label}. Weight {setup.weightKg} kg.</p>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Monitor v={{ hr: Math.round(st.hr), sbp: Math.round(st.sbp), dbp: Math.round(st.sbp * 0.6), spo2: 97, rr: Math.round(st.rr), gcs: st.gcs }} alarm={alarm} seed={st.t + 1} label={`Monitor at hour ${st.t}`} />
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Glucose mg/dL" value={round(st.glucose)} tone={st.glucose < 70 ? RED : st.glucose > 600 ? AMBER : undefined} />
            <Stat label="Potassium" value={st.k.toFixed(1)} tone={st.k < 3.5 || st.k > 6 ? RED : undefined} />
            <Stat label="Bicarbonate" value={round(st.hco3)} tone={st.hco3 < 10 ? RED : undefined} />
            <Stat label="Ketones" value={st.bohb.toFixed(1)} tone={st.bohb >= 3 ? AMBER : undefined} />
            <Stat label="Sodium (lab)" value={round(na)} />
            <Stat label="Effective osm" value={round(osm)} tone={osm > 320 ? AMBER : undefined} />
          </div>
          <Plot w={340} h={210} x={[0, Math.max(6, hist.length - 1)]} y={[0, 1200]} xLabel="hours" yLabel="glucose and osmolality" xTicks={[0, 2, 4, 6, 8, 10, 12]} yTicks={[0, 250, 600, 900, 1200]} title="Glucose, effective osmolality and ketones over the treatment">
            {(sx, sy) => (
              <g>
                <line x1={sx(0)} x2={sx(Math.max(6, hist.length - 1))} y1={sy(250)} y2={sy(250)} stroke={AMBER} strokeDasharray="4 3" />
                <text x={sx(0) + 4} y={sy(250) - 4} fontSize={9} fill={AMBER}>250: add dextrose</text>
                <path d={pathOf(series((s) => s.glucose), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2} />
                <path d={pathOf(series((s) => effOsm(measuredFromCorrected(s.cNa, s.glucose), s.glucose) * 2), sx, sy)} fill="none" stroke={VIOLET} strokeWidth={2} strokeDasharray="5 3" />
                <path d={pathOf(series((s) => s.bohb * 120), sx, sy)} fill="none" stroke={RED} strokeWidth={2} />
                <path d={pathOf(series((s) => s.k * 120), sx, sy)} fill="none" stroke={TEAL} strokeWidth={2} strokeDasharray="2 2" />
                <g fontSize={9}>
                  <text x={sx(0) + 4} y={sy(1150)} fill={BLUE}>glucose</text>
                  <text x={sx(0) + 58} y={sy(1150)} fill={VIOLET}>osmolality x2</text>
                  <text x={sx(0) + 142} y={sy(1150)} fill={RED}>ketones x120</text>
                  <text x={sx(0) + 220} y={sy(1150)} fill={TEAL}>potassium x120</text>
                </g>
              </g>
            )}
          </Plot>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="space-y-2 rounded-xl border p-3">
            <div className="text-sm font-semibold">Orders for the next hour</div>
            <Slider label="Fluid" value={orders.fluidMlPerHour} min={0} max={1200} step={50} unit=" mL/h" onChange={(v) => setOrders((o) => ({ ...o, fluidMlPerHour: v }))} hint={setup.child ? 'A child\u2019s calculated rate here is about 110 mL/h after the bolus.' : '500 to 1000 mL/h for the first 2 to 4 hours.'} />
            <Segmented label="Insulin" value={String(orders.insulinPerKg)} onChange={(v) => setOrders((o) => ({ ...o, insulinPerKg: Number(v) }))} options={[{ v: '0', l: 'None' }, { v: '0.05', l: '0.05 U/kg/h' }, { v: '0.1', l: '0.1 U/kg/h' }]} />
            <Slider label="Potassium" value={orders.kMmolPerHour} min={0} max={30} step={5} unit=" mmol/h" onChange={(v) => setOrders((o) => ({ ...o, kMmolPerHour: v }))} />
            <Segmented label="Dextrose in the fluid" value={String(orders.dextrose)} onChange={(v) => setOrders((o) => ({ ...o, dextrose: Number(v) as 0 | 5 | 10 }))} options={[{ v: '0', l: 'None' }, { v: '5', l: '5%' }, { v: '10', l: '10%' }]} />
            <div className="flex flex-wrap gap-2">
              <Button onClick={next} disabled={st.dead || st.t >= 14}><Play className="h-4 w-4" /> Next hour</Button>
              <Button variant="outline" onClick={() => reset(kind)}><RotateCcw className="h-4 w-4" /> Restart</Button>
            </div>
          </div>
          <Verdict tone={gate.act === 'hold' ? 'stop' : gate.act === 'add' ? 'warn' : 'info'} title={`Potassium ${st.k.toFixed(1)}: ${gate.act === 'hold' ? 'insulin must wait' : gate.act === 'add' ? 'replace in the fluid' : 'no potassium yet'}`}>{gate.text}</Verdict>
          {st.dead && <Verdict tone="stop" title="The patient arrested">{st.k > 7.8 ? 'The potassium climbed past 7.8 with no replacement held back and no ECG acted on.' : 'The glucose fell below 35 mg/dL. Dextrose goes into the fluid as soon as the glucose passes 250 on the way down.'}</Verdict>}
          {resolved && !st.dead && <Verdict tone="ok" title={kind === 'hhs' ? 'HHS resolved' : 'DKA resolved'}>{kind === 'hhs' ? 'Osmolality under 300, glucose under 250 and the patient is awake. Overlap subcutaneous insulin by 1 to 2 hours before stopping the drip.' : 'Ketones under 0.6 with pH 7.3 or bicarbonate 18. Overlap subcutaneous insulin by 1 to 2 hours, with a meal.'}</Verdict>}
          <div className="rounded-xl border p-3">
            <div className="mb-1 text-sm font-semibold">What happened</div>
            <div aria-live="polite" className="space-y-1 text-sm">
              {log.length === 0 ? <p className="text-muted-foreground">Nothing has gone wrong yet. Hour {st.t}.</p> : log.map((l) => <p key={l} className="rounded-lg bg-muted/60 p-2">{l}</p>)}
            </div>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3. Child DKA fluids and the two-bag mix ───────────── */

function TwoBags({ bagOne, bagTwo, dextrose }: { bagOne: number; bagTwo: number; dextrose: number }) {
  const total = Math.max(0.1, bagOne + bagTwo);
  const f1 = bagOne / total;
  return (
    <svg viewBox="0 0 340 230" className="h-auto w-full" role="img" aria-label="Two bags with the same electrolytes, only one carrying dextrose">
      <title>{`Two-bag mix: ${bagOne} mL/h from the sugar-free bag and ${bagTwo} mL/h from the 12.5% bag gives ${dextrose}% dextrose`}</title>
      {[[60, 'no dextrose', f1, BLUE], [240, '12.5% dextrose', 1 - f1, AMBER]].map(([x, label, frac, col]) => (
        <g key={String(label)}>
          <path d={`M${Number(x) - 42},18 h84 v96 q0,20 -20,20 h-44 q-20,0 -20,-20 Z`} fill={String(col)} opacity={0.18} stroke={String(col)} strokeWidth={1.2} />
          <rect x={Number(x) - 42} y={18 + 116 * (1 - Number(frac))} width={84} height={116 * Number(frac)} fill={String(col)} opacity={0.35} />
          <text x={Number(x)} y={12} textAnchor="middle" fontSize={10} fill="currentColor" className="text-muted-foreground">{String(label)}</text>
          <text x={Number(x)} y={74} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">{Math.round(Number(frac) * 100)}%</text>
          <path d={`M${x},134 V176`} stroke={String(col)} strokeWidth={Math.max(2, 10 * Number(frac))} />
        </g>
      ))}
      <path d="M60,176 H240" stroke="currentColor" strokeOpacity={0.5} strokeWidth={2} />
      <path d="M150,176 V206" stroke="currentColor" strokeOpacity={0.7} strokeWidth={6} />
      <circle cx={150} cy={214} r={9} fill="none" stroke="currentColor" strokeOpacity={0.7} strokeWidth={2} />
      <text x={166} y={200} fontSize={11} fontWeight={700} fill="currentColor">{dextrose}% to the child</text>
      <text x={166} y={214} fontSize={9} fill="currentColor" className="text-muted-foreground">same electrolytes in both bags</text>
    </svg>
  );
}
function ChildDkaFluids() {
  const [weight, setWeight] = useState(24);
  const [pct, setPct] = useState<5 | 7 | 10>(10);
  const [hours, setHours] = useState<24 | 48>(48);
  const [dex, setDex] = useState<0 | 5 | 7.5 | 10 | 12.5>(5);
  const f = childFluids(weight, pct, hours, 10, dex);
  const m = maintenance(weight);
  const cps = cpsRate(weight);
  const brain = brainRisk({ bun: 24, ph: 7.05, pco2: 19, ageYears: weight < 20 ? 4 : 8 });
  const osmo = osmoticDose(weight);
  return (
    <Frame id="child-dka-fluids" title="Child DKA: bolus, deficit and the two bags" sub="Set the weight and the assumed deficit, then read the rate and the dextrose split." src={['mt-ispad', 'mt-cps', 'mt-fluid']}>
      <Presets items={[{ l: '12 kg toddler, severe', v: { w: 12, p: 10 as const } }, { l: '24 kg, severe', v: { w: 24, p: 10 as const } }, { l: '38 kg, moderate', v: { w: 38, p: 7 as const } }, { l: '58 kg teenager, mild', v: { w: 58, p: 5 as const } }]} onPick={(v) => { setWeight(v.w); setPct(v.p); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Slider label="Weight" value={weight} min={5} max={80} step={1} unit=" kg" onChange={setWeight} />
          <Segmented label="Assumed deficit (by severity)" value={String(pct)} onChange={(v) => setPct(Number(v) as 5 | 7 | 10)} options={[{ v: '5', l: 'Mild 5%' }, { v: '7', l: 'Moderate 7%' }, { v: '10', l: 'Severe 10%' }]} />
          <Segmented label="Deficit replaced over" value={String(hours)} onChange={(v) => setHours(Number(v) as 24 | 48)} options={[{ v: '24', l: '24 hours' }, { v: '48', l: '48 hours' }]} />
          <Segmented label="Dextrose wanted" value={String(dex)} onChange={(v) => setDex(Number(v) as 0 | 5 | 7.5 | 10 | 12.5)} options={[{ v: '0', l: 'None' }, { v: '5', l: '5%' }, { v: '7.5', l: '7.5%' }, { v: '10', l: '10%' }, { v: '12.5', l: '12.5%' }]} />
          <TwoBags bagOne={f.bagOne} bagTwo={f.bagTwo} dextrose={dex} />
        </div>
        <div className="min-w-0 space-y-3">
          <Rows rows={[
            ['Bolus, 10 mL/kg over 20 to 30 min', `${f.bolusMl} mL`],
            ['Bolus if perfusion is poor, 20 mL/kg', `${f.bolusMl * 2} mL`],
            [`Deficit at ${pct}%`, `${f.deficitMl} mL`],
            ['Maintenance (Holliday-Segar)', `${m.perHour} mL/h`],
            [`Deficit less bolus over ${hours} h, plus maintenance`, `${f.hourly} mL/h`],
            ['Canadian single rate, deficit 10% over 36 h', `${cps.perKg} mL/kg/h = ${f.cps} mL/h`],
            ['Potassium in the fluid, once urine is passed', `${f.kMmolPerLitre} mmol/L, up to ${f.maxKPerHour} mmol/h`],
            ['Bag one (no dextrose) : bag two (12.5%)', `${f.bagOne} : ${f.bagTwo} mL/h`],
          ]} />
          <Verdict tone="info" title="Insulin, and when">0.05 to 0.1 U/kg/h starting an hour after the fluid, and never as a bolus. {weight ? `For ${weight} kg that is ${round(0.05 * weight, 1)} to ${round(0.1 * weight, 1)} units an hour.` : ''} Add dextrose at a glucose of 250 to 300 mg/dL, or sooner if the fall is steeper than 90 mg/dL an hour.</Verdict>
          <Verdict tone={brain.n >= 2 ? 'stop' : 'warn'} title={`Brain-injury risk markers in this example gas: ${brain.n}`}>
            {brain.hits.join(', ')}. If the head changes during treatment, treat before imaging: mannitol {osmo.mannitolG} to {osmo.mannitolGHigh} g, or 3% saline {osmo.salineMl} to {osmo.salineMlHigh} mL over 10 to 15 minutes.
          </Verdict>
          <p className="rounded-xl bg-muted/60 p-3 text-sm"><b>Why the rate is not the whole story:</b> PECARN FLUID randomised 1389 episodes to fast or slow rehydration with 0.45% or 0.9% saline. Mental status fell below a score of 14 in 3.5% and brain injury happened in 0.9%, with no difference between the arms (fast against slow, relative risk 0.76, 95% CI 0.44 to 1.33). Pick a rate, write it down, and watch the child.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. Sugar fix: the dose, the vein and the recheck ───────────── */

const CRITICAL = ['Glucose (laboratory, not only the meter)', 'Beta-hydroxybutyrate', 'Insulin and C-peptide', 'Cortisol', 'Growth hormone', 'Lactate', 'Free fatty acids', 'Ammonia', 'Acylcarnitine and amino acid profile', 'First urine: organic acids and ketones'];
function SugarFix() {
  const [weight, setWeight] = useState(14);
  const [age, setAge] = useState<'infant' | 'child' | 'teen'>('child');
  const [drip, setDrip] = useState(true);
  const [picked, setPicked] = useState<string[]>([]);
  const strengths = age === 'infant' ? ([10] as const) : age === 'child' ? ([10, 25] as const) : ([10, 25, 50] as const);
  const doses = strengths.map((s) => dextroseDose(weight, s));
  const glu = glucagonDose(weight);
  const dripRate = round(maintenance(weight).perHour * 1.5, 1);
  const rate = girExact(dripRate, 10, weight);
  const curve = (withDrip: boolean) => Array.from({ length: 25 }, (_, i) => {
    const t = i * 5;
    const bolus = 36 * Math.max(0, 1 - t / 50);
    const base = 32 + bolus + (withDrip ? Math.min(28, t * 0.5) : 0) - (withDrip ? 0 : Math.min(14, t * 0.18));
    return [t, clamp(base, 20, 140)] as [number, number];
  });
  return (
    <Frame id="sugar-fix" title="Fix the sugar: dose, vein, recheck" sub="Weight and age give the volume; the strength decides which vein will take it." src={['mt-saem', 'mt-rchhypo', 'mt-baqsimi', 'mt-hopkins']}>
      <Presets items={[{ l: '3.4 kg newborn', v: { w: 3.4, a: 'infant' as const } }, { l: '14 kg toddler', v: { w: 14, a: 'child' as const } }, { l: '30 kg child', v: { w: 30, a: 'child' as const } }, { l: '70 kg adult', v: { w: 70, a: 'teen' as const } }]} onPick={(v) => { setWeight(v.w); setAge(v.a); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Slider label="Weight" value={weight} min={2} max={90} step={0.2} unit=" kg" onChange={setWeight} />
          <Segmented label="Age" value={age} onChange={setAge} options={[{ v: 'infant', l: 'Under 1 year' }, { v: 'child', l: '1 to 8 years' }, { v: 'teen', l: 'Over 8 and adults' }]} />
          <div className="space-y-2">
            {doses.map((d) => (
              <div key={d.strength} className="rounded-xl border p-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold">{d.strength}% dextrose</span>
                  <span className="tabular-nums text-lg font-bold">{d.lowMl} to {d.highMl} mL</span>
                </div>
                <p className="text-xs text-muted-foreground">{d.mlPerKgLow} to {d.mlPerKgHigh} mL/kg, which is {d.lowG} to {d.highG} g. {d.vein}</p>
              </div>
            ))}
          </div>
          <Verdict tone="info" title={`Glucagon ${glu.mg} mg intramuscularly`}>{glu.text} It needs liver glycogen, so it does nothing in starvation or adrenal insufficiency and is a bridge to dextrose, never a substitute. Nasal glucagon 3 mg is licensed from 1 year and may be repeated once after 15 minutes from a new device.</Verdict>
        </div>
        <div className="min-w-0 space-y-3">
          <Plot w={340} h={200} x={[0, 120]} y={[20, 140]} xLabel="minutes after the bolus" yLabel="glucose mg/dL" xTicks={[0, 30, 60, 90, 120]} yTicks={[20, 50, 70, 100, 140]} title="Glucose after a bolus alone and after a bolus with a dextrose infusion">
            {(sx, sy) => (
              <g>
                <rect x={sx(0)} y={sy(70)} width={sx(120) - sx(0)} height={sy(20) - sy(70)} fill={RED} opacity={0.08} />
                <line x1={sx(0)} x2={sx(120)} y1={sy(70)} y2={sy(70)} stroke={RED} strokeDasharray="4 3" />
                <text x={sx(2)} y={sy(70) - 4} fontSize={9} fill={RED}>70 mg/dL</text>
                <path d={pathOf(curve(false), sx, sy)} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="5 3" />
                {drip && <path d={pathOf(curve(true), sx, sy)} fill="none" stroke={GREEN} strokeWidth={2} />}
                <g fontSize={9}><text x={sx(62)} y={sy(44)} fill={AMBER}>bolus alone</text>{drip && <text x={sx(62)} y={sy(118)} fill={GREEN}>bolus with 10% running</text>}</g>
                {([[15, 130], [30, 116]] as [number, number][]).map(([t, lab]) => <g key={t}><line x1={sx(t)} x2={sx(t)} y1={sy(140)} y2={sy(20)} stroke="currentColor" strokeOpacity={0.3} /><text x={sx(t) + 3} y={sy(lab)} fontSize={9} fill="currentColor" className="text-muted-foreground">{`recheck ${t} min`}</text></g>)}
              </g>
            )}
          </Plot>
          <Toggle label="Run 10% dextrose after the bolus" on={drip} onChange={setDrip} hint={`${dripRate} mL/h is about 1.5 times maintenance, giving ${round(rate, 1)} mg/kg/min.`} />
          <Verdict tone={drip ? 'ok' : 'warn'} title={drip ? 'Bolus plus infusion holds the level' : 'Bolus alone will not hold'}>{drip ? `Recheck at 15 and 30 minutes, aiming above 72 mg/dL. A refractory child needs 6 to 8 mg/kg/min, which is roughly what ${dripRate} mL/h of 10% gives here.` : 'A bolus is a few minutes of glucose. Without a dextrose infusion the level falls again, and in a sulfonylurea poisoning it will keep falling for hours.'}</Verdict>
          <div className="rounded-xl border p-3">
            <div className="mb-2 text-sm font-semibold">Critical sample: tick what you would send, while the glucose is still low</div>
            <div className="flex flex-wrap gap-1.5">
              {CRITICAL.map((c) => <Chip key={c} on={picked.includes(c)} onClick={() => setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]))}>{c}</Chip>)}
            </div>
            <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">{picked.length} of {CRITICAL.length} chosen. Insulin reads falsely low in many hyperinsulinaemic children, so beta-hydroxybutyrate and free fatty acids are the sensitive pair: both suppressed at a glucose under 50 mg/dL, with a glucose rise over 30 mg/dL after glucagon, makes the diagnosis. Never let the sample delay the sugar.</p>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 5. Adrenal crisis: the patient before and after ───────────── */

interface AdrenalCase { id: string; label: string; age: number; weight: number; story: string; v: { hr: number; sbp: number; rr: number; gcs: number; tempC: number }; labs: [string, string, ('high' | 'low')?][]; extra: string }
const ADRENAL: AdrenalCase[] = [
  { id: 'baby', label: 'Newborn, vomiting', age: 0.05, weight: 3.6, story: '19 days old, vomiting for two days, 200 g below birth weight, grey and sleepy.', v: { hr: 186, sbp: 54, rr: 58, gcs: 13, tempC: 36.2 }, labs: [['Sodium', '121 mEq/L', 'low'], ['Potassium', '7.3 mEq/L', 'high'], ['Glucose', '38 mg/dL', 'low'], ['pH', '7.22', 'low']], extra: 'Take cortisol, ACTH, 17-hydroxyprogesterone, aldosterone and renin before the first dose. Genitalia look ordinary in a boy, which is why boys present collapsed.' },
  { id: 'child', label: 'Child on steroids', age: 6, weight: 21, story: 'Six years old, on hydrocortisone for known adrenal insufficiency, vomiting since yesterday and could not keep the morning dose down.', v: { hr: 158, sbp: 72, rr: 32, gcs: 14, tempC: 38.4 }, labs: [['Sodium', '129 mEq/L', 'low'], ['Potassium', '5.8 mEq/L', 'high'], ['Glucose', '48 mg/dL', 'low'], ['pH', '7.29', 'low']], extra: 'Vomiting that keeps the dose down is a crisis in waiting. At home the rule is double the dose above 38 C and triple it above 39 C.' },
  { id: 'adult', label: 'Adult on prednisone', age: 61, weight: 68, story: '61 years old, prednisone 7.5 mg daily for rheumatoid arthritis, a day of vomiting, cold and clammy, no response to 2 litres of fluid.', v: { hr: 124, sbp: 76, rr: 26, gcs: 15, tempC: 37.8 }, labs: [['Sodium', '133 mEq/L', 'low'], ['Potassium', '4.6 mEq/L'], ['Glucose', '58 mg/dL', 'low'], ['pH', '7.33', 'low']], extra: 'Steroid-induced crisis has no pigment and usually a normal potassium, because aldosterone is intact. The 2024 guideline says to treat on suspicion whatever the steroid\u2019s dose or route.' },
];
function AdrenalCrisis() {
  const [id, setId] = useState('baby');
  const [done, setDone] = useState<string[]>([]);
  const c = ADRENAL.find((x) => x.id === id) ?? ADRENAL[0];
  const h = hydrocortisone(c.age);
  const dex = dextroseDose(c.weight, c.age < 1 ? 10 : c.age < 9 ? 10 : 25);
  const steps = [
    { k: 'sample', l: 'Draw the sample', why: c.extra },
    { k: 'steroid', l: `Hydrocortisone ${h.initial} mg`, why: `${h.label}: ${h.initial} mg at once, then ${h.q6} every 6 hours. By surface area it is 50 to 100 mg/m2, then the same over 24 hours in 6-hourly doses.` },
    { k: 'fluid', l: `0.9% saline ${c.age > 16 ? '1000 mL in the first hour' : `${Math.round(10 * c.weight)} to ${Math.round(20 * c.weight)} mL`}`, why: c.age > 16 ? 'A litre of isotonic saline in the first hour, then by need.' : 'Children: 10 to 20 mL/kg, repeatable to 60 mL/kg in the first hour in shock, then deficit and maintenance over 24 hours with saline and 5% glucose. Keep the sodium rise under 8 mEq/L in 24 hours.' },
    { k: 'sugar', l: `Dextrose ${dex.strength}% ${dex.lowMl} to ${dex.highMl} mL`, why: '0.25 to 0.5 g/kg, then keep dextrose in the maintenance fluid and recheck at 15 and 30 minutes.' },
    { k: 'k', l: 'Deal with the potassium on its ECG', why: 'Calcium only if the ECG is changed; otherwise the steroid and the salt will bring it down. Insulin with glucose treats the number and leaves the cause.' },
  ];
  const fixed = done.includes('steroid') && done.includes('fluid');
  const v = fixed ? { hr: Math.round(c.v.hr * 0.78), sbp: Math.round(c.v.sbp * 1.45), rr: Math.round(c.v.rr * 0.8), gcs: 15, tempC: c.v.tempC } : c.v;
  return (
    <Frame id="adrenal-crisis" title="Adrenal crisis: treat before the result" sub="Pick the patient, work the orders, and watch what the steroid and the salt do." src={['mt-endo16', 'mt-rchadrenal', 'mt-ese24']}>
      <Segmented value={id} onChange={(x) => { setId(x); setDone([]); }} options={ADRENAL.map((a) => ({ v: a.id, l: a.label }))} label="Patient" />
      <p className="mt-2 text-sm text-muted-foreground">{c.story} Weight {c.weight} kg.</p>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Monitor v={{ hr: v.hr, sbp: v.sbp, dbp: Math.round(v.sbp * 0.6), spo2: 97, rr: v.rr, gcs: v.gcs, tempC: v.tempC }} alarm={{ hr: v.hr > 150 || v.hr > 120 * (c.age > 16 ? 1 : 1.3), bp: v.sbp < (c.age > 16 ? 90 : 70), gcs: v.gcs < 15 }} seed={fixed ? 3 : 1} label={fixed ? 'Monitor after hydrocortisone and saline' : 'Monitor on arrival'} />
          <Rows rows={c.labs.map(([a, b]) => [a, b] as [string, string])} />
          <p className="rounded-xl bg-muted/60 p-3 text-sm"><b>The triad:</b> a low sodium, a high potassium and a low glucose with shock that fluid and pressors will not lift. In the steroid-induced form the potassium is usually normal, so two of the three are enough to act on.</p>
        </div>
        <div className="min-w-0 space-y-2">
          <div className="text-sm font-semibold">Orders</div>
          {steps.map((s) => (
            <button key={s.k} type="button" onClick={() => setDone((d) => (d.includes(s.k) ? d.filter((x) => x !== s.k) : [...d, s.k]))} aria-pressed={done.includes(s.k)}
              className={cn('block w-full rounded-xl border p-3 text-left transition', done.includes(s.k) ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>
              <div className="flex items-baseline justify-between gap-2"><span className="font-semibold">{s.l}</span><span className="text-xs text-muted-foreground">{done.includes(s.k) ? 'given' : 'tap to give'}</span></div>
              {done.includes(s.k) && <p className="mt-1 text-sm text-muted-foreground">{s.why}</p>}
            </button>
          ))}
          <div aria-live="polite">
            {fixed
              ? <Verdict tone="ok" title="Pressure up, pulse down, awake">Hydrocortisone at this dose covers the mineralocorticoid need too, so fludrocortisone belongs to the maintenance phase, not the resuscitation. Keep the steroid going and admit.</Verdict>
              : <Verdict tone="stop" title="Still shocked">Fluid alone does not lift an adrenal crisis, and neither does a pressor. The steroid is the treatment; the sample can be taken in the same minute but nothing waits for its result.</Verdict>}
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. Thyroid storm: score it, then order the drugs ───────────── */

const STORM_ORDER = [
  { k: 'ptu', l: 'Propylthiouracil 500 to 1000 mg, then 250 mg every 4 hours', why: 'Blocks synthesis, and blocks T4 to T3 conversion as well.' },
  { k: 'beta', l: 'Propranolol 60 to 80 mg every 4 hours, or esmolol if the heart is failing', why: 'Blunts the peripheral effect and slightly reduces conversion. Extreme care in asthma or failure.' },
  { k: 'steroid', l: 'Hydrocortisone 300 mg, then 100 mg every 8 hours', why: 'Reduces conversion and covers the adrenal reserve that severe thyrotoxicosis exhausts.' },
  { k: 'iodine', l: 'Iodine: 5 drops of saturated potassium iodide every 6 hours, about an hour after the propylthiouracil', why: 'Stops release of stored hormone. Given first, it feeds a gland that is still making hormone.' },
  { k: 'cool', l: 'Paracetamol 650 mg and surface cooling, never salicylates', why: 'Salicylates displace hormone from its binding protein and raise the free level.' },
];
function Thermometer({ score, band, tone }: { score: number; band: string; tone: string }) {
  const h = clamp(score / 140, 0, 1);
  const col = tone === 'ok' ? GREEN : tone === 'warn' ? AMBER : RED;
  return (
    <svg viewBox="0 0 340 200" className="h-auto w-full" role="img" aria-label={`Burch-Wartofsky score ${score}`}>
      <title>{`Burch-Wartofsky score ${score}: ${band}`}</title>
      <rect x={26} y={18} width={34} height={140} rx={17} fill="currentColor" opacity={0.1} />
      <rect x={26} y={18 + 140 * (1 - h)} width={34} height={140 * h} rx={17} fill={col} opacity={0.85} />
      <circle cx={43} cy={168} r={22} fill={col} />
      {[[25, 'storm unlikely'], [45, 'impending'], [60, 'likely']].map(([v, l]) => (
        <g key={String(l)}>
          <line x1={20} x2={66} y1={18 + 140 * (1 - Number(v) / 140)} y2={18 + 140 * (1 - Number(v) / 140)} stroke="currentColor" strokeOpacity={0.45} strokeDasharray="3 3" />
          <text x={70} y={21 + 140 * (1 - Number(v) / 140)} fontSize={9} fill="currentColor" className="text-muted-foreground">{v}: {String(l)}</text>
        </g>
      ))}
      <text x={246} y={74} fontSize={32} fontWeight={800} fill={col} textAnchor="middle">{score}</text>
      <text x={246} y={94} fontSize={12} fontWeight={700} fill="currentColor" textAnchor="middle">{band}</text>
      <text x={246} y={126} fontSize={9} fill="currentColor" className="text-muted-foreground" textAnchor="middle">a tie between illness and</text>
      <text x={246} y={138} fontSize={9} fill="currentColor" className="text-muted-foreground" textAnchor="middle">thyrotoxicosis scores high,</text>
      <text x={246} y={150} fontSize={9} fill="currentColor" className="text-muted-foreground" textAnchor="middle">in favour of treating</text>
    </svg>
  );
}
function StormScore() {
  const [tempF, setTempF] = useState(103);
  const [hr, setHr] = useState(134);
  const [cns, setCns] = useState<0 | 10 | 20 | 30>(20);
  const [gi, setGi] = useState<0 | 10 | 20>(10);
  const [chf, setChf] = useState<0 | 5 | 10 | 15>(5);
  const [af, setAf] = useState<0 | 10>(10);
  const [trigger, setTrigger] = useState<0 | 10>(10);
  const [order, setOrder] = useState<string[]>([]);
  const s = bwps({ tempF, cns, gi, hr, chf, af, trigger });
  const right = ['ptu', 'beta', 'steroid', 'iodine', 'cool'];
  const iodineEarly = order.indexOf('iodine') !== -1 && order.indexOf('iodine') < order.indexOf('ptu');
  const complete = order.length === right.length;
  return (
    <Frame id="storm-score" title="Thyroid storm: score, then the order of the drugs" sub="The score is a prompt to treat. The sequence is where storms are won or lost." src={['mt-bwps', 'mt-storm', 'mt-msdstorm']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Thermometer score={s.score} band={s.band} tone={s.tone} />
          <Slider label="Temperature" value={tempF} min={97} max={106} step={0.1} unit=" F" onChange={setTempF} hint={`${round((tempF - 32) / 1.8, 1)} C, ${bwpsTemp(tempF)} points`} />
          <Slider label="Heart rate" value={hr} min={70} max={190} step={1} unit=" /min" onChange={setHr} hint={`${bwpsHr(hr)} points`} />
          <Segmented label="Central nervous system" value={String(cns)} onChange={(v) => setCns(Number(v) as 0 | 10 | 20 | 30)} options={[{ v: '0', l: 'None' }, { v: '10', l: 'Agitated' }, { v: '20', l: 'Delirium' }, { v: '30', l: 'Seizure or coma' }]} />
          <Segmented label="Gut" value={String(gi)} onChange={(v) => setGi(Number(v) as 0 | 10 | 20)} options={[{ v: '0', l: 'None' }, { v: '10', l: 'Vomiting or pain' }, { v: '20', l: 'Jaundice' }]} />
          <Segmented label="Heart failure" value={String(chf)} onChange={(v) => setChf(Number(v) as 0 | 5 | 10 | 15)} options={[{ v: '0', l: 'None' }, { v: '5', l: 'Oedema' }, { v: '10', l: 'Crackles' }, { v: '15', l: 'Pulmonary oedema' }]} />
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="Atrial fibrillation" on={af === 10} onChange={(v) => setAf(v ? 10 : 0)} hint="10 points" />
            <Toggle label="A precipitant" on={trigger === 10} onChange={(v) => setTrigger(v ? 10 : 0)} hint="Infection, surgery, contrast, stopping the drug" />
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <Rows rows={[['Temperature', `${s.parts.temp}`], ['Central nervous system', `${s.parts.cns}`], ['Gut', `${s.parts.gi}`], ['Heart rate', `${s.parts.hr}`], ['Heart failure', `${s.parts.chf}`], ['Atrial fibrillation', `${s.parts.af}`], ['Precipitant', `${s.parts.trigger}`], ['Total', `${s.score}`]]} />
          <div className="rounded-xl border p-3">
            <div className="mb-2 text-sm font-semibold">Tap the drugs in the order you would give them</div>
            <div className="space-y-1.5">
              {STORM_ORDER.map((d) => {
                const i = order.indexOf(d.k);
                return (
                  <button key={d.k} type="button" disabled={i !== -1} onClick={() => setOrder((o) => [...o, d.k])} aria-pressed={i !== -1}
                    className={cn('block w-full rounded-xl border px-3 py-2 text-left text-sm transition', i !== -1 ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>
                    <span className="font-semibold">{i !== -1 ? `${i + 1}. ` : ''}{d.l}</span>
                    {i !== -1 && <span className="mt-0.5 block text-xs text-muted-foreground">{d.why}</span>}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex flex-wrap gap-2"><Button variant="outline" onClick={() => setOrder([])}><RotateCcw className="h-4 w-4" /> Clear</Button></div>
          </div>
          <div aria-live="polite">
            {iodineEarly && <Verdict tone="stop" title="Iodine before the synthesis block">Iodine given to a gland that is still making hormone supplies the substrate. It waits about an hour after the propylthiouracil.</Verdict>}
            {complete && !iodineEarly && <Verdict tone="ok" title="Workable order">Synthesis blocked, periphery and adrenal covered, iodine an hour later, and cooled without salicylates. If she does not improve: cholestyramine up to 4 g every 6 hours, then plasmapheresis, then thyroidectomy. In pregnancy esmolol and hydrocortisone are preferred, atenolol and lithium avoided.</Verdict>}
            {!complete && !iodineEarly && <p className="rounded-xl border border-dashed p-3 text-sm text-muted-foreground">{order.length} of 5 ordered. Score {s.score}: {s.band.toLowerCase()}.</p>}
          </div>
          <p className="rounded-xl bg-muted/60 p-3 text-sm"><b>Myxedema coma, the mirror image:</b> hydrocortisone 100 mg every 8 hours <b>before</b> levothyroxine 300 to 500 mcg by vein, then 1.6 mcg/kg/day; warm passively with blankets, because active surface warming vasodilates and drops the pressure. Mortality 20 to 50%.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. The potassium ECG ───────────── */

function KEcg() {
  const [k, setK] = useState(7.2);
  const [calcium, setCalcium] = useState(false);
  const [child, setChild] = useState(false);
  const stage = kEcgStage(k);
  const band = kBand(k);
  const rate = k > 8 ? 46 : k > 7 ? 58 : k < 2.5 ? 96 : 76;
  const beat = potassiumBeat(k);
  const spec = useMemo(() => patternStrip(k > 5.5 ? 'hyperk' : k < 3.5 ? 'hypok' : 'normal', calcium ? { ...beat, qrs: Math.min(112, beat.qrs ?? 100), pr: 180, pAmp: 1 } : beat, rate), [k, calcium, rate, beat]);
  const dose = child ? K_AGENT_BY_ID.calcium.child : K_AGENT_BY_ID.calcium.dose;
  return (
    <Frame id="k-ecg" title="The potassium ECG" sub="Move the level and read the tracing, then give calcium and watch the QRS narrow while the potassium does not move at all." src={['mt-ukka', 'mt-afp23k', 'mt-rchhyperk']}>
      <Presets items={[{ l: '2.1: U waves', v: 2.1 }, { l: '5.0: normal', v: 5 }, { l: '6.4: peaked T', v: 6.4 }, { l: '7.6: wide QRS', v: 7.6 }, { l: '8.8: sine wave', v: 8.8 }]} onPick={(v) => { setK(v); setCalcium(false); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <div className="overflow-x-auto"><div className="min-w-[480px]"><TwelveLead spec={spec} title={`Generated 12-lead at a potassium of ${k.toFixed(1)}${calcium ? ', after calcium' : ''}`} /></div></div>
          <EcgStrip spec={spec} lead="II" ms={5000} title={`Lead II at a potassium of ${k.toFixed(1)}${calcium ? ', after calcium' : ''}`} />
          <Slider label="Serum potassium" value={k} min={1.5} max={9} step={0.1} unit=" mEq/L" onChange={(v) => { setK(v); setCalcium(false); }} accent={band.tone === 'stop' ? RED : band.tone === 'warn' ? AMBER : GREEN} />
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="Give calcium" on={calcium} onChange={setCalcium} hint="Membrane only: the level is unchanged." />
            <Toggle label="Child doses" on={child} onChange={setChild} hint="Switches the dose panel to mL/kg." />
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Level" value={k.toFixed(1)} tone={band.tone === 'stop' ? RED : band.tone === 'warn' ? AMBER : GREEN} />
            <Stat label="Band" value={band.band} />
          </div>
          <Verdict tone={band.tone === 'stop' ? 'stop' : band.tone === 'warn' ? 'warn' : 'ok'} title={stage.stage}>
            <Bullets items={stage.changes} />
          </Verdict>
          <Verdict tone="warn" title="The ECG is insensitive and does not track the level">A normal tracing does not make a potassium of 6.8 safe, so urgent treatment never rests on the ECG alone. Read backwards instead: a wide QRS or a sine wave at any level means calcium now. Get the 12-lead at 6.0 or above and the monitor on at 6.5.</Verdict>
          {calcium && <Verdict tone="ok" title="Calcium: what just changed, and what did not">The QRS narrowed within three minutes, and the potassium is still {k.toFixed(1)}. It lasts 30 to 60 minutes, so repeat it if the QRS widens again, and start the shift in the same breath. {dose}.</Verdict>}
          <p className="rounded-xl bg-muted/60 p-3 text-sm"><b>Dose:</b> {dose}. Chloride in arrest and peri-arrest through a large or central line, gluconate for everyone else. After the ILCOR 2025 review the UK guideline moved calcium to a weak recommendation in both acute hyperkalaemia and arrest, and the American 2025 guidelines put it at class 2b in arrest: less certainty than the teaching implied, not a reason to withhold it from a wide QRS.</p>
          <p className="rounded-xl bg-muted/60 p-3 text-sm"><b>Digoxin:</b> in 161 digoxin-toxic patients, 23 received calcium with no significant dysrhythmia in the following hour and no excess mortality. The stone-heart teaching rests on older case reports.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. Treating the potassium: the curves on one plot ───────────── */

const AGENT_COLOR: Record<KAgent, string> = { calcium: VIOLET, insulin: BLUE, albuterol: TEAL, binder: GREEN, dialysis: RED, bicarb: AMBER };
function KTreat() {
  const [k0, setK0] = useState(7.0);
  const [glucose0, setGlucose0] = useState(96);
  const [on, setOn] = useState<KAgent[]>(['calcium', 'insulin']);
  const started: Partial<Record<KAgent, number>> = useMemo(() => Object.fromEntries(on.map((a, i) => [a, i * 5])), [on]);
  const pts = useMemo(() => Array.from({ length: 73 }, (_, i) => [i * 5, kAt(k0, started, i * 5)] as [number, number]), [k0, started]);
  const gpts = useMemo(() => Array.from({ length: 73 }, (_, i) => [i * 5, glucoseAfterInsulin(glucose0, 10, i * 5 - (started.insulin ?? 0))] as [number, number]), [glucose0, started]);
  const endK = pts[pts.length - 1][1];
  const removes = on.some((a) => a === 'binder' || a === 'dialysis');
  const insulinRisk = on.includes('insulin') && glucose0 < 126;
  const soloAlbuterol = on.length === 1 && on[0] === 'albuterol';
  return (
    <Frame id="k-treat" title="Calcium, insulin, salbutamol, binder, dialysis" sub="Choose a plan and watch six hours of potassium and glucose at once." src={['mt-ukka', 'mt-afp15k', 'mt-insdose']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Plot w={340} h={220} x={[0, 360]} y={[2.5, 9]} xLabel="minutes" yLabel="potassium mEq/L" xTicks={[0, 60, 120, 180, 240, 300, 360]} yTicks={[3, 4, 5, 6, 7, 8, 9]} title="Potassium over six hours with the chosen plan">
            {(sx, sy) => (
              <g>
                <rect x={sx(0)} y={sy(5.5)} width={sx(360) - sx(0)} height={sy(3.5) - sy(5.5)} fill={GREEN} opacity={0.1} />
                <line x1={sx(0)} x2={sx(360)} y1={sy(6.5)} y2={sy(6.5)} stroke={RED} strokeDasharray="4 3" />
                <text x={sx(2)} y={sy(6.5) - 4} fontSize={9} fill={RED}>6.5: severe</text>
                <path d={pathOf(pts, sx, sy)} fill="none" stroke="currentColor" strokeWidth={2.4} />
                {on.map((a, i) => { const t = started[a] ?? 0; return <g key={a}><line x1={sx(t)} x2={sx(t)} y1={sy(9)} y2={sy(2.5)} stroke={AGENT_COLOR[a]} strokeOpacity={0.7} /><text x={sx(t) + 4} y={sy(8.45 - (i % 3) * 0.5)} fontSize={9} fill={AGENT_COLOR[a]}>{K_AGENT_BY_ID[a].name.split(' ')[0]}</text></g>; })}
              </g>
            )}
          </Plot>
          <Plot w={340} h={150} x={[0, 360]} y={[30, 260]} xLabel="minutes" yLabel="glucose mg/dL" xTicks={[0, 60, 120, 180, 240, 300, 360]} yTicks={[40, 70, 120, 180, 240]} title="Glucose after insulin with 25 g of glucose">
            {(sx, sy) => (
              <g>
                <rect x={sx(0)} y={sy(70)} width={sx(360) - sx(0)} height={sy(30) - sy(70)} fill={RED} opacity={0.1} />
                <line x1={sx(0)} x2={sx(360)} y1={sy(70)} y2={sy(70)} stroke={RED} strokeDasharray="4 3" />
                {on.includes('insulin') ? <path d={pathOf(gpts, sx, sy)} fill="none" stroke={BLUE} strokeWidth={2} /> : <text x={sx(90)} y={sy(160)} fontSize={11} fill="currentColor" className="text-muted-foreground">no insulin given</text>}
                {[0, 30, 60, 90, 120, 180, 240, 300, 360].map((t) => <circle key={t} cx={sx(t)} cy={sy(70)} r={2.6} fill={RED} />)}
                <text x={sx(20)} y={sy(104)} fontSize={9} fill={RED}>dots: the glucose checks the guideline asks for</text>
              </g>
            )}
          </Plot>
        </div>
        <div className="min-w-0 space-y-2">
          <Slider label="Starting potassium" value={k0} min={5.5} max={9} step={0.1} unit=" mEq/L" onChange={setK0} />
          <Slider label="Glucose before treatment" value={glucose0} min={50} max={320} step={2} unit=" mg/dL" onChange={setGlucose0} />
          <div className="rounded-xl border p-3">
            <div className="mb-2 text-sm font-semibold">Plan: tap in the order you would give them</div>
            <div className="flex flex-wrap gap-1.5">
              {K_AGENTS.map((a) => <Chip key={a.id} on={on.includes(a.id)} onClick={() => setOn((o) => (o.includes(a.id) ? o.filter((x) => x !== a.id) : [...o, a.id]))}>{on.includes(a.id) ? `${on.indexOf(a.id) + 1}. ` : ''}{a.name}</Chip>)}
            </div>
            <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
              {on.map((a) => <li key={a}><b style={{ color: AGENT_COLOR[a] }}>{K_AGENT_BY_ID[a].name}</b>: onset {K_AGENT_BY_ID[a].onsetMin} min, peak {K_AGENT_BY_ID[a].peakMin} min, lasts {Math.round(K_AGENT_BY_ID[a].durationMin / 60)} h. {K_AGENT_BY_ID[a].note}</li>)}
            </ul>
          </div>
          <div aria-live="polite" className="space-y-2">
            <Verdict tone={endK > 6 ? 'stop' : endK > 5.5 ? 'warn' : 'ok'} title={`Potassium at six hours: ${endK.toFixed(1)} mEq/L`}>
              {removes ? 'A binder or dialysis is in the plan, so potassium is leaving the body and the level holds.' : 'Everything in this plan only shifts potassium into cells. It comes back out as the drugs wear off, which is why the guideline asks for levels at 1, 2, 4, 6 and 24 hours.'}
            </Verdict>
            {soloAlbuterol && <Verdict tone="stop" title="Salbutamol alone">Nebulised salbutamol is an add-on and is specifically not recommended as monotherapy for a severe level.</Verdict>}
            {insulinRisk && <Verdict tone="warn" title="This patient will go hypoglycaemic">A glucose under 126 mg/dL before insulin is the trigger for 10% glucose at 50 mL/h for 5 hours. In 700 emergency department adults, 10 units caused hypoglycaemia in 17.6% against 11.2% with a smaller dose, for almost the same potassium fall.</Verdict>}
            {on.includes('calcium') && <p className="rounded-xl bg-muted/60 p-3 text-sm">Calcium moves no potassium: the flat start of the curve after it is the point. It buys 30 to 60 minutes.</p>}
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. Replacing a low potassium ───────────── */

function KReplete() {
  const [k, setK] = useState(2.6);
  const [weight, setWeight] = useState(70);
  const [adult, setAdult] = useState(true);
  const [critical, setCritical] = useState(false);
  const [oral, setOral] = useState(false);
  const r = kReplete(k, weight, adult, critical, oral);
  const band = kBand(k);
  const deficit = Math.round((3.5 - clamp(k, 1.5, 3.5)) / 0.3 * 100);
  return (
    <Frame id="k-replete" title="Replacing a low potassium" sub="Level, size, place of care and route decide the rate, the concentration and the line." src={['mt-afp15k', 'mt-rchhypok']}>
      <Presets items={[{ l: 'Adult 2.6, ward', v: { k: 2.6, w: 70, a: true, c: false } }, { l: 'Adult 1.9, critical', v: { k: 1.9, w: 70, a: true, c: true } }, { l: '20 kg child 2.8', v: { k: 2.8, w: 20, a: false, c: false } }, { l: '8 kg infant 2.4', v: { k: 2.4, w: 8, a: false, c: true } }]} onPick={(v) => { setK(v.k); setWeight(v.w); setAdult(v.a); setCritical(v.c); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Slider label="Serum potassium" value={k} min={1.4} max={3.5} step={0.1} unit=" mEq/L" onChange={setK} accent={band.tone === 'stop' ? RED : AMBER} />
          <Slider label="Weight" value={weight} min={4} max={120} step={1} unit=" kg" onChange={setWeight} />
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="Adult" on={adult} onChange={setAdult} hint={adult ? 'Fixed mmol per litre and per hour.' : 'Child: mmol/kg/h.'} />
            <Toggle label="Critical care" on={critical} onChange={setCritical} hint="Doubles the allowed rate, with monitoring." />
          </div>
          <Toggle label="By mouth" on={oral} onChange={setOral} hint="The safe route whenever the patient can swallow and the ECG is normal." />
          <svg viewBox="0 0 340 170" className="h-auto w-full" role="img" aria-label="Where the potassium deficit sits">
            <title>{`A serum potassium of ${k.toFixed(1)} means roughly ${deficit} mEq of total body deficit`}</title>
            <rect x={20} y={28} width={300} height={54} rx={10} fill={BLUE} opacity={0.16} stroke={BLUE} />
            <rect x={20} y={96} width={300} height={54} rx={10} fill={AMBER} opacity={0.14} stroke={AMBER} />
            <text x={30} y={22} fontSize={10} fill="currentColor" className="text-muted-foreground">inside the cells: 98% of body potassium</text>
            <text x={30} y={92} fontSize={10} fill="currentColor" className="text-muted-foreground">in the blood: what you can measure</text>
            <text x={170} y={60} fontSize={13} fontWeight={700} textAnchor="middle" fill="currentColor">about {deficit} mEq missing</text>
            <text x={170} y={128} fontSize={13} fontWeight={700} textAnchor="middle" fill="currentColor">{k.toFixed(1)} mEq/L</text>
            <path d="M170,82 V96" stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} />
            <text x={170} y={166} fontSize={9} textAnchor="middle" fill="currentColor" className="text-muted-foreground">the serum falls about 0.3 mEq/L for every 100 mEq of deficit</text>
          </svg>
        </div>
        <div className="min-w-0 space-y-3">
          <Rows rows={oral
            ? [['Dose', `${r.mEq} mmol by mouth`], ['Repeat', 'after rechecking the level'], ['Monitoring', 'ECG if the level is under 3.0']]
            : [['Amount', `${r.mEq} mmol`], ['Rate', `${r.ratePerHour} mmol/h`], ['Time for this amount', `${r.hours} h`], ['Maximum concentration', '40 mmol/L peripherally, above 60 centrally']]} />
          <Verdict tone={band.tone === 'stop' ? 'stop' : 'warn'} title={`${band.band}: ${k.toFixed(1)} mEq/L`}>{r.deficitNote}</Verdict>
          <Verdict tone="info" title="Line and monitoring">{r.line}</Verdict>
          <Verdict tone="warn" title="Magnesium is half the treatment">Low magnesium keeps potassium leaving in the urine, so replacement fails until it is corrected, and it is itself arrhythmogenic. {r.monitor}</Verdict>
          <p className="rounded-xl bg-muted/60 p-3 text-sm"><b>Not every low potassium is a deficit.</b> Hypokalaemic and thyrotoxic periodic paralysis, salbutamol, insulin and alkalosis push potassium into cells with none lost, so hard replacement is followed by a rebound high level. Small doses, repeat levels, treat the trigger. A low phosphate beside the low potassium is the usual clue.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 10. The sodium run ───────────── */

function SodiumRun() {
  const [start, setStart] = useState(108);
  const [weight, setWeight] = useState(62);
  const [who, setWho] = useState<Who>('older-woman');
  const [risk, setRisk] = useState(true);
  const [orders, setOrders] = useState({ bolus: false, infusionMlPerHour: 0, d5w: 0, desmopressin: false });
  const [hist, setHist] = useState<NaState[]>([{ t: 0, na: 108, rise: 0, urineMlPerHour: 40, symptoms: 'severe', events: [] }]);
  const [log, setLog] = useState<string[]>([]);
  const st = hist[hist.length - 1];
  const lim = naLimit(risk);
  const reset = (na: number) => { setHist([{ t: 0, na, rise: 0, urineMlPerHour: 40, symptoms: 'severe', events: [] }]); setLog([]); setOrders({ bolus: false, infusionMlPerHour: 0, d5w: 0, desmopressin: false }); };
  const hour = () => {
    if (st.t >= 24) return;
    const s2 = naStep(st, orders, weight, risk, who);
    setHist((h) => [...h, s2]);
    if (s2.events.length) setLog((l) => [...s2.events.map((e) => `Hour ${s2.t}: ${e}`), ...l].slice(0, 6));
    setOrders((o) => ({ ...o, bolus: false }));
  };
  const three = threePct(weight, who === 'child' ? 'child' : 'adult');
  const perLitre = adrogueMadias(513, 0, st.na, tbw(weight, who));
  const pts = hist.map((s, i) => [i, s.na] as [number, number]);
  return (
    <Frame id="sodium-run" title="The sodium run: 24 hours in one plot" sub="Boluses for the symptoms, then watch the kidney take over and decide whether to pull the sodium back." src={['mt-afpna', 'mt-sumi', 'mt-ayus']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Plot w={340} h={230} x={[0, 24]} y={[100, 140]} xLabel="hours" yLabel="sodium mEq/L" xTicks={[0, 4, 8, 12, 16, 20, 24]} yTicks={[100, 110, 120, 130, 140]} title="Sodium over 24 hours against the safe band">
            {(sx, sy) => (
              <g>
                <path d={`M${sx(0)},${sy(start)} L${sx(24)},${sy(start + lim.cap24)} L${sx(24)},${sy(start)} Z`} fill={GREEN} opacity={0.12} />
                <path d={pathOf([[0, start], [24, start + lim.cap24]], sx, sy)} fill="none" stroke={GREEN} strokeDasharray="5 3" />
                <path d={pathOf([[0, start], [24, start + lim.target]], sx, sy)} fill="none" stroke={BLUE} strokeDasharray="2 3" />
                <path d={pathOf(pts, sx, sy)} fill="none" stroke="currentColor" strokeWidth={2.4} />
                {pts.map(([x, y]) => <circle key={x} cx={sx(x)} cy={sy(y)} r={2.6} fill="currentColor" />)}
                <g fontSize={9}>
                  <text x={sx(12)} y={sy(start + lim.cap24) - 4} fill={GREEN}>ceiling {lim.cap24} in 24 h</text>
                  <text x={sx(4)} y={sy(start + lim.target) + 13} fill={BLUE}>target {lim.target}</text>
                </g>
              </g>
            )}
          </Plot>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Sodium" value={round(st.na, 1)} />
            <Stat label="Rise so far" value={`${round(st.rise, 1)}`} tone={st.rise > lim.cap24 ? RED : st.rise > lim.target ? AMBER : GREEN} />
            <Stat label="Urine mL/h" value={round(st.urineMlPerHour)} tone={st.urineMlPerHour > 100 ? AMBER : undefined} />
          </div>
          <p className="text-sm text-muted-foreground">Symptoms: <b>{st.symptoms === 'severe' ? 'seizure and drowsiness' : st.symptoms === 'mild' ? 'headache and nausea only' : 'none'}</b>. Hour {st.t}. Each 100 mL bolus of 3% saline moves the sodium about {round(perLitre * 0.1, 1)} mEq/L in this patient, and a whole litre would move it {round(perLitre, 1)}.</p>
        </div>
        <div className="min-w-0 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Slider label="Starting sodium" value={start} min={100} max={128} step={1} unit=" mEq/L" onChange={(v) => { setStart(v); reset(v); }} />
            <Slider label="Weight" value={weight} min={10} max={120} step={1} unit=" kg" onChange={setWeight} />
          </div>
          <Segmented label="Body water" value={who} onChange={setWho} options={[{ v: 'man', l: 'Man' }, { v: 'woman', l: 'Woman' }, { v: 'older-woman', l: 'Older woman' }, { v: 'child', l: 'Child' }]} />
          <Toggle label="Demyelination risk factors" on={risk} onChange={setRisk} hint="Sodium 105 or below, low potassium, malnutrition, alcohol use disorder, advanced liver disease." />
          <div className="space-y-2 rounded-xl border p-3">
            <div className="text-sm font-semibold">Orders for the next hour</div>
            <Toggle label={`3% saline bolus (${three.bolusMl} mL)`} on={orders.bolus} onChange={(v) => setOrders((o) => ({ ...o, bolus: v }))} hint={three.note} />
            <Slider label="3% saline infusion" value={orders.infusionMlPerHour} min={0} max={60} step={5} unit=" mL/h" onChange={(v) => setOrders((o) => ({ ...o, infusionMlPerHour: v }))} />
            <Slider label="5% dextrose (free water)" value={orders.d5w} min={0} max={600} step={25} unit=" mL/h" onChange={(v) => setOrders((o) => ({ ...o, d5w: v }))} hint="The rescue fluid: 3 mL/kg/h in the US panel, 10 mL/kg/h in the European guideline." />
            <Toggle label="Desmopressin 2 mcg" on={orders.desmopressin} onChange={(v) => setOrders((o) => ({ ...o, desmopressin: v }))} hint="Stops the water loss so the sodium stops climbing. Every 6 to 8 hours." />
            <div className="flex flex-wrap gap-2">
              <Button onClick={hour} disabled={st.t >= 24}><Play className="h-4 w-4" /> Next hour</Button>
              <Button variant="outline" onClick={() => reset(start)}><RotateCcw className="h-4 w-4" /> Restart</Button>
            </div>
          </div>
          <div aria-live="polite" className="space-y-2">
            {st.symptoms === 'severe' && st.t > 0 && st.rise < 4 && <Verdict tone="stop" title="Still fitting">Severe symptoms need boluses now: up to three 100 mL doses of 3% saline 10 minutes apart, aiming for a 4 to 6 mEq/L rise. The target is the symptom, not a normal sodium.</Verdict>}
            {st.rise > lim.cap24 && <Verdict tone="stop" title={`Past the ceiling: up ${round(st.rise, 1)} mEq/L`}>Re-lower it with 5% dextrose and desmopressin. Osmotic demyelination appears 2 to 6 days later, when the patient looks well.</Verdict>}
            {log.map((l) => <p key={l} className="rounded-lg bg-muted/60 p-2 text-sm">{l}</p>)}
          </div>
          <p className="rounded-xl bg-muted/60 p-3 text-sm"><b>What the newest evidence says:</b> a 2025 meta-analysis of 16 cohorts and 11,811 adults found correction faster than 8 to 10 mEq/L a day was associated with lower in-hospital death (odds ratio 0.67, 95% CI 0.55 to 0.82) and lower 30-day death (relative risk 0.55, 0.45 to 0.67), with no significant rise in demyelination. It is observational, so the ceilings stand; what has gone is the idea that extreme caution is free.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 11. The gap solver: a new gas every time ───────────── */

const DISORDERS = ['High-gap metabolic acidosis', 'Normal-gap (hyperchloraemic) metabolic acidosis', 'Metabolic alkalosis', 'Respiratory acidosis', 'Respiratory alkalosis', 'Wide osmolal gap'];
function GapSolver() {
  const [seed, setSeed] = useState(3);
  const [picked, setPicked] = useState<string[]>([]);
  const [shown, setShown] = useState(false);
  const [score, setScore] = useState({ n: 0, ok: 0 });
  const c = useMemo(() => gasCase(seed), [seed]);
  const read = useMemo(() => readGas(c), [c]);
  const w = winter(c.hco3);
  const right = c.answer;
  const correct = shown && right.every((r) => picked.includes(r)) && picked.every((p) => right.includes(p));
  const reveal = () => { if (shown) return; setShown(true); const got = right.every((r) => picked.includes(r)) && picked.every((p) => right.includes(p)); setScore((s) => ({ n: s.n + 1, ok: s.ok + (got ? 1 : 0) })); };
  const next = () => { setSeed((s) => s + 1); setPicked([]); setShown(false); };
  return (
    <Frame id="gap-solver" title="Read the gas, name the disorders" sub="A new chemistry each time. Work it in the same order every time: gap, albumin, delta, Winter, osmolal gap." src={['mt-gapaj', 'mt-delta', 'mt-winter', 'mt-osm']}>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm">{c.story}</p>
        <span className="shrink-0 text-xs text-muted-foreground" aria-live="polite">{score.ok} of {score.n} right</span>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Rows rows={[['pH', c.ph.toFixed(2)], ['pCO2', `${round(c.pco2)} mmHg`], ['Bicarbonate', `${round(c.hco3)} mmol/L`], ['Sodium', `${round(c.na)} mEq/L`], ['Chloride', `${round(c.cl)} mEq/L`], ['Albumin', `${c.albumin.toFixed(1)} g/dL`], ['Glucose', `${round(c.glucose)} mg/dL`], ['Urea nitrogen', `${round(c.bun)} mg/dL`], ['Lactate', `${c.lactate.toFixed(1)} mmol/L`], ['Ketones', `${c.bohb.toFixed(1)} mmol/L`], ['Measured osmolality', `${round(c.measuredOsm)} mOsm/kg`]]} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={reveal} disabled={shown || picked.length === 0}>Show the answer</Button>
            <Button variant="outline" onClick={next}><Shuffle className="h-4 w-4" /> Next gas</Button>
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          <div className="rounded-xl border p-3">
            <div className="mb-2 text-sm font-semibold">Which disorders are present?</div>
            <div className="flex flex-wrap gap-1.5">
              {DISORDERS.map((d) => <Chip key={d} on={picked.includes(d)} disabled={shown} tone={shown ? (right.includes(d) ? 'right' : picked.includes(d) ? 'wrong' : undefined) : undefined} onClick={() => setPicked((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]))}>{d}</Chip>)}
            </div>
          </div>
          {shown ? (
            <>
              <Verdict tone={correct ? 'ok' : 'warn'} title={correct ? 'Right' : `The answer: ${right.join(' with ')}`}>{c.teach}</Verdict>
              <Rows rows={[
                ['Anion gap', `${round(read.ag)} (reference 3 to 9)`],
                ['Corrected for albumin', `${round(read.agc)}`],
                ['Delta ratio', Number.isFinite(read.delta.ratio) && read.delta.ratio !== 0 ? read.delta.ratio.toFixed(2) : 'not applicable'],
                ['Winter expects a pCO2 of', `${round(w.lo)} to ${round(w.hi)}`],
                ['Osmolal gap', `${round(read.osmGap)}`],
              ]} />
              <p className="rounded-xl bg-muted/60 p-3 text-sm">{read.winter.text} {read.delta.text}</p>
            </>
          ) : (
            <p className="rounded-xl border border-dashed p-3 text-sm text-muted-foreground">Work out the gap first: sodium minus chloride minus bicarbonate, then add 2.5 for every 1 g/dL that albumin sits below 4. The reference range with modern analysers is 3 to 9, not the 8 to 16 most of us were taught.</p>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 12. Free water: the deficit and the hours ───────────── */

function FreeWater() {
  const [na, setNa] = useState(162);
  const [weight, setWeight] = useState(70);
  const [who, setWho] = useState<Who>('man');
  const deficit = freeWaterDeficit(weight, na, who);
  const body = tbw(weight, who);
  const child = who === 'child';
  const perHourRate = 0.5;
  const hours = perHourRate > 0 ? Math.max(24, Math.round((na - 145) / perHourRate)) : 48;
  const mlPerHour = round((deficit * 1000) / 48 + maintenance(weight).perHour, 0);
  const perLitreD5 = adrogueMadias(0, 0, na, body);
  return (
    <Frame id="free-water" title="Free water deficit" sub="How much water is missing, and how slowly it may go back." src={['mt-afpna', 'mt-hyperna', 'mt-rchhypernat']}>
      <Presets items={[{ l: '70 kg man, 162', v: { n: 162, w: 70, g: 'man' as Who } }, { l: '58 kg older woman, 155', v: { n: 155, w: 58, g: 'older-woman' as Who } }, { l: '7 kg infant, 168', v: { n: 168, w: 7, g: 'child' as Who } }, { l: '24 kg child, 152', v: { n: 152, w: 24, g: 'child' as Who } }]} onPick={(v) => { setNa(v.n); setWeight(v.w); setWho(v.g); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <svg viewBox="0 0 340 190" className="h-auto w-full" role="img" aria-label="Total body water and the free water missing">
            <title>{`Total body water ${round(body, 1)} litres with a deficit of ${round(deficit, 1)} litres at a sodium of ${round(na)}`}</title>
            <rect x={30} y={24} width={120} height={140} rx={8} fill={BLUE} opacity={0.14} stroke={BLUE} />
            <rect x={30} y={24 + 140 * clamp(deficit / Math.max(1, body), 0, 0.5)} width={120} height={140 * (1 - clamp(deficit / Math.max(1, body), 0, 0.5))} rx={8} fill={BLUE} opacity={0.4} />
            <text x={90} y={18} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">total body water</text>
            <text x={90} y={100} fontSize={15} fontWeight={700} textAnchor="middle" fill="currentColor">{round(body, 1)} L</text>
            <path d={`M160,${28 + 140 * clamp(deficit / Math.max(1, body), 0, 0.5) / 2} H 196`} stroke={RED} strokeWidth={2} />
            <text x={200} y={32 + 140 * clamp(deficit / Math.max(1, body), 0, 0.5) / 2} fontSize={12} fontWeight={700} fill={RED}>{round(deficit, 1)} L missing</text>
            <text x={200} y={74} fontSize={10} fill="currentColor" className="text-muted-foreground">sodium {round(na)} mEq/L</text>
            <text x={200} y={90} fontSize={10} fill="currentColor" className="text-muted-foreground">water fraction {child ? '0.6 (child)' : who === 'man' ? '0.6' : who === 'woman' ? '0.5' : who === 'older-man' ? '0.5' : '0.45'}</text>
            <text x={200} y={118} fontSize={10} fill="currentColor" className="text-muted-foreground">deficit = body water x</text>
            <text x={200} y={132} fontSize={10} fill="currentColor" className="text-muted-foreground">(sodium/140 - 1)</text>
            <text x={200} y={160} fontSize={10} fill="currentColor" className="text-muted-foreground">each litre of 5% dextrose</text>
            <text x={200} y={174} fontSize={10} fill="currentColor" className="text-muted-foreground">moves the sodium {round(perLitreD5, 1)} mEq/L</text>
          </svg>
          <Slider label="Sodium" value={na} min={146} max={190} step={1} unit=" mEq/L" onChange={setNa} />
          <Slider label="Weight" value={weight} min={3} max={120} step={1} unit=" kg" onChange={setWeight} />
          <Segmented label="Who" value={who} onChange={setWho} options={[{ v: 'child', l: 'Child' }, { v: 'man', l: 'Man' }, { v: 'woman', l: 'Woman' }, { v: 'older-man', l: 'Older man' }, { v: 'older-woman', l: 'Older woman' }]} />
        </div>
        <div className="min-w-0 space-y-3">
          <Rows rows={[
            ['Total body water', `${round(body, 1)} L`],
            ['Free water deficit', `${round(deficit, 1)} L (${round(deficit * 1000)} mL)`],
            ['Deficit over 48 h plus maintenance', `${mlPerHour} mL/h`],
            ['Maximum fall', child ? '0.5 mEq/L/h, 10 to 12 a day' : 'about 12 mEq/L a day'],
            ['Hours to reach 145 at that limit', `${hours} h`],
          ]} />
          <Verdict tone={na >= 170 ? 'stop' : na >= 150 ? 'warn' : 'info'} title={child ? (na >= 170 ? 'Severe (170 or more): a medical emergency' : na >= 150 ? 'Moderate (150 to 169)' : 'Mild (146 to 149)') : 'Adult hypernatraemia'}>
            {child
              ? 'Replace the deficit over 48 hours on top of maintenance with 0.9% saline and 5% glucose, potassium once urine flows, and never faster than 0.5 mEq/L an hour. Severe hypernatraemia is corrected over several days with intensive care advice.'
              : 'About 12 mEq/L a day. Acute symptomatic hypernatraemia may be corrected 1 to 2 mEq/L an hour for the first 6 to 8 hours to reach 145 within the day; correcting slower than 0.25 mEq/L an hour is itself associated with higher mortality.'}
          </Verdict>
          <p className="rounded-xl bg-muted/60 p-3 text-sm"><b>Why can they not just drink?</b> An awake patient with free water and a sodium of {round(na)} either cannot reach a drink or cannot concentrate urine. Paired serum and urine osmolality separates them: under 300 mOsm/kg with polyuria means vasopressin is missing or not working, and a rise of 50% or more after desmopressin points to the central form. Urine more concentrated than serum means the water is leaving elsewhere: gut, skin or a feed with too much salt. Treatment does not wait for the result.</p>
          <p className="rounded-xl bg-muted/60 p-3 text-sm"><b>In an infant</b>, ask how the feeds are made up, in scoops and in water. Too much powder gives hypernatraemia and too much water gives a seizure at a low sodium; both are a kitchen problem with a biochemical name.</p>
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_MT: Record<string, () => ReactElement> = {
  'dka-or-hhs': () => <DkaOrHhs />,
  'dka-run': () => <DkaRun />,
  'child-dka-fluids': () => <ChildDkaFluids />,
  'sugar-fix': () => <SugarFix />,
  'adrenal-crisis': () => <AdrenalCrisis />,
  'storm-score': () => <StormScore />,
  'k-ecg': () => <KEcg />,
  'k-treat': () => <KTreat />,
  'k-replete': () => <KReplete />,
  'sodium-run': () => <SodiumRun />,
  'gap-solver': () => <GapSolver />,
  'free-water': () => <FreeWater />,
};
