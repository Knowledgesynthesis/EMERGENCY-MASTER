/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Hand, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { EcgStrip, TwelveLead } from '@/components/ed/Ecg';
import { Monitor } from '@/components/ed/Monitor';
import { LEADS, type Lead } from '@/lib/ecg';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  BLOCKS, CAUSE, CSRS_BANDS, FAINT, SHELDON, childAtropine, childCalcium, childCeftriaxone, childEpi, csrs, csrsBand, faintPatient, labName, labStrip, pace, paceThreshold, paceVerdict, randomLab, round, sheldon, slowPatient, witness,
  type BlockName, type CauseId, type Csrs, type Escape, type FaintId, type Lab, type PaceIn, type Ratio, type SheldonId,
} from '@/lib/clinical/rh';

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

/* ───────────── block lab ───────────── */
/** Ladder under the strip: atria on top, AV node in the middle, ventricles below. Same time scale as a 6 s strip. */
function Ladder({ lab, hidden }: { lab: Lab; hidden?: boolean }) {
  const { hops, esc } = useMemo(() => labStrip(lab), [lab]); const x = (t: number) => t * 0.075; const A = 26, V = 84;
  return (
    <svg viewBox="0 0 450 128" className="h-auto w-full" role="img" aria-label="Ladder of beats: atria, AV node, ventricles">
      <title>{'Ladder diagram: each line is one impulse from the atria to the ventricles'}</title>
      <rect x={0} y={16} width={450} height={20} fill={BLUE} opacity={0.12} /><rect x={0} y={36} width={450} height={38} fill={AMBER} opacity={0.1} /><rect x={0} y={74} width={450} height={20} fill={GREEN} opacity={0.12} />
      <g fontSize={12} fill="currentColor" className="text-muted-foreground"><text x={3} y={12}>atria</text><text x={3} y={125}>ventricles, with the PR in ms</text></g>
      {hidden ? <text x={225} y={60} textAnchor="middle" fontSize={14} fill="currentColor">name the strip to see the ladder</text> : (
        <>
          {hops.filter((h) => h.a < 5980).map((h) => (
            <g key={`h${Math.round(h.a)}`}>
              <circle cx={x(h.a)} cy={A} r={3.6} fill={BLUE} />
              {h.v !== null ? <><line x1={x(h.a)} y1={A} x2={x(h.v)} y2={V} stroke={BLUE} strokeWidth={2} /><circle cx={x(h.v)} cy={V} r={4} fill={GREEN} /></> : <><line x1={x(h.a)} y1={A} x2={x(h.a) + 7} y2={52} stroke={RED} strokeWidth={2} /><line x1={x(h.a) - 1} x2={x(h.a) + 15} y1={53} y2={53} stroke={RED} strokeWidth={3} /></>}
              {h.pr !== null && h.a < 5600 && <text x={x(h.a) + 5} y={108} fontSize={11.5} fontWeight={700} fill="currentColor">{Math.round(h.pr)}</text>}
            </g>
          ))}
          {esc.filter((t) => t < 5980).map((t) => <g key={`e${Math.round(t)}`}><path d={`M${x(t)},${lab.escape === 'junction' ? 66 : 78} V${lab.escape === 'junction' ? 88 : 92}`} stroke={VIOLET} strokeWidth={2.4} /><circle cx={x(t)} cy={lab.escape === 'junction' ? 66 : 84} r={5} fill={VIOLET} /></g>)}
        </>
      )}
    </svg>
  );
}
const RATIOS: { v: Ratio; l: string }[] = [{ v: 'all', l: 'every P' }, { v: '4:3', l: '3 of 4' }, { v: '3:2', l: '2 of 3' }, { v: '2:1', l: '1 of 2' }, { v: '3:1', l: '1 of 3' }, { v: 'none', l: 'none' }];
const BLOCK_ORDER: BlockName[] = ['normal', 'first', 'mobitz1', 'mobitz2', 'two', 'high', 'third'];
function BlockLab() {
  const [mode, setMode] = useState<'build' | 'quiz'>('build');
  const [lab, setLab] = useState<Lab>({ atrial: 80, pr: 180, grow: 80, ratio: '4:3', wide: false, escape: 'junction', escRate: 42 });
  const q = useQuiz<BlockName>(1); const quiz = useMemo(() => randomLab(q.seed), [q.seed]);
  const cur = mode === 'build' ? lab : quiz; const built = useMemo(() => labStrip(cur), [cur]); const name = labName(cur); const b = BLOCKS[name];
  const show = mode === 'build' || !!q.guess; const set = (o: Partial<Lab>) => setLab((l) => ({ ...l, ...o }));
  const grows = lab.ratio === '4:3' || lab.ratio === '3:2';
  return (
    <Frame id="block-lab" title="Block lab" sub="Move the wiring and watch the strip name itself. Then test your eye on new strips." src={['rh-brady18', 'rh-msdblock']}>
      <div className="mb-3"><Segmented value={mode} onChange={setMode} options={[{ v: 'build', l: 'Build a block' }, { v: 'quiz', l: 'Name the strip' }]} /></div>
      {mode === 'build' && <Presets<Partial<Lab>> onPick={set} items={[
        { l: 'Wenckebach in a sleeper', v: { atrial: 66, pr: 180, grow: 80, ratio: '4:3', wide: false } }, { l: 'Mobitz II', v: { atrial: 80, pr: 170, grow: 0, ratio: '4:3', wide: true } },
        { l: 'Lyme, PR 320', v: { atrial: 84, pr: 320, grow: 0, ratio: 'all', wide: false } }, { l: 'Wide escape', v: { atrial: 84, ratio: 'none', escape: 'ventricle', escRate: 30 } },
      ]} />}
      <EcgStrip spec={built.spec} lead="II" ms={6000} title={mode === 'build' ? 'Lead II of the block you built' : 'Lead II, unknown block'} />
      <Ladder lab={cur} hidden={!show} />
      {show && <p className="mb-2 text-xs text-muted-foreground">Dots: blue atrium, green conducted ventricle, purple escape. Red bar: blocked. Numbers: PR in ms.</p>}
      {mode === 'build' ? (
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><Segmented label="How many P waves reach the ventricles?" value={lab.ratio} onChange={(v) => set({ ratio: v })} options={RATIOS} /></div>
          <Slider label="Atrial rate" value={lab.atrial} min={60} max={100} step={2} unit="/min" onChange={(v) => set({ atrial: v })} />
          {lab.ratio !== 'none' && <Slider label="PR of the first beat" value={lab.pr} min={120} max={340} step={10} unit=" ms" onChange={(v) => set({ pr: v })} />}
          {grows && <Slider label="PR grows by" value={lab.grow} min={0} max={80} step={10} unit=" ms" onChange={(v) => set({ grow: v })} hint="0 turns Wenckebach into Mobitz II" />}
          {lab.ratio !== 'none' && <Toggle label="Wide QRS" hint="bundle branch block as well" on={lab.wide} onChange={(v) => set({ wide: v })} />}
          {lab.ratio === 'none' && <Segmented<Escape> label="Backup sits in" value={lab.escape} onChange={(v) => set({ escape: v, escRate: v === 'ventricle' ? 30 : 42 })} options={[{ v: 'junction', l: 'the junction' }, { v: 'ventricle', l: 'the ventricles' }]} />}
          {lab.ratio === 'none' && <Slider label="Escape rate" value={lab.escRate} min={lab.escape === 'ventricle' ? 20 : 35} max={lab.escape === 'ventricle' ? 40 : 50} unit="/min" onChange={(v) => set({ escRate: v })} />}
        </div>
      ) : <div className="mt-2"><Guess q={q} right={name} ask="Which block is it?" options={BLOCK_ORDER.map((v) => ({ v, l: BLOCKS[v].l }))} /></div>}
      {show && (
        <div className="mt-3 space-y-2">
          <Verdict tone={b.tone} title={`${b.l}, ventricles at ${built.vRate}/min`}>
            <p>{b.why}{name === 'third' && (cur.escape === 'ventricle' ? ' This escape is wide: it comes from the ventricles.' : ' This escape is narrow: it comes from the junction.')}</p>
            <p className="mt-1"><b>Where:</b> {name === 'third' ? (cur.escape === 'ventricle' ? 'below the node' : 'in the node') : b.where}. <b>Now:</b> {b.act}</p>
          </Verdict>
          {mode === 'quiz' && <Button variant="soft" onClick={q.next}><Shuffle className="h-4 w-4" /> Next strip</Button>}
        </div>
      )}
    </Frame>
  );
}

