/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Monitor } from '@/components/ed/Monitor';
import { Echo, EchoLine, Enhance, Sector } from '@/components/ed/Ultrasound';
import { BodyMap } from '@/components/skin/BodyMap';
import { pathOf } from '@/lib/plot';
import { rng } from '@/lib/skin';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  AST_LIMIT, BP_DRUG, OBB, ORDERS, PLACE_PASS, SALVAGE, SCANS, SCROT, THEATER_MIN, WIDTH_BINS, bpAt, ceftriaxone, cephalexin, clamp, cordFlow, doseCheck, hcgTrend, hydro, makeNeo, makeOb, makeScan, makeScrot, makeTwist, mgRate, mgVolume, nextDose, obLoss, postTest, pphAct, preeclampsia, round, salvage, scaleTo, minFall, minRise, severeBp, shockStart, shockStep, shockVitals, shockWait, stoneBand, stonePlan, stoneScore, theaterReady, twist, twistBand, utiBase, utiLr, widthBin,
  type BpDrug, type Dose, type DoseIssue, type NeoAct, type ObCase, type ObDx, type Order, type Place, type PreeDx, type PreeIn, type ScanCase, type ScanDx, type ScrotCase, type ScrotDx, type ShockState, type StoneIn, type StonePlan, type StoneScoreIn, type Trend, type TwistIn,
} from '@/lib/clinical/gu';

const RED = 'hsl(350 72% 50%)', GREEN = 'hsl(150 60% 38%)', AMBER = 'hsl(38 92% 46%)', BLUE = 'hsl(212 75% 52%)', VIOLET = 'hsl(275 55% 56%)';
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
const Note = ({ children }: { children: ReactNode }) => <p className="mt-3 text-xs text-muted-foreground">{children}</p>;
const Two = ({ children }: { children: ReactNode }) => <div className="grid gap-4 md:grid-cols-2 [&>*]:min-w-0">{children}</div>;
function Chip({ on, onClick, children, disabled, tone }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong' }) {
  return <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
}
function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs"><span className="text-muted-foreground">Try:</span>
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
const NextBtn = ({ onClick, children = 'Next patient' }: { onClick: () => void; children?: ReactNode }) => <Button onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;
function Rows({ rows }: { rows: [string, ReactNode, boolean?][] }) {
  return <dl className="space-y-1 text-sm">{rows.map(([k, v, hot]) => <div key={k} className="flex gap-2"><dt className="w-24 shrink-0 text-muted-foreground">{k}</dt><dd className={cn('min-w-0', hot && 'font-semibold text-rose-600 dark:text-rose-400')}>{v}</dd></div>)}</dl>;
}

/* ───────────── 1a. the stone's journey ───────────── */
const PLACE: Record<Place, { l: string; i: number; marks: Record<string, number>; pain: string }> = {
  upper: { l: 'Upper', i: 2, marks: { lowerBack: 1, abdomen: 0.3 }, pain: 'Flank and back, in waves.' },
  mid: { l: 'Middle', i: 4, marks: { lowerBack: 0.6, abdomen: 0.9 }, pain: 'Flank and front of the belly. On the right it can look like appendicitis.' },
  lower: { l: 'Lower', i: 6, marks: { lowerBack: 0.4, abdomen: 0.6, groin: 0.9 }, pain: 'Runs to the groin, testicle or labia.' },
  uvj: { l: 'Bladder junction', i: 8, marks: { abdomen: 0.4, groin: 1 }, pain: 'Groin pain with urgency and frequency, like a bladder infection.' },
};
const URETER: [number, number][] = [[112, 78], [125, 97], [131, 122], [133, 147], [134, 172], [138, 197], [146, 217], [158, 232], [168, 240]];
const poly = (p: [number, number][]) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
function Tract({ s }: { s: StoneIn }) {
  const h = hydro(s.mm, s.place), i = PLACE[s.place].i, [x, y] = URETER[i]; const r = clamp(s.mm * 0.75, 2, 9); const urine = s.fever ? 'hsl(62 60% 55%)' : 'hsl(46 90% 62%)';
  return (
    <svg viewBox="0 0 340 292" className="h-auto w-full" role="img" aria-label="Kidneys, ureters and bladder with a stone">
      <title>{`Stone ${s.mm} mm in the ${PLACE[s.place].l.toLowerCase()} ureter`}</title>
      <path d="M88,28 C116,26 122,52 114,68 C110,76 110,86 114,94 C120,112 104,124 88,122 C62,120 52,98 52,74 C52,48 64,30 88,28Z" fill="hsl(8 45% 52%)" fillOpacity={0.85} stroke="hsl(8 45% 34%)" />
      {[[84, 48, -0.5], [72, 74, 0], [84, 101, 0.5]].map(([cx, cy]) => <ellipse key={cy} cx={cx} cy={cy} rx={4 + h * 3} ry={4 + h * 2.6} fill={urine} />)}
      <path d={`M${84},48 L100,72 L72,74 L100,78 L84,101`} fill="none" stroke={urine} strokeWidth={3 + h * 2.4} strokeLinejoin="round" />
      <ellipse cx={104} cy={76} rx={6 + h * 2.6} ry={7 + h * 3.4} fill={urine} />
      <path d={poly(URETER)} fill="none" stroke="hsl(12 40% 48%)" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
      <path d={poly(URETER.slice(0, i + 1))} fill="none" stroke="hsl(12 40% 48%)" strokeWidth={9 + h * 3} strokeLinecap="round" strokeLinejoin="round" />
      <path d={poly(URETER.slice(0, i + 1))} fill="none" stroke={urine} strokeWidth={4 + h * 3} strokeLinecap="round" strokeLinejoin="round" />
      <path d={poly(URETER.slice(i))} fill="none" stroke={urine} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <g opacity={s.single ? 0.35 : 1}>
        <path d="M254,28 C226,26 220,52 228,68 C232,76 232,86 228,94 C222,112 238,124 254,122 C280,120 290,98 290,74 C290,48 278,30 254,28Z" fill={s.single ? 'none' : 'hsl(8 45% 52%)'} fillOpacity={0.85} stroke="hsl(8 45% 34%)" strokeDasharray={s.single ? '5 4' : undefined} />
        <path d="M230,78 C214,100 210,140 208,176 C206,206 204,226 194,240" fill="none" stroke="hsl(12 40% 48%)" strokeWidth={6} strokeDasharray={s.single ? '5 4' : undefined} />
      </g>
      <path d="M150,246 C152,230 214,230 214,246 C216,274 198,284 182,284 C166,284 148,274 150,246Z" fill={urine} fillOpacity={0.75} stroke="hsl(12 40% 48%)" strokeWidth={4} />
      <path d={`M${x - r},${y} l${r * 0.5},${-r * 0.9} l${r * 0.9},${r * 0.1} l${r * 0.6},${r * 0.9} l${-r * 0.5},${r * 0.8} l${-r},${r * 0.1}Z`} fill="hsl(30 25% 30%)" stroke="#fff" strokeWidth={1} />
      <g fontSize={11} fill="currentColor">
        <text x={6} y={126}>upper</text><text x={6} y={176}>middle</text><text x={6} y={221}>lower</text><text x={6} y={246}>bladder junction</text>
        <text x={226} y={262}>bladder</text>{s.single && <text x={336} y={142} textAnchor="end" fontWeight={700} fill={RED}>no second kidney</text>}
      </g>
      <path d={`M${s.place === 'upper' ? 42 : s.place === 'mid' ? 46 : s.place === 'lower' ? 36 : 90},${s.place === 'upper' ? 122 : s.place === 'mid' ? 172 : s.place === 'lower' ? 217 : 241} H${x - r - 4}`} stroke={RED} strokeWidth={1.6} strokeDasharray="3 3" />
      {s.fever && <text x={8} y={20} fontSize={12} fontWeight={700} fill={RED}>infected urine under pressure</text>}
    </svg>
  );
}
function KidneyScan({ h }: { h: number }) {
  return (
    <Sector title={`Generated kidney scan, widening grade ${h} of 3`} depthCm={12} background="mid" overlay={<text x={16} y={20} fontSize={11} fontWeight={700} fill="#ffd166">{['no widening', 'mild widening', 'moderate widening', 'marked widening'][h]}</text>}>
      <Echo level="dark" edge="bright" d="M52,122 C54,76 110,58 160,64 C216,70 246,96 246,128 C246,160 206,184 152,182 C98,180 52,164 52,122Z" />
      <Echo level="bright" o={0.75} d="M92,122 C98,96 130,92 158,96 C190,100 208,112 208,126 C208,144 180,154 150,152 C118,150 92,144 92,122Z" />
      {h > 0 && <g><Echo level="anechoic" d={`M${150 - 14 - h * 9},124 C${150 - 10 - h * 8},${116 - h * 7} ${150 + 10 + h * 8},${116 - h * 7} ${150 + 14 + h * 10},124 C${150 + 10 + h * 8},${132 + h * 7} ${150 - 10 - h * 8},${132 + h * 7} ${150 - 14 - h * 9},124Z`} />
        {[[104, 112], [120, 142], [186, 106], [192, 140]].map(([cx, cy]) => <g key={`${cx}`}><path d={`M150,124 L${cx},${cy}`} stroke="#050607" strokeWidth={2 + h * 4} /><circle cx={cx} cy={cy} r={2 + h * 4.6} fill="#050607" /></g>)}
        <Enhance x={150} y={150} w={40 + h * 14} /></g>}
      <EchoLine d="M36,190 C100,206 190,206 262,190" w={1.5} o={0.5} />
    </Sector>
  );
}
const PLAN: Record<StonePlan, { tone: 'ok' | 'warn' | 'stop' | 'info'; t: string; b: string }> = {
  drain: { tone: 'stop', t: 'Drain tonight', b: 'Infection behind a stone: cultures, antibiotics, and a stent or nephrostomy now. Size no longer matters. Deaths were 19.2% without drainage and 8.8% with it.' },
  urology: { tone: 'stop', t: 'Urology today', b: 'One kidney, or pain and vomiting that do not stop: admit, and decompress early.' },
  preg: { tone: 'warn', t: 'Pregnant: ultrasound, no CT', b: 'With controlled symptoms watch and wait is first line. Plan with obstetrics. Acetaminophen for pain; no ketorolac from 30 weeks.' },
  big: { tone: 'warn', t: 'Over 10 mm: urology visit within days', b: 'It will hardly pass. Pain control, return signs, and a planned procedure.' },
  met: { tone: 'ok', t: 'Home, and offer an alpha blocker', b: '5 to 10 mm in the lower ureter is the group that may gain: tamsulosin 0.4 mg daily for up to 4 weeks (adult, off label). Strainer, urology visit, repeat image.' },
  watch: { tone: 'ok', t: 'Home with pain control', b: 'Anti-inflammatory, strainer, urology visit. Out within 4 to 6 weeks, or it needs a procedure. Back at once with fever, no urine, or pain that does not settle.' },
};
const ST0: StoneIn = { mm: 4, place: 'lower', fever: false, single: false, pain: false, preg: false, child: false };
function StoneJourney() {
  const [s, setS] = useState<StoneIn>(ST0); const set = (p: Partial<StoneIn>) => setS((v) => ({ ...v, ...p }));
  const b = widthBin(s.mm), pl = PLACE_PASS[s.place], h = hydro(s.mm, s.place), plan = PLAN[stonePlan(s)];
  return (
    <Frame id="stone-journey" title="A stone on its way down" sub="Set width, place and patient. See where it hurts, what the probe shows and what to do." src={['gu-width', 'gu-aua16', 'gu-drain', 'gu-tams']}>
      <Presets items={[{ l: '3 mm at the bladder', v: { ...ST0, mm: 3, place: 'uvj' as Place } }, { l: '6 mm, lower', v: { ...ST0, mm: 6 } }, { l: '5 mm + chills', v: { ...ST0, mm: 5, place: 'upper' as Place, fever: true } }, { l: 'Child, 4 mm', v: { ...ST0, child: true } }, { l: 'One kidney', v: { ...ST0, single: true } }]} onPick={setS} />
      <Two>
        <div><Tract s={s} /><KidneyScan h={h} /></div>
        <div className="space-y-3">
          <Slider label="Stone width on CT" value={s.mm} min={1} max={14} step={0.5} unit=" mm" onChange={(mm) => set({ mm })} />
          <Segmented label="Where is it?" value={s.place} options={(Object.keys(PLACE) as Place[]).map((v) => ({ v, l: v === 'uvj' ? 'Junction' : PLACE[v].l }))} onChange={(place) => set({ place })} />
          <div>
            <div className="mb-1 text-sm font-medium">Passed within 20 weeks, by width</div>
            <div className="space-y-1">{WIDTH_BINS.map((w, i) => (
              <div key={w.l} className={cn('flex items-center gap-2 text-xs', i === b ? 'font-bold' : 'opacity-60')}><span className="w-16 shrink-0 tabular-nums">{w.l} mm</span><span className="h-3 rounded" style={{ width: `${w.p * 0.6}%`, background: w.p > 70 ? GREEN : w.p > 40 ? AMBER : RED }} /><span className="tabular-nums">{w.p}%{i === b ? ' ← this stone' : ''}</span></div>))}</div>
            <p className="mt-1 text-xs text-muted-foreground">By place alone: {pl.wk4}% out at about 4 weeks, {pl.wk20}% at 20 weeks. Upper stones: about 80% at 4 mm, 10% at 6 mm.</p>
          </div>
          <div className="flex items-start gap-3"><BodyMap age={s.child ? 'child' : 'adult'} marks={PLACE[s.place].marks} title="Where it hurts" className="w-32 shrink-0" /><p className="text-sm"><b>Pain:</b> {PLACE[s.place].pain}</p></div>
        </div>
      </Two>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Toggle label="Fever, chills or white cells in the urine" on={s.fever} onChange={(fever) => set({ fever })} />
        <Toggle label="Only one working kidney" on={s.single} onChange={(single) => set({ single })} />
        <Toggle label="Pain or vomiting will not stop" on={s.pain} onChange={(pain) => set({ pain })} />
        <Toggle label="Pregnant" on={s.preg} onChange={(preg) => set({ preg, child: preg ? false : s.child })} />
        <Toggle label="Child" on={s.child} onChange={(child) => set({ child, preg: child ? false : s.preg })} />
      </div>
      <div className="mt-3"><Verdict tone={plan.tone} title={plan.t}>{plan.b}{s.child && ' Child: ultrasound first, ibuprofen 10 mg/kg for pain, and pediatric urology decides on an alpha blocker.'}</Verdict></div>
      <Note>Drawing not to scale. Widening grows with width here to teach; a small stone can block fully and a dry patient may show none. First colic over 60: look at the aorta (<Go id="aortic">aortic aneurysm</Go>).</Note>
    </Frame>
  );
}

