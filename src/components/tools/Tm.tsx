/* eslint-disable react-refresh/only-export-components */
import { useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Monitor } from '@/components/ed/Monitor';
import { ChestFilm } from '@/components/ed/Xray';
import { Echo, EchoLine, Sector } from '@/components/ed/Ultrasound';
import { HeadCt, type Bleed } from '@/components/ed/HeadCt';
import { BodyMap } from '@/components/skin/BodyMap';
import { BODY_H, BODY_W, REGION_NAME, regions, type Shape, type View } from '@/lib/body';
import { pathOf } from '@/lib/plot';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  ACTS, EXTRA_TUMOR_PER, HOSTS, INJ, PRODUCTS, RED_INJURY, YELLOW_MECH, archGap, bellyRisk, benchStart, between, bleedVitals, bloodVolume, canadian, clamp, cpp, examTrauma, give, icpAt, lossAtLowPressure, makeNeck, makeTrauma, makeTriage, nexusFails, osmotic, pccWarfarin, pecarnHead, pecarnNeck, pelvicRoom, pickFrom, protamineHeparin, round, runTrauma, sbpLimit, segIndex, shockIndex, sipaCut, stream, triage, txa,
  type Act, type Bench, type HeadAge, type Host, type Product, type Triage,
} from '@/lib/clinical/tm';

