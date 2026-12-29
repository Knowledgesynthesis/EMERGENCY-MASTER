/* eslint-disable react-refresh/only-export-components */
import { useId, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { HeadCt } from '@/components/ed/HeadCt';
import { Monitor } from '@/components/ed/Monitor';
import { pathOf } from '@/lib/plot';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  CT_LATE, EPLEY, ICH_DEATH, NIHSS, OTTAWA, RX, TERR, abc2, alteplase, clamp, ctSens, doseGrade, evt, eyeOffset, febrile, fitPt, fitStops, hallpikeBurst, headacheStory, hintsPt, ichScore, lpRead, lytic, migraineLines, nihssTotal, other, reversal, round, sahPlan, strokePt, strokeSigns, timing, tnk,
  type EvtIn, type FebIn, type FitAct, type HintsPt, type LyticIn, type MigIn, type Rx, type SahIn, type Side, type Signs, type Syndrome, type Terr, type Thinner,
} from '@/lib/clinical/hd';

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
const PlayBar = ({ c, label = 'Run' }: { c: ReturnType<typeof useClock>; label?: string }) => (
  <div className="flex flex-wrap gap-2">
    <Button variant="soft" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> {label}</>}</Button>
    <Button variant="outline" onClick={c.reset}><RotateCcw className="h-4 w-4" /> Reset</Button>
  </div>
);
const NextBtn = ({ onClick, children = 'Next patient' }: { onClick: () => void; children?: ReactNode }) => <Button variant="outline" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;