/* ───────────── slow causes ───────────── */
function SlowCauses() {
  const q = useQuiz<CauseId>(1); const p = useMemo(() => slowPatient(q.seed), [q.seed]); const [fix, setFix] = useState<{ seed: number; id: CauseId } | null>(null);
  const c = CAUSE[p.id]; const f = fix && fix.seed === q.seed ? fix.id : null; const child = p.kg !== null; const cef = p.kg !== null ? childCeftriaxone(p.kg) : null;
  return (
    <Frame id="slow-causes" title="Why is this heart slow?" sub="New patients without end. Find the cause, then make the first move." src={['rh-brady18', 'rh-brady25', 'rh-pbrady25']}>
      <div className="mb-2 rounded-xl bg-muted/60 p-3 text-sm"><b>{p.who}.</b> {p.story}</div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Monitor v={p.v} rhythm={p.spec} alarm={{ hr: p.id !== 'fit', bp: p.unstable && p.v.sbp < 95, spo2: p.v.spo2 < 90, temp: p.v.tempC < 35, rr: p.v.rr < 12 && p.id !== 'fit' }} />
        <div className="space-y-2">
          <EcgStrip spec={p.spec} lead="II" ms={5000} title={'Lead II of this patient'} />
          <div className="grid grid-cols-2 gap-2">{p.extra.map(([l, v]) => <div key={l} className="rounded-xl bg-muted/60 px-3 py-2 text-sm"><span className="block text-xs text-muted-foreground">{l}</span>{v}</div>)}</div>
        </div>
      </div>
      <div className="mt-3 space-y-3">
        <Guess q={q} right={p.id} ask="What makes it slow?" options={p.options.map((v) => ({ v, l: CAUSE[v].l }))} />
        {q.guess && (
          <>
            <Verdict tone={q.guess === p.id ? 'ok' : 'warn'} title={`${c.l}`}>{c.clue}</Verdict>
            <div>
              <div className="mb-1.5 text-sm font-medium">First move?</div>
              <div className="flex flex-wrap gap-1.5">{p.fixes.map((v) => <Chip key={v} on={f === v} disabled={!!f} tone={f ? (v === p.id ? 'right' : v === f ? 'wrong' : undefined) : undefined} onClick={() => setFix({ seed: q.seed, id: v })}>{CAUSE[v].fix}</Chip>)}</div>
            </div>
          </>
        )}
        {f && (
          <Verdict tone={f === p.id ? 'ok' : 'stop'} title={f === p.id ? 'Right move' : `Better: ${c.fix.charAt(0).toLowerCase()}${c.fix.slice(1)}`}>
            <Bullets items={c.steps} />
            {child && p.kg !== null && cef && <p className="mt-2">For {p.kg} kg: epinephrine {round(childEpi(p.kg), 3)} mg ({round(childEpi(p.kg) * 10, 2)} mL of 0.1 mg/mL), atropine {round(childAtropine(p.kg), 2)} mg, 10% calcium gluconate {round(childCalcium(p.kg), 1)} mL if potassium is the cause.</p>}
            {p.id === 'potassium' && <p className="mt-2">Next steps: <Go id="potassium">Potassium</Go>.</p>}
            {p.id === 'drug' && <p className="mt-2">Antidotes: <Go id="heart-poisons">Heart poisons</Go>.</p>}
            {p.id === 'cold' && <p className="mt-2">Rewarming: <Go id="heat-cold">Heat and cold</Go>.</p>}
          </Verdict>
        )}
        {q.guess && <Button variant="soft" onClick={q.next}><Shuffle className="h-4 w-4" /> Next patient</Button>}
      </div>
    </Frame>
  );
}