/* ───────────── 1b. STONE ───────────── */
const SS0: StoneScoreIn = { male: true, time: 'lt6', nonBlack: true, nausea: 'nausea', blood: true };
function StoneScore() {
  const [s, setS] = useState(SS0); const [out, setOut] = useState(false); const [old, setOld] = useState(false); const set = (p: Partial<StoneScoreIn>) => setS((v) => ({ ...v, ...p }));
  const n = stoneScore(s), b = stoneBand(n); const X = (v: number) => 16 + (v / 13) * 308;
  const parts: [string, number, number][] = [['Sex', s.male ? 2 : 0, 2], ['Timing', s.time === 'lt6' ? 3 : s.time === '6to24' ? 1 : 0, 3], ['Origin', s.nonBlack ? 3 : 0, 3], ['Nausea', s.nausea === 'vomit' ? 2 : s.nausea === 'nausea' ? 1 : 0, 2], ['Blood', s.blood ? 3 : 0, 3]];
  return (
    <Frame id="stone-score" title="STONE score, then ultrasound" sub="Adults with flank pain, no fever. How likely is a stone, and what picture comes first?" src={['gu-stone', 'gu-stoneval', 'gu-usct', 'gu-imaging']}>
      <Presets items={[{ l: 'Man, 2 h, vomiting', v: { ...SS0, nausea: 'vomit' as const } }, { l: 'Woman, 30 h, no blood', v: { male: false, time: 'gt24' as const, nonBlack: true, nausea: 'none' as const, blood: false } }, { l: 'Woman, 10 h, blood', v: { male: false, time: '6to24' as const, nonBlack: true, nausea: 'nausea' as const, blood: true } }]} onPick={setS} />
      <svg viewBox="0 0 340 92" className="h-auto w-full" role="img" aria-label={`STONE score ${n} of 13`}>
        <title>{`STONE score ${n} of 13`}</title>
        {([[0, 5.5, GREEN, 'low'], [5.5, 9.5, AMBER, 'moderate'], [9.5, 13, RED, 'high']] as const).map(([a, z, c, l]) => <g key={l}><rect x={X(a)} y={40} width={X(z) - X(a)} height={16} fill={c} opacity={0.35} /><text x={(X(a) + X(z)) / 2} y={52} fontSize={11} textAnchor="middle" fill="currentColor">{l}</text></g>)}
        <path d={`M${X(n)},38 l-7,-11 h14Z`} fill="currentColor" /><text x={clamp(X(n), 20, 320)} y={22} fontSize={16} fontWeight={800} textAnchor="middle" fill="currentColor">{n}</text>
        {parts.map(([l, v, m], i) => <g key={l}>{Array.from({ length: m }, (_, k) => <circle key={k} cx={22 + i * 63 + k * 11} cy={70} r={4} fill={k < v ? BLUE : 'none'} stroke={BLUE} />)}<text x={16 + i * 63} y={87} fontSize={10} fill="currentColor">{l} {v}</text></g>)}
      </svg>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <Segmented label="Sex" value={s.male ? 'm' : 'f'} options={[{ v: 'm', l: 'Male' }, { v: 'f', l: 'Female' }]} onChange={(v) => set({ male: v === 'm' })} />
        <Segmented label="Pain began" value={s.time} options={[{ v: 'lt6', l: '<6 h' }, { v: '6to24', l: '6-24 h' }, { v: 'gt24', l: '>24 h' }]} onChange={(time) => set({ time })} />
        <Segmented label="Nausea" value={s.nausea} options={[{ v: 'none', l: 'None' }, { v: 'nausea', l: 'Nausea' }, { v: 'vomit', l: 'Vomiting' }]} onChange={(nausea) => set({ nausea })} />
        <Segmented label="Origin item, as published" value={s.nonBlack ? 'n' : 'b'} options={[{ v: 'n', l: 'Non-Black' }, { v: 'b', l: 'Black' }]} onChange={(v) => set({ nonBlack: v === 'n' })} />
        <Toggle label="Blood on the urine dipstick" on={s.blood} onChange={(blood) => set({ blood })} />
        <Toggle label="Fever, cancer, trauma, kidney disease or pregnancy" on={out} onChange={setOut} />
        <Toggle label="Over 60, or fainted" on={old} onChange={setOld} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="Stone, first test" value={out ? '-' : `${b.first}%`} /><Stat label="Stone, nine EDs" value={out ? '-' : `${b.wide}%`} /><Stat label="Other cause" value={out ? '-' : `${b.other}%`} /></div>
      <div className="mt-3">{old ? <Verdict tone="stop" title="Aorta first">Put a probe on the aorta before you score anything. A leaking aneurysm also gives flank pain and blood in the urine.</Verdict>
        : out ? <Verdict tone="stop" title="The score does not apply">These patients were left out of the study. Pregnancy: ultrasound. Fever with flank pain: ultrasound now, low-dose CT if it stays unclear, and urology if blocked.</Verdict>
          : b.id === 'high' ? <Verdict tone="ok" title="Probably a stone: ultrasound first">Treat the pain and scan the kidneys. If the pain settles and there is little widening, no CT is needed today. In nine EDs 27% of this group still had no stone, so look again if the course does not fit.</Verdict>
            : b.id === 'moderate' ? <Verdict tone="info" title="Open question: ultrasound, then decide">Widening on the painful side makes a stone likely. A clean scan with pain that stays needs a low-dose CT, since 7.6% here had another diagnosis.</Verdict>
              : <Verdict tone="warn" title="Think of something else first">Fewer than 1 in 7 has a stone. Gallbladder, appendix, ovary, testicle, lung base, spine, shingles before the rash. Test for pregnancy.</Verdict>}</div>
      <Note>The origin item came from who was seen in two EDs. It is a weak stand-in for other risks: do not let it lower your guard. A high score catches only 53% of stones (48 to 59).</Note>
    </Frame>
  );
}

/* ───────────── 1c. UTI in a child ───────────── */
interface UtiS { months: number; girl: boolean; circ: boolean; temp: number; days: number; source: boolean; before: boolean; supra: boolean; kg: number; ill: boolean }
const UT0: UtiS = { months: 9, girl: true, circ: true, temp: 39.6, days: 3, source: false, before: false, supra: false, kg: 8.5, ill: false };
function UtiChild() {
  const [s, setS] = useState(UT0); const set = (p: Partial<UtiS>) => setS((v) => ({ ...v, ...p }));
  const fever = s.temp >= 38; const base = utiBase(s.months, s.girl, s.circ); const l = utiLr(s); const post = base === null || !fever ? null : postTest(base, l.lr); const trained = s.months >= 36;
  const c = cephalexin(s.kg, fever), dots = Math.round(post ?? 0);
  const R = useMemo(() => { const r = rng(5); return Array.from({ length: 100 }, (_, i) => ({ i, k: r() })).sort((a, b) => a.k - b.k).map((x) => x.i); }, []);
  const hit = new Set(R.slice(0, dots)); const test = post !== null ? post >= 2 : true;
  return (
    <Frame id="uti-child" title="Could this child have a urine infection?" sub="2 months to 5 years. Odds, how to collect, drug, dose and days." src={['gu-prev', 'gu-prevsum', 'gu-signs', 'gu-aapsum', 'gu-cps', 'gu-vumc']}>
      <Presets items={[{ l: 'Girl 9 mo, day 3', v: UT0 }, { l: 'Boy 2 mo, uncircumcised', v: { ...UT0, girl: false, circ: false, months: 2, temp: 38.6, days: 1, kg: 5.2 } }, { l: 'Boy 14 mo with a cold', v: { ...UT0, girl: false, months: 14, temp: 38.4, days: 1, source: true, kg: 10.5 } }, { l: 'Girl 4 y, burning, no fever', v: { ...UT0, months: 48, temp: 37, days: 1, kg: 16 } }]} onPick={setS} />
      <Two>
        <div className="space-y-3">
          <Slider label="Age" value={s.months} min={2} max={60} unit=" months" onChange={(months) => set({ months })} />
          <Slider label="Weight" value={s.kg} min={3} max={26} step={0.5} unit=" kg" onChange={(kg) => set({ kg })} />
          <Slider label="Highest temperature" value={s.temp} min={36.5} max={41} step={0.1} unit=" °C" onChange={(temp) => set({ temp })} hint={`${round(s.temp * 1.8 + 32, 1)} °F`} />
          <Slider label="Days of fever" value={s.days} min={1} max={7} unit=" days" onChange={(days) => set({ days })} />
          <Segmented label="Sex" value={s.girl ? 'g' : s.circ ? 'c' : 'u'} options={[{ v: 'g', l: 'Girl' }, { v: 'u', l: 'Boy, uncirc.' }, { v: 'c', l: 'Boy, circ.' }]} onChange={(v) => set({ girl: v === 'g', circ: v !== 'u' })} />
          <Toggle label="Another clear source of fever" on={s.source} onChange={(source) => set({ source })} />
          <Toggle label="Earlier urine infection" on={s.before} onChange={(before) => set({ before })} />
          <Toggle label="Sore above the pubic bone" on={s.supra} onChange={(supra) => set({ supra })} />
          <Toggle label="Looks ill, or vomits every drink" on={s.ill} onChange={(ill) => set({ ill })} />
        </div>
        <div className="space-y-3">
          <div><div className="mb-1 text-sm font-medium">100 children like this one</div>
            <svg viewBox="0 0 340 92" className="h-auto w-full" role="img" aria-label={post === null ? 'No number for this group' : `${dots} of 100 have a urine infection`}><title>{post === null ? 'No published rate for this group' : `${dots} of 100 have a urine infection`}</title>
              {Array.from({ length: 100 }, (_, i) => { const x = 10 + (i % 20) * 16.8, y = 12 + Math.floor(i / 20) * 17; const on = hit.has(i); return <g key={i} opacity={post === null ? 0.3 : 1}><circle cx={x} cy={y} r={5.6} fill={on ? RED : 'none'} stroke={on ? RED : 'currentColor'} strokeOpacity={on ? 1 : 0.4} />{on && <path d={`M${x - 2.6},${y} h5.2`} stroke="#fff" strokeWidth={1.6} />}</g>; })}
            </svg></div>
          <div className="grid grid-cols-3 gap-2"><Stat label="Base rate" value={base === null ? 'no data' : `${base}%`} /><Stat label="x ratio" value={fever ? l.lr : '-'} /><Stat label="Now" value={post === null ? '-' : `${post}%`} tone={test ? RED : GREEN} /></div>
          <p className="text-xs text-muted-foreground">{!fever ? 'Without fever the base rates do not apply; test for burning, frequency, new wetting or belly pain.' : base === null ? 'No open rate for boys of this age. Circumcision cuts the odds to about a tenth; in circumcised boys an earlier infection or long fever is the reason to test.' : `Only the strongest finding is applied, because findings overlap: ${l.why}.`}</p>
          <Verdict tone={test ? 'warn' : 'ok'} title={!fever ? 'Symptoms decide: clean catch and dipstick' : test ? 'Collect urine now' : 'Under 2%: watch, no urine test today'}>
            {trained ? 'Toilet-trained: clean catch.' : post !== null && post >= 10 ? 'In diapers and likely: go straight to a catheter sample.' : 'In diapers: a bag may screen. If it shows white cells, take a catheter sample for culture.'} {fever && test && 'If the test waits, look again within 24 hours; the fever should not pass 72 hours without a urine.'}
          </Verdict>
          <Verdict tone="info" title={s.ill ? `If positive: ceftriaxone ${ceftriaxone(s.kg)} mg IV or IM once daily` : `If positive: cephalexin ${c.dose} mg by mouth, 4 times a day`}>
            {s.ill ? `50 mg/kg x ${s.kg} kg, up to 1 g. Change to oral once drinking.` : `${fever ? 100 : 50} mg/kg/day x ${s.kg} kg = ${c.day} mg/day in 4 doses (up to 4 g a day). That is ${c.ml} mL of 250 mg/5 mL.`} {fever ? '5 to 7 days in total, longer if slow to improve; Canada asks for at least 7. Kidney ultrasound after a first febrile infection.' : s.months >= 24 ? '3 to 5 days.' : 'The 3 to 5 day advice starts at 2 years; under that, ask pediatrics about the length.'}
          </Verdict>
        </div>
      </Two>
      <Note>This is an estimate from published rates and likelihood ratios, not the UTICalc formula. Under 2 months, use <Go id="infant-fever">fever in the first 90 days</Go>. 38 °C is 100.4 °F. White cells plus 10,000 CFU/mL or more by catheter confirm the infection.</Note>
    </Frame>
  );
}