/* ───────────── 1a. thunderclap ───────────── */
function Tubes({ rbc, xantho }: { rbc: number; xantho: boolean }) {
  const k = clamp(Math.log10(Math.max(1, rbc)) / 5, 0, 1);
  return (
    <svg viewBox="0 0 200 110" className="mx-auto h-auto w-full max-w-[240px]" role="img" aria-label="Spinal fluid tube before and after spinning">
      <title>{'Spinal fluid tube before and after spinning'}</title>
      {[0, 1].map((n) => (
        <g key={n} transform={`translate(${40 + n * 90} 8)`}>
          <path d="M0,0 V62 Q0,80 15,80 Q30,80 30,62 V0" fill="none" stroke="currentColor" strokeWidth={1.6} />
          <path d="M1.5,18 V62 Q1.5,78 15,78 Q28.5,78 28.5,62 V18Z" fill={n === 0 ? `hsl(355 75% ${round(94 - 42 * k)}%)` : xantho ? 'hsl(48 90% 62%)' : 'hsl(200 40% 94%)'} />
          {n === 1 && rbc > 0 && <path d={`M${3 + 3 * (1 - k)},${72 - 12 * k} Q15,${84 - 2 * k} ${27 - 3 * (1 - k)},${72 - 12 * k} Q26,78 15,78 Q4,78 3,${72 - 12 * k}Z`} fill={RED} />}
          <text x={15} y={98} fontSize={10} textAnchor="middle" fill="currentColor">{n === 0 ? 'as drawn' : 'after spinning'}</text>
        </g>
      ))}
    </svg>
  );
}
const SAH0: SahIn = { hours: 3, scanner: true, reader: true, deficit: false, age: 34, peak1h: true, flags: ['thunder', 'exert'] };
function ThunderclapPath() {
  const [i, setI] = useState<SahIn>(SAH0); const [test, setTest] = useState<'lp' | 'cta'>('lp'); const [rbc, setRbc] = useState(800); const [xan, setXan] = useState(false);
  const set = (p: Partial<SahIn>) => setI((v) => ({ ...v, ...p }));
  const plan = sahPlan(i); const lp = lpRead(rbc, xan); const vis = 0.95 * Math.exp(-i.hours / 34);
  const flags = i.age >= 40 && !i.flags.includes('age') ? [...i.flags, 'age'] : i.flags;
  return (
    <Frame id="thunderclap-path" title="Thunderclap: when is a normal CT enough?" sub="Move the hours. Watch the blood fade, then see what still has to be done." src={['hd-perry', 'hd-ottawa', 'hd-ottawaval', 'hd-csf', 'hd-acepha']}>
      <Presets items={[{ l: '3 h, new scanner', v: SAH0 }, { l: '14 h, stiff neck', v: { ...SAH0, hours: 14, age: 52, flags: ['neck', 'thunder'] } }, { l: 'Age 24, slow build', v: { ...SAH0, hours: 5, age: 24, flags: [] } }, { l: 'Drooping lid', v: { ...SAH0, hours: 4, age: 47, deficit: true } }]} onPick={setI} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <HeadCt bleed="sah" size={vis} title={`How a subarachnoid bleed might look ${i.hours} hours after onset`} />
          <p className="text-xs text-muted-foreground">A drawn bleed: white blood in the cisterns, the fissures and the midline cleft. It thins as fluid washes it out. The speed shown is a sketch; the numbers below are measured.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Hours from headache to CT" value={i.hours} min={0.5} max={48} step={0.5} unit=" h" onChange={(hours) => set({ hours })} />
          <Slider label="Age" value={i.age} min={10} max={90} unit=" years" onChange={(age) => set({ age, flags: i.flags.filter((f) => f !== 'age') })} />
          <Plot h={170} x={[0, 48]} y={[70, 102]} xTicks={[0, 6, 12, 24, 36, 48]} yTicks={[70, 80, 90, 100]} xLabel="hours since onset" yLabel="bleeds seen, %" title="Share of subarachnoid bleeds seen on CT by time">
            {(sx, sy) => (
              <g>
                <rect x={sx(0)} y={sy(100)} width={sx(6) - sx(0)} height={sy(97) - sy(100)} fill={GREEN} opacity={0.3} />
                <path d={pathOf([[0, 100], [6, 100]], sx, sy)} stroke={GREEN} strokeWidth={3} fill="none" />
                <path d={pathOf([[6, CT_LATE * 100], [48, CT_LATE * 100]], sx, sy)} stroke={AMBER} strokeWidth={3} fill="none" />
                <line x1={sx(6)} x2={sx(6)} y1={sy(100)} y2={sy(CT_LATE * 100)} stroke="currentColor" strokeDasharray="3 3" />
                <text x={sx(8)} y={sy(98)} fontSize={10} fill="currentColor">121 of 121 up to 6 h</text>
                <text x={sx(20)} y={sy(82.4)} fontSize={10} fill="currentColor">about 86% after 6 h</text>
                <circle cx={sx(i.hours)} cy={sy(ctSens(i.hours) * 100)} r={6} fill={RED} stroke="#fff" strokeWidth={1.5} />
              </g>
            )}
          </Plot>
        </div>
      </div>
      <div className="mt-3 text-sm font-medium">Ottawa rule: any one item means scan</div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">{OTTAWA.map((o) => <Chip key={o.id} on={flags.includes(o.id)} disabled={o.id === 'age'} onClick={() => set({ flags: i.flags.includes(o.id) ? i.flags.filter((f) => f !== o.id) : [...i.flags, o.id] })}>{o.l}</Chip>)}</div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Toggle label="Peaked within 1 hour" on={i.peak1h} onChange={(peak1h) => set({ peak1h })} /><Toggle label="New neurologic deficit" on={i.deficit} onChange={(deficit) => set({ deficit })} />
        <Toggle label="Third-generation or newer scanner" on={i.scanner} onChange={(scanner) => set({ scanner })} /><Toggle label="Read by a qualified radiologist" on={i.reader} onChange={(reader) => set({ reader })} />
      </div>
      <div className="mt-3"><Verdict tone={plan.step === 'ct-then-more' ? 'warn' : 'ok'} title={plan.title}><Bullets items={plan.why} /></Verdict></div>
      {plan.step === 'ct-then-more' && (
        <div className="mt-3 rounded-xl border p-3">
          <Segmented label="CT was normal. Which test next?" value={test} options={[{ v: 'lp', l: 'Lumbar puncture' }, { v: 'cta', l: 'CT angiogram' }]} onChange={setTest} />
          {test === 'lp' ? (
            <div className="mt-3 grid items-center gap-3 sm:grid-cols-2">
              <Tubes rbc={rbc} xantho={xan} />
              <div className="space-y-2">
                <Slider label="Red cells, last tube (per µL)" value={rbc} min={0} max={20000} step={100} onChange={setRbc} />
                <Toggle label="Yellow fluid after spinning (xanthochromia)" on={xan} onChange={setXan} />
                <Verdict tone={lp.ok ? 'ok' : 'stop'} title={lp.t} />
                <p className="text-xs text-muted-foreground">Yellow needs time: 6 hours at least, 12 is better. Both limits together missed none of 15 aneurysm bleeds (95% CI 75 to 100%), so the margin is wide. Per µL equals ×10⁶/L.</p>
              </div>
            </div>
          ) : <p className="mt-3 text-sm">Looks for the aneurysm, not the blood. Quicker, no needle, and it also shows a dissection or a clot in a vein if you ask for it. The price: a small aneurysm that never bled may turn up, with worry and follow-up. ACEP leaves the choice to you and the patient together. Do not call it a normal work-up if meningitis or raised pressure is the question: that needs the needle.</p>}
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 1b. desk ───────────── */
const CURVE: Record<string, [number, number][]> = {
  thunder: [[0, 0], [0.02, 10], [0.4, 9.6], [1, 9]], build: [[0, 0], [0.15, 3], [0.35, 7], [0.6, 8], [0.85, 4], [1, 1]], grow: [[0, 1], [0.25, 2.4], [0.5, 4], [0.75, 6], [1, 8.5]], flat: [[0, 0], [0.1, 4], [0.9, 4.5], [1, 4]],
};
const curveOf = (dx: string) => (/Subarachnoid/.test(dx) ? 'thunder' : /Migraine/.test(dx) ? 'build' : /Tension|Carbon/.test(dx) ? 'flat' : 'grow');
function HeadacheDesk() {
  const q = useQuiz<string>(1); const s = useMemo(() => headacheStory(q.seed), [q.seed]);
  return (
    <Frame id="headache-desk" title="The headache desk" sub="New patients without end. Choose the next step, then see what it was and why." src={['hd-snnoop', 'hd-ottawa', 'hd-gca', 'hd-cvt', 'hd-kidha']}>
      <div className="rounded-xl border-2 border-dashed p-3 text-sm font-medium" aria-live="polite">{s.t}</div>
      <div className="mt-3"><Guess q={q} ask="Next step?" right={s.test} options={s.order.map((x) => ({ v: x, l: x }))} /></div>
      {q.guess && (
        <div className="fade-in mt-3 grid gap-3 sm:grid-cols-[1fr_200px]">
          <Verdict tone={s.danger ? 'stop' : 'ok'} title={s.dx}>{s.why}</Verdict>
          <svg viewBox="0 0 200 110" className="h-auto w-full" role="img" aria-label="Pain against time">
            <title>{`Pain over time in: ${s.dx}`}</title>
            <path d="M24,8 V88 H192" fill="none" stroke="currentColor" strokeOpacity={0.5} />
            <path d={CURVE[curveOf(s.dx)].map(([x, y], k) => `${k ? 'L' : 'M'}${24 + x * 164},${88 - y * 7.6}`).join('')} fill="none" stroke={s.danger ? RED : GREEN} strokeWidth={3} strokeLinejoin="round" />
            <text x={108} y={104} textAnchor="middle" fontSize={10} fill="currentColor">{{ thunder: 'peak in seconds', build: 'hours: builds and fades', grow: 'worse day by day', flat: 'steady' }[curveOf(s.dx)]}</text>
            <text x={12} y={50} fontSize={10} textAnchor="middle" fill="currentColor" transform="rotate(-90 12 50)">pain</text>
          </svg>
        </div>
      )}
      <div className="mt-3"><NextBtn onClick={q.next} /></div>
    </Frame>
  );
}

/* ───────────── 1c. migraine ───────────── */
const MIG0: MigIn = { age: 32, kg: 68, pregWeeks: 0, heart: false, kidneyGut: false };
function MigraineDoses() {
  const [i, setI] = useState<MigIn>(MIG0); const set = (p: Partial<MigIn>) => setI((v) => ({ ...v, ...p }));
  const lines = migraineLines(i); const canPreg = i.age >= 12 && i.age <= 55; const child = i.age < 18;
  const bars = child ? [['Prochlorperazine', 85, VIOLET], ['Ketorolac', 55, BLUE]] as const : [['Prochlorperazine', 60, VIOLET], ['Hydromorphone', 31, 'hsl(220 10% 55%)']] as const;
  return (
    <Frame id="migraine-doses" title="Migraine in the ED: the drug and the dose" sub="Set the patient. Doses follow age and weight; barred drugs say why." src={['hd-ahs', 'hd-prochlor', 'hd-metoclo', 'hd-dexa', 'hd-kidpro', 'hd-cpsmig', 'hd-ketolab', 'hd-afpmig']}>
      <Presets items={[{ l: 'Adult, 32', v: MIG0 }, { l: 'Child, 9, 30 kg', v: { ...MIG0, age: 9, kg: 30 } }, { l: '26 weeks pregnant', v: { ...MIG0, age: 28, kg: 74, pregWeeks: 26 } }, { l: '71, heart disease', v: { ...MIG0, age: 71, kg: 62, heart: true } }]} onPick={setI} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Age" value={i.age} min={4} max={85} unit=" years" onChange={(age) => set({ age, ...(age < 12 || age > 55 ? { pregWeeks: 0 } : {}) })} />
        <Slider label="Weight" value={i.kg} min={14} max={130} unit=" kg" onChange={(kg) => set({ kg })} />
        {canPreg && <Slider label="Weeks pregnant (0 = not)" value={i.pregWeeks} min={0} max={41} onChange={(pregWeeks) => set({ pregWeeks })} />}
        <Toggle label="Heart disease, stroke or uncontrolled pressure" on={i.heart} onChange={(heart) => set({ heart })} />
        <Toggle label="Kidney disease, ulcer or bleeding" on={i.kidneyGut} onChange={(kidneyGut) => set({ kidneyGut })} />
      </div>
      {i.pregWeeks >= 20 && canPreg && <div className="mt-3"><Verdict tone="stop" title="From 20 weeks: blood pressure first">A new headache at 140/90 or more is preeclampsia until proven otherwise. See <Go id="late-pregnancy">Late pregnancy</Go>.</Verdict></div>}
      <div className="mt-3 grid gap-2">
        {lines.map((l) => (
          <div key={l.drug} className={cn('rounded-xl border-l-4 bg-muted/50 p-2.5 text-sm', l.state === 'give' ? 'border-emerald-500' : l.state === 'option' ? 'border-sky-500' : 'border-rose-500')}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="font-semibold">{l.state === 'avoid' ? `Avoid: ${l.drug}` : l.drug}</span><span className="text-xs font-medium text-muted-foreground">{l.state === 'give' ? 'first choice' : l.state === 'option' ? 'option' : 'not here'}</span></div>
            {l.state !== 'avoid' && (l.dose || l.how) && <div className="text-base font-bold tabular-nums">{[l.dose, l.how].filter(Boolean).join(', ')}</div>}
            <div className="text-xs text-muted-foreground">{l.why}</div>
          </div>
        ))}
      </div>
      <svg viewBox="0 0 340 84" className="mt-3 h-auto w-full max-w-md" role="img" aria-label="Trial result bars">
        <title>{child ? 'Children relieved at 1 hour' : 'Adults with lasting relief at 48 hours'}</title>
        <text x={0} y={12} fontSize={11} fill="currentColor">{child ? 'Pain halved at 1 hour, ages 5 to 18 (62 children)' : 'Relief that lasted 48 hours (127 adults)'}</text>
        {bars.map(([n, v, c], k) => <g key={n} transform={`translate(0 ${22 + k * 30})`}><text x={0} y={15} fontSize={11} fill="currentColor">{n}</text><rect x={104} y={2} width={190} height={18} rx={4} fill="currentColor" opacity={0.08} /><rect x={104} y={2} width={v * 1.9} height={18} rx={4} fill={c} /><text x={300} y={15} fontSize={12} fontWeight={700} fill="currentColor">{v}%</text></g>)}
      </svg>
    </Frame>
  );
}

/* ───────────── 2a. HINTS ───────────── */
type Mode = 'gazeR' | 'mid' | 'gazeL' | 'impR' | 'impL' | 'cover';
const MODES: { v: Mode; l: string }[] = [{ v: 'gazeR', l: 'Looks to their right' }, { v: 'mid', l: 'Looks ahead' }, { v: 'gazeL', l: 'Looks to their left' }, { v: 'impR', l: 'Impulse to the right' }, { v: 'impL', l: 'Impulse to the left' }, { v: 'cover', l: 'Swap the cover' }];
/** Head and eye position (screen terms, -1 = patient's right). */
function eyesAt(t: number, m: Mode, p: HintsPt) {
  if (m === 'impR' || m === 'impL') {
    const dir = m === 'impR' ? -1 : 1; const u = t % 2.6; const head = u < 0.5 ? 0 : u < 0.65 ? ((u - 0.5) / 0.15) * dir : u < 2.1 ? dir : dir * (1 - (u - 2.1) / 0.5);
    const bad = p.impulse === 'abnormal' && p.side === dir; const lag = bad && u >= 0.5 && u < 1.05 ? head : 0; // eyes are dragged with the head, then jump back to the nose
    return { head, x: lag * 0.8, y: 0, cover: 0 };
  }
  if (m === 'cover') { const u = t % 2.8; const cover = u < 1.4 ? -1 : 1; const v = u % 1.4; return { head: 0, x: 0, y: p.skew && v < 0.45 ? (cover < 0 ? -0.8 : 0.8) * (1 - v / 0.45) : 0, cover }; }
  const g = m === 'gazeR' ? -1 : m === 'gazeL' ? 1 : 0; const o = eyeOffset(t, p, g); return { head: 0, x: g * 1.05 + o.x * 0.75, y: o.y, cover: 0 };
}
function EyesFace({ t, m, p }: { t: number; m: Mode; p: HintsPt }) {
  const e = eyesAt(t, m, p); const hx = e.head * 26; const isImp = m === 'impR' || m === 'impL';
  // in an impulse the eyes should stay on the examiner's nose: opposite to the head
  const id = useId().replace(/:/g, '');
  const ix = isImp ? -e.head * 13 + (e.x !== 0 ? e.x * 16 : 0) : e.x * 13;
  return (
    <svg viewBox="0 0 340 190" className="h-auto w-full" role="img" aria-label="Flat face with moving eyes">
      <title>{'Flat face with moving eyes, seen from the front'}</title>
      <g transform={`translate(${hx} 0)`}>
        <path d="M62,60 C62,-10 278,-10 278,60 L282,100 C282,160 240,186 170,186 C100,186 58,160 58,100Z" fill="hsl(24 45% 62%)" stroke="hsl(20 35% 40%)" strokeWidth={1.4} />
        <path d="M84,44 Q112,32 142,44 M198,44 Q228,32 256,44" stroke="hsl(20 40% 22%)" strokeWidth={6} fill="none" strokeLinecap="round" />
        <path d={`M${170 + e.head * 10},84 L${160 + e.head * 14},132 Q${170 + e.head * 12},140 ${182 + e.head * 12},132`} fill="none" stroke="hsl(20 35% 38%)" strokeWidth={2.4} strokeLinecap="round" />
        <path d="M146,162 Q170,168 194,162" fill="none" stroke="hsl(350 40% 38%)" strokeWidth={4} strokeLinecap="round" />
        {[112, 228].map((cx, k) => {
          const covered = (k === 0 && e.cover < 0) || (k === 1 && e.cover > 0);
          return (
            <g key={cx}>
              <path d={`M${cx - 34},78 Q${cx},50 ${cx + 34},78 Q${cx},104 ${cx - 34},78Z`} fill="#fbfaf6" stroke="hsl(20 30% 30%)" strokeWidth={1.6} />
              <clipPath id={`${id}${k}`}><path d={`M${cx - 34},78 Q${cx},50 ${cx + 34},78 Q${cx},104 ${cx - 34},78Z`} /></clipPath>
              <g clipPath={`url(#${id}${k})`}><circle cx={cx + ix} cy={78 + e.y * 9} r={13} fill="hsl(200 45% 38%)" /><circle cx={cx + ix} cy={78 + e.y * 9} r={6} fill="#0b0f14" /><circle cx={cx + ix - 4} cy={74 + e.y * 9} r={2.4} fill="#fff" /></g>
              <path d={`M${cx - 34},78 Q${cx},50 ${cx + 34},78`} fill="none" stroke="hsl(20 30% 24%)" strokeWidth={3} />
              {covered && <rect x={cx - 42} y={44} width={84} height={66} rx={10} fill="hsl(215 20% 35%)" opacity={0.94} />}
            </g>
          );
        })}
      </g>
      <g fontSize={11} fill="currentColor"><text x={4} y={184}>patient&apos;s right</text><text x={336} y={184} textAnchor="end">patient&apos;s left</text></g>
      {isImp && <circle cx={170} cy={14} r={5} fill={RED} />}
    </svg>
  );
}
function EyeTrace({ m, p, t }: { m: Mode; p: HintsPt; t: number }) {
  const vertical = m === 'cover' || (p.nyst === 'vertical' && (m === 'mid' || m === 'gazeL' || m === 'gazeR'));
  const val = (s: number) => { const e = eyesAt(s, m, p); return vertical ? e.y : m === 'impR' || m === 'impL' ? e.x : e.x - (m === 'gazeR' ? -1.05 : m === 'gazeL' ? 1.05 : 0); };
  const d = Array.from({ length: 281 }, (_, k) => `${k ? 'L' : 'M'}${40 + k},${(34 + val((k / 280) * 2.8) * 34).toFixed(1)}`).join('');
  return (
    <svg viewBox="0 0 340 74" className="h-auto w-full rounded-lg bg-muted/50" role="img" aria-label="Eye movement trace over 2.8 seconds">
      <title>{'Eye movement trace over 2.8 seconds'}</title>
      <path d="M40,34 H320" stroke="currentColor" strokeOpacity={0.25} /><path d={d} fill="none" stroke={VIOLET} strokeWidth={1.8} strokeLinejoin="round" />
      <line x1={40 + ((t % 2.8) / 2.8) * 280} x2={40 + ((t % 2.8) / 2.8) * 280} y1={6} y2={62} stroke="currentColor" strokeOpacity={0.5} />
      <g fontSize={10} fill="currentColor"><text x={4} y={14}>{vertical ? 'up' : 'right'}</text><text x={4} y={62}>{vertical ? 'down' : 'left'}</text><text x={320} y={71} textAnchor="end">2.8 s</text></g>
    </svg>
  );
}
function HintsExam() {
  const q = useQuiz<'peripheral' | 'central' | 'na'>(1); const p = useMemo(() => hintsPt(q.seed), [q.seed]); const [m, setM] = useState<Mode>('gazeL'); const [slow, setSlow] = useState(false);
  const c = useClock({ rate: slow ? 0.35 : 1, start: true });
  return (
    <Frame id="hints-exam" title="HINTS plus at the bedside" sub="Read the story first. Does the exam fit this patient? Then test eyes, head, cover and hearing." src={['hd-grace3', 'hd-hints09', 'hd-ohle', 'hd-gerlier']}>
      <div className="rounded-xl border-2 border-dashed p-3 text-sm font-medium" aria-live="polite">{p.story}</div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <EyesFace t={c.t} m={m} p={p} /><EyeTrace m={m} p={p} t={c.t} />
          <div className="flex flex-wrap items-center gap-2"><PlayBar c={c} label="Move" /><Chip on={slow} onClick={() => setSlow(!slow)}>Slow motion</Chip></div>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-1.5">{MODES.map((x) => <Chip key={x.v} on={m === x.v} onClick={() => setM(x.v)}>{x.l}</Chip>)}</div>
          <p className="text-sm text-muted-foreground">{m === 'impR' || m === 'impL' ? 'Turn the head fast, about 10 to 20 degrees, while the eyes hold your nose. A healthy ear keeps them there. A dead ear lets them slide with the head, then they jump back: the catch-up jump.' : m === 'cover' ? 'Cover one eye, then the other. Watch the eye you uncover. A small vertical jump is skew.' : 'Watch which way the quick beat goes, then change the gaze and look again. One direction only is the ear pattern. Changing direction, or up and down, is the brain.'}</p>
          <div className="grid grid-cols-2 gap-2 text-sm"><Stat label="Finger rub" value={<span className="text-sm">{p.hearing ? `new loss on the ${p.side < 0 ? 'right' : 'left'}` : 'equal'}</span>} /><Stat label="Gait" value={<span className="text-sm">{p.gait}</span>} /></div>
          <Guess q={q} ask="Your reading?" right={p.answer} options={[{ v: 'peripheral', l: 'Inner ear' }, { v: 'central', l: 'Brain: stroke path' }, { v: 'na', l: 'HINTS does not apply' }]} />
          {q.guess && <Verdict tone={p.answer === 'peripheral' ? 'ok' : p.answer === 'central' ? 'stop' : 'warn'} title={p.answer === 'peripheral' ? 'Inner ear' : p.answer === 'central' ? 'Brain until MRI says otherwise' : 'Wrong exam for this patient'}>{p.why}</Verdict>}
          <NextBtn onClick={q.next} />
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Neurologists: sensitivity 97%, specificity 95%. Mixed groups with emergency physicians: 83% and 44%. After training, emergency physicians reached 97% and 67%. MRI in the first 48 hours misses some of these strokes, so a central exam outranks a normal early MRI.</p>
    </Frame>
  );
}

/* ───────────── 2b. Dix-Hallpike and Epley ───────────── */
function Canal({ step, side }: { step: number; side: Side }) {
  const at = EPLEY[step].at; const rot = at >= 1 ? 318 : at * 300; const m = side === 'right' ? 1 : -1;
  const P = (deg: number, r: number) => [120 + Math.sin((deg * Math.PI) / 180) * r, 100 + Math.cos((deg * Math.PI) / 180) * r];
  const seg = (a: number, b: number, r: number) => { const n = 40; return Array.from({ length: n + 1 }, (_, k) => { const [x, y] = P(a + ((b - a) * k) / n, r); return `${k ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; }).join(''); };
  const [ux, uy] = P(318, 50); const [cx, cy] = P(-16, 62); const [cx2, cy2] = P(-16, 42);
  return (
    <svg viewBox="0 0 240 206" className="h-auto w-full" role="img" aria-label="Posterior canal with crystals">
      <title>{`Posterior canal of the ${side} ear, step ${step + 1}`}</title>
      <g transform={m < 0 ? 'translate(240 0) scale(-1 1)' : undefined}>
        <g transform={`rotate(${rot} 120 100)`}>
          <path d={seg(-22, 285, 52)} fill="none" stroke="hsl(205 45% 55%)" strokeWidth={26} strokeLinecap="butt" /><path d={seg(-22, 285, 52)} fill="none" stroke="hsl(200 80% 90%)" strokeWidth={19} strokeLinecap="butt" />
          <circle cx={ux} cy={uy} r={26} fill="hsl(200 80% 90%)" stroke="hsl(205 45% 55%)" strokeWidth={4} />
          <line x1={cx} y1={cy} x2={cx2} y2={cy2} stroke={VIOLET} strokeWidth={6} strokeLinecap="round" />
        </g>
        {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={120 + (k % 5) * 5 - 10} cy={(at >= 1 ? 164 : 156) - Math.floor(k / 5) * 5 - Math.abs((k % 5) - 2) * 1.2} r={2.7} fill={AMBER} stroke="hsl(30 80% 30%)" strokeWidth={0.6} />)}
      </g>
      <path d="M222,20 v34 l-5,-8 m5,8 l5,-8" stroke="currentColor" strokeWidth={1.6} fill="none" /><text x={236} y={68} fontSize={10} textAnchor="end" fill="currentColor">gravity</text>
      <g fontSize={10} fill="currentColor"><rect x={2} y={186} width={9} height={9} fill={VIOLET} /><text x={14} y={195}>sensor</text><circle cx={62} cy={190} r={4} fill={AMBER} /><text x={70} y={195}>crystals</text><circle cx={122} cy={190} r={5} fill="hsl(200 80% 90%)" stroke="hsl(205 45% 55%)" /><text x={131} y={195}>utricle, a safe place</text></g>
    </svg>
  );
}
function HeadTop({ turn, low }: { turn: number; low: boolean }) {
  return (
    <svg viewBox="0 0 120 120" className="mx-auto h-auto w-full max-w-[130px]" role="img" aria-label="Head from above">
      <title>{`Head seen from above, turned ${Math.abs(turn)} degrees`}</title>
      <circle cx={60} cy={60} r={52} fill="none" stroke="currentColor" strokeOpacity={0.25} strokeDasharray="3 4" /><path d="M60,8 V20" stroke="currentColor" strokeOpacity={0.6} />
      <g transform={`rotate(${turn} 60 60)`}><path d="M54,26 L60,14 L66,26Z" fill="hsl(24 45% 58%)" /><ellipse cx={60} cy={60} rx={27} ry={34} fill="hsl(24 45% 62%)" stroke="hsl(20 35% 40%)" /><ellipse cx={32} cy={60} rx={4} ry={8} fill="hsl(24 45% 58%)" /><ellipse cx={88} cy={60} rx={4} ry={8} fill="hsl(24 45% 58%)" /></g>
      <text x={60} y={116} fontSize={10} textAnchor="middle" fill="currentColor">{low ? 'head low, 20° back' : 'head up'}</text>
    </svg>
  );
}
function DixHallpike() {
  const id = useId().replace(/:/g, ''); const [side, setSide] = useState<Side>('right'); const [step, setStep] = useState(0); const [miss, setMiss] = useState<number | null>(null); const c = useClock({ max: 40 });
  const s = EPLEY[step]; const m = side === 'right' ? 1 : -1; const go = (n: number) => { setStep(n); setMiss(null); c.reset(); c.setRunning(n > 0 && n < 4); };
  const burst = step > 0 && step < 4 ? hallpikeBurst(c.t) * (step === 1 ? 1 : 0.55) : 0; const twist = burst * (((c.t * 2.4) % 1) < 0.8 ? -((c.t * 2.4) % 1) / 0.8 : -1 + (((c.t * 2.4) % 1) - 0.8) / 0.2) * -26 * m; // top of the eye beats toward the lower ear
  const name = (k: number) => EPLEY[k].k.replace('bad', side).replace('good', other(side));
  const opts = step < 4 ? [step + 1, ((step + 2) % 5) || 2, step === 2 ? 1 : 3].filter((v, k, a) => a.indexOf(v) === k && v !== step).sort((a, b) => a - b) : [];
  return (
    <Frame id="dix-hallpike" title="Crystals in the canal: test and cure" sub="Pick the next move. The crystals always fall to the lowest point; you turn the canal around them." src={['hd-bppv', 'hd-grace3']}>
      <Segmented label="Bad ear (the lower ear when the test is positive)" value={side} options={[{ v: 'right', l: 'Right' }, { v: 'left', l: 'Left' }]} onChange={(v) => { setSide(v); go(0); }} />
      <div className="mt-3 grid gap-3 sm:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0"><Canal step={step} side={side} /></div>
        <div className="grid min-w-0 grid-cols-2 items-center gap-2 sm:grid-cols-1">
          <HeadTop turn={s.turn * m} low={step > 0 && step < 4} />
          <svg viewBox="0 0 120 92" className="mx-auto h-auto w-full max-w-[150px]" role="img" aria-label="Eye close-up">
            <title>{'Eye close-up with twisting beats'}</title>
            <clipPath id={`${id}e`}><path d="M8,42 Q60,2 112,42 Q60,82 8,42Z" /></clipPath><path d="M8,42 Q60,2 112,42 Q60,82 8,42Z" fill="#fbfaf6" stroke="currentColor" strokeWidth={1.6} />
            <g clipPath={`url(#${id}e)`}><g transform={`translate(0 ${(Math.abs(twist) * 0.12).toFixed(2)}) rotate(${twist.toFixed(2)} 60 42)`}><circle cx={60} cy={42} r={22} fill="hsl(28 50% 34%)" />{Array.from({ length: 12 }, (_, k) => <line key={k} x1={60} y1={42} x2={60 + Math.cos(k * 0.5236) * 20} y2={42 + Math.sin(k * 0.5236) * 20} stroke="hsl(38 60% 62%)" strokeWidth={k === 0 ? 3 : 1} />)}<circle cx={60} cy={42} r={9} fill="#0b0f14" /></g></g>
            <text x={60} y={90} fontSize={10} textAnchor="middle" fill="currentColor">{burst > 0.05 ? 'twisting, beats up' : step > 0 && step < 4 && c.t < 3 ? 'wait for it' : 'still'}</text>
          </svg>
        </div>
      </div>
      <div className="mt-2 rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite"><b>{step + 1}. {name(step)}.</b> {s.note}</div>
      {step > 0 && step < 4 && (
        <div className="mt-2">
          <svg viewBox="0 0 340 56" className="h-auto w-full" role="img" aria-label="Strength of the nystagmus over 40 seconds">
            <title>{'Strength of the nystagmus over 40 seconds'}</title>
            <path d={Array.from({ length: 81 }, (_, k) => `${k ? 'L' : 'M'}${10 + k * 4},${42 - hallpikeBurst(k / 2) * 32}`).join('')} fill="none" stroke={VIOLET} strokeWidth={2.4} /><line x1={10 + c.t * 8} x2={10 + c.t * 8} y1={4} y2={44} stroke={RED} strokeWidth={1.6} />
            <g fontSize={10} fill="currentColor"><text x={10} y={54}>0 s</text><text x={90} y={54} textAnchor="middle">10 s</text><text x={330} y={54} textAnchor="end">40 s</text></g>
          </svg>
          <PlayBar c={c} label="Hold the position" />
        </div>
      )}
      {step < 4 ? (
        <div className="mt-3"><div className="mb-1.5 text-sm font-medium">Next move?</div><div className="grid gap-1.5">{opts.map((k) => <Chip key={k} on={false} tone={miss === k ? 'wrong' : undefined} onClick={() => (k === step + 1 ? go(k) : setMiss(k))}>{name(k)}</Chip>)}</div>{miss !== null && <p className="mt-1.5 text-sm text-muted-foreground">Not yet: skipping a turn lets the crystals slide back toward the sensor.</p>}</div>
      ) : (
        <div className="mt-3 space-y-2"><Verdict tone="ok" title="Crystals are out">Test again. Repeat if it still beats. No collar and no sleeping upright afterwards; walk with the patient before discharge. Review within a month.</Verdict><Button variant="outline" onClick={() => go(0)}><RotateCcw className="h-4 w-4" /> Again</Button></div>
      )}
      <div className="mt-3"><Verdict tone="warn" title="This is not BPPV if">The beat starts at once and never tires, goes straight down, or there is headache, double vision, weakness or a new gait problem. That needs an MRI. Horizontal beats on this test: do the supine roll test for the side canal.</Verdict></div>
    </Frame>
  );
}

/* ───────────── 2c. timing ───────────── */
const SPELLS: { t: string; cont: boolean; trig: boolean; min: number; n: number; dx: string }[] = [
  { t: 'A 58-year-old woman: 20 seconds of spinning each time she rolls to the right in bed.', cont: false, trig: true, min: 0.4, n: 7, dx: 'BPPV' },
  { t: 'A 66-year-old man with diabetes: spinning and vomiting since breakfast, never stops, worse when he moves the head.', cont: true, trig: false, min: 600, n: 1, dx: 'Neuritis or cerebellar stroke: the exam decides' },
  { t: 'A 13-year-old girl: spells of spinning for an hour or two, light hurts, she wants to sleep. Mother has migraine.', cont: false, trig: false, min: 90, n: 3, dx: 'Vestibular migraine' },
  { t: 'A 71-year-old man with atrial fibrillation: three spells of spinning with double vision this week, ten minutes each, out of the blue.', cont: false, trig: false, min: 10, n: 3, dx: 'Posterior circulation TIA: angiogram now' },
  { t: 'A 45-year-old woman with heavy periods: light-headed for a minute whenever she stands up.', cont: false, trig: true, min: 1, n: 8, dx: 'Orthostatic drop: check for blood loss' },
  { t: 'A 4-year-old boy: stops play, pale and scared, clings to a chair for five minutes, then plays on. Happens monthly.', cont: false, trig: false, min: 5, n: 2, dx: 'Recurrent vertigo of childhood' },
  { t: 'A 39-year-old man: two days of constant spinning after a cold. Turning the head makes it worse, but it never goes away.', cont: true, trig: false, min: 2880, n: 1, dx: 'Vestibular neuritis if every HINTS part is benign' },
];
function SpellLine({ cont, trig, n, min }: { cont: boolean; trig: boolean; n: number; min: number }) {
  const w = clamp(2 + Math.log10(1 + min) * 14, 3, 60);
  return (
    <svg viewBox="0 0 340 92" className="h-auto w-full rounded-lg bg-muted/50" role="img" aria-label="Spells over time">
      <title>{'Spells over time'}</title>
      <path d="M20,62 H326" stroke="currentColor" strokeOpacity={0.5} /><text x={326} y={84} textAnchor="end" fontSize={10} fill="currentColor">time</text>
      {cont ? <rect x={60} y={20} width={264} height={42} fill={RED} opacity={0.5} rx={3} /> : Array.from({ length: n }, (_, k) => { const x = 34 + (k + 0.4) * (280 / n); return <g key={k}><rect x={x} y={20} width={Math.min(w, 250 / n)} height={42} fill={trig ? BLUE : VIOLET} opacity={0.6} rx={2} />{trig && <path d={`M${x},78 v-12 l-4,5 m4,-5 l4,5`} stroke={AMBER} strokeWidth={2} fill="none" />}</g>; })}
      {trig && !cont && <text x={20} y={90} fontSize={10} fill="currentColor">arrow = a movement starts it</text>}{cont && <text x={192} y={46} fontSize={11} textAnchor="middle" fill="currentColor">dizzy the whole time, even lying still</text>}
    </svg>
  );
}
const SYN: { v: Syndrome; l: string }[] = [{ v: 'acute', l: 'Acute: constant' }, { v: 'triggered', l: 'Triggered spells' }, { v: 'episodic', l: 'Spontaneous spells' }];
function DizzyTiming() {
  const [tab, setTab] = useState<'quiz' | 'build'>('quiz'); const q = useQuiz<Syndrome>(0); const s = SPELLS[q.seed % SPELLS.length]; const [cont, setCont] = useState(false); const [trig, setTrig] = useState(true); const [min, setMin] = useState(1);
  const cur = tab === 'quiz' ? timing(s.cont, s.trig, s.min) : timing(cont, trig, min);
  const show = tab === 'build' || !!q.guess;
  return (
    <Frame id="dizzy-timing" title="Timing and triggers" sub="Skip the word dizzy. Ask how long, how often and what starts it." src={['hd-grace3', 'hd-kiddizzy']}>
      <Segmented value={tab} options={[{ v: 'quiz', l: 'Patients' }, { v: 'build', l: 'Build a pattern' }]} onChange={setTab} />
      <div className="mt-3 space-y-3">
        {tab === 'quiz' ? <><div className="rounded-xl border-2 border-dashed p-3 text-sm font-medium" aria-live="polite">{s.t}</div><SpellLine cont={s.cont} trig={s.trig} n={s.n} min={s.min} /><Guess q={q} ask="Which syndrome?" right={cur.s} options={SYN} /></>
          : <><SpellLine cont={cont} trig={trig} n={5} min={min} /><div className="grid gap-2 sm:grid-cols-2"><Toggle label="Dizzy all the time, even lying still" on={cont} onChange={setCont} /><Toggle label="A movement or standing starts it" on={trig} onChange={setTrig} hint={cont ? 'Worse with movement is not the same as started by it.' : undefined} /></div>{!cont && <Slider label="Each spell lasts" value={min} min={1} max={240} unit=" minutes" onChange={setMin} />}</>}
        {show && (
          <div className="fade-in space-y-2">
            {tab === 'quiz' && <Verdict tone={s.cont || /TIA/.test(s.dx) ? 'warn' : 'info'} title={s.dx} />}
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>{cur.title}: common</b><Bullets items={cur.likely} /></div><div className="rounded-xl bg-muted/60 p-3 text-sm"><b>Dangerous</b><Bullets items={cur.danger} /></div><div className="rounded-xl bg-muted/60 p-3 text-sm"><b>Exam</b><p className="mt-1">{cur.exam}</p></div>
            </div>
          </div>
        )}
        {tab === 'quiz' && <NextBtn onClick={q.next} />}
      </div>
    </Frame>
  );
}

/* ───────────── 3a. which side, which vessel ───────────── */
/** Screen x sign: the patient's right is drawn on the left, as you meet them and as on CT. */
const sx1 = (s: Side | null) => (s === 'right' ? -1 : s === 'left' ? 1 : 0);
function StrokeFace({ g }: { g: Signs }) {
  const f = sx1(g.face), gz = sx1(g.gaze), th = sx1(g.third), ho = sx1(g.horner);
  const eye = (k: -1 | 1) => { const third = th === k, horn = ho === k; const open = third ? 0.28 : horn ? 0.66 : 1; return { open, dx: third ? k * 8 : gz * 8, r: third ? 6.4 : horn ? 2.2 : 3.8 }; };
  const X = (v: number) => 100 + v;
  return (
    <svg viewBox="0 0 200 200" className="h-auto w-full" role="img" aria-label="Flat face chart">
      <title>{'Flat face chart, seen from the front'}</title>
      <path d="M38,70 C38,6 162,6 162,70 L160,112 C158,154 130,190 100,190 C70,190 42,154 40,112Z" fill="hsl(26 42% 66%)" stroke="hsl(20 35% 40%)" strokeWidth={1.3} />
      <path d="M52,58 Q66,50 84,57 M116,57 Q134,50 148,58" stroke="hsl(20 40% 24%)" strokeWidth={4} fill="none" strokeLinecap="round" />
      {([-1, 1] as const).map((k) => { const e = eye(k); const cx = X(k * 32); const h = 12 * e.open; return (
        <g key={k}><path d={`M${cx - 18},78 Q${cx},${78 - h * 1.5} ${cx + 18},78 Q${cx},${78 + 14} ${cx - 18},78Z`} fill="#fbfaf6" stroke="hsl(20 30% 32%)" strokeWidth={1.2} /><circle cx={cx + e.dx} cy={79} r={e.open < 0.5 ? 5.4 : 7} fill="hsl(28 45% 30%)" /><circle cx={cx + e.dx} cy={79} r={Math.min(e.r, e.open < 0.5 ? 5 : 6.4)} fill="#0b0f14" />{e.open < 0.5 && <path d={`M${cx - 18},76 Q${cx},${68} ${cx + 18},76`} fill="none" stroke="hsl(20 35% 40%)" strokeWidth={3} />}</g>
      ); })}
      <path d="M97,86 L92,118 Q100,125 109,118" fill="none" stroke="hsl(20 35% 40%)" strokeWidth={1.8} strokeLinecap="round" />
      {([-1, 1] as const).map((k) => (f === k ? <path key={k} d={`M${X(k * 20)},118 Q${X(k * 28)},132 ${X(k * 28)},150`} fill="none" stroke="hsl(20 35% 45%)" strokeWidth={0.8} strokeOpacity={0.4} /> : <path key={k} d={`M${X(k * 18)},116 Q${X(k * 32)},124 ${X(k * 33)},142`} fill="none" stroke="hsl(20 35% 40%)" strokeWidth={2} />))}
      <path d={f === 0 ? 'M74,146 Q100,162 126,146' : f < 0 ? 'M76,158 Q96,154 126,142' : 'M124,158 Q104,154 74,142'} fill="none" stroke="hsl(350 50% 38%)" strokeWidth={5} strokeLinecap="round" />
      {g.numbFace && <g fill={BLUE} opacity={0.55}>{Array.from({ length: 12 }, (_, k) => <circle key={k} cx={X(sx1(g.numbFace) * (26 + (k % 4) * 8))} cy={100 + Math.floor(k / 4) * 12} r={2} />)}</g>}
      <g fontSize={10} fill="currentColor"><text x={2} y={198}>R</text><text x={198} y={198} textAnchor="end">L</text></g>
    </svg>
  );
}
function Limbs({ g }: { g: Signs }) {
  const row = (label: string, y: number, side: Side | null, bad: number, long: number) => ([-1, 1] as const).map((k) => { const weak = sx1(side) === k ? bad : 0; const a = weak * 24; const x0 = 100 + k * 16; const x1 = x0 + k * long * Math.cos((a * Math.PI) / 180), y1 = y + long * 0.62 * Math.sin((a * Math.PI) / 180); return <g key={`${label}${k}`}><path d={`M${x0},${y} H${x0 + k * long}`} stroke="currentColor" strokeOpacity={0.25} strokeDasharray="3 3" /><path d={`M${x0},${y} L${x1.toFixed(1)},${y1.toFixed(1)}`} stroke={weak ? RED : GREEN} strokeWidth={8} strokeLinecap="round" /></g>; });
  return (
    <svg viewBox="0 0 200 172" className="h-auto w-full" role="img" aria-label="Limb hold test">
      <title>{'Limb hold test: bars that fall are weak'}</title>
      {row('arm', 26, g.arm, g.armBad, 62)}{row('leg', 104, g.leg, g.legBad, 62)}
      <g fontSize={10} fill="currentColor"><text x={100} y={12} textAnchor="middle">arms held out</text><text x={100} y={92} textAnchor="middle">legs held up</text><text x={2} y={170}>R</text><text x={198} y={170} textAnchor="end">L</text></g>
      {g.numbBody && <g fill={BLUE} opacity={0.6}>{Array.from({ length: 8 }, (_, k) => <circle key={k} cx={100 + sx1(g.numbBody) * (28 + (k % 4) * 14)} cy={(k < 4 ? 26 : 104) - 10} r={2.2} />)}</g>}
      {g.ataxia && ([26, 104]).map((y) => <path key={y} d={`M${100 + sx1(g.ataxia) * 80},${y + 12} q5,8 0,14 q-5,6 0,12`} stroke={AMBER} strokeWidth={3} fill="none" />)}
    </svg>
  );
}
function Fields({ lost }: { lost: Side | null }) {
  // seen as the patient sees it: their left on the left of the drawing
  return (
    <svg viewBox="0 0 200 92" className="h-auto w-full" role="img" aria-label="Visual fields as the patient sees them">
      <title>{'Visual fields as the patient sees them'}</title>
      {[54, 146].map((cx, k) => <g key={cx}><circle cx={cx} cy={42} r={34} fill="hsl(48 90% 88%)" stroke="currentColor" />{lost && <path d={lost === 'left' ? `M${cx},8 A34,34 0 0 0 ${cx},76Z` : `M${cx},8 A34,34 0 0 1 ${cx},76Z`} fill="#1f2937" />}<circle cx={cx} cy={42} r={1.8} fill={RED} /><text x={cx} y={90} fontSize={10} textAnchor="middle" fill="currentColor">{k === 0 ? 'left eye sees' : 'right eye sees'}</text></g>)}
    </svg>
  );
}
function BrainMap({ terr, lesion }: { terr: Terr; lesion: Side }) {
  const k = sx1(lesion); const T = (on: Terr) => (terr === on ? 0.75 : 0.13); const post = terr === 'cerebellum' || terr === 'medulla' || terr === 'midbrain';
  const H = (s: -1 | 1) => { const X = (v: number) => 100 + s * v; const hit = s === k; const o = (t: Terr) => (hit ? T(t) : 0.13); return (
    <g key={s} stroke="hsl(var(--foreground))" strokeOpacity={0.4} strokeWidth={0.8}>
      <path d={`M${X(2)},14 C${X(28)},14 ${X(40)},24 ${X(44)},34 L${X(16)},62 L${X(16)},118 L${X(2)},128Z`} fill={GREEN} fillOpacity={o('aca')} />
      <path d={`M${X(44)},34 C${X(82)},58 ${X(86)},120 ${X(66)},154 L${X(30)},122 L${X(30)},74 L${X(16)},62Z`} fill={RED} fillOpacity={o('mca')} />
      <path d={`M${X(66)},154 C${X(52)},176 ${X(24)},186 ${X(2)},184 L${X(2)},128 L${X(16)},118 L${X(30)},122Z`} fill={BLUE} fillOpacity={o('pca')} />
      <ellipse cx={X(23)} cy={98} rx={6} ry={17} fill={AMBER} fillOpacity={o('lacune')} />
    </g>); };
  return (
    <svg viewBox="0 0 320 206" className="h-auto w-full" role="img" aria-label="Brain slices with the damaged area colored">
      <title>{`Damaged area: ${TERR[terr].name}, ${lesion} side`}</title>
      {H(-1)}{H(1)}
      <g transform="translate(212 40)" stroke="hsl(var(--foreground))" strokeOpacity={0.45} strokeWidth={0.9}>
        {([-1, 1] as const).map((s) => <path key={s} d={`M${52 + s * 6},62 C${52 + s * 28},48 ${52 + s * 54},68 ${52 + s * 48},98 C${52 + s * 40},122 ${52 + s * 14},124 ${52 + s * 3},112Z`} fill={VIOLET} fillOpacity={s === k ? T('cerebellum') : 0.13} />)}
        <path d="M30,18 Q52,4 74,18 L70,42 Q52,50 34,42Z" fill="currentColor" fillOpacity={0.1} /><path d="M38,54 Q52,48 66,54 L62,78 Q52,84 42,78Z" fill="currentColor" fillOpacity={0.1} />
        {terr === 'midbrain' && <circle cx={52 + k * 13} cy={20} r={8} fill={RED} fillOpacity={0.8} />}{terr === 'medulla' && <circle cx={52 + k * 9} cy={70} r={6} fill={RED} fillOpacity={0.8} />}
      </g>
      <g fontSize={10} fill="currentColor"><text x={4} y={12}>R</text><text x={190} y={12}>L</text><text x={264} y={34} textAnchor="middle">midbrain</text><text x={264} y={180} textAnchor="middle">medulla, cerebellum</text><text x={100} y={203} textAnchor="middle">{post ? 'upper brain spared' : 'slice seen from below, like a CT'}</text></g>
    </svg>
  );
}
const VES: { v: Terr; l: string }[] = [{ v: 'mca', l: 'Middle cerebral' }, { v: 'aca', l: 'Anterior cerebral' }, { v: 'pca', l: 'Posterior cerebral' }, { v: 'lacune', l: 'Deep lacune' }, { v: 'cerebellum', l: 'Cerebellum' }, { v: 'medulla', l: 'Side of the medulla' }, { v: 'midbrain', l: 'Midbrain' }];
function StrokeSide() {
  const [tab, setTab] = useState<'quiz' | 'map'>('quiz'); const q = useQuiz<string>(1); const [side, setSide] = useState<Side | null>(null); const [ex, setEx] = useState<{ terr: Terr; s: Side }>({ terr: 'mca', s: 'left' });
  const g = tab === 'quiz' ? strokePt(q.seed) : strokeSigns(ex.terr, ex.s); const show = tab === 'map' || !!q.guess; const right = `${g.lesion}-${g.terr}`;
  const speech = g.aphasia ? '"The... the... wa..."' : g.neglect ? '"I am fine." Ignores you when you stand on the left' : g.terr === 'medulla' ? 'Hoarse, chokes on water' : g.terr === 'lacune' ? 'Clear words, a little slurred' : 'Normal words';
  return (
    <Frame id="stroke-side" title="Which half, which vessel?" sub="You face the patient, so their right is on your left. Read the signs, then place the damage." src={['hd-nihss', 'hd-ais26']}>
      <Segmented value={tab} options={[{ v: 'quiz', l: 'New patients' }, { v: 'map', l: 'Explore the map' }]} onChange={setTab} />
      {tab === 'map' && <div className="mt-3 space-y-2"><div className="flex flex-wrap gap-1.5">{VES.map((v) => <Chip key={v.v} on={ex.terr === v.v} onClick={() => setEx({ ...ex, terr: v.v })}>{v.l}</Chip>)}</div><Segmented value={ex.s} options={[{ v: 'right', l: 'Right brain' }, { v: 'left', l: 'Left brain' }]} onChange={(s) => setEx({ ...ex, s })} /></div>}
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="min-w-0"><StrokeFace g={g} /></div><div className="min-w-0"><Limbs g={g} /></div>
        <div className="min-w-0"><Fields lost={g.field} /></div>
        <div className="flex min-w-0 flex-col justify-center gap-2 text-sm"><div className="rounded-xl rounded-bl-none bg-muted/70 p-2 font-medium">{speech}</div>{g.ataxia && <span className="text-xs text-muted-foreground">Amber: clumsy, not weak</span>}{(g.numbBody || g.numbFace) && <span className="text-xs text-muted-foreground">Blue dots: no pain or cold</span>}</div>
      </div>
      {tab === 'quiz' && (
        <div className="mt-3 space-y-3">
          <div><div className="mb-1.5 text-sm font-medium">1. Which half is damaged?</div><div className="flex gap-1.5">{(['right', 'left'] as const).map((s) => <Chip key={s} on={side === s} disabled={!!q.guess} tone={q.guess ? (s === g.lesion ? 'right' : side === s ? 'wrong' : undefined) : undefined} onClick={() => setSide(s)}>{s === 'right' ? 'Right' : 'Left'}</Chip>)}</div></div>
          {side ? <Guess q={q} ask="2. Which vessel or place?" right={right} options={VES.map((v) => ({ v: `${side}-${v.v}`, l: v.l }))} /> : <p className="text-sm text-muted-foreground">Choose a side to go on.</p>}
        </div>
      )}
      {show && <div className="fade-in mt-3 grid gap-3 sm:grid-cols-2"><div className="min-w-0"><BrainMap terr={g.terr} lesion={g.lesion} /></div><Verdict tone="info" title={`${g.lesion === 'left' ? 'Left' : 'Right'}: ${TERR[g.terr].name}`}>{g.why}{g.gaze && <span className="mt-1 block">In a seizure the eyes often point the other way, away from the active half.</span>}</Verdict></div>}
      {tab === 'quiz' && <div className="mt-3"><NextBtn onClick={() => { q.next(); setSide(null); }} /></div>}
    </Frame>
  );
}

/* ───────────── 3b. windows ───────────── */
function SyringeFill({ ml }: { ml: number }) {
  const w = clamp(ml, 0, 6) * 30;
  return (
    <svg viewBox="0 0 300 64" className="h-auto w-full max-w-sm" role="img" aria-label="Syringe with the tenecteplase volume">
      <title>{`Syringe filled to ${ml} mL`}</title>
      <rect x={50} y={14} width={180} height={26} rx={4} fill="none" stroke="currentColor" strokeWidth={1.6} /><rect x={50} y={16} width={w} height={22} fill={BLUE} opacity={0.55} /><path d={`M${50 + w},14 v26 M${50 + w},27 H252 M252,16 v22`} stroke="currentColor" strokeWidth={3} fill="none" /><path d="M50,22 H34 V32 H50 M34,27 H8" stroke="currentColor" strokeWidth={1.6} fill="none" />
      {Array.from({ length: 7 }, (_, k) => <g key={k}><path d={`M${50 + k * 30},40 v5`} stroke="currentColor" /><text x={50 + k * 30} y={56} fontSize={10} textAnchor="middle" fill="currentColor">{k}</text></g>)}<text x={262} y={56} fontSize={10} fill="currentColor">mL</text>
    </svg>
  );
}
const LY0: LyticIn = { age: 68, hours: 2, unknown: false, penumbra: false, bleed: false, disabling: true, sbp: 172, dbp: 94, glucose: 128, doac: false, inr: 1, plt: 220, recent: false, kg: 74 };
const EV0: EvtIn = { hours: 5, nihss: 16, mrs: 0, aspects: 8, vessel: 'large', age: 68, mass: false };
function LyticWindow() {
  const [tab, setTab] = useState<'lysis' | 'evt'>('lysis'); const [i, setI] = useState<LyticIn>(LY0); const [e, setE] = useState<EvtIn>(EV0);
  const set = (p: Partial<LyticIn>) => setI((v) => ({ ...v, ...p })); const setEv = (p: Partial<EvtIn>) => setE((v) => ({ ...v, ...p }));
  const d = tab === 'lysis' ? lytic(i) : evt(e); const t = tnk(i.kg); const a = alteplase(i.kg); const h = tab === 'lysis' ? i.hours : e.hours; const X = (v: number) => 16 + (clamp(v, 0, 26) / 26) * 308;
  const bands: [number, number, string, string][] = tab === 'lysis' ? [[0, 4.5, GREEN, 'lysis'], [4.5, 9, AMBER, 'penumbra'], [9, 24, 'hsl(220 10% 60%)', 'large clot, no thrombectomy']] : [[0, 6, GREEN, 'broad'], [6, 24, AMBER, 'by scan and age']];
  return (
    <Frame id="lytic-window" title="The reperfusion window" sub="Last known well, not time found. Set the patient and read what is open." src={['hd-ais26', 'hd-emdocs', 'hd-tnk', 'hd-activase', 'hd-excl', 'hd-bpdrug']}>
      <Segmented value={tab} options={[{ v: 'lysis', l: 'Dissolve the clot' }, { v: 'evt', l: 'Pull the clot' }]} onChange={setTab} />
      <div className="mt-3">
        {tab === 'lysis' ? <Presets items={[{ l: '2 h, 74 kg', v: LY0 }, { l: 'BP 204/116', v: { ...LY0, sbp: 204, dbp: 116 } }, { l: 'On apixaban', v: { ...LY0, doac: true } }, { l: 'Woke with it', v: { ...LY0, unknown: true, penumbra: true } }, { l: 'Girl, 9', v: { ...LY0, age: 9, kg: 30, sbp: 112, dbp: 70 } }, { l: 'Glucose 41', v: { ...LY0, glucose: 41 } }]} onPick={setI} />
          : <Presets items={[{ l: 'MCA, 5 h', v: EV0 }, { l: '14 h, big core', v: { ...EV0, hours: 14, aspects: 4 } }, { l: 'Basilar, 18 h', v: { ...EV0, hours: 18, vessel: 'basilar', nihss: 18 } }, { l: 'Branch clot', v: { ...EV0, vessel: 'small', nihss: 7 } }, { l: 'Boy, 8', v: { ...EV0, age: 8 } }]} onPick={setE} />}
      </div>
      <svg viewBox="0 0 340 74" className="h-auto w-full" role="img" aria-label="Time window">
        <title>{`Time window with the patient at ${h} hours`}</title>
        {bands.map(([x0, x1, c, l]) => <g key={l}><rect x={X(x0)} y={22} width={X(x1) - X(x0)} height={20} fill={c} opacity={0.4} /><text x={(X(x0) + X(x1)) / 2} y={36} fontSize={10} textAnchor="middle" fill="currentColor">{l}</text></g>)}
        {[0, 4.5, 6, 9, 24].filter((v) => (tab === 'lysis' ? v !== 6 : v !== 4.5 && v !== 9)).map((v) => <text key={v} x={X(v)} y={56} fontSize={10} textAnchor="middle" fill="currentColor">{v} h</text>)}
        {!(tab === 'lysis' && i.unknown) && <path d={`M${X(h)},21 l-6,-14 h12Z`} fill={RED} />}{tab === 'lysis' && i.unknown && <text x={330} y={70} fontSize={10} textAnchor="end" fill={RED}>onset unknown</text>}
      </svg>
      {tab === 'lysis' ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Slider label="Hours since last known well" value={i.hours} min={0.5} max={26} step={0.5} unit=" h" onChange={(hours) => set({ hours, unknown: false })} /><Slider label="Age" value={i.age} min={1} max={95} unit=" years" onChange={(age) => set({ age })} />
          <Slider label="Weight" value={i.kg} min={10} max={140} unit=" kg" onChange={(kg) => set({ kg })} /><Slider label="Glucose" value={i.glucose} min={25} max={450} unit=" mg/dL" onChange={(glucose) => set({ glucose })} />
          <Slider label="Systolic pressure" value={i.sbp} min={80} max={250} onChange={(sbp) => set({ sbp, dbp: Math.min(i.dbp, sbp - 10) })} /><Slider label="Diastolic pressure" value={i.dbp} min={40} max={140} onChange={(dbp) => set({ dbp, sbp: Math.max(i.sbp, dbp + 10) })} />
          <Slider label="INR" value={i.inr} min={0.9} max={5} step={0.1} onChange={(inr) => set({ inr })} /><Slider label="Platelets (thousand per µL)" value={i.plt} min={20} max={450} step={10} onChange={(plt) => set({ plt })} />
          <Toggle label="Woke with it, or onset unknown" on={i.unknown} onChange={(unknown) => set({ unknown })} /><Toggle label="Imaging shows tissue to save" on={i.penumbra} onChange={(penumbra) => set({ penumbra })} />
          <Toggle label="Deficit is disabling" on={i.disabling} onChange={(disabling) => set({ disabling })} hint="Would they lose work, walking or speech if it stayed?" /><Toggle label="Blood on CT" on={i.bleed} onChange={(bleed) => set({ bleed })} />
          <Toggle label="Apixaban, rivaroxaban or dabigatran within 48 h" on={i.doac} onChange={(doac) => set({ doac })} /><Toggle label="Stroke, head injury or brain surgery within 3 months" on={i.recent} onChange={(recent) => set({ recent })} />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <Slider label="Hours since last known well" value={e.hours} min={0.5} max={26} step={0.5} unit=" h" onChange={(hours) => setEv({ hours })} /><Slider label="Age" value={e.age} min={1} max={95} unit=" years" onChange={(age) => setEv({ age })} />
          <Slider label="NIHSS" value={e.nihss} min={0} max={42} onChange={(nihss) => setEv({ nihss })} /><Slider label={e.vessel === 'basilar' ? 'Posterior ASPECTS (10 = normal)' : 'ASPECTS (10 = normal CT)'} value={e.aspects} min={0} max={10} onChange={(aspects) => setEv({ aspects })} />
          <Slider label="Rankin score before the stroke" value={e.mrs} min={0} max={5} onChange={(mrs) => setEv({ mrs })} hint="0 no symptoms, 1 no disability, 2 slight, 3 needs help" /><Toggle label="Mass effect on CT" on={e.mass} onChange={(mass) => setEv({ mass })} />
          <div className="sm:col-span-2"><Segmented label="Blocked vessel on the angiogram" value={e.vessel} options={[{ v: 'large', l: 'Carotid or M1' }, { v: 'basilar', l: 'Basilar' }, { v: 'small', l: 'Smaller branch' }]} onChange={(vessel) => setEv({ vessel })} /></div>
        </div>
      )}
      <div className="mt-3"><Verdict tone={d.tone} title={d.title}><Bullets items={d.why} /></Verdict></div>
      {tab === 'lysis' && d.tone === 'ok' && (
        <div className="fade-in mt-3 rounded-xl border p-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3"><Stat label="Tenecteplase, one push" value={`${t.mg} mg`} tone={BLUE} /><Stat label="at 5 mg/mL" value={`${t.ml} mL`} /><Stat label="or alteplase in all" value={`${a.total} mg`} /></div>
          <SyringeFill ml={t.ml} />
          <p className="text-sm text-muted-foreground">Tenecteplase by weight band: under 60 kg 15 mg, then 17.5, 20, 22.5, and 25 mg from 90 kg, over 5 seconds. Alteplase 0.9 mg/kg, maximum 90: {a.bolus} mg over 1 minute, then {a.run} mg over 60 minutes. Never swap this table with the heart attack dose, which is about double.</p>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 3c. NIHSS ───────────── */
const FIND: Record<string, string[]> = {
  '1a': ['Eyes open, follows you round the room.', 'Asleep. Opens the eyes when you speak.', 'Opens the eyes only when you press hard on a nail bed, again and again.', 'No answer to any stimulus but a reflex.'],
  '1b': ['"December. I am sixty-seven."', '"December. I am... forty?"', '"Tuesday." No answer to the second question.'],
  '1c': ['Closes the eyes. Makes a fist with the good hand.', 'Closes the eyes, but never makes the fist.', 'Does neither.'],
  '2': ['Eyes follow your finger both ways.', 'Eyes rest to one side but cross the middle when you call.', 'Eyes stay hard to one side. Turning the head does not bring them over.'],
  '3': ['Counts fingers in all four corners.', 'Misses fingers in one upper corner.', 'Misses every finger on one half.', 'Sees no light in any part.'],
  '4': ['Both corners rise with a smile.', 'One fold is flat, the smile a little uneven.', 'One corner of the mouth hangs. The forehead still wrinkles.', 'Upper and lower face are still on one side.'],
  '5': ['The arm stays up for 10 seconds.', 'The arm sinks before 10 seconds, but stops short of the bed.', 'The arm lifts, then falls to the bed.', 'The arm slides on the bed and cannot lift.', 'Not a flicker in the arm.'],
  '6': ['The leg stays up for 5 seconds.', 'The leg sinks before 5 seconds, but stops short of the bed.', 'The leg lifts, then falls to the bed.', 'The leg slides on the bed and cannot lift.', 'Not a flicker in the leg.'],
  '7': ['Finger to nose is smooth, as far as strength allows.', 'One arm misses the target. The leg is accurate.', 'Arm and leg both miss the target.'],
  '8': ['Pinprick feels the same on both sides.', 'Pinprick feels dull on one side.', 'Does not know the arm or face is being touched.'],
  '9': ['Names all the pictures, reads the sentences.', 'Finds most words after a search. You can follow.', 'A few broken words. You have to guess.', 'No speech, understands nothing.'],
  '10': ['Every word is clear.', 'Slurs some words. You understand.', 'Slurred past understanding.'],
  '11': ['Feels both hands touched at once.', 'With both hands touched, reports only one.', 'Turns away from one side and does not own that hand.'],
};
const TRUTH: { t: string; v: number[]; side: Side }[] = [
  { t: '67-year-old, sudden loss of speech at lunch', v: [0, 2, 1, 1, 2, 2, 3, 1, 0, 1, 2, 1, 0], side: 'left' }, { t: '74-year-old, fell from bed, says nothing is wrong', v: [1, 0, 0, 2, 2, 2, 4, 3, 0, 2, 0, 1, 2], side: 'right' },
  { t: '59-year-old, heavy arm and leg since waking', v: [0, 0, 0, 0, 0, 1, 2, 2, 0, 0, 0, 1, 0], side: 'left' }, { t: '15-year-old, headache for two days, then clumsy on one side', v: [0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 1, 0], side: 'right' },
];
function ItemArt({ id, v, side }: { id: string; v: number; side: Side }) {
  const w = other(side); const base = strokeSigns('pca', side);
  if (id === '4') return <StrokeFace g={{ ...base, face: v ? w : null }} />;
  if (id === '2') return <StrokeFace g={{ ...base, gaze: v ? side : null }} />;
  if (id === '3') return <Fields lost={v ? w : null} />;
  if (id === '5' || id === '6') return <Limbs g={{ ...base, arm: id === '5' ? w : null, leg: id === '6' ? w : null, armBad: v * 0.94, legBad: v * 0.94 }} />;
  if (id === '7') return <Limbs g={{ ...base, ataxia: v ? side : null }} />;
  if (id === '8') return <Limbs g={{ ...base, numbBody: v ? w : null }} />;
  return <div className="flex h-24 items-center justify-center rounded-xl bg-muted/50 text-4xl font-bold text-muted-foreground" aria-hidden>{id}</div>;
}
function NihssLab() {
  const [p, setP] = useState(0); const [k, setK] = useState(0); const [ans, setAns] = useState<Record<string, number>>({});
  const pt = TRUTH[p % TRUTH.length]; const it = NIHSS[Math.min(k, NIHSS.length - 1)]; const truth = Object.fromEntries(NIHSS.map((n, j) => [n.id, pt.v[j]])); const done = k >= NIHSS.length; const tv = pt.v[Math.min(k, 12)]; const got = ans[it.id];
  const total = nihssTotal(truth); const sofar = nihssTotal(ans); const reset = (n: number) => { setP(n); setK(0); setAns({}); }; const sum = done ? total : sofar;
  return (
    <Frame id="nihss-lab" title="NIHSS, item by item" sub="Score what you see, not what you think caused it. First answer counts." src={['hd-nihss', 'hd-lvo', 'hd-emdocs']}>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm"><span className="font-medium">{pt.t}</span><span className="text-xs text-muted-foreground">item {Math.min(k + 1, 13)} of 13</span></div>
      <svg viewBox="0 0 340 44" className="h-auto w-full" role="img" aria-label="NIHSS total">
        <title>{`NIHSS total ${sum} of 42`}</title>
        <rect x={10} y={8} width={320} height={14} rx={7} fill="currentColor" opacity={0.1} /><rect x={10} y={8} width={Math.max(0.1, (sum / 42) * 320)} height={14} rx={7} fill={sum >= 10 ? RED : sum >= 6 ? AMBER : GREEN} />
        {[[6, '6: thrombectomy'], [10, '']].map(([n]) => <path key={n} d={`M${10 + (Number(n) / 42) * 320},4 v22`} stroke="currentColor" />)}<text x={10 + (6 / 42) * 320} y={38} fontSize={10} textAnchor="middle" fill="currentColor">6</text><text x={10 + (10 / 42) * 320} y={38} fontSize={10} textAnchor="middle" fill="currentColor">10</text><text x={330} y={38} fontSize={10} textAnchor="end" fill="currentColor">{`total ${sum} of 42`}</text>
      </svg>
      {!done ? (
        <div className="mt-2 grid gap-3 sm:grid-cols-[180px_1fr]">
          <div className="mx-auto w-full max-w-[200px]"><ItemArt id={it.id} v={tv} side={pt.side} /></div>
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground">Item {it.id}</div><div className="font-semibold">{it.l}</div><p className="my-2 rounded-xl border-2 border-dashed p-2.5 text-sm">{FIND[it.id][tv]}</p>
            <div className="flex flex-wrap gap-1.5">{it.o.map(([n, l]) => <Chip key={n} on={got === n} disabled={got !== undefined} tone={got !== undefined ? (n === tv ? 'right' : got === n ? 'wrong' : undefined) : undefined} onClick={() => setAns({ ...ans, [it.id]: n })}><b>{n}</b> {l}</Chip>)}</div>
            {got !== undefined && <div className="mt-3 flex items-center justify-between gap-2 text-sm" aria-live="polite"><span>{got === tv ? 'Right.' : `This one is ${tv}: ${it.o[tv][1]}.`}</span><Button onClick={() => { setAns({ ...ans, [it.id]: tv }); setK(k + 1); }}>{k === 12 ? 'Total' : 'Next item'}</Button></div>}
          </div>
        </div>
      ) : (
        <div className="mt-2 space-y-2"><Verdict tone={total >= 6 ? 'stop' : 'warn'} title={`NIHSS ${total}`}>{total >= 6 ? 'At 6 or more a large clot is worth pulling: the CT angiogram should already be running. ' : 'Under 6 does not mean no large clot. Get the angiogram anyway. '}No scale rules out a blocked large vessel: with a negative score the chance is still 10% or more.{pt.v[8] === 2 && ' A cerebellar stroke can score very low and still kill by swelling: stand the patient up. In a teenager with neck pain, think of a torn vertebral artery.'}</Verdict><p className="text-sm text-muted-foreground">Seven of the 42 points need language, two need attention: right-brain strokes score lower for the same damage.</p></div>
      )}
      <div className="mt-3"><NextBtn onClick={() => reset(p + 1)} /></div>
    </Frame>
  );
}

/* ───────────── 3d. ICH ───────────── */
interface Ich { a: number; b: number; c: number; gcs: number; age: number; infra: boolean; ivh: boolean; sbp: number; thin: Thinner; kg: number; inr: number }
const ICH0: Ich = { a: 5, b: 4, c: 3, gcs: 11, age: 72, infra: false, ivh: true, sbp: 204, thin: 'warfarin', kg: 78, inr: 3.2 };
function IchCare() {
  const [i, setI] = useState<Ich>(ICH0); const set = (p: Partial<Ich>) => setI((v) => ({ ...v, ...p })); const vol = round(abc2(i.a, i.b, i.c), 1); const sc = ichScore({ gcs: i.gcs, age: i.age, infra: i.infra, vol, ivh: i.ivh }); const rv = reversal(i.thin, i.kg, i.inr);
  const size = clamp(i.a / 9, 0.05, 1); const mm = clamp((vol - 20) / 7, 0, 12);
  const bp = i.sbp > 220 ? 'Above 220: go slower, over more than an hour, and not more than about 30% at first.' : i.sbp >= 140 ? 'Lower to 130 to 140 within 30 to 60 minutes. Smooth, no dips below 130.' : 'Already at goal. Keep it from swinging; do not push below 130.';
  return (
    <Frame id="ich-care" title="Bleed in the brain: the first hour" sub="Measure it, score it, then do three things at once: pressure, reversal, neurosurgery." src={['hd-ich26', 'hd-ichscore', 'hd-abc2', 'hd-ncs', 'hd-kcentra', 'hd-patch']}>
      <Presets items={[{ l: 'Warfarin, INR 3.2', v: ICH0 }, { l: 'Apixaban', v: { ...ICH0, thin: 'xa', inr: 1.2, age: 80, sbp: 186 } }, { l: 'Cerebellum', v: { ...ICH0, a: 3.5, b: 3, c: 3, infra: true, ivh: false, thin: 'none', gcs: 13, age: 61 } }, { l: 'Boy, 12, no drugs', v: { ...ICH0, a: 4, b: 3.5, c: 3, age: 12, kg: 41, sbp: 128, thin: 'none', gcs: 12, ivh: false } }]} onPick={setI} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          {i.infra ? (
            <svg viewBox="0 0 240 270" className="mx-auto h-auto w-full max-w-xs" role="img" aria-label="CT slice through the cerebellum with a bleed">
              <title>{'Generated CT slice through the cerebellum with a bleed'}</title>
              <rect width={240} height={270} rx={10} fill="#050608" /><ellipse cx={120} cy={140} rx={100} ry={112} fill="#fff" /><ellipse cx={120} cy={140} rx={94} ry={106} fill="#6f777f" /><path d="M28,120 L104,142 M212,120 L136,142" stroke="#f5f6f7" strokeWidth={9} /><path d="M98,142 Q120,128 142,142 L138,170 Q120,178 102,170Z" fill="#7f878f" stroke="#1a1e22" strokeWidth={3} /><path d="M112,176 h16 l-3,9 h-10Z" fill="#12161a" /><path d="M120,186 V240" stroke="#3b4249" strokeWidth={3} />
              <ellipse cx={156} cy={204} rx={clamp(i.a * 7, 4, 42)} ry={clamp(i.b * 6, 4, 34)} fill="#f3f5f7" /><text x={10} y={20} fontSize={12} fill="#cfd6dc">R</text><text x={230} y={20} fontSize={12} fill="#cfd6dc" textAnchor="end">L</text>
            </svg>
          ) : (
            <HeadCt bleed="iph" side="left" size={size} shift={mm} title={`Generated CT: deep bleed of ${vol} mL on the patient's left`}>
              {i.ivh && <g fill="#eef1f4" opacity={0.9} transform={`translate(${(-mm * 1.15).toFixed(1)} 0)`}><ellipse cx={104} cy={152} rx={4.6} ry={14} transform="rotate(24 104 152)" /><ellipse cx={136} cy={152} rx={4.2} ry={13} transform="rotate(-24 136 152)" /></g>}
              <g stroke="hsl(38 95% 55%)" strokeWidth={1.8}><path d={`M160,${134 - 12 - 24 * size} V${134 + 12 + 24 * size}`} /><path d={`M${160 - 10 - 22 * size},134 H${160 + 10 + 22 * size}`} /></g><g fontSize={12} fontWeight={700} fill="hsl(28 95% 40%)"><text x={164} y={126}>A</text><text x={146} y={148}>B</text></g>
            </HeadCt>
          )}
          <div className="mt-2 text-center text-sm tabular-nums"><b>{i.a} × {i.b} × {i.c} ÷ 2 = {vol} mL</b><div className="text-xs text-muted-foreground">A longest, B across it, C height: slices with blood × slice thickness</div></div>
        </div>
        <div className="min-w-0 space-y-2">
          <Slider label="A, longest" value={i.a} min={1} max={9} step={0.5} unit=" cm" onChange={(a) => set({ a, b: Math.min(i.b, a) })} /><Slider label="B, at right angles" value={i.b} min={0.5} max={i.a} step={0.5} unit=" cm" onChange={(b) => set({ b })} /><Slider label="C, height" value={i.c} min={0.5} max={8} step={0.5} unit=" cm" onChange={(c) => set({ c })} />
          <Slider label="GCS" value={i.gcs} min={3} max={15} onChange={(gcs) => set({ gcs })} /><Slider label="Age" value={i.age} min={2} max={95} unit=" years" onChange={(age) => set({ age })} />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Below the tentorium" on={i.infra} onChange={(infra) => set({ infra })} /><Toggle label="Blood in the ventricles" on={i.ivh} onChange={(ivh) => set({ ivh })} /></div>
        </div>
      </div>
      <div className="mt-3 rounded-xl border p-3">
        <div className="mb-1 text-sm font-semibold">ICH score {sc} of 6: death by 30 days {ICH_DEATH[sc]} in the first study</div>
        <svg viewBox="0 -4 340 96" className="h-auto w-full max-w-md" role="img" aria-label="Death by ICH score">
          <title>{'Death within 30 days by ICH score'}</title>
          {[0, 13, 26, 72, 97, 100].map((v, k) => <g key={k}><rect x={14 + k * 54} y={72 - v * 0.6} width={36} height={Math.max(1, v * 0.6)} fill={k === sc ? RED : 'currentColor'} opacity={k === sc ? 1 : 0.2} /><text x={32 + k * 54} y={86} fontSize={11} textAnchor="middle" fill="currentColor">{k}</text><text x={32 + k * 54} y={68 - v * 0.6} fontSize={10} textAnchor="middle" fill="currentColor">{v}%</text></g>)}
        </svg>
        <p className="text-xs text-muted-foreground">152 adults, 1990s care, many with early limits on treatment. The 2026 guideline: never use a score alone to stop care. Not made for children{i.age < 18 ? ': look for a vessel malformation instead, with a CT or MR angiogram.' : '.'}</p>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Systolic pressure" value={i.sbp} min={100} max={260} onChange={(sbp) => set({ sbp })} /><Slider label="Weight" value={i.kg} min={10} max={140} unit=" kg" onChange={(kg) => set({ kg })} />
        <div className="sm:col-span-2"><div className="mb-1 text-sm font-medium">Blood thinner</div><div className="flex flex-wrap gap-1.5">{([['none', 'None'], ['warfarin', 'Warfarin'], ['xa', 'Apixaban, rivaroxaban'], ['dabigatran', 'Dabigatran'], ['heparin', 'Heparin 5,000 units, now'], ['enoxaparin', 'Enoxaparin 80 mg, 4 h ago'], ['antiplatelet', 'Aspirin, clopidogrel']] as [Thinner, string][]).map(([v, l]) => <Chip key={v} on={i.thin === v} onClick={() => set({ thin: v })}>{l}</Chip>)}</div></div>
        {i.thin === 'warfarin' && <Slider label="INR" value={i.inr} min={1} max={9} step={0.1} onChange={(inr) => set({ inr })} />}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border-l-4 border-rose-500 bg-muted/50 p-3 text-sm"><b>Pressure</b><p>{i.age < 18 ? 'The adult numbers were not tested in children: agree a goal for age with the children’s center.' : bp}</p></div>
        <div className="rounded-xl border-l-4 border-sky-500 bg-muted/50 p-3 text-sm"><b>Reversal within 60 min of arrival</b><p className="font-semibold">{rv.drug}{rv.dose ? `: ${rv.dose}` : ''}</p><p className="text-xs text-muted-foreground">{rv.note}</p></div>
        <div className="rounded-xl border-l-4 border-violet-500 bg-muted/50 p-3 text-sm"><b>Neurosurgery</b><p>{i.infra ? (vol >= 15 || i.gcs < 14 ? 'Call now: a cerebellar bleed of 15 mL or more, or a falling GCS, goes to surgery.' : 'Call now. Under 15 mL and awake: watch hour by hour in intensive care.') : vol >= 30 && vol <= 80 && i.gcs >= 5 && i.gcs <= 14 && i.age < 80 && i.age >= 18 ? 'If this were a lobar bleed near the surface: minimally invasive removal within 24 to 48 hours can improve recovery. Deep bleeds: not shown.' : i.ivh ? 'Blood in the ventricles can block the outflow: drain if the patient gets drowsy.' : 'Call for any bleed; most deep ones are managed without surgery.'}</p></div>
      </div>
    </Frame>
  );
}

/* ───────────── 4a. status clock ───────────── */
const DMAX: Record<Exclude<Rx, 'fix'>, [number, number]> = { im: [12, 0.5], iv: [8, 0.1], in: [14, 0.2], lev: [5400, 60], fos: [2000, 20], val: [3600, 40] };
const FIXES: { id: string; l: string }[] = [{ id: 'sugar', l: 'Dextrose IV' }, { id: 'sodium', l: '3% saline IV' }, { id: 'eclampsia', l: 'Magnesium' }, { id: 'isoniazid', l: 'Pyridoxine (vitamin B6) IV' }];
const AFTER: Record<string, ReactNode> = {
  missed: 'Load the usual drug and find out why the tablets ran out.', fever: <>Febrile status or meningitis? Too drowsy to judge means lumbar puncture and antibiotics first: <Go id="meningitis">Meningitis</Go>.</>,
  sugar: <>Find the reason the sugar fell and recheck every 15 minutes: <Go id="glucose-hormones">Glucose</Go>.</>, sodium: <>Stop the salt when the seizure stops, then correct slowly: <Go id="sodium-gap">Sodium</Go>.</>,
  eclampsia: <>Magnesium is the first drug here, then the pressure, then birth: <Go id="late-pregnancy">Late pregnancy</Go>.</>, isoniazid: <>Dose with poison control. When awake, ask kindly and directly whether it was meant to do harm, and keep the room safe: <Go id="common-overdoses">Common overdoses</Go>.</>,
};
function StatusClock() {
  const [seed, setSeed] = useState(1); const p = useMemo(() => fitPt(seed), [seed]); const c = useClock({ rate: 0.25, max: 56 }); const min = 4 + c.t;
  const [acts, setActs] = useState<FitAct[]>([]); const [rx, setRx] = useState<Exclude<Rx, 'fix'>>('im'); const [mg, setMg] = useState(2); const [log, setLog] = useState<{ t: number; s: string; bad?: boolean }[]>([]); const [seen, setSeen] = useState<string[]>([]); const [rule, setRule] = useState(false);
  const [dMax, dStep] = DMAX[rx]; const dose = clamp(mg, 0, dMax); const stop = fitStops(p, acts); const off = stop !== null && min >= stop; const benz = acts.filter((a) => a.rx !== 'fix' && RX[a.rx].line === 1);
  const given = off && stop !== null ? acts.filter((a) => a.at < stop) : acts; const over = acts.some((a) => a.rx !== 'fix' && doseGrade(a.mg, RX[a.rx].full(p.kg)) === 'over'); const o2 = seen.includes('o2');
  const add = (s: string, bad = false) => setLog((l) => [...l, { t: min, s, bad }]); const reset = (n: number) => { setSeed(n); setActs([]); setLog([]); setSeen([]); setMg(2); setRx('im'); c.reset(); };
  const look = (k: string, s: string) => { if (seen.includes(k)) return; setSeen([...seen, k]); add(s); };
  const give = () => { if (off || dose <= 0) return; if (RX[rx].line === 1 && benz.length >= 2) { add('A third benzodiazepine dose adds breathing trouble, not control. Go to the second drug.', true); return; } const full = RX[rx].full(p.kg); const g = doseGrade(dose, full); setActs([...acts, { rx, mg: dose, at: min }]); add(`${RX[rx].l} ${dose.toLocaleString('en-US')} mg: ${g === 'right' ? 'full dose' : g === 'under' ? `only ${round((dose / full) * 100)}% of the full ${full.toLocaleString('en-US')} mg` : `above the full ${full.toLocaleString('en-US')} mg`}`, g !== 'right'); };
  const fix = (id: string) => { if (off) return; if (id === p.cause) { setActs([...acts, { rx: 'fix', mg: 1, at: min }]); add(`${p.fix}: treats the cause`); } else add(`${FIXES.find((f) => f.id === id)?.l}: nothing in this patient calls for it yet`, true); };
  const v = off ? { hr: Math.round(p.hr * 0.8), sbp: Math.round(p.sbp * 0.88), dbp: Math.round(p.sbp * 0.55), spo2: o2 ? 98 : 94, rr: over ? 9 : 18, tempC: p.temp } : { hr: p.hr + Math.round(Math.min(20, min / 3)), sbp: p.sbp, dbp: Math.round(p.sbp * 0.62), spo2: Math.max(74, Math.round((o2 ? 96 : 90) - Math.max(0, min - 8) * 0.35 - (over ? 6 : 0))), rr: 8, tempC: Math.min(41, p.temp + min / 60) };
  const X = (t: number) => 12 + (t / 60) * 316; const first = given.find((a) => a.rx !== 'fix' && RX[a.rx].line === 1);
  return (
    <Frame id="status-clock" title="Still seizing: run the clock" sub="Minute 4, generalized jerking, no IV yet. One second is a quarter minute. Weigh, dose, look for the cause." src={['hd-aes', 'hd-ramp', 'hd-esett', 'hd-under', 'hd-acepsz']}>
      <div className="rounded-xl border-2 border-dashed p-3 text-sm"><b>{p.age}, {round(p.kg, 1)} kg.</b> {p.story}</div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Monitor v={v} alarm={{ hr: !off, spo2: v.spo2 < 92, rr: v.rr < 10, temp: v.tempC >= 38 }} seed={seed} label="Monitor of the seizing patient" />
          <svg viewBox="0 0 340 76" className="h-auto w-full" role="img" aria-label="Seizure timeline">
            <title>{`Seizure timeline at minute ${Math.floor(min)}`}</title>
            {([[0, 5, GREEN, 'steady'], [5, 20, BLUE, 'benzodiazepine'], [20, 40, AMBER, 'second drug'], [40, 60, RED, 'infusion']] as const).map(([a, b, col, l]) => <g key={l}><rect x={X(a)} y={26} width={X(b) - X(a)} height={18} fill={col} opacity={0.3} />{l !== 'steady' && <text x={(X(a) + X(b)) / 2} y={39} fontSize={10} textAnchor="middle" fill="currentColor">{l}</text>}</g>)}
            {[0, 5, 20, 40, 60].map((t) => <text key={t} x={X(t)} y={57} fontSize={10} textAnchor="middle" fill="currentColor">{t}</text>)}<text x={170} y={72} fontSize={10} textAnchor="middle" fill="currentColor">minutes since the jerking began</text>
            {acts.map((a, k) => <circle key={k} cx={X(a.at)} cy={18} r={4.5} fill={a.rx === 'fix' ? GREEN : VIOLET} stroke="#fff" />)}<path d={`M${X(min)},22 V48`} stroke="currentColor" strokeWidth={2.4} />{off && stop !== null && <text x={clamp(X(stop), 20, 318)} y={10} fontSize={10} textAnchor="middle" fill={GREEN}>stops</text>}
          </svg>
          <div className="flex flex-wrap items-center gap-2"><Stat label="Clock" value={`${Math.floor(min)}:${String(Math.floor((min % 1) * 60)).padStart(2, '0')}`} tone={off ? GREEN : min >= 20 ? RED : undefined} /><PlayBar c={c} label="Start" /><Button variant="outline" onClick={() => c.setT(Math.min(56, c.t + 2))}>+2 min</Button></div>
        </div>
        <div className="min-w-0 space-y-3">
          <div><div className="mb-1 text-sm font-medium">Look</div><div className="flex flex-wrap gap-1.5"><Chip on={o2} onClick={() => look('o2', 'On the side, oxygen on, suction ready')}>Side, oxygen, suction</Chip><Chip on={seen.includes('glu')} onClick={() => look('glu', `Glucose ${p.glucose} mg/dL`)}>Fingerstick glucose</Chip><Chip on={seen.includes('na')} onClick={() => look('na', `Blood gas: sodium ${p.sodium} mmol/L`)}>Blood gas with sodium</Chip><Chip on={seen.includes('hx')} onClick={() => look('hx', p.clue)}>Ask again: pregnancy, drugs, pills</Chip></div></div>
          <div><div className="mb-1 text-sm font-medium">Drug</div><div className="flex flex-wrap gap-1.5">{(Object.keys(RX) as Exclude<Rx, 'fix'>[]).map((k) => <Chip key={k} on={rx === k} onClick={() => { setRx(k); setMg(round(DMAX[k][0] * 0.2, 1)); }}>{RX[k].l}</Chip>)}</div></div>
          <Slider label={`Dose of ${RX[rx].l}`} value={round(dose, 1)} min={0} max={dMax} step={dStep} unit=" mg" onChange={setMg} />
          <div className="flex flex-wrap gap-2"><Button onClick={give} disabled={off}>Give it</Button><Button variant="outline" onClick={() => setRule(!rule)}>{rule ? 'Hide the rule' : 'Show the dose rule'}</Button></div>
          {rule && <p className="rounded-xl bg-muted/60 p-2.5 text-sm">{RX[rx].rule}. At {round(p.kg, 1)} kg: <b>{RX[rx].full(p.kg).toLocaleString('en-US')} mg</b>.</p>}
          <div><div className="mb-1 text-sm font-medium">Treat a cause</div><div className="flex flex-wrap gap-1.5">{FIXES.map((f) => <Chip key={f.id} on={acts.some((a) => a.rx === 'fix') && f.id === p.cause} onClick={() => fix(f.id)}>{f.l}</Chip>)}</div></div>
        </div>
      </div>
      {log.length > 0 && <ol className="mt-3 space-y-1 text-sm" aria-live="polite">{log.map((l, k) => <li key={k} className={cn('flex gap-2 rounded-lg px-2 py-1', l.bad ? 'bg-amber-500/15' : 'bg-muted/50')}><span className="w-10 shrink-0 tabular-nums text-muted-foreground">{Math.floor(l.t)} min</span><span>{l.s}</span></li>)}</ol>}
      <div className="mt-3">
        {off && stop !== null ? <Verdict tone="ok" title={`The jerking stops at minute ${Math.round(stop)}`}><Bullets items={[first ? `First benzodiazepine at minute ${Math.floor(first.at)}. Every minute of delay makes the next drug work less well.` : 'Stopped by treating the cause.', acts.some((a) => a.rx !== 'fix' && doseGrade(a.mg, RX[a.rx].full(p.kg)) === 'under') ? 'One dose was too small. In studies about three in four first doses are.' : 'Doses were full.', 'Not waking within the hour? Think of a seizure without jerking and get an EEG.']} /><p className="mt-2">{AFTER[p.cause]}</p></Verdict>
          : min >= 40 ? <Verdict tone="stop" title="Refractory: a benzodiazepine and a second drug have failed">Airway team and intensive care now: a continuous infusion under EEG. See the Intubation and Sedation pages. Check the cause again: sugar, sodium, pregnancy, isoniazid, bleeding, infection.</Verdict>
          : min >= 20 ? <Verdict tone="warn" title="Past 20 minutes: second drug now">Levetiracetam, fosphenytoin and valproate stop it equally often, just under half the time. Pick the one that is fastest to get and safest here. No valproate in pregnancy, liver or mitochondrial disease.</Verdict>
          : min >= 5 ? <Verdict tone="stop" title="Five minutes: this is status epilepticus">It will probably not stop by itself. Give a full benzodiazepine dose. No line? Into the thigh or nose, do not hunt for a vein.</Verdict> : <Verdict tone="info" title="Most seizures end before 5 minutes">Use the time: side, oxygen, glucose, weight, and draw up the dose.</Verdict>}
      </div>
      <div className="mt-3"><NextBtn onClick={() => reset(seed + 1)} /></div>
      <p className="mt-2 text-xs text-muted-foreground">A teaching model: drug delays follow RAMPART (IM faster to give, IV faster to act). It does not predict a real patient.</p>
    </Frame>
  );
}

/* ───────────── 4b. febrile ───────────── */
const FB0: FebIn = { months: 16, minutes: 3, focal: false, repeat: false, mening: false, ill: false, vax: true, abx: false, family: false, feverHours: 6, temp: 39.4 };
function FebrileSeizure() {
  const [i, setI] = useState<FebIn>(FB0); const set = (p: Partial<FebIn>) => setI((v) => ({ ...v, ...p })); const f = febrile(i); const rec = [13, 23, 32, 62, 76]; const X = (m: number) => 16 + (m / 84) * 308;
  return (
    <Frame id="febrile-seizure" title="Seizure with fever" sub="Set the child. Read simple or complex, needle or not, and what to tell the parents." src={['hd-aap', 'hd-afpfeb', 'hd-berg']}>
      <Presets items={[{ l: 'Typical, 16 months', v: FB0 }, { l: '20 min, one arm', v: { ...FB0, minutes: 20, focal: true, months: 22 } }, { l: '8 months, no vaccines', v: { ...FB0, months: 8, vax: false } }, { l: 'Still drowsy, stiff neck', v: { ...FB0, months: 11, mening: true, ill: true } }]} onPick={setI} />
      <svg viewBox="0 0 340 62" className="h-auto w-full" role="img" aria-label="Age window"><title>{`Age window with the child at ${i.months} months`}</title><rect x={X(0)} y={18} width={308} height={16} fill="currentColor" opacity={0.1} /><rect x={X(6)} y={18} width={X(60) - X(6)} height={16} fill={GREEN} opacity={0.45} /><text x={X(33)} y={30} fontSize={10} textAnchor="middle" fill="currentColor">febrile seizure age: 6 to 60 months</text><path d={`M${X(i.months)},38 l-6,12 h12Z`} fill={RED} />{[0, 6, 60, 84].map((m) => <text key={m} x={X(m)} y={12} fontSize={10} textAnchor="middle" fill="currentColor">{m}</text>)}<text x={clamp(X(i.months), 36, 300)} y={61} fontSize={10} textAnchor="middle" fill="currentColor">{i.months} months</text></svg>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <Slider label="Age" value={i.months} min={1} max={84} unit=" months" onChange={(months) => set({ months })} /><Slider label="Seizure lasted" value={i.minutes} min={1} max={45} unit=" minutes" onChange={(minutes) => set({ minutes })} />
        <Slider label="Fever before the seizure" value={i.feverHours} min={0} max={48} step={0.5} unit=" hours" onChange={(feverHours) => set({ feverHours })} /><Slider label="Temperature" value={i.temp} min={38} max={41.5} step={0.1} unit=" °C" onChange={(temp) => set({ temp })} hint={`${round(i.temp * 1.8 + 32, 1)} °F`} />
        <Toggle label="One side or one limb, or weak after" on={i.focal} onChange={(focal) => set({ focal })} /><Toggle label="More than one in 24 hours" on={i.repeat} onChange={(repeat) => set({ repeat })} />
        <Toggle label="Stiff neck, bulging fontanelle or purple rash" on={i.mening} onChange={(mening) => set({ mening })} /><Toggle label="Not back to normal after an hour, or looks ill" on={i.ill} onChange={(ill) => set({ ill })} />
        <Toggle label="Hib and pneumococcal vaccines up to date" on={i.vax} onChange={(vax) => set({ vax })} /><Toggle label="Already on antibiotics" on={i.abx} onChange={(abx) => set({ abx })} /><Toggle label="Parent or sibling had febrile seizures" on={i.family} onChange={(family) => set({ family })} />
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Verdict tone={f.type === 'simple' ? 'ok' : f.type === 'complex' ? 'warn' : 'stop'} title={f.type === 'simple' ? 'Simple febrile seizure' : f.type === 'complex' ? 'Complex febrile seizure' : 'Outside the age window: not a febrile seizure'}>{f.type === 'simple' ? 'Under 15 minutes, whole body, once in 24 hours. No blood tests, EEG or scan for the seizure. Look for the source of the fever.' : f.type === 'complex' ? `Because: ${f.reasons.join('; ')}. Look harder for meningitis. A scan only if the exam is abnormal.` : i.months < 6 ? 'Under 6 months a seizure with fever is an infection of the brain until ruled out.' : 'Over 5 years think of epilepsy, encephalitis and drugs.'}</Verdict>
        <Verdict tone={f.lp === 'yes' ? 'stop' : f.lp === 'option' ? 'warn' : 'ok'} title={f.lp === 'yes' ? 'Lumbar puncture: yes' : f.lp === 'option' ? 'Lumbar puncture: an option' : 'Lumbar puncture: no'}>{f.lp === 'yes' ? 'Antibiotics first if there is any delay.' : f.lp === 'option' ? 'Age 6 to 12 months with vaccines missing or unknown, or antibiotics on board that can hide meningitis. Decide with the parents and a second look.' : 'Awake, playing, soft neck, vaccinated.'}</Verdict>
      </div>
      {f.status && <div className="mt-2"><Verdict tone="stop" title="It lasted 5 minutes or more">Should have had a benzodiazepine: a nasal or rectal rescue dose goes home with this family.</Verdict></div>}
      {f.type !== 'outside' && (
        <div className="mt-3 rounded-xl border p-3">
          <div className="text-sm font-semibold">Another febrile seizure: about {f.recur}% with {f.factors} of 4 factors</div>
          <svg viewBox="0 0 340 122" className="h-auto w-full max-w-md" role="img" aria-label="Recurrence by number of risk factors"><title>{'Recurrence of febrile seizures by number of risk factors'}</title>{rec.map((v, k) => <g key={k}><rect x={24 + k * 62} y={98 - v} width={42} height={v} rx={3} fill={k === f.factors ? VIOLET : 'currentColor'} opacity={k === f.factors ? 1 : 0.18} /><text x={45 + k * 62} y={94 - v} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{v}%</text><text x={45 + k * 62} y={112} fontSize={11} textAnchor="middle" fill="currentColor">{k}</text></g>)}<text x={170} y={121} fontSize={9} textAnchor="middle" fill="currentColor">factors</text></svg>
          <p className="text-xs text-muted-foreground">Factors: under 18 months, a close relative with febrile seizures, fever under 1 hour before, temperature under 40 °C. Later epilepsy: {f.type === 'complex' ? '6 to 8% after a complex' : '2.4% after a simple'} seizure. Fever medicine makes the child comfortable; it does not prevent the next one.</p>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 4c. first fit ───────────── */
type Ans = 'yes' | 'no' | 'either';
const FT: { id: string; l: string }[] = [{ id: 'glu', l: 'Glucose, sodium' }, { id: 'hcg', l: 'Pregnancy test' }, { id: 'ecg', l: 'ECG' }, { id: 'img', l: 'Head CT now' }, { id: 'lp', l: 'Lumbar puncture' }, { id: 'eeg', l: 'EEG' }, { id: 'asm', l: 'Start a daily drug now' }, { id: 'adm', l: 'Admit' }];
const FF: { t: string; dx: string; a: Record<string, [Ans, string]> }[] = [
  { t: 'A 27-year-old woman. First generalized seizure, 2 minutes, seen by a friend. Now fully herself, exam normal, no drugs.', dx: 'First unprovoked seizure', a: { glu: ['yes', 'Cheap, and the two results most likely to change care.'], hcg: ['yes', 'Changes the cause (eclampsia), the scan and every later drug.'], ecg: ['yes', 'Finds the long QT or heart block that passed for a seizure.'], img: ['either', 'Imaging is abnormal in about 10% of adults. CT now or an early MRI are both accepted when back to normal.'], lp: ['no', 'No fever, normal immunity.'], eeg: ['yes', 'As an outpatient. Epileptic discharges in about 23%, and they predict another.'], asm: ['no', 'ACEP: need not start in the ED without brain disease or injury.'], adm: ['no', 'ACEP: need not admit once back to baseline.'] } },
  { t: 'An 8-year-old boy. Woke at 5 am with one side of the face twitching, drooling, could not speak, then shook all over for a minute. Now plays, exam normal.', dx: 'First seizure in a child, likely self-limited epilepsy of childhood', a: { glu: ['either', 'By the story in children: vomiting, diarrhea, slow to wake.'], hcg: ['no', 'Not here.'], ecg: ['either', 'Yes if the story could be a faint.'], img: ['no', 'Normal exam and back to baseline: MRI later if the EEG or story points to one spot.'], lp: ['no', 'No fever, alert.'], eeg: ['yes', 'Recommended after a first unprovoked seizure in a child: it names the syndrome.'], asm: ['no', 'After one seizure most children need none.'], adm: ['no', 'Home with a rescue plan.'] } },
  { t: 'A 41-year-old man with HIV, off treatment. Headache for a week, 38.3 °C (100.9 °F), first seizure, still slow.', dx: 'Seizure from a brain infection or mass', a: { glu: ['yes', 'Always.'], hcg: ['no', 'Not here.'], ecg: ['either', 'Reasonable before drugs that slow conduction.'], img: ['yes', 'Before the needle: toxoplasmosis and lymphoma are common causes.'], lp: ['yes', 'After the CT, with cryptococcal antigen and opening pressure.'], eeg: ['yes', 'Soon: still slow may mean still seizing.'], asm: ['either', 'Yes if a lesion is found or it recurs.'], adm: ['yes', 'Not at baseline, with a dangerous cause.'] } },
  { t: 'A 19-year-old man. Dropped during a sprint, a few jerks for 10 seconds, awake and clear within a minute. An uncle drowned young.', dx: 'Heart rhythm, not epilepsy', a: { glu: ['either', 'Harmless, unlikely to help.'], hcg: ['no', 'Not here.'], ecg: ['yes', 'The test that matters: long QT, thick heart muscle, pre-excitation.'], img: ['no', 'No head injury, no deficit.'], lp: ['no', 'No.'], eeg: ['no', 'Brief jerks are part of a faint. An EEG here misleads.'], asm: ['no', 'Wrong organ.'], adm: ['yes', 'Collapse in exertion with a family history needs a monitor.'] } },
  { t: 'A 76-year-old woman on apixaban. Fell last week. Shook on the right side for 3 minutes, right hand still clumsy.', dx: 'Seizure from a subdural bleed until shown otherwise', a: { glu: ['yes', 'Always.'], hcg: ['no', 'Not here.'], ecg: ['yes', 'Age and the fall.'], img: ['yes', 'Now: thinner, head injury, focal seizure and deficit.'], lp: ['no', 'On an anticoagulant, with a likely mass: no.'], eeg: ['either', 'If she does not clear.'], asm: ['either', 'With a bleed on CT, treat after a seizure.'], adm: ['yes', 'Deficit and likely bleed.'] } },
  { t: 'A 6-month-old girl. For a week, runs of sudden bends of the neck and arms, twenty in a row, on waking. Smiles less than before.', dx: 'Infantile epileptic spasms', a: { glu: ['either', 'Part of the later work-up.'], hcg: ['no', 'Not here.'], ecg: ['no', 'Not the question.'], img: ['either', 'MRI, not CT, within days, with neurology.'], lp: ['no', 'No fever; only if neurology asks.'], eeg: ['yes', 'Awake and asleep, today or tomorrow. Do not wait for the clinic.'], asm: ['either', 'High-dose hormone, with or without vigabatrin, starts as soon as the EEG is done.'], adm: ['yes', 'Same-day neurology: weeks of delay cost development.'] } },
];
function FirstFit() {
  const [n, setN] = useState(0); const [sel, setSel] = useState<string[]>([]); const [show, setShow] = useState(false); const p = FF[n % FF.length];
  const ok = (id: string) => p.a[id][0] === 'either' || (p.a[id][0] === 'yes') === sel.includes(id); const score = FT.filter((t) => ok(t.id)).length;
  return (
    <Frame id="first-fit" title="After a first seizure: what to order" sub="Tick what you would do, then check each choice against the evidence." src={['hd-acepsz', 'hd-acep14', 'hd-aanfirst', 'hd-aan15', 'hd-hirtz', 'hd-spasms']}>
      <div className="rounded-xl border-2 border-dashed p-3 text-sm font-medium" aria-live="polite">{p.t}</div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {FT.map((t) => { const on = sel.includes(t.id); const [a, why] = p.a[t.id]; return (
          <button key={t.id} type="button" aria-pressed={on} disabled={show} onClick={() => setSel(on ? sel.filter((x) => x !== t.id) : [...sel, t.id])} className={cn('rounded-xl border p-2.5 text-left text-sm transition', on ? 'border-primary bg-primary/10' : !show && 'hover:bg-muted', show && (ok(t.id) ? 'ring-2 ring-emerald-500' : 'ring-2 ring-rose-500'))}>
            <span className="flex items-baseline justify-between gap-2 font-semibold"><span>{on ? '☑' : '☐'} {t.l}</span>{show && <span className="text-xs">{a === 'yes' ? 'yes' : a === 'no' ? 'no' : 'either way'}</span>}</span>{show && <span className="mt-0.5 block text-xs text-muted-foreground">{why}</span>}
          </button>); })}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">{!show && <Button onClick={() => setShow(true)}>Check</Button>}<NextBtn onClick={() => { setN(n + 1); setSel([]); setShow(false); }} /></div>
      {show && <div className="fade-in mt-3"><Verdict tone={score >= 7 ? 'ok' : 'warn'} title={`${p.dx}: ${score} of 8 choices fit`}>Before any discharge: no driving, no bath or swim alone, no heights, a rescue plan, and a neurology date.</Verdict></div>}
    </Frame>
  );
}

export const TOOLS_HD: Record<string, () => ReactElement> = {
  'thunderclap-path': () => <ThunderclapPath />,
  'headache-desk': () => <HeadacheDesk />,
  'migraine-doses': () => <MigraineDoses />,
  'hints-exam': () => <HintsExam />,
  'dix-hallpike': () => <DixHallpike />,
  'dizzy-timing': () => <DizzyTiming />,
  'stroke-side': () => <StrokeSide />,
  'lytic-window': () => <LyticWindow />,
  'nihss-lab': () => <NihssLab />,
  'ich-care': () => <IchCare />,
  'status-clock': () => <StatusClock />,
  'febrile-seizure': () => <FebrileSeizure />,
  'first-fit': () => <FirstFit />,
};
