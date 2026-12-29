/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Monitor } from '@/components/ed/Monitor';
import { BodyMap } from '@/components/skin/BodyMap';
import { ToneBar } from '@/components/skin/Patch';
import { BODY_H, BODY_W, regions, type Shape } from '@/lib/body';
import { pathOf } from '@/lib/plot';
import { TONES, clampTone, mix } from '@/lib/skin';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import {
  COUNTS, FREE, ROWS, RULES, WALKIN_COUNT, ZONES, ageLabel, apls, casualty, centileOf, centileText, centiles, clamp, countNeeds, danger, esi, esiLimits, feverPulse, impression, jump, kidDoses, lrNeg, lrPos, luscombe, news2, oximeter, patChild, per1000, post, round, sbpFloor, shockIndex, shuffled, siCut, start, stream, thresholds, walkin, zoneOf,
  type Impression, type Need, type NewsKey, type Path, type Tag,
} from '@/lib/clinical/tr';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
const BLUE = 'hsl(212 75% 52%)';
const VIOLET = 'hsl(275 55% 56%)';
const LEVEL_HUE = [0, 350, 24, 48, 150, 212];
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
const Small = ({ children }: { children: ReactNode }) => <p className="mt-2 text-xs text-muted-foreground">{children}</p>;
/** Seconds of simulated breathing with a pause button. */
const PlayBar = ({ c, label = 'Move' }: { c: ReturnType<typeof useClock>; label?: string }) => (
  <Button variant="outline" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> {label}</>}</Button>
);

/* ═════════════ esi-desk ═════════════ */
type Level = 1 | 2 | 3 | 4 | 5;
const POINTS = [{ id: 'A', q: 'Dying now?', out: '1' }, { id: 'B', q: 'Must not wait?', out: '2' }, { id: 'C', q: 'Resources?', out: '4 / 5' }, { id: 'D', q: 'Vitals off?', out: '3' }] as const;
/** The four gates in a row; the path runs to the gate that decided. */
function Gates({ point, level }: { point: 'A' | 'B' | 'C' | 'D'; level: Level }) {
  const stop = 'ABCD'.indexOf(point); const xs = [44, 128, 212, 296];
  return (
    <svg viewBox="0 0 340 150" className="h-auto w-full" role="img" aria-label={`ESI decision path: decided at point ${point}, level ${level}`}>
      <title>{`ESI decision path: decided at point ${point}, level ${level}`}</title>
      {xs.map((x, i) => {
        const on = i <= stop, last = i === stop; const out = last ? String(level) : POINTS[i].out; const h = LEVEL_HUE[last ? level : 0];
        return (
          <g key={POINTS[i].id} opacity={on ? 1 : 0.35}>
            {i < 3 && <path d={`M${x + 30},46 H${xs[i + 1] - 30}`} stroke={i < stop ? BLUE : 'currentColor'} strokeWidth={i < stop ? 3.5 : 1.2} />}
            <path d={`M${x},14 L${x + 32},46 L${x},78 L${x - 32},46Z`} fill={last ? `hsl(${h} 75% 50% / .22)` : 'hsl(var(--muted))'} stroke={last ? `hsl(${h} 75% 45%)` : 'currentColor'} strokeOpacity={last ? 1 : 0.5} strokeWidth={last ? 2.4 : 1} />
            <text x={x} y={52} textAnchor="middle" fontSize={18} fontWeight={700} fill="currentColor">{POINTS[i].id}</text>
            <path d={`M${x},78 V100`} stroke={last ? `hsl(${h} 75% 45%)` : 'currentColor'} strokeWidth={last ? 3.5 : 1} strokeOpacity={last ? 1 : 0.4} />
            <rect x={x - 26} y={100} width={52} height={24} rx={7} fill={last ? `hsl(${h} 75% 45%)` : 'none'} stroke="currentColor" strokeOpacity={last ? 0 : 0.4} />
            <text x={x} y={117} textAnchor="middle" fontSize={last ? 15 : 12} fontWeight={700} fill={last ? '#fff' : 'currentColor'}>{out}</text>
            <text x={x} y={142} textAnchor="middle" fontSize={10.5} fill="currentColor">{POINTS[i].q}</text>
          </g>
        );
      })}
    </svg>
  );
}
function Vit({ l, v, bad }: { l: string; v: string; bad?: boolean }) {
  return <div className={cn('rounded-lg px-2 py-1 text-center', bad ? 'bg-rose-500/15 ring-1 ring-rose-500' : 'bg-muted/60')}><div className="text-[11px] text-muted-foreground">{l}{bad ? ' !' : ''}</div><div className="text-sm font-bold tabular-nums">{v}</div></div>;
}
function EsiDesk() {
  const [seed, setSeed] = useState(3); const [g, setG] = useState<Level | null>(null); const [s, setS] = useState({ n: 0, ok: 0, under: 0, over: 0 });
  const w = useMemo(() => walkin(seed), [seed]); const line = useMemo(() => [1, 2, 3, 4].map((k) => walkin(seed + k)), [seed]); const L = esiLimits(w.months);
  const answer = (x: Level) => { if (g) return; setG(x); setS((o) => ({ n: o.n + 1, ok: o.ok + Number(x === w.level), under: o.under + Number(x > w.level), over: o.over + Number(x < w.level) })); };
  const why = [
    w.life ? w.life : 'No lifesaving step is needed this minute.',
    ...(w.life ? [] : [w.risk ? w.risk : 'No high-risk story, no new confusion, no severe distress.']),
    ...(w.life || w.risk ? [] : [`Counted resources: ${w.count}${w.count ? ` (${w.needs.filter((x) => (COUNTS as readonly string[]).includes(x)).join('; ').toLowerCase()})` : ''}.`]),
    ...(w.point === 'D' ? [w.vit.length ? `Beyond the limits for age: ${w.vit.join('; ')}. Move up to 2.` : 'Vital signs are inside the limits for age. Level 3 stays.'] : []),
  ];
  return (
    <Frame id="esi-desk" title="The triage desk" sub="The line does not end. Give each person a level from 1 (now) to 5 (can wait)." src={['tr-esi']}>
      <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground" aria-label="Waiting line">
        <span>Next in line:</span>{line.map((p) => <span key={p.n} className="rounded-full border px-2 py-0.5">{ageLabel(p.months)}</span>)}
      </div>
      <div className="rounded-xl border-2 border-dashed p-3">
        <div className="text-sm font-semibold">{ageLabel(w.months)}</div>
        <p className="mt-1 text-lg font-medium leading-snug">{w.say}</p>
        <p className="mt-1 text-sm text-muted-foreground">You see: {w.look}.</p>
        <div className="mt-3 grid grid-cols-3 gap-1.5 sm:grid-cols-5">
          <Vit l="Pulse" v={`${w.v.hr}`} bad={!!g && w.v.hr > L.hr} /><Vit l="Breathing" v={`${w.v.rr}`} bad={!!g && w.v.rr > L.rr} /><Vit l="SpO2" v={`${w.v.spo2}%`} bad={!!g && w.v.spo2 < 92} />
          <Vit l="BP" v={`${w.v.sbp}/${w.v.dbp}`} /><Vit l="Temp °C" v={w.v.t.toFixed(1)} />
        </div>
      </div>
      <div className="mt-3 flex items-baseline justify-between text-sm"><span className="font-medium">Your level</span><span className="text-xs text-muted-foreground" aria-live="polite">{s.ok} of {s.n} right · {s.under} too low · {s.over} too high</span></div>
      <div className="mt-1.5 grid grid-cols-5 gap-1.5">
        {([1, 2, 3, 4, 5] as Level[]).map((x) => (
          <button key={x} type="button" disabled={!!g} onClick={() => answer(x)} aria-label={`Level ${x}`} className={cn('rounded-xl border py-2 text-lg font-bold transition', !g && 'hover:shadow', g && x === w.level && 'ring-2 ring-emerald-500', g === x && x !== w.level && 'ring-2 ring-rose-500')} style={{ background: `hsl(${LEVEL_HUE[x]} 75% 50% / .15)`, borderColor: `hsl(${LEVEL_HUE[x]} 60% 50% / .6)` }}>{x}</button>
        ))}
      </div>
      {g && (
        <div className="fade-in mt-3 space-y-3">
          <Gates point={w.point} level={w.level} />
          <Verdict tone={g === w.level ? 'ok' : g > w.level ? 'stop' : 'warn'} title={g === w.level ? `Level ${w.level}. Right.` : g > w.level ? `Level ${w.level}. Undertriage: this patient would wait too long.` : `Level ${w.level}. Overtriage: someone sicker loses the bed.`}>
            <Bullets items={why} /><p className="mt-2">{w.tip}</p>
          </Verdict>
          <div className="flex justify-end"><Button onClick={() => { setSeed((v) => v + 1); setG(null); }}>Next patient <ArrowRight className="h-4 w-4" /></Button></div>
        </div>
      )}
      <Small>{WALKIN_COUNT} stories with new ages and vital signs each round. In real departments 32% of adult and 66% of child visits got a different level than hindsight supports, most of them too high.</Small>
    </Frame>
  );
}