/* ───────────── pacing ───────────── */
interface PacePt { l: string; thr: number; pump: boolean; escape: number; awake: boolean; rate: number; note: string }
const PACE_PTS: PacePt[] = [
  { l: 'Awake, 81, wide escape', thr: 62, pump: true, escape: 30, awake: true, rate: 70, note: 'He winces with every pulse of current. Pain relief: see Sedation.' },
  { l: 'Unconscious, acidotic', thr: 96, pump: true, escape: 24, awake: false, rate: 70, note: 'Acid and low oxygen raise the current that the heart needs.' },
  { l: 'After a long arrest', thr: 74, pump: false, escape: 22, awake: false, rate: 70, note: 'The muscle may not follow the electricity.' },
  { l: 'Child, 6, complete block', thr: 48, pump: true, escape: 40, awake: true, rate: 100, note: 'Children are paced at about 100/min. Use pads of the right size that do not touch.' },
];
function MaGauge({ ma, thr, shown }: { ma: number; thr: number; shown: boolean }) {
  const x = (v: number) => 14 + (v / 140) * 312;
  return (
    <svg viewBox="0 0 340 74" className="h-auto w-full" role="img" aria-label="Current gauge in milliamperes">
      <title>{`Current ${ma} mA of 140`}</title>
      <rect x={x(0)} y={26} width={312} height={14} rx={7} fill="currentColor" opacity={0.12} />
      {shown && <rect x={x(thr + 5)} y={26} width={x(10) - x(5)} height={14} fill={GREEN} opacity={0.6} />}
      <rect x={x(0)} y={26} width={Math.max(2, x(ma) - x(0))} height={14} rx={7} fill={AMBER} opacity={0.75} />
      {shown && <><line x1={x(thr)} x2={x(thr)} y1={20} y2={46} stroke={RED} strokeWidth={2.4} /><text x={x(thr)} y={14} fontSize={11} fontWeight={700} textAnchor="middle" fill={RED}>captures at {thr}</text></>}
      <g fontSize={10.5} fill="currentColor" className="text-muted-foreground">{[0, 20, 40, 60, 80, 100, 120, 140].map((v) => <text key={v} x={x(v)} y={58} textAnchor="middle">{v}</text>)}<text x={326} y={71} textAnchor="end">mA</text></g>
    </svg>
  );
}
function PaceCapture() {
  const [k, setK] = useState(0); const pt = PACE_PTS[k]; const [ma, setMa] = useState(0); const [rate, setRate] = useState(70); const [pads, setPads] = useState<PaceIn['pads']>('front-side'); const [felt, setFelt] = useState(false); const [seen, setSeen] = useState(false);
  const p = useMemo(() => pace({ ma, rate, pads, thr: pt.thr, pump: pt.pump, escape: pt.escape }), [ma, rate, pads, pt]);
  const v = paceVerdict(p, ma, felt, pt.awake); const go = (n: number) => { const m = Math.min(140, Math.max(0, n)); setMa(m); if (m === 0 || m < paceThreshold(pt.thr, pads)) setFelt(false); else setSeen(true); };
  const load = (n: number) => { setK(n); setMa(0); setRate(PACE_PTS[n].rate); setPads('front-side'); setFelt(false); setSeen(false); };
  const beats = p.pulse; const hasPulse = beats > 0; const good = p.capture && hasPulse;
  const done = [{ l: 'Rate set', ok: k === 3 ? rate >= 90 : rate >= 60 && rate <= 80 }, { l: 'Electrical capture', ok: p.capture }, { l: 'Pulse felt', ok: felt && p.capture && hasPulse }, { l: 'Reserve of 5 to 10 mA', ok: p.capture && p.margin >= 5 && p.margin <= 14 }];
  return (
    <Frame id="pace-capture" title="Pace through the skin" sub="Raise the current, find capture, then prove that the heart pumps." src={['rh-tcp', 'rh-als25']}>
      <Presets items={PACE_PTS.map((x, i) => ({ l: x.l, v: i }))} onPick={load} />
      <p className="mb-2 text-sm"><b>{pt.l}.</b> {pt.note}</p>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-2">
          <EcgStrip spec={p.spec} lead="II" ms={5000} title={'Pacer screen, lead II'} />
          <Monitor v={{ hr: ma > 0 ? rate : pt.escape, sbp: good ? 116 : p.capture ? 0 : 78, dbp: good ? 66 : p.capture ? 0 : 42, spo2: good ? 97 : 90, rr: 16 }} rhythm={p.spec} pulse={!p.capture || good} alarm={{ hr: !good, bp: !good }} label="Monitor during pacing" />
          <p className="text-xs text-muted-foreground">The monitor’s heart rate counts spikes. It reads {ma > 0 ? rate : pt.escape} whether or not the heart answers.</p>
        </div>
        <div className="space-y-3">
          <MaGauge ma={ma} thr={paceThreshold(pt.thr, pads)} shown={seen} />
          <Slider label="Current" value={ma} min={0} max={140} step={2} unit=" mA" onChange={go} accent={AMBER} />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => go(ma - 5)}>-5</Button><Button variant="soft" onClick={() => go(ma + 5)}>+5</Button><Button variant="soft" onClick={() => go(ma + (pt.awake ? 10 : 20))}>{pt.awake ? '+10 (awake)' : '+20 (unconscious)'}</Button>
            <Button onClick={() => setFelt(true)} disabled={ma === 0}><Hand className="h-4 w-4" /> Feel the femoral pulse</Button>
          </div>
          <Slider label="Pacing rate" value={rate} min={50} max={120} step={5} unit="/min" onChange={setRate} hint="Adult 60 to 80, child about 100" />
          <Segmented<PaceIn['pads']> label="Pads" value={pads} onChange={(x) => { setPads(x); setFelt(false); setSeen(false); }} options={[{ v: 'front-side', l: 'front and side' }, { v: 'front-back', l: 'front and back' }]} />
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <Verdict tone={v.tone} title={v.title}>{v.why}{felt && ma > 0 && <span className="mt-1 block font-medium">Femoral pulse: {hasPulse ? `${beats}/min` : 'none'}.</span>}</Verdict>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{done.map((d) => <div key={d.l} className={cn('rounded-xl border px-3 py-2 text-sm', d.ok && 'border-emerald-500 bg-emerald-500/10')}>{d.ok ? '✓' : '○'} {d.l}</div>)}</div>
        <p className="text-xs text-muted-foreground">Most patients capture at 50 to 100 mA. The point of capture and the gain from moving the pads are a teaching model.</p>
      </div>
    </Frame>
  );
}