/* ───────────── 2a. torsion clock ───────────── */
function Cord({ deg, hours, flip }: { deg: number; hours: number; flip: boolean }) {
  const f = cordFlow(deg), n = Math.abs(deg) / 180, sg = deg < 0 ? -1 : 1; const X0 = 92, top = 26, len = 118;
  const strand = (ph: number, amp: number) => Array.from({ length: 49 }, (_, i) => { const u = i / 48; const tw = Math.PI * n * u; return `${i ? 'L' : 'M'}${(X0 + sg * amp * Math.cos(tw + ph) * (1 - 0.35 * Math.sin(Math.PI * u) * Math.min(1, n / 2))).toFixed(1)},${(top + len * u).toFixed(1)}`; }).join(' ');
  const dead = clamp((100 - f.artery) / 100, 0, 1) * clamp(hours / 14, 0.15, 1); const swell = 1 + 0.16 * clamp((100 - f.vein) / 100, 0, 1);
  const body = `hsl(${round(18 - 18 * dead + (dead > 0.5 ? 320 : 0))} ${round(55 - 20 * dead)}% ${round(66 - 38 * dead)}%)`; const lift = Math.min(26, n * 8);
  return (
    <svg viewBox="0 0 340 262" className="h-auto w-full" role="img" aria-label="Cord and testicle in section, with the vessels cut across">
      <title>{`Cord twisted ${Math.abs(deg)} degrees; artery ${f.artery} percent open`}</title>
      <g transform={flip ? 'translate(184 0) scale(-1 1)' : undefined}>
        <path d={strand(0, 13)} fill="none" stroke="hsl(212 60% 50%)" strokeWidth={8} strokeLinecap="round" /><path d={strand(Math.PI, 13)} fill="none" stroke="hsl(212 60% 60%)" strokeWidth={5} strokeLinecap="round" />
        <path d={strand(Math.PI / 2, 9)} fill="none" stroke="hsl(355 70% 52%)" strokeWidth={5} strokeLinecap="round" />
        <g transform={`translate(0 ${-lift})`}>
          <path d={`M${X0 - 10},150 C${X0 + 30},140 ${X0 + 46},176 ${X0 + 36},214`} fill="none" stroke="hsl(30 45% 62%)" strokeWidth={11} strokeLinecap="round" />
          <ellipse cx={X0} cy={194} rx={33 * swell} ry={43 * swell} fill={body} stroke="hsl(20 30% 40%)" strokeWidth={2.5} />
          {[-16, 0, 16].map((k) => <path key={k} d={`M${X0 - 24},${194 + k * 1.4} Q${X0},${188 + k} ${X0 + 24},${194 + k * 1.4}`} fill="none" stroke="#fff" strokeOpacity={0.25} />)}
        </g>
      </g>
      <g fontSize={11} fill="currentColor">
        <text x={186} y={24} fontWeight={700}>Cord cut across</text>
        <ellipse cx={212} cy={62} rx={22} ry={Math.max(2, 22 * (f.vein / 100))} fill="hsl(212 60% 50%)" fillOpacity={0.75} stroke="hsl(212 60% 35%)" strokeWidth={2} /><text x={244} y={60}>vein</text><text x={244} y={75} fontWeight={700}>{f.vein}% open</text>
        <circle cx={212} cy={122} r={16} fill="none" stroke="hsl(355 60% 40%)" strokeWidth={5} /><circle cx={212} cy={122} r={Math.max(1, 13 * Math.sqrt(f.artery / 100))} fill="hsl(355 70% 52%)" /><text x={244} y={120}>artery</text><text x={244} y={135} fontWeight={700}>{f.artery}% open</text>
        <text x={186} y={176}>{f.vein > 90 ? 'Blood flows in and out.' : f.artery > 60 ? 'Blood gets in, not out:' : f.artery > 0 ? 'Little gets in:' : 'No blood gets in:'}</text>
        <text x={186} y={191}>{f.vein > 90 ? 'The testicle hangs low.' : f.artery > 60 ? 'it swells and hurts.' : f.artery > 0 ? 'it starves and swells.' : 'it dies by the hour.'}</text>
        <text x={186} y={222} fontWeight={700}>{Math.abs(deg)}° {deg > 0 ? 'toward the midline' : deg < 0 ? 'outward' : 'no twist'}</text>
      </g>
    </svg>
  );
}
function TorsionClock() {
  const [mode, setMode] = useState<'look' | 'hands'>('look'); const [deg, setDeg] = useState(360); const [h, setH] = useState(5);
  const [seed, setSeed] = useState(4); const [turned, setTurned] = useState(0); const [moves, setMoves] = useState(0); const c = useMemo(() => makeTwist(seed), [seed]);
  const net = mode === 'look' ? deg : c.deg - turned, hours = mode === 'look' ? h : c.hours; const f = cordFlow(net); const pain = Math.abs(net) < 45 ? 1 : Math.min(10, Math.round(5 + Math.abs(net) / 130)); const p = salvage(hours); const free = mode === 'hands' && Math.abs(net) < 45;
  const start = mode === 'hands' ? Math.min(10, Math.round(5 + Math.abs(c.deg) / 130)) : pain;
  const fresh = () => { setSeed((s) => s + 1); setTurned(0); setMoves(0); };
  return (
    <Frame id="torsion-clock" title="The torsion clock" sub="Twist the cord, let the hours run, then untwist one with your own hands." src={['gu-hours', 'gu-turns', 'gu-torsafp', 'gu-door']}>
      <Segmented value={mode} options={[{ v: 'look', l: 'Twist and time' }, { v: 'hands', l: 'Untwist it' }]} onChange={setMode} label="Mode" />
      <div className="mt-3"><Two>
        <Cord deg={net} hours={hours} flip={mode === 'hands' && c.side === 'left'} />
        <div className="space-y-3">
          {mode === 'look' ? <>
            <Slider label="Twist" value={deg} min={0} max={720} step={30} unit="°" onChange={setDeg} hint="Median found at surgery: 360° in saved, 540° in lost testicles." />
            <Slider label="Hours since the pain began" value={h} min={0} max={60} unit=" h" onChange={setH} />
          </> : <>
            <p className="text-sm">{c.age} years, {c.side} testicle, {c.hours} hours of pain. Urology is an hour away, and he has had IV fentanyl. The direction is hidden: feel your way by his pain.</p>
            <div className="flex flex-wrap gap-2"><Button variant="soft" onClick={() => { setTurned((t) => clamp(t + 90, -1080, 1080)); setMoves((m) => m + 1); }}>Turn outward 90°</Button><Button variant="soft" onClick={() => { setTurned((t) => clamp(t - 90, -1080, 1080)); setMoves((m) => m + 1); }}>Turn inward 90°</Button></div>
            <div className="grid grid-cols-3 gap-2"><Stat label="Pain" value={`${pain}/10`} tone={pain > 5 ? RED : GREEN} /><Stat label="You turned" value={`${turned}°`} /><Stat label="Moves" value={moves} /></div>
            <Verdict tone={free ? 'ok' : moves === 0 ? 'info' : pain > start ? 'stop' : 'warn'} title={free ? 'It drops, and the pain is gone' : moves === 0 ? 'Start outward, like opening a book' : pain > start ? 'More pain: you are tightening it' : 'Keep going, and watch his face'}>
              {free ? `It was twisted ${Math.abs(c.deg)}° ${c.deg > 0 ? 'inward, the common direction' : 'outward, as in one third'}. He still goes to surgery now: 32% keep some twist, and the other side needs fixing.` : moves === 0 ? `Seen from his feet, the ${c.side} testicle turns ${c.side === 'left' ? 'clockwise' : 'counterclockwise'} for outward. Two of three open this way.` : pain > start ? 'Reverse the direction. In one third the twist runs outward.' : `Artery ${f.artery}% open. One turn is often not enough.`}
            </Verdict>
            <Button variant="outline" onClick={fresh}><Shuffle className="h-4 w-4" /> New patient</Button>
          </>}
        </div>
      </Two></div>
      <Plot h={190} x={[0, 60]} y={[0, 100]} xTicks={[0, 6, 12, 18, 24, 36, 48, 60]} yTicks={[0, 25, 50, 75, 100]} xLabel="Hours of pain" yLabel="Alive at surgery, %" title="Share of testicles alive by hours of pain">
        {(sx, sy) => <g>
          {SALVAGE.map((b) => { const to = Math.min(60, b.to); return <g key={b.from}><rect x={sx(b.from)} y={sy(b.p)} width={sx(to) - sx(b.from) - 1} height={sy(0) - sy(b.p)} fill={b.p > 70 ? GREEN : b.p > 40 ? AMBER : RED} opacity={hours <= b.to && (hours > b.from || b.from === 0) ? 0.85 : 0.3} /><text x={(sx(b.from) + sx(to)) / 2} y={sy(b.p) - 4} fontSize={10} fontWeight={700} textAnchor="middle" fill="currentColor">{Math.round(b.p)}</text></g>; })}
          <line x1={sx(clamp(hours, 0, 60))} x2={sx(clamp(hours, 0, 60))} y1={sy(100)} y2={sy(0)} stroke="currentColor" strokeWidth={1.6} strokeDasharray="4 3" />
        </g>}
      </Plot>
      <Verdict tone={hours <= 6 ? 'ok' : hours <= 24 ? 'warn' : 'stop'} title={`${hours} hours: about ${Math.round(p)} of 100 alive`}>
        {hours <= 6 ? 'Best window. Do not spend it on an ultrasound with a high score: call, fast, untwist by hand if surgery is not at once.' : hours <= 12 ? 'Still four of five. Nobody should say “too late”.' : hours <= 24 ? 'About half. Same speed, same call.' : 'Less than one in four, but operate: a partial twist can live, pain ends, and the other side is fixed.'}
      </Verdict>
      <Note>Survival: 1,283 patients in 30 series, alive at surgery; some shrink later. How much each vessel closes at a given twist is a teaching model, not a measurement. In one hospital the median time from door to untwisting was 107 minutes in saved and 160 in lost testicles.</Note>
    </Frame>
  );
}

