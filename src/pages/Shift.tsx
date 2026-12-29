import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, RotateCcw } from 'lucide-react';
import { Monitor } from '@/components/ed/Monitor';
import { Cite } from '@/components/ui/Cite';
import { TOPIC } from '@/content/topics';
import { cn } from '@/lib/utils';
import { patternStrip, potassiumBeat, makeBeat, type RhythmSpec, type StripSpec } from '@/lib/ecg';
import { act, COUNT, here, keys, leave, LENGTH, newShift, safe, score, shiftScore, vitals, wait, type Live, type Shift } from '@/sim/shift';
import { useProgress } from '@/store/progress';

const clock = (m: number) => `${String(7 + Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const DOT = { info: 'bg-sky-500', bad: 'bg-rose-500', good: 'bg-emerald-500' };

function rhythm(x: Live): RhythmSpec | StripSpec | undefined {
  const v = vitals(x);
  if (v.hr < 5) return undefined;
  if (x.p.id === 'stemi') return patternStrip('stemi-inferior', {}, v.hr);
  if (x.p.id === 'hyperk') return { kind: 'sinus', rate: v.hr, beat: x.done.ca ? {} : makeBeat(potassiumBeat(8)) };
  return undefined;
}

function Bed({ s, x, on, pick }: { s: Shift; x: Live; on: boolean; pick: () => void }) {
  const v = vitals(x); const mins = s.now - x.arr; const seen = Object.keys(x.done).length > 0;
  return (
    <button type="button" onClick={pick} aria-pressed={on} className={cn('flex min-w-0 flex-col items-stretch justify-start rounded-xl border p-3 text-left transition', on ? 'border-primary ring-2 ring-primary/40' : 'hover:bg-muted', x.left && 'opacity-55', x.stage > 0 && !x.left && 'border-rose-500/70 bg-rose-500/10')}>
      <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground"><span className="font-semibold text-foreground">Bed {x.bed}</span><span className="tabular-nums">{x.left ? 'left' : `${mins} min here`}</span></span>
      <span className="mt-1 block text-sm font-semibold">{x.p.who}</span>
      <span className="block text-sm">{x.p.line}</span>
      <span className="mt-1.5 block text-xs tabular-nums text-muted-foreground">HR {v.hr} · BP {v.sbp}/{v.dbp} · RR {v.rr} · SpO2 {v.spo2}%{v.tempC !== undefined ? ` · ${v.tempC.toFixed(1)} °C` : ''}</span>
      <span className={cn('mt-1.5 self-start rounded-full px-2 py-0.5 text-[11px] font-medium', x.left ? 'bg-muted' : x.stage > 0 ? 'bg-rose-600 text-white' : seen ? 'bg-sky-500/15 text-sky-800 dark:text-sky-300' : 'bg-amber-500/15 text-amber-800 dark:text-amber-300')}>{x.left ? 'done' : x.stage > 0 ? 'getting worse' : seen ? 'under way' : 'not seen'}</span>
    </button>
  );
}

function Room({ s, x, set }: { s: Shift; x: Live; set: (n: Shift) => void }) {
  const last = [...s.log].reverse().filter((l) => l.bed === x.bed).slice(0, 6);
  return (
    <section className="space-y-3 rounded-2xl border bg-card p-4" aria-label={`Bed ${x.bed}`}>
      <div>
        <h2 className="text-lg font-semibold">Bed {x.bed}: {x.p.who}</h2>
        <p>{x.p.line} <span className="text-muted-foreground">{x.p.hint}</span></p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <Monitor v={vitals(x)} rhythm={rhythm(x)} pulse={vitals(x).hr > 0} alarm={Object.fromEntries((x.p.alarm ?? []).map((k) => [k, true]))} label={`Monitor, bed ${x.bed}`} />
      {!x.left && (
        <div className="space-y-3 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div>
            <h3 className="mb-1.5 text-sm font-semibold">What do you do? <span className="font-normal text-muted-foreground">The number is minutes of your time.</span></h3>
            <div className="flex flex-wrap gap-2">
              {[...x.p.acts].sort((a, b) => a.label.localeCompare(b.label)).map((a) => {
                const d = x.done[a.id];
                return <button key={a.id} type="button" disabled={!!d || s.over} onClick={() => set(act(s, x.bed, a.id))} className={cn('rounded-xl border px-3 py-2 text-left text-sm font-medium', d ? 'opacity-50' : 'hover:bg-muted')}>{a.label} <span className="whitespace-nowrap text-xs text-muted-foreground">{d ? (s.now < d.back ? `back ${clock(d.back)}` : 'done') : `${a.min} min${a.back ? `, result ${a.back}` : ''}`}</span></button>;
              })}
            </div>
          </div>
          <div>
            <h3 className="mb-1.5 text-sm font-semibold">Where does this patient go?</h3>
            <div className="flex flex-wrap gap-2">{x.p.leave.map((l) => <button key={l.id} type="button" disabled={s.over} onClick={() => set(leave(s, x.bed, l.id))} className="rounded-xl border border-primary/50 px-3 py-2 text-left text-sm font-medium text-primary hover:bg-muted">{l.label}</button>)}</div>
          </div>
        </div>
      )}
      {last.length > 0 && <ul className="space-y-1 text-sm lg:col-start-1" aria-live="polite">{last.map((l, i) => <li key={`${l.t}-${i}-${l.text.slice(0, 12)}`} className="flex gap-2"><span className="w-11 shrink-0 tabular-nums text-muted-foreground">{clock(l.t)}</span><span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', DOT[l.tone])} /><span className={cn(l.tone === 'bad' && 'font-medium text-rose-700 dark:text-rose-300')}>{l.text}</span></li>)}</ul>}
      </div>
    </section>
  );
}

function Debrief({ s, again }: { s: Shift; again: () => void }) {
  const total = shiftScore(s);
  return (
    <section className="space-y-4">
      <div className="rounded-2xl border bg-card p-5">
        <h2 className="text-xl font-bold">End of the shift: {total} of 100</h2>
        <p className="mt-1 text-muted-foreground">{s.pts.filter((x) => x.stage > 0).length} of {COUNT} patients got worse before the step that would have stopped it. A patient who cannot wait counts three times one who can.</p>
        <button type="button" onClick={again} className="mt-3 inline-flex items-center gap-1 rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground"><RotateCcw className="h-4 w-4" /> New shift</button>
      </div>
      {s.pts.map((x) => {
        const r = score(x); const span = Math.max(x.p.goal, r.keyMin ?? 0, 60) * 1.15; const X = (m: number) => 6 + (Math.min(m, span) / span) * 300;
        return (
          <article key={x.bed} className="rounded-2xl border bg-card p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="font-semibold">Bed {x.bed}: {x.p.who}</h3><span className="font-bold tabular-nums">{r.total}/100</span></div>
            <p className="text-sm">{x.p.why}</p>
            <svg viewBox="0 0 320 44" className="mt-2 h-auto w-full max-w-xl" role="img" aria-label={`Timeline: goal ${x.p.goal} minutes, key steps ${r.keyMin === null ? 'not finished' : `finished at ${r.keyMin} minutes`}`}>
              <rect x={6} y={16} width={300} height={8} rx={4} fill="currentColor" opacity={0.12} /><rect x={6} y={16} width={X(x.p.goal) - 6} height={8} rx={4} fill="hsl(160 60% 42%)" opacity={0.6} />
              {keys(x.p).map((a, i) => { const d = x.done[a.id]; return d ? <g key={a.id}><circle cx={X(d.t - x.arr)} cy={20} r={6} fill={d.t - x.arr > x.p.goal ? 'hsl(350 75% 50%)' : 'hsl(200 80% 42%)'} stroke="hsl(var(--card))" /><text x={X(d.t - x.arr)} y={23} fontSize={8} fontWeight={700} fill="#fff" textAnchor="middle">{i + 1}</text></g> : null; })}
              {x.stageAt.map((t, i) => <path key={t + i} d={`M${X(t - x.arr)},6 l4,7 h-8Z`} fill="hsl(350 75% 50%)" />)}
              <text x={X(x.p.goal)} y={38} fontSize={9} textAnchor="middle" fill="currentColor">{x.p.goal} min</text>
            </svg>
            <ul className="mt-1 grid gap-x-4 gap-y-0.5 text-sm sm:grid-cols-2">
              {keys(x.p).map((a, i) => <li key={a.id}>{i + 1}. {a.label}: <b>{x.done[a.id] ? `${x.done[a.id].t - x.arr} min` : 'not done'}</b></li>)}
              <li>Sent to: <b>{x.left ? x.p.leave.find((l) => l.id === x.left?.id)?.label : 'still in bed'}</b>{x.left?.ok ? '' : `. Better: ${x.p.leave.find((l) => l.ok)?.label}`}</li>
              {r.errors.length > 0 && <li className="text-rose-700 dark:text-rose-300">Harmful or too early: {r.errors.join(', ')}</li>}
              {r.waste > 0 && <li className="text-muted-foreground">Steps that did not help: {r.waste}</li>}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">Goal: {x.p.goalText}. {x.p.published ? 'The time is a published target.' : 'The time is set by this game.'}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2"><Link to={`/learn/${x.p.topic}`} className="text-sm font-medium text-primary hover:underline">Learn: {TOPIC[x.p.topic]?.name ?? x.p.topic}</Link><Cite ids={x.p.src} /></div>
          </article>
        );
      })}
    </section>
  );
}

export default function ShiftPage() {
  const visit = useProgress((p) => p.visit);
  const [s, setS] = useState<Shift>(() => newShift(Date.now() % 100000));
  const [bed, setBed] = useState(1);
  const room = useRef<HTMLDivElement>(null);
  useEffect(() => visit('shift'), [visit]);
  const present = useMemo(() => s.pts.filter((x) => here(s, x)), [s]);
  const x = present.find((q) => q.bed === bed) ?? present[0];
  const again = () => { setS(newShift(Date.now() % 100000)); setBed(1); window.scrollTo(0, 0); };
  const open = s.pts.filter((q) => here(s, q) && !q.left).length;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">One shift</h1>
        <p className="text-muted-foreground">Eight patients, four hours, one of you. Time moves only when you act or wait. Decide who cannot wait, do the step that counts, and send each patient to the right place.</p>
      </div>
      {!s.over && (
        <>
          <div className="sticky top-14 z-20 flex flex-wrap items-center gap-2 rounded-xl border bg-background/95 p-2 backdrop-blur">
            <span className="inline-flex items-center gap-1 px-1 font-bold tabular-nums"><Clock className="h-4 w-4" /> {clock(s.now)}</span>
            <span className="text-sm text-muted-foreground">{open} open, {s.pts.filter((q) => q.left).length} done, {LENGTH - s.now} min left</span>
            <span className="ml-auto flex gap-2">
              <button type="button" onClick={() => setS(wait(s, 5))} className="rounded-lg border px-3 py-1.5 text-sm font-medium hover:bg-muted">Wait 5</button>
              <button type="button" onClick={() => setS({ ...s, over: true })} className="rounded-lg border px-3 py-1.5 text-sm font-medium hover:bg-muted">End shift</button>
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{present.map((q) => <Bed key={q.bed} s={s} x={q} on={q.bed === x?.bed} pick={() => { setBed(q.bed); if (window.innerWidth < 640) room.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} />)}</div>
          <div ref={room} className="scroll-mt-32">{x && <Room s={s} x={x} set={setS} />}</div>
          {open === 0 && <p className="text-sm text-muted-foreground">Nobody is waiting. {s.pts.some((q) => !here(s, q)) ? 'Wait for the next arrival.' : ''}</p>}
          {x && safe(x) && !x.left && <p className="text-sm text-muted-foreground">The steps that count are done for bed {x.bed}. Send the patient on.</p>}
        </>
      )}
      {s.over && <Debrief s={s} again={again} />}
      <p className="text-xs text-muted-foreground">The patients are invented. How fast they get worse is a teaching model, not data.</p>
    </div>
  );
}