/* ───────────── ECG of the fainter ───────────── */
function BeatRuler({ m }: { m: { rate: number; pr: number | null; qrs: number; qt: number; qtcB: number; qtcF: number } }) {
  const rr = 60000 / Math.max(20, m.rate); const pr = m.pr ?? 0; const span = Math.max(rr, m.qt + pr + 60) + 40; const x = (t: number) => 12 + (t / span) * 316; const q0 = pr + 20; const half = q0 + rr / 2; const long = m.qt > rr / 2;
  return (
    <svg viewBox="0 0 340 92" className="h-auto w-full" role="img" aria-label="PR, QRS and QT drawn as bars on one heartbeat">
      <title>{`PR ${m.pr ?? 'not fixed'}, QRS ${m.qrs} ms, QT ${m.qt} ms`}</title>
      <g fontSize={11} fill="currentColor">
        {m.pr !== null && <><rect x={x(20)} y={18} width={x(pr) - x(0)} height={12} fill={m.pr > 200 || m.pr < 120 ? RED : BLUE} /><text x={x(20)} y={13}>PR {m.pr}</text></>}
        <rect x={x(q0)} y={36} width={x(m.qrs) - x(0)} height={12} fill={m.qrs > 120 ? RED : GREEN} /><text x={x(q0) + (x(m.qrs) - x(0)) + 5} y={46}>QRS {m.qrs}</text>
        <rect x={x(q0)} y={54} width={x(m.qt) - x(0)} height={12} fill={m.qtcB > 480 ? RED : AMBER} /><text x={x(q0) + 5} y={64} fill="#111827" fontWeight={700}>QT {m.qt}</text>
      </g>
      <line x1={x(half)} x2={x(half)} y1={32} y2={74} stroke="currentColor" strokeDasharray="4 3" /><text x={Math.min(x(half), 292)} y={87} fontSize={10.5} textAnchor="middle" fill="currentColor">half of RR{long && m.rate < 80 ? ': T ends late' : ''}</text>
    </svg>
  );
}
function FaintEcg() {
  const q = useQuiz<'safe' | 'danger'>(1); const p = useMemo(() => faintPatient(q.seed), [q.seed]); const f = FAINT[p.id];
  const [name, setName] = useState<{ seed: number; id: FaintId } | null>(null); const [marks, setMarks] = useState<{ seed: number; l: Lead[] }>({ seed: 0, l: [] }); const [show, setShow] = useState(0);
  const n = name && name.seed === q.seed ? name.id : null; const m = marks.seed === q.seed ? marks.l : []; const open = show === q.seed;
  const tap = (l: Lead) => setMarks({ seed: q.seed, l: m.includes(l) ? m.filter((x) => x !== l) : [...m, l] });
  const hit = m.filter((l) => f.leads.includes(l)).length;
  return (
    <Frame id="faint-ecg" title="Read the fainter’s ECG" sub="New patients without end: home or hospital, name it, then mark the leads that show it." src={['rh-esctable', 'rh-sync18', ...(n ? f.src.filter((s) => s !== 'rh-esctable' && s !== 'rh-sync18') : [])]}>
      <div className="mb-2 rounded-xl bg-muted/60 p-3 text-sm"><b>{p.who}.</b> {p.story}</div>
      <div className="overflow-x-auto"><div className="min-w-[520px]"><TwelveLead spec={p.spec} title={'12-lead ECG of this patient'} mark={open ? f.leads : m} /></div></div>
      <p className="mb-2 mt-1 text-xs text-muted-foreground sm:hidden">Swipe the ECG sideways.</p>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <BeatRuler m={p.m} />
        <div className="grid grid-cols-3 gap-2"><Stat label="Rate" value={`${p.m.rate}`} /><Stat label="QTc Bazett" value={`${p.m.qtcB}`} tone={p.m.qtcB > 480 ? RED : undefined} /><Stat label="QTc Frid." value={`${p.m.qtcF}`} tone={p.m.qtcF > 480 ? RED : undefined} /></div>
      </div>
      <div className="mt-3 space-y-3">
        <Guess q={q} right={f.danger ? 'danger' : 'safe'} ask="Does this ECG hold the patient back?" options={[{ v: 'safe', l: 'Safe for its age' }, { v: 'danger', l: 'Dangerous: keep the patient' }]} />
        {q.guess && (
          <div><div className="mb-1.5 text-sm font-medium">What is it?</div><div className="flex flex-wrap gap-1.5">{p.options.map((v) => <Chip key={v} on={n === v} disabled={!!n} tone={n ? (v === p.id ? 'right' : v === n ? 'wrong' : undefined) : undefined} onClick={() => setName({ seed: q.seed, id: v })}>{FAINT[v].l}</Chip>)}</div></div>
        )}
        {n && f.leads.length > 0 && !open && (
          <div><div className="mb-1.5 text-sm font-medium">{`${f.l}: tap the leads that show it best`}</div>
            <div className="flex flex-wrap gap-1.5">{LEADS.map((l) => <Chip key={l} on={m.includes(l)} onClick={() => tap(l)}>{l}</Chip>)}</div>
            <div className="mt-2"><Button variant="soft" onClick={() => setShow(q.seed)} disabled={!m.length}>Check my leads</Button></div></div>
        )}
        {n && (open || !f.leads.length) && (
          <Verdict tone={f.danger ? 'stop' : 'ok'} title={`${f.l}${f.leads.length ? `: you marked ${hit} of ${f.leads.length}` : ''}`}><p>{f.sign}</p><p className="mt-1"><b>Next:</b> {f.next}</p></Verdict>
        )}
        {q.guess && <Button variant="soft" onClick={q.next}><Shuffle className="h-4 w-4" /> Next ECG</Button>}
      </div>
    </Frame>
  );
}

