/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { FastForward, Hand, Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict, type Tone } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { BodyMap } from '@/components/skin/BodyMap';
import { SkinPatch, ToneBar, type Lesion } from '@/components/skin/Patch';
import { Monitor } from '@/components/ed/Monitor';
import { pathOf } from '@/lib/plot';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  HUNT, IBI, PHX_MAP, PTS, STRENGTH, ageDays, antipyretic, bolusMl, capDose, clamp, correctedProtein, correctedWbc, csfCase, feverDx, hunt, ibiAt, infantCase, infantDoses, infantPath, kdCount, lpPlan, meningDoses, phoenix, proteinLimit, round, sepsisBody, sepsisGrade, sofa1, sofa2, wbcLimit,
  type Abx, type Act, type Csf, type CsfCase, type CsfDx, type Do, type Ev, type Infant, type LpIn, type Organs, type PathOut, type Phx, type Place, type Product, type Rank, type Sign, type Src, type Who,
} from '@/lib/clinical/fv';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
const BLUE = 'hsl(212 75% 52%)';
const VIOLET = 'hsl(275 55% 56%)';
const PINK = 'hsl(330 65% 55%)';
const HUES = [BLUE, GREEN, VIOLET, AMBER];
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

/** 24-hour dial: one ring per drug, a dot at each dose. */
function DoseDial({ rows, title }: { rows: { name: string; every: number }[]; title: string }) {
  const cx = 110, cy = 110;
  const at = (h: number, r: number) => { const a = (h / 24) * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  return (
    <svg viewBox="0 0 220 220" className="mx-auto h-auto w-full max-w-[280px]" role="img" aria-label={title}>
      <title>{title}</title>
      <circle cx={cx} cy={cy} r={92} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeOpacity={0.35} />
      {Array.from({ length: 24 }, (_, h) => { const [x1, y1] = at(h, 92), [x2, y2] = at(h, h % 6 ? 88 : 83); return <line key={h} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeOpacity={0.5} />; })}
      {[0, 6, 12, 18].map((h) => { const [x, y] = at(h, 101); return <text key={h} x={x} y={y + 4} fontSize={11} textAnchor="middle" fill="currentColor">{h}</text>; })}
      {rows.map((q, i) => {
        const r = 72 - i * 17; const n = Math.max(1, Math.round(24 / q.every));
        return (
          <g key={`${q.name}${i}`}>
            <circle cx={cx} cy={cy} r={r} fill="none" stroke={HUES[i % 4]} strokeOpacity={0.35} strokeWidth={2} />
            {Array.from({ length: n }, (_, k) => { const [x, y] = at(k * q.every, r); return <g key={k}><circle cx={x} cy={y} r={8.2} fill={HUES[i % 4]} /><text x={x} y={y + 3.3} fontSize={9.2} fontWeight={700} textAnchor="middle" fill="#fff">{q.name.slice(0, 2)}</text></g>; })}
          </g>
        );
      })}
    </svg>
  );
}

/* ───────────── 1a. febrile infant path ───────────── */
const DO: Record<Do, { l: string; c: string }> = { yes: { l: 'do', c: RED }, offer: { l: 'discuss', c: AMBER }, no: { l: 'not needed', c: GREEN } };
const ABX: Record<Abx, { l: string; c: string }> = { iv: { l: 'IV course', c: RED }, dose: { l: 'ceftriaxone', c: AMBER }, oral: { l: 'by mouth', c: BLUE }, none: { l: 'none', c: GREEN } };
const PLACE: Record<Place, string> = { hospital: 'Hospital', either: 'Hospital or home with a recheck in 24 hours', home: 'Home with a booked recheck' };
function Track({ day, p }: { day: number; p: PathOut }) {
  const x = (d: number) => 16 + (d / 90) * 308; const y0 = 98; const h = (v: number) => v * 13;
  const st: { l: string; s: string; c: string }[] = [
    { l: 'Urine', s: DO[p.urine].l, c: DO[p.urine].c }, { l: 'Blood', s: DO[p.blood].l, c: DO[p.blood].c }, { l: 'Markers', s: DO[p.labs].l, c: DO[p.labs].c },
    { l: 'Tap', s: DO[p.lp].l, c: DO[p.lp].c }, { l: 'HSV tests', s: DO[p.hsv].l, c: DO[p.hsv].c }, { l: 'Antibiotic', s: ABX[p.abx].l, c: ABX[p.abx].c }];
  return (
    <svg viewBox="0 0 340 208" className="h-auto w-full" role="img" aria-label="Age bands and the path for this infant">
      <title>{`Day ${day}: ${p.band}. Path of tests and treatment`}</title>
      <text x={16} y={12} fontSize={10} fill="currentColor">Blood or spinal infection, % of febrile infants</text>
      {IBI.map((b) => (
        <g key={b.from}>
          <rect x={x(b.from)} y={y0 - h(b.pct)} width={x(b.to + 1) - x(b.from)} height={h(b.pct)} fill={PINK} fillOpacity={day >= b.from && day <= b.to ? 0.85 : 0.28} />
          <text x={(x(b.from) + x(b.to + 1)) / 2} y={y0 - h(b.pct) - 4} fontSize={10} fontWeight={700} textAnchor="middle" fill="currentColor">{b.pct.toFixed(1)}</text>
        </g>
      ))}
      <text x={x(75.5)} y={y0 - 8} fontSize={9.5} textAnchor="middle" fill="currentColor" opacity={0.75}>no US rule</text>
      <line x1={x(0)} x2={x(90)} y1={y0} y2={y0} stroke="currentColor" strokeWidth={1.4} />
      {[0, 8, 22, 29, 61, 90].map((d) => <g key={d}><line x1={x(d)} x2={x(d)} y1={y0} y2={y0 + 5} stroke="currentColor" /><text x={x(d) + (d === 22 ? -3 : d === 29 ? 4 : 0)} y={y0 + 16} fontSize={10} textAnchor="middle" fill="currentColor">{d}</text></g>)}
      <g transform={`translate(${x(day).toFixed(1)} 0)`}><line x1={0} x2={0} y1={y0 - h(ibiAt(day) ?? 1.2)} y2={y0} stroke="currentColor" strokeWidth={2} /><path d={`M-6,${y0 + 1} h12 l-6,-9z`} fill="currentColor" /></g>
      <text x={324} y={y0 + 28} fontSize={10} textAnchor="end" fill="currentColor">age in days</text>
      <line x1={30} x2={310} y1={152} y2={152} stroke="currentColor" strokeOpacity={0.35} strokeWidth={3} />
      {st.map((s, i) => (
        <g key={s.l} transform={`translate(${30 + i * 56} 152)`}>
          <circle r={11} fill="hsl(var(--background))" stroke={s.c} strokeWidth={3} />
          {s.s === 'not needed' || s.s === 'none' ? <path d="M-4,-4 L4,4 M4,-4 L-4,4" stroke={s.c} strokeWidth={2.4} strokeLinecap="round" /> : s.s === 'discuss' ? <text y={4.5} fontSize={13} fontWeight={700} textAnchor="middle" fill={s.c}>?</text> : <path d="M-5,0 L-1.5,4.5 L5.5,-4.5" fill="none" stroke={s.c} strokeWidth={2.6} strokeLinecap="round" />}
          <text y={27} fontSize={10.5} fontWeight={700} textAnchor="middle" fill="currentColor">{s.l}</text>
          <text y={39} fontSize={9.2} textAnchor="middle" fill={s.c} fontWeight={600}>{s.s}</text>
        </g>
      ))}
    </svg>
  );
}
const INF0: Infant = { day: 25, well: true, excluded: false, urine: false, hasPct: true, pct: 0.2, anc: 3200, crp: 6, temp: 38.3, csf: 'none', hsv: false };
function InfantPath() {
  const [i, setI] = useState<Infant>(INF0); const set = (p: Partial<Infant>) => setI((v) => ({ ...v, ...p }));
  const p = infantPath(i); const risk = ibiAt(i.day);
  return (
    <Frame id="infant-path" title="The febrile infant, day by day" sub="Move the day of life, then the findings. The path redraws." src={['fv-aap21', 'fv-choc', 'fv-vumc22', 'fv-vumc29', 'fv-ibi', 'fv-pecarn26']}>
      <Presets onPick={setI} items={[{ l: 'Day 12, looks well', v: { ...INF0, day: 12 } }, { l: 'Day 25, normal labs', v: INF0 }, { l: 'Day 40, urine positive', v: { ...INF0, day: 40, urine: true } }, { l: 'Day 45, high markers', v: { ...INF0, day: 45, pct: 2.4, crp: 48 } }]} />
      <Track day={i.day} p={p} />
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <Slider label="Age" value={i.day} min={0} max={90} unit=" days" onChange={(day) => set({ day })} />
        <Slider label="Temperature" value={i.temp} min={38} max={40.5} step={0.1} unit=" °C" onChange={(temp) => set({ temp })} />
        {i.hasPct && <Slider label="Procalcitonin" value={i.pct} min={0.1} max={10} step={0.1} unit=" ng/mL" onChange={(pct) => set({ pct })} />}
        <Slider label="Neutrophils" value={i.anc} min={500} max={15000} step={100} unit=" /µL" onChange={(anc) => set({ anc })} />
        <Slider label="CRP" value={i.crp} min={1} max={150} unit=" mg/L" onChange={(crp) => set({ crp })} />
        <Segmented<Csf> label="Spinal fluid" value={i.csf} options={[{ v: 'none', l: 'Not done' }, { v: 'normal', l: 'Normal' }, { v: 'abnormal', l: 'Cells' }, { v: 'traumatic', l: 'Bloody' }]} onChange={(csf) => set({ csf })} />
        <Toggle label="Looks well" on={i.well} onChange={(well) => set({ well })} hint="Tone, color, waking, consoling" />
        <Toggle label="Urine test positive" on={i.urine} onChange={(urine) => set({ urine })} />
        <Toggle label="Procalcitonin available" on={i.hasPct} onChange={(hasPct) => set({ hasPct })} hint="Without it the neutrophil cut rises to 5,200" />
        <Toggle label="Herpes risk" on={i.hsv} onChange={(hsv) => set({ hsv })} hint="Vesicles, seizure, low platelets, high ALT, mother with lesions" />
        <Toggle label="Preterm, focus, device or immune disease" on={i.excluded} onChange={(excluded) => set({ excluded })} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Rule that applies" value={<span className="text-base">{p.band}</span>} />
        <Stat label="Risk before tests" value={risk === null ? 'no band' : `${risk.toFixed(1)}%`} tone={PINK} />
        <Stat label="Raised markers" value={p.hot.length} tone={p.hot.length ? RED : GREEN} />
      </div>
      <div className="mt-3"><Verdict tone={p.place === 'hospital' ? 'stop' : p.place === 'either' ? 'warn' : 'ok'} title={PLACE[p.place]}><Bullets items={p.why} /></Verdict></div>
      <p className="mt-2 text-sm text-muted-foreground">In 2026 the updated PECARN rule (urine negative, procalcitonin 0.5 or less, neutrophils 4,000 or less) missed no meningitis in infants of 0 to 28 days, but it missed 5 bacteremias, all at 8 to 21 days. The AAP has not changed its steps yet.</p>
    </Frame>
  );
}

/* ───────────── 1b. infant desk ───────────── */
function LabBars({ i }: { i: Infant }) {
  const rows = [
    { l: 'Temperature', v: i.temp, lo: 38, hi: 40, cut: 38.5, t: `${i.temp.toFixed(1)} °C` },
    ...(i.hasPct ? [{ l: 'Procalcitonin', v: Math.log10(i.pct * 10 + 1), lo: 0, hi: 2, cut: Math.log10(6), t: `${i.pct} ng/mL` }] : []),
    { l: 'Neutrophils', v: i.anc, lo: 0, hi: 12000, cut: i.hasPct ? 4000 : 5200, t: `${i.anc.toLocaleString('en-US')} /µL` },
    { l: 'CRP', v: i.crp, lo: 0, hi: 100, cut: 20, t: `${i.crp} mg/L` }];
  return (
    <svg viewBox={`0 0 340 ${rows.length * 27 + 16}`} className="h-auto w-full" role="img" aria-label="Lab bars with cutoffs">
      <title>Markers against their cutoffs</title>
      {rows.map((r, k) => { const f = clamp((r.v - r.lo) / (r.hi - r.lo), 0.02, 1); const c = (r.cut - r.lo) / (r.hi - r.lo); const hot = r.v > r.cut; const y = 6 + k * 27; return (
        <g key={r.l}>
          <text x={4} y={y + 13} fontSize={11} fill="currentColor">{r.l}</text>
          <rect x={88} y={y + 2} width={156} height={15} rx={5} fill="currentColor" fillOpacity={0.1} />
          <rect x={88} y={y + 2} width={156 * f} height={15} rx={5} fill={hot ? RED : BLUE} />
          <line x1={88 + 156 * c} x2={88 + 156 * c} y1={y - 2} y2={y + 21} stroke="currentColor" strokeWidth={2} strokeDasharray="3 2" />
          <text x={250} y={y + 13} fontSize={11} fontWeight={700} fill={hot ? RED : 'currentColor'}>{r.t}{hot ? ' !' : ''}</text>
        </g>); })}
      <text x={88} y={rows.length * 27 + 13} fontSize={9.5} fill="currentColor" opacity={0.75}>dashed line = cutoff</text>
    </svg>
  );
}
function PickRow<T extends string>({ ask, v, set, opts, right, shown }: { ask: string; v: T | null; set: (x: T) => void; opts: { v: T; l: string }[]; right: T; shown: boolean }) {
  return (
    <div>
      <div className="mb-1 text-sm font-medium">{ask}</div>
      <div className="flex flex-wrap gap-1.5">{opts.map((o) => <Chip key={o.v} on={v === o.v} disabled={shown} tone={shown ? (o.v === right ? 'right' : o.v === v ? 'wrong' : undefined) : undefined} onClick={() => set(o.v)}>{o.l}</Chip>)}</div>
    </div>
  );
}
function InfantDesk() {
  const [seed, setSeed] = useState(1); const [lp, setLp] = useState<Do | null>(null); const [ab, setAb] = useState<Abx | null>(null); const [pl, setPl] = useState<Place | null>(null);
  const [shown, setShown] = useState(false); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
  const c = useMemo(() => infantCase(seed), [seed]); const p = infantPath(c); const ready = lp && ab && pl; const risk = ibiAt(c.day);
  const check = () => { setShown(true); setN((v) => v + 3); setOk((v) => v + (lp === p.lp ? 1 : 0) + (ab === p.abx ? 1 : 0) + (pl === p.place ? 1 : 0)); };
  const next = () => { setSeed((s) => s + 1); setLp(null); setAb(null); setPl(null); setShown(false); };
  return (
    <Frame id="infant-desk" title="Infant desk" sub="A new infant each time. Choose the tap, the drug and the place, then check." src={['fv-aap21', 'fv-choc', 'fv-ibi', 'fv-virus', 'fv-rsv']}>
      <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground"><span>Infant {seed}</span><span aria-live="polite">{ok} of {n} choices right</span></div>
      <div className="rounded-xl border-2 border-dashed p-3 text-sm">
        <b>{c.name}, {c.day} days old, term.</b> {c.temp.toFixed(1)} °C ({round(c.temp * 1.8 + 32, 1)} °F) by rectum. {c.story[0].toUpperCase() + c.story.slice(1)}. Urine by catheter: <b>{c.urine ? 'white cells and nitrite' : 'clean'}</b>.{c.virus ? ` Nose swab: ${c.virus}.` : ''} Spinal fluid not taken yet.
      </div>
      <div className="mt-2"><LabBars i={c} /></div>
      <div className="mt-2 grid gap-3">
        <PickRow<Do> shown={shown} ask="Spinal tap?" v={lp} set={setLp} right={p.lp} opts={[{ v: 'yes', l: 'Do it' }, { v: 'offer', l: 'Discuss, optional' }, { v: 'no', l: 'Not needed' }]} />
        <PickRow<Abx> shown={shown} ask="Antibiotic now?" v={ab} set={setAb} right={p.abx} opts={[{ v: 'iv', l: 'IV course' }, { v: 'dose', l: 'Ceftriaxone, then recheck' }, { v: 'oral', l: 'By mouth' }, { v: 'none', l: 'None' }]} />
        <PickRow<Place> shown={shown} ask="Where?" v={pl} set={setPl} right={p.place} opts={[{ v: 'hospital', l: 'Hospital' }, { v: 'either', l: 'Hospital or home' }, { v: 'home', l: 'Home' }]} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button disabled={!ready || shown} onClick={check}>Check</Button>
        <Button variant="outline" onClick={next}><Shuffle className="h-4 w-4" /> Next infant</Button>
      </div>
      {shown && (
        <div className="fade-in mt-3">
          <Verdict tone={lp === p.lp && ab === p.abx && pl === p.place ? 'ok' : 'warn'} title={`${p.band}: ${PLACE[p.place].toLowerCase()}`}>
            <Bullets items={[...p.why, ...(risk === null ? [] : [`At this age about ${risk.toFixed(1)}% of febrile infants have bacteremia or bacterial meningitis.`]), ...(c.virus ? [c.virus === 'rhinovirus' ? 'Rhinovirus lowers the risk little: it stays in the nose for weeks after a cold.' : `${c.virus} lowers the risk but does not remove it: with RSV, 5.4% still had a urinary infection against 10.1% without.`] : [])]} />
          </Verdict>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 1c. infant doses ───────────── */
function InfantDoses() {
  const [day, setDay] = useState(14); const [kg, setKg] = useState(3.6); const [cns, setCns] = useState(true); const [j, setJ] = useState(false); const [h, setH] = useState(true);
  const list = infantDoses(day, kg, cns, j, h);
  return (
    <Frame id="infant-doses" title="First doses under 60 days" sub="Age changes the interval; spinal fluid changes the dose." src={['fv-mercy', 'fv-chop', 'fv-ctx', 'fv-acv']}>
      <Presets onPick={(v: [number, number, boolean, boolean, boolean]) => { setDay(v[0]); setKg(v[1]); setCns(v[2]); setJ(v[3]); setH(v[4]); }} items={[{ l: 'Day 5, 3.2 kg', v: [5, 3.2, true, true, true] }, { l: 'Day 25, no tap signs', v: [25, 4, false, false, false] }, { l: 'Day 45, meningitis', v: [45, 5, true, false, false] }]} />
      <div className="grid gap-4 sm:grid-cols-[1fr_240px]">
        <div className="min-w-0 space-y-3">
          <Slider label="Age" value={day} min={0} max={60} unit=" days" onChange={setDay} />
          <Slider label="Weight" value={kg} min={2} max={7} step={0.1} unit=" kg" onChange={setKg} />
          <Toggle label="Meningitis possible" on={cns} onChange={setCns} hint="Cells in the fluid, no tap yet, or ill" />
          {day <= 28 && <Toggle label="Jaundice, or calcium in the drip" on={j} onChange={setJ} hint="Bars ceftriaxone in the first 28 days" />}
          <Toggle label="Herpes possible" on={h} onChange={setH} />
        </div>
        <DoseDial rows={list.filter((d) => !d.drug.startsWith('or')).map((d) => ({ name: d.drug, every: d.every }))} title="Dose times over 24 hours" />
      </div>
      <ul className="mt-3 space-y-2" aria-live="polite">
        {list.map((d) => (
          <li key={d.drug} className="rounded-xl border p-3 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3"><b>{d.drug}</b><b className="text-base tabular-nums">{d.mg} mg {d.route}, every {d.every} h</b></div>
            <div className="text-muted-foreground">{d.drug === 'Ceftriaxone' && d.every === 12 ? `50 mg/kg x ${kg} kg` : `${d.perKg} x ${kg} kg`} = {d.mg} mg. {d.note}.</div>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-muted-foreground">These are starting doses for term infants from children's hospital tables, which differ a little: check yours. Cefotaxime 50 mg/kg replaces ceftazidime where your pharmacy has it. {day <= 28 ? 'Ceftriaxone pushes bilirubin off albumin and forms crystals with calcium.' : 'After 28 days ceftriaxone is the base.'}</p>
    </Frame>
  );
}

/* ───────────── 2a. fever by day ───────────── */
const RANK: Record<Rank, { l: string; c: string; m: string }> = { act: { l: 'Act now', c: RED, m: '!' }, test: { l: 'Test', c: AMBER, m: '?' }, watch: { l: 'Keep in mind', c: BLUE, m: 'o' }, far: { l: 'Unlikely', c: 'hsl(220 8% 55%)', m: '-' } };
const SIGNS: { v: Sign; l: string }[] = [{ v: 'eyes', l: 'Red eyes, no pus' }, { v: 'mouth', l: 'Red cracked lips' }, { v: 'rash', l: 'Blotchy rash' }, { v: 'limbs', l: 'Swollen hands or feet' }, { v: 'node', l: 'Neck node 1.5 cm' }, { v: 'cough', l: 'Cough and runny nose' }, { v: 'gut', l: 'Belly pain, vomiting' }, { v: 'limp', l: 'Will not use a limb' }, { v: 'neck', l: 'Stiff neck' }, { v: 'petechiae', l: 'Non-blanching spots' }, { v: 'shock', l: 'Cold, slow refill' }, { v: 'travel', l: 'Back from the tropics' }, { v: 'nomeasles', l: 'No measles vaccine' }, { v: 'covid', l: 'COVID-19 in 60 days' }, { v: 'tick', l: 'Tick or tall grass' }];
function FeverDays() {
  const [day, setDay] = useState(5); const [age, setAge] = useState(30); const [s, setS] = useState<Sign[]>(['eyes', 'rash', 'mouth', 'limbs']); const [open, setOpen] = useState<string | null>(null);
  const list = feverDx(day, age, s); const x = (d: number) => 122 + ((d - 1) / 13) * 206; const sel = list.find((d) => d.id === open) ?? list[0];
  const flip = (v: Sign) => { setOpen(null); setS((o) => (o.includes(v) ? o.filter((q) => q !== v) : [...o, v])); };
  return (
    <Frame id="fever-days" title="What enters the list, day by day" sub="Move the day and add signs. Rows climb as they become likely." src={['fv-kd24', 'fv-aafpkd', 'fv-misc', 'fv-measles', 'fv-malaria', 'fv-rmsf', 'fv-nice143']}>
      <Presets onPick={(v: [number, number, Sign[]]) => { setDay(v[0]); setAge(v[1]); setS(v[2]); setOpen(null); }} items={[{ l: 'Day 5, four features', v: [5, 30, ['eyes', 'rash', 'mouth', 'limbs']] }, { l: 'Infant, day 7, nothing else', v: [7, 5, []] }, { l: 'Cough then rash', v: [4, 60, ['cough', 'eyes', 'rash', 'nomeasles']] }, { l: 'Back from Ghana', v: [3, 96, ['travel', 'gut']] }]} />
      <svg viewBox={`0 0 340 ${list.length * 25 + 44}`} className="h-auto w-full" role="img" aria-label="Diseases against day of fever">
        <title>{`Day ${day} of fever: ${list.filter((d) => d.rank === 'act' || d.rank === 'test').map((d) => d.name).join(', ')}`}</title>
        {list.map((d, k) => { const c = RANK[d.rank]; const y = 8 + k * 25; const faint = d.rank === 'far'; return (
          <g key={d.id} opacity={faint ? 0.5 : 1} onClick={() => setOpen(d.id)} className="cursor-pointer">
            <circle cx={9} cy={y + 9} r={7.5} fill={c.c} /><text x={9} y={y + 13} fontSize={11} fontWeight={700} textAnchor="middle" fill="#fff">{c.m}</text>
            <text x={20} y={y + 13} fontSize={10.5} fontWeight={d.rank === 'act' ? 700 : 500} fill="currentColor">{d.name}</text>
            <rect x={x(1)} y={y + 3} width={206} height={13} rx={5} fill="currentColor" fillOpacity={0.07} />
            <rect x={x(d.from)} y={y + 3} width={Math.max(8, x(d.to) - x(d.from))} height={13} rx={5} fill={c.c} fillOpacity={faint ? 0.35 : 0.75} />
          </g>); })}
        <line x1={x(day)} x2={x(day)} y1={4} y2={list.length * 25 + 14} stroke="currentColor" strokeWidth={2.2} />
        {[1, 3, 5, 7, 10, 14].map((d) => <text key={d} x={x(d)} y={list.length * 25 + 27} fontSize={10} textAnchor="middle" fill="currentColor" fontWeight={d === day ? 700 : 400}>{d}</text>)}
        <text x={x(7.5)} y={list.length * 25 + 40} fontSize={10} textAnchor="middle" fill="currentColor">day of fever</text>
      </svg>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <Slider label="Day of fever" value={day} min={1} max={14} onChange={(v) => { setDay(v); setOpen(null); }} />
        <Slider label="Age" value={age} min={3} max={192} step={1} unit=" months" onChange={(v) => { setAge(v); setOpen(null); }} hint={age >= 24 ? `${round(age / 12, 1)} years` : undefined} />
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">{SIGNS.map((q) => <Chip key={q.v} on={s.includes(q.v)} onClick={() => flip(q.v)}>{q.l}</Chip>)}</div>
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Pick a row to read">{list.filter((d) => d.rank !== 'far').map((d) => <button key={d.id} type="button" onClick={() => setOpen(d.id)} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium', sel.id === d.id && 'border-primary bg-primary/10')}><span style={{ color: RANK[d.rank].c }}>{RANK[d.rank].l}:</span> {d.name}</button>)}</div>
      <div className="mt-3"><Verdict tone={sel.rank === 'act' ? 'stop' : sel.rank === 'test' ? 'warn' : 'info'} title={`${sel.name}: ${RANK[sel.rank].l.toLowerCase()}`}><p>{sel.why}</p><p className="mt-1"><b>Next:</b> {sel.next}</p></Verdict></div>
      <p className="mt-2 text-sm text-muted-foreground">Kawasaki count: {kdCount(s)} of 5. The bars show the usual window of each disease, not a probability.</p>
    </Frame>
  );
}

/* ───────────── 2b. special host ───────────── */
interface Host { id: string; name: string; why: string; bugs: string[]; min: number; limit: string; doses: { d: string; per: number; max: number; add?: string }[]; adult: string; next: string }
const HOSTS: Host[] = [
  { id: 'fn', name: 'Low neutrophils after chemotherapy', why: 'Few white cells means little pus, few signs and fast sepsis. Fever counts at 38.3 °C (101 °F) once, or 38.0 °C for an hour.', bugs: ['Pseudomonas', 'E. coli, Klebsiella', 'Staphylococcus, viridans streptococcus'], min: 60, limit: 'within 60 minutes; far sooner if unstable', doses: [{ d: 'Cefepime IV', per: 50, max: 2000, add: 'every 8 h' }], adult: 'Cefepime 2 g IV every 8 hours. A MASCC score of 21 or more may allow home care after discussion with oncology.', next: 'Culture every lumen. No rectal temperature. X-ray only with chest signs. Unstable: meropenem 40 mg/kg (max 2 g) plus vancomycin 20 mg/kg.' },
  { id: 'scd', name: 'Sickle cell disease', why: 'The spleen stops working in infancy, so pneumococcus in the blood is not cleared.', bugs: ['Pneumococcus', 'Haemophilus influenzae b', 'Salmonella'], min: 60, limit: 'within 60 minutes of triage', doses: [{ d: 'Ceftriaxone IV', per: 75, max: 2000, add: 'once, then review' }], adult: 'Ceftriaxone 2 g IV.', next: 'CBC, reticulocytes, culture. Feel the spleen. Film for cough, chest pain or low oxygen: acute chest syndrome. Home only if over 12 months, well, under 40 °C, stable counts and a sure recheck.' },
  { id: 'asp', name: 'No spleen', why: 'Overwhelming infection can kill within hours: 38 to 39% die.', bugs: ['Pneumococcus', 'Meningococcus, Hib', 'Capnocytophaga after a dog bite', 'Babesia, malaria'], min: 15, limit: 'at once: before any test', doses: [{ d: 'Ceftriaxone IV', per: 50, max: 2000, add: 'every 12 h' }, { d: 'Vancomycin IV', per: 15, max: 2000, add: 'every 6 h' }], adult: 'Ceftriaxone 2 g IV every 12 hours plus vancomycin 25 to 30 mg/kg once, then by level.', next: 'If they carry a standby antibiotic, they take it on the way in. Admit.' },
  { id: 'line', name: 'Central line', why: 'Fever with a line is bloodstream infection until cultures say no. Rigors after a flush are the giveaway.', bugs: ['Staphylococcus', 'Gram-negative rods', 'Candida'], min: 60, limit: 'within 60 minutes', doses: [{ d: 'Cefepime IV', per: 50, max: 2000, add: 'every 8 h' }, { d: 'Vancomycin IV', per: 15, max: 2000, add: 'every 6 h' }], adult: 'Vancomycin plus cefepime 2 g IV. Add an antifungal only for clear risk.', next: 'Culture from each lumen and from a vein. Shock: take the line out once there is other access.' },
  { id: 'trav', name: 'Back from a malaria area', why: 'Falciparum malaria can turn from walking to coma in a day, and children vomit and cough with it, so it looks like something else.', bugs: ['Plasmodium falciparum', 'Typhoid', 'Dengue', 'Meningococcus'], min: 60, limit: 'smear result within hours; severe: treat at once', doses: [{ d: 'Artesunate IV if severe', per: 2.4, max: 1000, add: 'at 0, 12 and 24 h' }], adult: 'Artesunate 2.4 mg/kg IV at 0, 12 and 24 hours for any severe sign or 5% parasites or more.', next: 'Three smears 12 to 24 hours apart before you exclude it. CDC malaria hotline 770-488-7788. Severe signs: coma, hemoglobin under 7, kidney injury, acidosis, shock, lung injury, bleeding, jaundice with another sign.' },
  { id: 'unimm', name: 'Not immunized', why: 'Vaccines cut occult bacteremia to about 1 in 400. Without them the old risk is back.', bugs: ['Pneumococcus', 'Haemophilus influenzae b', 'Measles'], min: 120, limit: 'no fixed limit: test on this visit', doses: [], adult: 'No standard adult rule.', next: 'Lower the threshold for urine, blood count, culture and film. No single national rule exists; many units add blood tests at 39 °C with fewer than 2 or 3 doses. Offer the vaccines today.' },
];
function HostClock({ min }: { min: number }) {
  const a = Math.min(1, min / 60) * Math.PI * 2; const big = min >= 60; const ex = 75 + Math.sin(a) * 52, ey = 75 - Math.cos(a) * 52;
  return (
    <svg viewBox="0 0 150 150" className="mx-auto h-auto w-full max-w-[170px]" role="img" aria-label="Time limit">
      <title>{min > 60 ? 'No fixed time limit' : `Antibiotic limit ${min} minutes`}</title>
      <circle cx={75} cy={75} r={62} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeWidth={2} />
      {min <= 60 && (big ? <circle cx={75} cy={75} r={52} fill={AMBER} fillOpacity={0.45} /> : <path d={`M75,75 L75,23 A52,52 0 0 1 ${ex.toFixed(1)},${ey.toFixed(1)}Z`} fill={RED} fillOpacity={0.65} />)}
      {Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * Math.PI * 2; return <line key={i} x1={75 + Math.sin(t) * 62} y1={75 - Math.cos(t) * 62} x2={75 + Math.sin(t) * 55} y2={75 - Math.cos(t) * 55} stroke="currentColor" strokeWidth={i % 3 ? 1 : 2.4} />; })}
      <text x={75} y={73} fontSize={22} fontWeight={800} textAnchor="middle" fill="currentColor">{min > 60 ? 'today' : min}</text>
      <text x={75} y={89} fontSize={11} textAnchor="middle" fill="currentColor">{min > 60 ? 'no set limit' : min < 60 ? 'minutes or less' : 'minutes'}</text>
    </svg>
  );
}
function SpecialHost() {
  const [id, setId] = useState('fn'); const [kg, setKg] = useState(20); const h = HOSTS.find((q) => q.id === id) ?? HOSTS[0]; const adult = kg >= 50;
  return (
    <Frame id="special-host" title="Fever in a host with a gap in the defense" sub="Pick the host: the clock, the germs, the first drug." src={['fv-fn23', 'fv-chocfn', 'fv-acpfn', 'fv-scdok', 'fv-aspl', 'fv-malaria', 'fv-malariacdc', 'fv-ob']}>
      <div className="flex flex-wrap gap-1.5">{HOSTS.map((q) => <Chip key={q.id} on={q.id === id} onClick={() => setId(q.id)}>{q.name}</Chip>)}</div>
      <div className="mt-3 grid items-center gap-3 sm:grid-cols-[170px_1fr]">
        <HostClock min={h.min} />
        <div className="min-w-0 space-y-2 text-sm">
          <p>{h.why}</p>
          <div className="flex flex-wrap gap-1.5">{h.bugs.map((b) => <span key={b} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium italic">{b}</span>)}</div>
          <p><b>Drug in:</b> {h.limit}.</p>
        </div>
      </div>
      <div className="mt-3"><Slider label="Weight" value={kg} min={5} max={90} unit=" kg" onChange={setKg} hint={adult ? 'Adult-size: adult doses shown' : 'Child doses by weight'} /></div>
      <div className="mt-3 space-y-2" aria-live="polite">
        {!adult && h.doses.map((d) => { const mg = d.per < 5 ? round(kg * d.per, 1) : capDose(kg, d.per, d.max); return <div key={d.d} className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-xl border p-3 text-sm"><span><b>{d.d}</b> {d.per} mg/kg x {kg} kg{kg * d.per > d.max ? `, capped at ${d.max.toLocaleString('en-US')} mg` : ''}</span><b className="text-base tabular-nums">{mg.toLocaleString('en-US')} mg {d.add}</b></div>; })}
        {adult && <div className="rounded-xl border p-3 text-sm"><b>{h.adult}</b></div>}
      </div>
      <div className="mt-3"><Verdict tone={h.min <= 15 ? 'stop' : h.min <= 60 ? 'warn' : 'info'} title="With the first dose">{h.next}</Verdict></div>
      <p className="mt-2 text-sm text-muted-foreground">Any infected patient in shock: <Go id="sepsis">Sepsis and septic shock</Go>.</p>
    </Frame>
  );
}

/* ───────────── 2c. antipyretic ───────────── */
function Syringe({ ml }: { ml: number }) {
  const cap = ml <= 2.5 ? 2.5 : ml <= 5 ? 5 : ml <= 10 ? 10 : 25; const f = clamp(ml / cap, 0, 1); const L = 220; const step = cap <= 2.5 ? 0.5 : cap <= 5 ? 1 : cap <= 10 ? 2 : 5;
  return (
    <svg viewBox="0 0 340 92" className="h-auto w-full" role="img" aria-label="Oral syringe filled to the dose">
      <title>{`${ml} mL drawn up, scale 0 to ${cap} mL`}</title>
      <path d="M40,34 h-14 v-5 h-14 v18 h14 v-5 h14z" fill="currentColor" fillOpacity={0.35} />
      <rect x={40} y={20} width={L} height={36} rx={5} fill="currentColor" fillOpacity={0.06} stroke="currentColor" strokeWidth={1.6} />
      <rect x={42} y={22} width={Math.max(0, (L - 4) * f)} height={32} rx={3} fill={PINK} fillOpacity={0.75} />
      <rect x={42 + (L - 4) * f} y={21} width={8} height={34} rx={2} fill="currentColor" />
      <path d={`M${50 + (L - 4) * f},38 H318 M318,24 V52`} stroke="currentColor" strokeWidth={5} strokeOpacity={0.45} fill="none" />
      {Array.from({ length: Math.round(cap / step) + 1 }, (_, i) => { const x = 42 + ((L - 4) * i * step) / cap; return <g key={i}><line x1={x} x2={x} y1={56} y2={63} stroke="currentColor" /><text x={x} y={75} fontSize={11} textAnchor="middle" fill="currentColor">{round(i * step, 1)}</text></g>; })}
      <text x={150} y={89} fontSize={10.5} textAnchor="middle" fill="currentColor">mL</text>
    </svg>
  );
}
function AntipyreticDose() {
  const [age, setAge] = useState(18); const [kg, setKg] = useState(11); const [p, setP] = useState<Product>('apap');
  const r = antipyretic(kg, age, p);
  return (
    <Frame id="antipyretic-dose" title="Fever medicine in mL" sub="The bottle matters as much as the drug. Weight bands of two US children's hospitals." src={['fv-choa', 'fv-umich', 'fv-akh', 'fv-nice143']}>
      <Presets onPick={(v: [number, number, Product]) => { setAge(v[0]); setKg(v[1]); setP(v[2]); }} items={[{ l: '4 months, 6.5 kg', v: [4, 6.5, 'apap'] }, { l: '9 months, infant drops', v: [9, 9, 'ibudrops'] }, { l: '6 years, 20 kg', v: [72, 20, 'ibu'] }]} />
      <Segmented<Product> label="Bottle" value={p} onChange={setP} options={[{ v: 'apap', l: 'Acetaminophen liquid' }, { v: 'ibu', l: 'Ibuprofen children' }, { v: 'ibudrops', l: 'Ibuprofen infant drops' }]} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Age" value={age} min={1} max={144} unit=" months" onChange={setAge} hint={age >= 24 ? `${round(age / 12, 1)} years` : undefined} />
        <Slider label="Weight" value={kg} min={4} max={43} step={0.5} unit=" kg" onChange={setKg} hint={`${Math.round(kg * 2.205)} lb`} />
      </div>
      {r ? (
        <div className="mt-3" aria-live="polite">
          <Syringe ml={r.ml} />
          <div className="grid grid-cols-3 gap-2"><Stat label={STRENGTH[p].label} value={`${round(r.ml, 2)} mL`} tone={PINK} /><Stat label="Dose" value={`${r.mg} mg`} /><Stat label="Per kg" value={<span className="text-base">{r.perKg} mg/kg</span>} /></div>
          <div className="mt-3"><Verdict tone="ok" title={`Every ${r.every[0]} to ${r.every[1]} hours if needed, at most ${r.maxDoses} times in 24 hours`}>{p === 'apap' ? 'Single doses are 10 to 15 mg/kg. Look for a second product with acetaminophen, such as a cold remedy.' : 'Single doses are 5 to 10 mg/kg. Avoid it with dehydration, kidney disease, bleeding or chickenpox. Infant drops are 2 times as strong as the children\'s bottle.'}</Verdict></div>
        </div>
      ) : (
        <div className="mt-3"><Verdict tone="stop" title="No dose from this chart">{p !== 'apap' && age < 6 ? 'Ibuprofen starts at 6 months.' : age < 3 ? 'Under 3 months a fever needs an examination before any medicine. It can hide the one sign.' : 'The weight is below the chart. Work the dose out with the pharmacist.'}</Verdict></div>
      )}
      <p className="mt-2 text-sm text-muted-foreground">Treat the child's distress, not the number. A fall in temperature after a dose does not tell a viral from a bacterial illness, and the medicine does not prevent febrile seizures.</p>
    </Frame>
  );
}

/* ───────────── 3a. sepsis run ───────────── */
const ACTS: { a: Act; l: string }[] = [{ a: 'culture', l: 'Blood cultures' }, { a: 'lactate', l: 'Lactate' }, { a: 'abx', l: 'Antibiotic' }, { a: 'bolus', l: 'Bolus' }, { a: 'up', l: 'Pressor up' }, { a: 'down', l: 'Pressor down' }, { a: 'source', l: 'Source control' }, { a: 'steroid', l: 'Hydrocortisone' }];
const MARKC: Partial<Record<Act, { c: string; t: string }>> = { culture: { c: BLUE, t: 'C' }, abx: { c: GREEN, t: 'A' }, bolus: { c: 'hsl(190 80% 40%)', t: 'F' }, up: { c: VIOLET, t: 'P' }, source: { c: PINK, t: 'S' }, steroid: { c: AMBER, t: 'H' } };
function RefillPatch({ sec }: { sec: number }) {
  const c = useClock({ rate: 1, max: 9 }); const live = c.running || c.t > 0; const left = !live ? 0 : c.t < 0.8 ? 1 : clamp(1 - (c.t - 0.8) / sec, 0, 1); const done = live && left === 0;
  const mott = clamp((sec - 2.6) / 3, 0, 1);
  const lesions: Lesion[] = [
    ...(mott > 0 ? [[40, 36, 26], [96, 26, 22], [196, 44, 28], [212, 112, 26], [58, 122, 24], [140, 132, 22]].map(([x, y, r], i) => ({ k: 'macule' as const, hue: 'violet' as const, x, y, r, s: 0.18 + 0.4 * mott, irr: 0.6, seed: i + 3, soft: true })) : []),
    ...(left > 0 ? [{ k: 'macule' as const, hue: 'pale' as const, x: 120, y: 80, r: 27, s: 0.25 + 0.75 * left, irr: 0.05, soft: true }] : [])];
  return (
    <div className="min-w-0">
      <SkinPatch lesions={lesions} title={`Skin over the breastbone, refill ${sec} seconds`} w={240} h={150} />
      <div className="mt-1.5 flex items-center justify-between gap-2 text-sm">
        <Button variant="soft" onClick={() => { c.setT(0); c.setRunning(true); }}><Hand className="h-4 w-4" /> Press 5 s, let go</Button>
        <span className="text-right tabular-nums" aria-live="polite">{!live ? 'refill not checked' : done ? <b style={{ color: sec > 3 ? RED : GREEN }}>{sec} s</b> : 'counting'}</span>
      </div>
    </div>
  );
}
function SepsisRun() {
  const [who, setWho] = useState<Who>('adult'); const [evs, setEvs] = useState<Ev[]>([]); const c = useClock({ rate: 1.6, max: 180 }); const [lac, setLac] = useState<{ t: number; v: number } | null>(null);
  const t = Math.floor(c.t); const p = PTS[who]; const b = useMemo(() => sepsisBody(who, t, evs), [who, t, evs]); const end = t >= 180;
  const step = Math.floor(t / 5); const hist = useMemo(() => Array.from({ length: step + 1 }, (_, i) => [i * 5, sepsisBody(who, i * 5, evs).map] as [number, number]), [who, step, evs]);
  const has = (a: Act) => evs.some((e) => e.a === a);
  const order = (a: Act) => { if (end) return; if (a === 'lactate') setLac({ t, v: b.lactate }); setEvs((o) => [...o, { at: t, a }]); };
  const reset = (w: Who = who) => { setWho(w); setEvs([]); setLac(null); c.reset(); };
  const marks = end ? sepsisGrade(who, evs) : []; const good = marks.filter((m) => m.ok).length;
  const busy = evs.some((e) => e.a === 'bolus' && t - e.at < 5);
  return (
    <Frame id="sepsis-run" title="Three hours of septic shock" sub="You run the bed. Time costs, fluid helps then floods, pressors squeeze." src={['fv-ssc26', 'fv-sscumem', 'fv-sscped', 'fv-arise', 'fv-clovers', 'fv-andromeda']}>
      <Segmented<Who> value={who} onChange={(w) => reset(w)} options={[{ v: 'adult', l: 'Adult, 72 years' }, { v: 'child', l: 'Child, 5 years' }]} label="Patient" />
      <p className="mt-2 rounded-xl border-2 border-dashed p-3 text-sm"><b>{p.name}.</b> {p.story}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1.25fr_1fr]">
        <div className="min-w-0"><Monitor v={{ hr: b.hr, sbp: b.sbp, dbp: b.dbp, spo2: b.spo2, rr: b.rr, tempC: b.temp, gcs: b.gcs }} alarm={{ bp: b.map < p.target, spo2: b.spo2 < 92, hr: b.hr > (who === 'adult' ? 120 : 140) }} /></div>
        <RefillPatch key={who} sec={b.refill} />
      </div>
      <div className="mt-2"><ToneBar /></div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button onClick={() => c.setRunning(!c.running)} disabled={end}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Run</>}</Button>
        <Button variant="soft" disabled={end} onClick={() => c.setT((v) => Math.min(180, v + 10))}><FastForward className="h-4 w-4" /> 10 min</Button>
        <Button variant="outline" onClick={() => reset()}><RotateCcw className="h-4 w-4" /> New run</Button>
        <span className="text-sm font-semibold tabular-nums">{t} of 180 min</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {ACTS.map((q) => <Chip key={q.a} on={!['bolus', 'up', 'down'].includes(q.a) && has(q.a)} disabled={end || (['culture', 'abx', 'source', 'steroid'].includes(q.a) && has(q.a)) || (q.a === 'bolus' && busy) || (q.a === 'down' && b.press <= 0) || (q.a === 'up' && b.press >= 0.6)} onClick={() => order(q.a)}>{q.a === 'bolus' ? `Bolus ${who === 'adult' ? 500 : bolusMl(p.kg)} mL` : q.a === 'source' ? p.fix : q.l}</Chip>)}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Fluid" value={<span className="text-base">{b.fluid} mL ({round(b.fluid / p.kg)} mL/kg)</span>} />
        <Stat label={who === 'adult' ? 'Norepinephrine' : 'Epinephrine or norepinephrine'} value={<span className="text-base">{b.press.toFixed(2)} mcg/kg/min</span>} tone={VIOLET} />
        <Stat label="Last lactate" value={<span className="text-base">{lac ? `${lac.v} mmol/L at ${lac.t} min` : 'not sent'}</span>} tone={lac && lac.v > 2 ? RED : undefined} />
        <Stat label="Mean pressure / target" value={`${b.map} / ${p.target}`} tone={b.map < p.target ? RED : GREEN} />
      </div>
      <div className="mt-2">
        <Plot w={360} h={190} x={[0, 180]} y={[25, 100]} xTicks={[0, 30, 60, 90, 120, 150, 180]} yTicks={[40, 60, 80, 100]} xLabel="minutes since you met the patient" yLabel="mean pressure, mm Hg" title="Mean pressure over time">
          {(sx, sy) => (
            <g>
              <line x1={sx(0)} x2={sx(180)} y1={sy(p.target)} y2={sy(p.target)} stroke={GREEN} strokeDasharray="5 4" strokeWidth={1.5} />
              <line x1={sx(60)} x2={sx(60)} y1={sy(100)} y2={sy(25)} stroke={AMBER} strokeWidth={1.5} /><text x={sx(62)} y={sy(95)} fontSize={10} fill="currentColor">1 hour</text>
              <path d={pathOf([...hist, [t, b.map]], sx, sy)} fill="none" stroke={RED} strokeWidth={2.4} strokeLinejoin="round" />
              <circle cx={sx(t)} cy={sy(b.map)} r={4} fill={RED} />
              {evs.map((e, i) => { const m = MARKC[e.a]; return m ? <g key={i} transform={`translate(${sx(e.at).toFixed(1)} ${(sy(30) - (i % 3) * 13).toFixed(1)})`}><circle r={6.5} fill={m.c} /><text y={3.4} fontSize={9.5} fontWeight={700} textAnchor="middle" fill="#fff">{m.t}</text></g> : null; })}
            </g>
          )}
        </Plot>
        <p className="text-xs text-muted-foreground">C cultures, A antibiotic, F fluid, P pressor step, S source control, H hydrocortisone. A teaching model, not a predictor.</p>
      </div>
      {!end && t > 0 && b.spo2 < 92 && <div className="mt-2"><Verdict tone="stop" title="The lungs are filling">Saturation falls and breathing speeds up: no more fluid. Hold pressure with the pressor.</Verdict></div>}
      {!end && t >= 45 && !has('abx') && <div className="mt-2"><Verdict tone="warn" title="No antibiotic yet">In shock the limit is one hour.</Verdict></div>}
      {end && (
        <div className="fade-in mt-3">
          <Verdict tone={good >= 7 ? 'ok' : good >= 5 ? 'warn' : 'stop'} title={`Debrief: ${good} of ${marks.length} met. Pressure ${b.map}, refill ${b.refill} s, lactate ${b.lactate} mmol/L`}>
            <ul className="mt-1 space-y-1.5">{marks.map((m) => <li key={m.what} className="flex gap-2"><b style={{ color: m.ok ? GREEN : RED }}>{m.ok ? 'Yes' : 'No'}</b><span><b>{m.what}.</b> {m.why}</span></li>)}</ul>
          </Verdict>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 3b. Phoenix ───────────── */
const PHX0: Phx = { band: 4, sf: 260, support: true, vent: false, map: 45, lact: 4, vaso: 0, plt: 160, inr: 1.2, dd: false, fib: false, gcs: 14, fixed: false };
function Dots({ x, y, n, max, c }: { x: number; y: number; n: number; max: number; c: string }) {
  return <g>{Array.from({ length: max }, (_, i) => <circle key={i} cx={x + i * 13} cy={y} r={5} fill={i < n ? c : 'none'} stroke={i < n ? c : 'currentColor'} strokeOpacity={i < n ? 1 : 0.5} strokeWidth={1.4} />)}</g>;
}
function PhoenixArt({ r }: { r: ReturnType<typeof phoenix> }) {
  const lit = (n: number) => (n ? 0.85 : 0.22);
  const Box = (x: number, y: number, name: string, n: number, max: number, c: string, art: ReactNode) => (
    <g key={name} transform={`translate(${x} ${y})`}>
      <rect width={162} height={74} rx={10} fill={c} fillOpacity={n ? 0.13 : 0.04} stroke="currentColor" strokeOpacity={0.25} />
      <g transform="translate(34 36)" fillOpacity={lit(n)}>{art}</g>
      <text x={68} y={22} fontSize={12} fontWeight={700} fill="currentColor">{name}</text>
      <text x={68} y={41} fontSize={14} fontWeight={800} fill={n ? c : 'currentColor'}>{n} of {max}</text>
      <Dots x={73} y={57} n={n} max={max} c={c} />
    </g>
  );
  return (
    <svg viewBox="0 0 340 222" className="h-auto w-full" role="img" aria-label="Phoenix points by organ">
      <title>{`Phoenix score ${r.total} of 13`}</title>
      {Box(4, 4, 'Lungs', r.resp, 3, BLUE, <g fill={BLUE}><path d="M-3,-22 C-16,-22 -24,-4 -24,14 C-24,24 -8,22 -4,16Z" /><path d="M3,-22 C16,-22 24,-4 24,14 C24,24 8,22 4,16Z" /><rect x={-2} y={-30} width={4} height={20} /></g>)}
      {Box(174, 4, 'Circulation', r.cv, 6, RED, <path fill={RED} d="M0,24 C-26,6 -26,-18 -11,-20 C-4,-20 0,-14 0,-10 C0,-14 4,-20 11,-20 C26,-18 26,6 0,24Z" />)}
      {Box(4, 84, 'Clotting', r.coag, 2, AMBER, <path fill={AMBER} d="M0,-26 C10,-10 18,0 18,10 A18,18 0 0 1 -18,10 C-18,0 -10,-10 0,-26Z" />)}
      {Box(174, 84, 'Brain', r.neuro, 2, VIOLET, <path fill={VIOLET} d="M-22,4 C-28,-8 -18,-22 -6,-20 C2,-28 20,-22 20,-10 C28,-4 24,12 12,12 C10,20 2,22 2,14 C-8,18 -20,16 -22,4Z" />)}
      <text x={6} y={180} fontSize={11} fill="currentColor">Total {r.total} of 13</text>
      <rect x={6} y={186} width={328} height={14} rx={6} fill="currentColor" fillOpacity={0.1} />
      <rect x={6} y={186} width={(328 * r.total) / 13} height={14} rx={6} fill={r.shock ? RED : r.sepsis ? AMBER : GREEN} />
      <line x1={6 + (328 * 2) / 13} x2={6 + (328 * 2) / 13} y1={182} y2={205} stroke="currentColor" strokeWidth={2} /><text x={6 + (328 * 2) / 13} y={217} fontSize={10} textAnchor="middle" fill="currentColor">2 = sepsis</text>
    </svg>
  );
}
function PhoenixLab() {
  const [p, setP] = useState<Phx>(PHX0); const set = (q: Partial<Phx>) => setP((v) => ({ ...v, ...q })); const r = phoenix(p); const b = PHX_MAP[p.band];
  return (
    <Frame id="phoenix-lab" title="Phoenix: does this infected child have sepsis?" sub="Four organs, 13 points. Two points with infection is sepsis; one of them in the circulation is shock." src={['fv-phoenix', 'fv-phoenixfull']}>
      <Presets onPick={setP} items={[{ l: 'Pneumonia on high flow', v: { ...PHX0, map: 62, lact: 1.8 } }, { l: 'Meningococcal shock', v: { ...PHX0, band: 2, map: 34, lact: 7.4, vaso: 1, plt: 62, inr: 1.9, gcs: 10, support: false, sf: 420 } }, { l: 'Ventilated infant', v: { ...PHX0, band: 1, vent: true, sf: 170, map: 44, lact: 2, gcs: 10 } }]} />
      <PhoenixArt r={r} />
      <div className="mt-2"><Verdict tone={r.shock ? 'stop' : r.sepsis ? 'warn' : 'ok'} title={r.shock ? 'Septic shock' : r.sepsis ? 'Sepsis, not shock' : 'Criteria not met'}>{r.shock ? `Circulation points: ${[r.mapPt && `pressure ${r.mapPt}`, r.lac && `lactate ${r.lac}`, r.vas && `vasoactive drugs ${r.vas}`].filter(Boolean).join(', ')}. Death in hospital with shock was 10.8% in high-resource hospitals.` : r.sepsis ? 'Organ failure outside the circulation. Death in hospital was 7.1% in high-resource and 28.5% in low-resource hospitals across all Phoenix sepsis.' : `${r.total} point${r.total === 1 ? '' : 's'}. This does not clear the child: the score was built to name organ failure, not to catch sepsis early. Treat suspected sepsis before the points arrive.`}</Verdict></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Age band" value={p.band} min={0} max={5} onChange={(band) => set({ band })} hint={PHX_MAP[p.band].lab} />
        <Slider label="Mean pressure" value={p.map} min={12} max={90} unit=" mm Hg" onChange={(map) => set({ map })} hint={`1 point at ${b.two} to ${b.one}, 2 points under ${b.two}`} />
        <Slider label="Lactate" value={p.lact} min={0.5} max={15} step={0.1} unit=" mmol/L" onChange={(lact) => set({ lact })} hint="1 point from 5, 2 from 11" />
        <Slider label="Vasoactive drugs" value={p.vaso} min={0} max={3} onChange={(vaso) => set({ vaso })} hint="1 drug = 1, 2 or more = 2" />
        <Slider label="SpO2 / FiO2" value={p.sf} min={80} max={460} step={2} onChange={(sf) => set({ sf })} hint="Use only when SpO2 is 97% or less" />
        <Segmented value={p.vent ? 'v' : p.support ? 's' : 'n'} label="Breathing help" options={[{ v: 'n', l: 'None' }, { v: 's', l: 'Oxygen, flow' }, { v: 'v', l: 'Ventilator' }]} onChange={(v) => set({ vent: v === 'v', support: v !== 'n' })} />
        <Slider label="Platelets" value={p.plt} min={10} max={400} step={5} unit=" K/µL" onChange={(plt) => set({ plt })} hint="1 point under 100" />
        <Slider label="INR" value={p.inr} min={0.9} max={4} step={0.1} onChange={(inr) => set({ inr })} hint="1 point above 1.3" />
        <Toggle label="D-dimer over 2 mg/L FEU" on={p.dd} onChange={(dd) => set({ dd })} />
        <Toggle label="Fibrinogen under 100 mg/dL" on={p.fib} onChange={(fib) => set({ fib })} />
        <Slider label="GCS" value={p.gcs} min={3} max={15} onChange={(gcs) => set({ gcs })} hint="1 point at 10 or less" />
        <Toggle label="Both pupils fixed" on={p.fixed} onChange={(fixed) => set({ fixed })} hint="2 points" />
      </div>
      <div className="mt-3">
        <Plot w={360} h={196} x={[0, 6]} y={[10, 80]} yTicks={[20, 40, 60, 80]} title="Phoenix mean pressure cuts by age" yLabel="mean pressure, mm Hg" xLabel="age band">
          {(sx, sy) => (
            <g>
              {PHX_MAP.map((q, i) => <g key={q.lab}><rect x={sx(i) + 1} width={sx(1) - sx(0) - 2} y={sy(q.two)} height={sy(10) - sy(q.two)} fill={RED} fillOpacity={0.55} /><rect x={sx(i) + 1} width={sx(1) - sx(0) - 2} y={sy(q.one)} height={sy(q.two) - sy(q.one)} fill={AMBER} fillOpacity={0.5} /><text x={sx(i + 0.5)} y={sy(q.one) - 4} fontSize={10} textAnchor="middle" fill="currentColor">{q.one}</text><text x={sx(i + 0.5)} y={sy(10) + 12} fontSize={9.2} textAnchor="middle" fill="currentColor">{['<1 mo', '1-11 mo', '1 y', '2-4 y', '5-11 y', '12-17 y'][i]}</text></g>)}
              <circle cx={sx(p.band + 0.5)} cy={sy(clamp(p.map, 10, 80))} r={6.5} fill="currentColor" stroke="hsl(var(--background))" strokeWidth={2} />
            </g>
          )}
        </Plot>
        <p className="text-xs text-muted-foreground">Dot: this child. Amber band 1 point, red band 2 points.</p>
      </div>
    </Frame>
  );
}

/* ───────────── 3c. SOFA against SOFA-2 ───────────── */
const ORG0: Organs = { pf: 210, support: true, plt: 78, bili: 2.4, map: 62, ne: 0.15, second: false, gcs: 14, delirium: false, cr: 2.6, rrt: false };
function Sofa2Lab() {
  const [o, setO] = useState<Organs>(ORG0); const set = (q: Partial<Organs>) => setO((v) => ({ ...v, ...q })); const a = sofa1(o), b = sofa2(o);
  const rows: { l: string; k: 'resp' | 'cv' | 'cns' | 'cr' | 'bili' | 'plt'; why: string }[] = [
    { l: 'Lungs', k: 'resp', why: 'New steps at 300, 225, 150 and 75. High flow and mask pressure now count as support.' },
    { l: 'Circulation', k: 'cv', why: 'A little norepinephrine is no longer 3 or 4 points: up to 0.2 is 2, up to 0.4 is 3, above is 4; a second drug adds one.' },
    { l: 'Brain', k: 'cns', why: 'GCS 9 moves from 3 to 2 points. A drug for delirium scores 1 even at GCS 15.' },
    { l: 'Kidney', k: 'cr', why: 'Dialysis is 4 points. Creatinine alone stops at 3.' },
    { l: 'Liver', k: 'bili', why: 'The first step reaches up to 3 mg/dL, the second up to 6.' },
    { l: 'Platelets', k: 'plt', why: 'Higher cuts: 80 or less is 3, 50 or less is 4.' }];
  const diff = rows.filter((r) => a[r.k] !== b[r.k]);
  return (
    <Frame id="sofa2-lab" title="Old SOFA against SOFA-2" sub="One adult, two scores. See which organ moves." src={['fv-sofa2', 'fv-sofa2msd', 'fv-sepsis3', 'fv-sofa2guide']}>
      <Presets onPick={setO} items={[{ l: 'Low-dose pressor', v: ORG0 }, { l: 'Delirium, GCS 15', v: { ...ORG0, ne: 0, map: 78, gcs: 15, delirium: true, pf: 330, cr: 1, plt: 220, bili: 0.8 } }, { l: 'Two pressors, dialysis', v: { ...ORG0, ne: 0.3, second: true, rrt: true, cr: 4, pf: 120, plt: 45 } }]} />
      <svg viewBox="0 0 340 236" className="h-auto w-full" role="img" aria-label="Two scores by organ">
        <title>{`Old SOFA ${a.total}, SOFA-2 ${b.total}`}</title>
        <g fontSize={10} fill="currentColor"><rect x={90} y={4} width={10} height={9} fill="hsl(220 10% 55%)" /><text x={104} y={12}>SOFA, 1996</text><rect x={180} y={4} width={10} height={9} fill={PINK} /><text x={194} y={12}>SOFA-2, 2025</text></g>
        {[0, 1, 2, 3, 4].map((v) => <g key={v}><line x1={90 + v * 54} x2={90 + v * 54} y1={20} y2={214} stroke="currentColor" strokeOpacity={0.15} /><text x={90 + v * 54} y={228} fontSize={10} textAnchor="middle" fill="currentColor">{v}</text></g>)}
        {rows.map((r, i) => { const y = 24 + i * 32; const d = a[r.k] !== b[r.k]; return (
          <g key={r.k}>
            <text x={4} y={y + 16} fontSize={11.5} fontWeight={d ? 700 : 400} fill="currentColor">{r.l}</text>
            <rect x={90} y={y} width={Math.max(2, a[r.k] * 54)} height={11} rx={3} fill="hsl(220 10% 55%)" />
            <rect x={90} y={y + 13} width={Math.max(2, b[r.k] * 54)} height={11} rx={3} fill={PINK} />
            {d && <text x={332} y={y + 17} fontSize={12} fontWeight={800} textAnchor="end" fill={PINK}>{b[r.k] > a[r.k] ? `+${b[r.k] - a[r.k]}` : b[r.k] - a[r.k]}</text>}
          </g>); })}
      </svg>
      <div className="grid grid-cols-2 gap-2"><Stat label="SOFA total" value={`${a.total} of 24`} /><Stat label="SOFA-2 total" value={`${b.total} of 24`} tone={PINK} /></div>
      <div className="mt-3"><Verdict tone="info" title={diff.length ? `Moved: ${diff.map((d) => d.l.toLowerCase()).join(', ')}` : 'Same score in every organ'}><Bullets items={diff.length ? diff.map((d) => `${d.l}: ${d.why}`) : ['Move a slider near a cut to see where they part.']} /></Verdict></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="PaO2 / FiO2" value={o.pf} min={50} max={450} step={5} onChange={(pf) => set({ pf })} />
        <Toggle label="Ventilator, mask pressure or high flow" on={o.support} onChange={(support) => set({ support })} />
        <Slider label="Norepinephrine" value={o.ne} min={0} max={0.8} step={0.05} unit=" mcg/kg/min" onChange={(ne) => set({ ne })} />
        <Toggle label="Second pressor or inotrope" on={o.second} onChange={(second) => set({ second })} />
        <Slider label="Mean pressure" value={o.map} min={40} max={100} unit=" mm Hg" onChange={(map) => set({ map })} hint="Counts only without drugs" />
        <Slider label="GCS" value={o.gcs} min={3} max={15} onChange={(gcs) => set({ gcs })} />
        <Slider label="Creatinine" value={o.cr} min={0.5} max={7} step={0.1} unit=" mg/dL" onChange={(cr) => set({ cr })} />
        <Slider label="Platelets" value={o.plt} min={5} max={300} step={1} unit=" K/µL" onChange={(plt) => set({ plt })} />
        <Slider label="Bilirubin" value={o.bili} min={0.3} max={16} step={0.1} unit=" mg/dL" onChange={(bili) => set({ bili })} />
        <div className="grid gap-2"><Toggle label="Drug for delirium" on={o.delirium} onChange={(delirium) => set({ delirium })} /><Toggle label="Dialysis" on={o.rrt} onChange={(rrt) => set({ rrt })} /></div>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">Sepsis-3 still means infection plus a rise of 2 or more on the old SOFA. SOFA-2 predicts death slightly better (AUROC 0.79 against 0.77) and is for intensive care; no one has moved the sepsis definition to it yet. Urine output also scores in both but is left out here.</p>
    </Frame>
  );
}

/* ───────────── 3d. source hunt ───────────── */
function SourceHunt() {
  const [seed, setSeed] = useState(1); const [g, setG] = useState<Src | null>(null); const [n, setN] = useState(1); const [pts, setPts] = useState(0); const [max, setMax] = useState(0);
  const h = useMemo(() => hunt(seed), [seed]); const a = HUNT[h.src]; const kid = h.age < 12; const keys = Object.keys(HUNT) as Src[];
  const guess = (s: Src) => { if (g) return; setG(s); setMax((m) => m + 3); if (s === h.src) setPts((q) => q + (4 - n)); };
  const next = () => { setSeed((s) => s + 1); setG(null); setN(1); };
  return (
    <Frame id="source-hunt" title="Find the source" sub="Fewer clues, more points: 3, 2 or 1. The source picks the drug and who must cut or drain." src={['fv-ucd', 'fv-ssc26', 'fv-idsasti', 'fv-cps', 'fv-chocfn']}>
      <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground"><span>Patient {seed}</span><span aria-live="polite">{pts} of {max} points</span></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <p className="rounded-xl border-2 border-dashed p-3 text-sm"><b>{h.who}.</b> {h.story}</p>
          <ul className="mt-2 space-y-1 text-sm">{h.clues.slice(0, g ? 3 : n).map((c, i) => <li key={c} className="fade-in flex gap-2 rounded-lg bg-muted/60 px-2.5 py-1.5"><b className="text-muted-foreground">{i + 1}</b>{c}</li>)}</ul>
          {!g && n < 3 && <Button className="mt-2" variant="soft" onClick={() => setN((v) => Math.min(3, v + 1))}>Another clue</Button>}
          <div className="mt-3"><Monitor v={{ hr: h.hr, sbp: h.sbp, dbp: h.dbp, spo2: h.spo2, rr: h.rr, tempC: h.temp }} alarm={{ bp: true, spo2: h.spo2 < 92 }} seed={seed} /></div>
        </div>
        <div className="mx-auto w-full min-w-0 max-w-[300px]"><BodyMap age={h.age < 1 ? 'infant' : kid ? 'child' : 'adult'} marks={g ? { [a.region]: 1 } : {}} title={g ? `Source: ${a.name}` : 'Source hidden'} /></div>
      </div>
      <div className="mt-3 text-sm font-medium">Where is the infection?</div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">{keys.map((k) => <Chip key={k} on={g === k} disabled={!!g} tone={g ? (k === h.src ? 'right' : k === g ? 'wrong' : undefined) : undefined} onClick={() => guess(k)}>{HUNT[k].name}</Chip>)}</div>
      {g && (
        <div className="fade-in mt-3">
          <Verdict tone={g === h.src ? 'ok' : 'warn'} title={`${a.name}${g === h.src ? `: ${4 - n} point${4 - n === 1 ? '' : 's'}` : ''}`}><p><b>First dose:</b> {kid ? a.child : a.drug}.</p><p className="mt-1"><b>Source:</b> {a.control}</p>{kid && <p className="mt-1">Weight {h.kg} kg: a 10 mL/kg bolus is {bolusMl(h.kg)} mL.</p>}</Verdict>
          <Button className="mt-3" onClick={next}><Shuffle className="h-4 w-4" /> Next patient</Button>
        </div>
      )}
      <p className="mt-2 text-sm text-muted-foreground">First doses follow one US hospital's table; local resistance and past cultures change them. SSC 2026 suggests leaving anaerobic cover out unless the source calls for it: belly, pelvis, dying tissue, deep neck or brain abscess.</p>
    </Frame>
  );
}

/* ───────────── 4a. CSF reader ───────────── */
const tubeColor = (c: CsfCase, k: number) => { const red = k === 3 ? c.last : k === 0 ? c.rbc : c.rbc + ((c.last - c.rbc) * k) / 3; const r = clamp(Math.log10(Math.max(1, red)) / 5, 0, 1); return red > 400 ? `hsl(355 70% 45% / ${(0.25 + r * 0.6).toFixed(2)})` : c.wbc > 400 ? 'hsl(48 45% 72% / 0.9)' : c.prot > 150 ? 'hsl(48 85% 62% / 0.55)' : 'hsl(200 60% 82% / 0.45)'; };
function Tubes({ c }: { c: CsfCase }) {
  return (
    <svg viewBox="0 0 160 128" className="h-auto w-full" role="img" aria-label="Four tubes of spinal fluid">
      <title>{c.rbc > 400 ? (c.last < c.rbc / 2 ? 'Bloody fluid that clears from tube 1 to tube 4' : 'Faintly bloody fluid, the same in every tube') : c.wbc > 400 ? 'Cloudy fluid' : 'Clear fluid'}</title>
      {[0, 1, 2, 3].map((k) => (
        <g key={k} transform={`translate(${10 + k * 37} 8)`}>
          <rect x={-2} y={0} width={30} height={11} rx={3} fill="currentColor" fillOpacity={0.55} />
          <path d="M1,11 V76 A12,12 0 0 0 25,76 V11Z" fill="currentColor" fillOpacity={0.04} stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.4} />
          <path d="M2.4,34 V76 A10.6,10.6 0 0 0 23.6,76 V34Z" fill={tubeColor(c, k)} />
          {c.wbc > 400 && Array.from({ length: 9 }, (_, i) => <circle key={i} cx={5 + ((i * 7) % 17)} cy={40 + ((i * 11) % 40)} r={1.5} fill="hsl(45 30% 95%)" fillOpacity={0.9} />)}
          <text x={13} y={104} fontSize={12} textAnchor="middle" fill="currentColor">{k + 1}</text>
        </g>
      ))}
      <text x={80} y={122} fontSize={11} textAnchor="middle" fill="currentColor">tubes in order</text>
    </svg>
  );
}
const GRAM: Record<CsfCase['gram'], string> = { none: 'No organisms seen', 'diplo-pos': 'Gram-positive pairs, lancet shape', 'diplo-neg': 'Gram-negative pairs, kidney-bean shape', 'rods-neg': 'Gram-negative rods', 'cocci-pos': 'Gram-positive chains' };
function GramField({ c }: { c: CsfCase }) {
  const cells = Math.min(9, Math.round(Math.log10(c.wbc + 1) * 2.6)); const pm = Math.round((cells * c.neut) / 100); const pos = 'hsl(265 60% 42%)', neg = 'hsl(345 75% 55%)';
  const spot = (i: number, s: number) => { const a = i * 2.4 + s, r = 14 + ((i * 17 + s * 7) % 32); return [64 + Math.cos(a) * r, 60 + Math.sin(a) * r * 0.95]; };
  return (
    <svg viewBox="0 0 128 128" className="h-auto w-full" role="img" aria-label="Gram stain field">
      <title>{`${GRAM[c.gram]}; ${pm > cells / 2 ? 'mostly neutrophils' : cells ? 'mostly lymphocytes' : 'few cells'}`}</title>
      <circle cx={64} cy={60} r={56} fill="hsl(335 45% 93%)" stroke="currentColor" strokeWidth={2.4} />
      {Array.from({ length: cells }, (_, i) => { const [x, y] = spot(i, 1); return i < pm ? <g key={i}><circle cx={x} cy={y} r={8} fill="hsl(335 55% 80%)" />{[[-3, -2], [2.6, -2.6], [0.4, 3]].map(([a, b]) => <circle key={a} cx={x + a} cy={y + b} r={2.9} fill="hsl(335 55% 42%)" />)}</g> : <g key={i}><circle cx={x} cy={y} r={6} fill="hsl(335 55% 80%)" /><circle cx={x} cy={y} r={4.8} fill="hsl(335 50% 40%)" /></g>; })}
      {c.rbc > 400 && Array.from({ length: 12 }, (_, i) => { const [x, y] = spot(i, 4); return <circle key={`r${i}`} cx={x} cy={y} r={4} fill="hsl(355 60% 72%)" stroke="hsl(355 50% 55%)" strokeWidth={0.8} />; })}
      {c.gram !== 'none' && Array.from({ length: 9 }, (_, i) => { const [x, y] = spot(i, 3); const rot = (i * 47) % 180; return (
        <g key={`g${i}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot})`} fill={c.gram.endsWith('pos') ? pos : neg}>
          {c.gram === 'rods-neg' ? <rect x={-5} y={-1.6} width={10} height={3.2} rx={1.6} /> : c.gram === 'cocci-pos' ? [-6, -2, 2, 6].map((q) => <circle key={q} cx={q} cy={Math.abs(q) > 4 ? 1 : 0} r={2} />) : <><ellipse cx={-2.2} cy={0} rx={2.1} ry={c.gram === 'diplo-pos' ? 1.8 : 2.8} /><ellipse cx={2.2} cy={0} rx={2.1} ry={c.gram === 'diplo-pos' ? 1.8 : 2.8} /></>}
        </g>); })}
      <text x={64} y={126} fontSize={10.5} textAnchor="middle" fill="currentColor">Gram stain</text>
    </svg>
  );
}
function Strip({ label, v, unit, lo, hi, okLo, okHi, log }: { label: string; v: number; unit: string; lo: number; hi: number; okLo: number; okHi: number; log?: boolean }) {
  const f = (q: number) => clamp(log ? Math.log10(q + 1) / Math.log10(hi + 1) : (q - lo) / (hi - lo), 0, 1) * 194; const out = v > okHi || v < okLo;
  return (
    <svg viewBox="0 0 340 34" className="h-auto w-full" role="img" aria-label={`${label} ${v} ${unit}`}>
      <title>{`${label} ${v} ${unit}, usual ${okLo} to ${okHi}`}</title>
      <text x={2} y={20} fontSize={11.5} fill="currentColor">{label}</text>
      <rect x={84} y={9} width={194} height={14} rx={6} fill="currentColor" fillOpacity={0.09} />
      <rect x={84 + f(okLo)} y={9} width={Math.max(4, f(okHi) - f(okLo))} height={14} fill={GREEN} fillOpacity={0.35} />
      <path d={`M${(84 + f(v)).toFixed(1)},25 l-5,8 h10z M${(84 + f(v)).toFixed(1)},7 v17`} stroke={out ? RED : 'currentColor'} strokeWidth={2} fill={out ? RED : 'currentColor'} />
      <text x={336} y={20} fontSize={12} fontWeight={700} textAnchor="end" fill={out ? RED : 'currentColor'}>{v.toLocaleString('en-US')}</text>
    </svg>
  );
}
const CDX: Record<CsfDx, { l: string; why: string; next: string }> = {
  normal: { l: 'Normal', why: 'Cells, protein and glucose sit inside the limits for this age. Young infants normally have more cells and protein than adults.', next: 'Look for another source. A culture still runs, and early meningitis can show few cells.' },
  bacterial: { l: 'Bacterial', why: 'Many neutrophils, high protein, glucose under 40% of blood. The Gram stain names the germ in 60 to 90%, so a blank field does not exclude it.', next: 'Antibiotics at meningitis dose, dexamethasone if over 3 months and not yet too late, droplet room, call public health for meningococcus.' },
  viral: { l: 'Viral', why: 'Tens to hundreds of cells, mostly lymphocytes, glucose normal. Neutrophils may lead in the first day or two.', next: 'Enterovirus PCR. Continue antibiotics until you are sure, then stop. An awake, clear patient may go home.' },
  hsv: { l: 'Herpes', why: 'Lymphocytes plus red cells that do not clear from tube to tube, in a patient with a seizure, a focal sign or odd behavior.', next: 'Acyclovir now, before the PCR. MRI and EEG. A negative PCR in the first days is repeated at 3 to 7 days.' },
  tb: { l: 'Tuberculosis', why: 'Weeks of illness, lymphocytes, very high protein and low glucose, often with a cranial nerve palsy.', next: 'Large-volume fluid (repeat taps) for molecular test and culture, chest film, HIV test. Four drugs plus steroids: relative risk of death 0.75 with steroids.' },
  traumatic: { l: 'Bloody tap', why: 'Tens of thousands of red cells that fall from tube 1 to tube 4. About 1 white cell comes in with each 500 to 1,000 red cells.', next: 'Correct the count, but treat the young or ill infant until cultures are back.' },
};
function CsfReader() {
  const [seed, setSeed] = useState(1); const [g, setG] = useState<CsfDx | null>(null); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
  const [w, setW] = useState(60); const [r, setR] = useState(20); const [pr, setPr] = useState(120); const [ad, setAd] = useState(20);
  const c = useMemo(() => csfCase(seed), [seed]); const wl = wbcLimit(c.ageD), pl = proteinLimit(c.ageD); const ratio = round(c.gluc / c.serum, 2);
  const guess = (d: CsfDx) => { if (g) return; setG(d); setN((v) => v + 1); if (d === c.dx) setOk((v) => v + 1); };
  const c5 = correctedWbc(w, r * 1000, 500), c9 = correctedWbc(w, r * 1000, 877), cp = correctedProtein(pr, r * 1000), lim = wbcLimit(ad);
  return (
    <Frame id="csf-reader" title="Read the spinal fluid" sub="Endless taps. Look at the tubes, the stain and the numbers for this age, then name it." src={['fv-idsa04', 'fv-csfcells', 'fv-csfprot', 'fv-tapwbc', 'fv-tapprot', 'fv-csfrev', 'fv-iec', 'fv-tbster']}>
      <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground"><span>Tap {seed}</span><span aria-live="polite">{ok} of {n} right</span></div>
      <p className="rounded-xl border-2 border-dashed p-3 text-sm"><b>{c.who[0].toUpperCase() + c.who.slice(1)}.</b> {c.story}</p>
      <div className="mt-3 grid grid-cols-[1.2fr_1fr] gap-3 sm:grid-cols-[180px_140px_1fr]">
        <Tubes c={c} /><GramField c={c} />
        <div className="col-span-2 min-w-0 sm:col-span-1">
          <Strip label="White" v={c.wbc} unit="cells/µL" lo={0} hi={6000} okLo={0} okHi={wl} log />
          <Strip label="Neutrophil %" v={c.neut} unit="%" lo={0} hi={100} okLo={0} okHi={c.wbc <= wl ? 100 : 50} />
          <Strip label="Red, 1st" v={c.rbc} unit="cells/µL" lo={0} hi={60000} okLo={0} okHi={10} log />
          <Strip label="Red, last" v={c.last} unit="cells/µL" lo={0} hi={60000} okLo={0} okHi={10} log />
          <Strip label="Protein" v={c.prot} unit="mg/dL" lo={0} hi={420} okLo={ageDays(c.ageD).includes('days') ? 20 : 15} okHi={pl} />
          <Strip label="Glucose ratio" v={ratio} unit="" lo={0} hi={1} okLo={0.41} okHi={0.8} />
        </div>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Green: usual for this age. Glucose {c.gluc} mg/dL against blood {c.serum}. Opening pressure {c.op} cm H2O. Stain: {GRAM[c.gram].toLowerCase()}.</p>
      <div className="mt-3 flex flex-wrap gap-1.5">{(Object.keys(CDX) as CsfDx[]).map((d) => <Chip key={d} on={g === d} disabled={!!g} tone={g ? (d === c.dx ? 'right' : d === g ? 'wrong' : undefined) : undefined} onClick={() => guess(d)}>{CDX[d].l}</Chip>)}</div>
      {g && <div className="fade-in mt-3"><Verdict tone={g === c.dx ? 'ok' : 'warn'} title={`${CDX[c.dx].l}${g === c.dx ? '' : `, not ${CDX[g].l.toLowerCase()}`}`}><p>{CDX[c.dx].why}{c.dx === 'traumatic' ? ` Here: ${c.wbc} minus ${c.rbc.toLocaleString('en-US')} / 877 leaves ${correctedWbc(c.wbc, c.rbc, 877)} (limit ${wl}).` : ''}</p><p className="mt-1"><b>Next:</b> {CDX[c.dx].next}</p></Verdict><Button className="mt-3" onClick={() => { setSeed((s) => s + 1); setG(null); }}><Shuffle className="h-4 w-4" /> Next tap</Button></div>}
      <div className="mt-4 rounded-xl border p-3">
        <div className="font-semibold">Bloody tap: correct your own numbers</div>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <Slider label="White cells" value={w} min={0} max={500} onChange={setW} /><Slider label="Red cells" value={r} min={0} max={100} unit=" thousand" onChange={setR} />
          <Slider label="Protein" value={pr} min={20} max={400} step={5} unit=" mg/dL" onChange={setPr} /><Slider label="Age" value={ad} min={0} max={60} unit=" days" onChange={setAd} />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2"><Stat label="White, 500 to 1" value={c5} tone={c5 > lim ? RED : GREEN} /><Stat label="White, 877 to 1" value={c9} tone={c9 > lim ? RED : GREEN} /><Stat label="Protein" value={`${cp}`} tone={cp > proteinLimit(ad) ? RED : GREEN} /></div>
        <p className="mt-2 text-sm text-muted-foreground">{w} - {(r * 1000).toLocaleString('en-US')} / 500 = {c5}; the limit at this age is {lim}. Protein falls by 1.1 mg/dL for each 1,000 red cells. In 2,880 bloody taps under 60 days the correction cut false alarms from 78 to 33%, but its sensitivity for bacterial meningitis fell from 88 to 67%. Never let a corrected count stop treatment in a newborn.</p>
      </div>
    </Frame>
  );
}

/* ───────────── 4b. LP or CT ───────────── */
const LP0: LpIn = { focal: false, seizure: false, gcs: 14, papill: false, immune: false, cnsHx: false, shock: false, purpura: false, site: false };
function LpOrCt() {
  const [i, setI] = useState<LpIn>({ ...LP0, gcs: 15 }); const [m, setM] = useState(15); const set = (q: Partial<LpIn>) => setI((v) => ({ ...v, ...q })); const p = lpPlan(i);
  const steps = p.path === 'lp' ? ['Cultures', 'Tap', 'Dexa', 'Antibiotic'] : p.path === 'ct' ? ['Cultures', 'Dexa', 'Antibiotic', 'CT', 'Tap'] : ['Cultures', 'Antibiotic', 'Stabilize', 'Tap later'];
  const col: Record<string, string> = { Cultures: BLUE, Dexa: AMBER, Antibiotic: GREEN, CT: 'hsl(220 10% 50%)', Tap: PINK, Stabilize: RED, 'Tap later': PINK };
  const W = 340 / steps.length; const left = 60 - m; const tone: Tone = p.path === 'lp' ? 'ok' : p.path === 'ct' ? 'warn' : 'stop';
  const G = ({ name, list }: { name: string; list: string[] }) => <div className="rounded-xl border p-2.5 text-sm"><div className="flex items-baseline justify-between gap-2"><b>{name}</b><b style={{ color: list.length ? RED : GREEN }}>{list.length ? 'CT first' : 'tap first'}</b></div><div className="text-xs text-muted-foreground">{list.length ? list.join(', ') : 'no trigger on its list'}</div></div>;
  return (
    <Frame id="lp-or-ct" title="Tap now, or CT first?" sub="Three guidelines, one clock. The antibiotic never waits for the scanner." src={['fv-idsa04', 'fv-escmid', 'fv-ng240']}>
      <Presets onPick={setI} items={[{ l: 'Headache, fever, awake', v: { ...LP0, gcs: 15 } }, { l: 'Drowsy, GCS 13', v: { ...LP0, gcs: 13 } }, { l: 'HIV, new seizure', v: { ...LP0, gcs: 15, immune: true, seizure: true } }, { l: 'Purpura and shock', v: { ...LP0, purpura: true, shock: true } }]} />
      <svg viewBox="0 0 340 128" className="h-auto w-full" role="img" aria-label="Order of steps and the antibiotic clock">
        <title>{`Order: ${steps.join(', ')}. ${Math.max(0, left)} minutes left for the antibiotic`}</title>
        {steps.map((s, k) => <g key={s} transform={`translate(${k * W} 6)`}><path d={`M2,0 H${W - 12} L${W - 2},22 L${W - 12},44 H2 L${k ? 12 : 2},22Z`} fill={col[s]} fillOpacity={0.9} /><text x={W / 2 + (k ? 2 : -2)} y={26.5} fontSize={steps.length > 4 ? 10 : 11.5} fontWeight={700} textAnchor="middle" fill="#fff">{s}</text></g>)}
        <text x={2} y={72} fontSize={11} fill="currentColor">Minutes since arrival</text>
        <rect x={2} y={78} width={336} height={16} rx={7} fill="currentColor" fillOpacity={0.1} />
        <rect x={2} y={78} width={(224 * Math.min(60, m)) / 60} height={16} rx={7} fill={left > 20 ? GREEN : left > 0 ? AMBER : RED} />
        {m > 60 && <rect x={226} y={78} width={(112 * (m - 60)) / 30} height={16} fill={RED} />}
        <line x1={226} x2={226} y1={72} y2={100} stroke="currentColor" strokeWidth={2.4} />
        {[0, 15, 30, 45, 60, 75, 90].map((q) => <text key={q} x={Math.min(332, Math.max(5, 2 + (224 * q) / 60))} y={112} fontSize={10.5} textAnchor="middle" fill="currentColor" fontWeight={q === 60 ? 800 : 400}>{q}</text>)}
        <text x={226} y={125} fontSize={10.5} textAnchor="middle" fill="currentColor">antibiotic limit</text>
      </svg>
      <div className="mt-2"><Verdict tone={tone} title={p.path === 'lp' ? 'Tap now, then dexamethasone and antibiotics at once' : p.path === 'ct' ? 'Cultures, dexamethasone, antibiotics, then CT, then the tap' : 'No tap now: treat and stabilize'}>{p.path === 'hold' ? `Reason: ${p.hold.join('; ')}. Give antibiotics straight after the blood cultures. PCR of blood can still name the germ later.` : p.path === 'ct' ? 'One list asks for a CT first. Blood cultures and drugs come before the trip. The tap still helps after a first dose: cells, protein and PCR keep their value.' : 'No list asks for a CT. A normal CT would not make the tap safer.'}{left <= 0 ? ' The hour has passed: give the antibiotic this minute.' : left <= 20 && p.path === 'lp' ? ` ${left} minutes left: if the tap is not done soon, give the drugs first.` : ''}</Verdict></div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">{G({ name: 'IDSA 2004', list: p.idsa })}{G({ name: 'ESCMID 2016', list: p.escmid })}{G({ name: 'NICE 2024', list: p.nice })}</div>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        <Slider label="Minutes since arrival" value={m} min={0} max={90} step={5} onChange={setM} />
        <Slider label="GCS" value={i.gcs} min={3} max={15} onChange={(gcs) => set({ gcs })} />
        <Toggle label="New focal deficit or odd pupil" on={i.focal} onChange={(focal) => set({ focal })} />
        <Toggle label="New seizure this week" on={i.seizure} onChange={(seizure) => set({ seizure })} />
        <Toggle label="Swollen optic disc" on={i.papill} onChange={(papill) => set({ papill })} />
        <Toggle label="Weak immunity" on={i.immune} onChange={(immune) => set({ immune })} hint="HIV, transplant, strong immune drugs" />
        <Toggle label="Known brain disease" on={i.cnsHx} onChange={(cnsHx) => set({ cnsHx })} hint="Tumor, stroke, focal infection" />
        <Toggle label="Shock or unsafe airway" on={i.shock} onChange={(shock) => set({ shock })} />
        <Toggle label="Spreading purpura" on={i.purpura} onChange={(purpura) => set({ purpura })} />
        <Toggle label="Infected skin over the spine" on={i.site} onChange={(site) => set({ site })} />
      </div>
      <p className="mt-2 text-sm text-muted-foreground">IDSA's list flags about 64% of patients, ESCMID's 39%. Fixing GCS of 13 or 14 as a CT trigger is where they differ most.</p>
    </Frame>
  );
}

/* ───────────── 4c. meningitis doses ───────────── */
function MeningDoses() {
  const [age, setAge] = useState(60); const [kg, setKg] = useState(18); const [risk, setRisk] = useState(false); const [al, setAl] = useState(false); const [gone, setGone] = useState(false);
  const list = meningDoses(age, kg, risk, al).filter((d) => !(gone && d.drug === 'Dexamethasone')); const y = age / 12;
  return (
    <Frame id="mening-doses" title="Meningitis: the first tray" sub="Over 1 month old. Younger infants use the tool on the infant page." src={['fv-cps', 'fv-msdmen', 'fv-ctx', 'fv-degans', 'fv-ng240', 'fv-vanco']}>
      <Presets onPick={(v: [number, number, boolean, boolean]) => { setAge(v[0]); setKg(v[1]); setRisk(v[2]); setAl(v[3]); setGone(false); }} items={[{ l: '2 months, 5 kg', v: [2, 5, false, false] }, { l: '5 years, 18 kg', v: [60, 18, false, false] }, { l: '19 years, 70 kg', v: [228, 70, false, false] }, { l: '68 years, 80 kg', v: [816, 80, false, false] }]} />
      <div className="grid gap-4 sm:grid-cols-[1fr_240px]">
        <div className="min-w-0 space-y-3">
          <Slider label="Age" value={age} min={1} max={1080} unit=" months" onChange={setAge} hint={age >= 24 ? `${round(y, 1)} years` : 'infant'} />
          <Slider label="Weight" value={kg} min={3} max={120} unit=" kg" onChange={setKg} />
          <Toggle label="Listeria risk" on={risk} onChange={setRisk} hint="Pregnancy, alcohol dependence, weak cell immunity" />
          <Toggle label="Severe reaction to penicillin or cephalosporin" on={al} onChange={setAl} hint="Collapse, airway swelling or a blistering skin reaction" />
          <Toggle label="Antibiotics began over 12 hours ago" on={gone} onChange={setGone} hint="Dexamethasone then needs specialist advice" />
        </div>
        <DoseDial rows={list.map((d) => ({ name: d.drug, every: d.every }))} title="Dose times over 24 hours" />
      </div>
      <ol className="mt-3 space-y-2" aria-live="polite">
        {list.map((d, k) => (
          <li key={d.drug} className="rounded-xl border p-3 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3"><b>{k + 1}. {d.drug}</b><b className="text-base tabular-nums">{d.mg.toLocaleString('en-US')} mg IV, every {d.every} h</b></div>
            <div className="text-muted-foreground">{d.how.includes('kg') ? `${d.how} x ${kg} kg` : d.how}, limit {d.max}. {d.why}</div>
          </li>
        ))}
      </ol>
      {al && <div className="mt-3"><Verdict tone="warn" title="Replace ceftriaxone">Call infectious disease now. NICE uses chloramphenicol, plus co-trimoxazole for Listeria; US hospitals often use meropenem or moxifloxacin with vancomycin. A mild penicillin rash does not bar ceftriaxone.</Verdict></div>}
      {age < 3 && <p className="mt-2 text-sm text-muted-foreground">Under 3 months NICE does not advise dexamethasone.</p>}
      <p className="mt-2 text-sm text-muted-foreground">Add acyclovir when there is a seizure, odd behavior, a focal sign or coma: 10 mg/kg IV every 8 hours from 12 years. For 3 months to 12 years the US label gives 20 mg/kg; many hospitals use 10 to 15 mg/kg to spare the kidney. Weight and age sliders are separate: check that they fit each other.</p>
    </Frame>
  );
}

export const TOOLS_FV: Record<string, () => ReactElement> = {
  'infant-path': () => <InfantPath />,
  'infant-desk': () => <InfantDesk />,
  'infant-doses': () => <InfantDoses />,
  'fever-days': () => <FeverDays />,
  'special-host': () => <SpecialHost />,
  'antipyretic-dose': () => <AntipyreticDose />,
  'sepsis-run': () => <SepsisRun />,
  'phoenix-lab': () => <PhoenixLab />,
  'sofa2-lab': () => <Sofa2Lab />,
  'source-hunt': () => <SourceHunt />,
  'csf-reader': () => <CsfReader />,
  'lp-or-ct': () => <LpOrCt />,
  'mening-doses': () => <MeningDoses />,
};