/* ═════════════ esi-tree ═════════════ */
const LIFE = ['Bag breaths', 'Shock or pacing', 'Needle to the chest', 'Heavy bleeding to stop', 'IM epinephrine for anaphylaxis', 'Naloxone or dextrose, unresponsive'];
const RISK = ['Chest pain, may be cardiac', 'Stroke signs', 'New confusion or lethargy', 'Newborn with fever', 'Possible ectopic pregnancy', 'Thoughts of self-harm', 'Severe pain or distress'];
const BANDS = [{ v: '0.5', l: '<1 mo' }, { v: '6', l: '1-12 mo' }, { v: '24', l: '1-3 y' }, { v: '48', l: '3-5 y' }, { v: '96', l: '5-12 y' }, { v: '480', l: '12 y +' }];
interface TreeIn { life: string[]; risk: string[]; needs: Need[]; band: string; hr: number; rr: number; spo2: number }
const TREE_SET: { l: string; v: TreeIn }[] = [
  { l: 'Wrist after a fall, 9 y', v: { life: [], risk: [], needs: ['X-ray or ECG', 'Splint, sling or crutches', 'Tablets or syrup'], band: '96', hr: 92, rr: 20, spo2: 99 } },
  { l: 'Wheezing toddler', v: { life: [], risk: [], needs: ['IV, IM or nebulized drug', 'Blood or urine sent to the lab'], band: '24', hr: 156, rr: 52, spo2: 91 } },
  { l: 'Belly pain, 30 y', v: { life: [], risk: [], needs: ['Blood or urine sent to the lab', 'CT, MRI or ultrasound'], band: '480', hr: 88, rr: 16, spo2: 98 } },
  { l: 'Droop for 1 hour', v: { life: [], risk: ['Stroke signs'], needs: ['CT, MRI or ultrasound'], band: '480', hr: 84, rr: 16, spo2: 97 } },
];
const flip = <T extends string>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);
function EsiTree() {
  const [i, setI] = useState<TreeIn>(TREE_SET[1].v); const set = (p: Partial<TreeIn>) => setI((o) => ({ ...o, ...p }));
  const months = Number(i.band); const L = esiLimits(months); const v = { hr: i.hr, rr: i.rr, spo2: i.spo2 };
  const e = esi({ life: i.life.length > 0, risk: i.risk.length > 0, needs: i.needs, months, v }); const n = countNeeds(i.needs); const vit = danger(months, v);
  const say = e.point === 'A' ? `${i.life[0]}: a lifesaving step is needed now. Nothing else is asked.` : e.point === 'B' ? `${i.risk[0]}: this patient should not wait. The count of resources no longer matters.` : e.point === 'C' ? (n === 1 ? 'One counted resource.' : 'No counted resource.') : vit.length ? `Two or more resources gives 3, but ${vit.join(' and ')}. Look again; if it is real, move to 2.` : 'Two or more resources, vital signs inside the limits.';
  const box = (on: boolean) => cn('rounded-xl border p-3 transition', on ? '' : 'opacity-45');
  return (
    <Frame id="esi-tree" title="Four decisions, one level" sub="Build a patient. Watch which gate stops them." src={['tr-esi']}>
      <Presets items={TREE_SET} onPick={setI} />
      <Gates point={e.point} level={e.level} />
      <div className="mt-2"><Verdict tone={e.level === 1 ? 'stop' : e.level === 2 ? 'warn' : 'ok'} title={`Level ${e.level}, decided at point ${e.point}`}>{say}</Verdict></div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className={box(true)}><div className="mb-1.5 text-sm font-semibold">A. A lifesaving step now?</div><div className="flex flex-wrap gap-1.5">{LIFE.map((x) => <Chip key={x} on={i.life.includes(x)} onClick={() => set({ life: flip(i.life, x) })}>{x}</Chip>)}</div></div>
        <div className={box(e.point !== 'A')}><div className="mb-1.5 text-sm font-semibold">B. Should not wait?</div><div className="flex flex-wrap gap-1.5">{RISK.map((x) => <Chip key={x} on={i.risk.includes(x)} onClick={() => set({ risk: flip(i.risk, x) })}>{x}</Chip>)}</div></div>
        <div className={box(e.point === 'C' || e.point === 'D')}>
          <div className="mb-1.5 flex justify-between text-sm font-semibold"><span>C. What will they need?</span><span aria-live="polite">counted: {n}</span></div>
          <div className="mb-1 text-xs text-muted-foreground">Counts</div><div className="flex flex-wrap gap-1.5">{COUNTS.map((x) => <Chip key={x} on={i.needs.includes(x)} onClick={() => set({ needs: flip(i.needs, x) })}>{x}</Chip>)}</div>
          <div className="mb-1 mt-2 text-xs text-muted-foreground">Free</div><div className="flex flex-wrap gap-1.5">{FREE.map((x) => <Chip key={x} on={i.needs.includes(x)} onClick={() => set({ needs: flip(i.needs, x) })}>{x}</Chip>)}</div>
        </div>
        <div className={cn(box(e.point === 'D'), 'space-y-2')}>
          <div className="text-sm font-semibold">D. Vital signs for this age</div>
          <Segmented label="Age" value={i.band} options={BANDS} onChange={(band) => set({ band })} />
          <Slider label="Pulse" value={i.hr} min={50} max={220} unit=" /min" onChange={(hr) => set({ hr })} hint={`Limit ${L.hr}`} accent={i.hr > L.hr ? RED : GREEN} />
          <Slider label="Breathing" value={i.rr} min={8} max={80} unit=" /min" onChange={(rr) => set({ rr })} hint={`Limit ${L.rr}`} accent={i.rr > L.rr ? RED : GREEN} />
          <Slider label="SpO2" value={i.spo2} min={80} max={100} unit="%" onChange={(spo2) => set({ spo2 })} hint="Limit: under 92%" accent={i.spo2 < 92 ? RED : GREEN} />
          {e.point === 'C' && vit.length > 0 && <p className="text-xs">Only one or no resource, yet {vit.join(' and ')}. The tree does not send you here, but your eyes should: rethink point B.</p>}
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ mci-sorter ═════════════ */
const TAGS: Record<Tag, { l: string; h: string; ink: string }> = { green: { l: 'Green: minor', h: 'hsl(140 60% 34%)', ink: '#fff' }, yellow: { l: 'Yellow: delayed', h: 'hsl(48 95% 52%)', ink: '#1f1600' }, red: { l: 'Red: immediate', h: 'hsl(355 78% 46%)', ink: '#fff' }, black: { l: 'Black: no breath', h: 'hsl(220 12% 14%)', ink: '#fff' } };
function TagCard({ name, p, off, ok }: { name: string; p: Path; off?: string; ok?: boolean }) {
  return (
    <div className={cn('min-w-0 rounded-xl border p-2.5', off && 'opacity-50', ok && 'ring-2 ring-emerald-500')}>
      <div className="text-xs font-semibold">{name}{ok ? ' (use this one)' : ''}</div>
      <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-xs">{p.steps.map((x) => <li key={x}>{x}</li>)}</ol>
      <div className="mt-2 rounded-lg px-2 py-1 text-center text-sm font-bold" style={{ background: TAGS[p.tag].h, color: TAGS[p.tag].ink }}>{TAGS[p.tag].l}</div>
      {off && <div className="mt-1 text-[11px]">{off}</div>}
    </div>
  );
}
const MARK: Record<string, Record<string, number>> = { arms: { forearmF: 0.8 }, seat: { chest: 0.7 }, ribs: { chest: 0.5 }, belly: { abdomen: 0.8 }, head: { forehead: 0.9 }, nose: { midface: 0.9 }, thigh: { thighF: 0.8 } };
function MciSorter() {
  const [seed, setSeed] = useState(4); const [g, setG] = useState<Tag | null>(null); const [s, setS] = useState({ n: 0, ok: 0 });
  const h = useMemo(() => casualty(seed), [seed]); const a = start(h), b = jump(h); const child = h.years <= 8; const right = child ? b.tag : a.tag;
  const key = Object.keys(MARK).find((k) => h.injury.includes(k)) ?? 'thigh';
  const rows: [string, string][] = [['Walks when called', h.walks ? 'yes' : 'no'], ['Breathing', h.breathes ? `${h.rr} /min` : h.airwayWorks ? 'none; starts when you open the airway' : 'none, also after you open the airway'], ['Wrist pulse', h.pulse ? `felt, refill ${h.refill} s` : 'not felt'], ['Mind', h.mind === 'A' ? (h.obeys ? 'alert, does what you ask' : 'alert, too young for commands') : h.mind === 'V' ? 'opens eyes to voice, no command followed' : h.mind === 'P' ? 'odd stiff movement to pain only' : 'no response']];
  const differ = child && a.tag !== b.tag;
  const lesson = !child ? 'An adult is sorted with START.' : differ ? (a.tag === 'red' && b.tag === 'yellow' ? (h.rr > 30 ? `Breathing ${h.rr} is ordinary for a frightened child of ${h.years}. The adult limit of 30 would waste a red tag.` : 'A small child cannot follow commands. START would call that a brain injury; JumpSTART asks for AVPU instead.') : 'A child stops breathing first and the heart follows later. The 5 rescue breaths save the one who still has a pulse.') : 'Both rules agree here.';
  return (
    <Frame id="mci-sorter" title="Many casualties, one minute each" sub="Tag the casualty. Then see START and JumpSTART side by side." src={['tr-start', 'tr-jump']}>
      <div className="grid items-center gap-3 sm:grid-cols-[150px_1fr]">
        <BodyMap title={`Casualty, ${h.years} years: ${h.injury}`} age={child ? 'child' : 'adult'} views={['front']} marks={MARK[key]} className="max-w-[130px]" />
        <div>
          <div className="font-semibold">{child ? 'Child' : 'Adult'}, about {h.years} years: {h.injury}</div>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">{rows.map(([k, x]) => <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{x}</dd></div>)}</dl>
        </div>
      </div>
      <div className="mt-3 flex items-baseline justify-between text-sm"><span className="font-medium">Your tag</span><span className="text-xs text-muted-foreground" aria-live="polite">{s.ok} of {s.n} right</span></div>
      <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {(Object.keys(TAGS) as Tag[]).map((t) => <button key={t} type="button" disabled={!!g} onClick={() => { if (g) return; setG(t); setS((o) => ({ n: o.n + 1, ok: o.ok + Number(t === right) })); }} className={cn('rounded-xl px-2 py-2 text-sm font-bold transition', g && t !== right && 'opacity-40', g && t === right && 'ring-4 ring-emerald-500', g === t && t !== right && 'opacity-90 ring-4 ring-rose-500')} style={{ background: TAGS[t].h, color: TAGS[t].ink }}>{TAGS[t].l}</button>)}
      </div>
      {g && (
        <div className="fade-in mt-3 space-y-3">
          <div className="grid gap-2 sm:grid-cols-2"><TagCard name="START, for adults" p={a} ok={!child} /><TagCard name="JumpSTART, for children" p={b} ok={child} off={child ? undefined : 'Made for children; shown to compare.'} /></div>
          <Verdict tone={g === right ? 'ok' : 'warn'} title={g === right ? 'Right tag.' : `The tag is ${right}.`}>{lesson}</Verdict>
          <div className="flex justify-end"><Button onClick={() => { setSeed((x) => x + 1); setG(null); }}>Next casualty <ArrowRight className="h-4 w-4" /></Button></div>
        </div>
      )}
      <Small>While sorting you do only two treatments: open the airway and stop heavy bleeding. Sort again when more help comes.</Small>
    </Frame>
  );
}

/* ═════════════ vitals-by-age ═════════════ */
type Span = 'baby' | 'child' | 'adult';
interface VState { span: Span; age: number; hr: number; rr: number; sbp: number; t: number }
const V_SET: { l: string; say: string; v: VState }[] = [
  { l: 'Hot toddler', say: 'Fever for a day, plays between naps.', v: { span: 'baby', age: 22, hr: 156, rr: 32, sbp: 94, t: 39.6 } },
  { l: 'Quiet after two days of vomiting', say: 'Pressure still holds. The pulse does not lie.', v: { span: 'child', age: 5, hr: 158, rr: 30, sbp: 86, t: 37.1 } },
  { l: 'Healthy teenager', say: 'Sore throat. Many teens breathe 20 times a minute in an ED.', v: { span: 'child', age: 13, hr: 98, rr: 21, sbp: 112, t: 37.2 } },
  { l: 'Newborn week', say: 'A pulse of 150 is ordinary now.', v: { span: 'baby', age: 0, hr: 150, rr: 42, sbp: 72, t: 36.9 } },
  { l: '78 years, metoprolol', say: 'The drug holds the pulse down. Look at the ratio and the trend.', v: { span: 'adult', age: 78, hr: 96, rr: 24, sbp: 98, t: 38.2 } },
];
const RANGE: Record<Span, [number, number]> = { baby: [0, 24], child: [2, 15], adult: [16, 90] };
function CentChart({ kind, span, months, value, bare }: { kind: 'hr' | 'rr'; span: Span; months: number; value: number; bare?: number }) {
  const hr = kind === 'hr'; const y: [number, number] = hr ? [40, 220] : [8, 80]; const color = hr ? RED : BLUE;
  const x: [number, number] = span === 'baby' ? [0, 24] : span === 'child' ? [2, 16] : [16, 90]; const at = (m: number) => (span === 'baby' ? m : m / 12);
  const pts = Array.from({ length: 41 }, (_, k) => (span === 'baby' ? (k / 40) * 24 : (2 + (k / 40) * 14) * 12)); const C = pts.map((m) => centiles(kind, m));
  const L = pts.map((m) => esiLimits(m)[kind]);
  return (
    <Plot w={350} h={205} x={x} y={y} xTicks={span === 'baby' ? [0, 6, 12, 18, 24] : span === 'child' ? [2, 4, 6, 8, 10, 12, 14, 16] : [20, 40, 60, 80]} yTicks={hr ? [50, 100, 150, 200] : [10, 20, 40, 60, 80]} xLabel={span === 'baby' ? 'age in months' : 'age in years'} yLabel={hr ? 'pulse per minute' : 'breaths per minute'} title={`${hr ? 'Pulse' : 'Breathing'} centiles by age with this patient at ${value}`} pad={{ l: 40, r: 30, t: 10, b: 34 }}>
      {(sx, sy) => {
        const band = (a: number, b: number) => `${pathOf(pts.map((m, i) => [at(m), C[i][a]]), sx, sy)} ${pathOf(pts.map((m, i) => [at(m), C[i][b]] as [number, number]).reverse(), sx, sy).replace('M', 'L')}Z`;
        const px = clamp(sx(at(months)), 40, 320), py = sy(clamp(value, y[0], y[1]));
        return (
          <g>
            {span !== 'adult' ? (
              <>
                <path d={band(0, 6)} fill={color} fillOpacity={0.1} /><path d={band(1, 5)} fill={color} fillOpacity={0.16} /><path d={band(2, 4)} fill={color} fillOpacity={0.2} />
                <path d={pathOf(pts.map((m, i) => [at(m), C[i][3]]), sx, sy)} fill="none" stroke={color} strokeWidth={2} />
                <path d={pathOf(pts.map((m, i) => [at(m), L[i]]), sx, sy)} fill="none" stroke={AMBER} strokeWidth={1.8} strokeDasharray="5 3" />
                {([[0, '1st'], [3, '50th'], [6, '99th']] as const).map(([j, l]) => <text key={l} x={322} y={sy(C[40][j]) + 3} fontSize={9.5} fill="currentColor">{l}</text>)}
              </>
            ) : (
              <>
                <rect x={sx(16)} width={sx(90) - sx(16)} y={sy(hr ? 90 : 20)} height={sy(hr ? 51 : 12) - sy(hr ? 90 : 20)} fill={color} fillOpacity={0.2} />
                <text x={sx(18)} y={sy(hr ? 90 : 20) + 13} fontSize={10} fill="currentColor">{hr ? '51 to 90: no NEWS2 points' : '12 to 20: no NEWS2 points'}</text>
                <path d={`M${sx(16)},${sy(hr ? 100 : 20)} H${sx(90)}`} stroke={AMBER} strokeWidth={1.8} strokeDasharray="5 3" />
              </>
            )}
            {bare !== undefined && bare < value && <g><path d={`M${px},${py} V${sy(clamp(bare, y[0], y[1]))}`} stroke="currentColor" strokeDasharray="2 2" /><circle cx={px} cy={sy(clamp(bare, y[0], y[1]))} r={5} fill="hsl(var(--background))" stroke="currentColor" strokeWidth={1.6} /></g>}
            <circle cx={px} cy={py} r={6} fill="currentColor" stroke="hsl(var(--background))" strokeWidth={2} />
          </g>
        );
      }}
    </Plot>
  );
}
function VitalsByAge() {
  const [k, setK] = useState(1); const [s, setS] = useState<VState>(V_SET[1].v); const [own, setOwn] = useState(false);
  const set = (p: Partial<VState>) => { setS((o) => ({ ...o, ...p })); setOwn(true); };
  const months = s.span === 'baby' ? (s.age === 0 ? 0.3 : s.age) : s.age * 12; const years = months / 12; const kid = s.span !== 'adult';
  const fever = feverPulse(s.t, kid); const bare = s.hr - fever; const ph = centileOf('hr', months, s.hr), pb = centileOf('hr', months, bare), pr = centileOf('rr', months, s.rr);
  const floor = sbpFloor(months); const si = shockIndex(s.hr, s.sbp); const cut = siCut(years); const L = esiLimits(months);
  const lowP = s.sbp < floor; const highSi = cut !== null && si > cut; const fastBare = kid ? pb > 90 : bare > 90;
  const tone = lowP ? 'stop' : highSi || fastBare ? 'warn' : 'ok';
  return (
    <Frame id="vitals-by-age" title="Is this number normal at this age?" sub="Dark line: median. Bands: 25th to 75th, 10th to 90th, 1st to 99th centile. Dashed: the ESI limit." src={['tr-oleary', 'tr-pals', 'tr-sipa', 'tr-esi', 'tr-feverkid']}>
      <Presets items={V_SET.map((p, i) => ({ l: p.l, v: i }))} onPick={(i) => { setK(i); setS(V_SET[i].v); setOwn(false); }} />
      {!own && <p className="mb-2 text-sm"><b>{ageLabel(months)}.</b> {V_SET[k].say}</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <Segmented label="Age group" value={s.span} options={[{ v: 'baby', l: 'First 2 years' }, { v: 'child', l: '2 to 15 years' }, { v: 'adult', l: 'From 16' }]} onChange={(span) => set({ span, age: span === 'baby' ? 8 : span === 'child' ? 6 : 50 })} />
          <Slider label="Age" value={s.age} min={RANGE[s.span][0]} max={RANGE[s.span][1]} unit={s.span === 'baby' ? ' months' : ' years'} onChange={(age) => set({ age })} />
          <Slider label="Pulse" value={s.hr} min={40} max={220} unit=" /min" onChange={(hr) => set({ hr })} accent={RED} />
          <Slider label="Breathing" value={s.rr} min={8} max={80} unit=" /min" onChange={(rr) => set({ rr })} accent={BLUE} />
          <Slider label="Systolic pressure" value={s.sbp} min={40} max={180} unit=" mmHg" onChange={(sbp) => set({ sbp })} hint={`Lowest acceptable here: ${floor}`} />
          <Slider label="Temperature" value={s.t} min={35} max={41} step={0.1} unit=" °C" onChange={(t) => set({ t })} hint={`${round(s.t * 1.8 + 32, 1)} °F`} />
        </div>
        <div className="space-y-2">
          <Monitor v={{ hr: s.hr, sbp: s.sbp, dbp: Math.round(s.sbp * 0.6), spo2: 98, rr: s.rr, tempC: s.t }} alarm={{ hr: s.hr > L.hr, rr: s.rr > L.rr, bp: lowP, temp: s.t > 38 }} />
          <div className="grid grid-cols-2 gap-2"><Stat label="Shock index" value={si.toFixed(2)} tone={highSi ? RED : undefined} /><Stat label="Cut for this age" value={cut === null ? 'none' : `over ${cut}`} /></div>
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <CentChart kind="hr" span={s.span} months={months} value={s.hr} bare={fever > 0 ? bare : undefined} /><CentChart kind="rr" span={s.span} months={months} value={s.rr} />
      </div>
      <div className="mt-2">
        <Verdict tone={tone} title={lowP ? 'Pressure below the floor: late shock' : highSi ? 'Pressure holds, but the ratio warns' : fastBare ? 'The pulse is too fast for age, even without the fever' : 'Inside the usual range for age'}>
          <Bullets items={[
            kid ? `Pulse ${s.hr}: ${centileText(ph)} for age.` : `Pulse ${s.hr}: the ESI limit is ${L.hr}.`,
            ...(fever > 0 ? [`Fever explains about ${fever} beats (${kid ? 12.3 : 7.2} per °C above 37). Without it: about ${bare}${kid ? `, ${centileText(pb)}` : ''} (open circle).`] : []),
            kid ? `Breathing ${s.rr}: ${centileText(pr)}.` : `Breathing ${s.rr}: the ESI limit is ${L.rr}.`,
            `Systolic ${s.sbp}: ${lowP ? 'below' : 'at or above'} the floor of ${floor}.`,
            cut === null ? 'No shock index cut is published here under 4 years: use pulse, skin and mind.' : `Shock index ${s.hr} / ${s.sbp} = ${si.toFixed(2)}, cut ${cut}.`,
          ]} />
        </Verdict>
      </div>
      <Small>Centiles: {ROWS.length} age groups of children without fever in the lowest triage category. SIPA was built in blunt trauma; the age cut is shown here as a warning line, not a diagnosis. Next: <Go id="shock">Shock</Go>.</Small>
    </Frame>
  );
}

/* ═════════════ news2-lab ═════════════ */
interface NState { rr: number; spo2: number; scale2: boolean; oxygen: boolean; sbp: number; hr: number; mind: 'alert' | 'changed'; t: number }
type Seg = [number, number, number];
const NEWS_ROWS: { k: Exclude<NewsKey, 'oxygen' | 'mind'>; l: string; u: string; lo: number; hi: number; step: number; segs: Seg[] }[] = [
  { k: 'rr', l: 'Breathing', u: ' /min', lo: 4, hi: 36, step: 1, segs: [[4, 8.5, 3], [8.5, 11.5, 1], [11.5, 20.5, 0], [20.5, 24.5, 2], [24.5, 36, 3]] },
  { k: 'spo2', l: 'SpO2', u: '%', lo: 80, hi: 100, step: 1, segs: [[80, 91.5, 3], [91.5, 93.5, 2], [93.5, 95.5, 1], [95.5, 100, 0]] },
  { k: 'sbp', l: 'Systolic', u: ' mmHg', lo: 70, hi: 240, step: 1, segs: [[70, 90.5, 3], [90.5, 100.5, 2], [100.5, 110.5, 1], [110.5, 219.5, 0], [219.5, 240, 3]] },
  { k: 'hr', l: 'Pulse', u: ' /min', lo: 30, hi: 160, step: 1, segs: [[30, 40.5, 3], [40.5, 50.5, 1], [50.5, 90.5, 0], [90.5, 110.5, 1], [110.5, 130.5, 2], [130.5, 160, 3]] },
  { k: 't', l: 'Temperature', u: ' °C', lo: 34, hi: 41, step: 0.1, segs: [[34, 35.05, 3], [35.05, 36.05, 1], [36.05, 38.05, 0], [38.05, 39.05, 1], [39.05, 41, 2]] },
];
const S2_AIR: Seg[] = [[80, 83.5, 3], [83.5, 85.5, 2], [85.5, 87.5, 1], [87.5, 100, 0]];
const S2_OX: Seg[] = [[80, 83.5, 3], [83.5, 85.5, 2], [85.5, 87.5, 1], [87.5, 92.5, 0], [92.5, 94.5, 1], [94.5, 96.5, 2], [96.5, 100, 3]];
const PT = ['hsl(150 45% 45%)', 'hsl(48 90% 52%)', 'hsl(28 90% 52%)', 'hsl(355 75% 50%)'];
const N_SET: { l: string; v: NState }[] = [
  { l: 'Pneumonia, 71 y', v: { rr: 25, spo2: 93, scale2: false, oxygen: true, sbp: 112, hr: 104, mind: 'alert', t: 38.6 } },
  { l: 'COPD on 28% oxygen', v: { rr: 22, spo2: 90, scale2: true, oxygen: true, sbp: 138, hr: 96, mind: 'alert', t: 37.1 } },
  { l: 'Only confused', v: { rr: 18, spo2: 97, scale2: false, oxygen: false, sbp: 126, hr: 82, mind: 'changed', t: 36.8 } },
  { l: 'Ankle sprain', v: { rr: 14, spo2: 99, scale2: false, oxygen: false, sbp: 128, hr: 76, mind: 'alert', t: 36.7 } },
];
function NewsGauge({ total, color }: { total: number; color: string }) {
  const at = (n: number, r: number): [number, number] => { const a = Math.PI * (1 - clamp(n, 0, 20) / 20); return [170 + r * Math.cos(a), 118 - r * Math.sin(a)]; };
  const arc = (a: number, b: number, c: string) => { const [x1, y1] = at(a, 92), [x2, y2] = at(b, 92); return <path key={`${a}`} d={`M${x1.toFixed(1)},${y1.toFixed(1)} A92,92 0 0 1 ${x2.toFixed(1)},${y2.toFixed(1)}`} fill="none" stroke={c} strokeWidth={18} />; };
  const [nx, ny] = at(total, 74);
  return (
    <svg viewBox="0 0 340 138" className="h-auto w-full" role="img" aria-label={`NEWS2 total ${total} of 20`}>
      <title>{`NEWS2 total ${total} of 20`}</title>
      {arc(0, 4.5, PT[0])}{arc(4.5, 6.5, PT[2])}{arc(6.5, 20, PT[3])}
      <path d={`M170,118 L${nx.toFixed(1)},${ny.toFixed(1)}`} stroke="currentColor" strokeWidth={4} strokeLinecap="round" /><circle cx={170} cy={118} r={7} fill="currentColor" />
      <text x={170} y={100} textAnchor="middle" fontSize={30} fontWeight={800} fill={color} stroke="hsl(var(--card))" strokeWidth={5} paintOrder="stroke">{total}</text>
      <g fontSize={11} fill="currentColor"><text x={78} y={134} textAnchor="middle">0</text><text x={78} y={44} textAnchor="middle">5</text><text x={116} y={14} textAnchor="middle">7</text><text x={262} y={134} textAnchor="middle">20</text></g>
    </svg>
  );
}
function News2Lab() {
  const [i, setI] = useState<NState>(N_SET[0].v); const [under16, setU] = useState(false); const [preg, setP] = useState(false); const set = (p: Partial<NState>) => setI((o) => ({ ...o, ...p }));
  const r = news2(i); const out = { low: { t: 'ok' as const, h: 'Low risk', d: r.total === 0 ? 'Check again within 12 hours.' : 'A nurse decides who looks next. Check again in 4 to 6 hours.' }, single: { t: 'warn' as const, h: 'One red item', d: 'A single 3 calls for urgent review by the ward doctor. At least hourly checks.' }, medium: { t: 'warn' as const, h: 'Medium risk: urgent review', d: 'A clinician who knows acute illness sees the patient within 60 minutes. Hourly checks. Is it sepsis?' }, high: { t: 'stop' as const, h: 'High risk: emergency response', d: 'A team with critical care skills comes within 30 minutes. Continuous monitoring.' } }[r.band];
  const color = r.band === 'high' ? PT[3] : r.band === 'low' ? PT[0] : PT[2];
  return (
    <Frame id="news2-lab" title="NEWS2: seven strips, one number" sub="Move a slider and watch its strip change color. Green 0, yellow 1, orange 2, red 3 points." src={['tr-news2chart', 'tr-news2', 'tr-news2add']}>
      <Presets items={N_SET} onPick={setI} />
      <div className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
        <div className="space-y-2.5">
          {NEWS_ROWS.map((n) => {
            const segs = n.k === 'spo2' && i.scale2 ? (i.oxygen ? S2_OX : S2_AIR) : n.segs; const v = i[n.k]; const X = (x: number) => 4 + ((x - n.lo) / (n.hi - n.lo)) * 332; const p = r.p[n.k];
            return (
              <div key={n.k}>
                <Slider label={`${n.l}: ${p} point${p === 1 ? '' : 's'}`} value={v} min={n.lo} max={n.hi} step={n.step} unit={n.u} onChange={(x) => set({ [n.k]: x } as Partial<NState>)} accent={PT[p]} />
                <svg viewBox="0 0 340 24" className="mt-0.5 h-auto w-full" role="img" aria-label={`${n.l} ${v}${n.u}: ${p} points`}>
                  <title>{`${n.l} ${v}${n.u}: ${p} points`}</title>
                  {segs.map(([a, b, q]) => <g key={a}><rect x={X(a)} width={Math.max(1, X(b) - X(a) - 1.5)} y={6} height={14} rx={2} fill={PT[q]} />{X(b) - X(a) > 14 && <text x={(X(a) + X(b)) / 2} y={17} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={q === 1 ? '#1f1600' : '#fff'}>{q}</text>}</g>)}
                  <path d={`M${X(v)},2 l-5,-2 h10Z M${X(v)},2 V22`} fill="currentColor" stroke="currentColor" strokeWidth={2} />
                </svg>
              </div>
            );
          })}
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label={`Extra oxygen: ${r.p.oxygen} points`} on={i.oxygen} onChange={(oxygen) => set({ oxygen })} />
            <Toggle label={`New confusion or not alert: ${r.p.mind} points`} on={i.mind === 'changed'} onChange={(b) => set({ mind: b ? 'changed' : 'alert' })} />
            <Toggle label="Scale 2 for SpO2" hint="Only with blood-gas proven CO2 retention and a target of 88 to 92%" on={i.scale2} onChange={(scale2) => set({ scale2 })} />
            <Toggle label="Under 16 years" on={under16} onChange={setU} /><Toggle label="Pregnant" on={preg} onChange={setP} />
          </div>
        </div>
        <div className="space-y-3">
          <NewsGauge total={r.total} color={color} />
          {under16 || preg ? <Verdict tone="stop" title="Do not use NEWS2 here">{under16 ? 'It was built for people of 16 years and older. Use centiles for age, the triangle and a pediatric score.' : 'Pregnancy changes the normal pulse, breathing and pressure. Use an obstetric early warning chart.'}</Verdict> : <Verdict tone={out.t} title={`${r.total}: ${out.h}`}>{out.d}</Verdict>}
          {i.scale2 && i.oxygen && i.spo2 >= 93 && <Verdict tone="warn" title="Too much oxygen scores points here">On scale 2 a reading above 92% on oxygen is over target. Turn the oxygen down.</Verdict>}
          {r.red && r.total < 5 && <p className="text-sm">The total is low, but one item is red. This is the case that a glance at the sum would miss.</p>}
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ oximeter-truth ═════════════ */
interface Ox { sat: number; co: number; met: number; cold: boolean; motion: boolean }
const OX_SET: { l: string; v: Ox }[] = [
  { l: 'Pneumonia', v: { sat: 89, co: 0, met: 0, cold: false, motion: false } }, { l: 'House fire', v: { sat: 98, co: 28, met: 0, cold: false, motion: false } },
  { l: 'Blue after a numbing spray', v: { sat: 98, co: 0, met: 32, cold: false, motion: false } }, { l: 'Cold, shivering', v: { sat: 95, co: 0, met: 0, cold: true, motion: true } },
];
function OximeterTruth() {
  const [i, setI] = useState<Ox>(OX_SET[0].v); const set = (p: Partial<Ox>) => setI((o) => ({ ...o, ...p })); const stored = useProgress((s) => s.tone); const tone = clampTone(stored); const T = TONES[tone];
  const o = oximeter({ ...i, tone }); const X = (v: number) => 24 + ((clamp(v, 40, 100) - 40) / 60) * 292; const gap = o.shown - o.carried;
  const wave = Array.from({ length: 121 }, (_, k) => { const p = (k / 24) % 1; const amp = i.cold ? 0.25 : 1; const n = i.motion ? Math.sin(k * 1.7) * 7 + Math.sin(k * 0.9) * 5 : 0; return `${k ? 'L' : 'M'}${(196 + k).toFixed(0)},${(70 - 20 * amp * (p < 0.2 ? Math.sin((p / 0.2) * (Math.PI / 2)) : Math.exp(-(p - 0.2) * 4)) - n).toFixed(1)}`; }).join('');
  const notes = [
    ...(i.co >= 3 ? [`Carbon monoxide holds ${i.co}% of the hemoglobin. To two-color light it looks like oxygen, so the reading stays high. Reservoir mask and co-oximetry.`] : []),
    ...(i.met >= 3 ? [`Methemoglobin ${i.met}% absorbs both colors alike and pulls the reading toward 85%, whatever oxygen you give. Ask for co-oximetry; look for brown blood.`] : []),
    ...(tone >= 4 ? ['On dark skin the reading runs higher on average, about 1 point against light skin in one cohort, and much more in some people.'] : []),
    ...(i.cold ? ['Little blood pulses through a cold finger. Warm the hand or use the ear.'] : []), ...(i.motion ? ['Movement adds false pulses. Compare the pulse on the oximeter with the monitor.'] : []),
  ];
  return (
    <Frame id="oximeter-truth" title="What the probe shows, what the blood carries" sub="Change the blood and the finger. The screen shows only the top number." src={['tr-medline', 'tr-sjoding', 'tr-fawzy', 'tr-bts', 'tr-methb']}>
      <Presets items={OX_SET} onPick={setI} />
      <ToneBar className="mb-2" />
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <svg viewBox="0 0 340 222" className="h-auto w-full" role="img" aria-label={`Oximeter shows ${o.shown} percent; oxygen is carried on ${o.carried} percent of hemoglobin`}>
            <title>{`Oximeter shows ${o.shown} percent; oxygen is carried on ${o.carried} percent of hemoglobin`}</title>
            <rect x={14} y={14} width={106} height={20} rx={6} fill="hsl(215 20% 40%)" /><rect x={14} y={92} width={106} height={20} rx={6} fill="hsl(215 20% 40%)" />
            <path d="M0,42 H104 C128,42 134,52 134,63 C134,74 128,84 104,84 H0Z" fill={mix(T.base, i.cold ? '#8ea3c8' : T.base, i.cold ? 0.35 : 0)} stroke={T.line} strokeWidth={1.2} />
            <path d="M104,45 C122,46 130,54 130,62 H108 C102,58 102,48 104,45Z" fill="#f4d6cf" stroke={T.line} strokeWidth={0.8} />
            <circle cx={60} cy={28} r={5} fill="#ff4d4d" /><circle cx={78} cy={28} r={5} fill="#a855f7" />
            <path d="M56,33 L48,92 H72 L64,33Z" fill="#ff4d4d" opacity={0.35} /><path d="M74,33 L70,92 H92 L82,33Z" fill="#a855f7" opacity={0.3} />
            <rect x={50} y={92} width={42} height={7} rx={2} fill="#facc15" />
            <rect x={186} y={10} width={144} height={102} rx={12} fill="#0b1220" />
            <text x={198} y={32} fontSize={11} fill="#7dd3fc">SpO2</text><text x={318} y={48} textAnchor="end" fontSize={36} fontWeight={800} fill="#7dd3fc">{o.shown}</text>
            <path d={wave} fill="none" stroke="#38bdf8" strokeWidth={1.8} transform="translate(0 28)" />
            <g fontSize={10.5} fill="currentColor">
              <text x={24} y={136}>Reading with its error band</text>
              <rect x={X(o.lo)} y={142} width={Math.max(2, X(o.hi) - X(o.lo))} height={14} rx={4} fill={BLUE} fillOpacity={0.3} /><rect x={X(o.shown) - 2} y={139} width={4} height={20} fill={BLUE} />
              <text x={24} y={178}>Hemoglobin that carries oxygen</text>
              <rect x={24} y={184} width={Math.max(1, X(o.carried) - 24)} height={14} rx={4} fill={o.carried < 88 ? RED : GREEN} /><text x={X(o.carried) + 5} y={196} fontWeight={700}>{o.carried}%</text>
              {[40, 60, 80, 90, 100].map((v) => <g key={v}><path d={`M${X(v)},202 v4`} stroke="currentColor" /><text x={X(v)} y={217} textAnchor="middle">{v}</text></g>)}
            </g>
          </svg>
        </div>
        <div className="space-y-2">
          <Slider label="Usable hemoglobin that is oxygenated" value={i.sat} min={60} max={100} unit="%" onChange={(sat) => set({ sat })} />
          <Slider label="Carbon monoxide hemoglobin" value={i.co} min={0} max={45} unit="%" onChange={(co) => set({ co, met: Math.min(i.met, 45 - Math.min(45, co)) })} accent={VIOLET} />
          <Slider label="Methemoglobin" value={i.met} min={0} max={45} unit="%" onChange={(met) => set({ met, co: Math.min(i.co, 45 - Math.min(45, met)) })} accent={AMBER} />
          <div className="grid grid-cols-2 gap-2"><Toggle label="Cold finger" on={i.cold} onChange={(cold) => set({ cold })} /><Toggle label="Moving" on={i.motion} onChange={(motion) => set({ motion })} /></div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={gap >= 8 ? 'stop' : gap >= 3 || o.carried < 88 ? 'warn' : 'ok'} title={gap >= 3 ? `The screen says ${o.shown}%. The blood carries ${o.carried}%.` : `Reading ${o.shown}%: the true value is likely between ${o.lo} and ${o.hi}%.`}>{notes.length ? <Bullets items={notes} /> : 'A clean signal. Even so, a reading of 90% can mean 86 to 94%.'}</Verdict></div>
      <Small>Teaching model. The band of 4 points and the skin tone shift are published averages; the added width for a cold or moving finger is an illustration.</Small>
    </Frame>
  );
}

/* ═════════════ pat-door ═════════════ */
const IMP: Record<Impression, { l: string; act: string; next: string }> = {
  stable: { l: 'Stable', act: 'History and exam in the usual order', next: 'All three sides are good. One in four or five unstable children still looks like this, so take the vital signs.' },
  distress: { l: 'Respiratory distress', act: 'Position of comfort, oxygen if low, treat the cause', next: 'The child still compensates. Leave them on the lap and look again after each step.' },
  failure: { l: 'Respiratory failure', act: 'Open the airway, bag and mask ready now', next: 'Bad breathing plus bad appearance: the brain is short of oxygen or full of CO2.' },
  shock: { l: 'Shock', act: 'Oxygen, IV or bone access, fluid by weight', next: 'Bad skin with quiet breathing. Pressure can still be normal. Look for loss, sepsis, heart, allergy.' },
  cns: { l: 'Brain or metabolic', act: 'Airway, then bedside glucose at once', next: 'Only appearance is bad. Sugar first, then seizure, infection, poisoning, injury.' },
  arrest: { l: 'Cardiopulmonary failure', act: 'Bag breaths; compressions if there is no pulse', next: 'All three sides are bad. Seconds count. Call the team.' },
};
const IMPS = Object.keys(IMP) as Impression[];
const drawShape = (s: Shape, k: number) => { const tr = s.rot ? `rotate(${s.rot[0]} ${s.rot[1]} ${s.rot[2]})` : undefined; return s.t === 'r' ? <rect key={k} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} transform={tr} /> : <ellipse key={k} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} transform={tr} />; };
type SkinKind = 'pink' | 'pale' | 'mottled' | 'blue';
const GUM: Record<SkinKind, string> = { pink: '#cf6f78', pale: '#ead0ca', mottled: '#d9b3b4', blue: '#7f86a8' };
/** Mannequin with a moving chest, and close-ups of gum and palm where color shows on any skin. */
function DoorChild({ infant, tone, skin, pull, phase }: { infant: boolean; tone: number; skin: SkinKind; pull: 0 | 1 | 2; phase: number }) {
  const T = TONES[tone]; const age = infant ? 'infant' : 'child'; const R = regions(age, 'front'); const c = BODY_W / 2;
  const base = skin === 'pale' ? mix(T.base, T.hues.pale, 0.5) : skin === 'blue' ? mix(T.base, T.hues.blue, 0.3) : skin === 'mottled' ? mix(T.base, T.hues.pale, 0.3) : T.base;
  const chest = R.find((r) => r.id === 'chest')!.shapes[0]; const top = chest.t === 'r' ? chest.y : 60; const h = chest.t === 'r' ? chest.h : 40; const w = chest.t === 'r' ? chest.w : 50;
  const inn = Math.max(0, Math.sin(phase * Math.PI * 2)); const sw = 1 + 0.035 * inn; const palm = skin === 'pink' ? mix('#e8b5a0', T.base, 0.35) : skin === 'pale' ? '#e9d8cc' : skin === 'blue' ? '#8b8fae' : '#cdb3ae';
  const net = [0, 1, 2, 3, 4].flatMap((b) => [-2, -1, 0, 1, 2].map((a) => [(a + (b % 2 ? 0.5 : 0) - 0.25) * 0.15, b]));
  return (
    <svg viewBox="0 0 260 264" className="h-auto w-full" role="img" aria-label={`Drawn ${age} seen from the door`}>
      <title>{`Drawn ${age} seen from the door`}</title>
      <g stroke={T.line} strokeWidth={0.6}>
        {R.map((r) => <g key={r.id} fill={r.id === 'palm' ? palm : base} transform={r.id === 'chest' ? `translate(${c} 0) scale(${sw.toFixed(3)} 1) translate(${-c} 0)` : undefined}>{r.shapes.map(drawShape)}</g>)}
      </g>
      <g fill={mix(T.line, '#000000', 0.4)}><circle cx={c - 7} cy={infant ? 36 : 28} r={1.7} /><circle cx={c + 7} cy={infant ? 36 : 28} r={1.7} /></g>
      {pull > 0 && [-1, 1].flatMap((s) => [0.45, 0.62, 0.79].slice(0, pull === 2 ? 3 : 2).map((y) => <path key={`${s}${y}`} d={`M${c + s * w * 0.24},${top + h * (y - 0.06)} l${s * w * 0.2},${h * 0.1}`} fill="none" stroke={mix(T.line, '#000000', 0.45)} strokeWidth={0.8 + 1.8 * inn} strokeLinecap="round" />))}
      {pull === 2 && <path d={`M${c - 6},${top + 2} q6,${3 + 6 * inn} 12,0`} fill="none" stroke={mix(T.line, '#000000', 0.45)} strokeWidth={1 + 1.6 * inn} />}
      {skin === 'mottled' && <g fill="none" stroke={mix(T.base, T.hues.violet, 0.6)} strokeWidth={1} opacity={0.8}>{net.map(([a, b]) => <ellipse key={`${a}n${b}`} cx={c + a * w} cy={top + h * 1.12 + b * 7} rx={w * 0.075} ry={4} />)}{[-1, 1].flatMap((s) => Array.from({ length: 12 }, (_, k) => <ellipse key={`${s}l${k}`} cx={c + s * w * 0.26 + (k % 2 ? 3 : -3)} cy={170 + Math.floor(k / 2) * 7.6 + (k % 2) * 3.8} rx={3.1} ry={3.9} />))}</g>}
      <g fontSize={11} fill="currentColor">
        <rect x={156} y={26} width={84} height={52} rx={14} fill={mix('#b0525c', T.base, 0.4)} /><path d="M160,52 Q198,30 236,52 L236,60 Q198,46 160,60Z" fill={GUM[skin]} />
        {!infant && [0, 1, 2, 3, 4].map((k) => <rect key={k} x={170 + k * 11.5} y={49 - (k === 2 ? 2 : k === 1 || k === 3 ? 1 : -1)} width={10} height={13} rx={3} fill="#fdfbf5" />)}
        <text x={198} y={92} textAnchor="middle">gum</text>
        <rect x={172} y={112} width={52} height={50} rx={16} fill={palm} stroke={T.line} />{[0, 1, 2, 3].map((k) => <rect key={k} x={173 + k * 13} y={99} width={11} height={24} rx={5} fill={palm} stroke={T.line} strokeWidth={0.8} />)}
        <path d="M182,136 Q196,130 214,140 M184,146 Q194,144 200,156" fill="none" stroke={T.line} strokeWidth={1} /><text x={198} y={178} textAnchor="middle">palm</text>
        <text x={c} y={BODY_H + 10} textAnchor="middle">{infant ? 'infant' : 'child'}</text>
      </g>
    </svg>
  );
}
function PatDoor() {
  const [seed, setSeed] = useState(2); const [sides, setSides] = useState<Record<'look' | 'breath' | 'skin', boolean | null>>({ look: null, breath: null, skin: null }); const [imp, setImp] = useState<Impression | null>(null); const [act, setAct] = useState<Impression | null>(null); const [s, setS] = useState({ n: 0, ok: 0 });
  const p = useMemo(() => patChild(seed), [seed]); const c = useClock({ rate: 1, start: true }); const tone = clampTone(useProgress((x) => x.tone));
  const acts = useMemo(() => shuffled(stream(seed + 400), [p.imp, ...shuffled(stream(seed + 90), IMPS.filter((x) => x !== p.imp)).slice(0, 3)]), [seed, p]);
  const ready = sides.look !== null && sides.breath !== null && sides.skin !== null; const drawn = ready ? impression(!!sides.look, !!sides.breath, !!sides.skin) : null;
  const SIDE = [{ k: 'look' as const, l: 'Appearance', t: p.lookText }, { k: 'breath' as const, l: 'Work of breathing', t: `${p.sound}. ${p.pull === 2 ? 'Pulls in deeply between the ribs and above the breastbone.' : p.pull === 1 ? 'Pulls in between the ribs.' : 'No retractions.'}` }, { k: 'skin' as const, l: 'Circulation to skin', t: p.skinText }];
  const next = () => { setSeed((x) => x + 1); setSides({ look: null, breath: null, skin: null }); setImp(null); setAct(null); };
  const verdict = act ? (imp === p.imp && act === p.imp) : false;
  return (
    <Frame id="pat-door" title="Thirty seconds at the door" sub="Hands in your pockets. Judge three sides, name the pattern, pick the first act." src={['tr-patnurse', 'tr-patrev']}>
      <ToneBar className="mb-2" />
      <div className="grid gap-4 md:grid-cols-[1fr_1.25fr]">
        <div>
          <DoorChild infant={p.months < 12} tone={tone} skin={p.skinKind} pull={p.pull} phase={(c.t * clamp(p.rate, 6, 60)) / 60} />
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2"><span className="text-sm">Breathing about {p.rate} a minute</span><PlayBar c={c} /></div>
        </div>
        <div className="space-y-2.5">
          <div className="text-sm"><b>{ageLabel(p.months)}.</b> {p.story}.</div>
          {SIDE.map((x) => (
            <div key={x.k} className="rounded-xl border p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold">{x.l}</span>
                <span className="flex gap-1.5"><Chip on={sides[x.k] === false} disabled={!!imp} tone={imp && sides[x.k] === false ? (p[x.k] ? 'wrong' : 'right') : undefined} onClick={() => setSides((o) => ({ ...o, [x.k]: false }))}>Good</Chip><Chip on={sides[x.k] === true} disabled={!!imp} tone={imp && sides[x.k] === true ? (p[x.k] ? 'right' : 'wrong') : undefined} onClick={() => setSides((o) => ({ ...o, [x.k]: true }))}>Bad</Chip></span></div>
              <p className="mt-1 text-sm text-muted-foreground">{x.t}</p>
            </div>
          ))}
        </div>
      </div>
      {ready && (
        <div className="fade-in mt-3">
          <div className="mb-1.5 flex items-baseline justify-between text-sm"><span className="font-medium">Which pattern is it?</span><span className="text-xs text-muted-foreground" aria-live="polite">{s.ok} of {s.n} fully right</span></div>
          <div className="flex flex-wrap gap-1.5">{IMPS.map((x) => <Chip key={x} on={imp === x} disabled={!!imp} tone={imp ? (x === p.imp ? 'right' : x === imp ? 'wrong' : undefined) : undefined} onClick={() => setImp(x)}>{IMP[x].l}</Chip>)}</div>
        </div>
      )}
      {imp && (
        <div className="fade-in mt-3">
          <div className="mb-1.5 text-sm font-medium">First act?</div>
          <div className="grid gap-1.5 sm:grid-cols-2">{acts.map((x) => <Chip key={x} on={act === x} disabled={!!act} tone={act ? (x === p.imp ? 'right' : x === act ? 'wrong' : undefined) : undefined} onClick={() => { setAct(x); setS((o) => ({ n: o.n + 1, ok: o.ok + Number(imp === p.imp && x === p.imp) })); }}>{IMP[x].act}</Chip>)}</div>
        </div>
      )}
      {act && (
        <div className="fade-in mt-3 space-y-2">
          <Verdict tone={verdict ? 'ok' : 'warn'} title={`${IMP[p.imp].l}: ${[p.look && 'appearance', p.breath && 'breathing', p.skin && 'skin'].filter(Boolean).join(' + ') || 'no side'} bad`}>
            {IMP[p.imp].next}{drawn !== p.imp ? ` The sides you marked would spell "${IMP[drawn ?? 'stable'].l.toLowerCase()}".` : ''}
          </Verdict>
          <div className="flex justify-end"><Button onClick={next}>Next door <ArrowRight className="h-4 w-4" /></Button></div>
        </div>
      )}
      <Small>Change the skin tone and compare: gum and palm keep telling the truth when the arm does not.</Small>
    </Frame>
  );
}

/* ═════════════ breathing-signs ═════════════ */
type Sign = 'snore' | 'stridor' | 'wheeze' | 'grunt' | 'flare' | 'bob' | 'supra' | 'inter' | 'sub' | 'quiet' | 'sleepy';
const SIGNS: Record<Sign, { l: string; w: string; pts: number }> = {
  snore: { l: 'Snore', w: 'Soft tissue or fluid in the nose and throat. Reposition, suction.', pts: 1 },
  stridor: { l: 'Stridor', w: 'Harsh noise breathing in: narrowing at the cords or just below.', pts: 2 },
  wheeze: { l: 'Wheeze', w: 'Whistle breathing out: small airways in the chest.', pts: 1 },
  grunt: { l: 'Grunting', w: 'Breathing out against half-closed cords to hold the air sacs open: stiff or wet lungs.', pts: 3 },
  flare: { l: 'Nasal flaring', w: 'Wider nostrils cut resistance. Any level; common in infants.', pts: 1 },
  bob: { l: 'Head bobbing', w: 'Neck muscles pull at every breath and the head nods: near exhaustion in an infant.', pts: 3 },
  supra: { l: 'Pulling above the breastbone', w: 'High retractions: strong effort, often a high block.', pts: 2 },
  inter: { l: 'Pulling between the ribs', w: 'More negative pressure in the chest than usual.', pts: 1 },
  sub: { l: 'Pulling below the ribs', w: 'The diaphragm drags on a soft chest wall. Often the first sign in infants.', pts: 1 },
  quiet: { l: 'Chest gone quiet', w: 'Effort without sound means almost no air is moving.', pts: 4 },
  sleepy: { l: 'Drowsy, slower breaths', w: 'Tired out. This is failure, not rest.', pts: 4 },
};
const B_SET: { l: string; v: Sign[] }[] = [{ l: 'Croup', v: ['stridor', 'supra', 'sub'] }, { l: 'Bronchiolitis', v: ['wheeze', 'flare', 'inter', 'sub'] }, { l: 'Bad pneumonia', v: ['grunt', 'flare', 'inter', 'sub', 'bob'] }, { l: 'Asthma that has tired', v: ['inter', 'supra', 'quiet', 'sleepy'] }, { l: 'Stuffy nose', v: ['snore'] }];
function EffortChild({ on, t }: { on: Sign[]; t: number }) {
  const tone = clampTone(useProgress((s) => s.tone)); const T = TONES[tone]; const has = (s: Sign) => on.includes(s); const rate = has('sleepy') ? 0.3 : 0.75; const ph = (t * rate) % 1; const inn = ph < 0.45 ? Math.sin((ph / 0.45) * Math.PI) : 0, out = ph >= 0.45 && ph < 0.9 ? Math.sin(((ph - 0.45) / 0.45) * Math.PI) : 0;
  const show = Math.max(inn, t === 0 ? 0.85 : 0); const dark = mix(T.line, '#000000', 0.45); const nod = has('bob') ? 6 * show : 0; const flare = has('flare') ? 2.4 * show : 0; const wide = 1 + (has('quiet') ? 0.006 : 0.025) * inn;
  const pull = (d: string, k: string) => <path key={k} d={d} fill="none" stroke={dark} strokeWidth={1 + 2.6 * show} strokeLinecap="round" />;
  const tag = (x: number, y: number, s: string, c: string) => <text x={x} y={y} fontSize={11} fontWeight={700} fill={c}>{s}</text>;
  return (
    <svg viewBox="0 0 340 300" className="h-auto w-full" role="img" aria-label="Face, neck and chest with the chosen signs of effort">
      <title>{`Signs shown: ${on.map((s) => SIGNS[s].l).join(', ') || 'none'}`}</title>
      <path d="M146,106 h48 v34 h-48Z" fill={T.base} stroke={T.line} />
      <g transform={`translate(170 0) scale(${wide.toFixed(3)} 1) translate(-170 0)`}>
        <path d="M88,150 Q100,132 146,130 H194 Q240,132 252,150 Q262,200 246,262 Q170,284 94,262 Q78,200 88,150Z" fill={T.base} stroke={T.line} strokeWidth={1.2} />
        <g fill="none" stroke={dark} strokeOpacity={0.22} strokeWidth={5} strokeLinecap="round">{[0, 1, 2, 3].map((k) => <path key={k} d={`M164,${156 + k * 19} Q${126 - k * 2},${152 + k * 19} ${104 - k * 2},${172 + k * 20} M176,${156 + k * 19} Q${214 + k * 2},${152 + k * 19} ${236 + k * 2},${172 + k * 20}`} />)}</g>
        <path d="M170,146 V214" stroke={dark} strokeOpacity={0.22} strokeWidth={8} strokeLinecap="round" />
      </g>
      {has('inter') && [0, 1, 2].flatMap((k) => [pull(`M158,${168 + k * 19} Q134,${166 + k * 19 + 6 * show} 114,${182 + k * 19}`, `il${k}`), pull(`M182,${168 + k * 19} Q206,${166 + k * 19 + 6 * show} 226,${182 + k * 19}`, `ir${k}`)])}
      {has('sub') && [pull(`M162,${224 - 8 * show} Q132,${232 - 8 * show} 104,252`, 'sl'), pull(`M178,${224 - 8 * show} Q208,${232 - 8 * show} 236,252`, 'sr')]}
      {has('supra') && pull(`M156,128 Q170,${130 + 13 * show} 184,128`, 'sup')}
      <g transform={`translate(0 ${nod.toFixed(1)})`}>
        <ellipse cx={170} cy={64} rx={46} ry={54} fill={T.base} stroke={T.line} strokeWidth={1.2} />
        <g fill="none" stroke={dark} strokeWidth={2} strokeLinecap="round">
          {has('sleepy') ? <path d="M144,56 q8,5 16,0 M180,56 q8,5 16,0" /> : <><circle cx={152} cy={56} r={3.4} fill={dark} /><circle cx={188} cy={56} r={3.4} fill={dark} /></>}
          <path d={has('grunt') ? 'M160,94 h20' : 'M158,92 q12,8 24,0'} />
        </g>
        <ellipse cx={163 - flare / 2} cy={76} rx={3 + flare} ry={2.4 + flare * 0.5} fill={dark} /><ellipse cx={177 + flare / 2} cy={76} rx={3 + flare} ry={2.4 + flare * 0.5} fill={dark} />
      </g>
      {(has('stridor') || has('snore')) && <g opacity={0.35 + 0.65 * Math.max(inn, t === 0 ? 1 : 0)} stroke={RED} fill="none" strokeWidth={2.4}>{[0, 1, 2].map((k) => <path key={k} d={`M${206 + k * 9},${108 - k * 4} q8,${9 + k * 4} 0,${18 + k * 8}`} />)}</g>}
      {(has('wheeze') || has('grunt')) && <g opacity={0.35 + 0.65 * Math.max(out, t === 0 ? 1 : 0)} stroke={BLUE} fill="none" strokeWidth={2.4}>{[0, 1, 2].map((k) => <path key={k} d={`M${262 + k * 9},${176 - k * 4} q8,${12 + k * 4} 0,${24 + k * 8}`} />)}</g>}
      {has('stridor') && tag(240, 122, 'stridor, in', RED)}{!has('stridor') && has('snore') && tag(240, 122, 'snore', RED)}
      {(has('wheeze') || has('grunt')) && tag(266, 226, has('grunt') ? 'grunt, out' : 'wheeze, out', BLUE)}
      {has('supra') && tag(38, 126, 'above bone', dark === '#000000' ? RED : 'currentColor')}{has('inter') && tag(10, 190, 'between ribs', 'currentColor')}{has('sub') && tag(12, 262, 'below ribs', 'currentColor')}{has('flare') && tag(58, 80, 'flaring', 'currentColor')}{has('bob') && tag(58, 40, 'bobbing', 'currentColor')}{has('quiet') && tag(262, 160, 'silent', RED)}
      <text x={170} y={296} textAnchor="middle" fontSize={11} fill="currentColor">{inn > 0 ? 'breathing in' : out > 0 ? 'breathing out' : 'pause'}</text>
    </svg>
  );
}
function BreathingSigns() {
  const [on, setOn] = useState<Sign[]>(B_SET[1].v); const c = useClock({ rate: 1, start: true }); const has = (s: Sign) => on.includes(s);
  const pts = on.reduce((a, s) => a + SIGNS[s].pts, 0); const fail = has('quiet') || has('sleepy');
  const step = fail ? 4 : pts === 0 ? 0 : has('bob') || has('grunt') || pts >= 7 ? 3 : pts >= 4 ? 2 : 1; const names = ['Easy', 'Mild', 'Moderate', 'Severe', 'Failing'];
  const place = [has('snore') && 'nose or throat', has('stridor') && 'the cords or just below', has('wheeze') && 'small airways', has('grunt') && 'air sacs'].filter(Boolean) as string[];
  const act = ['Nothing from the airway. Look at the other two sides.', 'Position, clear the nose, treat the cause. Recheck.', 'Treat now and measure SpO2. Stay in sight.', 'Oxygen, senior help, a place with a monitor. This effort cannot last.', 'Bag and mask in hand, open the airway, call the team.'][step];
  return (
    <Frame id="breathing-signs" title="Read the effort" sub="Turn signs on. The sound tells where, the pulling tells how bad." src={['tr-patrev', 'tr-patnurse']}>
      <Presets items={B_SET} onPick={setOn} />
      <div className="grid gap-4 md:grid-cols-2">
        <div><EffortChild on={on} t={c.t} /><div className="mt-2 flex flex-wrap items-center gap-2"><PlayBar c={c} /><ToneBar /></div></div>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">{(Object.keys(SIGNS) as Sign[]).map((s) => <Chip key={s} on={has(s)} onClick={() => setOn((o) => flip(o, s))}>{SIGNS[s].l}</Chip>)}</div>
          <div className="grid grid-cols-5 gap-1" role="img" aria-label={`Effort: ${names[step]}`}>{names.map((n, k) => <div key={n} className={cn('rounded-md px-0.5 py-1.5 text-center text-[11px] font-semibold', k === step ? 'text-white' : 'opacity-60')} style={{ background: k === step ? [GREEN, 'hsl(48 90% 36%)', 'hsl(28 90% 40%)', RED, 'hsl(355 75% 34%)'][k] : 'hsl(var(--muted))' }}>{n}</div>)}</div>
          <Verdict tone={step === 0 ? 'ok' : step <= 2 ? 'warn' : 'stop'} title={`${names[step]}. ${place.length ? `Where: ${place.join(' and ')}.` : 'No sound gives the place.'}`}>{act}{fail && ' Less noise is the bad news here.'}</Verdict>
          {on.length > 0 && <ul className="space-y-1 text-sm">{on.map((s) => <li key={s}><b>{SIGNS[s].l}:</b> {SIGNS[s].w}</li>)}</ul>}
        </div>
      </div>
      <Small>The five steps are a teaching ladder, not a validated score. Causes and treatment by level: <Go id="child-breathing">Child breathing</Go>.</Small>
    </Frame>
  );
}

/* ═════════════ kid-weight ═════════════ */
const K_SET = [{ l: 'Lean 3-year-old', v: { age: 36, cm: 95, mom: 12.8, arm: 15 } }, { l: 'Heavy 7-year-old', v: { age: 84, cm: 124, mom: 36, arm: 25 } }, { l: '6-month-old', v: { age: 6, cm: 66, mom: 7.4, arm: 13 } }, { l: 'Tall 9-year-old', v: { age: 108, cm: 139, mom: 31, arm: 20 } }];
function KidWeight() {
  const [i, setI] = useState(K_SET[1].v); const set = (p: Partial<typeof i>) => setI((o) => ({ ...o, ...p })); const [use, setUse] = useState<'mom' | 'tape' | 'age'>('mom');
  const z = zoneOf(i.cm); const mid = (z.lo + z.hi) / 2; const a = apls(i.age); const y = Math.floor(i.age / 12); const est = { mom: i.mom, tape: mid, age: a }; const kg = est[use]; const d = kidDoses(kg);
  const rows = [{ k: 'mom' as const, l: 'Parent says', v: i.mom, w10: 69.8, w20: 87.1, c: GREEN }, { k: 'tape' as const, l: `Length: ${z.name.toLowerCase()} zone`, v: mid, w10: 55.6, w20: 81.2, c: BLUE }, { k: 'age' as const, l: 'Age formula', v: a, w10: 40.4, w20: 65, c: AMBER }];
  const X = (v: number) => 14 + (clamp(v, 0, 55) / 55) * 312; const spreadPct = Math.round((Math.max(i.mom, mid, a) / Math.max(1, Math.min(i.mom, mid, a)) - 1) * 100); const L = (cm: number) => 14 + ((cm - 46) / 100.5) * 312;
  return (
    <Frame id="kid-weight" title="No scale, one child" sub="Three estimates with their error. Pick one and see what it does to the doses." src={['tr-weight', 'tr-formula', 'tr-tape', 'tr-ssckids', 'tr-arrest', 'tr-sugar', 'tr-cuff']}>
      <Presets items={K_SET} onPick={setI} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Slider label="Age" value={i.age} min={1} max={144} unit=" months" onChange={(age) => set({ age })} hint={i.age >= 24 ? `${y} years ${i.age % 12} months` : undefined} />
          <Slider label="Length, crown to heel" value={i.cm} min={46} max={146} unit=" cm" onChange={(cm) => set({ cm })} />
          <Slider label="Weight the parent gives" value={i.mom} min={2} max={50} step={0.2} unit=" kg" onChange={(mom) => set({ mom })} hint={`${round(i.mom * 2.2046, 0)} lb. Write only kilograms.`} />
          <Slider label="Upper arm, around" value={i.arm} min={8} max={34} unit=" cm" onChange={(arm) => set({ arm })} />
        </div>
        <div>
          <svg viewBox="0 0 340 262" className="h-auto w-full" role="img" aria-label="Length tape and three weight estimates with 20 percent error bars">
            <title>{`Estimates: parent ${i.mom} kg, length ${mid} kg, age formula ${a} kg`}</title>
            {ZONES.map((q) => <rect key={q.name} x={L(q.from)} width={L(q.to) - L(q.from) - 1} y={24} height={20} fill={q.name === 'White' ? '#f8fafc' : q.name === 'Gray' ? '#9ca3af' : `hsl(${q.hue} 70% 55%)`} stroke={q.name === z.name ? 'currentColor' : 'hsl(220 10% 60%)'} strokeWidth={q.name === z.name ? 2.4 : 0.6} />)}
            <path d={`M${L(i.cm)},22 l-6,-9 h12Z`} fill="currentColor" /><text x={14} y={58} fontSize={10.5} fill="currentColor">46 cm</text><text x={326} y={58} fontSize={10.5} textAnchor="end" fill="currentColor">146 cm</text><text x={170} y={58} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{z.name}: {z.lo} to {z.hi} kg</text>
            {rows.map((r, k) => { const yy = 88 + k * 48; return (
              <g key={r.k} opacity={use === r.k ? 1 : 0.6}>
                <text x={14} y={yy - 7} fontSize={11.5} fontWeight={use === r.k ? 700 : 400} fill="currentColor">{r.l}: {round(r.v, 1)} kg</text>
                <rect x={X(r.v * 0.8)} width={Math.max(2, X(r.v * 1.2) - X(r.v * 0.8))} y={yy} height={14} rx={4} fill={r.c} fillOpacity={0.22} /><rect x={X(r.v * 0.9)} width={Math.max(2, X(r.v * 1.1) - X(r.v * 0.9))} y={yy} height={14} rx={4} fill={r.c} fillOpacity={0.45} /><rect x={X(r.v) - 1.5} y={yy - 3} width={3} height={20} fill={r.c} />
                <text x={326} y={yy - 7} fontSize={10} textAnchor="end" fill="currentColor">{Math.round(r.w10)}% within 10%</text>
              </g>); })}
            {[0, 10, 20, 30, 40, 50].map((v) => <g key={v}><path d={`M${X(v)},224 v5`} stroke="currentColor" /><text x={X(v)} y={242} fontSize={10.5} textAnchor="middle" fill="currentColor">{v}</text></g>)}
            <path d="M14,224 H326" stroke="currentColor" strokeOpacity={0.5} /><text x={170} y={257} fontSize={10.5} textAnchor="middle" fill="currentColor">kg (dark band 10%, light band 20%)</text>
          </svg>
        </div>
      </div>
      <div className="mt-3"><Segmented label="Dose with" value={use} options={[{ v: 'mom', l: 'Parent' }, { v: 'tape', l: 'Length' }, { v: 'age', l: 'Age formula' }]} onChange={setUse} /></div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Weight used" value={`${round(kg, 1)} kg`} /><Stat label="Fluid, 10 to 20 mL/kg" value={`${d.bolusLo} to ${d.bolusHi} mL`} /><Stat label="Arrest epinephrine 0.01 mg/kg" value={`${d.epiMg} mg = ${d.epiMl} mL`} />
        <Stat label="First shock, 2 J/kg" value={`${d.shock} J`} /><Stat label="Dextrose 10%, 2.5 to 5 mL/kg" value={`${d.d10Lo} to ${d.d10Hi} mL`} /><Stat label="Cuff bladder: width, length" value={`${round(0.4 * i.arm, 1)} x ${round(0.8 * i.arm, 0)} cm`} />
      </div>
      <div className="mt-2"><Verdict tone={spreadPct > 30 ? 'warn' : 'info'} title={`The three estimates differ by ${spreadPct}%`}>{spreadPct > 30 ? 'Body shape explains most of this. A length tape and an age formula do not see a heavy or a thin child. Trust the parent, or a tape that grades body shape, and weigh as soon as you can.' : 'They agree here. The parent still beats the other two on average, and a tape that grades body shape beats all three (78% within 10%).'}</Verdict></div>
      <Small>Epinephrine volume is for 0.1 mg/mL into a vein or bone, at most 1 mg. Formula: {i.age < 12 ? `0.5 x ${i.age} months + 4` : i.age < 72 ? `2 x ${y} + 8` : `3 x ${y} + 7`} = {round(a, 1)} kg{i.age >= 12 && i.age < 72 ? `; the other common one, 3 x ${y} + 7, gives ${luscombe(y)} kg` : ''}.</Small>
    </Frame>
  );
}

/* ═════════════ threshold-lab ═════════════ */
interface TState { pre: number; se: number; sp: number; good: number; harm: number; test: number }
const T_SET: { l: string; say: string; v: TState }[] = [
  { l: 'Middle risk, fair test', say: 'The classic case: the test decides.', v: { pre: 30, se: 90, sp: 90, good: 10, harm: 1, test: 0.1 } },
  { l: 'Well child, head bump', say: 'The disease is rare and the scan is not free.', v: { pre: 0.5, se: 98, sp: 90, good: 10, harm: 2, test: 0.5 } },
  { l: 'Safe rescue drug', say: 'Large gain, almost no harm: treat on suspicion.', v: { pre: 45, se: 80, sp: 80, good: 20, harm: 0.5, test: 0.3 } },
  { l: 'Dangerous drug', say: 'The treatment can hurt as much as it helps: prove it first.', v: { pre: 55, se: 95, sp: 95, good: 10, harm: 8, test: 0.1 } },
];
const pct = (p: number) => (p < 0.0005 ? 'under 0.1%' : p < 0.0995 ? `${round(100 * p, 1)}%` : `${Math.round(100 * p)}%`);
function Fagan({ pre, up, down, hp, hn }: { pre: number; up: number; down: number; hp: number; hn: number }) {
  const Lg = (p: number) => Math.log10(clamp(p, 0.001, 0.995) / (1 - clamp(p, 0.001, 0.995))); const top = 22, H = 226; const S = 3;
  const yPre = (p: number) => top + ((clamp(Lg(p), -S, S) + S) / (2 * S)) * H; const yPost = (p: number) => top + ((S - clamp(Lg(p), -S, S)) / (2 * S)) * H; const yLr = (lr: number) => top + H / 2 - (Math.log10(clamp(lr, 0.001, 1000)) / (2 * S)) * (H / 2) * 1;
  const ps = [0.001, 0.01, 0.05, 0.2, 0.5, 0.8, 0.95, 0.99]; const lrs = [0.001, 0.01, 0.1, 1, 10, 100, 1000]; const line = (lr: number, c: string) => {
    // the line runs through the LR mark; where the answer leaves the scale it is cut at the edge of the chart
    const y0 = yPre(pre), end = 2 * yLr(lr) - y0; const edge = clamp(end, top - 2, top + H + 2); const off = Math.abs(end - edge) > 0.5; const x1 = off && Math.abs(end - y0) > 0.01 ? 62 + (216 * (edge - y0)) / (end - y0) : 278;
    return <g><path d={`M62,${y0.toFixed(1)} L${x1.toFixed(1)},${edge.toFixed(1)}`} stroke={c} strokeWidth={2.4} /><circle cx={170} cy={yLr(lr)} r={4} fill={c} />{!off && <circle cx={278} cy={edge} r={5} fill={c} />}</g>;
  };
  return (
    <svg viewBox="0 0 340 276" className="h-auto w-full" role="img" aria-label={`Nomogram: pretest ${pct(pre)}, positive ${pct(hp)}, negative ${pct(hn)}`}>
      <title>{`Nomogram: pretest ${pct(pre)}, positive ${pct(hp)}, negative ${pct(hn)}`}</title>
      <g stroke="currentColor" strokeWidth={1.2}><path d={`M62,${top} V${top + H} M278,${top} V${top + H} M170,${yLr(1000)} V${yLr(0.001)}`} /></g>
      <g fontSize={10.5} fill="currentColor">
        {ps.map((p) => <g key={p}><path d={`M58,${yPre(p)} h8 M274,${yPost(p)} h8`} stroke="currentColor" /><text x={53} y={yPre(p) + 3.5} textAnchor="end">{round(p * 100, 1)}</text><text x={287} y={yPost(p) + 3.5}>{round(p * 100, 1)}</text></g>)}
        {lrs.map((v) => <g key={v}><path d={`M166,${yLr(v)} h8`} stroke="currentColor" /><text x={162} y={yLr(v) + 3.5} textAnchor="end" fontSize={9.5}>{v}</text></g>)}
        <text x={62} y={12} textAnchor="middle" fontWeight={700}>before %</text><text x={170} y={12} textAnchor="middle" fontWeight={700}>LR</text><text x={278} y={12} textAnchor="middle" fontWeight={700}>after %</text>
      </g>
      {line(down, BLUE)}{line(up, RED)}<circle cx={62} cy={yPre(pre)} r={6} fill="currentColor" stroke="hsl(var(--background))" strokeWidth={2} />
      <g fontSize={11} fontWeight={700}><text x={62} y={268} textAnchor="middle" fill="currentColor">{pct(pre)}</text><text x={236} y={268} textAnchor="middle" fill={RED}>+ {pct(hp)}</text><text x={300} y={268} textAnchor="middle" fill={BLUE}>- {pct(hn)}</text></g>
    </svg>
  );
}
function ThresholdLab() {
  const [k, setK] = useState(0); const [i, setI] = useState<TState>(T_SET[0].v); const [own, setOwn] = useState(false); const set = (p: Partial<TState>) => { setI((o) => ({ ...o, ...p })); setOwn(true); };
  const pre = clamp(i.pre / 100, 0.001, 0.99), se = i.se / 100, sp = i.sp / 100; const t = thresholds(se, sp, i.good, i.harm, i.test); const up = lrPos(se, sp), down = lrNeg(se, sp); const hp = post(pre, up), hn = post(pre, down);
  const zone = t.useless ? (pre < t.treatOnly ? 'no' : 'treat') : pre < t.low ? 'no' : pre > t.high ? 'treat' : 'test'; const X = (p: number) => 12 + clamp(p, 0, 1) * 316;
  const out = { no: { t: 'ok' as const, h: 'No test, no treatment', d: `At ${pct(pre)} the harm of the test and of its false positives outweighs the gain. A positive result would lift the chance only to ${pct(hp)}.` }, test: { t: 'info' as const, h: 'Test: the answer decides', d: `Positive lifts ${pct(pre)} to ${pct(hp)}: treat. Negative drops it to ${pct(hn)}: do not.` }, treat: { t: 'warn' as const, h: 'Treat without waiting for the test', d: `Even a negative result would leave ${pct(hn)}, and at that chance treating still helps more than it harms.` } }[zone];
  const Lab = ({ a, b, l, c }: { a: number; b: number; l: string; c: string }) => (b - a > 0.001 ? <g><rect x={X(a)} width={Math.max(1, X(b) - X(a))} y={44} height={34} fill={c} />{b - a > 0.13 && <text x={(X(a) + X(b)) / 2} y={66} textAnchor="middle" fontSize={12.5} fontWeight={700} fill="#fff">{l}</text>}</g> : null);
  return (
    <Frame id="threshold-lab" title="Test, treat, or neither?" sub="Set the chance of disease, the test and the harms. Watch the two lines move." src={['tr-pauker', 'tr-fagan', 'tr-lr']}>
      <Presets items={T_SET.map((p, n) => ({ l: p.l, v: n }))} onPick={(n) => { setK(n); setI(T_SET[n].v); setOwn(false); }} />
      {!own && <p className="mb-2 text-sm">{T_SET[k].say}</p>}
      <svg viewBox="0 0 340 122" className="h-auto w-full" role="img" aria-label={`Testing zone from ${pct(t.low)} to ${pct(t.high)}, patient at ${pct(pre)}`}>
        <title>{`Testing zone from ${pct(t.low)} to ${pct(t.high)}, patient at ${pct(pre)}`}</title>
        {Lab({ a: 0, b: t.low, l: 'leave', c: 'hsl(150 50% 33%)' })}{!t.useless && Lab({ a: t.low, b: t.high, l: 'test', c: 'hsl(212 65% 45%)' })}{Lab({ a: t.high, b: 1, l: 'treat', c: 'hsl(350 60% 45%)' })}
        <path d={`M${X(pre)},84 l-7,13 h14Z`} fill="currentColor" /><path d={`M${X(pre)},42 V84`} stroke="currentColor" strokeWidth={2.4} />
        {zone === 'test' && <g fill="none" strokeWidth={2}><path d={`M${X(pre)},40 Q${(X(pre) + X(hp)) / 2},8 ${X(hp)},38`} stroke={RED} /><circle cx={X(hp)} cy={39} r={4} fill={RED} /><path d={`M${X(pre)},40 Q${(X(pre) + X(hn)) / 2},16 ${X(hn)},38`} stroke={BLUE} /><circle cx={X(hn)} cy={39} r={4} fill={BLUE} /></g>}
        <g fontSize={11} fill="currentColor"><text x={clamp(X(pre), 30, 300)} y={110} textAnchor="middle" fontWeight={700}>you: {pct(pre)}</text>{X(pre) > 70 && <text x={12} y={95}>0%</text>}{X(pre) < 270 && <text x={328} y={95} textAnchor="end">100%</text>}</g>
      </svg>
      <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Testing threshold" value={t.useless ? 'none' : pct(t.low)} /><Stat label="Treatment threshold" value={pct(t.high)} /><Stat label="LR+" value={round(up, 1)} tone={RED} /><Stat label="LR-" value={round(down, 2)} tone={BLUE} /></div>
      <div className="mt-2"><Verdict tone={out.t} title={out.h}>{out.d}{t.useless && ' With these numbers the test costs more than it can ever give, so there is no testing zone.'}</Verdict></div>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Slider label="Chance before the test" value={i.pre} min={0.5} max={99} step={0.5} unit="%" onChange={(p) => set({ pre: p })} />
          <Slider label="Sensitivity" value={i.se} min={50} max={99} unit="%" onChange={(x) => set({ se: x })} /><Slider label="Specificity" value={i.sp} min={50} max={99} unit="%" onChange={(x) => set({ sp: x })} />
          <Slider label="Good done by treating a sick patient" value={i.good} min={1} max={20} step={0.5} onChange={(x) => set({ good: x })} accent={GREEN} />
          <Slider label="Harm done by treating a well one" value={i.harm} min={0.5} max={20} step={0.5} onChange={(x) => set({ harm: x })} accent={RED} />
          <Slider label="Harm of the test itself" value={i.test} min={0} max={3} step={0.1} onChange={(x) => set({ test: x })} accent={AMBER} hint="All three on one scale of your choice. Only the ratios matter." />
        </div>
        <div><Fagan pre={pre} up={up} down={down} hp={hp} hn={hn} /><p className="text-center text-xs text-muted-foreground">Lay a ruler: red for a positive result, blue for a negative one.</p></div>
      </div>
      <Small>With F+ = 1 - specificity and F- = 1 - sensitivity: testing threshold = (F+ x harm + test harm) / (F+ x harm + sensitivity x good); treatment threshold = (specificity x harm - test harm) / (specificity x harm + F- x good).</Small>
    </Frame>
  );
}

/* ═════════════ rule-in-people ═════════════ */
const KINDS = { caught: { l: 'Sick, found', c: RED }, missed: { l: 'Sick, missed', c: 'hsl(48 100% 50%)' }, scanned: { l: 'Well, tested anyway', c: 'hsl(212 60% 62%)' }, spared: { l: 'Well, spared', c: 'hsl(150 25% 62%)' } } as const;
type Kind = keyof typeof KINDS;
const ring = (r: number) => (x: number, y: number) => `M${round(x - r, 1)},${y}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`;
const DOT: Record<Kind, (x: number, y: number) => string> = { caught: (x, y) => `M${round(x - 3.4, 1)},${round(y - 3.4, 1)}h6.8v6.8h-6.8Z`, missed: (x, y) => `M${x - 4},${y + 3.6}L${x},${y - 4.4}L${x + 4},${y + 3.6}Z`, scanned: ring(2.9), spared: ring(2.5) };
function RulePeople() {
  const [id, setId] = useState(RULES[0].id); const r = RULES.find((x) => x.id === id) ?? RULES[0]; const [prev, setPrev] = useState(round(100 * RULES[0].prev, 1)); const [low, setLow] = useState(false); const [mixed, setMixed] = useState(false); const [every, setEvery] = useState(false);
  const sens = every ? 1 : low ? r.lowSens : r.sens; const spec = every ? 0 : r.spec; const n = per1000(sens, spec, prev / 100);
  const dots = useMemo(() => { const xs: Kind[] = [...Array<Kind>(n.missed).fill('missed'), ...Array<Kind>(n.caught).fill('caught'), ...Array<Kind>(n.scanned).fill('scanned'), ...Array<Kind>(n.spared).fill('spared')]; return mixed ? shuffled(stream(42), xs) : xs; }, [n.missed, n.caught, n.scanned, n.spared, mixed]);
  const tested = n.caught + n.scanned; const per = n.caught > 0 ? Math.round(tested / n.caught) : null;
  return (
    <Frame id="rule-in-people" title="One rule, one thousand people" sub="Each dot is a person the rule was made for." src={[...new Set(RULES.map((x) => x.src)), 'tr-miss']}>
      <div className="mb-3 flex flex-wrap gap-1.5">{RULES.map((x) => <Chip key={x.id} on={x.id === id} onClick={() => { setId(x.id); setPrev(round(100 * x.prev, 1)); setLow(false); }}>{x.name}</Chip>)}</div>
      <p className="text-sm"><b>Who:</b> {r.who}. <b>Looks for:</b> {r.target}.</p>
      <div className="mt-2 grid gap-4 md:grid-cols-[1.25fr_1fr]">
        <svg viewBox="0 0 340 218" className="h-auto w-full" role="img" aria-label={`Of 1,000: ${n.caught} sick and found, ${n.missed} sick and missed, ${n.scanned} well but tested, ${n.spared} well and spared`}>
          <title>{`Of 1,000: ${n.caught} found, ${n.missed} missed, ${n.scanned} tested for nothing, ${n.spared} spared`}</title>
          {(Object.keys(KINDS) as Kind[]).map((q) => <path key={q} d={dots.map((d, k) => (d === q ? DOT[q](round(8 + (k % 40) * 8.3, 1), round(8 + Math.floor(k / 40) * 8.3, 1)) : '')).join('')} fill={q === 'spared' ? 'none' : KINDS[q].c} stroke={q === 'spared' ? KINDS[q].c : q === 'missed' ? '#000' : 'none'} strokeWidth={q === 'missed' ? 0.9 : 1.2} />)}
        </svg>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2"><Stat label="Sick, found (square)" value={n.caught} tone={RED} /><Stat label="Sick, missed (triangle)" value={n.missed} /><Stat label="Well, tested (filled dot)" value={n.scanned} tone={BLUE} /><Stat label="Well, spared (ring)" value={n.spared} tone={GREEN} /></div>
          <Toggle label="Use the worst case of the interval" hint={`Sensitivity ${round(100 * r.lowSens, 1)}% instead of ${round(100 * r.sens, 1)}%`} on={low} onChange={setLow} />
          <Toggle label={`No rule: ${r.act} for everyone`} on={every} onChange={setEvery} /><Toggle label="Mix the dots, as they walk in" on={mixed} onChange={setMixed} />
          <Slider label="Disease in your patients" value={prev} min={0.1} max={40} step={0.1} unit="%" onChange={setPrev} hint={`In the study: ${round(100 * r.prev, 1)}%`} />
        </div>
      </div>
      <div className="mt-3"><Verdict tone={n.missed > 0 ? 'warn' : 'info'} title={`${tested} of 1,000 get the ${r.act}${per ? `, about ${per} for each case found` : ''}`}>{n.missed > 0 ? `${n.missed} sick ${n.missed === 1 ? 'person goes' : 'people go'} home unfound. ` : n.missExact > 0.05 ? `Expected misses: ${round(n.missExact, 1)} per 1,000, too few for a whole dot. ` : ''}{r.note} A positive rule is no diagnosis: {tested > 0 ? Math.round((100 * n.scanned) / tested) : 0}% of the people it flags are well.</Verdict></div>
      <Small>Sensitivity is held fixed when you move the disease slider. In real life a different mix of patients changes it too (spectrum).</Small>
    </Frame>
  );
}

/* ═════════════ bias-spotter ═════════════ */
type Bias = 'anchor' | 'closure' | 'frame' | 'momentum' | 'avail' | 'search' | 'blame' | 'base' | 'over' | 'confirm';
const BIAS: Record<Bias, { l: string; d: string; fix: string }> = {
  anchor: { l: 'Anchoring', d: 'The first impression holds although new facts pull away from it.', fix: 'At each new result ask: would I pick this diagnosis if I met the patient now?' },
  closure: { l: 'Premature closure', d: 'The search ends as soon as one answer seems good enough.', fix: 'Say out loud: what else could this be, and what is the worst it could be?' },
  frame: { l: 'Framing', d: 'The way the story is worded steers the thinking.', fix: 'Retell the story in neutral words, from the patient, before reading the label.' },
  momentum: { l: 'Diagnosis momentum', d: 'A label hardens as it is passed on, with no new evidence.', fix: 'At handoff ask: what supports this, and what is still open?' },
  avail: { l: 'Availability', d: 'What you saw or heard of lately feels more likely than it is.', fix: 'Start from how common the disease is in patients like this.' },
  search: { l: 'Search satisfied', d: 'One finding is found and the looking stops.', fix: 'After the first finding, finish the whole list: second fracture, second drug, second injury.' },
  blame: { l: 'Blaming the person', d: 'Trouble is put down to character, drinking or weight.', fix: 'Ask what you would do if this were a stranger in a suit. Do the full exam.' },
  base: { l: 'Base rate neglect', d: 'A rare disease is chased, or a common one ignored, without regard to numbers.', fix: 'Write down the pretest probability before you order.' },
  over: { l: 'Overconfidence', d: 'Acting on a hunch without checking what could be checked.', fix: 'Name the one fact that would prove you wrong, and look for it.' },
  confirm: { l: 'Confirmation bias', d: 'Facts that fit are collected, facts that do not fit are explained away.', fix: 'List what does not fit. If the list has two items, start again.' },
};
const STORY: { b: Bias; s: (a: number) => string }[] = [
  { b: 'anchor', s: (a) => `${a}-year-old, "gastroenteritis" at 8 PM. By midnight the pain sits low on the right and hurts to touch. The note still says gastroenteritis, and more antiemetic is ordered.` },
  { b: 'anchor', s: (a) => `${a}-year-old with a known migraine has the worst headache of life, peaking in seconds. The plan stays "her migraine", even after she faints in the corridor.` },
  { b: 'closure', s: (a) => `${a}-year-old fell. A urine dip shows white cells, so "urinary infection" explains the fall. Nobody takes a pulse. It is 38.` },
  { b: 'closure', s: () => '3-year-old with wheeze gets albuterol for "asthma" and goes home. Nobody asks how it began. It began with a peanut.' },
  { b: 'frame', s: (a) => `The ambulance calls in "another anxious one, ${a}". The first question in the room is about stress, not about the chest pressure.` },
  { b: 'frame', s: () => 'The board reads "frequent flyer, wants opioids". The spreading redness under his sock is found by the nurse who removes it.' },
  { b: 'momentum', s: (a) => `School nurse: maybe a panic attack. Urgent care: panic attack. ED triage: known panic disorder. The ${Math.max(14, a % 18)}-year-old has a glucose of 480.` },
  { b: 'momentum', s: () => '"Viral, just waiting for a ride" is handed over at 7 AM and again at 3 PM. The baby has not fed since noon.' },
  { b: 'avail', s: (a) => `Last week the doctor missed a meningitis. Today a ${a}-year-old with a cold, a clear head and a soft neck is sent for a lumbar puncture.` },
  { b: 'avail', s: () => 'After a news story on measles, three children with hives in one morning are placed in isolation before anyone looks closely.' },
  { b: 'search', s: () => 'The film shows a broken ulna. The arm is splinted. The dislocated radial head at the elbow is on the same film.' },
  { b: 'search', s: (a) => `${a}-year-old took too many sleeping tablets. The level is sent, the plan is made. No one asks about other pills, and no acetaminophen level is drawn.` },
  { b: 'blame', s: (a) => `${a}-year-old smells of beer and slurs. "Let him sleep it off." The swelling behind the ear is noticed at change of shift.` },
  { b: 'blame', s: () => 'A teenager who missed insulin doses is called "non-compliant". No one asks why. The family lost insurance two weeks ago.' },
  { b: 'base', s: (a) => `A healthy ${a}-year-old has tension headache. A rare tumor marker is ordered "to be complete". It comes back slightly raised, and three weeks of scans follow.` },
  { b: 'base', s: () => 'A strep test is sent in a 1-year-old with a runny nose and cough. It is positive. The child is a carrier with a cold.' },
  { b: 'over', s: () => '"I can feel that this belly is benign." No pregnancy test is sent. She did say that her period was late.' },
  { b: 'over', s: (a) => `The senior looks from the door at a ${a}-year-old with back pain: "Muscle." The nurse says that the pulses in the legs differ. "Muscle."` },
  { b: 'confirm', s: () => 'Suspected pneumonia. The film is clear ("too early"), the lungs are clear ("he is dry"), there is no fever ("took ibuprofen"). Antibiotics are started. The leg pain is not mentioned.' },
  { b: 'confirm', s: (a) => `Kidney stone in a ${a}-year-old. No blood in the urine: "happens". No stone on ultrasound: "passed". Pressure 92/50: "the morphine".` },
];
const FIT: Partial<Record<Bias, Bias[]>> = { anchor: ['confirm', 'momentum'], confirm: ['anchor'], closure: ['search'], search: ['closure'], frame: ['blame', 'momentum'], blame: ['frame'], momentum: ['frame', 'anchor'], over: ['closure'], avail: ['base'], base: ['avail'] };
function BiasSpotter() {
  const [seed, setSeed] = useState(0); const [g, setG] = useState<Bias | null>(null); const [s, setS] = useState({ n: 0, ok: 0 });
  const q = useMemo(() => { const N = STORY.length; const deck = shuffled(stream(300 + Math.floor(seed / N)), STORY.map((_, i) => i)); const it = STORY[deck[seed % N]]; const r = stream(seed + 71); const near = FIT[it.b] ?? []; const far = (Object.keys(BIAS) as Bias[]).filter((x) => x !== it.b && !near.includes(x)); return { b: it.b, text: it.s(24 + Math.floor(r() * 50)), opts: shuffled(r, [it.b, ...shuffled(r, far).slice(0, 3)]), near }; }, [seed]);
  return (
    <Frame id="bias-spotter" title="Name the thinking error" sub="Short stories from a busy department. The facts are in front of them; the thought went wrong." src={['tr-croskerry', 'tr-saposnik', 'tr-ahrq']}>
      <div className="rounded-xl border-2 border-dashed p-3 text-base font-medium leading-relaxed">{q.text}</div>
      <div className="mt-3 flex items-baseline justify-between text-sm"><span className="font-medium">Which error leads?</span><span className="text-xs text-muted-foreground" aria-live="polite">{s.ok} of {s.n} right</span></div>
      <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
        {q.opts.map((o) => <button key={o} type="button" disabled={!!g} onClick={() => { if (g) return; setG(o); setS((x) => ({ n: x.n + 1, ok: x.ok + Number(o === q.b) })); }} className={cn('rounded-xl border p-2.5 text-left text-sm transition', !g && 'hover:border-primary hover:bg-primary/5', g && o === q.b && 'ring-2 ring-emerald-500', g === o && o !== q.b && 'ring-2 ring-rose-500')}><b>{BIAS[o].l}</b><span className="block text-xs text-muted-foreground">{BIAS[o].d}</span></button>)}
      </div>
      {g && (
        <div className="fade-in mt-3 space-y-2">
          <Verdict tone={g === q.b ? 'ok' : 'warn'} title={BIAS[q.b].l}><b>The way out:</b> {BIAS[q.b].fix}{q.near.length > 0 && <span className="mt-1 block text-xs">Close relatives: {q.near.map((x) => BIAS[x].l.toLowerCase()).join(', ')}. Real errors often hold more than one.</span>}</Verdict>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => { setSeed(0); setG(null); setS({ n: 0, ok: 0 }); }}><RotateCcw className="h-4 w-4" /> Restart</Button><Button onClick={() => { setSeed((x) => x + 1); setG(null); }}><Shuffle className="h-4 w-4" /> Next story</Button></div>
        </div>
      )}
      <Small>The remedies are reasonable habits. No single one has been proven to lower errors in emergency patients.</Small>
    </Frame>
  );
}

export const TOOLS_TR: Record<string, () => ReactElement> = {
  'esi-desk': () => <EsiDesk />,
  'esi-tree': () => <EsiTree />,
  'mci-sorter': () => <MciSorter />,
  'vitals-by-age': () => <VitalsByAge />,
  'news2-lab': () => <News2Lab />,
  'oximeter-truth': () => <OximeterTruth />,
  'pat-door': () => <PatDoor />,
  'breathing-signs': () => <BreathingSigns />,
  'kid-weight': () => <KidWeight />,
  'threshold-lab': () => <ThresholdLab />,
  'rule-in-people': () => <RulePeople />,
  'bias-spotter': () => <BiasSpotter />,
};