/* ───────────── 2b. TWIST ───────────── */
const TW0: TwistIn = { swelling: true, hard: false, noReflex: true, nausea: true, high: false };
function TwistScore() {
  const [s, setS] = useState(TW0); const [story, setStory] = useState(true); const set = (p: Partial<TwistIn>) => setS((v) => ({ ...v, ...p })); const n = twist(s), b = twistBand(n); const X = (v: number) => 20 + (v / 7) * 300;
  return (
    <Frame id="twist-score" title="TWIST: scan, or straight to surgery?" sub="Five findings, seven points. The drawing is a section through both sides." src={['gu-twist', 'gu-twisted', 'gu-twistadult', 'gu-scrotfl']}>
      <Presets items={[{ l: 'Classic', v: { swelling: true, hard: true, noReflex: true, nausea: true, high: true } }, { l: 'Middle', v: TW0 }, { l: 'Swollen only', v: { swelling: true, hard: false, noReflex: false, nausea: false, high: false } }]} onPick={setS} />
      <Two>
        <div>
          <svg viewBox="0 0 340 218" className="h-auto w-full" role="img" aria-label="Two testicles in section"><title>{`TWIST ${n} of 7`}</title>
            {[0, 1].map((k) => { const sick = k === 1; const x = sick ? 214 : 118, y = 128 - (sick && s.high ? 30 : 0), g = sick && s.swelling ? 1.24 : 1; return (
              <g key={k}><path d={`M${x},16 V${y - 30 * g}`} stroke="hsl(212 50% 55%)" strokeWidth={9} strokeLinecap="round" /><path d={`M${x + 3},16 V${y - 30 * g}`} stroke="hsl(355 65% 55%)" strokeWidth={3} strokeDasharray={sick && b === 'high' ? '3 5' : undefined} />
                {sick && s.swelling && <ellipse cx={x} cy={y} rx={42} ry={50} fill="hsl(200 60% 70%)" fillOpacity={0.35} />}
                <ellipse cx={x} cy={y} rx={24 * g} ry={32 * g} fill={sick ? (n >= 5 ? 'hsl(335 30% 42%)' : 'hsl(10 50% 62%)') : 'hsl(22 55% 70%)'} stroke={sick && s.hard ? 'currentColor' : 'hsl(20 30% 45%)'} strokeWidth={sick && s.hard ? 5 : 2} />
                <text x={x} y={210} fontSize={11} textAnchor="middle" fill="currentColor">{sick ? 'painful side' : 'other side'}</text></g>); })}
            <g fontSize={11} fill="currentColor">{s.high && <text x={262} y={70}>high</text>}{s.hard && <text x={262} y={90}>hard</text>}{s.swelling && <text x={262} y={110}>swollen</text>}{s.noReflex && <text x={262} y={130}>no reflex</text>}</g>
          </svg>
          <svg viewBox="0 0 340 58" className="h-auto w-full" role="img" aria-label={`Score ${n} of 7`}><title>{`Score ${n} of 7`}</title>
            {([[0, 2.5, GREEN, 'unlikely'], [2.5, 4.5, AMBER, 'Doppler now'], [4.5, 7, RED, 'surgery']] as const).map(([a, z, c, l]) => <g key={l}><rect x={X(a)} y={32} width={X(z) - X(a)} height={18} fill={c} opacity={0.35} /><text x={(X(a) + X(z)) / 2} y={45} fontSize={11} textAnchor="middle" fill="currentColor">{l}</text></g>)}
            <path d={`M${X(n)},31 l-7,-10 h14Z`} fill="currentColor" /><text x={X(n)} y={16} fontSize={15} fontWeight={800} textAnchor="middle" fill="currentColor">{n}</text>
          </svg>
        </div>
        <div className="space-y-2">
          <Toggle label="Swollen testicle" hint="2 points" on={s.swelling} onChange={(swelling) => set({ swelling })} />
          <Toggle label="Hard testicle" hint="2 points" on={s.hard} onChange={(hard) => set({ hard })} />
          <Toggle label="No cremasteric reflex" hint="1 point. Of no use under 6 months." on={s.noReflex} onChange={(noReflex) => set({ noReflex })} />
          <Toggle label="Nausea or vomiting" hint="1 point" on={s.nausea} onChange={(nausea) => set({ nausea })} />
          <Toggle label="High-riding testicle" hint="1 point" on={s.high} onChange={(high) => set({ high })} />
          <Toggle label="Sudden, one-sided, under 12 hours" hint="Not in the score, but it counts" on={story} onChange={setStory} />
        </div>
      </Two>
      <div className="mt-3">{b === 'high' ? <Verdict tone="stop" title={`${n} points: urology and the operating room`}>Specificity 97.5% in 1,060 children. No ultrasound unless it costs no time. Fast him, treat pain, untwist by hand if surgery is not at once.</Verdict>
        : b === 'mid' ? <Verdict tone="warn" title={`${n} points: Doppler now, urology informed`}>The middle band holds both. If the scan cannot be done within the hour, treat it as torsion and transfer.</Verdict>
          : story ? <Verdict tone="warn" title={`${n} points, but the story fits`}>In 512 children scored by emergency doctors, a cutoff of 3 missed 9 of 100 torsions. Get the Doppler anyway.</Verdict>
            : <Verdict tone="ok" title={`${n} points: torsion unlikely`}>Look for a twisted appendix, an infection or a hernia. Explain: sudden pain means come back at once.</Verdict>}</div>
      <Note>Made in children with acute scrotal pain and best after puberty begins. In 68 adults, none of 23 with 0 to 2 points had torsion.</Note>
    </Frame>
  );
}