/* ───────────── CSRS ───────────── */
function RiskScale({ score }: { score: number }) {
  const x = (s: number) => 16 + ((s + 3.5) / 15) * 308; const b = csrsBand(score);
  return (
    <svg viewBox="0 0 340 122" className="h-auto w-full" role="img" aria-label="Canadian Syncope Risk Score scale">
      <title>{`Score ${score}: ${b.l} risk`}</title>
      {CSRS_BANDS.map((z) => { const h = 8 + Math.sqrt(z.risk) * 6.6; return <g key={z.l}><rect x={x(z.from - 0.5)} y={76 - h} width={x(z.to + 0.5) - x(z.from - 0.5) - 1.5} height={h} fill={`hsl(${z.h} 70% 48%)`} opacity={z.l === b.l ? 0.95 : 0.35} /><text x={(x(z.from - 0.5) + x(z.to + 0.5)) / 2} y={72 - h} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{z.risk}%</text></g>; })}
      <g fontSize={10.5} fill="currentColor">{Array.from({ length: 15 }, (_, i) => i - 3).map((s) => <text key={s} x={x(s)} y={90} textAnchor="middle" fontWeight={s === score ? 800 : 400}>{s}</text>)}</g>
      <path d={`M${x(score)},95 l6,11 h-12Z`} fill="currentColor" /><text x={Math.min(296, Math.max(44, x(score)))} y={118} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{b.l} risk</text>
    </svg>
  );
}
function People({ risk, hue }: { risk: number; hue: number }) {
  const n = Math.round(risk);
  return (
    <svg viewBox="0 0 340 74" className="h-auto w-full" role="img" aria-label="One hundred patients with this score">
      <title>{risk < 1 ? 'Fewer than 1 of 100 patients has a serious outcome' : `${n} of 100 patients have a serious outcome`}</title>
      {Array.from({ length: 100 }, (_, i) => { const on = i < n || (i === 0 && risk < 1); return <circle key={i} cx={13 + (i % 25) * 13} cy={10 + Math.floor(i / 25) * 14} r={5} fill={on ? `hsl(${hue} 75% 48%)` : 'currentColor'} opacity={on ? (risk < 1 ? 0.45 : 1) : 0.16} />; })}
      <text x={8} y={71} fontSize={11} fill="currentColor">{risk < 1 ? `${risk} of 100: less than one dot` : `${n} of 100 with a serious outcome in 30 days`}</text>
    </svg>
  );
}
const CSRS0: Csrs = { setting: true, heart: true, sbpLow: 124, sbpHigh: 142, trop: false, axis: -42, qrs: 104, qtc: 432, dx: 'vasovagal' };
function CsrsTool() {
  const [s, setS] = useState<Csrs>(CSRS0); const [stop, setStop] = useState<string[]>([]); const set = (o: Partial<Csrs>) => setS((v) => ({ ...v, ...o })); const r = csrs(s); const b = csrsBand(r.score);
  const BAR = ['Under 16 years', 'A cause was found (bleeding, infarct, clot)', 'Still confused or not back to normal', 'Clear seizure, or a head injury came first'];
  return (
    <Frame id="csrs" title="Canadian Syncope Risk Score, drawn" sub="Age 16 and over, back to normal, and no cause found. Move the numbers and see where the patient lands." src={['rh-csrs', 'rh-csrsval', 'rh-csrspts', 'rh-monitor']}>
      <Presets<Csrs> onPick={(v) => { setS(v); setStop([]); }} items={[
        { l: 'Pharmacy line, 66', v: CSRS0 }, { l: 'Blood draw, 22', v: { setting: true, heart: false, sbpLow: 104, sbpHigh: 118, trop: false, axis: 62, qrs: 88, qtc: 405, dx: 'vasovagal' } },
        { l: 'Heart failure, 58', v: { setting: false, heart: true, sbpLow: 118, sbpHigh: 132, trop: false, axis: 20, qrs: 142, qtc: 440, dx: 'cardiac' } }, { l: 'Dropped in the hall, 82', v: { setting: false, heart: true, sbpLow: 86, sbpHigh: 128, trop: true, axis: -48, qrs: 152, qtc: 486, dx: 'cardiac' } },
      ]} />
      <div className="mb-3"><div className="mb-1.5 text-sm font-medium">Does the score fit this patient? Tick anything that is true.</div><div className="flex flex-wrap gap-1.5">{BAR.map((x) => <Chip key={x} on={stop.includes(x)} onClick={() => setStop((v) => (v.includes(x) ? v.filter((y) => y !== x) : [...v, x]))}>{x}</Chip>)}</div></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <Toggle label="Heat, long standing, fear or pain set it off" on={s.setting} onChange={(v) => set({ setting: v })} />
          <Toggle label="Heart disease" hint="coronary, valve, heart muscle, failure, or a rhythm other than sinus" on={s.heart} onChange={(v) => set({ heart: v })} />
          <Toggle label="Troponin above the 99th percentile" on={s.trop} onChange={(v) => set({ trop: v })} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Lowest systolic" value={s.sbpLow} min={60} max={160} step={2} onChange={(v) => set({ sbpLow: v, sbpHigh: Math.max(v, s.sbpHigh) })} /><Slider label="Highest systolic" value={s.sbpHigh} min={80} max={240} step={2} onChange={(v) => set({ sbpHigh: v, sbpLow: Math.min(v, s.sbpLow) })} />
            <Slider label="QRS axis" value={s.axis} min={-90} max={180} step={2} unit="°" onChange={(v) => set({ axis: v })} /><Slider label="QRS" value={s.qrs} min={70} max={180} step={2} unit=" ms" onChange={(v) => set({ qrs: v })} />
          </div>
          <Slider label="QTc" value={s.qtc} min={360} max={580} step={2} unit=" ms" onChange={(v) => set({ qtc: v })} />
          <Segmented<Csrs['dx']> label="Your diagnosis at the end of the visit" value={s.dx} onChange={(v) => set({ dx: v })} options={[{ v: 'vasovagal', l: 'vasovagal' }, { v: 'neither', l: 'unknown, other' }, { v: 'cardiac', l: 'cardiac' }]} />
        </div>
        <div className="space-y-2">
          {stop.length ? <Verdict tone="stop" title="The score does not apply">It was built for people of 16 and over, back to normal, with no serious cause found in the ED. Treat what you found.</Verdict> : (
            <>
              <RiskScale score={r.score} /><People risk={b.risk} hue={b.h} />
              <Verdict tone={r.score <= 0 ? 'ok' : r.score <= 3 ? 'warn' : 'stop'} title={`Score ${r.score}: ${b.l} risk, ${b.risk}% in 30 days`}>{b.act}</Verdict>
            </>
          )}
          <ul className="space-y-0.5 text-sm">{r.items.map((i, k) => <li key={k} className={cn('flex justify-between gap-2 border-b py-0.5', i.p === 0 && 'text-muted-foreground')}><span>{i.l}</span><b className="tabular-nums">{i.p > 0 ? `+${i.p}` : i.p}</b></li>)}</ul>
          <p className="text-xs text-muted-foreground">Risks are the observed rates per group in 3,819 Canadian patients. A red flag in the story still counts at a low score.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── faint or fit ───────────── */
function Needle({ s }: { s: number }) {
  const x = (v: number) => 20 + ((v + 6) / 13) * 300;
  return (
    <svg viewBox="0 0 340 66" className="h-auto w-full" role="img" aria-label="Sheldon score scale from faint to seizure">
      <title>{`Sheldon score ${s}`}</title>
      <rect x={x(-6)} y={24} width={x(0.5) - x(-6)} height={12} rx={4} fill={BLUE} opacity={0.6} /><rect x={x(0.5)} y={24} width={x(7) - x(0.5)} height={12} rx={4} fill={VIOLET} opacity={0.7} />
      <g fontSize={11} fill="currentColor"><text x={x(-6)} y={16}>faint</text><text x={x(7)} y={16} textAnchor="end">seizure: 1 or more</text>{[-6, -4, -2, 0, 1, 3, 5, 7].map((v) => <text key={v} x={x(v)} y={62} textAnchor="middle" fontSize={10.5}>{v}</text>)}</g>
      <path d={`M${x(s)},38 l6,11 h-12Z`} fill="currentColor" /><line x1={x(s)} x2={x(s)} y1={20} y2={40} stroke="currentColor" strokeWidth={2.4} />
    </svg>
  );
}
const PHASES = [{ v: 'before', l: 'Before', h: 212 }, { v: 'during', l: 'During', h: 350 }, { v: 'after', l: 'After', h: 150 }] as const;
function FaintOrFit() {
  const [mode, setMode] = useState<'witness' | 'score'>('witness'); const q = useQuiz<'faint' | 'seizure'>(1); const w = useMemo(() => witness(q.seed), [q.seed]); const [on, setOn] = useState<SheldonId[]>(['jerk', 'sweat', 'stand']);
  const s = mode === 'witness' ? w.score : sheldon(on); const items = mode === 'witness' ? w.on : on; const show = mode === 'score' || !!q.guess; const pts = (id: SheldonId) => SHELDON.find((x) => x.id === id)?.p ?? 0;
  return (
    <Frame id="faint-or-fit" title="Faint or seizure?" sub="Listen to the witness, decide, then see how each clue pulls." src={['rh-sheldon', 'rh-sheldonpts', 'rh-sync18prac']}>
      <div className="mb-3"><Segmented value={mode} onChange={setMode} options={[{ v: 'witness', l: 'Hear a witness' }, { v: 'score', l: 'Score your patient' }]} /></div>
      {mode === 'witness' && <p className="mb-2 text-sm"><b>{w.who}</b>, collapsed an hour ago. This is what the people around saw and what you find.</p>}
      <div className="grid gap-2 sm:grid-cols-3">
        {PHASES.map((ph) => (
          <div key={ph.v} className="rounded-xl border-t-4 bg-muted/40 p-3" style={{ borderTopColor: `hsl(${ph.h} 65% 50%)` }}>
            <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{ph.l}</div>
            {mode === 'witness' ? (
              <ul className="space-y-1.5 text-sm">{w.lines.filter((l) => l.when === ph.v).map((l) => <li key={l.t} className="flex items-start justify-between gap-2"><span>{l.t}</span>{show && <b className="shrink-0 rounded-md bg-background px-1.5 tabular-nums">{l.id ? (pts(l.id) > 0 ? `+${pts(l.id)}` : pts(l.id)) : 'no points'}</b>}</li>)}{!w.lines.some((l) => l.when === ph.v) && <li className="text-muted-foreground">Nobody can say.</li>}</ul>
            ) : <div className="flex flex-col gap-1.5">{SHELDON.filter((x) => x.when === ph.v).map((x) => <Chip key={x.id} on={on.includes(x.id)} onClick={() => setOn((v) => (v.includes(x.id) ? v.filter((y) => y !== x.id) : [...v, x.id]))}>{x.l} <span className="tabular-nums text-muted-foreground">({x.p > 0 ? `+${x.p}` : x.p})</span></Chip>)}</div>}
          </div>
        ))}
      </div>
      <div className="mt-3 space-y-3">
        {mode === 'witness' && <Guess q={q} right={w.truth} ask="What was it?" options={[{ v: 'faint', l: 'A faint' }, { v: 'seizure', l: 'A seizure' }]} />}
        {show && (
          <>
            <Needle s={s} />
            <Verdict tone={s >= 1 ? 'warn' : 'info'} title={`${s} point${Math.abs(s) === 1 ? '' : 's'}: ${s >= 1 ? 'points to a seizure' : 'points to a faint'}`}>
              {items.includes('jerk') && s < 1 && <p>Jerks do not make it a seizure: up to about 10 irregular ones after the fall are common in a faint.</p>}
              <p>{s >= 1 ? <>Check glucose and read <Go id="seizure">Seizure</Go>. Get an ECG too: a very slow or very fast rhythm can cause jerks and confusion.</> : 'Now find the kind of faint: story, standing pressure, 12-lead ECG. A low score does not tell a harmless faint from a cardiac one.'}</p>
              <p className="mt-1">A wet pair of trousers, or how tired the patient is, adds nothing.</p>
            </Verdict>
            <p className="text-xs text-muted-foreground">Made in 539 adults with a known cause: 94% sensitive, 94% specific. Use it for the story, not in place of the ECG.</p>
          </>
        )}
        {mode === 'witness' && q.guess && <Button variant="soft" onClick={q.next}><Shuffle className="h-4 w-4" /> Next witness</Button>}
      </div>
    </Frame>
  );
}

export const TOOLS_RH: Record<string, () => ReactElement> = {
  'block-lab': () => <BlockLab />,
  'slow-causes': () => <SlowCauses />,
  'pace-capture': () => <PaceCapture />,
  'faint-ecg': () => <FaintEcg />,
  'csrs': () => <CsrsTool />,
  'faint-or-fit': () => <FaintOrFit />,
};