const RED = 'hsl(352 72% 50%)', AMBER = 'hsl(38 92% 45%)', GREEN = 'hsl(150 60% 36%)', BLUE = 'hsl(212 75% 52%)', VIOLET = 'hsl(268 55% 56%)';
const Note = ({ children }: { children: ReactNode }) => <p className="mt-2 text-xs text-muted-foreground">{children}</p>;
function Pick({ on, tone, disabled, onClick, children }: { on?: boolean; tone?: 'ok' | 'bad'; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={!!on} disabled={disabled} onClick={onClick} className={cn('min-w-0 rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'ok' && 'ring-2 ring-emerald-500', tone === 'bad' && 'ring-2 ring-rose-500', disabled && !tone && !on && 'opacity-60')}>{children}{tone && <span className="ml-1">{tone === 'ok' ? '✓' : '✗'}</span>}</button>;
}
function Score({ right, total }: { right: number; total: number }) { return <span className="text-xs text-muted-foreground" aria-live="polite">Score {right} of {total}</span>; }
function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs"><span className="text-muted-foreground">Try:</span>{items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}</div>;
}
/** Seeded guess-first game state. */
function useGame(start = 1) {
  const [seed, setSeed] = useState(start); const [guess, setGuess] = useState<string | null>(null); const [right, setRight] = useState(0); const [total, setTotal] = useState(0);
  return { seed, guess, right, total, answer: (g: string, ok: boolean) => { if (guess !== null) return; setGuess(g); setTotal((n) => n + 1); if (ok) setRight((n) => n + 1); }, next: () => { setSeed((s) => s + 1); setGuess(null); } };
}
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const LETTERS = ['x', 'A', 'B', 'C', 'D', 'E'];

/* ───────────── survey-run ───────────── */
const END = 480;
function SurveyRun() {
  const [host, setHost] = useState<Host>('adult'); const [seed, setSeed] = useState(4); const [events, setEvents] = useState<{ at: number; act: Act }[]>([]); const [over, setOver] = useState(false);
  const clock = useClock({ rate: 6, max: END });
  const c = useMemo(() => makeTrauma(seed, host), [seed, host]);
  const t = Math.min(END, clock.t); const tick = Math.floor(t / 5) * 5; const now = useMemo(() => runTrauma(c, events, tick), [c, events, tick]);
  const done = over || now.dead || t >= END;
  const reset = (s: number, h: Host) => { setSeed(s); setHost(h); setEvents([]); setOver(false); clock.reset(); };
  const act = (a: Act) => { if (done) return; const at = Math.round(t); setEvents((e) => [...e, { at, act: a }]); clock.setT((v) => Math.min(END, v + ACTS[a].sec)); };
  const limit = sbpLimit(host === 'child' ? 6 : host === 'beta' ? 74 : 36);
  const exams = events.map((e, i) => ({ ...e, i, text: examTrauma(c, runTrauma(c, events.slice(0, i), Math.floor(e.at / 5) * 5), e.act) })).reverse();
  const marks: Record<string, number> = {}; c.injuries.forEach((i) => { if (now.foundAt[i] !== undefined || done) marks[{ limb: 'thighF', airway: 'chin', tension: 'chest', hemothorax: 'chest', tamponade: 'chest', pelvis: 'groin', spleen: 'abdomen', epidural: 'scalp' }[i]] = 0.9; });
  const fixed = c.injuries.filter((i) => now.fixedAt[i] !== undefined);
  return (
    <Frame id="survey-run" title="Run the first eight minutes" sub="One or two hidden killers. Every order takes time, and the patient does not wait." src={['tm-atlssum', 'tm-tension', 'tm-hemothorax', 'tm-preg', 'tm-triage']}>
      <div className="mb-3 flex flex-wrap items-end gap-2">
        <div className="min-w-0 flex-1"><Segmented label="Patient" value={host} onChange={(h) => reset(seed, h)} options={[{ v: 'adult', l: 'Adult' }, { v: 'child', l: 'Child, 6 y' }, { v: 'pregnant', l: 'Pregnant' }, { v: 'beta', l: '74 y, beta blocker' }]} /></div>
        <Button variant="outline" onClick={() => reset(seed + 1, host)}><Shuffle className="h-4 w-4" /> New patient</Button>
      </div>
      <p className="mb-2 rounded-xl bg-muted/60 p-2.5 text-sm font-medium">{c.story}</p>
      <div className="grid gap-3 md:grid-cols-[1.35fr_1fr]">
        <div className="min-w-0 space-y-2">
          <Monitor v={{ hr: now.hr, sbp: now.sbp, dbp: now.dbp, spo2: now.spo2, rr: now.rr, tempC: now.temp, gcs: now.gcs }} pulse={!now.dead} alarm={{ hr: now.hr > (host === 'child' ? 140 : 120) || now.hr < 55, bp: now.sbp < limit, spo2: now.spo2 < 90, rr: now.rr > (host === 'child' ? 35 : 29) || now.rr < 10, temp: now.temp < 35, gcs: now.gcs < 9 }} />
          <div className="flex flex-wrap items-center gap-2">
            <Button variant={clock.running ? 'soft' : 'primary'} disabled={done} onClick={() => clock.setRunning(!clock.running)}>{clock.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Start the clock</>}</Button>
            <span className="text-lg font-bold tabular-nums" aria-label="time in the trauma bay">{mmss(t)}</span>
            <Button variant="outline" disabled={done || !events.length} onClick={() => { setOver(true); clock.setRunning(false); }}>Finish</Button>
            <Button variant="ghost" onClick={() => reset(seed, host)}><RotateCcw className="h-4 w-4" /> Again</Button>
          </div>
          <div className="space-y-1.5">
            {LETTERS.map((L) => (
              <div key={L} className="flex gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-bold text-white" style={{ background: 'hsl(215 60% 42%)' }}>{L}</span>
                <div className="flex min-w-0 flex-wrap gap-1.5">
                  {(Object.keys(ACTS) as Act[]).filter((a) => ACTS[a].letter === L && (a !== 'tilt' || host === 'pregnant')).map((a) => { const n = events.filter((e) => e.act === a).length; return <Pick key={a} on={n > 0} disabled={done} onClick={() => act(a)}>{ACTS[a].label} <span className="text-[10px] text-muted-foreground">{ACTS[a].sec} s{n > 1 ? `, x${n}` : ''}</span></Pick>; })}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="min-w-0">
          <BodyMap title="Injuries found so far" age={host === 'child' ? 'child' : 'adult'} marks={marks} className="max-w-[260px]" />
          <div className="mt-2 max-h-56 overflow-y-auto rounded-xl border p-2 text-xs" aria-live="polite">
            {exams.length === 0 && <span className="text-muted-foreground">Start with x. What you find is written here.</span>}
            {exams.map((e) => <div key={e.i} className="border-b py-1 last:border-0"><b className="tabular-nums">{mmss(e.at)}</b> {ACTS[e.act].label}{e.text ? <>: {e.text}</> : '.'}</div>)}
          </div>
        </div>
      </div>
      {done && (
        <div className="mt-3 space-y-2">
          <Verdict tone={now.dead ? 'stop' : fixed.length === c.injuries.length ? 'ok' : 'warn'} title={now.dead ? 'The heart stopped.' : fixed.length === c.injuries.length ? 'Every killer was treated.' : 'A killer was left behind.'}>
            <ul className="mt-1 space-y-1">{c.injuries.map((i) => <li key={i}><b>{INJ[i].letter}: {INJ[i].name}.</b> {now.foundAt[i] !== undefined ? `Seen at ${mmss(now.foundAt[i]!)}. ` : 'Never found. '}{now.fixedAt[i] !== undefined ? `Treated at ${mmss(now.fixedAt[i]!)}. ` : 'Not treated. '}{INJ[i].why}</li>)}</ul>
          </Verdict>
          <p className="text-sm">{events[0] && ACTS[events[0].act].letter !== 'x' ? 'You did not start with x. ' : ''}{!events.some((e) => e.act === 'expose') ? 'The back was never seen and the patient cooled down. ' : ''}{host === 'pregnant' && !events.some((e) => e.act === 'tilt') ? 'The uterus lay on the vena cava the whole time: pushing it left takes 5 seconds. ' : ''}Blood lost at the end: about {Math.round(now.loss)}% of the volume.</p>
        </div>
      )}
      <Note>Teaching model: the speed of each injury is set so that eight minutes matter. Pressure limit for this patient: {limit}.</Note>
    </Frame>
  );
}

/* ───────────── field-triage ───────────── */
const LEVEL = { red: { l: 'Red: highest-level center', c: RED }, yellow: { l: 'Yellow: any trauma center', c: AMBER }, none: { l: 'No criterion: nearest suitable ED', c: GREEN } } as const;
function FieldTriage() {
  const g = useGame(3); const [mode, setMode] = useState<'guess' | 'set'>('guess'); const [own, setOwn] = useState<Triage>({ age: 6, sbp: 84, hr: 138, rr: 26, spo2: 97, follows: true, injury: null, mech: YELLOW_MECH[5], extra: null });
  const p = useMemo(() => (mode === 'guess' ? makeTriage(g.seed) : own), [mode, g.seed, own]); const r = triage(p); const show = mode === 'set' || g.guess !== null; const inj = RED_INJURY.find((x) => x.id === p.injury);
  const set = (x: Partial<Triage>) => setOwn({ ...own, ...x });
  return (
    <Frame id="field-triage" title="Which trauma center?" sub="The 2021 national field triage guideline, with the pressure limit drawn by age" src={['tm-triage']}>
      <Segmented value={mode} onChange={setMode} options={[{ v: 'guess', l: 'Radio calls: you decide' }, { v: 'set', l: 'Set the patient yourself' }]} />
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          {mode === 'guess' ? (
            <div className="rounded-xl bg-muted/60 p-3 text-sm">
              <b>{p.age} years old.</b> {p.mech ? `${p.mech}. ` : 'Low-energy accident. '}{inj ? `${inj.label}. ` : 'No major wound seen. '}{p.extra ? `The patient ${p.extra}. ` : ''}{p.follows ? 'Follows commands.' : 'Eyes open, does not follow commands.'}
              <div className="mt-2 grid grid-cols-4 gap-1.5">{[['HR', p.hr], ['Systolic', p.sbp], ['RR', p.rr], ['SpO2', `${p.spo2}%`]].map(([l, v]) => <div key={l} className="rounded-lg bg-background px-2 py-1"><div className="text-[10px] text-muted-foreground">{l}</div><div className="font-bold tabular-nums">{v}</div></div>)}</div>
            </div>
          ) : (
            <div className="space-y-2">
              <Slider label="Age" value={own.age} min={0} max={90} unit=" years" onChange={(age) => set({ age })} /><Slider label="Systolic pressure" value={own.sbp} min={50} max={180} onChange={(sbp) => set({ sbp })} /><Slider label="Heart rate" value={own.hr} min={40} max={200} onChange={(hr) => set({ hr })} />
              <Slider label="Breaths a minute" value={own.rr} min={4} max={50} onChange={(rr) => set({ rr })} /><Slider label="SpO2 on room air" value={own.spo2} min={75} max={100} unit="%" onChange={(spo2) => set({ spo2 })} />
              <Toggle label="Follows commands" on={own.follows} onChange={(follows) => set({ follows })} />
              <div className="flex flex-wrap gap-1.5">{RED_INJURY.map((x) => <Pick key={x.id} on={own.injury === x.id} onClick={() => set({ injury: own.injury === x.id ? null : x.id })}>{x.label}</Pick>)}</div>
              <div className="flex flex-wrap gap-1.5">{YELLOW_MECH.map((x) => <Pick key={x} on={own.mech === x} onClick={() => set({ mech: own.mech === x ? null : x })}>{x}</Pick>)}</div>
            </div>
          )}
          {mode === 'guess' && <div className="grid gap-1.5">{(['red', 'yellow', 'none'] as const).map((k) => <Pick key={k} disabled={g.guess !== null} on={g.guess === k} tone={g.guess === null ? undefined : r.level === k ? 'ok' : g.guess === k ? 'bad' : undefined} onClick={() => g.answer(k, r.level === k)}><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: LEVEL[k].c }} />{LEVEL[k].l}</Pick>)}</div>}
        </div>
        <div className="min-w-0">
          <Plot x={[0, 90]} y={[50, 180]} w={340} h={220} xLabel="Age (years)" yLabel="Systolic (mmHg)" xTicks={[0, 10, 30, 50, 65, 90]} yTicks={[70, 90, 110, 140, 180]} title="Low systolic pressure by age">
            {(sx, sy) => { const line: [number, number][] = [[0, 70], [9.9, 90], [10, 90], [64.9, 90], [65, 110], [90, 110]]; return <><path d={`${pathOf(line, sx, sy)} L${sx(90)},${sy(50)} L${sx(0)},${sy(50)}Z`} fill={RED} opacity={0.16} /><path d={pathOf(line, sx, sy)} fill="none" stroke={RED} strokeWidth={2} /><text x={sx(37)} y={sy(70)} fontSize={11} textAnchor="middle" fill={RED}>red zone</text><text x={sx(12)} y={sy(95)} fontSize={10} fill="currentColor" className="text-muted-foreground">90</text><text x={sx(68)} y={sy(114)} fontSize={10} fill="currentColor" className="text-muted-foreground">110</text><circle cx={sx(clamp(p.age, 0, 90))} cy={sy(clamp(p.sbp, 50, 180))} r={6} fill={show ? LEVEL[r.level].c : BLUE} stroke="currentColor" /></>; }}
          </Plot>
          {inj && <BodyMap title="Where the injury is" age={p.age < 2 ? 'infant' : p.age < 13 ? 'child' : 'adult'} marks={{ [inj.region]: 0.9 }} className="max-w-[210px]" />}
        </div>
      </div>
      {show && <div className="mt-3"><Verdict tone={r.level === 'red' ? 'stop' : r.level === 'yellow' ? 'warn' : 'ok'} title={LEVEL[r.level].l}><ul className="list-disc pl-5">{r.red.map((x) => <li key={x}><b>Red:</b> {x}</li>)}{r.yellow.map((x) => <li key={x}><b>Yellow:</b> {x}</li>)}{!r.red.length && !r.yellow.length && <li>No red or yellow item. Judgment and local rules still count.</li>}</ul>{p.age < 18 && <p className="mt-1">Under 18: prefer a pediatric-capable trauma center.</p>}</Verdict></div>}
      {mode === 'guess' && <div className="mt-2 flex items-center justify-between"><Score right={g.right} total={g.total} /><Button disabled={g.guess === null} onClick={g.next}>Next call</Button></div>}
    </Frame>
  );
}

/* ───────────── hemorrhage-lab ───────────── */
function HemorrhageLab() {
  const [h, setH] = useState<Host>('child'); const [pct, setPct] = useState(28); const v = bleedVitals(h, pct); const H = HOSTS[h]; const ml = Math.round((H.vol * pct) / 100); const drop = lossAtLowPressure(h);
  const si = shockIndex(v.hr, v.sbp); const cut = h === 'child' ? sipaCut(6)! : 0.9; const xs = Array.from({ length: 61 }, (_, i) => i);
  const pale = clamp(pct / 45, 0, 1); const fill = clamp(1 - pct / 100, 0, 1);
  return (
    <Frame id="hemorrhage-lab" title="When does the pressure fall?" sub="Pull the blood out and watch which number moves first" src={['tm-classes', 'tm-childblood', 'tm-preg', 'tm-sipa', 'tm-triage']}>
      <Segmented value={h} onChange={setH} options={[{ v: 'adult', l: 'Adult' }, { v: 'child', l: 'Child' }, { v: 'pregnant', l: 'Pregnant' }, { v: 'beta', l: 'Beta blocker' }]} />
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Slider label={`Blood lost (${H.name})`} value={pct} min={0} max={55} unit="%" accent={RED} onChange={setPct} hint={`${ml.toLocaleString('en-US')} mL of about ${H.vol.toLocaleString('en-US')} mL`} />
          <Monitor v={{ hr: v.hr, sbp: v.sbp, dbp: v.dbp, spo2: 98, rr: v.rr }} alarm={{ hr: v.hr > (h === 'child' ? 140 : 100), bp: v.low, rr: v.rr > (h === 'child' ? 34 : 24) }} />
          <div className="grid grid-cols-3 gap-2"><Stat label="Class" value={['I', 'II', 'III', 'IV'][v.cls - 1]} tone={v.cls > 2 ? RED : v.cls > 1 ? AMBER : GREEN} /><Stat label="Capillary refill" value={`${v.refill} s`} /><Stat label="Shock index" value={round(si, 2)} tone={si > cut ? RED : undefined} /></div>
        </div>
        <div className="min-w-0">
          <svg viewBox="0 0 330 118" className="h-auto w-full" role="img" aria-label="Blood volume, skin and mental state">
            <title>{`Blood volume left ${100 - pct} percent`}</title>
            <rect x={14} y={8} width={56} height={92} rx={12} fill="none" stroke="currentColor" strokeWidth={2} /><rect x={17} y={11 + 86 * (1 - fill)} width={50} height={86 * fill} rx={9} fill={RED} /><text x={42} y={113} fontSize={10} textAnchor="middle" fill="currentColor">{100 - pct}% left</text>
            <rect x={96} y={30} width={62} height={44} rx={20} fill={`hsl(${20 - pale * 4} ${46 - pale * 34}% ${54 + pale * 14}%)`} stroke="currentColor" strokeOpacity={0.4} /><ellipse cx={142} cy={52} rx={11} ry={13} fill={`hsl(350 ${62 - pale * 52}% ${66 + pale * 16}%)`} stroke="currentColor" strokeOpacity={0.3} /><text x={127} y={92} fontSize={10} textAnchor="middle" fill="currentColor">nail bed</text>
            <g transform="translate(186 6)" fill="currentColor" fontSize={11}><text y={14}>Skin:</text><text y={28} className="text-muted-foreground">{v.skin.split(', ')[0]},</text><text y={42} className="text-muted-foreground">{v.skin.split(', ').slice(1).join(', ')}</text><text y={62}>Mind:</text><text y={76} className="text-muted-foreground">{v.mind}</text><text y={96}>{`Urine: ${v.urine} mL/kg/h`}</text></g>
          </svg>
          <Plot x={[0, 55]} y={[30, 190]} w={330} h={190} xLabel="Percent of blood lost" xTicks={[0, 15, 30, 40, 55]} yTicks={[60, 90, 120, 150, 180]} title="Heart rate and systolic pressure against blood loss">
            {(sx, sy) => <><rect x={sx(drop)} y={sy(190)} width={Math.max(0, sx(55) - sx(drop))} height={sy(30) - sy(190)} fill={RED} opacity={0.1} /><path d={pathOf(xs.filter((x) => x <= 55).map((x) => [x, bleedVitals(h, x).hr]), sx, sy)} fill="none" stroke={GREEN} strokeWidth={2.4} /><path d={pathOf(xs.filter((x) => x <= 55).map((x) => [x, bleedVitals(h, x).sbp]), sx, sy)} fill="none" stroke={RED} strokeWidth={2.4} strokeDasharray="6 3" /><line x1={sx(pct)} x2={sx(pct)} y1={sy(190)} y2={sy(30)} stroke="currentColor" /><circle cx={sx(pct)} cy={sy(v.hr)} r={4} fill={GREEN} /><circle cx={sx(pct)} cy={sy(v.sbp)} r={4} fill={RED} /></>}
          </Plot>
          <div className="flex flex-wrap gap-x-4 text-xs"><span style={{ color: GREEN }}>solid: heart rate</span><span style={{ color: RED }}>dashed: systolic</span><span className="text-muted-foreground">shaded: systolic under {v.limit}</span></div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={v.low ? 'stop' : v.cls > 1 ? 'warn' : 'info'} title={v.low ? `The pressure is now low (limit ${v.limit}).` : pct >= 15 ? 'The pressure still looks fine. The patient is not.' : 'Small loss, few signs.'}>
        {h === 'child' ? `A 20 kg child holds about 1,400 mL. Here the pressure gives way at about ${drop}% lost, close to arrest. Shock index over 1.22 at this age is the earlier alarm.` : h === 'pregnant' ? `She has about 40% more blood, so she loses ${Math.round((HOSTS.pregnant.vol * drop) / 100).toLocaleString('en-US')} mL before the pressure falls. The placenta loses flow earlier. Push the uterus to the left.` : h === 'beta' ? `The pulse barely moves. Systolic under 110 is already a red criterion from 65 years, reached at about ${drop}% lost.` : `The pressure falls near ${drop}% lost, about ${Math.round((HOSTS.adult.vol * drop) / 100).toLocaleString('en-US')} mL. The pulse passed 100 long before.`}
      </Verdict></div>
      <Note>Curves are a teaching model that follows the published classes. Single patients differ widely.</Note>
    </Frame>
  );
}

/* ───────────── mtp-lab ───────────── */
type Row = { k: 'hb' | 'plt' | 'fib' | 'ca' | 'temp'; l: string; u: string; lo: number; hi: number; min: number; max: number; d: number };
const ROWS: Row[] = [
  { k: 'hb', l: 'Hemoglobin', u: 'g/dL', lo: 7, hi: 9, min: 2, max: 14, d: 1 }, { k: 'plt', l: 'Platelets', u: 'x1,000', lo: 50, hi: 400, min: 0, max: 300, d: 0 }, { k: 'fib', l: 'Fibrinogen', u: 'g/L', lo: 1.5, hi: 4, min: 0, max: 4, d: 1 },
  { k: 'ca', l: 'Ionized calcium', u: 'mmol/L', lo: 1.1, hi: 1.3, min: 0.5, max: 1.6, d: 2 }, { k: 'temp', l: 'Temperature', u: '°C', lo: 36, hi: 37, min: 32, max: 38, d: 1 },
];
function MtpLab() {
  const [log, setLog] = useState<Bench[]>([benchStart()]); const [warm, setWarm] = useState(false); const [start, setStart] = useState(35); const [kg, setKg] = useState(20);
  const b = log[log.length - 1]; const n = b.counts; const cur = b.min; const red = n.rbc + n.whole, pl = n.plasma + n.whole, pt = n.platelets * 6 + n.whole; const late = b.txaAt !== null && b.txaAt > 180;
  const add = (p: Product) => setLog((x) => (x.length > 60 ? x : [...x, give(x[x.length - 1], p, warm)]));
  const reset = (m = start) => { setStart(m); setLog([benchStart(m)]); };
  const run = (list: Product[], w: boolean) => { setWarm(w); setStart(35); setLog(list.reduce<Bench[]>((a, p) => [...a, give(a[a.length - 1], p, w)], [benchStart(35)])); };
  const low = ROWS.filter((r) => b[r.k] < r.lo); const maxMin = Math.max(cur, start + 60); const best = red === 0 ? '' : `1 : ${round(pl / red, 1)} : ${round(pt / red, 1)}`;
  const say = (k: Row['k']) => ({ hb: 'Oxygen carriers are short: red cells or whole blood.', plt: 'Platelets are under 50,000: give an apheresis unit.', fib: 'Fibrinogen is under 1.5 g/L: 3 to 4 g, as cryoprecipitate or concentrate.', ca: 'Citrate has bound the calcium: 1 g of calcium chloride, not in the blood line.', temp: 'Cold blood clots poorly: warmer, blankets, warm room.' })[k];
  return (
    <Frame id="mtp-lab" title="Massive transfusion bench" sub="A 70 kg adult who lost a third of the blood and still bleeds. Hang units and watch five numbers." src={['tm-euro', 'tm-citrate', 'tm-jts', 'tm-proppr', 'tm-crash2time', 'tm-childblood', 'tm-txachild']}>
      <Presets onPick={(v) => run(v.p, v.w)} items={[{ l: 'Saline first', v: { p: ['saline', 'saline', 'saline', 'rbc', 'rbc'] as Product[], w: false } }, { l: 'Red cells only', v: { p: ['rbc', 'rbc', 'rbc', 'rbc', 'rbc', 'rbc'] as Product[], w: false } }, { l: 'Balanced, warm, calcium', v: { p: ['rbc', 'calcium', 'plasma', 'txa', 'rbc', 'plasma', 'platelets', 'rbc', 'plasma', 'calcium', 'rbc', 'plasma', 'cryo', 'calcium'] as Product[], w: true } }]} />
      <div className="grid gap-3 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap gap-1.5">{(Object.keys(PRODUCTS) as Product[]).map((p) => <Pick key={p} disabled={log.length > 60} onClick={() => add(p)}>+ {PRODUCTS[p].name}{n[p] > 0 && <b className="ml-1 tabular-nums">x{n[p]}</b>}</Pick>)}</div>
          <Toggle label="Blood warmer" on={warm} onChange={setWarm} hint="Red cells and plasma arrive cold" />
          <Toggle label="Bleeding controlled by the surgeon" on={b.controlled} onChange={(controlled) => setLog((x) => [...x.slice(0, -1), { ...x[x.length - 1], controlled }])} />
          <Slider label="Minutes since injury on arrival" value={start} min={10} max={200} step={5} unit=" min" onChange={reset} hint="Moving this starts again" />
          <div className="flex items-center justify-between gap-2"><div className="text-sm">Red cells : plasma : platelets <b className="tabular-nums">{best || 'none yet'}</b></div><Button variant="outline" onClick={() => reset()}><RotateCcw className="h-4 w-4" /> Reset</Button></div>
          <svg viewBox="0 0 330 46" className="h-auto w-full" role="img" aria-label="Tranexamic acid clock"><title>{`Tranexamic acid window, now ${Math.round(cur)} minutes`}</title>{[[0, 60, GREEN, '1st hour: best'], [60, 180, AMBER, 'up to 3 h: helps'], [180, 300, RED, 'later: harm']].map(([a, z, c, l]) => <g key={String(l)}><rect x={5 + Number(a) * 1.066} y={12} width={(Number(z) - Number(a)) * 1.066} height={12} fill={String(c)} opacity={0.55} /><text x={5 + ((Number(a) + Number(z)) / 2) * 1.066} y={38} fontSize={9.5} textAnchor="middle" fill="currentColor">{String(l)}</text></g>)}<path d={`M${5 + Math.min(300, cur) * 1.066},8 v20`} stroke="currentColor" strokeWidth={2.5} />{b.txaAt !== null && <circle cx={5 + Math.min(300, b.txaAt) * 1.066} cy={18} r={5} fill={BLUE} stroke="#fff" />}</svg>
        </div>
        <div className="min-w-0 space-y-1.5">
          {ROWS.map((r) => { const val = b[r.k]; const bad = val < r.lo; const Y = (v: number) => 34 - ((clamp(v, r.min, r.max) - r.min) / (r.max - r.min)) * 30; const X = (m: number) => 118 + ((m - start) / (maxMin - start || 1)) * 205; return (
            <svg key={r.k} viewBox="0 0 330 40" className="h-auto w-full rounded-lg bg-muted/50" role="img" aria-label={`${r.l} ${round(val, r.d)} ${r.u}`}><title>{`${r.l} over time`}</title>
              <text x={6} y={14} fontSize={10} fill="currentColor" className="text-muted-foreground">{r.l}</text><text x={6} y={32} fontSize={15} fontWeight={700} fill={bad ? RED : 'currentColor'}>{val.toFixed(r.d)}</text><text x={50} y={32} fontSize={9.5} fill="currentColor">{r.u}{bad ? ' low' : ''}</text>
              <rect x={118} y={Y(r.hi)} width={205} height={Math.max(2, Y(r.lo) - Y(r.hi))} fill={GREEN} opacity={0.2} /><path d={log.map((q, i) => `${i ? 'L' : 'M'}${X(q.min).toFixed(1)},${Y(q[r.k]).toFixed(1)}`).join('')} fill="none" stroke={bad ? RED : BLUE} strokeWidth={2} /><circle cx={X(b.min)} cy={Y(val)} r={3} fill={bad ? RED : BLUE} />
            </svg>); })}
          <div className="text-xs text-muted-foreground">Green band: target. Minute {Math.round(cur)} after injury. Blood volume about {(b.vol / 1000).toFixed(1)} L.</div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={late || low.length > 2 ? 'stop' : low.length ? 'warn' : 'ok'} title={late ? 'Tranexamic acid was given too late.' : low.length === 0 ? 'All five are in range.' : `Low: ${low.map((r) => r.l.toLowerCase()).join(', ')}.`}>{late ? 'After 3 hours it raised deaths from bleeding (relative risk 1.44). ' : ''}{low.map((r) => <div key={r.k}>{say(r.k)}</div>)}{!low.length && 'Keep the ratio near 1:1:1 and repeat calcium about every 4 units. None of this replaces closing the hole.'}{b.txaAt === null && cur <= 180 && <div>Tranexamic acid is still open: 1 g over 10 minutes, then 1 g over 8 hours.</div>}</Verdict></div>
      <div className="mt-3 rounded-xl border p-3">
        <Slider label="The same for a child: weight" value={kg} min={4} max={60} unit=" kg" onChange={setKg} />
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Blood volume, about" value={`${bloodVolume(kg, kg < 6 ? 1 : 24).toLocaleString('en-US')} mL`} /><Stat label="Tranexamic acid, 10 min" value={`${txa(kg, true, 60).load} mg`} /><Stat label="then per hour" value={`${txa(kg, true, 60).perHour} mg`} /><Stat label="Massive means over" value={`${kg * 40} mL`} /></div>
        <p className="mt-2 text-xs text-muted-foreground">70 mL/kg (85 in the first 3 months), 15 mg/kg up to 1 g, 2 mg/kg/h, 40 mL/kg in 24 hours. {kg < 30 ? `Under 30 kg one published pack is red cells ${kg * 30} mL, plasma ${kg * 20} mL, platelets ${kg * 20} mL.` : 'From 30 kg the adult 1:1:1 unit ratio is used.'}</p>
      </div>
      <Note>Teaching model: published citrate load per unit, simple mixing, 40 mL lost a minute until control. One apheresis platelet unit counts as 6 single units in the ratio.</Note>
    </Frame>
  );
}

/* ───────────── reversal-table ───────────── */
type Drug = 'warfarin' | 'xa' | 'dabigatran' | 'heparin' | 'enoxaparin' | 'antiplatelet';
const DRUGS: { v: Drug; l: string }[] = [{ v: 'warfarin', l: 'Warfarin' }, { v: 'xa', l: 'Apixaban, rivaroxaban, edoxaban' }, { v: 'dabigatran', l: 'Dabigatran' }, { v: 'heparin', l: 'Heparin' }, { v: 'enoxaparin', l: 'Enoxaparin' }, { v: 'antiplatelet', l: 'Aspirin, clopidogrel' }];
function ReversalTable() {
  const [d, setD] = useState<Drug>('xa'); const [kg, setKg] = useState(80); const [inr, setInr] = useState(4.8); const [hours, setHours] = useState(5); const [units, setUnits] = useState(4000); const [mg, setMg] = useState(80);
  const w = pccWarfarin(inr, kg); const hit: Record<Drug, number[]> = { warfarin: [0, 1, 2], xa: [1], dabigatran: [2], heparin: [1, 2], enoxaparin: [1], antiplatelet: [4] };
  const nodes: [number, number, string][] = [[60, 26, 'VII, IX'], [60, 74, 'Xa'], [165, 74, 'Thrombin (IIa)'], [270, 74, 'Fibrin'], [270, 26, 'Platelets']];
  const out: Record<Drug, { dose: string; how: string; tag: string; ok: boolean; src: string }> = {
    warfarin: { dose: w.units ? `${w.units.toLocaleString('en-US')} units of 4-factor concentrate + vitamin K` : 'INR under 2: no label dose of concentrate', how: w.units ? `INR ${inr.toFixed(1)}: ${w.perKg} units/kg x ${Math.min(100, kg)} kg (weight capped at 100), max ${w.max.toLocaleString('en-US')}. Vitamin K, up to 10 mg IV over 15 to 30 minutes, holds the effect. Plasma 10 to 15 mL/kg only if there is no concentrate.` : 'Treat the bleeding. Recheck the INR.', tag: 'US label', ok: true, src: 'Kcentra label, ACC 2020' },
    xa: { dose: '4-factor concentrate 2,000 units, fixed', how: `Off label in the US, expert consensus. Last dose ${hours} h ago: the drug may still be active${hours > 48 ? ', though little is left after 2 days with normal kidneys' : ''}. Andexanet is no longer an option: license revoked effective December 23, 2025.`, tag: 'Off label', ok: true, src: 'ACC 2020, FDA 2026' },
    dabigatran: { dose: 'Idarucizumab 5 g IV', how: 'Two vials of 2.5 g in 50 mL, one after the other. Binds dabigatran only. If there is none: concentrate 50 units/kg (max 4,000).', tag: 'US label, adults', ok: true, src: 'Praxbind label, ACC 2020' },
    heparin: { dose: `Protamine ${protamineHeparin(units)} mg IV over 10 minutes`, how: `1 mg per 100 units of recent heparin (${units.toLocaleString('en-US')} units), max 50 mg a dose. The need falls quickly with time, so count only the last hours. Too much protamine makes bleeding worse.`, tag: 'US label', ok: true, src: 'Protamine label' },
    enoxaparin: { dose: hours <= 8 ? `Protamine ${Math.min(50, mg)} mg IV over 10 minutes` : `Protamine ${Math.min(50, round(mg / 2, 0))} mg IV over 10 minutes`, how: `${hours <= 8 ? '1 mg per mg of enoxaparin within 8 hours' : 'After 8 hours: 0.5 mg per mg'}, max 50 mg a dose. It reverses only about 60% of the anti-Xa effect.`, tag: 'Partial effect', ok: true, src: 'Protamine label, ACC 2020' },
    antiplatelet: { dose: 'No proven reversal', how: 'Stop the drug and treat the source. In trauma keep platelets above 50,000, above 100,000 with a brain injury. Ask the neurosurgeon before platelets for a brain bleed without surgery.', tag: 'No antidote', ok: false, src: 'European guideline 2023' },
  };
  const o = out[d];
  return (
    <Frame id="reversal-table" title="Which antidote, which dose, December 2026" sub="Choose the drug. The map shows where it blocks clotting." src={['tm-kcentra', 'tm-acc2020', 'tm-praxbind', 'tm-protamine', 'tm-andexxa']}>
      <div className="flex flex-wrap gap-1.5">{DRUGS.map((x) => <Pick key={x.v} on={d === x.v} onClick={() => setD(x.v)}>{x.l}</Pick>)}</div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 330 104" className="h-auto w-full" role="img" aria-label="Where the drug acts"><title>{`Clotting map, blocked: ${hit[d].map((i) => nodes[i][2]).join(', ')}`}</title>
            <g stroke="currentColor" strokeOpacity={0.5} strokeWidth={2} fill="none"><path d="M60,40 V58" /><path d="M86,74 H118" /><path d="M212,74 H240" /><path d="M270,42 V58" /></g>
            {nodes.map(([x, y, l], i) => { const on = hit[d].includes(i); return <g key={l}><rect x={x - (i === 2 ? 46 : 32)} y={y - 14} width={i === 2 ? 92 : 64} height={28} rx={9} fill={on ? RED : 'hsl(var(--muted))'} fillOpacity={on ? 0.9 : 1} stroke="currentColor" strokeOpacity={0.35} /><text x={x} y={y + 4} fontSize={11} textAnchor="middle" fill={on ? '#fff' : 'currentColor'} fontWeight={on ? 700 : 400}>{l}</text>{on && <path d={`M${x - 8},${y + 18} l16,0`} stroke={RED} strokeWidth={4} />}</g>; })}
          </svg>
          <div className="mt-2 space-y-2">
            {d === 'warfarin' && <><Slider label="Weight" value={kg} min={40} max={140} unit=" kg" onChange={setKg} /><Slider label="INR" value={inr} min={1.2} max={9} step={0.1} onChange={setInr} /></>}
            {(d === 'xa' || d === 'enoxaparin') && <Slider label="Hours since the last dose" value={hours} min={0} max={72} unit=" h" onChange={setHours} />}
            {d === 'heparin' && <Slider label="Heparin given in the last 2 to 3 hours" value={units} min={500} max={10000} step={250} unit=" units" onChange={setUnits} />}
            {d === 'enoxaparin' && <Slider label="Enoxaparin dose" value={mg} min={20} max={150} step={10} unit=" mg" onChange={setMg} />}
          </div>
        </div>
        <Verdict tone={o.ok ? 'info' : 'warn'} title={o.dose}><p>{o.how}</p><p className="mt-2 text-xs"><b>{o.tag}.</b> {o.src}.</p></Verdict>
      </div>
      <Note>Reverse when the bleeding threatens life, sits in a closed space such as the skull, or needs surgery. Concentrates can cause clots: 4-factor concentrate carries a boxed warning. Doses for children are not on these labels; call hematology.</Note>
    </Frame>
  );
}

/* ───────────── chest-injury ───────────── */
type ChestDx = 'tension' | 'hemothorax' | 'tamponade' | 'contusion' | 'aorta' | 'simple';
const CHEST: Record<ChestDx, { name: string; act: string; why: string }> = {
  tension: { name: 'Tension pneumothorax', act: 'Finger thoracostomy now, then a tube', why: 'Shock, a silent side and a high, drum-like note. In real life you act before this film exists.' },
  hemothorax: { name: 'Massive hemothorax', act: 'Chest tube, blood, surgeon to the bedside', why: 'Silent and dull. Over 1,500 mL at once, or over 200 mL an hour for 2 to 4 hours with instability: thoracotomy.' },
  tamponade: { name: 'Cardiac tamponade', act: 'Operating room: open the pericardium', why: 'Dark rim around the heart, small pulse pressure, equal breath sounds. A needle is only a bridge.' },
  contusion: { name: 'Rib fractures with lung contusion', act: 'Oxygen, regional pain block, admit', why: 'The bruised lung lowers oxygen and worsens over a day. No strapping, careful fluids.' },
  aorta: { name: 'Possible aortic tear', act: 'Control pressure and pulse, contrast CT', why: 'Rapid deceleration and a wide mediastinum. The film is a hint; CT decides. Repair is by stent graft, often delayed.' },
  simple: { name: 'Simple pneumothorax', act: 'Small tube or watch, repeat the film', why: 'Air without shock. It can turn into tension once the patient is ventilated.' },
};
const DXS = Object.keys(CHEST) as ChestDx[];
function makeChest(seed: number) {
  const r = stream(seed * 13 + 5); const dx = pickFrom(r, DXS); const side = pickFrom(r, ['left', 'right'] as const); const child = r() < 0.35 && dx !== 'aorta'; const other = side === 'left' ? 'right' : 'left'; const j = (a: number, z: number) => between(r, a, z);
  const b = child ? { hr: 20, sbp: -12, rr: 6 } : { hr: 0, sbp: 0, rr: 0 };
  const v = { tension: { hr: j(128, 142), sbp: j(68, 82), pp: 24, spo2: j(76, 85), rr: j(34, 42) }, hemothorax: { hr: j(124, 138), sbp: j(74, 88), pp: 26, spo2: j(88, 93), rr: j(28, 36) }, tamponade: { hr: j(120, 136), sbp: j(78, 92), pp: 16, spo2: j(94, 98), rr: j(24, 30) }, contusion: { hr: j(98, 112), sbp: j(122, 138), pp: 48, spo2: j(85, 90), rr: j(26, 32) }, aorta: { hr: j(98, 114), sbp: j(142, 168), pp: 62, spo2: j(95, 98), rr: j(18, 24) }, simple: { hr: j(88, 102), sbp: j(118, 134), pp: 46, spo2: j(93, 96), rr: j(20, 25) } }[dx];
  const age = child ? pickFrom(r, [6, 8, 11]) : pickFrom(r, [19, 27, 38, 54, 68]);
  const mech = { tension: 'kicked in the chest', hemothorax: `stabbed below the ${side} armpit`, tamponade: 'stabbed beside the sternum', contusion: 'hit by a car', aorta: 'stopped by a steering wheel at highway speed', simple: 'fell onto a railing' }[dx];
  const exam = { tension: `${side} side silent and drum-like, ${other} side clear`, hemothorax: `${side} side silent and dull, ${other} side clear`, tamponade: 'both sides clear, neck veins full, heart sounds far away', contusion: `crackles and crunching ribs on the ${side}, air on both sides`, aorta: 'both sides clear, pressure higher in the right arm than in the left', simple: `a little less air on the ${side}, no shock` }[dx];
  const s = v.sbp + b.sbp; return { dx, side, child, age, mech, exam, size: 0.55 + r() * 0.4, v: { hr: v.hr + b.hr, sbp: s, dbp: s - Math.round(v.pp * (child ? 0.8 : 1)), spo2: v.spo2, rr: v.rr + b.rr } };
}
function HeartWindow({ rim }: { rim: number }) {
  return (
    <Sector probe="curved" depthCm={16} title="Generated subxiphoid heart window" background="mid" overlay={<text x={150} y={236} fontSize={10} fill="#e8edf2" textAnchor="middle">{rim > 0 ? 'dark rim = fluid; right side dents' : 'no rim'}</text>}>
      <Echo d="M20,30 C90,20 210,20 290,60 L280,96 C200,70 100,66 20,100Z" level="mid" edge="bright" />
      {rim > 0 && <Echo d={`M${70 - rim},150 C${70 - rim},${90 - rim} ${236 + rim},${84 - rim} ${240 + rim},150 C${240 + rim},${212 + rim} ${72 - rim},${214 + rim} ${70 - rim},150Z`} level="anechoic" edge="bright" />}
      <Echo d="M72,150 C74,94 232,90 236,150 C236,206 76,208 72,150Z" level="dark" edge="bright" />
      <Echo d={rim > 0 ? 'M92,132 C120,120 150,136 170,118 C190,112 210,124 212,134 C180,146 120,146 92,132Z' : 'M92,132 C110,104 196,102 212,134 C180,146 120,146 92,132Z'} level="anechoic" />
      <Echo d="M96,162 C120,152 190,150 214,160 C206,192 116,194 96,162Z" level="anechoic" />
      <EchoLine d="M88,147 C130,152 180,150 222,146" w={3} />
    </Sector>
  );
}
function ChestInjury() {
  const g = useGame(2); const c = useMemo(() => makeChest(g.seed), [g.seed]); const [first, setFirst] = useState<string | null>(null); const d = CHEST[c.dx]; const show = g.guess !== null;
  const acts = useMemo(() => { const r = stream(g.seed + 77); const o = DXS.filter((x) => x !== c.dx).sort(() => r() - 0.5).slice(0, 3); const l = [...o, c.dx]; const k = Math.floor(r() * 4); return [...l.slice(k), ...l.slice(0, k)]; }, [g.seed, c.dx]);
  const film = { tension: 'tension', hemothorax: 'effusion', tamponade: 'normal', contusion: 'rib-fractures', aorta: 'wide-mediastinum', simple: 'pneumothorax' }[c.dx] as 'tension' | 'effusion' | 'normal' | 'rib-fractures' | 'wide-mediastinum' | 'pneumothorax';
  const picture = c.dx === 'tension' && !show ? null : c.dx === 'tamponade' ? <HeartWindow rim={10 + c.size * 8} /> : <ChestFilm finding={film} side={c.side} size={c.dx === 'simple' ? 0.35 : c.size} child={c.child} title="Generated chest film" />;
  return (
    <Frame id="chest-injury" title="Name the chest injury, then act" sub="New patient each time: monitor, hands, picture. Two decisions." src={['tm-tension', 'tm-hemothorax', 'tm-aorta', 'tm-ribs', 'tm-fast']}>
      <p className="mb-2 rounded-xl bg-muted/60 p-2.5 text-sm"><b>{c.age} years old, {c.mech}.</b> Chest exam: {c.exam}.</p>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="min-w-0"><Monitor v={c.v} alarm={{ hr: c.v.hr > (c.child ? 140 : 120), bp: c.v.sbp < sbpLimit(c.age), spo2: c.v.spo2 < 90, rr: c.v.rr > 29 }} />
          <div className="mt-2 text-sm font-medium">1. What is it?</div>
          <div className="mt-1 flex flex-wrap gap-1.5">{DXS.map((x) => <Pick key={x} disabled={show} tone={!show ? undefined : x === c.dx ? 'ok' : g.guess === x ? 'bad' : undefined} onClick={() => g.answer(x, x === c.dx)}>{CHEST[x].name}</Pick>)}</div>
          {show && <><div className="mt-3 text-sm font-medium">2. First act?</div><div className="mt-1 grid gap-1.5">{acts.map((x) => <Pick key={x} disabled={first !== null} tone={first === null ? undefined : x === c.dx ? 'ok' : first === x ? 'bad' : undefined} onClick={() => setFirst(x)}>{CHEST[x].act}</Pick>)}</div></>}
        </div>
        <div className="min-w-0">{picture ?? <div className="flex h-56 items-center justify-center rounded-xl border-2 border-dashed p-4 text-center text-sm text-muted-foreground">No picture yet: the film plate is on its way. Can you wait for it?</div>}</div>
      </div>
      {show && <div className="mt-3"><Verdict tone={g.guess === c.dx ? 'ok' : 'warn'} title={d.name}>{d.why}{first !== null && <span className="block pt-1"><b>First act:</b> {d.act}.</span>}</Verdict></div>}
      <div className="mt-2 flex items-center justify-between"><Score right={g.right} total={g.total} /><Button disabled={!show} onClick={() => { g.next(); setFirst(null); }}>Next patient</Button></div>
    </Frame>
  );
}

/* ───────────── dots ───────────── */
function Dots({ hot, label, hue = RED }: { hot: number; label: string; hue?: string }) {
  const n = Math.round(clamp(hot, 0, 1000));
  return (
    <svg viewBox="0 0 330 136" className="h-auto w-full" role="img" aria-label={label}><title>{label}</title>
      {Array.from({ length: 1000 }, (_, i) => { const x = i % 50, y = Math.floor(i / 50); const k = (i * 379) % 1000; const on = k < n; return on ? <rect key={i} x={4.4 + x * 6.45} y={2.4 + y * 6.7} width={5.6} height={5.6} fill={hue} stroke="currentColor" strokeWidth={0.6} /> : <circle key={i} cx={7.2 + x * 6.45} cy={5.2 + y * 6.7} r={1.9} fill="currentColor" opacity={0.28} />; })}
    </svg>
  );
}
/* ───────────── belly-rule ───────────── */
const BELLY: { id: string; label: string; region: string }[] = [
  { id: 'wall', label: 'Belt sign or belly wall mark', region: 'abdomen' }, { id: 'gcs', label: 'GCS 13 or less', region: 'scalp' }, { id: 'tender', label: 'Belly tenderness', region: 'abdomen' }, { id: 'thorax', label: 'Chest wall injury', region: 'chest' },
  { id: 'pain', label: 'Belly pain', region: 'abdomen' }, { id: 'breath', label: 'Decreased breath sounds', region: 'chest' }, { id: 'vomit', label: 'Vomiting', region: 'chin' },
];
function BellyRule() {
  const [on, setOn] = useState<string[]>(['wall']); const pos = on.length > 0; const risk = bellyRisk(pos); const marks: Record<string, number> = {}; BELLY.forEach((b) => { if (on.includes(b.id)) marks[b.region] = Math.min(1, (marks[b.region] ?? 0.3) + 0.35); });
  return (
    <Frame id="belly-rule" title="Does this child need a belly CT?" sub="Seven questions, no blood test, no ultrasound. Tap what you find." src={['tm-pecabd', 'tm-pecval', 'tm-seatbelt', 'tm-fast']}>
      <Presets onPick={setOn} items={[{ l: 'Fell off a swing, fine', v: [] as string[] }, { l: 'Belt mark only', v: ['wall'] }, { l: 'Handlebar, pain, vomiting', v: ['wall', 'tender', 'pain', 'vomit'] }]} />
      <div className="grid gap-3 md:grid-cols-[1fr_1.4fr]">
        <BodyMap title="Findings on the child" age="child" views={['front']} marks={marks} className="max-w-[170px]" />
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap gap-1.5">{BELLY.map((b) => <Pick key={b.id} on={on.includes(b.id)} onClick={() => setOn(on.includes(b.id) ? on.filter((x) => x !== b.id) : [...on, b.id])}>{b.label}</Pick>)}</div>
          <Dots hot={risk * 1000} label={`Of 1,000 such children about ${Math.round(risk * 1000)} need acute treatment for a belly injury`} />
          <p className="text-xs text-muted-foreground">Each mark is one of 1,000 children like this one. Red squares: need surgery, embolization, blood, or 2 nights of IV fluid for a bowel or pancreas injury.</p>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={pos ? 'warn' : 'ok'} title={pos ? `Not very low risk: about ${(risk * 100).toFixed(1)}% on average` : 'Very low risk: about 0.1%, no CT'}>
        {pos ? <>Most of these children still have no serious injury (specificity 42.5%). Options: observe and re-examine, liver enzymes, urine and hemoglobin, then CT if signs grow or stay. {on.includes('wall') && 'With a belt sign and no pain at all, 5.7% still had an injury. '}{on.length >= 3 && 'Several items together push toward CT.'}</> : <>In 2013 the rule missed 6 of 203 injuries that needed treatment (sensitivity 97%). In the 2024 validation it missed none of 145. It does not apply to penetrating wounds, pregnancy or suspected abuse.</>}
      </Verdict></div>
      <Note>The average for one or more items is 197 of 7,010 children, worked out from the 2013 abstract. It does not tell one item from five.</Note>
    </Frame>
  );
}

/* ───────────── pelvis-ring ───────────── */
type Force = 'ap' | 'lc' | 'vs';
function PelvisRing() {
  const [f, setF] = useState<Force>('ap'); const [k, setK] = useState(60); const [y, setY] = useState(20); const [bind, setBind] = useState(false);
  const good = clamp(1 - Math.abs(y - 78) / 26, 0, 1); const q = k / 100; const close = bind ? (f === 'ap' ? good * 0.85 - (y < 40 ? 0.12 : 0) : 0) : 0; const open = f === 'ap' ? clamp(q * (1 - close), 0, 1.15) : 0; const gap = open * 6;
  const room = f === 'ap' ? pelvicRoom(gap) : f === 'vs' ? pelvicRoom(q * 2.4) : 0; const ang = open * 17; const lift = f === 'vs' ? q * 26 : 0; const fold = f === 'lc' ? q * 13 : 0; const by = 66 + y * 1.05;
  const cls = f === 'ap' ? (q < 0.34 ? 'APC I: front ligaments stretched, stable' : q < 0.75 ? 'APC II: open book, unstable in rotation' : 'APC III: front and back torn') : f === 'lc' ? (q < 0.4 ? 'LC I: rami folded, usually stable' : q < 0.75 ? 'LC II: crescent fracture of the iliac wing' : 'LC III: windswept, other side opened') : 'Vertical shear: one half driven up, unstable every way';
  const half = (m: 1 | -1) => {
    const rot = f === 'ap' ? -ang : f === 'lc' ? (m === -1 ? fold : k >= 75 ? -7 : 0) : 0; const up = f === 'vs' && m === -1 ? -lift : 0;
    return (
      <g transform={`translate(165 0) scale(${m} 1) translate(0 ${up}) rotate(${rot} 24 62)`}>
        <path d="M22,56 C40,30 84,26 104,52 C112,66 98,84 88,98 C80,108 74,112 66,114 C52,112 34,104 28,92Z" fill="hsl(38 34% 76%)" stroke="hsl(30 26% 38%)" strokeWidth={2} />
        <path d="M66,112 C74,122 74,134 64,142 L16,146 C6,146 4,136 12,132 L50,126 C56,122 58,116 60,112Z" fill="hsl(38 34% 76%)" stroke="hsl(30 26% 38%)" strokeWidth={2} />
        <path d="M58,142 C56,160 40,166 26,158 L14,148 L22,146 C32,152 42,150 46,142Z" fill="hsl(38 34% 72%)" stroke="hsl(30 26% 38%)" strokeWidth={2} />
        <circle cx={80} cy={122} r={13} fill="hsl(38 30% 82%)" stroke="hsl(30 26% 38%)" strokeWidth={2} /><path d="M88,112 L112,124 C120,132 118,144 112,150 L108,196 L90,196 L92,152 L78,134Z" fill="hsl(38 30% 82%)" stroke="hsl(30 26% 38%)" strokeWidth={2} />
      </g>
    );
  };
  return (
    <Frame id="pelvis-ring" title="How the ring breaks, and where the binder goes" sub="A ring breaks in two places. The direction of the force decides how much room there is to bleed into." src={['tm-pelvis', 'tm-aua']}>
      <Segmented value={f} onChange={setF} options={[{ v: 'ap', l: 'Front to back' }, { v: 'lc', l: 'From the side' }, { v: 'vs', l: 'Vertical (fall)' }]} />
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <svg viewBox="0 0 330 206" className="h-auto w-full rounded-xl bg-muted/40" role="img" aria-label="Pelvis from the front"><title>{`Pelvis, ${cls}`}</title>
          <ellipse cx={165} cy={112} rx={30 + room * 0.34} ry={30 + room * 0.12} fill={RED} opacity={clamp(0.1 + q * 0.4, 0, 0.55)} />
          <path d="M143,46 L187,46 L183,84 C178,102 152,102 147,84Z" fill="hsl(38 30% 70%)" stroke="hsl(30 26% 38%)" strokeWidth={2} />{[58, 68, 78].map((v) => <g key={v} fill="hsl(30 26% 38%)"><circle cx={156} cy={v} r={2} /><circle cx={174} cy={v} r={2} /></g>)}
          {half(-1)}{half(1)}
          {bind && <g><rect x={40} y={by - 13} width={250} height={26} rx={8} fill={good > 0.5 ? GREEN : AMBER} opacity={0.5} stroke="currentColor" /><text x={165} y={by + 4} fontSize={11} textAnchor="middle" fontWeight={700} fill="currentColor">binder</text></g>}
          <path d={f === 'ap' ? 'M165,204 V184 M158,190 L165,182 L172,190' : f === 'lc' ? 'M8,96 H34 M27,89 L35,96 L27,103' : 'M70,204 V178 M63,186 L70,177 L77,186'} stroke={BLUE} strokeWidth={4} fill="none" />
        </svg>
        <div className="min-w-0 space-y-2">
          <Slider label="Force" value={k} min={0} max={100} unit="%" onChange={setK} />
          <Toggle label="Binder on" on={bind} onChange={setBind} />
          {bind && <Slider label="Binder height (0 = iliac crest, 100 = mid thigh)" value={y} min={0} max={100} onChange={setY} hint={good > 0.6 ? 'Over the greater trochanters' : y < 50 ? 'Too high: over the iliac crests' : 'Too low'} />}
          <div className="grid grid-cols-2 gap-2"><Stat label="Gap at the front" value={`${gap.toFixed(1)} cm`} tone={gap > 2.5 ? RED : undefined} /><Stat label="Room to bleed into" value={`+${Math.round(room)}%`} tone={room > 20 ? RED : undefined} /></div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={f === 'ap' && bind && good > 0.6 ? 'ok' : q > 0.5 ? 'stop' : 'info'} title={cls}>{f === 'ap' ? (bind ? (good > 0.6 ? 'Right height. The two halves close like a book, clots can hold. Off within 24 to 48 hours; check the skin.' : 'Wrong height. Over the crests the binder pushes the wings in at the top and does not close the front.') : 'An open book: the veins at the back tear, and about 80% of the bleeding is venous. Put a binder on.') : f === 'lc' ? 'The ring is folded inward, so there is less room but the bladder and arteries can be pierced by bone. A binder adds little; do not overtighten.' : 'One leg looks shorter. A binder may help hold the ring; traction and the operating room follow. Look for lumbar spine and heel fractures from the same fall.'}</Verdict></div>
      <Note>Blood at the urethral meatus: urethrogram before a catheter. Pelvic fracture with gross hematuria: retrograde cystogram. Room is worked out from a simple cylinder. Two feet turned out, a swollen perineum or unequal legs are clues; do not rock the pelvis.</Note>
    </Frame>
  );
}

/* ───────────── pecarn-head ───────────── */
const HEAD_ITEMS: Record<HeadAge, { hi: { id: string; l: string; region: string }[]; mid: { id: string; l: string; region: string }[] }> = {
  under2: { hi: [{ id: 'ams', l: 'GCS 14, sleepy, agitated or slow to answer', region: 'forehead' }, { id: 'fx', l: 'Palpable skull fracture', region: 'scalp' }], mid: [{ id: 'hem', l: 'Scalp swelling, not frontal', region: 'scalpB' }, { id: 'loc', l: 'Unconscious 5 seconds or more', region: 'forehead' }, { id: 'mech', l: 'Severe mechanism (fall over 3 feet)', region: 'chest' }, { id: 'act', l: 'Not acting normally, says the parent', region: 'midface' }] },
  over2: { hi: [{ id: 'ams', l: 'GCS 14, sleepy, agitated or slow to answer', region: 'forehead' }, { id: 'bas', l: 'Sign of a basal skull fracture', region: 'midface' }], mid: [{ id: 'loc', l: 'Any loss of consciousness', region: 'forehead' }, { id: 'vom', l: 'Vomiting', region: 'chin' }, { id: 'mech', l: 'Severe mechanism (fall over 5 feet)', region: 'chest' }, { id: 'ache', l: 'Severe headache', region: 'forehead' }] },
};
function PecarnHead() {
  const [age, setAge] = useState<HeadAge>('under2'); const [on, setOn] = useState<string[]>(['mech']); const [hrs, setHrs] = useState(2); const [trend, setTrend] = useState<'better' | 'same' | 'worse'>('better');
  const I = HEAD_ITEMS[age]; const hi = I.hi.filter((x) => on.includes(x.id)), mid = I.mid.filter((x) => on.includes(x.id)); const r = pecarnHead(age, hi.length, mid.length); const marks: Record<string, number> = {}; [...hi, ...mid].forEach((x) => { marks[x.region] = 0.9; });
  const tap = (id: string) => setOn(on.includes(id) ? on.filter((x) => x !== id) : [...on, id]); const saved = r.risk * 10; const tumors = 1000 / EXTRA_TUMOR_PER;
  const plan = r.tier === 'high' ? { t: 'stop' as const, l: 'CT now', b: 'About 1 in 23 of these children has an important brain injury.' } : r.tier === 'low' ? { t: 'ok' as const, l: 'No CT, no watch period: home with advice', b: age === 'under2' ? 'No important injury in 1,176 such children (2009) and none in 2,940 (2024).' : '2 important injuries in 3,800 such children (2009), 2 in 6,017 (2024); none of the four needed surgery.' }
    : trend === 'worse' ? { t: 'stop' as const, l: 'Getting worse: CT now', b: 'New vomiting, more headache or sleepiness ends the watch.' } : hrs >= 4 && trend === 'better' ? { t: 'ok' as const, l: 'Watched long enough and better: home', b: 'Alert, drinking, normal exam, a safe adult at home.' } : mid.length > 1 ? { t: 'warn' as const, l: 'Several items: lean to CT, or watch closely', b: 'Talk it through with the parents. Age under 3 months also leans to CT.' } : { t: 'warn' as const, l: `Watch until 4 to 6 hours from the injury (now ${hrs})`, b: on.includes('vom') ? 'Vomiting alone carried a risk of about 0.2%.' : 'One item alone. Watching cut CT use without more missed injuries.' };
  return (
    <Frame id="pecarn-head" title="Scan, watch or send home" sub="PECARN head rule for GCS 14 to 15 within 24 hours, drawn as 1,000 children like this one" src={['tm-pechead', 'tm-pecval', 'tm-pecrisk', 'tm-observe', 'tm-ctcancer']}>
      <Segmented value={age} onChange={(a) => { setAge(a); setOn(a === 'under2' ? ['mech'] : ['vom']); }} options={[{ v: 'under2', l: 'Under 2 years' }, { v: 'over2', l: '2 to 17 years' }]} />
      <div className="mt-3 grid gap-3 md:grid-cols-[0.9fr_1.4fr]">
        <div className="min-w-0"><BodyMap title="Findings" age={age === 'under2' ? 'infant' : 'child'} marks={marks} className="max-w-[230px]" /></div>
        <div className="min-w-0 space-y-2">
          <div className="text-xs font-semibold" style={{ color: RED }}>Items that mean CT</div><div className="flex flex-wrap gap-1.5">{I.hi.map((x) => <Pick key={x.id} on={on.includes(x.id)} onClick={() => tap(x.id)}>{x.l}</Pick>)}</div>
          <div className="text-xs font-semibold" style={{ color: AMBER }}>Items that mean watch or CT</div><div className="flex flex-wrap gap-1.5">{I.mid.map((x) => <Pick key={x.id} on={on.includes(x.id)} onClick={() => tap(x.id)}>{x.l}</Pick>)}</div>
          {r.tier === 'mid' && <><Slider label="Hours since the injury" value={hrs} min={0} max={8} unit=" h" onChange={setHrs} /><Segmented value={trend} onChange={setTrend} label="Symptoms while you watch" options={[{ v: 'better', l: 'Fading' }, { v: 'same', l: 'Same' }, { v: 'worse', l: 'Worse' }]} /></>}
        </div>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0"><Dots hot={saved} label={`About ${round(saved, 1)} of 1,000 have an important brain injury`} /></div>
        <div className="min-w-0 space-y-2">
          <div className="grid grid-cols-2 gap-2"><Stat label="Important injuries per 1,000" value={r.tier === 'low' && age === 'under2' ? '0 seen' : round(saved, 1)} tone={RED} /><Stat label="Extra brain tumors if all 1,000 get a CT" value={`about ${round(tumors, 1)}`} tone={VIOLET} /></div>
          <p className="text-xs text-muted-foreground">The tumor figure is by age 21, one extra per 1,266 head CTs in 3.7 million children. Among children with no item, the scan can do as much harm as it finds.</p>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={plan.t} title={plan.l}>{plan.b}{r.tier === 'high' && ' A normal scan and a normal exam usually allow discharge.'}</Verdict></div>
      <Note>Important injury: death, brain surgery, a breathing tube for over 24 hours, or 2 nights in hospital with a positive CT. The rule is not for suspected abuse, bleeding disorders, or GCS 13 and below.</Note>
    </Frame>
  );
}

/* ───────────── ct-bleeds ───────────── */
const BLEEDS: Record<Exclude<Bleed, 'infarct' | 'ivh'>, { name: string; shape: string; vessel: string; next: string }> = {
  none: { name: 'No bleed', shape: 'Grooves, ventricles and midline look normal.', vessel: 'None.', next: 'A normal CT does not exclude concussion. If exam and scan are normal, home with advice.' },
  epidural: { name: 'Epidural hematoma', shape: 'Lens shape, sharp edge, held back by the sutures.', vessel: 'Often the middle meningeal artery under a temporal fracture.', next: 'Surgery is a matter of minutes to hours. Call the neurosurgeon before the patient leaves the scanner.' },
  subdural: { name: 'Subdural hematoma', shape: 'Crescent along the whole side, crosses sutures, not the midline.', vessel: 'Bridging veins. Older or anticoagulated adults, and infants.', next: 'Reverse anticoagulants, call neurosurgery. In an infant without a clear story: child protection team.' },
  sah: { name: 'Traumatic subarachnoid blood', shape: 'Thin white lines in the fissures and around the brainstem.', vessel: 'Small surface vessels. If the bleed came before the fall, think of an aneurysm.', next: 'Admit or observe. CT angiography when blood fills the basal cisterns or the story starts with a headache.' },
  iph: { name: 'Contusion or clot in the brain', shape: 'White patch inside the brain with a dark rim of swelling.', vessel: 'Small vessels where the brain hits the skull. Grows over the first day.', next: 'Repeat CT with any change. Protect pressure and oxygen.' },
};
type BleedId = keyof typeof BLEEDS;
const BIDS = Object.keys(BLEEDS) as BleedId[];
function CtBleeds() {
  const g = useGame(2); const [mode, setMode] = useState<'guess' | 'build'>('guess'); const [b, setB] = useState<BleedId>('epidural'); const [size, setSize] = useState(60); const [shift, setShift] = useState(6); const [age, setAge] = useState<'acute' | 'subacute' | 'chronic'>('acute');
  const q = useMemo(() => { const r = stream(g.seed * 17 + 9); const dx = pickFrom(r, BIDS); const s = 0.3 + r() * 0.65; const mass = dx === 'epidural' || dx === 'subdural' || dx === 'iph'; const old = r() < 0.55; const kid = r() < 0.4 && !old; return { dx, size: s, side: pickFrom(r, ['left', 'right'] as const), shift: mass ? Math.round(s * 11) : 0, atrophy: old && !kid ? 0.6 : 0, who: kid ? pickFrom(r, ['a 9-year-old', 'a 14-year-old']) : old ? pickFrom(r, ['a 77-year-old', 'an 82-year-old']) : pickFrom(r, ['a 24-year-old', 'a 45-year-old']) }; }, [g.seed]);
  const show = mode === 'build' || g.guess !== null; const cur = mode === 'build' ? b : q.dx; const mm = mode === 'build' ? (['epidural', 'subdural', 'iph'].includes(b) ? shift : 0) : q.shift; const B = BLEEDS[cur];
  return (
    <Frame id="ct-bleeds" title="Read the head CT" sub="Shape names the bleed. Shift names the hurry." src={['tm-acstbi', 'tm-btf', 'tm-big']}>
      <Segmented value={mode} onChange={setMode} options={[{ v: 'guess', l: 'New scans: name it' }, { v: 'build', l: 'Build a bleed' }]} />
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0"><HeadCt bleed={cur} side={mode === 'build' ? 'left' : q.side} size={mode === 'build' ? size / 100 : q.size} shift={mm} age={mode === 'build' ? age : 'acute'} atrophy={mode === 'build' ? 0 : q.atrophy} title={show ? `Generated head CT: ${B.name}` : 'Generated head CT, not yet named'}>{show && mm > 0 && <path d="M120,18 V252" stroke="hsl(50 95% 60%)" strokeWidth={1.2} strokeDasharray="4 4" />}</HeadCt></div>
        <div className="min-w-0 space-y-2">
          {mode === 'guess' ? <><p className="rounded-xl bg-muted/60 p-2.5 text-sm">Head CT of {q.who} after a fall. What do you see?</p><div className="grid gap-1.5">{BIDS.map((x) => <Pick key={x} disabled={g.guess !== null} tone={g.guess === null ? undefined : x === q.dx ? 'ok' : g.guess === x ? 'bad' : undefined} onClick={() => g.answer(x, x === q.dx)}>{BLEEDS[x].name}</Pick>)}</div></>
            : <><div className="flex flex-wrap gap-1.5">{BIDS.map((x) => <Pick key={x} on={b === x} onClick={() => setB(x)}>{BLEEDS[x].name}</Pick>)}</div>{b !== 'none' && <Slider label="Size" value={size} min={10} max={100} unit="%" onChange={setSize} />}{['epidural', 'subdural', 'iph'].includes(b) && <><Slider label="Midline shift" value={shift} min={0} max={16} unit=" mm" onChange={setShift} /><Segmented label="Age of the blood" value={age} onChange={setAge} options={[{ v: 'acute', l: 'Hours' }, { v: 'subacute', l: '1 to 3 weeks' }, { v: 'chronic', l: 'Over 3 weeks' }]} /></>}</>}
          {show && <Verdict tone={cur === 'none' ? 'ok' : mm >= 5 ? 'stop' : 'warn'} title={`${B.name}${mm > 0 ? `, shift ${mm} mm` : ''}`}><p>{B.shape}</p><p><b>Vessel:</b> {B.vessel}</p><p><b>Next:</b> {B.next}</p>{mm >= 5 && <p>A shift of 5 mm or more is a common trigger for surgery.</p>}</Verdict>}
          {mode === 'guess' && <div className="flex items-center justify-between"><Score right={g.right} total={g.total} /><Button disabled={g.guess === null} onClick={g.next}>Next scan</Button></div>}
        </div>
      </div>
      <Note>Drawn at the level of the ventricles, seen from the feet: the patient’s right is on your left.</Note>
    </Frame>
  );
}

/* ───────────── icp-lab ───────────── */
function IcpLab() {
  const [vol, setVol] = useState(84); const [m, setM] = useState(90); const [up, setUp] = useState(false); const [osm, setOsm] = useState(false); const [vent, setVent] = useState(false); const [who, setWho] = useState<'adult' | 'child'>('adult'); const [kg, setKg] = useState(70);
  const spare = 55; const eff = Math.max(0, vol - (up ? 6 : 0) - (osm ? 14 : 0) - (vent ? 10 : 0)); const icp = icpAt(eff, spare); const p = cpp(m, icp); const lim = who === 'adult' ? 22 : 20; const lo = who === 'adult' ? 60 : 50; const herni = icp > 40; const o = osmotic(kg);
  const csf = clamp(1 - eff / spare, 0.06, 1); const pupil = clamp(4 + (icp - 25) * 0.22, 4, 11);
  const pts: [number, number][] = Array.from({ length: 56 }, (_, i) => [i * 2, icpAt(i * 2, spare)]);
  return (
    <Frame id="icp-lab" title="A box that cannot grow" sub="Add a clot. Fluid leaves first, then the pressure shoots up and the blood flow stops." src={['tm-acstbi', 'tm-prehosp', 'tm-btf']}>
      <Presets onPick={(v) => { setVol(v[0]); setM(v[1]); setUp(false); setOsm(false); setVent(false); }} items={[{ l: 'Small clot', v: [30, 90] }, { l: 'Growing epidural', v: [96, 105] }, { l: 'Clot and blood loss', v: [70, 58] }]} />
      <div className="grid gap-3 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <svg viewBox="0 0 330 158" className="h-auto w-full" role="img" aria-label="Skull box with brain, blood, fluid and clot"><title>{`ICP ${Math.round(icp)}, CPP ${Math.round(p)}`}</title>
            <path d="M20,84 C20,20 190,20 190,84 C190,110 176,122 160,124 L118,126 L116,152 L94,152 L92,126 L50,124 C34,122 20,110 20,84Z" fill="hsl(212 60% 60%)" fillOpacity={0.18 + csf * 0.35} stroke="currentColor" strokeWidth={4} />
            <path d={`M${28 + 10 * csf},84 C${28 + 10 * csf},${30 + 8 * csf} ${182 - 10 * csf},${30 + 8 * csf} ${182 - 10 * csf},84 C${182 - 10 * csf},108 166,${118 - csf * 2} 150,${118 - csf * 3} L112,118 L110,${herni ? 146 : 134} L100,${herni ? 146 : 134} L98,118 L60,${118 - csf * 3} C44,${118 - csf * 2} ${28 + 10 * csf},108 ${28 + 10 * csf},84Z`} fill="hsl(12 30% 72%)" stroke="hsl(12 30% 42%)" />
            <path d={`M${96 - 5 * csf},72 q9,${10 + 8 * csf} 18,0 q-9,${-6 - 6 * csf} -18,0Z`} fill="hsl(212 60% 60%)" opacity={0.3 + 0.7 * csf} />
            {vol > 3 && <ellipse cx={170 - vol * 0.2} cy={78} rx={4 + vol * 0.21} ry={9 + vol * 0.2} fill={RED} />}
            {[[238, clamp(4 + (icp - 55) * 0.2, 4, 11)], [288, pupil]].map(([x, r], i) => <g key={i}><ellipse cx={x} cy={50} rx={21} ry={15} fill="#fff" stroke="currentColor" /><circle cx={x} cy={50} r={13} fill="hsl(28 45% 38%)" /><circle cx={x} cy={50} r={r} fill="#08090b" /></g>)}
            <text x={263} y={84} fontSize={10.5} textAnchor="middle" fill="currentColor">{icp > 55 ? 'both pupils wide' : icp > 32 ? 'pupil wide on clot side' : 'pupils equal'}</text><text x={263} y={108} fontSize={11} textAnchor="middle" fill={herni ? RED : 'currentColor'} fontWeight={700}>{herni ? 'herniation' : icp > lim ? 'pressure too high' : 'compensated'}</text>
          </svg>
          <Slider label="Volume of the clot" value={vol} min={0} max={110} unit=" mL" accent={RED} onChange={setVol} /><Slider label="Mean arterial pressure" value={m} min={40} max={130} unit=" mmHg" onChange={setM} />
          <div className="grid gap-1.5 sm:grid-cols-3"><Toggle label="Head up 30°" on={up} onChange={setUp} /><Toggle label="Osmotic drug" on={osm} onChange={setOsm} /><Toggle label="EtCO2 30 to 35" on={vent} onChange={setVent} /></div>
        </div>
        <div className="min-w-0 space-y-2">
          <Plot x={[0, 110]} y={[0, 100]} w={340} h={180} xLabel="Extra volume in the skull (mL)" yLabel="ICP (mmHg)" xTicks={[0, 25, 55, 80, 110]} yTicks={[0, 22, 50, 100]} title="Intracranial pressure against volume">{(sx, sy) => <><path d={pathOf(pts, sx, sy)} fill="none" stroke={VIOLET} strokeWidth={2.5} /><line x1={sx(0)} x2={sx(110)} y1={sy(lim)} y2={sy(lim)} stroke={RED} strokeDasharray="4 3" /><circle cx={sx(vol)} cy={sy(icpAt(vol, spare))} r={4} fill="none" stroke="currentColor" /><circle cx={sx(eff)} cy={sy(icp)} r={5.5} fill={icp > lim ? RED : GREEN} stroke="currentColor" /></>}</Plot>
          <div className="grid grid-cols-3 gap-2"><Stat label="Mean pressure" value={m} /><Stat label="ICP" value={Math.round(icp)} tone={icp > lim ? RED : GREEN} /><Stat label="CPP" value={Math.round(p)} tone={p < lo ? RED : GREEN} /></div>
          <Segmented value={who} onChange={(w) => { setWho(w); setKg(w === 'adult' ? 70 : 20); }} options={[{ v: 'adult', l: 'Adult' }, { v: 'child', l: 'Child, 6 to 17 y' }]} />
          <Slider label="Weight for the dose" value={kg} min={who === 'adult' ? 40 : 15} max={who === 'adult' ? 130 : 80} unit=" kg" onChange={setKg} />
          <div className="rounded-xl bg-muted/60 p-2.5 text-sm">{who === 'child' ? <><b>3% saline {o.hts[0]} to {o.hts[1]} mL</b> over 10 to 20 minutes (2 to 5 mL/kg). </> : <><b>Mannitol {o.man[0]} to {o.man[1]} g</b> (0.25 to 1 g/kg), as 20% solution {o.manMl[0]} to {o.manMl[1]} mL. </>}{m < 65 && who === 'adult' ? 'Pressure is low: not mannitol. Use hypertonic saline and treat the blood loss.' : who === 'adult' ? 'Hypertonic saline is the alternative.' : 'Mannitol has less evidence in children.'}</div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={p < lo || herni ? 'stop' : icp > lim ? 'warn' : 'ok'} title={`CPP = ${m} - ${Math.round(icp)} = ${Math.round(p)} mmHg (target ${who === 'adult' ? '60 to 70' : 'over 50; over 40 up to 5 years'})`}>{p < lo && m < 75 ? 'The arterial pressure is the problem: stop the bleeding, give blood. Low pressure is a second injury to the brain.' : p < lo ? 'ICP takes the flow away. Head up, osmotic drug, surgery for the clot.' : icp > lim ? 'Flow is still enough, but there is no reserve: the next few mL cost far more pressure than the last.' : 'Fluid has moved out of the skull and hides the clot. The curve is about to bend at the point where that reserve is used up.'}{vent && !herni && icpAt(vol, spare) <= 40 ? ' Hyperventilation is only for signs of herniation; without them it starves the brain.' : ''}</Verdict></div>
      <Note>Curve and drug effects are a teaching model. Real reserves differ: an older, shrunken brain hides more blood, a baby’s skull can stretch.</Note>
    </Frame>
  );
}

/* ───────────── concussion-steps ───────────── */
const SCHOOL = ['Daily things at home, 5 to 15 minutes at a time', 'Homework and reading at home', 'Part of the school day, with breaks', 'Full school days'];
const SPORT = ['Walking, daily activity', 'Light, then moderate aerobic exercise (up to 55%, then 70% of maximum heart rate)', 'Sport drills alone, no risk of a head hit', 'Hard team drills without contact', 'Full contact practice', 'Game'];
function ConcussionSteps() {
  const [seed, setSeed] = useState(5); const [day, setDay] = useState(0); const [step, setStep] = useState(0); const [school, setSchool] = useState(0); const [cleared, setCleared] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [marks, setMarks] = useState({ good: 0, all: 0 });
  const base = useMemo(() => { const r = stream(seed * 31 + 7); const half = 2 + r() * 5; return Array.from({ length: 60 }, (_, d) => clamp(Math.round(7 * Math.exp(-d / half) + (r() - 0.5) * 1.2), 0, 10)); }, [seed]);
  const flare = useMemo(() => { const r = stream(seed * 97 + day * 13 + step * 5 + 1); return between(r, 0, step >= 2 && base[day] > 2 ? 4 : base[day] > 3 ? 3 : 2); }, [seed, day, step, base]);
  const sym = base[Math.min(59, day)]; const free = sym === 0; const done = step === 5;
  const right: 'up' | 'stay' | 'back' = day < 1 ? 'stay' : flare > 2 ? (step > 0 ? 'back' : 'stay') : step >= 2 && step < 5 && (!free || (step >= 3 && !cleared) || school < 3) ? 'stay' : 'up';
  const go = (c: 'up' | 'stay' | 'back') => {
    if (done || day >= 58) return; const ok = c === right; setMarks((m) => ({ good: m.good + Number(ok), all: m.all + 1 }));
    const why = right === 'up' ? 'Symptoms rose by no more than 2 points for under an hour: one step up, at least 24 hours each.' : right === 'back' ? 'More than 2 points worse: one step back, try again after a day.' : day < 1 ? 'First 24 to 48 hours: relative rest, walking allowed.' : !free ? 'Drills with risk or contact wait until symptoms are gone, also with hard exercise.' : school < 3 ? 'School first: full days before contact sport.' : 'Contact needs written medical clearance.';
    setMsg({ ok, t: why }); setDay((d) => d + 1); setSchool((s) => Math.min(3, s + (sym <= 5 && day % 2 === 1 ? 1 : 0)));
    if (c === 'up') setStep((s) => (ok ? Math.min(5, s + 1) : s)); if (c === 'back') setStep((s) => Math.max(0, s - 1));
  };
  const reset = (s: number) => { setSeed(s); setDay(0); setStep(0); setSchool(0); setCleared(false); setMsg(null); setMarks({ good: 0, all: 0 }); };
  return (
    <Frame id="concussion-steps" title="Back to school, then back to sport" sub="A 15-year-old soccer player with a concussion. Decide each day: up, stay or back." src={['tm-sport', 'tm-cdcmtbi', 'tm-exercise', 'tm-florida']}>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="min-w-0">
          <Plot x={[0, Math.max(14, day + 2)]} y={[0, 10]} w={340} h={170} xLabel="Days since the injury" yLabel="Symptoms (0 to 10)" xTicks={[0, 7, 14, 21, 28, 42, 56].filter((v) => v <= Math.max(14, day + 2))} yTicks={[0, 5, 10]} title="Symptom score by day">{(sx, sy) => <><path d={pathOf(base.slice(0, day + 1).map((v, i) => [i, v]), sx, sy)} fill="none" stroke={VIOLET} strokeWidth={2.4} />{base.slice(0, day + 1).map((v, i) => <circle key={i} cx={sx(i)} cy={sy(v)} r={2.6} fill={VIOLET} />)}{!done && <><line x1={sx(day)} x2={sx(day)} y1={sy(sym)} y2={sy(Math.min(10, sym + flare))} stroke={flare > 2 ? RED : AMBER} strokeWidth={4} /><circle cx={sx(day)} cy={sy(Math.min(10, sym + flare))} r={4} fill={flare > 2 ? RED : AMBER} /></>}</>}</Plot>
          <div className="grid grid-cols-3 gap-2"><Stat label="Day" value={day} /><Stat label="Symptoms at rest" value={sym} /><Stat label="Rise with activity" value={`+${flare}`} tone={flare > 2 ? RED : AMBER} /></div>
          <div className="mt-2"><Toggle label="Written medical clearance" on={cleared} onChange={setCleared} hint="Needed before contact. Florida law asks for it in youth sport." /></div>
        </div>
        <div className="min-w-0 space-y-2">
          <div className="text-xs font-semibold text-muted-foreground">School</div><ol className="space-y-1">{SCHOOL.map((s, i) => <li key={s} className={cn('rounded-lg border px-2 py-1 text-xs', i === school && 'border-primary bg-primary/10 font-semibold', i < school && 'opacity-60')}>{i + 1}. {s}{i < school ? ' ✓' : ''}</li>)}</ol>
          <div className="text-xs font-semibold text-muted-foreground">Sport</div><ol className="space-y-1">{SPORT.map((s, i) => <li key={s} className={cn('rounded-lg border px-2 py-1 text-xs', i === step && 'border-primary bg-primary/10 font-semibold', i < step && 'opacity-60')} style={{ marginLeft: i * 6 }}>{i + 1}. {s}{i < step ? ' ✓' : ''}</li>)}</ol>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2"><Button disabled={done} onClick={() => go('up')}>Next step</Button><Button variant="outline" disabled={done} onClick={() => go('stay')}>Stay one more day</Button><Button variant="outline" disabled={done} onClick={() => go('back')}>One step back</Button><Button variant="ghost" onClick={() => reset(seed + 1)}><Shuffle className="h-4 w-4" /> New athlete</Button><Score right={marks.good} total={marks.all} /></div>
      {(msg || done) && <div className="mt-2"><Verdict tone={done ? 'ok' : msg?.ok ? 'ok' : 'warn'} title={done ? `Back in the game on day ${day}` : msg?.ok ? 'Good call' : 'Think again'}>{msg?.t}{done && ' The average across studies is 19.8 days.'}{!done && day > 28 && sym > 0 && ' Over 4 weeks with symptoms: refer for a full evaluation.'}</Verdict></div>}
      <Note>Same-day return is never allowed. Danger signs that need the ED: worsening headache, repeated vomiting, a seizure, weakness, a child who cannot be woken.</Note>
    </Frame>
  );
}

/* ───────────── clear-neck ───────────── */
function ClearNeck() {
  const g = useGame(6); const p = useMemo(() => makeNeck(g.seed), [g.seed]); const child = p.age < 16; const nx = nexusFails(p), cc = canadian(p), pn = pecarnNeck(p); const show = g.guess !== null;
  const nxPlan = nx.length ? 'ct' : 'none', ccPlan = cc.image ? 'ct' : 'none'; const okSet = child ? [pn.plan] : [nxPlan, ccPlan]; const opts = child ? [['none', 'Clear by exam'], ['film', 'Plain films'], ['ct', 'CT']] : [['none', 'Clear by exam'], ['ct', 'CT']];
  const lamp = (on: boolean, l: string) => <li key={l} className="flex items-start gap-1.5"><span aria-hidden className={cn('mt-1 inline-block h-2.5 w-2.5 shrink-0 rounded-full border', show && on ? 'bg-rose-500' : 'bg-transparent')} /><span className={show && on ? 'font-semibold' : ''}>{l}{show && on ? ' (present)' : ''}</span></li>;
  const facts = [`${p.age} years old`, p.gcs === 15 ? 'alert, GCS 15' : p.gcs <= 8 ? `GCS ${p.gcs}` : `GCS ${p.gcs}, slow to answer`, p.mechanism === 'danger' ? (child ? 'dove into shallow water' : 'car rolled over at speed') : child ? 'fell from standing' : 'low-speed crash', p.lowRisk ?? '', p.tingling ? 'both hands tingle' : 'no tingling, moves all limbs', p.pain ? 'neck pain' : 'no neck pain', p.tender ? 'midline tenderness' : 'no midline tenderness', p.drunk ? 'has been drinking' : '', p.distracting ? 'broken forearm that hurts a lot' : '', p.headOrTorso ? (child ? 'skull fracture that needs admission' : 'several broken ribs') : '', p.abc ? 'low pressure on arrival' : '', p.gcs === 15 && !child && !p.tingling ? (p.rotates ? 'turns the head 45 degrees both ways when asked' : 'stops at 20 degrees when asked to turn') : ''].filter(Boolean);
  return (
    <Frame id="clear-neck" title="Clear the neck, or take a picture" sub="Blunt trauma, new patient each time. Adults: NEXUS or Canadian rule. Children: PECARN." src={['tm-nexus', 'tm-ccr', 'tm-ccrdef', 'tm-pecneck']}>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>{child ? 'Child' : 'Adult'}</b><ul className="mt-1 grid gap-x-3 sm:grid-cols-2">{facts.map((x) => <li key={x}>{x}</li>)}</ul></div>
          <div className="flex flex-wrap gap-1.5">{opts.map(([v, l]) => <Pick key={v} disabled={show} on={g.guess === v} tone={!show ? undefined : okSet.includes(v as 'ct') ? 'ok' : g.guess === v ? 'bad' : undefined} onClick={() => g.answer(v, okSet.includes(v as 'ct'))}>{l}</Pick>)}</div>
          {show && <Verdict tone={okSet.includes(g.guess as 'ct') ? 'ok' : 'warn'} title={child ? (pn.plan === 'ct' ? 'CT: a high-risk sign' : pn.plan === 'film' ? 'Plain films: a lower-risk sign' : 'Cleared: none of the nine signs') : nxPlan === ccPlan ? (ccPlan === 'ct' ? 'CT by both rules' : 'Cleared by both rules') : `The rules differ here: ${ccPlan === 'none' ? 'the Canadian rule clears, NEXUS does not' : 'NEXUS clears, the Canadian rule does not'}`}>
            {child ? <>{pn.items.length ? `Found: ${pn.items.join(', ')}. ` : 'Negative predictive value 99.9%. '}{pn.plan === 'ct' ? '12.7% of children with such a sign had an injury.' : ''}{p.mechanism === 'danger' && pn.plan === 'none' ? 'The mechanism alone is not an item in this rule.' : ''}</> : <>{nx.length > 0 && <p>NEXUS: {nx.join(', ')}.</p>}{cc.steps.map((s) => <p key={s}>{s}</p>)}{nxPlan !== ccPlan && <p>Either rule may be used, start to finish. {p.age >= 65 ? 'At 65 and over many image anyway: injuries are common and quiet.' : ''}</p>}</>}
          </Verdict>}
          <div className="flex items-center justify-between"><Score right={g.right} total={g.total} /><Button disabled={!show} onClick={g.next}>Next patient</Button></div>
        </div>
        <div className="min-w-0 rounded-xl border p-3 text-xs sm:text-sm">
          {child ? <><div className="font-semibold" style={{ color: RED }}>Any one: CT</div><ul className="mb-2 mt-1 space-y-0.5">{lamp(p.gcs <= 8, 'GCS 3 to 8, or unresponsive')}{lamp(p.abc, 'Abnormal airway, breathing or circulation')}{lamp(p.deficit || p.tingling, 'Weakness, numbness or tingling')}</ul><div className="font-semibold" style={{ color: AMBER }}>Any one: plain films</div><ul className="mb-2 mt-1 space-y-0.5">{lamp(p.gcs > 8 && p.gcs < 15, 'GCS 9 to 14, or other altered state')}{lamp(p.pain, 'Neck pain')}{lamp(p.tender, 'Midline neck tenderness')}{lamp(p.headOrTorso, 'Major head or torso injury')}</ul><div className="font-semibold" style={{ color: GREEN }}>None: clear by exam</div></>
            : <><div className="font-semibold" style={{ color: RED }}>Canadian 1. High risk: CT</div><ul className="mb-2 mt-1 space-y-0.5">{lamp(p.age >= 65, 'Age 65 or over')}{lamp(p.mechanism === 'danger', 'Dangerous mechanism')}{lamp(p.tingling || p.deficit, 'Tingling in the limbs')}</ul><div className="font-semibold" style={{ color: BLUE }}>2. Low-risk sign that allows a test</div><ul className="mb-2 mt-1 space-y-0.5"><li>Simple rear-end crash, sitting, walked, late pain, no midline tenderness</li></ul><div className="font-semibold" style={{ color: GREEN }}>3. Turns 45 degrees both ways: clear</div><div className="mt-3 font-semibold" style={{ color: VIOLET }}>NEXUS: any one means CT</div><ul className="mt-1 space-y-0.5">{lamp(p.tender, 'Midline tenderness')}{lamp(p.tingling || p.deficit, 'Focal deficit')}{lamp(p.gcs < 15, 'Altered alertness')}{lamp(p.drunk, 'Intoxication')}{lamp(p.distracting, 'Painful distracting injury')}</ul></>}
        </div>
      </div>
      <Note>None of these rules is for penetrating injury. Sensitivity: NEXUS 99.0%, Canadian rule 100% (98 to 100), PECARN 94.3% (90.7 to 97.9).</Note>
    </Frame>
  );
}

/* ───────────── cord-syndromes ───────────── */
type Syn = 'complete' | 'central' | 'anterior' | 'brown' | 'posterior';
type Mod = 'motor' | 'pain' | 'position';
const SYN: Record<Syn, { name: string; how: string; look: string }> = {
  complete: { name: 'Complete injury', how: 'Crush or cut of the whole cord.', look: 'No power and no feeling below the level, down to the anus. Test the sacral skin: any feeling there means incomplete, and a better outlook.' },
  central: { name: 'Central cord', how: 'Hyperextension in a narrow canal, often an older adult after a fall on the face.', look: 'Arms weaker than legs, hands worst. Pain and temperature can be lost in a cape over the shoulders and arms.' },
  anterior: { name: 'Anterior cord', how: 'Flexion or a blocked anterior spinal artery.', look: 'Power, pain and temperature are gone below the level. Vibration and position sense remain, carried by the back columns.' },
  brown: { name: 'Brown-Séquard', how: 'Half the cord, often a stab wound. Here the right half.', look: 'Same side: weakness and lost position sense. Other side: lost pain and temperature, because those fibers cross on entering the cord.' },
  posterior: { name: 'Posterior cord', how: 'Rare in trauma.', look: 'Position and vibration sense are lost; power and pain stay. The patient falls with closed eyes.' },
};
const SEGS: Record<string, [string, string]> = { // region: [sensory segment, motor segment]
  scalp: ['C2', 'C1'], forehead: ['C1', 'C1'], cheeks: ['C1', 'C1'], midface: ['C1', 'C1'], chin: ['C1', 'C1'], neck: ['C3', 'C3'], chest: ['T3', 'T3'], abdomen: ['T10', 'T10'], groin: ['L1', 'L1'], axilla: ['T2', 'T2'], armF: ['C5', 'C5'], antecubital: ['C5', 'C5'], forearmF: ['C6', 'C6'], wrist: ['C6', 'C6'], palm: ['C7', 'C8'], thighF: ['L2', 'L2'], knee: ['L3', 'L3'], shin: ['L4', 'L4'], ankle: ['L5', 'L5'], foot: ['L5', 'S1'],
  scalpB: ['C2', 'C1'], nape: ['C3', 'C3'], upperBack: ['T4', 'T4'], lowerBack: ['T12', 'T12'], buttocks: ['S3', 'L5'], armB: ['C5', 'C5'], elbow: ['C6', 'C7'], forearmB: ['C6', 'C7'], handB: ['C7', 'C8'], thighB: ['S2', 'L5'], popliteal: ['S2', 'S1'], calf: ['S1', 'S1'], sole: ['S1', 'S1'],
};
const ARMS = ['armF', 'antecubital', 'forearmF', 'wrist', 'palm', 'armB', 'elbow', 'forearmB', 'handB'];
/** 0 = normal, 1 = lost, on one side of the patient. */
function lost(s: Syn, mod: Mod, region: string, level: string, side: 'R' | 'L') {
  const seg = segIndex(SEGS[region][mod === 'motor' ? 1 : 0]); const lv = segIndex(level); if (region === 'forehead' || region === 'cheeks' || region === 'midface' || region === 'chin' || seg < lv) return 0;
  if (s === 'complete') return 1;
  if (s === 'anterior') return mod === 'position' ? 0 : 1;
  if (s === 'posterior') return mod === 'position' ? 1 : 0;
  if (s === 'brown') return mod === 'pain' ? (side === 'L' && seg > lv ? 1 : 0) : side === 'R' ? 1 : 0;
  const arm = ARMS.includes(region); const hand = ['palm', 'handB', 'wrist'].includes(region);
  return mod === 'motor' ? (hand ? 1 : arm ? 0.75 : seg > segIndex('T12') ? 0.3 : 0.25) : mod === 'pain' ? (arm || region === 'chest' || region === 'upperBack' ? 0.7 : 0) : 0;
}
/** Shapes on one half of the chart. Shapes on the midline are cut in two; paired shapes belong to one half. */
function halves(shapes: Shape[], half: 'a' | 'b', key: string) {
  const mid = BODY_W / 2; const m = half === 'a' ? -1 : 1;
  return shapes.map((s, k) => {
    const c = s.t === 'r' ? s.x + s.w / 2 : s.cx; const id = `${key}${k}`; const transform = s.rot ? `rotate(${s.rot[0]} ${s.rot[1]} ${s.rot[2]})` : undefined;
    if (Math.abs(c - mid) > 1) return (c - mid) * m > 0 ? (s.t === 'r' ? <rect key={id} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} transform={transform} /> : <ellipse key={id} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} transform={transform} />) : null;
    if (s.t === 'r') { const w = s.w / 2, q = Math.min(s.rx, w); return <path key={id} d={`M${mid},${s.y} H${mid + m * (w - q)} Q${mid + m * w},${s.y} ${mid + m * w},${s.y + q} V${s.y + s.h - q} Q${mid + m * w},${s.y + s.h} ${mid + m * (w - q)},${s.y + s.h} H${mid}Z`} />; }
    return <path key={id} d={`M${mid},${s.cy - s.ry} A${s.rx},${s.ry} 0 0 ${m === 1 ? 1 : 0} ${mid},${s.cy + s.ry}Z`} />;
  });
}
function HalfBody({ value, hue, title }: { value: (region: string, side: 'R' | 'L') => number; hue: string; title: string }) {
  return (
    <svg viewBox={`0 0 ${BODY_W * 2} ${BODY_H + 16}`} className="mx-auto h-auto w-full max-w-[330px]" role="img" aria-label={title}><title>{title}</title>
      <defs><pattern id="tm-hatch" width={5} height={5} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0,0 V5" stroke="#fff" strokeWidth={1.4} opacity={0.6} /></pattern></defs>
      {(['front', 'back'] as View[]).map((v, i) => (
        <g key={v} transform={`translate(${i * BODY_W} 0)`}>
          {(['a', 'b'] as const).map((h) => { const side = (v === 'front') === (h === 'a') ? 'R' : 'L'; return regions('adult', v).map((r) => { const x = value(r.id, side); return (
            <g key={`${h}${r.id}`} stroke="hsl(24 20% 38%)" strokeWidth={0.6}>
              <title>{`${REGION_NAME[r.id]}, ${side === 'R' ? 'right' : 'left'}`}</title><g fill="hsl(28 32% 74%)">{halves(r.shapes, h, 'b')}</g>
              {x > 0 && <g fill={hue} fillOpacity={0.3 + 0.7 * x}>{halves(r.shapes, h, 'c')}</g>}{x > 0 && <g fill="url(#tm-hatch)" stroke="none">{halves(r.shapes, h, 'd')}</g>}
            </g>); }); })}
          <text x={BODY_W / 2} y={BODY_H + 12} fontSize={11} textAnchor="middle" fill="currentColor">{v === 'front' ? 'front: R | L' : 'back: L | R'}</text>
        </g>
      ))}
    </svg>
  );
}
function CordSyndromes() {
  const [s, setS] = useState<Syn>('brown'); const [mod, setMod] = useState<Mod>('motor'); const [lv, setLv] = useState('C6'); const [quiz, setQuiz] = useState(false); const g = useGame(3);
  const q = useMemo(() => { const r = stream(g.seed * 7 + 2); return { s: pickFrom(r, ['complete', 'central', 'anterior', 'brown'] as const), lv: pickFrom(r, ['C5', 'C6', 'C7']) }; }, [g.seed]);
  const S0 = quiz ? q.s : s; const L0 = quiz ? q.lv : S0 === 'central' && segIndex(lv) > segIndex('C7') ? 'C6' : lv; const show = !quiz || g.guess !== null; const hue = mod === 'motor' ? RED : mod === 'pain' ? BLUE : VIOLET;
  const cut = { complete: 'M20,75 C20,20 180,20 180,75 C180,130 20,130 20,75Z', central: 'M62,75 C62,48 138,48 138,75 C138,102 62,102 62,75Z', anterior: 'M20,75 C20,130 180,130 180,75 C180,66 150,70 100,70 C50,70 20,66 20,75Z', posterior: 'M66,34 C86,26 114,26 134,34 L108,72 L92,72Z', brown: 'M100,34 C176,30 180,60 180,75 C180,118 130,118 100,116Z' }[S0];
  const tract = (d: string, c: string, l: string, x: number, y: number) => <g><path d={d} fill={c} opacity={0.75} /><path d={d} fill={c} opacity={0.75} transform="translate(200 0) scale(-1 1)" /><text x={x} y={y} fontSize={9.5} fill="currentColor">{l}</text></g>;
  return (
    <Frame id="cord-syndromes" title="Cord syndromes: cut and see" sub="The lesion on the cord, and what the patient loses on each side" src={['tm-cord', 'tm-neurogenic', 'tm-aomap']}>
      <Segmented value={quiz ? 'quiz' : 'learn'} onChange={(v) => setQuiz(v === 'quiz')} options={[{ v: 'learn', l: 'Explore' }, { v: 'quiz', l: 'Examine and name it' }]} />
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Segmented label="Test" value={mod} onChange={setMod} options={[{ v: 'motor', l: 'Power' }, { v: 'pain', l: 'Pain, temperature' }, { v: 'position', l: 'Position, vibration' }]} />
          <HalfBody hue={hue} title={`Loss of ${mod} at ${L0}`} value={(r, side) => lost(S0, mod, r, L0, side)} />
          <p className="text-center text-xs text-muted-foreground">Hatched = lost; paler = weaker. Level {L0}.</p>
        </div>
        <div className="min-w-0 space-y-2">
          {!quiz && <><div className="flex flex-wrap gap-1.5">{(Object.keys(SYN) as Syn[]).map((x) => <Pick key={x} on={s === x} onClick={() => setS(x)}>{SYN[x].name}</Pick>)}</div><Segmented label="Level" value={lv} onChange={setLv} options={['C5', 'C6', 'C7', 'T4', 'T10', 'L1'].map((v) => ({ v, l: v }))} /></>}
          {quiz && <div className="space-y-1.5"><p className="text-sm">Switch between the three tests, then name the syndrome.</p><div className="flex flex-wrap gap-1.5">{(['complete', 'central', 'anterior', 'brown'] as Syn[]).map((x) => <Pick key={x} disabled={g.guess !== null} tone={g.guess === null ? undefined : x === q.s ? 'ok' : g.guess === x ? 'bad' : undefined} onClick={() => g.answer(x, x === q.s)}>{SYN[x].name}</Pick>)}</div><div className="flex items-center justify-between"><Score right={g.right} total={g.total} /><Button disabled={g.guess === null} onClick={g.next}>Next</Button></div></div>}
          {show && <svg viewBox="0 0 330 150" className="h-auto w-full" role="img" aria-label="Cord cross-section"><title>{`Cord cross-section, ${SYN[S0].name}`}</title>
            <path d="M20,75 C20,20 180,20 180,75 C180,130 20,130 20,75Z" fill="hsl(40 40% 86%)" stroke="hsl(30 20% 40%)" strokeWidth={2} />
            <path d="M100,68 C92,60 80,40 74,40 C70,44 82,62 80,74 C70,84 58,94 66,102 C80,106 92,92 100,82 C108,92 120,106 134,102 C142,94 130,84 120,74 C118,62 130,44 126,40 C120,40 108,60 100,68Z" fill="hsl(350 18% 62%)" />
            {tract('M98,36 L98,64 L84,40 C88,36 94,35 98,36Z', VIOLET, 'position, vibration', 194, 40)}{tract('M36,62 C44,50 58,52 66,62 L66,78 C54,82 40,78 36,62Z', RED, 'power', 194, 72)}{tract('M34,92 C44,86 54,90 60,98 L68,112 C50,112 38,104 34,92Z', BLUE, 'pain, temperature', 194, 104)}
            {[[182, 37, 122, 46], [182, 69, 160, 68], [182, 101, 156, 100]].map(([a, b, c, d]) => <line key={b} x1={a} y1={b} x2={c} y2={d} stroke="currentColor" strokeOpacity={0.5} />)}
            <path d={cut} fill="#111" opacity={0.58} stroke="#111" strokeWidth={2} strokeDasharray="5 3" />
            <text x={100} y={14} fontSize={10} textAnchor="middle" fill="currentColor">back</text><text x={100} y={132} fontSize={10} textAnchor="middle" fill="currentColor">front</text><text x={6} y={79} fontSize={11} fill="currentColor">L</text><text x={184} y={88} fontSize={11} fill="currentColor">R</text><text x={100} y={146} fontSize={10} textAnchor="middle" fill="currentColor">dark area = lesion</text>
          </svg>}
          {show && <Verdict tone="info" title={SYN[S0].name}><p>{SYN[S0].how}</p><p>{SYN[S0].look}</p>{segIndex(L0) < segIndex('T6') && <p className="mt-1">Above T6: expect low pressure with a slow pulse, after bleeding is excluded. {L0 === 'C5' ? 'At C5 watch the breathing: the diaphragm is next.' : ''}</p>}</Verdict>}
        </div>
      </div>
      <Note>Body areas stand for groups of segments. Keep the mean pressure between 75 to 80 and 90 to 95 mmHg for 3 to 7 days (2024); ongoing compression is relieved within 24 hours.</Note>
    </Frame>
  );
}

/* ───────────── child-neck-film ───────────── */
type FilmDx = 'pseudo' | 'hangman' | 'adi' | 'adinormal' | 'plain';
const FILM: Record<FilmDx, { name: string; injury: boolean; why: string }> = {
  pseudo: { name: 'Pseudosubluxation of C2 on C3', injury: false, why: 'The bodies step forward, but the arch of C2 lies on the line between the C1 and C3 arches. Loose ligaments, flat joints and a bent neck. Seen in up to a third of children’s films.' },
  hangman: { name: 'Hangman fracture: C2 body forward, arch left behind', injury: true, why: 'The body moved without its arch, so the arch lies more than 2 mm behind the line. Collar, CT, spine surgeon.' },
  adi: { name: 'C1 slipped forward on the dens', injury: true, why: 'The gap in front of the dens is over 5 mm: the ligament that holds the dens is torn.' },
  adinormal: { name: 'Normal gap of 4 mm in front of the dens', injury: false, why: 'Up to 4 to 5 mm is normal in a child, because part of the dens is still cartilage. In an adult about 2 mm is the limit.' },
  plain: { name: 'Normal: straight neck, wedged C3', injury: false, why: 'A straight neck and a wedge-shaped C3 are common in children and do not mean spasm or a crush fracture.' },
};
const PX = 3.4;
function ChildNeckFilm() {
  const g = useGame(1); const svg = useRef<SVGSVGElement>(null); const [drag, setDrag] = useState<0 | 1 | null>(null); const [pts, setPts] = useState<[number, number][]>([[214, 40], [214, 150]]);
  const q = useMemo(() => { const r = stream(g.seed * 23 + 1); const dx = pickFrom(r, ['pseudo', 'hangman', 'adi', 'adinormal', 'plain', 'pseudo', 'hangman'] as const); return { dx, slip: dx === 'pseudo' ? 2.5 + r() * 2 : dx === 'hangman' ? 4.5 + r() * 2 : 0, adi: dx === 'adi' ? 6.5 + r() * 2.5 : dx === 'adinormal' ? 4 : 2.5, age: pickFrom(r, [3, 4, 5, 7]), swell: dx === 'hangman' || dx === 'adi' ? 1 : 0 }; }, [g.seed]);
  const show = g.guess !== null; const slip = q.slip * PX; const base = 196; const Y = [62, 100, 132, 162, 192, 222, 252]; // arch heights C1 to C7
  const c1 = q.dx === 'pseudo' ? slip * 2.19 : q.dx === 'hangman' ? slip * 1.5 : q.dx === 'adi' ? (q.adi - 2.5) * PX : 0; const arch = (i: number) => base - (i === 0 ? c1 : i === 1 && q.dx === 'pseudo' ? slip : 0);
  const bodyX = (i: number) => 118 - (i === 1 ? slip : 0); const a: [number, number] = [arch(0), Y[0]], b: [number, number] = [arch(2), Y[2]], c: [number, number] = [arch(1), Y[1]]; const mine = archGap(pts[0], pts[1], c, PX), truth = archGap(a, b, c, PX); const near = Math.hypot(pts[0][0] - a[0], pts[0][1] - a[1]) < 9 && Math.hypot(pts[1][0] - b[0], pts[1][1] - b[1]) < 9;
  const denX = 118 - slip - 4; const adiPx = q.adi * PX; const put = (k: 0 | 1, x: number, y: number) => setPts((o) => o.map((v, i) => (i === k ? [clamp(x, 60, 250), clamp(y, 20, 270)] : v)) as [number, number][]);
  const move = (e: React.PointerEvent) => { if (drag === null || !svg.current) return; const r = svg.current.getBoundingClientRect(); if (r.width < 1) return; put(drag, ((e.clientX - r.left) / r.width) * 280, ((e.clientY - r.top) / r.height) * 290); };
  const bone = { fill: '#aeb8c1', fillOpacity: 0.62, stroke: '#f2f5f8', strokeWidth: 1.7 };
  const extend = (k: number) => pts[0][0] + ((pts[1][0] - pts[0][0]) * k); const extY = (k: number) => pts[0][1] + (pts[1][1] - pts[0][1]) * k;
  return (
    <Frame id="child-neck-film" title="Broken, or just a child?" sub="Drag the two yellow handles onto the front edge of the C1 and C3 arches, then decide" src={['tm-childfilm', 'tm-rsna', 'tm-pecneck']}>
      <div className="grid gap-3 md:grid-cols-2">
        <svg ref={svg} viewBox="0 0 280 290" className="mx-auto h-auto w-full max-w-sm" role="group" aria-label="Lateral neck film" onPointerMove={move} onPointerUp={() => setDrag(null)} onPointerLeave={() => setDrag(null)}>
          <title>Generated lateral neck film of a child</title><rect width={280} height={290} rx={10} fill="#07090c" />
          <path d="M70,0 C62,40 74,70 72,110 C68,170 58,230 52,290 L262,290 C250,220 246,130 256,60 C258,30 246,10 230,0Z" fill="#9fb0c0" opacity={0.17} /><path d={`M${86 - q.swell * 13},20 C${88 - q.swell * 16},80 ${88 - q.swell * 14},120 ${84 - q.swell * 4},160 C80,200 74,250 70,290 L52,290 C62,220 68,170 66,110 C66,70 60,50 68,20Z`} fill="#05070a" />
          <path d="M40,0 C70,26 190,30 270,0Z" fill="#c9d2d9" opacity={0.5} />
          <ellipse cx={denX - 9 - adiPx - 6} cy={60} rx={6} ry={8} {...bone} />
          <path d={`M${denX - 9},96 L${denX - 9},52 Q${denX},38 ${denX + 9},52 L${denX + 9},96Z`} {...bone} />
          {[1, 2, 3, 4, 5, 6].map((i) => { const x = bodyX(i), y = Y[i] + (i === 1 ? 4 : 3); const w = 19, h = 10.5, wedge = i === 2 && q.dx === 'plain' ? 5 : 1.5; return <path key={i} d={`M${x - w},${y - h + wedge} L${x + w},${y - h} L${x + w},${y + h} L${x - w},${y + h - 0.5}Z`} strokeLinejoin="round" {...bone} />; })}
          {Y.map((y, i) => { const x = arch(i); return <g key={i}><path d={i === 0 ? `M${x},${y - 6} C${x + 12},${y - 8} ${x + 22},${y - 5} ${x + 24},${y} C${x + 22},${y + 5} ${x + 10},${y + 7} ${x},${y + 6}Z` : `M${x},${y - 8} L${x + 30 + (i === 1 ? 8 : 0)},${y + 2} L${x + 30 + (i === 1 ? 8 : 0)},${y + 11} L${x},${y + 8}Z`} strokeLinejoin="round" {...bone} />{i > 0 && !(i === 1 && q.dx === 'hangman') && <path d={`M${bodyX(i) + 21},${y - 4} L${x - 14},${y - 2} L${x - 14},${y + 7} L${bodyX(i) + 21},${y + 6}Z`} fill="#aeb8c1" opacity={0.4} />}{i === 1 && q.dx === 'hangman' && <><path d={`M${bodyX(1) + 21},${y - 4} L${bodyX(1) + 32},${y - 3} L${bodyX(1) + 29},${y + 6} L${bodyX(1) + 21},${y + 6}Z`} fill="#aeb8c1" opacity={0.5} /><path d={`M${bodyX(1) + 41},${y - 3} L${x - 14},${y - 2} L${x - 14},${y + 7} L${bodyX(1) + 38},${y + 6}Z`} fill="#aeb8c1" opacity={0.5} /></>}<text x={x + (i === 1 ? 46 : 38)} y={y + 6} fontSize={10} fill="#cfd8df">C{i + 1}</text></g>; })}
          {show && <><path d={`M${a[0]},${a[1]} L${b[0]},${b[1]}`} stroke="#4ade80" strokeWidth={2} strokeDasharray="5 3" /><circle cx={c[0]} cy={c[1]} r={3.5} fill="#4ade80" /><path d={`M${denX - 9 - adiPx},60 H${denX - 9}`} stroke="#38bdf8" strokeWidth={2.5} /></>}
          <path d={`M${extend(-0.25)},${extY(-0.25)} L${extend(1.25)},${extY(1.25)}`} stroke="#facc15" strokeWidth={1.4} />
          {([0, 1] as const).map((k) => <circle key={k} cx={pts[k][0]} cy={pts[k][1]} r={8} fill="#facc15" fillOpacity={drag === k ? 0.7 : 0.32} stroke="#facc15" strokeWidth={2} tabIndex={0} role="button" aria-label={k === 0 ? 'Upper handle, for the C1 arch. Arrow keys move it.' : 'Lower handle, for the C3 arch. Arrow keys move it.'} style={{ touchAction: 'none', cursor: 'grab' }} onPointerDown={(e) => { e.preventDefault(); setDrag(k); }} onKeyDown={(e) => { const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]; if (d) { e.preventDefault(); put(k, pts[k][0] + d[0], pts[k][1] + d[1]); } }} />)}
        </svg>
        <div className="min-w-0 space-y-2">
          <p className="rounded-xl bg-muted/60 p-2.5 text-sm">{q.age} years old, fell at the playground. Front of the neck is on the left.</p>
          <div className="grid grid-cols-2 gap-2"><Stat label="C2 arch from your line" value={`${Math.abs(mine).toFixed(1)} mm`} tone={near ? GREEN : undefined} /><Stat label="Gap in front of the dens" value={`${q.adi.toFixed(1)} mm`} /></div>
          <p className="text-xs text-muted-foreground">{near ? 'Your line is in place.' : 'Line not in place yet: put the handles on the front edge of the arches at C1 and C3.'} <button type="button" className="font-semibold text-primary underline" onClick={() => setPts([a, b])}>Place it for me</button></p>
          <div className="flex flex-wrap gap-1.5"><Pick disabled={show} tone={!show ? undefined : !FILM[q.dx].injury ? 'ok' : g.guess === 'normal' ? 'bad' : undefined} onClick={() => g.answer('normal', !FILM[q.dx].injury)}>Normal for a child</Pick><Pick disabled={show} tone={!show ? undefined : FILM[q.dx].injury ? 'ok' : g.guess === 'injury' ? 'bad' : undefined} onClick={() => g.answer('injury', FILM[q.dx].injury)}>Injury</Pick></div>
          {show && <Verdict tone={FILM[q.dx].injury ? 'stop' : 'ok'} title={FILM[q.dx].name}>{FILM[q.dx].why} <span className="block pt-1">Green line: the C2 arch is {Math.abs(truth).toFixed(1)} mm {truth > 0.05 ? 'behind it' : 'from it'}. Blue: gap in front of the dens, {q.adi.toFixed(1)} mm.</span></Verdict>}
          <div className="flex items-center justify-between"><Score right={g.right} total={g.total} /><Button disabled={!show} onClick={() => { g.next(); setPts([[214, 40], [214, 150]]); }}>Next film</Button></div>
        </div>
      </div>
      <Note>Within 1 mm of the line is normal; some accept up to 2 mm. The line is only useful when C2 looks slipped on C3. A child with weakness or tingling needs an MRI, even when this film is perfect.</Note>
    </Frame>
  );
}

export const TOOLS_TM: Record<string, () => ReactElement> = {
  'survey-run': () => <SurveyRun />,
  'field-triage': () => <FieldTriage />,
  'hemorrhage-lab': () => <HemorrhageLab />,
  'mtp-lab': () => <MtpLab />,
  'reversal-table': () => <ReversalTable />,
  'chest-injury': () => <ChestInjury />,
  'belly-rule': () => <BellyRule />,
  'pelvis-ring': () => <PelvisRing />,
  'pecarn-head': () => <PecarnHead />,
  'ct-bleeds': () => <CtBleeds />,
  'icp-lab': () => <IcpLab />,
  'concussion-steps': () => <ConcussionSteps />,
  'clear-neck': () => <ClearNeck />,
  'cord-syndromes': () => <CordSyndromes />,
  'child-neck-film': () => <ChildNeckFilm />,
};