/* ───────────── 2c. scrotum sorter ───────────── */
const SCR: Record<ScrotDx, { l: string; why: string; next: string }> = {
  torsion: { l: 'Torsion', why: 'Sudden pain, hard and high, no reflex. The scan shows little or no flow.', next: 'Urology now. Untwist by hand while you wait.' },
  appendix: { l: 'Twisted appendix testis', why: 'Pain built up, one sore pea at the top, reflex present, more flow around it.', next: 'Rest, ibuprofen 10 mg/kg, back at once for sudden pain.' },
  epididymitis: { l: 'Epididymitis', why: 'Days of pain, burning, white cells, tender behind the testicle, much flow.', next: 'Gonorrhea and chlamydia tests, urine culture, ceftriaxone 500 mg IM + doxycycline 10 days; levofloxacin for bowel bacteria. Recheck in 72 hours.' },
  hernia: { l: 'Trapped hernia', why: 'You cannot get above the lump, and the testicle below is soft.', next: 'Surgeon. Gentle reduction only if well, soft and without redness.' },
  fournier: { l: 'Necrotizing infection', why: 'Pain beyond the skin signs, dusky skin, crackles, fever, diabetes.', next: 'Surgeon now, broad antibiotics, no wait for a CT.' },
  newborn: { l: 'Newborn torsion', why: 'Hard, dark, painless swelling since birth. No flow.', next: 'Urology or pediatric surgery at once: the other side is at risk.' },
};
function FlowScan({ c, show }: { c: ScrotCase; show: boolean }) {
  const dots = useMemo(() => { const R = rng(c.age.length + c.hours.length * 7 + SCROT.indexOf(c.dx)); const n = { none: 0, low: 3, normal: 10, high: 26 }[c.flow]; return Array.from({ length: n }, (_, i) => { const a = R() * 6.28, r = Math.sqrt(R()); return { i, x: 150 + Math.cos(a) * r * 62, y: 118 + Math.sin(a) * r * 40, w: 6 + R() * 10, t: R() * 180, red: R() < 0.55 }; }); }, [c]);
  const bowel = c.dx === 'hernia', gas = c.dx === 'fournier';
  return (
    <Sector probe="linear" depthCm={4} title={show ? `Flow: ${c.flow}` : 'Generated flow scan of the painful side'} background="mid" overlay={<g><rect x={64} y={58} width={172} height={122} fill="none" stroke="#7dd3fc" strokeDasharray="4 3" /><text x={64} y={194} fontSize={10} fill="#ffd166">flow box on</text></g>}>
      <Echo level="dark" edge="bright" d="M74,118 C74,82 112,68 150,68 C190,68 226,84 226,118 C226,152 190,168 150,168 C112,168 74,154 74,118Z" />
      <Echo level={c.dx === 'torsion' || c.dx === 'newborn' ? 'dark' : 'mid'} o={0.9} d="M80,118 C80,88 114,74 150,74 C188,74 220,90 220,118 C220,146 188,162 150,162 C114,162 80,148 80,118Z" />
      {c.dx === 'epididymitis' && <Echo level="dark" edge="mid" d="M196,74 C232,70 252,104 240,140 C232,158 214,156 218,140 C224,112 214,92 196,88Z" />}
      {c.dx === 'epididymitis' && [0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${222 + (i % 2) * 8},${88 + i * 10} l8,5`} stroke={i % 2 ? '#38bdf8' : '#ef4444'} strokeWidth={5} strokeLinecap="round" />)}
      {c.dx === 'appendix' && <g><circle cx={104} cy={76} r={10} fill="#62686d" stroke="#f4f6f8" strokeWidth={2} /><path d="M90,64 l-8,-4 M118,66 l8,-6 M92,88 l-9,4" stroke="#ef4444" strokeWidth={4} strokeLinecap="round" /></g>}
      {bowel && <g><Echo level="anechoic" edge="white" d="M60,24 C84,16 128,20 134,40 C138,58 100,64 78,60 C56,56 46,34 60,24Z" /><path d="M76,34 l10,12 M94,32 l8,14 M112,34 l4,12" stroke="#b4babf" strokeWidth={2} /></g>}
      {gas && [0, 1, 2, 3, 4].map((i) => <g key={i}><path d={`M${70 + i * 34},40 h14`} stroke="#f4f6f8" strokeWidth={4} strokeLinecap="round" /><path d={`M${72 + i * 34},48 h10 l4,60 h-18Z`} fill="#b4babf" opacity={0.25} /></g>)}
      {dots.map((d) => <path key={d.i} d={`M${d.x.toFixed(1)},${d.y.toFixed(1)} h${d.w.toFixed(1)}`} transform={`rotate(${d.t.toFixed(0)} ${d.x.toFixed(1)} ${d.y.toFixed(1)})`} stroke={d.red ? '#ef4444' : '#38bdf8'} strokeWidth={4.5} strokeLinecap="round" />)}
    </Sector>
  );
}
function ScrotumSorter() {
  const q = useQuiz<ScrotDx>(2); const c = useMemo(() => makeScrot(q.seed), [q.seed]); const [flow, setFlow] = useState(false); const d = SCR[c.dx]; const show = flow || !!q.guess;
  return (
    <Frame id="scrotum-sorter" title="Acute scrotum: endless patients" sub="Read the story and the hands first. Then look at the flow, and name it." src={['gu-torsafp', 'gu-scrotfl', 'gu-epid', 'gu-hernia']}>
      <Two>
        <div className="space-y-2">
          <Rows rows={[['Age', c.age], ['Since', c.hours], ['Pain', c.pain], ['Vomiting', c.vomit ? 'yes' : 'no', c.vomit], ['Looks', c.look], ['Feels', c.feel], ['Reflex', c.reflex, c.reflex === 'absent'], ['Temp', `${c.temp} °C`, c.temp >= 38], ['Urine', c.urine]]} />
          {!q.guess && <p className="text-xs text-muted-foreground">Would you wait for the scan in this one?</p>}
        </div>
        <div>{show ? <FlowScan c={c} show={!!q.guess} /> : <div className="flex aspect-[5/4] items-center justify-center rounded-xl border-2 border-dashed"><Button variant="soft" onClick={() => setFlow(true)}>Put the probe on</Button></div>}<p className="mt-1 text-xs text-muted-foreground">Red and blue: moving blood. Compare with the other side in real life.</p></div>
      </Two>
      <div className="mt-3 space-y-3">
        <Guess q={q} options={SCROT.map((v) => ({ v, l: SCR[v].l }))} right={c.dx} ask="What is it?" />
        {q.guess && <div className="fade-in space-y-2"><Verdict tone={q.guess === c.dx ? 'ok' : 'warn'} title={d.l}>{d.why} <b>Next:</b> {d.next}{c.dx === 'torsion' && flow && c.flow === 'low' && ' Some flow was left here: a partial twist fools the scan.'}</Verdict><NextBtn onClick={() => { q.next(); setFlow(false); }} /></div>}
      </div>
      <Note>In 238 boys with an acute scrotum: twisted appendix 46%, epididymitis 35%, torsion 16%. The generator shows each cause equally often.</Note>
    </Frame>
  );
}

/* ───────────── 3a. early scan ───────────── */
const SC: Record<ScanDx, { l: string; tone: 'ok' | 'warn' | 'stop' | 'info'; why: string; next: string }> = {
  iup: { l: 'Pregnancy inside, heartbeat', tone: 'ok', why: 'An embryo with cardiac activity in the cavity. No IVF, no free fluid.', next: 'Home with bleeding advice and prenatal care. No hCG series needed.' },
  probable: { l: 'Sac only: probable', tone: 'info', why: 'A round sac with a bright rim, set to one side of the midline, but no yolk sac yet. Probable, not proven.', next: 'Gynecology told, scan again in 7 to 10 days, return signs. No methotrexate.' },
  empty: { l: 'Nothing seen: unknown location', tone: 'warn', why: 'A thick lining, no sac, no mass, no fluid. The hCG level cannot tell early, lost and ectopic apart.', next: 'Gynecology agrees, second hCG in 48 hours, written plan: “ectopic not excluded”.' },
  ectopic: { l: 'Ectopic, stable', tone: 'warn', why: 'Empty uterus and a bright ring beside the ovary. An adnexal mass apart from the ovary is an ectopic in about 4 of 5.', next: 'Gynecology today: methotrexate or surgery. Check blood count, liver, kidney and Rh.' },
  ruptured: { l: 'Ruptured ectopic', tone: 'stop', why: 'Empty uterus, black and grey blood behind it, low pressure.', next: 'Operating room, blood, two lines. No hCG wait, no radiology.' },
  lossSure: { l: 'Loss, certain', tone: 'info', why: 'Embryo of 7 mm or more without cardiac activity.', next: 'Tell her in plain words. Wait, tablets or suction: she chooses.' },
  lossMaybe: { l: 'Loss, not certain', tone: 'warn', why: 'Embryo under 7 mm without cardiac activity, or a sac under 25 mm. That may still be too early.', next: 'Repeat the scan in 7 to 10 days. No tablets now.' },
  hetero: { l: 'One inside, one outside', tone: 'stop', why: 'A pregnancy in the cavity AND a ring beside the ovary. After IVF up to 1 in 100.', next: 'Gynecology now. Surgery for the outer one; methotrexate would harm the inner one.' },
};
function EarlyDraw({ c, show }: { c: ScanCase; show: boolean }) {
  const s = c.side, sac = c.msd > 0, r = clamp(c.msd * 0.95, 6, 31), rx = r * 1.25, cx = 150 + (c.dx === 'probable' ? 12 * s : 0), cy = 112; const out = c.dx === 'ectopic' || c.dx === 'hetero' || c.dx === 'ruptured'; const ox = 150 + 84 * s;
  const crl = clamp(c.crl * 1.9, 5, 25);
  return (
    <Sector title={show ? SC[c.dx].l : 'Generated vaginal scan, uterus across'} depthCm={10} background="mid" overlay={<g>
      {sac && <text x={16} y={20} fontSize={11} fontWeight={700} fill="#ffd166">sac {c.msd} mm{c.crl > 0 ? `, embryo ${c.crl} mm` : ''}</text>}
      {c.crl > 0 && <g><rect x={196} y={8} width={96} height={30} fill="#111" stroke="#475569" /><path d={Array.from({ length: 45 }, (_, i) => `${i ? 'L' : 'M'}${200 + i * 2},${(24 - (c.beat ? 6 * Math.sin(i * 0.95) : 0)).toFixed(1)}`).join('')} fill="none" stroke="#e2e8f0" strokeWidth={1.4} /><text x={200} y={49} fontSize={9.5} fill="#ffd166">M-mode: {c.beat ? 'beating' : 'flat'}</text></g>}
      {show && out && <g stroke="#f87171" strokeWidth={2} fill="none"><circle cx={ox} cy={126} r={24} strokeDasharray="4 3" /></g>}
      {show && c.dx === 'ruptured' && <text x={150} y={200} fontSize={11} fontWeight={700} fill="#f87171" textAnchor="middle">blood</text>}
    </g>}>
      <g transform="translate(27 0) scale(0.82 1)"><Echo level="dark" o={0.9} d="M70,112 C70,66 106,46 150,46 C196,46 230,68 230,112 C230,156 196,172 150,172 C104,172 70,156 70,112Z" edge="mid" />
      <Echo level="bright" o={0.8} d={`M${c.dx === 'empty' || out ? 100 : 104},112 C112,92 130,88 150,88 C172,88 190,94 200,112 C190,130 172,136 150,136 C130,136 110,132 100,112Z`} /></g>
      {c.dx === 'ectopic' && <Echo level="dark" d="M132,111 C140,107 160,107 168,111 C160,115 140,115 132,111Z" />}
      {sac && <g><ellipse cx={cx} cy={cy} rx={rx + 4} ry={r + 4} fill="#f4f6f8" /><ellipse cx={cx} cy={cy} rx={rx} ry={r} fill="#050607" />
        {c.crl > 0 && <g><circle cx={cx - rx * 0.5} cy={cy - r * 0.3} r={4.5} fill="none" stroke="#f4f6f8" strokeWidth={2} /><path d={`M${cx - crl * 0.3},${cy + r * 0.45} q${crl * 0.5},${-crl * 0.45} ${crl},0 q${-crl * 0.4},${crl * 0.35} ${-crl},0Z`} fill="#b4babf" />{c.beat && <circle cx={cx + crl * 0.2} cy={cy + r * 0.42} r={1.8} fill="#ef4444" />}</g>}</g>}
      {([-1, 1] as const).map((k) => <g key={k}><Echo level="mid" edge="bright" d={`M${150 + k * 80 - 20},168 q20,-26 40,0 q-20,24 -40,0Z`} /><circle cx={150 + k * 80 - 7} cy={168} r={4} fill="#050607" /><circle cx={150 + k * 80 + 7} cy={170} r={3} fill="#050607" /></g>)}
      {out && <g><circle cx={ox} cy={126} r={14} fill="none" stroke="#f4f6f8" strokeWidth={7} /><circle cx={ox} cy={126} r={10} fill="#0b0d0f" /></g>}
      {c.dx === 'ruptured' && <g><path d="M36,178 C70,160 90,182 150,184 C210,182 236,160 268,178 C240,214 200,226 150,226 C100,226 60,214 36,178Z" fill="#060708" /><path d="M96,196 q24,-12 48,2 q26,10 52,-4 q-8,20 -50,20 q-40,0 -50,-18Z" fill="#53595e" opacity={0.75} /></g>}
      {c.dx === 'hetero' && <path d="M110,182 Q150,194 190,182 Q150,204 110,182Z" fill="#060708" />}
    </Sector>
  );
}
function EarlyScan() {
  const q = useQuiz<ScanDx>(3); const c = useMemo(() => makeScan(q.seed), [q.seed]); const d = SC[c.dx];
  return (
    <Frame id="early-scan" title="Early scan: what do you see, what do you do?" sub="A new patient every time. The hCG is shown; notice how little it helps." src={['gu-words', 'gu-bleed', 'gu-acep', 'gu-pb191']}>
      <Two>
        <div><EarlyDraw c={c} show={!!q.guess} /><p className="mt-1 text-xs text-muted-foreground">Uterus in the middle, an ovary with small follicles on each side, the space behind the uterus below.</p></div>
        <div className="space-y-3">
          <Rows rows={[['Patient', `${c.age} years, about ${c.wk} weeks since the last period`], ['Story', c.story], ['Conceived', c.ivf ? 'by IVF' : 'without treatment', c.ivf], ['hCG', `${c.hcg.toLocaleString('en-US')} mIU/mL`]]} />
          <Monitor v={{ hr: c.hr, sbp: c.sbp, dbp: c.dbp, spo2: 98, rr: c.sbp < 95 ? 26 : 16 }} alarm={{ bp: c.sbp < 95, hr: c.hr > 110 }} seed={c.seed} />
          <Guess q={q} options={SCANS.map((v) => ({ v, l: SC[v].l }))} right={c.dx} ask="Your reading?" />
        </div>
      </Two>
      {q.guess && <div className="fade-in mt-3 space-y-2"><Verdict tone={d.tone} title={`${q.guess === c.dx ? 'Right' : 'Not this one'}: ${d.l}`}>{d.why} <b>Next:</b> {d.next}{c.dx === 'ruptured' && c.hr < 100 && ` Her pulse is only ${c.hr}: blood in the belly does not always make it race.`}{c.dx === 'empty' && c.hcg < 1500 && ' Below 1,500 a scan was still right: ectopics are seen at any level.'}</Verdict><NextBtn onClick={q.next} /></div>}
      <Note>Drawings, not to scale. Certain loss needs an embryo of 7 mm or a mean sac of 25 mm. All eight patterns come up equally often here; in your ED most have a pregnancy inside or a loss.</Note>
    </Frame>
  );
}

/* ───────────── 3b. two hCG values ───────────── */
const TREND: Record<Trend, { t: string; tone: 'ok' | 'warn' | 'stop' | 'info'; b: string }> = {
  rise: { t: 'Rises fast enough for a normal pregnancy', tone: 'info', b: 'It does not show where the pregnancy is. An ectopic can rise like this. Scan again when a sac should be visible, or at once for more pain.' },
  slow: { t: 'Rises too slowly', tone: 'warn', b: 'Fewer than 1 in 100 normal pregnancies rise this slowly. Ectopic or a loss: new scan and gynecology today.' },
  flat: { t: 'Neither up nor down', tone: 'stop', b: 'The most typical picture of an ectopic, though a loss can do it too. New scan and gynecology today.' },
  fall: { t: 'Falls like a pregnancy that is ending', tone: 'ok', b: 'Fits a loss, wherever it was. An ectopic can rupture while hCG falls: follow it to zero and keep the return signs.' },
};
function Hcg48() {
  const [h0, setH0] = useState(1240); const [h1, setH1] = useState(1520); const [hr, setHr] = useState(48);
  const r = hcgTrend(h0, h1, hr), k = TREND[r.trend]; const hi = Math.max(h0 * 2.6, h1 * 1.15), top = hi; const xs = Array.from({ length: 25 }, (_, i) => i * 4);
  const upl = xs.map((t) => [t, h0 * (1 + scaleTo(minRise(h0), Math.max(1, t)) * (t ? 1 : 0))] as [number, number]), dnl = xs.map((t) => [t, h0 * (1 + scaleTo(-minFall(h0), Math.max(1, t)) * (t ? 1 : 0))] as [number, number]);
  const step = [100, 250, 500, 1000, 2500, 5000, 10000, 25000].find((s) => top / s <= 6) ?? 50000; const yt = Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step);
  const need = Math.round(h0 * (1 + r.up)), drop = Math.round(h0 * (1 + r.down));
  return (
    <Frame id="hcg-48" title="Two hCG values" sub="Where does the second one land? The lines move with the first value and the hours." src={['gu-rise', 'gu-fall', 'gu-pb191', 'gu-acep']}>
      <Presets items={[{ l: 'Slow rise', v: [1240, 1520, 48] }, { l: 'Good rise', v: [900, 1500, 48] }, { l: 'Good rise, still ectopic', v: [2400, 3500, 48] }, { l: 'Falling', v: [3000, 1300, 48] }, { l: 'Plateau', v: [800, 790, 48] }]} onPick={([a, b, c]) => { setH0(a); setH1(b); setHr(c); }} />
      <Two>
        <Plot h={260} x={[0, 96]} y={[0, top]} xTicks={[0, 24, 48, 72, 96]} yTicks={yt} xLabel="Hours after the first value" yLabel="hCG, mIU/mL" title="hCG zones from the first value" pad={{ l: 52, r: 10, t: 14, b: 36 }}>
          {(sx, sy) => { const U = upl.filter((p) => p[1] <= top), end = U[U.length - 1]; return <g>
            <path d={`${pathOf(U, sx, sy)} L${sx(end[0])},${sy(top)} L${sx(0)},${sy(top)}Z`} fill={BLUE} opacity={0.14} />
            <path d={`${pathOf(dnl, sx, sy)} L${sx(96)},${sy(0)} L${sx(0)},${sy(0)}Z`} fill={GREEN} opacity={0.16} />
            <path d={`${pathOf(U, sx, sy)} L${sx(96)},${sy(end[0] < 96 ? top : end[1])} L${sx(96)},${sy(dnl[24][1])} ${pathOf([...dnl].reverse(), sx, sy).replace('M', 'L')}Z`} fill={AMBER} opacity={0.18} />
            <path d={pathOf(U, sx, sy)} fill="none" stroke={BLUE} strokeWidth={2} /><path d={pathOf(dnl, sx, sy)} fill="none" stroke={GREEN} strokeWidth={2} strokeDasharray="5 3" />
            <g fontSize={10} fontWeight={700} fill="currentColor"><text x={sx(4)} y={sy(top) + 12}>normal rise possible</text><text x={sx(93)} y={sy((dnl[24][1] + Math.min(top, upl[24][1])) / 2) + 3} textAnchor="end">ectopic or loss likely</text><text x={sx(3)} y={sy(0) - 6}>falls like a loss</text></g>
            <path d={`M${sx(0)},${sy(h0)} L${sx(hr)},${sy(Math.min(top, h1))}`} stroke="currentColor" strokeWidth={2} /><circle cx={sx(0)} cy={sy(h0)} r={5} fill="currentColor" /><circle cx={sx(hr)} cy={sy(Math.min(top, h1))} r={6} fill={RED} stroke="#fff" />
          </g>; }}
        </Plot>
        <div className="space-y-3">
          <Slider label="First hCG" value={h0} min={100} max={8000} step={20} unit=" mIU/mL" onChange={setH0} />
          <Slider label="Second hCG" value={h1} min={0} max={20000} step={10} unit=" mIU/mL" onChange={setH1} />
          <Slider label="Hours between them" value={hr} min={24} max={96} step={2} unit=" h" onChange={setHr} />
          <div className="grid grid-cols-3 gap-2"><Stat label="Change" value={`${r.change >= 0 ? '+' : ''}${Math.round(r.change * 100)}%`} /><Stat label="Needs at least" value={need.toLocaleString('en-US')} /><Stat label="Loss: at most" value={drop.toLocaleString('en-US')} /></div>
          <Verdict tone={k.tone} title={k.t}>{k.b}</Verdict>
        </div>
      </Two>
      <Note>Floor for a normal pregnancy in 48 hours: +{Math.round(minRise(h0) * 100)}% from this start (49% under 1,500, 40% to 3,000, 33% above). Slowest expected fall: {Math.round(minFall(h0) * 100)}%. Other intervals are carried over at the same speed. Doubling in 48 hours is an old rule: many normal pregnancies are slower.</Note>
    </Frame>
  );
}

/* ───────────── 3c. pregnant and in shock ───────────── */
const OSHOW: Order[] = ['test', 'probe', 'iv', 'call', 'blood', 'warm', 'radiology', 'hcg', 'saline', 'mtx'];
function RuqStripe({ ml }: { ml: number }) {
  const w = clamp((ml - 300) / 130, 3, 18);
  return (
    <Sector title="Right upper belly: black stripe between liver and kidney" depthCm={14} background="mid" overlay={<g fontSize={11} fontWeight={700} fill="#ffd166"><text x={70} y={84}>liver</text><text x={170} y={178}>kidney</text><path d="M226,86 L186,126" stroke="#ffd166" strokeWidth={1.6} /><text x={208} y={80}>blood</text></g>}>
      <Echo level="mid" d="M30,40 C120,30 220,50 262,96 C220,150 130,160 60,150Z" /><EchoLine d="M60,152 C130,160 210,142 262,96" w={2} o={0.8} />
      <path d={`M58,${154} C130,${162} 212,${144} 264,${98} L${268},${98 + w} C214,${148 + w} 132,${164 + w} 56,${156 + w}Z`} fill="#040506" />
      <Echo level="dark" edge="bright" d={`M96,${176 + w * 0.6} C120,${158 + w * 0.6} 210,${150 + w * 0.6} 236,${166 + w * 0.6} C240,${190 + w * 0.5} 200,210 160,212 C120,214 90,200 96,${176 + w * 0.6}Z`} /><Echo level="bright" o={0.6} d="M126,192 C150,180 196,178 212,186 C200,198 150,204 126,192Z" />
    </Sector>
  );
}
function PregnantShock() {
  const [s, setS] = useState<ShockState>(shockStart); const { v, dead, net } = shockVitals(s); const ready = theaterReady(s); const over = dead || ready; const seen = s.done.includes('probe'), tested = s.done.includes('test');
  const left = s.called === null ? null : Math.max(0, s.called + THEATER_MIN - s.t); const bad = s.log.filter((x) => !x.ok).length;
  return (
    <Frame id="pregnant-shock" title="Fainted, pale, pressure 84" sub="She bleeds while you think. Every order costs minutes; the operating room needs 15 minutes after your call." src={['gu-pb191', 'gu-acep', 'gu-test']}>
      <p className="text-sm">Ms. Okoro, 29, 64 kg, dark brown skin. Fainted at work, left shoulder hurts. Palms and inner lids pale.</p>
      <div className="mt-3"><Two>
        <div className="space-y-2">
          <Monitor v={v} alarm={{ bp: v.sbp < 90, hr: v.hr > 110 }} pulse={!dead} seed={7} />
          <div className="grid grid-cols-3 gap-2"><Stat label="Clock" value={`${s.t} min`} /><Stat label="Blood lost" value={seen ? `~${round(s.lost / 1000, 1)} L` : '?'} tone={RED} /><Stat label="Operating room" value={left === null ? 'not called' : left === 0 ? 'ready' : `${left} min`} /></div>
          {seen ? <RuqStripe ml={s.lost} /> : <div className="rounded-xl border-2 border-dashed p-6 text-center text-sm text-muted-foreground">No probe on the belly yet</div>}
        </div>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">{OSHOW.map((o) => <Chip key={o} on={s.done.includes(o)} disabled={over || (s.done.includes(o) && o !== 'blood') || (o === 'saline' && s.dilute > 1)} onClick={() => setS((x) => shockStep(x, o))}>{ORDERS[o].l} <span className="text-muted-foreground">{ORDERS[o].min} min</span></Chip>)}</div>
          {s.called !== null && !over && <Button variant="soft" onClick={() => setS((x) => shockWait(x, 3))}><Play className="h-4 w-4" /> 3 minutes pass</Button>}
          <ol className="space-y-1 text-sm" aria-live="polite">{s.log.slice(-6).map((x, i) => <li key={`${x.t}-${x.o}-${i}`} className={cn('rounded-lg px-2 py-1', x.ok ? 'bg-emerald-500/10' : 'bg-rose-500/10')}><b>{x.t} min {x.ok ? '✓' : '✗'} {ORDERS[x.o].l}.</b> {x.note}</li>)}{!s.log.length && <li className="text-muted-foreground">What do you do first?</li>}</ol>
          {over && <div className="fade-in space-y-2"><Verdict tone={dead ? 'stop' : bad ? 'warn' : 'ok'} title={dead ? `Arrest at ${s.t} minutes` : `In the operating room at ${s.t} minutes, ${round(s.lost / 1000, 1)} L lost`}>
            {dead ? 'She lost more than two thirds of her blood before the clamp. Look at the red lines: each cost minutes she did not have.' : bad ? `${bad} order${bad > 1 ? 's' : ''} cost time or blood. The straight path: test, probe, call, lines, blood.` : `Straight path. ${s.given ? `${s.given / 300} unit${s.given > 300 ? 's' : ''} given on the way.` : 'She got no blood on the way: start it while you wait.'} Surgery stops the bleeding; everything else buys time.`}</Verdict>
            <Button variant="outline" onClick={() => setS(shockStart())}><RotateCcw className="h-4 w-4" /> Again</Button></div>}
          {!over && s.t > 0 && <p className="text-xs text-muted-foreground">{!tested ? 'Nobody has tested for pregnancy yet.' : s.called === null ? 'Nobody has called the surgeon yet.' : `About ${Math.round(net * 100)}% of her blood volume is missing.`}</p>}
        </div>
      </Two></div>
      <Note>Teaching model: she loses 32 mL a minute from a start of 1.3 L, and has 4 L of blood. In real life the steps run side by side with more hands. More on blood: <Go id="bleeding">bleeding to death</Go>.</Note>
    </Frame>
  );
}

/* ───────────── 4a. pressure 60 ───────────── */
interface Pt { id: string; l: string; text: string; s: number; d: number; asthma: boolean; slow: boolean; iv: boolean; hr: number; resp: number; mg: string }
const PTS: Pt[] = [
  { id: 'post', l: '6 days after birth', text: 'Mrs. Haddad, 38. Headache that acetaminophen did not touch. IV works. No other illness.', s: 176, d: 112, asthma: false, slow: false, iv: true, hr: 86, resp: 1, mg: 'New headache that stays, with severe pressure: magnesium.' },
  { id: 'asthma', l: '35 weeks, asthma, no IV', text: 'Ms. Reyes, 27. Uses albuterol weekly. Two IV tries failed. Sees sparks.', s: 170, d: 116, asthma: true, slow: false, iv: false, hr: 98, resp: 1.05, mg: 'Visual signs: magnesium. Without a line give 5 g IM into each buttock.' },
  { id: 'slow', l: '31 weeks, pulse 52', text: 'Mrs. Owusu, 41. Pulse 52, on her ECG a second-degree heart block. IV works. Pain under the right ribs.', s: 184, d: 108, asthma: false, slow: true, iv: true, hr: 52, resp: 0.85, mg: 'Pain under the ribs: magnesium, and send HELLP bloods.' },
];
const ISSUE: Record<Exclude<DoseIssue, 'ok'>, string> = {
  early: 'Too early: the last dose has not shown its effect. Stacked doses make the pressure crash, and the placenta starves.',
  max: 'You are at the end of this ladder. Change the drug and call obstetrics and anesthesia.',
  barred: 'Labetalol is barred here: asthma, a slow pulse or heart block. Take another drug.',
  noiv: 'No line. Nifedipine works by mouth.',
  soft: 'The pressure is under 160/110. Stop here; do not chase a normal number.',
};
function Pressure60() {
  const [pi, setPi] = useState(0); const p = PTS[pi]; const [doses, setDoses] = useState<Dose[]>([]); const [mg, setMg] = useState<number | null>(null); const [conf, setConf] = useState<number | null>(null); const [msg, setMsg] = useState<{ t: number; ok: boolean; m: string }[]>([]);
  const c = useClock({ rate: 0.8, max: 90 }); const t = Math.min(90, c.t); const bp = bpAt(p, doses, t, p.resp), sev = severeBp(bp.s, bp.d); const first = doses[0]?.t ?? null;
  const zero = (i: number) => { setPi(i); setDoses([]); setMg(null); setConf(null); setMsg([]); c.reset(); };
  const say = (ok: boolean, m: string) => setMsg((x) => [...x.slice(-4), { t: Math.round(t), ok, m }]);
  const give = (d: BpDrug) => {
    const i = doseCheck(d, doses, t, p); if (i !== 'ok') { say(false, ISSUE[i]); return; } if (!sev) { say(false, ISSUE.soft); return; }
    const m = nextDose(d, doses); setDoses((x) => [...x, { drug: d, mg: m, t }]); say(true, `${BP_DRUG[d].l} ${m} mg ${BP_DRUG[d].route}. Look again in ${BP_DRUG[d].gap} minutes.`);
  };
  const done = first !== null && !sev && t > first + 5; const curve = Array.from({ length: Math.floor(t) + 1 }, (_, i) => { const b = bpAt(p, doses, i, p.resp); return [i, b.s, b.d] as const; });
  return (
    <Frame id="pressure-60" title="160 over 110: the first hour" sub="Run the clock. Confirm, pick a drug that fits, climb the ladder, add magnesium." src={['gu-hdp24', 'gu-pb222', 'gu-magpie']}>
      <Segmented label="Patient" value={p.id} options={PTS.map((x) => ({ v: x.id, l: x.l }))} onChange={(v) => zero(PTS.findIndex((x) => x.id === v))} />
      <p className="mt-2 text-sm">{p.text}</p>
      <div className="mt-3"><Two>
        <div className="space-y-2">
          <Monitor v={{ hr: Math.round(p.hr + (doses.some((d) => d.drug === 'labetalol') ? -8 : doses.length ? 10 : 0)), sbp: bp.s, dbp: bp.d, spo2: 98, rr: 18 }} alarm={{ bp: sev, hr: p.hr < 55 }} seed={3} />
          <Plot h={220} x={[0, 90]} y={[80, 200]} xTicks={[0, 15, 30, 45, 60, 75, 90]} yTicks={[80, 110, 140, 160, 180, 200]} xLabel="Minutes since the first severe pressure" yLabel="mmHg" title="Pressure over time">
            {(sx, sy) => <g>
              <rect x={sx(15)} width={sx(60) - sx(15)} y={sy(200)} height={sy(80) - sy(200)} fill={AMBER} opacity={0.1} /><line x1={sx(60)} x2={sx(60)} y1={sy(200)} y2={sy(80)} stroke={RED} strokeWidth={1.6} /><text x={sx(59)} y={sy(82)} fontSize={10} textAnchor="end" fill="currentColor">drug in by here</text>
              <line x1={sx(0)} x2={sx(90)} y1={sy(160)} y2={sy(160)} stroke={RED} strokeDasharray="5 3" /><line x1={sx(0)} x2={sx(90)} y1={sy(110)} y2={sy(110)} stroke={BLUE} strokeDasharray="5 3" />
              <path d={pathOf(curve.map((x) => [x[0], x[1]]), sx, sy)} fill="none" stroke={RED} strokeWidth={2.4} /><path d={pathOf(curve.map((x) => [x[0], x[2]]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.4} />
              {doses.map((d, i) => <g key={i}><path d={`M${sx(d.t)},${sy(196)} l-4,-8 h8Z`} fill={VIOLET} /><text x={sx(d.t)} y={sy(187)} fontSize={10} fontWeight={700} textAnchor="middle" fill={VIOLET}>{d.mg}</text></g>)}
              {mg !== null && <text x={sx(mg)} y={sy(92)} fontSize={10} fontWeight={700} textAnchor={mg > 75 ? 'end' : 'start'} fill={GREEN}>Mg</text>}
              <line x1={sx(t)} x2={sx(t)} y1={sy(200)} y2={sy(80)} stroke="currentColor" strokeOpacity={0.5} />
            </g>}
          </Plot>
        </div>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2"><Button variant="soft" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Run</>}</Button><Button variant="outline" onClick={() => c.setT((v) => Math.min(90, v + 5))}>+5 min</Button><Button variant="outline" onClick={() => zero(pi)}><RotateCcw className="h-4 w-4" /> Reset</Button><span className="text-lg font-bold tabular-nums">{Math.floor(t)} min</span></div>
          <div className="flex flex-wrap gap-1.5">
            <Chip on={conf !== null} disabled={conf !== null} onClick={() => { if (t < 10) { say(false, 'A repeat this early proves little. Repeat at 15 minutes; get the line, bloods and drug ready meanwhile.'); return; } setConf(t); say(true, `Second pressure ${bp.s}/${bp.d}: confirmed. Treat now.`); }}>Second pressure</Chip>
            {(Object.keys(BP_DRUG) as BpDrug[]).map((d) => <Chip key={d} on={false} onClick={() => { if (conf === null && t < 10 && !doses.length) { say(false, 'Repeat the pressure at 15 minutes first. The drug can be at the bedside by then.'); return; } give(d); }}>{BP_DRUG[d].l} {nextDose(d, doses)} mg {BP_DRUG[d].route}</Chip>)}
            <Chip on={mg !== null} disabled={mg !== null} onClick={() => { setMg(t); say(true, p.iv ? `Magnesium 6 g = ${mgVolume(6)} mL of 50% solution, diluted, over 20 minutes (${mgRate(6, 20)} mg/min), then 2 g/hour.` : `Magnesium 10 g IM: 5 g = ${mgVolume(5)} mL of 50% in each buttock.`); }}>Magnesium</Chip>
          </div>
          <ol className="space-y-1 text-sm" aria-live="polite">{msg.map((x, i) => <li key={`${i}-${x.t}`} className={cn('rounded-lg px-2 py-1', x.ok ? 'bg-emerald-500/10' : 'bg-rose-500/10')}><b>{x.t} min {x.ok ? '✓' : '✗'}</b> {x.m}</li>)}{!msg.length && <li className="text-muted-foreground">First reading {p.s}/{p.d}. Start the clock.</li>}</ol>
          <Verdict tone={done ? (mg === null ? 'warn' : 'ok') : t > 60 && first === null ? 'stop' : 'info'} title={done ? (mg === null ? 'Pressure safe, brain not yet' : `Under 160/110. First drug at ${Math.round(first ?? 0)} minutes`) : t > 60 && first === null ? 'The hour is gone' : first === null ? 'Goal: first drug 30 to 60 minutes after confirmation at the latest' : 'Wait for the effect, then the next step'}>
            {done ? (mg === null ? p.mg : `${p.mg} Pressure every 10 minutes for an hour, then less often. Admit to obstetrics.`) : t > 60 && first === null ? 'Strokes in pregnancy happen at these pressures. Treat now and ask why it took so long.' : `Limits: labetalol 300 mg, hydralazine 20 mg. ${sev ? 'Still in the severe range.' : 'Below the severe range.'}`}
          </Verdict>
        </div>
      </Two></div>
      <Note>How fast each drug works is a teaching model. Red line: systolic. Blue line: diastolic. Aim under 160/110, not normal. With creatinine of 1.0 to 1.5 or little urine, run magnesium at 1 g/hour.</Note>
    </Frame>
  );
}

/* ───────────── 4b. severe features ───────────── */
const PE0: PreeIn = { wk: 35, post: false, sbp: 148, dbp: 94, protein: 0.5, plt: 180, creat: 0.7, ast: 28, ldh: 210, head: false, eyes: false, ruq: false, lung: false, seizure: false };
const PDX: Record<PreeDx, { t: string; tone: 'ok' | 'warn' | 'stop' | 'info'; b: string }> = {
  none: { t: 'No hypertensive disorder on these numbers', tone: 'ok', b: 'If a symptom is on, look for its own cause, and repeat the pressure.' },
  early: { t: 'Before 20 weeks: another cause first', tone: 'warn', b: 'Old high pressure, molar pregnancy, kidney disease or a clotting disorder. Call obstetrics.' },
  ghtn: { t: 'Gestational hypertension', tone: 'info', b: 'New pressure without protein or organ signs, if the second reading at 4 hours agrees. Obstetrics within days; up to half go on to preeclampsia.' },
  ghtnSevere: { t: 'Severe-range pressure without protein', tone: 'stop', b: 'Handled as preeclampsia with severe features. Repeat at 15 minutes, treat within 30 to 60.' },
  pre: { t: 'Preeclampsia without severe features', tone: 'warn', b: 'Call obstetrics today. Birth is planned at 37 weeks. Return for headache, vision, pain under the ribs, breathlessness.' },
  preSevere: { t: 'Preeclampsia with severe features', tone: 'stop', b: 'Magnesium, a drug if 160/110 lasts, obstetrics now. From 34 weeks birth follows once she is stable.' },
  hellp: { t: 'HELLP syndrome', tone: 'stop', b: 'Magnesium, crossmatch, obstetrics now. Platelets can keep falling for a day after birth. Strong pain: think of a liver bleed.' },
  eclampsia: { t: 'Eclampsia', tone: 'stop', b: 'Left side, oxygen, magnesium 4 to 6 g IV over 20 to 30 minutes, then the pressure. Other seizure causes stay open.' },
};
function Bar({ l, v, min, max, at, below, unit }: { l: string; v: number; min: number; max: number; at: number; below?: boolean; unit: string }) {
  const x = (k: number) => 8 + (clamp((k - min) / (max - min), 0, 1)) * 324; const hot = below ? v < at : l === 'LDH' || l === 'Protein/creatinine' || l === 'Systolic' || l === 'Diastolic' ? v >= at : v > at;
  return (
    <svg viewBox="0 0 340 34" className="h-auto w-full" role="img" aria-label={`${l} ${v} ${unit}`}><title>{`${l} ${v} ${unit}, limit ${at}`}</title>
      <rect x={8} y={18} width={324} height={9} rx={4} fill="currentColor" opacity={0.12} /><rect x={below ? 8 : x(at)} y={18} width={below ? x(at) - 8 : 332 - x(at)} height={9} rx={4} fill={RED} opacity={0.35} /><path d={`M${x(at)},14 V31`} stroke={RED} strokeWidth={2} />
      <circle cx={x(v)} cy={22.5} r={6} fill={hot ? RED : GREEN} stroke="#fff" /><text x={8} y={11} fontSize={11} fill="currentColor">{l}</text><text x={332} y={11} fontSize={11} fontWeight={700} textAnchor="end" fill="currentColor">{v} {unit}{hot ? ' !' : ''}</text>
    </svg>
  );
}
function SevereFeatures() {
  const [s, setS] = useState(PE0); const set = (p: Partial<PreeIn>) => setS((v) => ({ ...v, ...p })); const r = preeclampsia(s), d = PDX[r.dx];
  return (
    <Frame id="severe-features" title="Which kind of preeclampsia?" sub="Move the numbers across their limits and watch the name change." src={['gu-pb222', 'gu-hdp24']}>
      <Presets items={[{ l: '35 weeks, 148/94', v: PE0 }, { l: 'Pressure 138/88, sick', v: { ...PE0, sbp: 138, dbp: 88, plt: 74, ast: 240, ldh: 890, ruq: true, protein: 0.1 } }, { l: '6 days after birth', v: { ...PE0, post: true, sbp: 172, dbp: 110, head: true, protein: 0.2 } }, { l: 'No protein, creatinine 1.4', v: { ...PE0, protein: 0.1, creat: 1.4 } }, { l: 'Seizure', v: { ...PE0, seizure: true } }]} onPick={setS} />
      <Two>
        <div className="space-y-2">
          <Bar l="Systolic" v={s.sbp} min={100} max={200} at={160} unit="mmHg" /><Bar l="Diastolic" v={s.dbp} min={60} max={130} at={110} unit="mmHg" /><Bar l="Protein/creatinine" v={s.protein} min={0} max={3} at={0.3} unit="" /><Bar l="Platelets" v={s.plt} min={20} max={300} at={100} below unit="thousand/µL" /><Bar l="Creatinine" v={s.creat} min={0.4} max={2.5} at={1.1} unit="mg/dL" /><Bar l="AST" v={s.ast} min={10} max={400} at={2 * AST_LIMIT} unit="U/L" /><Bar l="LDH" v={s.ldh} min={120} max={1200} at={600} unit="U/L" />
          <Verdict tone={d.tone} title={d.t}>{d.b}{r.organ.length > 0 && r.dx !== 'none' && <span className="mt-1 block"><b>Severe because:</b> {[...(r.sev ? ['pressure 160/110 or more'] : []), ...r.organ].join('; ')}.</span>}{r.dx === 'hellp' && !r.htn && <span className="mt-1 block">Pressure is not high: up to 15% have neither high pressure nor protein.</span>}</Verdict>
        </div>
        <div className="space-y-2">
          <Toggle label="After birth (up to 6 weeks)" on={s.post} onChange={(post) => set({ post })} />
          {!s.post && <Slider label="Weeks of pregnancy" value={s.wk} min={12} max={41} unit=" weeks" onChange={(wk) => set({ wk })} />}
          <Slider label="Systolic" value={s.sbp} min={100} max={200} unit=" mmHg" onChange={(sbp) => set({ sbp })} /><Slider label="Diastolic" value={s.dbp} min={60} max={130} unit=" mmHg" onChange={(dbp) => set({ dbp })} />
          <Slider label="Protein/creatinine ratio" value={s.protein} min={0} max={3} step={0.1} onChange={(protein) => set({ protein })} /><Slider label="Platelets" value={s.plt} min={20} max={300} step={2} unit=" thousand" onChange={(plt) => set({ plt })} />
          <Slider label="Creatinine" value={s.creat} min={0.4} max={2.5} step={0.1} unit=" mg/dL" onChange={(creat) => set({ creat })} /><Slider label="AST" value={s.ast} min={10} max={400} step={2} unit=" U/L" onChange={(ast) => set({ ast })} hint={`Upper limit taken as ${AST_LIMIT}; use your lab’s.`} /><Slider label="LDH" value={s.ldh} min={120} max={1200} step={10} unit=" U/L" onChange={(ldh) => set({ ldh })} />
          <div className="flex flex-wrap gap-1.5">{([['head', 'Headache that stays'], ['eyes', 'Visual signs'], ['ruq', 'Pain under the right ribs'], ['lung', 'Fluid in the lungs'], ['seizure', 'Seizure']] as const).map(([k, l]) => <Chip key={k} on={s[k]} onClick={() => set({ [k]: !s[k] } as Partial<PreeIn>)}>{l}</Chip>)}</div>
        </div>
      </Two>
      <Note>Mild pressure (140/90) needs a second reading 4 hours later; severe pressure is confirmed in 15 minutes. A new headache counts only if medicine does not relieve it and nothing else explains it. Creatinine that doubles also counts. 1.1 mg/dL is 97 µmol/L.</Note>
    </Frame>
  );
}

/* ───────────── 4c. birth in the ED ───────────── */
const BIRTH: { l: string; d: string }[] = [
  { l: 'Call obstetrics and a newborn team, warm the room', d: 'Two patients need two teams.' },
  { l: 'Guide the head out slowly', d: 'One hand slows it. Ask her to breathe, not push.' },
  { l: 'Feel for the cord at the neck', d: 'Loose: slip it over the head.' },
  { l: 'Free the shoulders', d: 'Stuck: legs back hard, press above the pubic bone. Never on the top of the uterus.' },
  { l: 'Baby on her skin, dry and cover', d: 'Note the time of birth. Look: tone, breathing.' },
  { l: 'Clamp the cord after 60 seconds', d: 'If the baby breathes. If not, clamp now and give breaths.' },
  { l: 'Oxytocin 10 units IM', d: 'After you checked that there is no twin.' },
  { l: 'Deliver the placenta, look at it', d: 'Gentle pull with a hand above the pubic bone. Is a piece missing?' },
  { l: 'Feel the uterus, weigh the pads', d: 'Hard is good. Act at 500 mL, or at 300 mL with a fast pulse or low pressure.' },
];
const SHUF = [4, 7, 1, 8, 0, 5, 3, 6, 2];
const NACT: Record<NeoAct, { l: string; why: string }> = {
  skin: { l: 'Skin to skin, cover, watch', why: 'Good tone and breathing. Clamp the cord after 60 seconds.' },
  warm: { l: 'Warm, dry, open airway, stimulate', why: 'Just born, limp or not breathing: the first steps come first and take less than a minute.' },
  breaths: { l: 'Mask breaths, 30 to 60 a minute', why: 'Not breathing or under 100 after the first steps. Start within 60 seconds of birth, room air at term, 20 to 30 cm H2O.' },
  fix: { l: 'Fix the breaths: mask, head, mouth, pressure', why: 'The chest did not move, so the baby has had no breath yet. Compressions would not help.' },
  compress: { l: 'Compressions 3 to 1, 100% oxygen', why: 'Under 60 although 30 seconds of breaths moved the chest.' },
  epi: { l: 'Epinephrine 0.01 to 0.03 mg/kg IV', why: 'Still under 60 after 60 seconds of compressions with good breaths. For 3 kg that is 0.03 to 0.09 mg, then a 3 mL flush.' },
};
function EdBirth() {
  const [n, setN] = useState(0); const [miss, setMiss] = useState<number | null>(null); const [err, setErr] = useState(0); const q = useQuiz<NeoAct>(1); const c = useMemo(() => makeNeo(q.seed), [q.seed]);
  const said = ['Just born.', 'Dried and stimulated.', 'After 30 seconds of mask breaths.', 'After 60 seconds of compressions with breaths.'][c.stage];
  return (
    <Frame id="ed-birth" title="Birth in the ED, then the newborn" sub="First put the birth in order. Then endless babies: one look, one act." src={['gu-nrp', 'gu-shoulder', 'gu-who']}>
      <div className="mb-1 text-sm font-semibold">1. Order the birth</div>
      <ol className="space-y-1">{BIRTH.slice(0, n).map((b, i) => <li key={b.l} className="fade-in flex gap-2 rounded-xl bg-emerald-500/10 p-2 text-sm"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">{i + 1}</span><span><b>{b.l}.</b> <span className="text-muted-foreground">{b.d}</span></span></li>)}</ol>
      {n < BIRTH.length ? <div className="mt-2 flex flex-wrap gap-1.5">{SHUF.filter((i) => i >= n).map((i) => <Chip key={i} on={false} tone={miss === i ? 'wrong' : undefined} onClick={() => { if (i === n) { setN(n + 1); setMiss(null); } else { setMiss(i); setErr((e) => e + 1); } }}>{BIRTH[i].l}</Chip>)}</div>
        : <div className="mt-2 flex items-center justify-between gap-2 text-sm"><span className="font-semibold">Done with {err} wrong tap{err === 1 ? '' : 's'}.</span><Button variant="outline" onClick={() => { setN(0); setErr(0); setMiss(null); }}><RotateCcw className="h-4 w-4" /> Again</Button></div>}
      <div className="mb-1 mt-5 text-sm font-semibold">2. The first minutes of the newborn</div>
      <Two>
        <div>
          <svg viewBox="0 0 340 150" className="h-auto w-full" role="img" aria-label={`Newborn at ${c.sec} seconds, heart rate ${c.hr}`}><title>{`Newborn at ${c.sec} seconds, heart rate ${c.hr}`}</title>
            <rect x={6} y={6} width={328} height={138} rx={12} fill="currentColor" opacity={0.06} />
            <text x={18} y={30} fontSize={12} fill="currentColor">{said}</text><text x={322} y={30} fontSize={14} fontWeight={800} textAnchor="end" fill="currentColor">{Math.floor(c.sec / 60)}:{String(c.sec % 60).padStart(2, '0')}</text>
            <text x={18} y={78} fontSize={34} fontWeight={800} fill={c.hr < 60 ? RED : c.hr < 100 ? AMBER : GREEN}>{c.hr}</text><text x={18} y={94} fontSize={11} fill="currentColor">heart rate</text>
            <path d={Array.from({ length: 84 }, (_, i) => { const u = ((i / 84) * 4 * c.hr) / 60 % 1; const b = u < 0.08 ? -18 * Math.sin((u / 0.08) * Math.PI) : 0; return `${i ? 'L' : 'M'}${100 + i * 2.6},${(68 + b).toFixed(1)}`; }).join('')} fill="none" stroke={GREEN} strokeWidth={1.8} />
            <g transform="translate(18 104)">{([['Breathing', c.breathing], ['Tone', c.tone], ['Chest moves', c.chest]] as const).map(([l, ok], i) => <g key={l} transform={`translate(${i * 104} 0)`}><rect width={98} height={30} rx={8} fill={ok ? GREEN : RED} opacity={0.18} /><text x={8} y={13} fontSize={10} fill="currentColor">{l}</text><text x={8} y={25} fontSize={11} fontWeight={700} fill="currentColor">{ok ? 'yes' : 'no'}</text></g>)}</g>
          </svg>
          <p className="mt-1 text-xs text-muted-foreground">Term baby, about 3 kg.</p>
        </div>
        <div className="space-y-3">
          <Guess q={q} options={(Object.keys(NACT) as NeoAct[]).map((v) => ({ v, l: NACT[v].l }))} right={c.act} ask="One act now?" />
          {q.guess && <div className="fade-in space-y-2"><Verdict tone={q.guess === c.act ? 'ok' : 'warn'} title={NACT[c.act].l}>{NACT[c.act].why}</Verdict><NextBtn onClick={q.next}>Next baby</NextBtn></div>}
        </div>
      </Two>
      <Note>Keep every baby at 36.5 to 37.5 °C (97.7 to 99.5 °F). Preterm: plastic wrap and a hat; under 32 weeks start with 30% to 100% oxygen.</Note>
    </Frame>
  );
}

/* ───────────── 4d. bleeding late and after ───────────── */
const OBX: Record<ObDx, { l: string; why: string; act: string }> = {
  previa: { l: 'Previa', why: 'Painless bright blood, soft uterus, happy fetus.', act: 'No finger in the cervix. Scan, two lines, crossmatch, obstetrics.' },
  abruption: { l: 'Abruption', why: 'Pain, a hard uterus, a fetus in trouble. The blood hides behind the placenta.', act: 'Blood, clotting with fibrinogen, fetal monitor, obstetrics now. A normal scan excludes nothing: it finds 24%.' },
  vasa: { l: 'Vasa previa', why: 'A small bleed as the waters break, a well mother and a crashing fetal heart: it is the baby’s blood.', act: 'Cesarean within minutes, and blood ready for the baby.' },
  rupture: { l: 'Uterine rupture', why: 'Old scar, tearing pain, shock, contractions gone, fetal parts easy to feel.', act: 'Operating room now, massive transfusion.' },
  atony: { l: 'Atony', why: 'The uterus is soft. The commonest cause: about 7 of 10.', act: 'Rub it hard, empty the bladder, oxytocin slowly, tranexamic acid.' },
  tear: { l: 'A tear', why: 'The uterus is hard, so the blood comes from below it.', act: 'Press on it, good light, stitch or the operating room. Tranexamic acid too.' },
  retained: { l: 'Retained placenta', why: 'Not out after 30 minutes, or a piece is missing: the uterus cannot close.', act: 'Oxytocin, tranexamic acid, obstetrics for removal under anesthesia.' },
  inversion: { l: 'Turned inside out', why: 'No uterus to feel in the belly, a red mass below, shock with a slow pulse.', act: 'Leave the placenta on, push the uterus back at once, only then oxytocin.' },
};
function Womb({ c, show }: { c: ObCase; show: boolean }) {
  const soft = c.dx === 'atony' || c.dx === 'retained';
  if (c.after) { const k = soft ? 1.22 : 1; return (
    <svg viewBox="0 0 340 250" className="h-auto w-full" role="img" aria-label="Uterus after birth in section"><title>{show ? OBX[c.dx].l : 'Uterus after birth, cause hidden'}</title>
      {show && c.dx === 'inversion' ? <g><path d="M96,96 C110,70 130,64 150,70 C150,120 146,170 150,206 C156,226 186,226 190,206 C194,170 190,120 190,70 C212,64 230,70 244,96" fill="none" stroke="hsl(350 50% 50%)" strokeWidth={22} strokeLinecap="round" /><path d="M148,214 Q170,238 192,214" fill="none" stroke="hsl(350 55% 32%)" strokeWidth={9} /></g>
        : <g transform={`translate(${170 - 170 * k} ${190 - 190 * k}) scale(${k})`}><path d="M170,52 C216,52 238,92 226,130 C216,158 196,170 192,194 H148 C144,170 124,158 114,130 C102,92 124,52 170,52Z" fill="hsl(350 48% 58%)" stroke="hsl(350 45% 38%)" strokeWidth={2} />
          <path d={show && soft ? 'M170,72 C202,72 214,100 206,126 C198,148 180,160 178,194 H162 C160,160 142,148 134,126 C126,100 138,72 170,72Z' : 'M170,96 C178,100 180,128 176,150 L174,194 H166 L164,150 C160,128 162,100 170,96Z'} fill="hsl(350 60% 24%)" />
          {show && c.dx === 'retained' && <path d="M138,92 C150,74 190,74 200,94 C196,110 182,100 170,102 C156,104 142,112 138,92Z" fill="hsl(345 70% 40%)" stroke="#fff" strokeWidth={1} />}</g>}
      <path d="M146,196 C140,216 142,230 146,242 M194,196 C200,216 198,230 194,242" fill="none" stroke="hsl(350 40% 50%)" strokeWidth={8} strokeLinecap="round" />
      {show && c.dx === 'tear' && <path d="M196,204 l12,8 l-9,5 l12,10" fill="none" stroke="hsl(0 85% 45%)" strokeWidth={4} />}
      <path d="M170,206 C168,218 172,230 170,246" stroke="hsl(0 80% 45%)" strokeWidth={c.dx === 'tear' ? 5 : 9} strokeLinecap="round" fill="none" />
      <g fontSize={11} fill="currentColor"><path d="M20,112 H72" stroke="currentColor" strokeDasharray="4 3" /><text x={14} y={104}>navel level</text>{show && <text x={330} y={30} textAnchor="end" fontWeight={700}>{OBX[c.dx].l}</text>}{!show && <text x={330} y={30} textAnchor="end">cause hidden</text>}</g>
    </svg>); }
  return (
    <svg viewBox="0 0 340 250" className="h-auto w-full" role="img" aria-label="Uterus late in pregnancy in section"><title>{show ? OBX[c.dx].l : 'Uterus late in pregnancy, cause hidden'}</title>
      <path d="M170,22 C246,22 268,86 256,140 C248,180 204,196 194,222 H146 C136,196 92,180 84,140 C72,86 94,22 170,22Z" fill="hsl(350 48% 58%)" stroke="hsl(350 45% 38%)" strokeWidth={2} />
      <path d="M170,36 C234,36 254,90 242,136 C234,170 196,184 180,200 H160 C144,184 106,170 98,136 C86,90 106,36 170,36Z" fill="hsl(200 55% 78%)" />
      <circle cx={176} cy={148} r={24} fill="hsl(24 45% 66%)" /><path d="M186,126 C216,106 210,62 176,58 C146,56 134,84 146,106 C154,120 164,124 170,126Z" fill="hsl(24 45% 66%)" />
      <path d="M158,92 q-14,14 -4,30 M196,92 q12,14 2,28" stroke="hsl(24 40% 52%)" strokeWidth={8} fill="none" strokeLinecap="round" />
      {show && c.dx === 'previa' && <path d="M116,160 C136,190 204,190 226,158 C224,186 192,192 182,204 H158 C146,192 120,186 116,160Z" fill="hsl(345 70% 38%)" stroke="#fff" strokeWidth={1} />}
      {show && c.dx !== 'previa' && <path d="M98,70 C104,46 130,36 158,36 C150,52 126,60 114,84 C104,104 104,122 102,130 C94,112 92,90 98,70Z" fill="hsl(345 70% 38%)" stroke="#fff" strokeWidth={1} />}
      {show && c.dx === 'abruption' && <path d="M92,84 C94,58 114,40 138,34 C120,48 106,64 102,86 C98,104 100,120 100,130 C92,118 90,100 92,84Z" fill="hsl(0 70% 22%)" />}
      {show && c.dx === 'vasa' && <g fill="none" strokeWidth={3.5}><path d="M104,120 C116,168 140,186 168,196 C196,190 214,172 226,156" stroke="hsl(355 80% 50%)" /><path d="M108,124 C122,162 144,178 170,188 C194,184 208,168 218,150" stroke="hsl(212 70% 50%)" /></g>}
      {show && c.dx === 'rupture' && <path d="M104,166 L122,178 L114,184 L134,196 L126,202 L142,212" fill="none" stroke="hsl(0 85% 45%)" strokeWidth={6} />}
      <path d="M170,206 V246" stroke="hsl(0 80% 45%)" strokeWidth={c.blood === 'none seen' ? 0 : c.dx === 'previa' ? 9 : 5} strokeLinecap="round" />
      <g fontSize={11} fill="currentColor"><text x={206} y={222}>cervix</text>{show ? <text x={334} y={18} textAnchor="end" fontWeight={700}>{OBX[c.dx].l}</text> : <text x={334} y={18} textAnchor="end">placenta hidden</text>}{show && c.dx !== 'previa' && <text x={6} y={52}>placenta</text>}{show && c.dx === 'previa' && <text x={238} y={186}>placenta</text>}{show && c.dx === 'abruption' && <text x={6} y={108} fontWeight={700}>hidden blood</text>}</g>
    </svg>
  );
}
function ObBleed() {
  const q = useQuiz<ObDx>(1); const c = useMemo(() => makeOb(q.seed), [q.seed]); const d = OBX[c.dx]; const loss = obLoss(c.wet, c.dry); const act = c.after && pphAct(loss, c.hr, c.sbp, c.dbp); const opts = OBB.filter((_, i) => (c.after ? i >= 4 : i < 4));
  return (
    <Frame id="ob-bleed" title="Bleeding late in pregnancy and after birth" sub="Name the cause from the uterus, the pain and the fetus. Then see it in section." src={['gu-previa', 'gu-abrupt', 'gu-who', 'gu-causes', 'gu-pphafp']}>
      <Two>
        <Womb c={c} show={!!q.guess} />
        <div className="space-y-3">
          <Rows rows={[['When', c.after ? 'after birth' : `${c.wk} weeks`], ['Story', c.story], ['Uterus', c.uterus], ['Blood', c.blood], ...(c.after ? [['Pads', `${c.wet} g wet, ${c.dry} g dry`]] : [['Fetal heart', c.fhr]]) as [string, string][], ['Mother', `pulse ${c.hr}, pressure ${c.sbp}/${c.dbp}`, c.sbp < 90 || c.hr > 110], ['Past', [c.asthma ? 'asthma' : '', c.htn ? 'preeclampsia' : ''].filter(Boolean).join(', ') || 'healthy']]} />
          <Guess q={q} options={opts.map((v) => ({ v, l: OBX[v].l }))} right={c.dx} ask="Cause?" />
        </div>
      </Two>
      {q.guess && <div className="fade-in mt-3 space-y-2">
        <Verdict tone={q.guess === c.dx ? 'ok' : 'warn'} title={d.l}>{d.why} <b>First act:</b> {d.act}</Verdict>
        {c.after && <Verdict tone={act ? 'stop' : 'info'} title={`Loss ${loss} mL (1 g = 1 mL). Shock index ${round(c.hr / Math.max(1, c.sbp), 2)}`}>{act ? 'Over the WHO trigger: the whole bundle within 15 minutes. Tranexamic acid 1 g IV over 10 minutes.' : 'Under the trigger: rub, weigh again in 5 minutes.'}{c.dx === 'atony' && (c.htn && c.asthma ? ' Preeclampsia bars methylergonovine and asthma bars carboprost: go early to a balloon or the operating room.' : c.htn ? ' Next drug: carboprost 250 mcg IM, because preeclampsia bars methylergonovine.' : c.asthma ? ' Next drug: methylergonovine 0.2 mg IM, because asthma bars carboprost.' : ' Next drug: methylergonovine 0.2 mg IM or carboprost 250 mcg IM.')}</Verdict>}
        <NextBtn onClick={q.next} />
      </div>}
      <Note>Before birth, no digital exam until a scan has shown the placenta. WHO 2025: act at 300 mL with pulse over 100, shock index over 1, or pressure under 100/60; or at 500 mL. The generator shows each cause equally often.</Note>
    </Frame>
  );
}

export const TOOLS_GU: Record<string, () => ReactElement> = {
  'stone-journey': () => <StoneJourney />,
  'stone-score': () => <StoneScore />,
  'uti-child': () => <UtiChild />,
  'torsion-clock': () => <TorsionClock />,
  'twist-score': () => <TwistScore />,
  'scrotum-sorter': () => <ScrotumSorter />,
  'early-scan': () => <EarlyScan />,
  'hcg-48': () => <Hcg48 />,
  'pregnant-shock': () => <PregnantShock />,
  'pressure-60': () => <Pressure60 />,
  'severe-features': () => <SevereFeatures />,
  'ed-birth': () => <EdBirth />,
  'ob-bleed': () => <ObBleed />,
};
