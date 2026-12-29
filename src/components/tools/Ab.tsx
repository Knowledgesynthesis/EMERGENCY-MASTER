/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { ChestFilm, Cortex, Soft, XrayFrame } from '@/components/ed/Xray';
import { Echo, EchoLine, Enhance, Sector, Shadow } from '@/components/ed/Ultrasound';
import { Monitor } from '@/components/ed/Monitor';
import { pathOf } from '@/lib/plot';
import { blob } from '@/lib/skin';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  FILM_DX, ISCH, ISCH_DATA, REGION, RUQ_DX, aaaClass, actBleed, alvZone, alvarado, bleedRate, bleedVitals, blockState, burstChance, canBePregnant, ceftriaxoneDay, clamp, delayFactor, ductLimit, gbs, gbsParts, gutLactate, hbNow, makeAaa, makeFilm, makeIsch, makeRuq, makeStory, metronidazole, newBleed, oakland, octreotide, pas, pasZone, rankCauses, round, scopeChance, stepBleed, tokyo,
  type AgeBand, type AlvIn, type Bleed, type BleedAct, type BleedKind, type Fate, type FilmDx, type GbsIn, type Isch, type Level, type OakIn, type Organ, type PasIn, type Preg, type Region, type RuqCase, type RuqDx, type Sex, type TokyoIn,
} from '@/lib/clinical/ab';

const RED = 'hsl(350 72% 50%)', GREEN = 'hsl(150 60% 38%)', AMBER = 'hsl(38 92% 46%)', BLUE = 'hsl(212 75% 52%)', VIOLET = 'hsl(275 55% 56%)';
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
const Note = ({ children }: { children: ReactNode }) => <p className="mt-3 text-xs text-muted-foreground">{children}</p>;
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
      <div className="flex flex-wrap gap-1.5">{options.map((o) => <Chip key={o.v} on={q.guess === o.v} disabled={!!q.guess} tone={q.guess ? (o.v === right ? 'right' : o.v === q.guess ? 'wrong' : undefined) : undefined} onClick={() => q.answer(o.v, right)}>{o.l}</Chip>)}</div>
    </div>
  );
}
const NextBtn = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <div className="mt-2"><Button variant="soft" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button></div>;

/* ───────────── drawing helper: a tube along points with a width at each point ───────────── */
type P3 = [number, number, number];
interface Tube { d: string; at: { x: number; y: number; nx: number; ny: number; w: number }[] }
function tube(pts: P3[], per = 8): Tube {
  const at: Tube['at'] = []; const g = (i: number) => pts[Math.min(pts.length - 1, Math.max(0, i))];
  const cr = (a: number, b: number, c: number, e: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3);
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < per + (i === pts.length - 2 ? 1 : 0); k++) { const t = k / per; const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; at.push({ x: cr(a[0], b[0], c[0], e[0], t), y: cr(a[1], b[1], c[1], e[1], t), nx: 0, ny: 0, w: Math.max(0.5, b[2] + (c[2] - b[2]) * t) }); }
  at.forEach((p, i) => { const a = at[Math.max(0, i - 1)], b = at[Math.min(at.length - 1, i + 1)]; const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; p.nx = -(b.y - a.y) / l; p.ny = (b.x - a.x) / l; });
  const f = (v: number) => v.toFixed(1); const L = at.map((p) => `${f(p.x + (p.nx * p.w) / 2)},${f(p.y + (p.ny * p.w) / 2)}`), R = at.map((p) => `${f(p.x - (p.nx * p.w) / 2)},${f(p.y - (p.ny * p.w) / 2)}`).reverse();
  return { d: `M${L.join('L')}L${R.join('L')}Z`, at };
}
/** Folds: small bowel lines cross the whole width, colon lines stop partway from each edge. */
function folds(t: Tube, every: number, full: boolean) {
  const o: string[] = []; const f = (v: number) => v.toFixed(1);
  t.at.forEach((p, i) => { if (i % every !== Math.floor(every / 2)) return; const h = p.w / 2 - 0.6; if (h < 2) return; const s = (k: number) => `${f(p.x + p.nx * h * k)},${f(p.y + p.ny * h * k)}`; if (full) o.push(`M${s(1)}L${s(-1)}`); else { const side = Math.floor(i / every) % 2 ? 1 : -1; o.push(`M${s(side)}L${s(side * 0.25)}`); } });
  return o.join('');
}

/* ───────────── 1a. belly map (showpiece) ───────────── */
const COLON: P3[] = [[84, 244, 20], [80, 210, 18], [80, 172, 17], [86, 146, 16], [120, 152, 14], [152, 158, 13], [186, 148, 13], [218, 130, 14], [224, 160, 14], [222, 200, 14], [218, 232, 13]];
const SIGMOID: P3[] = [[218, 232, 13], [206, 256, 13], [184, 262, 13], [168, 252, 12], [154, 262, 12], [151, 284, 11]];
const SMALLB: P3[] = [[128, 172, 9], [172, 170, 9], [194, 180, 9], [178, 192, 9], [124, 190, 9], [108, 202, 9], [126, 212, 9], [184, 208, 9], [198, 222, 9], [178, 232, 9], [122, 230, 9], [106, 236, 9], [98, 242, 8]];
const C0 = tube(COLON), SG = tube(SIGMOID), SB = tube(SMALLB);
const ORGAN_AT: Record<Organ, [number, number]> = { liver: [104, 88], gallbladder: [112, 120], stomach: [190, 98], pancreas: [166, 136], spleen: [228, 90], kidneyR: [92, 160], kidneyL: [212, 154], aorta: [152, 170], small: [150, 204], colon: [80, 190], sigmoid: [190, 258], appendix: [104, 262], bladder: [150, 296], uterus: [150, 268], ovary: [116, 264], heart: [166, 40], lungs: [90, 46], groin: [208, 300], throat: [150, 8], blood: [150, 190] };
const REFER: Record<string, { to: [number, number]; l: string }> = { shoulderR: { to: [74, 16], l: 'right shoulder tip' }, shoulderL: { to: [226, 16], l: 'left shoulder tip' }, back: { to: [262, 150], l: 'back' }, groin: { to: [214, 298], l: 'groin' }, navel: { to: [150, 182], l: 'navel first' } };
const CELL: Record<Exclude<Region, 'all'>, [number, number, number, number]> = { ruq: [58, 60, 58, 78], epi: [116, 60, 68, 78], luq: [184, 60, 58, 78], rfl: [58, 138, 58, 74], umb: [116, 138, 68, 74], lfl: [184, 138, 58, 74], rlq: [52, 212, 64, 78], sup: [116, 212, 68, 92], llq: [184, 212, 64, 78] };
function Belly({ region, onPick, organ, refer, sex, preg, dim = false }: { region?: Region; onPick?: (r: Region) => void; organ?: Organ; refer?: string; sex: Sex; preg: Preg; dim?: boolean }) {
  const hot = (o: Organ) => organ === o; const op = (o: Organ) => (organ && !hot(o) ? 0.4 : dim ? 0.7 : 0.92); const st = (o: Organ) => ({ stroke: hot(o) ? RED : 'hsl(20 25% 35%)', strokeWidth: hot(o) ? 3 : 0.9, opacity: op(o) });
  const big = sex === 'f' && preg === 'late'; const from = organ ? ORGAN_AT[organ] : null; const r = refer ? REFER[refer] : null;
  return (
    <svg viewBox="0 0 300 324" className="mx-auto h-auto w-full max-w-sm" role={onPick ? 'group' : 'img'} aria-label="Belly with the organs beneath, patient's right on the left">
      <title>{'Belly with the organs beneath, seen from the front'}</title>
      <path d="M40,20 C60,10 110,14 128,2 H172 C190,14 240,10 260,20 C250,70 248,110 243,150 C238,205 254,250 258,320 H42 C46,250 62,205 57,150 C52,110 50,70 40,20Z" fill="hsl(var(--muted))" stroke="currentColor" strokeOpacity={0.35} />
      <path d="M70,58 C66,40 84,26 104,26 C122,28 132,40 134,56 C112,46 88,46 70,58Z M230,58 C234,40 216,26 196,26 C186,28 180,40 182,54 C200,46 214,48 230,58Z" fill="hsl(200 40% 72%)" {...st('lungs')} />
      <path d="M144,30 C164,20 188,32 184,46 C180,56 160,56 148,48Z" fill="hsl(352 55% 55%)" {...st('heart')} />
      <path d="M62,66 C96,40 128,52 150,60 C176,48 212,42 238,64" fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.6} />
      <ellipse cx={90} cy={162} rx={13} ry={22} fill="hsl(8 45% 45%)" {...st('kidneyR')} transform="rotate(8 90 162)" /><ellipse cx={213} cy={154} rx={13} ry={22} fill="hsl(8 45% 45%)" {...st('kidneyL')} transform="rotate(-8 213 154)" />
      <path d="M147,62 V222 L134,262 L141,264 L152,232 L163,264 L170,262 L157,222 V62Z" fill="hsl(355 70% 52%)" {...st('aorta')} />
      <path d="M124,136 C144,126 178,136 214,112 C220,120 208,134 186,142 C162,152 132,152 124,136Z" fill="hsl(38 70% 62%)" {...st('pancreas')} />
      <path d="M70,76 C80,56 130,54 170,70 C178,78 168,88 148,96 C120,106 98,126 82,130 C68,114 66,92 70,76Z" fill="hsl(12 48% 42%)" {...st('liver')} />
      <ellipse cx={113} cy={119} rx={7} ry={13} fill="hsl(105 40% 42%)" {...st('gallbladder')} transform="rotate(18 113 119)" />
      <path d="M170,64 C198,58 216,78 208,104 C200,128 170,134 150,126 C146,118 152,112 160,111 C178,108 178,92 172,86Z" fill="hsl(345 45% 70%)" {...st('stomach')} />
      <ellipse cx={229} cy={90} rx={10} ry={19} fill="hsl(330 40% 42%)" {...st('spleen')} transform="rotate(-10 229 90)" />
      {!big && <path d={SB.d} fill="hsl(18 60% 74%)" {...st('small')} />}
      <path d={C0.d} fill="hsl(24 42% 60%)" {...st('colon')} /><path d={folds(C0, 5, false)} stroke="hsl(24 30% 38%)" strokeWidth={1} opacity={0.7} />
      <path d={SG.d} fill="hsl(24 42% 60%)" {...st('sigmoid')} /><path d={folds(SG, 5, false)} stroke="hsl(24 30% 38%)" strokeWidth={1} opacity={0.7} />
      <path d="M90,252 C94,264 108,258 112,272" fill="none" stroke={hot('appendix') ? RED : 'hsl(350 50% 52%)'} strokeWidth={hot('appendix') ? 9 : 6} strokeLinecap="round" opacity={op('appendix')} />
      {sex === 'f' && (big ? <ellipse cx={150} cy={216} rx={50} ry={64} fill="hsl(335 50% 72%)" {...st('uterus')} /> : <path d="M138,256 C140,248 160,248 162,256 L155,278 H145Z" fill="hsl(335 50% 66%)" {...st('uterus')} />)}
      {sex === 'f' && !big && <g fill="hsl(300 35% 66%)">{[118, 182].map((x) => <ellipse key={x} cx={x} cy={268} rx={8} ry={5.5} {...st('ovary')} />)}</g>}
      <ellipse cx={150} cy={298} rx={17} ry={11} fill="hsl(48 70% 66%)" {...st('bladder')} />
      {hot('groin') && [92, 208].map((x) => <circle key={x} cx={x} cy={300} r={10} fill="none" stroke={RED} strokeWidth={3} />)}
      {hot('blood') && <circle cx={150} cy={184} r={60} fill="none" stroke={RED} strokeWidth={2.5} strokeDasharray="6 5" />}
      {hot('throat') && <circle cx={150} cy={9} r={8} fill="none" stroke={RED} strokeWidth={3} />}
      <circle cx={150} cy={184} r={2.6} fill="currentColor" opacity={0.6} />
      {(Object.keys(CELL) as Exclude<Region, 'all'>[]).map((k) => { const [x, y, w, h] = CELL[k]; const on = region === k || region === 'all'; return <rect key={k} x={x} y={y} width={w} height={h} rx={6} fill={on ? RED : 'transparent'} fillOpacity={on ? 0.16 : 0} stroke={on ? RED : 'currentColor'} strokeOpacity={on ? 0.9 : 0.25} strokeWidth={on ? 2 : 0.8} strokeDasharray={on ? undefined : '4 4'} {...(onPick ? { role: 'button', tabIndex: 0, 'aria-label': REGION[k], 'aria-pressed': on, className: 'cursor-pointer outline-none focus-visible:stroke-[3px]', onClick: () => onPick(k), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(k); } } } : {})} />; })}
      {r && from && <g pointerEvents="none"><path d={`M${from[0]},${from[1]} Q${(from[0] + r.to[0]) / 2 + 14},${(from[1] + r.to[1]) / 2 - 12} ${r.to[0]},${r.to[1]}`} fill="none" stroke={VIOLET} strokeWidth={2.6} strokeDasharray="6 4" /><circle cx={r.to[0]} cy={r.to[1]} r={8} fill={VIOLET} fillOpacity={0.3} stroke={VIOLET} strokeWidth={1.6} /><text x={clamp(r.to[0], 46, 250)} y={r.to[1] < 30 ? r.to[1] + 20 : r.to[1] - 12} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{r.l}</text></g>}
      <g fontSize={10} fill="currentColor" className="text-muted-foreground"><text x={4} y={316}>patient&apos;s right</text><text x={296} y={316} textAnchor="end">left</text></g>
    </svg>
  );
}
const AGES: { v: AgeBand; l: string }[] = [{ v: 'infant', l: 'Under 3' }, { v: 'child', l: '3 to 11' }, { v: 'teen', l: '12 to 17' }, { v: 'adult', l: 'Adult' }, { v: 'older', l: '65+' }];
function BellyMap() {
  const [region, setRegion] = useState<Region>('rlq'); const [age, setAge] = useState<AgeBand>('adult'); const [sex, setSex] = useState<Sex>('f'); const [preg, setPreg] = useState<Preg>('no'); const [open, setOpen] = useState<string | null>(null);
  const can = canBePregnant(age, sex); const p: Preg = can ? preg : 'no'; const list = rankCauses({ region, age, sex, preg: p }); const cur = list.find((x) => x.c.id === open) ?? list[0]; const top = list[0]?.w || 1; const killers = list.filter((x) => x.c.kills);
  const go = (r: Region) => { setRegion(r); setOpen(null); };
  return (
    <Frame id="belly-map" title="Tap where it hurts" sub="Change age, sex and pregnancy: the same spot gives another list." src={['ab-afp23', 'ab-child', 'ab-old', 'ab-afpapp']}>
      <Presets onPick={(v: { r: Region; a: AgeBand; s: Sex; p: Preg }) => { setRegion(v.r); setAge(v.a); setSex(v.s); setPreg(v.p); setOpen(null); }} items={[{ l: 'Boy of 14, left lower', v: { r: 'llq', a: 'teen', s: 'm', p: 'no' } }, { l: 'Man of 72, flank', v: { r: 'lfl', a: 'older', s: 'm', p: 'no' } }, { l: '34 weeks pregnant, right upper', v: { r: 'ruq', a: 'adult', s: 'f', p: 'late' } }, { l: 'Baby, all over', v: { r: 'all', a: 'infant', s: 'm', p: 'no' } }]} />
      <div className="mb-3 grid gap-2 sm:grid-cols-[1.5fr_.7fr_1.1fr]">
        <Segmented label="Age" value={age} options={AGES} onChange={(v) => { setAge(v); setOpen(null); }} />
        <Segmented label="Sex" value={sex} options={[{ v: 'f', l: 'Female' }, { v: 'm', l: 'Male' }]} onChange={(v) => { setSex(v); setOpen(null); }} />
        {can ? <Segmented label="Pregnancy test" value={p} options={[{ v: 'no', l: 'Negative' }, { v: 'early', l: 'Early' }, { v: 'late', l: 'Over 20 wk' }]} onChange={(v) => { setPreg(v); setOpen(null); }} /> : <p className="self-end pb-2 text-xs text-muted-foreground">No pregnancy test needed at this age and sex.</p>}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><Belly region={region} onPick={go} organ={cur?.c.organ} refer={cur?.c.refer} sex={sex} preg={p} /><div className="mt-1 flex justify-center"><Chip on={region === 'all'} onClick={() => go('all')}>Pain all over</Chip></div></div>
        <div className="min-w-0 space-y-1.5" aria-live="polite">
          <div className="text-sm font-semibold">{REGION[region]}: think in this order</div>
          {list.map(({ c, w }) => (
            <button key={c.id} type="button" aria-pressed={cur?.c.id === c.id} onClick={() => setOpen(c.id)} className={cn('block w-full rounded-xl border p-2 text-left text-sm transition', cur?.c.id === c.id ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>
              <span className="flex items-center justify-between gap-2"><span className="font-medium">{c.name}</span>{c.kills && <span className="shrink-0 rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white">can kill today</span>}</span>
              <span className="mt-1 block h-1.5 rounded-full bg-muted"><span className="block h-1.5 rounded-full" style={{ width: `${Math.round((w / top) * 100)}%`, background: c.kills ? RED : BLUE }} /></span>
              {cur?.c.id === c.id && <span className="mt-1.5 block text-xs"><b>Clue:</b> {c.clue}. <b>First test:</b> {c.test}.</span>}
            </button>
          ))}
          {!list.length && <p className="text-sm text-muted-foreground">Nothing typical sits here at this age. Re-examine and widen the search.</p>}
        </div>
      </div>
      <div className="mt-3"><Verdict tone={killers.length ? 'stop' : 'info'} title={killers.length ? `Rule out first: ${killers.map((x) => x.c.name.toLowerCase()).join('; ')}` : 'No quick killer typical here'}>{can && p === 'no' ? 'A negative test has just removed ectopic pregnancy. Without that test it would lead this list.' : can && p === 'early' ? 'Early pregnancy: pelvic ultrasound before anything with X-rays.' : age === 'older' ? 'After 65 signs are weak: scan early.' : age === 'infant' ? 'Undress the baby: groins, scrotum, skin, and ask for the color of the vomit.' : 'Then work down the list by exam and one good test.'}</Verdict></div>
      <Note>The order and bar lengths are teaching weights, not measured frequencies. Violet arrow: where the pain is also felt. Upper pain in anyone at risk needs an ECG.</Note>
    </Frame>
  );
}

/* ───────────── 1b. belly desk ───────────── */
const FATES: { v: Fate; l: string }[] = [{ v: 'home', l: 'Home with a recheck' }, { v: 'test', l: 'One key test now' }, { v: 'surgeon', l: 'Surgeon now' }];
function BellyDesk() {
  const q = useQuiz<Fate>(2); const s = useMemo(() => makeStory(q.seed), [q.seed]);
  return (
    <Frame id="belly-desk" title="Home, test or surgeon?" sub="New patients without end. Decide before you see the answer." src={['ab-afp23', 'ab-child', 'ab-old', 'ab-ami', 'ab-svs']}>
      <div className="fade-in rounded-xl border-2 border-dashed p-3">
        <div className="text-sm font-semibold">{s.who}, {s.age}</div><p className="mt-1 text-sm">{s.story}</p>
        <div className="mt-2 grid grid-cols-3 gap-2">{s.rows.map(([l, v, f]) => <div key={l} className="min-w-0 rounded-lg bg-muted/60 px-2 py-1.5"><div className="text-[11px] text-muted-foreground">{l}</div><div className="break-words text-sm font-semibold" style={{ color: f === 'high' ? RED : f === 'low' ? BLUE : undefined }}>{v}{f === 'high' ? ' ↑' : f === 'low' ? ' ↓' : ''}</div></div>)}</div>
      </div>
      <div className="mt-3"><Guess q={q} options={FATES} right={s.fate} ask="Where does this patient go?" /></div>
      {q.guess && <div className="fade-in mt-3"><Verdict tone={q.guess === s.fate ? 'ok' : 'warn'} title={s.dx}>{s.why} <b>Next:</b> {s.next}</Verdict><NextBtn onClick={q.next}>Next patient</NextBtn></div>}
    </Frame>
  );
}

/* ───────────── 1c. plain films ───────────── */
const FILM: Record<FilmDx, { l: string; name: string; why: string; next: string }> = {
  normal: { l: 'Normal gas', name: 'Normal gas pattern', why: 'A bubble in the stomach, flecks in the colon, a little in the rectum. No loop is wide.', next: 'It rules out nothing. A film misses about 30% of small bowel obstruction.' },
  sbo: { l: 'Small bowel obstruction', name: 'Small bowel obstruction', why: 'Stacked loops in the middle, wider than 3 cm, with folds that cross the whole width, and flat fluid levels like steps. The colon is empty.', next: 'Stomach tube, fluid, CT with contrast for the cause and for signs of strangulation.' },
  lbo: { l: 'Large bowel obstruction', name: 'Large bowel obstruction', why: 'Wide bowel around the edges, over 6 cm, with folds that stop partway. The gas ends abruptly at the left lower side.', next: 'CT for cancer, diverticulitis or a twist. A tender cecum or 12 cm width worries the surgeon.' },
  sigmoid: { l: 'Twisted sigmoid', name: 'Sigmoid volvulus', why: 'One giant bent loop rises from the pelvis like a coffee bean. The line in the middle is the two walls side by side.', next: 'CT, then untwist by scope if there is no dead bowel. Resect in the same stay.' },
  freeair: { l: 'Free air', name: 'Free air under the diaphragm', why: 'A dark crescent sits between the liver and the diaphragm on an upright film. The bowel has a hole.', next: 'Antibiotics and surgeon now. Free air shows in only 30 to 85% of burst ulcers.' },
  coin: { l: 'Coin', name: 'Coin in the stomach', why: 'One round, even, sharp disk below the diaphragm. No double ring and no step at the edge, which would mean a button battery.', next: 'A coin past the esophagus in a well child mostly passes.' },
  magnets: { l: 'Magnets', name: 'More than one magnet', why: 'Small beads in a chain that lines up. Two magnets in two loops pull together and bore through the walls.', next: 'Surgeon or scope today, even in a well child.' },
};
function FilmBones() {
  return (
    <g>
      <Soft d="M18,0 C8,60 14,120 10,176 C6,220 10,250 14,260 H206 C210,250 214,220 210,176 C206,120 212,60 202,0Z" k={0.42} />
      {[0, 1, 2, 3].flatMap((i) => [1, -1].map((k) => <path key={`${i}${k}`} d={`M${110 + k * 12},${8 + i * 14} C${110 + k * 50},${2 + i * 14} ${110 + k * 80},${18 + i * 15} ${110 + k * (92 - i * 6)},${44 + i * 14}`} fill="none" stroke="#d5dde4" strokeWidth={4} opacity={0.35} />))}
      {Array.from({ length: 7 }, (_, i) => <g key={i} opacity={0.6}><rect x={98} y={4 + i * 23} width={24} height={18} rx={3} fill="#c3ccd3" stroke="#eef2f5" strokeWidth={0.8} /><path d={`M98,${12 + i * 23} l-12,2 M122,${12 + i * 23} l12,2`} stroke="#dfe5ea" strokeWidth={3} /></g>)}
      <g opacity={0.72}><Cortex sw={1.2} d="M96,168 C70,160 40,164 30,190 C28,206 44,216 62,222 C74,226 84,214 92,204Z" /><Cortex sw={1.2} d="M124,168 C150,160 180,164 190,190 C192,206 176,216 158,222 C146,226 136,214 128,204Z" /><Cortex sw={1.2} d="M96,166 H124 L118,206 H102Z" /><path d="M66,226 C80,246 100,248 110,246 C120,248 140,246 154,226" fill="none" stroke="#e6ebef" strokeWidth={6} /><circle cx={48} cy={226} r={12} fill="#c9d2d9" /><circle cx={172} cy={226} r={12} fill="#c9d2d9" /></g>
    </g>
  );
}
const GAS = '#04070a';
function Loop({ t, every, full, o = 0.88 }: { t: Tube; every: number; full: boolean; o?: number }) { return <g><path d={t.d} fill={GAS} opacity={o} stroke="#aab6bf" strokeWidth={1} strokeOpacity={0.7} /><path d={folds(t, every, full)} stroke="#dbe3e9" strokeWidth={1.3} opacity={0.85} /></g>; }
function BellyFilm({ dx, levels = 4, j = 0.5, title }: { dx: FilmDx; levels?: number; j?: number; title?: string }) {
  if (dx === 'freeair') return <ChestFilm finding="free-air" size={0.55 + 0.4 * j} title={title ?? 'Generated upright chest film'} />;
  const n = Math.max(3, Math.min(5, Math.round(levels)));
  return (
    <XrayFrame w={220} h={260} title={title ?? 'Generated film of the belly'} marker="L">
      <FilmBones />
      {dx !== 'lbo' && <path d={blob(146, 46, 13, 0.25, 4, 1.5)} fill={GAS} opacity={0.8} />}
      {(dx === 'normal' || dx === 'coin' || dx === 'magnets') && <g fill={GAS} opacity={0.72}>{[[40, 150, 8], [38, 118, 9], [64, 96, 7], [104, 104, 6], [150, 96, 7], [182, 112, 8], [184, 150, 7], [128, 132, 5], [90, 146, 5], [110, 214, 8]].map(([x, y, r], i) => <path key={i} d={blob(x + j * 4, y, r, 0.5, i + 3, 1.3)} />)}</g>}
      {dx === 'sbo' && Array.from({ length: n }, (_, i) => { const y = 78 + i * (118 / n); const x0 = 46 + ((i * 17) % 26), x1 = 172 - ((i * 23) % 24); return <g key={i}><Loop t={tube([[x0, y + 7, 17], [x0 + 26, y - 1, 21], [(x0 + x1) / 2, y - 3, 22], [x1 - 22, y - 1, 21], [x1, y + 8, 17]])} every={3} full /><path d={`M${x0 - 4},${y + 10} H${x1 + 5} V${y + 17} H${x0 - 4}Z`} fill="#8c99a4" /><path d={`M${x0 - 5},${y + 10} H${x1 + 6}`} stroke="#f2f5f8" strokeWidth={1.4} /></g>; })}
      {dx === 'lbo' && <Loop t={tube([[42, 186, 42], [36, 150, 38], [38, 104, 34], [62, 74, 31], [110, 84, 29], [156, 72, 30], [182, 96, 29], [186, 138, 27], [184, 166, 22], [180, 176, 8]])} every={5} full={false} />}
      {dx === 'sigmoid' && <g><path d="M104,232 C60,196 22,132 40,78 C56,36 118,26 150,58 C186,96 158,180 118,232Z" fill={GAS} opacity={0.88} stroke="#cfd8df" strokeWidth={2.4} /><path d="M111,230 C98,190 88,140 96,96" fill="none" stroke="#eef2f5" strokeWidth={5} strokeLinecap="round" opacity={0.9} /></g>}
      {dx === 'coin' && <circle cx={140 + j * 10} cy={64} r={12} fill="#ffffff" stroke="#dfe5ea" />}
      {dx === 'magnets' && <g fill="#ffffff" stroke="#9aa7b2" strokeWidth={0.7}>{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={118 + i * 8.6} cy={134 + Math.sin(i * 0.9 + j * 3) * 6} r={4.6} />)}</g>}
    </XrayFrame>
  );
}
function FilmBelly() {
  const q = useQuiz<FilmDx>(1); const c = useMemo(() => makeFilm(q.seed), [q.seed]); const F0 = FILM[c.dx];
  return (
    <Frame id="film-belly" title="Read the film" sub="Generated films. Where is the gas, how wide, and which folds?" src={['ab-films', 'ab-sbo', 'ab-volvulus', 'ab-ulcer']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><BellyFilm dx={c.dx} levels={c.levels} j={c.jitter} title={q.guess ? F0.name : 'Generated film, unknown finding'} /></div>
        <div className="min-w-0 space-y-3">
          <p className="rounded-xl bg-muted/60 p-2.5 text-sm">{c.age} years. {c.hint}.{(c.dx === 'sbo' || c.dx === 'lbo' || c.dx === 'sigmoid') && ` Widest loop ${c.width} cm.`}</p>
          <Guess q={q} options={FILM_DX.map((v) => ({ v, l: FILM[v].l }))} right={c.dx} ask="What do you see?" />
          {q.guess ? <div className="fade-in"><Verdict tone={q.guess === c.dx ? 'ok' : 'warn'} title={F0.name}>{F0.why} <b>Next:</b> {F0.next}</Verdict><NextBtn onClick={q.next}>Next film</NextBtn></div> : <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground"><li>Middle with full-width folds: small bowel, limit 3 cm</li><li>Edges with partial folds: colon, limit 6 cm, cecum 9 cm</li><li>Dark crescent under the diaphragm: free air</li></ul>}
        </div>
      </div>
      <Note>For a swallowed battery or magnet, see the links on the <Go id="poisoning">Poisoning</Go> page.</Note>
    </Frame>
  );
}

/* ───────────── 2a. appendix by the hour (showpiece) ───────────── */
type Who = 'toddler' | 'child' | 'adult' | 'older';
const WHO: { v: Who; l: string }[] = [{ v: 'toddler', l: 'Under 3' }, { v: 'child', l: '5 to 16' }, { v: 'adult', l: 'Adult' }, { v: 'older', l: '65+' }];
function AppendixDraw({ h, stone, burst }: { h: number; stone: boolean; burst: boolean }) {
  const s = clamp(h / 36, 0, 1); const w = 17 + 25 * s; const red = clamp(h / 24, 0, 1); const dark = clamp((h - 24) / 30, 0, 1);
  const wall = `hsl(${350 - 60 * dark * 0.6} ${50 + 25 * red}% ${70 - 22 * red - 18 * dark}%)`;
  const o = tube([[118, 74, w * 0.72], [140, 92, w * 0.86], [168, 100, w], [198, 112, w * 1.04], [222, 132, w]]); const i = tube([[118, 74, 4], [140, 92, 5 + 10 * s], [168, 100, 6 + 13 * s], [198, 112, 6 + 13 * s], [220, 130, 4 + 11 * s]]);
  return (
    <svg viewBox="0 0 300 200" className="h-auto w-full" role="img" aria-label="Appendix cut open">
      <title>{`Appendix cut open at ${Math.round(h)} hours${burst ? ', burst' : ''}`}</title>
      <path d="M10,10 C60,0 112,14 118,60 C124,110 96,150 60,158 C36,162 16,150 10,138Z" fill="hsl(24 42% 66%)" stroke="hsl(24 30% 38%)" strokeWidth={2} /><path d="M20,24 C60,14 100,26 106,64 C110,104 88,140 58,146 C40,148 24,140 20,130Z" fill="hsl(30 45% 80%)" /><path d="M112,66 L98,60 M112,82 L98,84" stroke="hsl(24 30% 38%)" strokeWidth={2} />
      {h > 12 && <path d={blob(178, 108, 42 + 24 * s, 0.3, 5, 1.45)} fill="hsl(45 80% 60%)" opacity={0.1 + 0.22 * s} />}
      <path d={o.d} fill={wall} stroke="hsl(350 45% 32%)" strokeWidth={2} /><path d={i.d} fill={h > 18 ? 'hsl(62 45% 58%)' : 'hsl(30 45% 82%)'} />
      <path d="M124,112 C150,126 180,136 214,152" fill="none" stroke="hsl(355 70% 48%)" strokeWidth={2.4} strokeDasharray={dark > 0.5 ? '3 5' : undefined} />
      {stone ? <ellipse cx={136} cy={88} rx={9} ry={7} fill="hsl(28 35% 34%)" stroke="#fff" strokeWidth={1.2} /> : <circle cx={126} cy={80} r={3.5 + 3 * s} fill="hsl(350 45% 52%)" />}
      {burst && <g><path d={blob(222, 142, 26, 0.4, 9, 1.3)} fill="hsl(62 45% 48%)" opacity={0.75} /><path d="M204,120 l8,6 l-3,8 l9,4" fill="none" stroke="#1b1b1b" strokeWidth={3} /></g>}
      <g fontSize={11} fill="currentColor"><text x={34} y={90}>cecum</text><text x={150} y={76 - 10 * s}>appendix</text>{stone && <text x={104} y={128} fontWeight={700}>stone</text>}{burst && <text x={218} y={186} fontWeight={700}>pus</text>}</g>
      <text x={292} y={16} textAnchor="end" fontSize={11} className="fill-current text-muted-foreground">{`${Math.round(6 + 7 * s)} mm wide`}</text>
    </svg>
  );
}
const People = ({ n, hue, label }: { n: number; hue: number; label: string }) => (
  <div className="min-w-0"><svg viewBox="0 0 206 86" className="h-auto w-full" role="img" aria-label={label}><title>{label}</title>{Array.from({ length: 100 }, (_, i) => <rect key={i} x={3 + (i % 20) * 10} y={3 + Math.floor(i / 20) * 16} width={7} height={12} rx={3} fill={i < n ? `hsl(${hue} 70% 48%)` : 'currentColor'} opacity={i < n ? 1 : 0.16} />)}</svg><div className="text-xs"><b>{n} of 100</b> {label}</div></div>
);
function AppendixHours() {
  const [h, setH] = useState(18); const [who, setWho] = useState<Who>('adult'); const [stone, setStone] = useState(false); const [plan, setPlan] = useState<'abx' | 'surgery'>('abx');
  const todd = who === 'toddler'; const chance = burstChance(h, who === 'older' ? 4.2 : 1); const burst = todd ? h >= 30 : chance >= 0.14; const move = clamp((h - 8) / 12, 0, 1);
  const wbc = round(9 + 7 * (1 - Math.exp(-h / 18)), 1), temp = round(36.9 + 0.9 * clamp(h / 24, 0, 1) + (burst ? 0.9 : 0), 1); const stage = h < 8 ? 'Blocked and stretched: vague pain at the navel' : h < 20 ? 'The outer coat is inflamed: the pain moves' : burst ? 'Burst: pus outside, pain may ease, then spreads' : 'Swollen, tight, short of blood';
  const kid = who === 'child' || todd; const trial = kid ? { a: 34, b: 7, at: 'had failed by 1 year', src: 'Lancet 2025, ages 5 to 16. For surgery, failure means a normal appendix was removed.' } : stone ? { a: 41, b: 4, at: 'had surgery within 90 days', src: 'CODA 2020, adults with a stone. Complications 20.2 against 3.6 per 100.' } : { a: 25, b: 4, at: 'had surgery within 90 days', src: 'CODA 2020, adults without a stone. Complications 3.7 against 3.5 per 100. With or without a stone, 49% had surgery by 3 to 4 years.' };
  return (
    <Frame id="appendix-hours" title="Appendicitis by the hour" sub="Slide from the first ache. Then choose the treatment." src={['ab-time', 'ab-young', 'ab-coda', 'ab-coda2', 'ab-appy', 'ab-mwpsc', 'ab-appac', 'ab-wses25']}>
      <Presets onPick={(v: { h: number; w: Who; s: boolean }) => { setH(v.h); setWho(v.w); setStone(v.s); }} items={[{ l: 'Morning ache', v: { h: 4, w: 'adult', s: false } }, { l: 'Classic, day 1', v: { h: 20, w: 'child', s: false } }, { l: 'Stone on CT', v: { h: 26, w: 'adult', s: true } }, { l: 'Third visit, age 2', v: { h: 52, w: 'toddler', s: false } }]} />
      <div className="mb-3 grid gap-3 sm:grid-cols-2"><Segmented label="Who" value={who} options={WHO} onChange={setWho} /><Slider label="Since the first pain" value={h} min={0} max={72} unit=" h" onChange={setH} /></div>
      <div className="grid gap-4 md:grid-cols-[1.25fr_1fr]">
        <div className="min-w-0"><AppendixDraw h={h} stone={stone} burst={burst} /><div className="mt-2"><Toggle label="Stone in the appendix (appendicolith)" on={stone} onChange={setStone} /></div></div>
        <div className="min-w-0 space-y-2">
          <svg viewBox="0 0 200 130" className="mx-auto h-auto w-full max-w-[250px]" role="img" aria-label="Where the pain sits"><title>{'Where the pain sits at this hour'}</title><path d="M30,4 C40,50 24,90 34,126 H166 C176,90 160,50 170,4Z" fill="hsl(var(--muted))" stroke="currentColor" strokeOpacity={0.4} /><circle cx={100} cy={62} r={3} fill="currentColor" /><circle cx={100 - 36 * move} cy={62 + 32 * move} r={22 - 9 * move + (burst ? 26 : 0)} fill={RED} opacity={burst ? 0.3 : 0.4 + 0.25 * move} /><text x={194} y={14} fontSize={11} textAnchor="end" fill="currentColor">{burst ? 'spreading' : move < 0.4 ? 'vague' : 'one spot'}</text></svg>
          <div className="grid grid-cols-3 gap-2"><Stat label="White cells" value={`${wbc}k`} tone={wbc > 10 ? AMBER : undefined} /><Stat label="Temp" value={`${temp}°C`} tone={temp > 38 ? RED : undefined} /><Stat label="Burst" value={todd ? '82 to 92%' : chance < 0.02 ? 'under 2%' : `${Math.round(chance * 100)}%`} tone={todd || chance > 0.1 ? RED : undefined} /></div>
          <p className="text-sm font-medium" aria-live="polite">{stage}.</p>
          <p className="text-xs text-muted-foreground">{todd ? 'Under 3 years the number is the share already burst at diagnosis, not a clock.' : who === 'older' ? 'From 65 the risk was 4.2 times higher in the series; the number applies that to the adult curve.' : who === 'child' ? 'The clock comes from a mostly adult series. Young children run faster.' : '2% or less before 36 hours, then about 5% for each further 12 hours.'}</p>
        </div>
      </div>
      <div className="mt-4 rounded-xl border p-3">
        <Segmented label="Uncomplicated on the picture: which treatment?" value={plan} options={[{ v: 'abx', l: 'Antibiotics first' }, { v: 'surgery', l: 'Surgery first' }]} onChange={setPlan} />
        {burst ? <div className="mt-3"><Verdict tone="stop" title="This one has burst: the trials do not apply">Fluid, broad IV antibiotics and the surgeon: washout, drain or both. After surgery for a burst appendix 2 to 3 days of antibiotics are usually enough.</Verdict></div> : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <People n={plan === 'abx' ? trial.a : trial.b} hue={plan === 'abx' ? 28 : 212} label={plan === 'abx' ? trial.at : kid ? 'had failed by 1 year' : 'had a complication within 90 days'} />
            <Verdict tone={plan === 'abx' ? (stone || kid ? 'warn' : 'info') : 'ok'} title={plan === 'abx' ? (stone ? 'Possible, but the risk is higher' : kid ? 'An informed choice for the family' : 'An accepted choice') : 'One operation, done'}>{plan === 'abx' ? <>{trial.src} {kid && 'In a US study 67.1% kept the appendix for a year, with 6.6 lost days against 10.9.'}{!kid && !stone && ' In Finland 44.3% within 10 years.'}</> : <>Keyhole surgery can wait up to 24 hours without more harm. {kid ? 'In the trial 7% turned out to have a normal appendix.' : 'It ends the question of recurrence.'}</>}</Verdict>
          </div>
        )}
      </div>
      <Note>White cells and temperature are typical courses drawn for teaching. In real patients either can be normal.</Note>
    </Frame>
  );
}

/* ───────────── 2b. scores ───────────── */
const PAS_ITEMS: { k: keyof PasIn; l: string; p: number }[] = [{ k: 'rlq', l: 'Right lower tenderness', p: 2 }, { k: 'cough', l: 'Pain with cough, tap or hop', p: 2 }, { k: 'migrate', l: 'Pain moved', p: 1 }, { k: 'anorexia', l: 'No appetite', p: 1 }, { k: 'nausea', l: 'Nausea or vomiting', p: 1 }, { k: 'fever', l: 'Above 38°C (100.4°F)', p: 1 }, { k: 'wbc', l: 'White cells above 10,000', p: 1 }, { k: 'anc', l: 'Neutrophils above 7,500', p: 1 }];
const ALV_ITEMS: { k: keyof AlvIn; l: string; p: number }[] = [{ k: 'rlq', l: 'Right lower tenderness', p: 2 }, { k: 'wbc', l: 'White cells 10,000 or more', p: 2 }, { k: 'migrate', l: 'Pain moved', p: 1 }, { k: 'anorexia', l: 'No appetite', p: 1 }, { k: 'nausea', l: 'Nausea or vomiting', p: 1 }, { k: 'rebound', l: 'Rebound pain', p: 1 }, { k: 'temp', l: '37.3°C (99.1°F) or more', p: 1 }, { k: 'shift', l: 'Neutrophils 75% or more', p: 1 }];
function Gauge({ v, max, zones, label }: { v: number; max: number; zones: { to: number; hue: number; l: string }[]; label: string }) {
  const x = (n: number) => 12 + (clamp(n, 0, max) / max) * 296; let from = 0;
  return (
    <svg viewBox="0 0 320 70" className="h-auto w-full" role="img" aria-label={label}><title>{label}</title>
      {zones.map((z) => { const a = from; from = z.to; return <g key={z.l}><rect x={x(a)} y={26} width={Math.max(0, x(z.to) - x(a) - 2)} height={14} rx={4} fill={`hsl(${z.hue} 65% 50%)`} opacity={0.75} /><text x={(x(a) + x(z.to)) / 2} y={56} fontSize={11} textAnchor="middle" fill="currentColor">{z.l}</text></g>; })}
      <path d={`M${x(v)},24 l-7,-11 h14Z`} fill="currentColor" /><text x={clamp(x(v), 14, 306)} y={11} fontSize={12} fontWeight={700} textAnchor="middle" fill="currentColor">{v}</text>
    </svg>
  );
}
function AppendScore() {
  const [kind, setKind] = useState<'pas' | 'alv'>('pas'); const [p, setP] = useState<PasIn>({ cough: true, anorexia: true, fever: false, nausea: true, rlq: true, wbc: false, anc: false, migrate: false }); const [a, setA] = useState<AlvIn>({ migrate: true, anorexia: false, nausea: true, rlq: true, rebound: true, temp: false, wbc: true, shift: false });
  const isP = kind === 'pas'; const s = isP ? pas(p) : alvarado(a); const z = isP ? pasZone(s) : alvZone(s);
  const P = [{ t: 'ok' as const, h: 'Low: 0 to 2', b: 'In 849 children only 2.4% of those with appendicitis sat here. Recheck within a day; no scan unless your exam disagrees.' }, { t: 'warn' as const, h: 'Middle: 3 to 6', b: 'Ultrasound now. Appendix not seen means undecided: watch, repeat, or MRI or CT.' }, { t: 'stop' as const, h: 'High: 7 to 10', b: 'Call surgery. In the first validation 4% of children without appendicitis scored this high; in a Canadian one, 8 or more had 95.1% specificity.' }][z];
  const A = [{ t: 'info' as const, h: 'Low: under 4', b: 'About 3.7% of adults and 1.9% of children here have appendicitis. ACEP still advises against using a score alone to skip imaging in adults.' }, { t: 'warn' as const, h: 'Middle: 4 to 6', b: 'About 45% of adults, 12% of children. Adults: CT with IV contrast. Children and pregnancy: ultrasound.' }, { t: 'stop' as const, h: 'High: 7 to 10', b: 'About 87% of adults, 67% of children. Call surgery and image: the score overcalls in women.' }][z];
  const V = isP ? P : A;
  return (
    <Frame id="append-score" title="Two appendicitis scores" sub="Tap the findings. The zone gives the next step, not the diagnosis." src={['ab-pas', 'ab-pasgold', 'ab-pasbhatt', 'ab-afpapp', 'ab-ohle', 'ab-acepapp', 'ab-parc']}>
      <Segmented value={kind} options={[{ v: 'pas', l: 'Child: PAS (4 to 15 years)' }, { v: 'alv', l: 'Alvarado' }]} onChange={setKind} label="Score" />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5">{isP ? PAS_ITEMS.map((i) => <Row key={i.k} on={p[i.k]} l={i.l} p={i.p} onClick={() => setP({ ...p, [i.k]: !p[i.k] })} />) : ALV_ITEMS.map((i) => <Row key={i.k} on={a[i.k]} l={i.l} p={i.p} onClick={() => setA({ ...a, [i.k]: !a[i.k] })} />)}</div>
        <div className="min-w-0 space-y-3"><Gauge v={s} max={10} label={`Score ${s} of 10`} zones={isP ? [{ to: 2.5, hue: 150, l: '0 to 2' }, { to: 6.5, hue: 40, l: '3 to 6' }, { to: 10, hue: 350, l: '7 to 10' }] : [{ to: 3.5, hue: 150, l: 'under 4' }, { to: 6.5, hue: 40, l: '4 to 6' }, { to: 10, hue: 350, l: '7 to 10' }]} />
          <Verdict tone={V.t} title={`${s} of 10. ${V.h}`}>{V.b}</Verdict>
          <p className="text-xs text-muted-foreground">{isP ? 'Another validated pair of cuts is 4 or less and 8 or more (sensitivity 97.6%). A newer calculator, pARC, adds age, sex and hours of pain and separated children better (area under the curve 0.85 against 0.77).' : 'Under 5 had 99% sensitivity across 42 studies; 7 or more had 81% specificity.'}</p></div>
      </div>
    </Frame>
  );
}
const Row = ({ on, l, p, onClick }: { on: boolean; l: string; p: number; onClick: () => void }) => <button type="button" aria-pressed={on} onClick={onClick} className={cn('flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-left text-sm transition', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted')}><span>{l}</span><span className="shrink-0 tabular-nums">{on ? `+${p}` : `(${p})`}</span></button>;

/* ───────────── 2c. right upper ultrasound ───────────── */
const RUQ: Record<RuqDx, { l: string; why: string; next: string }> = {
  normal: { l: 'Normal gallbladder', why: 'No stone, thin wall, no fluid, narrow duct.', next: 'Look elsewhere: heart, lung base, liver, pancreas, ulcer. If the story still says gallbladder, a HIDA scan is 96% sensitive.' },
  colic: { l: 'Stones only: colic', why: 'Stones with shadows, but wall, fluid, duct and blood tests are normal and the pain is young.', next: 'Pain relief. Home when it has gone, with a surgical visit. Pain that stays changes the diagnosis.' },
  chole: { l: 'Cholecystitis', why: 'Stones, wall over 3 mm, fluid beside it, pain under the probe, fever or white cells.', next: 'Ceftriaxone plus metronidazole, nothing by mouth, early keyhole surgery.' },
  ductstone: { l: 'Stone in the duct', why: 'The duct is wider than its limit and bilirubin is up, but no fever and normal white cells.', next: 'ERCP team. Lipase too. Fever turns this into cholangitis.' },
  cholangitis: { l: 'Cholangitis', why: 'Wide duct and high bilirubin plus fever and white cells: infected bile under pressure.', next: 'Antibiotics now, then a drain by grade. See the next tool.' },
};
function RuqDraw({ c, show }: { c: RuqCase; show: boolean }) {
  const w = c.wall * 1.55; const duct = c.duct * 1.7;
  return (
    <Sector title={show ? RUQ[c.dx].l : 'Generated right upper scan'} depthCm={14} background="mid" overlay={show ? <g fontSize={11} fontWeight={700} fill="#ffd166"><path d={`M128,${74 - w} V74`} stroke="#ffd166" strokeWidth={2} /><text x={134} y={66}>{`wall ${c.wall} mm`}</text><path d={`M206,${150 - duct / 2} V${150 + duct / 2}`} stroke="#ffd166" strokeWidth={2} /><text x={212} y={138 - duct / 2}>{`duct ${c.duct} mm`}</text>{c.fluid && <text x={36} y={104}>fluid</text>}</g> : undefined}>
      <g transform={`rotate(${c.tilt.toFixed(1)} 134 100)`}>
        {c.fluid && <Echo level="anechoic" d={`M${64 - w},112 C${58 - w},84 84,${62 - w} 116,${64 - w} C98,${74 - w} ${80 - w},92 ${76 - w},122Z`} />}
        <Echo level="bright" d={`M${74 - w},104 C${70 - w},${80 - w} 100,${72 - w} 132,${74 - w} C168,${76 - w} ${190 + w},${84 - w} ${190 + w},104 C${190 + w},${126 + w} 160,${134 + w} 128,${134 + w} C98,${134 + w} ${78 - w},${128 + w} ${74 - w},104Z`} />
        <Echo level="anechoic" d="M76,104 C74,84 100,74 132,74 C166,76 188,86 188,104 C188,124 160,132 128,132 C98,132 78,126 76,104Z" />
        {!c.stones.length && <Enhance x={130} y={134} w={70} />}
        {c.stones.map((s, i) => <g key={i}><Shadow x={s.x} y={s.y + 2} w={s.r * 1.9} /><Echo level="white" d={`M${s.x - s.r},${s.y + s.r * 0.4} A${s.r},${s.r} 0 0 1 ${s.x + s.r},${s.y + s.r * 0.4} Q${s.x},${s.y - s.r * 0.2} ${s.x - s.r},${s.y + s.r * 0.4}Z`} /></g>)}
      </g>
      <path d="M150,176 C190,168 230,172 276,182 V206 C230,196 190,190 150,196Z" fill="#070809" /><EchoLine d="M150,176 C190,168 230,172 276,182" w={1.4} o={0.7} /><EchoLine d="M150,196 C190,190 230,196 276,206" w={1.4} o={0.7} />
      <path d={tube([[178, 158, duct * 0.8], [204, 150, duct], [232, 150, duct], [262, 158, duct * 0.9]]).d} fill="#050607" stroke="#c9d0d6" strokeWidth={1.4} />
      {c.ductStone && <g><Shadow x={246} y={154} w={8} /><ellipse cx={246} cy={153} rx={6} ry={Math.min(6, duct * 0.4)} fill="#f4f6f8" /></g>}
    </Sector>
  );
}
function RuqScan() {
  const q = useQuiz<RuqDx>(1); const c = useMemo(() => makeRuq(q.seed), [q.seed]); const lim = ductLimit(c.age);
  return (
    <Frame id="ruq-scan" title="Right upper scan: four looks" sub="Stone, wall, fluid, duct. Then read them with the blood tests." src={['ab-sono', 'ab-tgcyst', 'ab-tgchol', 'ab-ruqmeta']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><RuqDraw c={c} show={!!q.guess} /><p className="mt-1 text-xs text-muted-foreground">Black sac: gallbladder. Black tube on the right: common duct. Below it: portal vein.</p></div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-3 gap-2"><Stat label="Age" value={c.age} /><Stat label="Pain" value={`${c.hours} h`} /><Stat label="Temp" value={`${c.temp}°C`} tone={c.temp > 38 ? RED : undefined} /><Stat label="White cells" value={`${c.wbc}k`} tone={c.wbc > 10 ? RED : undefined} /><Stat label="Bilirubin mg/dL" value={c.bili} tone={c.bili >= 2 ? RED : undefined} /><Stat label="Probe pain" value={c.murphy ? 'yes' : 'no'} tone={c.murphy ? RED : undefined} /></div>
          <Guess q={q} options={RUQ_DX.map((v) => ({ v, l: RUQ[v].l }))} right={c.dx} ask="Your reading?" />
          {q.guess && <div className="fade-in"><Verdict tone={q.guess === c.dx ? 'ok' : 'warn'} title={RUQ[c.dx].l}>{RUQ[c.dx].why} Wall {c.wall} mm (limit 3). Duct {c.duct} mm (limit {lim} at {c.age}). <b>Next:</b> {RUQ[c.dx].next}</Verdict><NextBtn onClick={q.next}>Next scan</NextBtn></div>}
        </div>
      </div>
      <Note>Stones plus pain right under the probe predict cholecystitis in 92%. Pain relief given before the scan can weaken that sign.</Note>
    </Frame>
  );
}

/* ───────────── 2d. Tokyo ───────────── */
const TK0: TokyoIn = { temp: 38.6, chills: true, wbc: 15, bili: 3.6, lfts: true, dilated: true, cause: true, age: 68, lowAlb: false, pressor: false, confused: false, lung: false, creat: 1.1, inr: 1.1, plt: 210 };
function TokyoGrade() {
  const [i, setI] = useState<TokyoIn>(TK0); const [kg, setKg] = useState(70); const [child, setChild] = useState(false); const t = tokyo(i); const set = (o: Partial<TokyoIn>) => setI({ ...i, ...o });
  const cd = ceftriaxoneDay(kg, child), m = metronidazole(kg, child); const G = [null, { n: 'Grade I, mild', d: 'Antibiotics first. Drain if there is no response, or for the cause.', tone: 'info' as const }, { n: 'Grade II, moderate', d: 'Early drain through the duct (ERCP) or through the liver. This group gains most from it.', tone: 'warn' as const }, { n: 'Grade III, severe', d: 'Resuscitate, support the failing organs, drain as soon as the patient can stand it.', tone: 'stop' as const }][t.grade]!;
  const Box = ({ k, l, on, items }: { k: string; l: string; on: boolean; items: ReactNode }) => <div className={cn('rounded-xl border p-3', on ? 'border-rose-500/60 bg-rose-500/10' : '')}><div className="mb-2 text-sm font-semibold">{k}. {l} {on ? '✓' : ''}</div><div className="space-y-2">{items}</div></div>;
  return (
    <Frame id="tokyo-grade" title="Cholangitis: is it, how bad, when to drain" sub="Tokyo criteria, 2018 edition (unchanged from 2013)." src={['ab-tgchol', 'ab-tg18', 'ab-idsa']}>
      <Presets onPick={(v: Partial<TokyoIn>) => setI({ ...TK0, ...v })} items={[{ l: 'Textbook', v: {} }, { l: 'Old and hot', v: { age: 81, temp: 39.4 } }, { l: 'In shock', v: { pressor: true, confused: true, inr: 1.8, plt: 84 } }, { l: 'Duct stone, no fever', v: { temp: 37, chills: false, wbc: 7.4 } }]} />
      <div className="grid gap-3 md:grid-cols-3">
        {Box({ k: 'A', l: 'Inflammation', on: t.a, items: <><Slider label="Temp" value={i.temp} min={36} max={41} step={0.1} unit="°C" onChange={(v) => set({ temp: v })} /><Slider label="White cells" value={i.wbc} min={2} max={30} step={0.5} unit="k" onChange={(v) => set({ wbc: v })} /><Toggle label="Shaking chills" on={i.chills} onChange={(v) => set({ chills: v })} /></> })}
        {Box({ k: 'B', l: 'Blocked bile', on: t.b, items: <><Slider label="Bilirubin" value={i.bili} min={0.4} max={15} step={0.2} unit=" mg/dL" onChange={(v) => set({ bili: round(v, 1) })} /><Toggle label="Liver enzymes above 1.5 times normal" on={i.lfts} onChange={(v) => set({ lfts: v })} /></> })}
        {Box({ k: 'C', l: 'Picture', on: t.c, items: <><Toggle label="Wide bile duct" on={i.dilated} onChange={(v) => set({ dilated: v })} /><Toggle label="Stone, stricture or stent seen" on={i.cause} onChange={(v) => set({ cause: v })} /></> })}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 md:grid-cols-4"><Slider label="Age" value={i.age} min={18} max={95} onChange={(v) => set({ age: v })} /><Slider label="Creatinine" value={i.creat} min={0.5} max={5} step={0.1} unit=" mg/dL" onChange={(v) => set({ creat: v })} /><Slider label="INR" value={i.inr} min={0.9} max={4} step={0.1} onChange={(v) => set({ inr: v })} /><Slider label="Platelets" value={i.plt} min={20} max={400} step={5} unit="k" onChange={(v) => set({ plt: v })} /></div>
      <div className="mt-2 flex flex-wrap gap-1.5"><Chip on={i.pressor} onClick={() => set({ pressor: !i.pressor })}>Needs norepinephrine</Chip><Chip on={i.confused} onClick={() => set({ confused: !i.confused })}>Clouded mind</Chip><Chip on={i.lung} onClick={() => set({ lung: !i.lung })}>PaO2/FiO2 below 300</Chip><Chip on={i.lowAlb} onClick={() => set({ lowAlb: !i.lowAlb })}>Low albumin</Chip></div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Verdict tone={t.dx === 'none' ? 'ok' : G.tone} title={t.dx === 'none' ? 'Criteria not met' : `${t.dx === 'definite' ? 'Definite' : 'Suspected'} cholangitis. ${G.n}`}>{t.dx === 'none' ? (t.b ? 'Blocked bile without inflammation: find and clear the cause, and watch the temperature.' : 'Look for another source.') : <>{G.d} {t.organs.length > 0 && <>Failing: {t.organs.join('; ')}.</>}{t.grade < 3 && t.two.length > 0 && <> Moderate items ({t.two.length}, two needed): {t.two.join('; ')}.</>}</>}</Verdict>
        <div className="rounded-xl border p-3">
          <svg viewBox="0 0 300 62" className="h-auto w-full" role="img" aria-label="When to drain"><title>{'When to drain, by grade'}</title><path d="M14,30 H286" stroke="currentColor" strokeOpacity={0.4} strokeWidth={2} />{[[34, 3, 'III'], [130, 2, 'II'], [246, 1, 'I']].map(([x, g, l]) => <g key={l}><circle cx={x as number} cy={30} r={t.dx !== 'none' && t.grade === g ? 13 : 8} fill={t.dx !== 'none' && t.grade === g ? RED : 'currentColor'} opacity={t.dx !== 'none' && t.grade === g ? 1 : 0.3} /><text x={x as number} y={60} fontSize={11} textAnchor="middle" fill="currentColor">{g === 3 ? 'once stable' : g === 2 ? 'early' : 'if no response'}</text><text x={x as number} y={12} fontSize={11} textAnchor="middle" fill="currentColor">{l}</text></g>)}</svg>
          <div className="mt-2 grid grid-cols-2 gap-2"><Slider label="Weight" value={kg} min={5} max={120} unit=" kg" onChange={setKg} /><Toggle label="Child dose" on={child} onChange={setChild} /></div>
          <p className="mt-2 text-sm"><b>Ceftriaxone</b> {child ? `${cd[0]} to ${cd[1]} mg a day (50 to 75 mg/kg)` : '1 to 2 g every 12 to 24 h'}, plus <b>metronidazole</b> {child ? `${m[0]}${m[1] !== m[0] ? ` to ${m[1]}` : ''} mg every 8 h` : '500 mg every 8 to 12 h'}. Severe: <b>piperacillin-tazobactam</b> {child ? '200 to 300 mg/kg a day of piperacillin in 3 to 4 doses' : '3.375 g every 6 h'}.</p>
        </div>
      </div>
      <Note>Pain is not on the list. Fever, jaundice and pain together find only 26% of cases. The grades were made in adults; children with a stent or a bile duct operation are treated on suspicion. Child doses stop at 2 g of ceftriaxone a day and 500 mg of metronidazole a dose here.</Note>
    </Frame>
  );
}

/* ───────────── 3a. bleeding scores ───────────── */
const PART: Record<string, string> = { bun: 'BUN', hb: 'Hemoglobin', sbp: 'Pressure', hr: 'Pulse', melena: 'Melena', syncope: 'Fainted', liver: 'Liver', heart: 'Heart' };
const HUES = [28, 0, 212, 150, 275, 190, 48, 330];
function GbsLab() {
  const [kind, setKind] = useState<'up' | 'low'>('up'); const [g, setG] = useState<GbsIn>({ bun: 34, hb: 10.4, sex: 'm', sbp: 104, hr: 108, melena: true, syncope: false, liver: false, heart: false }); const [o, setO] = useState<OakIn>({ age: 72, male: false, before: true, hr: 84, sbp: 134, hb: 12.2 });
  const parts = gbsParts(g); const s = gbs(g); const k = oakland(o); const sc = scopeChance(); let x = 0; const up = (v: Partial<GbsIn>) => setG({ ...g, ...v }), ok = (v: Partial<OakIn>) => setO({ ...o, ...v });
  const bands = [{ l: '0 to 1', v: 1.4, on: s <= 1 }, { l: '2 to 6', v: null, on: s >= 2 && s <= 6 }, { l: '7 or more', v: sc.hi, on: s >= 7 }];
  return (
    <Frame id="gbs-lab" title="Who can go home with a bleed?" sub="Upper: Glasgow-Blatchford. Lower: Oakland. Both for adults." src={['ab-gbs', 'ab-stanley', 'ab-acgu', 'ab-lau', 'ab-oakland', 'ab-lgib']}>
      <Segmented value={kind} options={[{ v: 'up', l: 'Vomit or black stool' }, { v: 'low', l: 'Red blood, stable' }]} onChange={setKind} label="Which bleed" />
      {kind === 'up' ? (
        <div className="mt-3 space-y-3">
          <Presets onPick={(v: GbsIn) => setG(v)} items={[{ l: 'Retching, one streak', v: { bun: 12, hb: 13.4, sex: 'f', sbp: 122, hr: 82, melena: false, syncope: false, liver: false, heart: false } }, { l: 'Black stools on ibuprofen', v: { bun: 34, hb: 10.4, sex: 'm', sbp: 104, hr: 108, melena: true, syncope: false, liver: false, heart: false } }, { l: 'Cirrhosis, fainted', v: { bun: 30, hb: 8.2, sex: 'm', sbp: 86, hr: 126, melena: true, syncope: true, liver: true, heart: false } }]} />
          <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2"><Slider label="BUN" value={g.bun} min={5} max={90} unit=" mg/dL" onChange={(v) => up({ bun: v })} /><Slider label="Hemoglobin" value={g.hb} min={4} max={17} step={0.1} unit=" g/dL" onChange={(v) => up({ hb: v })} /><Slider label="Systolic pressure" value={g.sbp} min={60} max={180} unit=" mmHg" onChange={(v) => up({ sbp: v })} /><Slider label="Pulse" value={g.hr} min={50} max={170} onChange={(v) => up({ hr: v })} /></div>
          <div className="flex flex-wrap gap-1.5"><Chip on={g.sex === 'f'} onClick={() => up({ sex: g.sex === 'f' ? 'm' : 'f' })}>{g.sex === 'f' ? 'Woman' : 'Man'} (tap to change)</Chip><Chip on={g.melena} onClick={() => up({ melena: !g.melena })}>Melena</Chip><Chip on={g.syncope} onClick={() => up({ syncope: !g.syncope })}>Fainted</Chip><Chip on={g.liver} onClick={() => up({ liver: !g.liver })}>Liver disease</Chip><Chip on={g.heart} onClick={() => up({ heart: !g.heart })}>Heart failure</Chip></div>
          <svg viewBox="0 0 330 74" className="h-auto w-full" role="img" aria-label="Score by item"><title>{`Glasgow-Blatchford score ${s} of 23`}</title><rect x={5} y={24} width={320} height={20} rx={5} fill="hsl(var(--muted))" />{Object.entries(parts).map(([p, v], i) => { const a = x; x += v; return v ? <g key={p}><rect x={5 + (a / 23) * 320} y={24} width={(v / 23) * 320 - 1.5} height={20} rx={3} fill={`hsl(${HUES[i]} 65% 48%)`} />{v > 1 && <text x={5 + ((a + v / 2) / 23) * 320} y={38} fontSize={11} fontWeight={700} fill="#fff" textAnchor="middle">{v}</text>}</g> : null; })}<path d={`M${5 + (1.5 / 23) * 320},18 V50`} stroke={GREEN} strokeWidth={2.5} /><text x={5} y={13} fontSize={11} fill="currentColor">home</text><path d={`M${5 + (12 / 23) * 320},18 V50`} stroke={VIOLET} strokeWidth={2} strokeDasharray="4 3" /><text x={5 + (12 / 23) * 320} y={13} fontSize={11} textAnchor="middle" fill="currentColor">12: timing trial</text><text x={5} y={64} fontSize={11} fill="currentColor">0</text><text x={325} y={64} fontSize={11} textAnchor="end" fill="currentColor">23</text></svg>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">{Object.entries(parts).map(([p, v], i) => <span key={p} className={v ? 'font-semibold' : 'text-muted-foreground'}><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: `hsl(${HUES[i]} 65% 48%)` }} />{PART[p]} {v}</span>)}</div>
          <div className="grid gap-3 md:grid-cols-2">
            <Verdict tone={s <= 1 ? 'ok' : s >= 12 ? 'stop' : 'warn'} title={`Score ${s}: ${s <= 1 ? 'home, clinic scope' : s >= 12 ? 'high risk: resuscitate, scope within 24 hours' : 'stay, scope within 24 hours'}`}>{s <= 1 ? 'In 3,012 patients 19% scored 0 or 1. 0.4% of them died and 1.4% needed treatment by scope. Check: no other reason to stay, someone at home, a way back.' : s >= 12 ? 'Rushing to scope within 6 hours did not help at 12 or more: 30-day deaths 8.9 against 6.6%. Suspected varices: within 12 hours.' : 'Hold NSAIDs and anticoagulants, blood type, repeat hemoglobin.'}</Verdict>
            <div className="rounded-xl border p-3"><div className="mb-1 text-xs font-semibold">Needs treatment by scope</div>{bands.map((b) => <div key={b.l} className={cn('mb-1 grid grid-cols-[72px_1fr_44px] items-center gap-2 text-xs', b.on && 'font-bold')}><span>{b.l}</span><span className="h-2.5 rounded-full bg-muted"><span className="block h-2.5 rounded-full" style={{ width: `${b.v === null ? 0 : Math.max(2, (b.v / 40) * 100)}%`, background: b.on ? RED : BLUE }} /></span><span className="text-right tabular-nums">{b.v === null ? 'between' : `${b.v.toFixed(b.v < 10 ? 1 : 0)}%`}</span></div>)}<p className="mt-1 text-[11px] text-muted-foreground">First bar measured. Last bar worked out from 19% overall, sensitivity 80% and specificity 57% at 7 or more.</p></div>
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2"><Slider label="Age" value={o.age} min={18} max={98} onChange={(v) => ok({ age: v })} /><Slider label="Hemoglobin" value={o.hb} min={4} max={18} step={0.1} unit=" g/dL" onChange={(v) => ok({ hb: v })} /><Slider label="Systolic pressure" value={o.sbp} min={60} max={200} unit=" mmHg" onChange={(v) => ok({ sbp: v })} /><Slider label="Pulse" value={o.hr} min={45} max={160} onChange={(v) => ok({ hr: v })} /></div>
          <div className="flex flex-wrap gap-1.5"><Chip on={o.male} onClick={() => ok({ male: !o.male })}>{o.male ? 'Man' : 'Woman'} (tap to change)</Chip><Chip on={o.before} onClick={() => ok({ before: !o.before })}>Earlier stay for the same bleed</Chip></div>
          <Gauge v={k} max={34} label={`Oakland score ${k}`} zones={[{ to: 8.5, hue: 150, l: '0 to 8' }, { to: 14.5, hue: 40, l: '9 to 14' }, { to: 34, hue: 350, l: '15 and up' }]} />
          <Verdict tone={o.sbp < 90 || o.hr > o.sbp ? 'stop' : k <= 8 ? 'ok' : k <= 14 ? 'warn' : 'stop'} title={o.sbp < 90 || o.hr > o.sbp ? 'Unstable: no score. CT angiography now' : `Score ${k}: ${k <= 8 ? 'low risk, home is reasonable' : k <= 14 ? 'middle: watch, repeat hemoglobin' : 'admit'}`}>{o.sbp < 90 || o.hr > o.sbp ? 'Think of a fast upper bleed as well. Embolization within 90 minutes of a positive scan.' : k <= 8 ? 'In 8,283 US emergency patients 8 or less was 97% sensitive for trouble; 4.9% still had an event, mostly a transfusion.' : k <= 14 ? 'Event rate was 12.0% at 11 to 14 and about 6% at 9 to 10.' : 'Event rate 51.7%. Colonoscopy in the hospital, not necessarily in the first 24 hours.'}</Verdict>
          <Note>The version without the rectal exam item, as tested in the emergency department study. Still do the exam: it finds the fissure and the melena.</Note>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 3b. bleeding run (showpiece) ───────────── */
const ACT: { a: BleedAct; l: string }[] = [{ a: 'blood', l: '1 unit red cells' }, { a: 'saline', l: '500 mL crystalloid' }, { a: 'octreo', l: 'Octreotide 50 mcg + 50/h' }, { a: 'abx', l: 'Ceftriaxone 1 g' }, { a: 'ppi', l: 'Pantoprazole 80 mg' }, { a: 'plasma', l: 'Plasma' }, { a: 'txa', l: 'Tranexamic acid' }, { a: 'scope', l: 'Call the scope team' }];
const SAY: Record<BleedAct, (b: Bleed) => string> = {
  blood: (b) => (hbNow(b) > 9 ? 'Hemoglobin is above 9: this unit adds portal pressure, not safety.' : 'Volume and oxygen carriers.'), saline: (b) => (b.clear > 1500 ? 'Too much: it dilutes cells and clotting factors.' : 'Buys minutes while blood comes.'),
  octreo: (b) => (b.kind === 'varix' ? 'Flow to the varices falls over the next minutes.' : 'No use in an ulcer, no harm while you do not know.'), abx: (b) => (b.kind === 'varix' ? 'Prevents infection and early rebleeding in cirrhosis.' : 'Only for cirrhosis.'), ppi: (b) => (b.kind === 'ulcer' ? 'Reasonable. The proven effect comes after the scope.' : 'Does not treat varices.'),
  plasma: () => 'A volume load. INR in cirrhosis does not measure bleeding risk.', txa: () => 'No fewer deaths in 12,009 patients, more vein clots.', scope: () => 'Team called: scope in 45 minutes. Resuscitate until then.',
};
function BleedPic({ b }: { b: Bleed }) {
  const lvl = clamp(b.lost / 3500, 0.05, 1); const y = 168 - 64 * lvl; const run = bleedRate(b) > 0;
  return (
    <svg viewBox="0 0 220 200" className="mx-auto h-auto w-full max-w-[260px]" role="img" aria-label="Gullet and stomach, cut open"><title>{b.kind === 'varix' ? 'Varices at the end of the gullet' : 'Ulcer in the first part of the bowel'}</title>
      <path d="M84,4 V70 C84,86 76,92 66,104 C46,126 56,172 96,178 C132,184 160,164 168,142 C174,128 190,126 204,130 V112 C186,106 166,110 154,124 C146,134 138,130 138,112 C138,92 112,88 108,70 V4Z" fill="hsl(345 40% 80%)" stroke="hsl(345 35% 45%)" strokeWidth={3} />
      <clipPath id="ab-stomach"><path d="M84,70 C84,86 76,92 66,104 C46,126 56,172 96,178 C132,184 160,164 168,142 L138,112 C138,92 112,88 108,70Z" /></clipPath>
      <g clipPath="url(#ab-stomach)"><rect x={40} y={y} width={140} height={120} fill="hsl(356 70% 34%)" /></g>
      {b.kind === 'varix' ? <g fill="none" stroke="hsl(255 45% 48%)" strokeWidth={5} strokeLinecap="round"><path d="M90,28 q7,8 0,16 q-6,8 1,17 q5,6 1,12" /><path d="M102,32 q-6,9 1,17 q5,8 -1,20" /></g> : <g><path d="M164,112 l8,9 l9,-8Z" fill="hsl(48 70% 60%)" stroke="hsl(10 60% 40%)" strokeWidth={2} /></g>}
      {b.kind === 'varix' && b.stopped && <g fill="none" stroke="#111" strokeWidth={3}><ellipse cx={92} cy={60} rx={6} ry={3} /><ellipse cx={102} cy={48} rx={6} ry={3} /></g>}{b.kind === 'ulcer' && b.stopped && <path d="M168,106 v12 M175,106 v12" stroke="#9aa3ab" strokeWidth={3} />}
      {run && (b.kind === 'varix' ? <path d={`M96,64 C98,80 96,100 98,${Math.max(100, y)}`} stroke="hsl(356 80% 42%)" strokeWidth={4 + bleedRate(b) / 5} fill="none" strokeLinecap="round" /> : <path d={`M172,120 C160,128 150,144 136,${Math.max(140, y)}`} stroke="hsl(356 80% 42%)" strokeWidth={3 + bleedRate(b) / 5} fill="none" strokeLinecap="round" />)}
      <g fontSize={11} fill="currentColor"><text x={4} y={26}>{b.kind === 'varix' ? 'varices' : 'gullet'}</text><text x={6} y={194}>stomach</text>{b.kind === 'ulcer' && <text x={178} y={100}>ulcer</text>}</g>
    </svg>
  );
}
interface RunState { b: Bleed; log: { m: number; t: string }[]; hb: { m: number; v: number }[]; trace: [number, number][]; done: boolean }
const start = (kind: BleedKind): RunState => { const b = newBleed(kind); return { b, log: [{ m: 0, t: 'Vomited about 1.5 L in all. First sample sent.' }], hb: [{ m: 0, v: round(hbNow(b), 1) }], trace: [[0, hbNow(b)]], done: false }; };
function BleedRun() {
  const [kind, setKind] = useState<BleedKind>('varix'); const [s, setS] = useState<RunState>(() => start('varix'));
  const clock = useClock({ rate: 1, max: 100000 }); const [seen, setSeen] = useState(0);
  const goes = clock.running && !s.done; const dt = clock.t - seen;
  const advance = (cur: RunState, min: number): RunState => { let b = cur.b; const n = Math.max(1, Math.ceil(min / 2)); for (let i = 0; i < n; i++) b = stepBleed(b, min / n); const log = [...cur.log]; if (!cur.b.stopped && b.stopped) log.push({ m: b.min, t: kind === 'varix' ? 'Scope: varices banded. Bleeding stopped.' : 'Scope: ulcer clipped and injected. Bleeding stopped.' }); if (!cur.b.dead && b.dead) log.push({ m: b.min, t: 'Pulse lost.' }); return { ...cur, b, log, trace: [...cur.trace, [b.min, hbNow(b)] as [number, number]].slice(-160), done: b.dead || b.min >= 180 }; };
  // the clock runs in real seconds; every second moves the patient by 2 minutes
  if (goes && dt >= 0.5) { setSeen(clock.t); setS(advance(s, Math.min(4, dt * 2))); }
  const act = (a: BleedAct) => { if (s.done) return; const b = actBleed(s.b, a); setS({ ...s, b, log: [...s.log, { m: s.b.min, t: `${ACT.find((x) => x.a === a)!.l}. ${SAY[a](s.b)}` }] }); };
  const reset = (k: BleedKind) => { setKind(k); setS(start(k)); clock.reset(); setSeen(0); };
  const { b } = s; const v = bleedVitals(b); const last = s.hb[s.hb.length - 1]; const over = b.units >= 3 && hbNow(b) > 9.5;
  const checks = [{ ok: !b.dead, t: 'Alive at the end' }, { ok: b.stopped, t: 'Bleeding stopped by scope' }, { ok: kind === 'ulcer' || (b.octreo >= 0 && b.octreo <= 30), t: 'Octreotide within 30 minutes (varices)' }, { ok: kind === 'ulcer' || b.abx, t: 'Ceftriaxone given (varices)' }, { ok: hbNow(b) <= 9.5 || b.units < 2, t: 'Not overtransfused' }, { ok: !b.txa && b.plasma === 0, t: 'No tranexamic acid, no plasma' }, { ok: b.clear <= 1500, t: 'Crystalloid 1.5 L or less' }].filter((c) => kind === 'varix' || !c.t.includes('varices'));
  const X = Math.max(60, Math.ceil(b.min / 30) * 30);
  return (
    <Frame id="bleed-run" title="Run the bleed" sub="An 80 kg adult. One second is two minutes. Give, wait, look again." src={['ab-varix', 'ab-villa', 'ab-haltit', 'ab-acgu', 'ab-lau', 'ab-ulcer']}>
      <div className="mb-3"><Segmented label="Who is bleeding" value={kind} options={[{ v: 'varix', l: 'Yellow eyes, big belly' }, { v: 'ulcer', l: 'Daily ibuprofen' }]} onChange={reset} /></div>
      <div className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
        <div className="min-w-0 space-y-2">
          <Monitor v={v} alarm={{ hr: v.hr > 120, bp: v.sbp < 90 }} pulse={!b.dead} />
          <div className="flex flex-wrap items-center gap-2"><Button variant="soft" disabled={s.done} onClick={() => clock.setRunning(!clock.running)}>{goes ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Run</>}</Button><Button variant="outline" disabled={s.done} onClick={() => setS(advance(s, 15))}>+15 min</Button><Button variant="outline" onClick={() => reset(kind)}><RotateCcw className="h-4 w-4" /> New</Button><span className="text-sm font-semibold tabular-nums">{Math.floor(b.min)} min</span></div>
          <div className="flex flex-wrap gap-1.5">{ACT.map((x) => <Chip key={x.a} on={(x.a === 'octreo' && b.octreo >= 0) || (x.a === 'abx' && b.abx) || (x.a === 'ppi' && b.ppi) || (x.a === 'scope' && b.scopeAt >= 0) || (x.a === 'txa' && b.txa)} disabled={s.done} onClick={() => act(x.a)}>{x.l}</Chip>)}<Chip on={false} disabled={s.done} onClick={() => setS({ ...s, hb: [...s.hb, { m: b.min, v: round(hbNow(b), 1) }], log: [...s.log, { m: b.min, t: `Hemoglobin ${hbNow(b).toFixed(1)} g/dL.` }] })}>Repeat hemoglobin</Chip></div>
        </div>
        <div className="min-w-0"><BleedPic b={b} /><div className="mt-2 grid grid-cols-3 gap-2"><Stat label="Last Hb" value={last.v.toFixed(1)} tone={last.v < 7 ? RED : undefined} /><Stat label="Red cells" value={`${b.units} u`} /><Stat label="Lost" value={`${(b.lost / 1000).toFixed(1)} L`} /></div></div>
      </div>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><Plot h={170} x={[0, X]} y={[4, 14]} xTicks={[0, X / 2, X]} yTicks={[4, 7, 9, 14]} xLabel="minutes" yLabel="hemoglobin" title="Hemoglobin over time">{(sx, sy) => <><rect x={sx(0)} width={sx(X) - sx(0)} y={sy(9)} height={sy(7) - sy(9)} fill={GREEN} opacity={0.16} /><path d={pathOf(s.trace.map(([m, h]) => [m, clamp(h, 4, 14)] as [number, number]), sx, sy)} fill="none" stroke={RED} strokeWidth={2} />{s.hb.map((p, i) => <circle key={i} cx={sx(p.m)} cy={sy(clamp(p.v, 4, 14))} r={4.5} fill={VIOLET} stroke="#fff" />)}</>}</Plot><p className="text-xs text-muted-foreground">Red line: true value. Violet dots: samples you sent. Green band: 7 to 9, the range for varices.</p></div>
        <ol className="max-h-44 space-y-1 overflow-y-auto rounded-xl bg-muted/60 p-2.5 text-xs" aria-live="polite">{[...s.log].reverse().map((l, i) => <li key={`${s.log.length - i}`}><b className="tabular-nums">{Math.floor(l.m)} min</b> {l.t}</li>)}</ol>
      </div>
      <div className="mt-3">{b.dead ? <Verdict tone="stop" title="He bled to death">Shock needs blood by the circulation, whatever the first hemoglobin says. Start again: 2 units early, call the scope team in the first minutes.</Verdict> : s.done || b.stopped ? <Verdict tone={checks.every((c) => c.ok) ? 'ok' : 'warn'} title={`Debrief: ${checks.filter((c) => c.ok).length} of ${checks.length}`}><ul className="space-y-0.5">{checks.map((c) => <li key={c.t}>{c.ok ? '✓' : '✗'} {c.t}</li>)}</ul></Verdict> : <Verdict tone={v.sbp < 90 ? 'stop' : over ? 'warn' : 'info'} title={v.sbp < 90 ? 'Shock: give blood, ignore the hemoglobin' : over ? 'Overtransfused' : v.sbp > 104 ? 'Out of shock: now the limit of 7 applies' : 'On the edge: look again in minutes'}>{over && kind === 'varix' ? 'Watch the bleeding get faster: fuller veins, higher portal pressure. In the trial rebleeding was 16% with the higher limit and 10% with 7.' : 'The first hemoglobin was near normal because whole blood was lost. It falls as fluid moves in.'}</Verdict>}</div>
      <Note>A teaching model, not a prediction: rates and volumes are chosen to show the direction of each effect. Real scoping needs a protected airway in a drowsy patient (see Intubation).</Note>
    </Frame>
  );
}

/* ───────────── 3c. child with blood ───────────── */
const KID_AGE = ['1 day', '3 days', '2 weeks', '2 months', '5 months', '9 months', '18 months', '3 years', '5 years', '8 years', '12 years', '16 years'];
const KID_KG = [3.4, 3.3, 3.6, 5, 7.2, 9, 11, 14, 18, 25, 40, 60]; // typical weights, for the dose line
interface KidCause { n: string; w: number[]; look: 'red' | 'streak' | 'jelly' | 'black' | 'brick' | 'mucus'; ill: boolean; pain: boolean; next: string }
const KID: KidCause[] = [
  { n: 'Swallowed maternal blood', w: [3, 3, 1.6, 0.8, 0.3, 0, 0, 0, 0, 0, 0, 0], look: 'black', ill: false, pain: false, next: 'Apt test; look at the mother’s nipples.' },
  { n: 'Vitamin K deficiency', w: [1.4, 2, 1.6, 1.4, 0.4, 0, 0, 0, 0, 0, 0, 0], look: 'red', ill: true, pain: false, next: 'Was vitamin K given at birth? Clotting tests, vitamin K IV, look for bleeding in the head.' },
  { n: 'Twisted midgut', w: [2, 3, 2.4, 1.2, 0.7, 0.5, 0.4, 0.3, 0.2, 0.2, 0.1, 0.1], look: 'red', ill: true, pain: true, next: 'Green vomit or a gray baby: surgeon and contrast study at once.' },
  { n: 'Milk protein colitis', w: [0, 0.3, 2, 3, 2.6, 1.4, 0.3, 0, 0, 0, 0, 0], look: 'mucus', ill: false, pain: false, next: 'Well, gaining weight: take cow’s milk out of the feeds or the mother’s diet, follow up.' },
  { n: 'Anal fissure', w: [0, 0, 0.6, 1.4, 2, 2.4, 3, 3, 2.6, 2, 1.4, 1.2], look: 'streak', ill: false, pain: true, next: 'See the crack yourself. Soften the stool.' },
  { n: 'Intussusception', w: [0, 0, 0.2, 0.7, 2.6, 3, 1.8, 0.7, 0.3, 0.2, 0.1, 0.1], look: 'jelly', ill: true, pain: true, next: 'Ultrasound now. Jelly stool is late.' },
  { n: 'Meckel diverticulum', w: [0, 0, 0.1, 0.5, 1, 1.6, 2.8, 2.2, 1.2, 0.8, 0.5, 0.4], look: 'brick', ill: false, pain: false, next: 'Line, crossmatch, technetium scan (80% sensitive), surgeon.' },
  { n: 'Infection (Shigella, STEC and others)', w: [0, 0.2, 0.5, 0.8, 1.2, 1.4, 2, 2, 2, 2, 1.8, 1.8], look: 'mucus', ill: true, pain: true, next: 'Stool tests. Suspected STEC: no antibiotics, watch platelets, creatinine and urine.' },
  { n: 'Polyp', w: [0, 0, 0, 0, 0, 0.2, 1.2, 2.4, 2.8, 2.2, 1.2, 0.8], look: 'streak', ill: false, pain: false, next: 'Painless, comes and goes: clinic colonoscopy.' },
  { n: 'Inflammatory bowel disease', w: [0, 0, 0, 0, 0, 0, 0.2, 0.4, 0.7, 1.4, 2.6, 3], look: 'mucus', ill: true, pain: true, next: 'Weeks of diarrhea, weight loss: blood count, CRP, stool calprotectin, gastroenterology.' },
  { n: 'Ulcer, gastritis or retching tear', w: [0.4, 0.4, 0.4, 0.4, 0.4, 0.5, 0.7, 1, 1.2, 1.6, 2.2, 2.6], look: 'black', ill: false, pain: true, next: 'NSAIDs? Acid blocker, scope if the hemoglobin falls.' },
  { n: 'Varices', w: [0, 0, 0, 0.2, 0.4, 0.5, 0.8, 1, 1, 1, 1, 1], look: 'black', ill: true, pain: false, next: 'Big spleen, old umbilical line, liver disease: octreotide, antibiotic, scope.' },
];
const LOOK: Record<KidCause['look'], string> = { red: 'fresh red', streak: 'red streak on formed stool', jelly: 'red jelly, blood with mucus', black: 'black, sticky', brick: 'much dark red blood', mucus: 'flecks of blood in mucus' };
function Stool({ look }: { look: KidCause['look'] }) {
  const base = look === 'black' ? 'hsl(20 20% 13%)' : look === 'brick' ? 'hsl(2 60% 32%)' : look === 'red' ? 'hsl(356 75% 42%)' : look === 'jelly' ? 'hsl(350 60% 42%)' : look === 'streak' ? 'hsl(30 45% 38%)' : 'hsl(44 55% 52%)';
  return <svg viewBox="0 0 120 84" className="h-auto w-full max-w-[150px]" role="img" aria-label={LOOK[look]}><title>{`Stool: ${LOOK[look]}`}</title><path d="M6,14 C30,26 90,26 114,14 L100,76 C76,68 44,68 20,76Z" fill="#fbfbf8" stroke="#9aa3ab" strokeWidth={1.6} /><path d={blob(60, 48, 21, look === 'brick' || look === 'red' ? 0.5 : 0.3, 7, 1.35)} fill={base} />{look === 'streak' && <path d="M40,42 q20,-9 40,3" stroke="hsl(356 80% 45%)" strokeWidth={4} fill="none" strokeLinecap="round" />}{look === 'mucus' && [[46, 44], [60, 54], [72, 42], [66, 48]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3 - (i % 2)} fill="hsl(356 75% 42%)" />)}{look === 'jelly' && <path d={blob(56, 44, 9, 0.3, 3, 1.5)} fill="#fff" opacity={0.28} />}</svg>;
}
function ChildBlood() {
  const [a, setA] = useState(6); const [ill, setIll] = useState(false); const [pain, setPain] = useState(false); const [much, setMuch] = useState(true); const [pick, setPick] = useState<string | null>(null);
  const list = KID.map((k) => ({ k, w: k.w[a] * (ill ? (k.ill ? 1.5 : 0.45) : k.ill ? 0.6 : 1.15) * (pain ? (k.pain ? 1.4 : 0.5) : k.pain ? 0.6 : 1.3) * (much ? (['brick', 'red', 'black'].includes(k.look) ? 1.5 : 0.45) : k.look === 'brick' ? 0.5 : 1) })).filter((x) => x.w > 0.5).sort((x, y) => y.w - x.w).slice(0, 5);
  const cur = list.find((x) => x.k.n === pick) ?? list[0]; const top = list[0]?.w || 1; const kg = KID_KG[a]; const oct = octreotide(kg, true);
  return (
    <Frame id="child-blood" title="Blood in a child: age is the first clue" sub="Slide the age. Then say how the child looks." src={['ab-ugichild', 'ab-meckel', 'ab-child', 'ab-rch', 'ab-nhschild']}>
      <Presets onPick={(v: [number, boolean, boolean, boolean]) => { setA(v[0]); setIll(v[1]); setPain(v[2]); setMuch(v[3]); setPick(null); }} items={[{ l: 'Pink newborn', v: [0, false, false, false] }, { l: 'Gray, 3 days', v: [1, true, true, true] }, { l: 'Waves of pain, 9 months', v: [5, true, true, false] }, { l: 'Full red diaper, 18 months', v: [6, false, false, true] }]} />
      <Slider label="Age step" value={a} min={0} max={KID_AGE.length - 1} onChange={(v) => { setA(v); setPick(null); }} hint={`Now: ${KID_AGE[a]}`} />
      <div className="mt-2 grid gap-2 sm:grid-cols-3"><Toggle label="Looks ill" on={ill} onChange={setIll} /><Toggle label="In pain" on={pain} onChange={setPain} /><Toggle label="A lot of blood" on={much} onChange={setMuch} /></div>
      <div className="mt-3 grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0 space-y-1.5"><div className="text-sm font-semibold">{KID_AGE[a]}: most likely first</div>{list.map(({ k, w }) => <button key={k.n} type="button" aria-pressed={cur?.k.n === k.n} onClick={() => setPick(k.n)} className={cn('block w-full rounded-xl border p-2 text-left text-sm', cur?.k.n === k.n ? 'border-primary bg-primary/10' : 'hover:bg-muted')}><span className="font-medium">{k.n}</span><span className="mt-1 block h-1.5 rounded-full bg-muted"><span className="block h-1.5 rounded-full" style={{ width: `${Math.round((w / top) * 100)}%`, background: k.ill ? RED : BLUE }} /></span></button>)}</div>
        {cur && <div className="min-w-0 space-y-2" aria-live="polite"><div className="flex items-center gap-3"><Stool look={cur.k.look} /><span className="text-sm">{LOOK[cur.k.look]}</span></div><Verdict tone={cur.k.ill || much ? 'warn' : 'info'} title={cur.k.n}>{cur.k.next}</Verdict></div>}
      </div>
      {(ill || much) && <div className="mt-3"><Verdict tone="stop" title="Treat the loss while you search">Two lines, crossmatch, 10 mL/kg and look again, then red cells. Pressure falls last in a child: go by pulse, skin and mind. At {kg} kg: fluid {Math.round(kg * 10)} mL a step; if varices are likely, octreotide {oct.bolus} mcg over 5 minutes, then {oct.lo} to {oct.hi} mcg an hour.</Verdict></div>}
      <Note>Bars are teaching weights, not measured shares. Red bars mark causes that usually make a child ill. Iron, bismuth and red food color the stool without blood.</Note>
    </Frame>
  );
}

/* ───────────── 4a. blocked bowel (showpiece) ───────────── */
const SMALL: [number, number][] = [[150, 50], [120, 92], [92, 106], [206, 108], [222, 121], [206, 134], [92, 134], [78, 147], [92, 160], [206, 160], [222, 173], [206, 186], [146, 188], [100, 191], [84, 206], [74, 220], [64, 232]];
const LARGE: [number, number, number][] = [[52, 240, 1], [44, 204, 1], [42, 152, 0.9], [48, 100, 0.8], [90, 80, 0.68], [150, 84, 0.62], [210, 80, 0.68], [254, 100, 0.76], [258, 152, 0.74], [254, 204, 0.72], [236, 244, 0.62], [200, 258, 0.6], [164, 250, 0.55], [152, 284, 0.5]];
const LEVELS: { v: Level; l: string }[] = [{ v: 'high', l: 'High small bowel' }, { v: 'low', l: 'Low small bowel' }, { v: 'colonShut', l: 'Colon, valve holds' }, { v: 'colonOpen', l: 'Colon, valve leaks' }];
function GutDraw({ level, loop, h }: { level: Level; loop: boolean; h: number }) {
  const s = blockState(level, loop, h); const stop = level === 'high' ? 5 : level === 'low' ? 14 : 99; const inLoop = (i: number) => loop && level !== 'colonShut' && level !== 'colonOpen' && (level === 'high' ? i >= 5 && i <= 8 : i >= 9 && i <= 12); const end = loop ? (level === 'high' ? 5 : 9) : stop;
  const w = (i: number) => (stop === 99 ? s.small : i <= end ? s.small : inLoop(i) ? 2.4 + 2.6 * clamp(h / 8, 0, 1) : 1.4) * 4.9;
  const small = SMALL.map(([x, y], i) => [x, y, w(i)] as P3); const cut = Math.min(end, SMALL.length - 1); const a = tube(small.slice(0, stop === 99 ? undefined : cut + 1)), rest = stop === 99 ? null : tube(small.slice(loop ? (level === 'high' ? 8 : 12) : cut)); const mid = loop && stop !== 99 ? tube(small.slice(level === 'high' ? 5 : 9, level === 'high' ? 9 : 13)) : null;
  const cs = stop === 99; const lg = LARGE.map(([x, y, k], i) => [x, y, (cs ? (i <= 10 ? s.colon : 1.8) : s.colon) * 3.3 * k] as P3); const L1 = tube(cs ? lg.slice(0, 12) : lg), L2 = cs ? tube(lg.slice(11)) : null;
  const wide = s.small > 3 && !(cs && level === 'colonShut'); const bad = s.danger; const hueBad = `hsl(${350 - bad * 60} ${55 - bad * 15}% ${62 - bad * 34}%)`; const X = cs ? [200, 258] : SMALL[level === 'high' ? 5 : 14]; const X2 = loop && !cs ? SMALL[level === 'high' ? 8 : 12] : null; const X0 = loop && !cs ? SMALL[level === 'high' ? 5 : 9] : X;
  const cross = ([x, y]: number[]) => <g key={`${x}-${y}`} stroke={RED} strokeWidth={4.5} strokeLinecap="round"><path d={`M${x - 8},${y - 8} l16,16 M${x + 8},${y - 8} l-16,16`} /></g>;
  return (
    <svg viewBox="0 0 300 300" className="mx-auto h-auto w-full max-w-sm" role="img" aria-label="Stomach, small bowel and colon"><title>{`Gut after ${h} hours: small bowel ${s.small} cm, colon ${s.colon} cm`}</title>
      <ellipse cx={150} cy={160} rx={132 + 14 * s.swell} ry={138} fill="hsl(var(--muted))" stroke="currentColor" strokeOpacity={0.35} />
      <path d={L1.d} fill={cs ? (bad > 0.4 ? hueBad : 'hsl(24 46% 62%)') : 'hsl(24 40% 66%)'} stroke="hsl(24 30% 36%)" strokeWidth={1.3} /><path d={folds(L1, 4, false)} stroke="hsl(24 30% 36%)" strokeWidth={1.2} opacity={0.75} />{L2 && <path d={L2.d} fill="hsl(24 40% 66%)" stroke="hsl(24 30% 36%)" strokeWidth={1.2} />}
      <path d="M128,8 C168,2 190,18 184,40 C178,58 158,62 146,54 C138,48 144,38 152,36 C140,34 126,24 128,8Z" fill="hsl(345 45% 72%)" stroke="hsl(345 35% 42%)" strokeWidth={1.5} transform={`translate(150 34) scale(${(1 + (s.vomiting ? 0.1 : 0)).toFixed(2)}) translate(-150 -34)`} />
      {rest && <path d={rest.d} fill="hsl(18 45% 78%)" stroke="hsl(18 30% 42%)" strokeWidth={1} />}
      <path d={a.d} fill={wide ? 'hsl(14 58% 66%)' : 'hsl(18 55% 76%)'} stroke="hsl(18 35% 36%)" strokeWidth={1.2} />{wide && <path d={folds(a, 3, true)} stroke="hsl(18 35% 36%)" strokeWidth={1} opacity={0.6} />}
      {mid && <path d={mid.d} fill={hueBad} stroke="#2a1414" strokeWidth={1.8} />}
      {[X0, ...(X2 ? [X2] : [])].map((p) => cross(p as number[]))}
      {bad > 0.6 && <g>{[[110, 268], [186, 272], [140, 276]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx={14} ry={5} fill={BLUE} opacity={0.4} />)}<text x={100} y={292} fontSize={11} fill="currentColor">free fluid</text></g>}
    </svg>
  );
}
function BowelBlock() {
  const [level, setLevel] = useState<Level>('low'); const [loop, setLoop] = useState(false); const [h, setH] = useState(18); const colon = level === 'colonShut' || level === 'colonOpen'; const lp = loop && !colon; const s = blockState(level, lp, h); const cut = s.danger > 0.45;
  const film: FilmDx = colon && s.colon > 6 ? 'lbo' : !colon && s.small > 3 ? 'sbo' : 'normal';
  return (
    <Frame id="bowel-block" title="Block the bowel and watch" sub="Choose the place, tie off a loop, run the hours." src={['ab-sbo', 'ab-films', 'ab-sbous', 'ab-hernia', 'ab-volvulus']}>
      <Presets onPick={(v: [Level, boolean, number]) => { setLevel(v[0]); setLoop(v[1]); setH(v[2]); }} items={[{ l: 'Old scar, day 1', v: ['low', false, 20] }, { l: 'Loop under a band', v: ['low', true, 11] }, { l: 'Vomits at once', v: ['high', false, 5] }, { l: 'Colon cancer, day 3', v: ['colonShut', false, 66] }]} />
      <div className="mb-3 grid gap-3 sm:grid-cols-2"><Segmented label="Where" value={level} options={LEVELS} onChange={setLevel} /><Slider label="Hours since the block" value={h} min={0} max={72} unit=" h" onChange={setH} /></div>
      {!colon && <div className="mb-3 max-w-sm"><Toggle label="Closed loop" hint="Blocked at both ends: twist, band or hernia" on={loop} onChange={setLoop} /></div>}
      <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
        <div className="min-w-0"><GutDraw level={level} loop={lp} h={h} /></div>
        <div className="min-w-0 space-y-2">
          <div className="grid grid-cols-3 gap-2"><Stat label="Small bowel" value={`${s.small} cm`} tone={s.small > 3 ? RED : undefined} /><Stat label="Colon" value={`${s.colon} cm`} tone={s.colon > 6 ? RED : undefined} /><Stat label="Pulse" value={s.hr} tone={s.hr > 110 ? RED : undefined} /><Stat label="Temp" value={`${s.temp}°C`} tone={s.temp >= 38 ? RED : undefined} /><Stat label="Lactate" value={s.lactate.toFixed(1)} tone={s.lactate > 2 ? RED : undefined} /><Stat label="Belly" value={s.swell > 0.55 ? 'tight' : s.swell > 0.25 ? 'fuller' : 'flat'} /></div>
          <p className="rounded-xl bg-muted/60 p-2 text-sm"><b>Vomit:</b> {s.vomit}. <b>Pain:</b> {cut ? 'constant' : 'in waves'}. <b>Fluid lost to the gut:</b> {s.dry > 0.5 ? 'a lot' : s.dry > 0.2 ? 'some' : 'little'}.</p>
          <div className="mx-auto max-w-[190px]"><BellyFilm dx={film} levels={3 + Math.round(s.small - 3)} title={film === 'normal' ? 'Film now: no wide loop' : 'Film now: wide loops'} /></div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={cut ? 'stop' : lp ? 'stop' : film === 'normal' ? 'info' : 'warn'} title={cut ? 'Blood supply failing: operate now' : lp ? 'Closed loop: surgery without delay' : film === 'normal' ? 'Too early for the film, not for the story' : colon ? 'Large bowel obstruction: CT and surgeon' : 'Simple obstruction: a trial without surgery is fair'}>{cut ? 'Constant pain, fever, fast pulse, lactate. Exam alone finds only 48% of these; CT is about 90% accurate.' : lp ? 'No exit at either end. CT: two transition points close together, hazy mesentery. Do not wait for lactate.' : film === 'normal' ? 'A film finds about 70%. Bedside ultrasound does better: a negative scan cuts the odds to 0.04.' : level === 'colonShut' ? `The valve makes the colon a closed loop. Cecum above 9 cm is wide, above 12 cm feared. Now ${s.colon} cm.` : level === 'colonOpen' ? 'The colon empties back into the small bowel, so both are wide and it can look like ileus.' : 'Stomach tube, fluid, salts, pain relief, contrast by the tube. Contrast in the colon by 24 hours predicts success. Up to 72 hours while no danger sign appears.'}</Verdict></div>
      <Note>Speeds are drawn to teach the order of events, not measured in patients. The signs of a dying loop can stay silent: that is why the picture decides.</Note>
    </Frame>
  );
}

/* ───────────── 4b. starved bowel ───────────── */
const ISCHN: Record<Isch, { l: string; name: string; who: string; how: string; fix: string; wait: number }> = {
  embolus: { l: 'Clot from the heart', name: 'Embolus', who: 'Atrial fibrillation in nearly half, recent heart attack, sick valve', how: 'Sudden and terrible, then one loose stool. The first branches stay open, so the upper bowel often survives.', fix: 'Heparin, pull or open the clot, remove dead bowel, look again in a day or two.', wait: 1 },
  thrombus: { l: 'Old artery closes', name: 'Thrombosis', who: 'Smoker, artery disease, months of pain after meals, weight loss', how: 'Closes at the root of the vessel, so nearly the whole small bowel is at risk.', fix: 'Heparin, stent or bypass, remove dead bowel.', wait: 0.9 },
  vein: { l: 'Vein clot', name: 'Venous thrombosis', who: 'Clotting tendency, estrogen, cirrhosis, pancreatitis', how: 'Blood cannot leave. Dull pain over days, a swollen wall, bloody fluid.', fix: 'Heparin alone often works. Surgery for peritonitis.', wait: 0.35 },
  low: { l: 'Low flow', name: 'Low-flow type', who: 'Shock, vasopressors, dialysis, heart failure', how: 'The vessels are open but clamped down. The patient may be too ill to tell you.', fix: 'Treat the shock, cut vasopressors, dilate through the artery, remove dead bowel.', wait: 0.7 },
};
function VesselMap({ kind, h }: { kind: Isch; h: number }) {
  const hurt = clamp((h * ISCHN[kind].wait) / 12, 0, 1); const bad = `hsl(${350 - 70 * hurt} ${60 - 25 * hurt}% ${64 - 38 * hurt}%)`, good = 'hsl(18 58% 74%)'; const ven = kind === 'vein';
  const seg = (i: number) => (kind === 'embolus' ? i >= 2 : kind === 'low' ? i % 2 === 0 || i > 4 : true); const pts: [number, number][] = [[128, 58], [196, 70], [226, 104], [232, 144], [214, 182], [176, 206], [130, 210], [92, 192]]; const col = ven ? 'hsl(225 60% 50%)' : 'hsl(355 72% 48%)'; const cut = kind === 'thrombus' ? 0 : kind === 'embolus' ? 1 : 9;
  return (
    <svg viewBox="0 0 280 240" className="mx-auto h-auto w-full max-w-sm" role="img" aria-label="Main gut artery and vein with the small bowel around"><title>{`${ISCHN[kind].name}: bowel at risk after ${h} hours`}</title>
      <rect x={34} y={6} width={22} height={226} rx={8} fill={ven ? 'hsl(225 45% 42%)' : 'hsl(355 70% 50%)'} opacity={0.9} />
      {pts.slice(0, -1).map((p, i) => { const n = pts[i + 1]; const m = tube([[p[0], p[1], 21], [(p[0] + n[0]) / 2 + (i % 2 ? 6 : -4), (p[1] + n[1]) / 2 + (i % 2 ? -5 : 5), 23], [n[0], n[1], 21]]); return <path key={i} d={m.d} fill={seg(i) ? bad : good} stroke="hsl(18 35% 36%)" strokeWidth={1} />; })}
      <path d="M54,62 C84,76 110,96 128,128 C136,146 138,160 134,184" fill="none" stroke={col} strokeWidth={ven ? 10 : 8} strokeLinecap="round" opacity={0.95} />
      {[[82, 77, 122, 62], [106, 98, 188, 74], [116, 110, 220, 104], [126, 124, 226, 144], [133, 142, 208, 178], [137, 160, 172, 200], [135, 178, 130, 204], [134, 182, 96, 190]].map(([a, b, c, d], i) => <path key={i} d={`M${a},${b} Q${(a + c) / 2},${(b + d) / 2 - 8} ${c},${d}`} fill="none" stroke={col} strokeWidth={kind === 'low' ? 1.1 : 3} strokeDasharray={kind === 'low' ? '5 4' : undefined} opacity={!ven && i > cut - (kind === 'thrombus' ? 1 : 0) && kind !== 'low' ? 0.25 : 0.95} />)}
      {kind === 'thrombus' && <g><path d="M56,58 l14,6 l-4,9 l-12,-5Z" fill="#2b1512" stroke="#fff" /><text x={62} y={48} fontSize={11} fontWeight={700} fill="currentColor">closed at the root</text></g>}
      {kind === 'embolus' && <g><circle cx={112} cy={105} r={7.5} fill="#2b1512" stroke="#fff" /><text x={68} y={128} fontSize={11} fontWeight={700} fill="currentColor">clot</text></g>}
      {ven && <g><path d="M88,80 C110,96 124,118 130,138" stroke="#1a1f3a" strokeWidth={6} strokeLinecap="round" fill="none" /><g fontSize={11} fontWeight={700} fill="currentColor"><text x={62} y={128}>vein full</text><text x={62} y={141}>of clot</text></g></g>}
      {kind === 'low' && <text x={62} y={46} fontSize={11} fontWeight={700} fill="currentColor">open, but clamped down</text>}
      <text x={20} y={126} fontSize={11} fill="currentColor" transform="rotate(-90 20 122)" textAnchor="middle">{ven ? 'vein to the liver' : 'aorta'}</text><text x={270} y={228} fontSize={11} textAnchor="end" fill="currentColor">small bowel</text>
    </svg>
  );
}
function GutIschemia() {
  const [mode, setMode] = useState<'look' | 'quiz'>('look'); const [kind, setKind] = useState<Isch>('embolus'); const [h, setH] = useState(6); const q = useQuiz<Isch>(1); const c = useMemo(() => makeIsch(q.seed), [q.seed]);
  const lac = gutLactate(h, ISCHN[kind].wait); const I = ISCHN[kind];
  return (
    <Frame id="gut-ischemia" title="Four ways to starve the gut" sub="Same pain, four vessels. The scan is the same for all: CT angiography." src={['ab-ami', 'ab-amidx', 'ab-schoots']}>
      <Segmented value={mode} options={[{ v: 'look', l: 'Explore' }, { v: 'quiz', l: 'Name the kind' }]} onChange={setMode} label="Mode" />
      {mode === 'look' ? (
        <div className="mt-3 space-y-3">
          <Segmented value={kind} options={ISCH.map((v) => ({ v, l: ISCHN[v].l }))} onChange={setKind} label="Which kind" />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="min-w-0"><VesselMap kind={kind} h={h} /></div>
            <div className="min-w-0 space-y-2"><p className="text-sm"><b>{I.name}, {ISCH_DATA[kind].share} of cases.</b> {I.who}.</p><p className="text-sm">{I.how}</p><p className="text-sm"><b>Treatment:</b> {I.fix}</p>
              <Slider label="Hours of delay" value={h} min={0} max={24} unit=" h" onChange={setH} />
              <div className="grid grid-cols-2 gap-2"><Stat label="Lactate, typical" value={`${lac.toFixed(1)}`} tone={lac > 2 ? RED : undefined} /><Stat label="Risk of death, relative" value={`x ${delayFactor(h).toFixed(1)}`} tone={h >= 6 ? RED : undefined} /></div></div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="min-w-0"><Plot h={170} x={[0, 24]} y={[0, 10]} xTicks={[0, 6, 12, 18, 24]} yTicks={[0, 2, 5, 10]} xLabel="hours" yLabel="lactate mmol/L" title="Lactate by hour, drawn for teaching">{(sx, sy) => <><rect x={sx(0)} y={sy(2)} width={sx(24) - sx(0)} height={sy(0) - sy(2)} fill={GREEN} opacity={0.15} /><path d={pathOf(Array.from({ length: 49 }, (_, i) => [i / 2, Math.min(10, gutLactate(i / 2, I.wait))] as [number, number]), sx, sy)} fill="none" stroke={AMBER} strokeWidth={2.5} /><circle cx={sx(h)} cy={sy(Math.min(10, lac))} r={5} fill={RED} /></>}</Plot></div>
            <div className="min-w-0"><div className="mb-1 text-xs font-semibold">Deaths after surgery, by kind (3,692 patients, 1966 to 2002)</div>{ISCH.map((v) => <div key={v} className={cn('mb-1.5 grid grid-cols-[92px_1fr_40px] items-center gap-2 text-xs', v === kind && 'font-bold')}><span>{ISCHN[v].name}</span><span className="h-3 rounded-full bg-muted"><span className="block h-3 rounded-full" style={{ width: `${ISCH_DATA[v].death}%`, background: v === kind ? RED : BLUE }} /></span><span className="text-right tabular-nums">{Math.round(ISCH_DATA[v].death)}%</span></div>)}</div>
          </div>
          <Verdict tone={lac <= 2 ? 'stop' : 'warn'} title={lac <= 2 ? 'The lactate is normal, and the bowel is starving' : 'Now the lactate is high: bowel is dying'}>{lac <= 2 ? 'Lactate misses about 1 in 7. Pain far worse than the exam is the signal. CT angiography now, kidney injury or not.' : 'You could have scanned hours ago. CT angiography finds 94% with 95% specificity.'} Fluid, heparin by infusion, broad antibiotics, both surgeons.</Verdict>
        </div>
      ) : (
        <div className="mt-3 space-y-3"><p className="rounded-xl border-2 border-dashed p-3 text-sm font-medium">{c.text}</p><Guess q={q} options={ISCH.map((v) => ({ v, l: ISCHN[v].l }))} right={c.kind} ask="Which kind is most likely?" />{q.guess && <div className="fade-in space-y-2"><Verdict tone={q.guess === c.kind ? 'ok' : 'warn'} title={`${ISCHN[c.kind].name}: ${ISCH_DATA[c.kind].share} of cases`}>{ISCHN[c.kind].who}. {ISCHN[c.kind].how} <b>Treatment:</b> {ISCHN[c.kind].fix}</Verdict><VesselMap kind={c.kind} h={8} /><NextBtn onClick={q.next}>Next patient</NextBtn></div>}</div>
      )}
      <Note>The guideline puts mortality at twice as high for each 6 hours before the scan; the factor shown applies that rule. The lactate curve is a drawing. Rare in children: think of a twisted midgut, a stuck hernia or intussusception instead.</Note>
    </Frame>
  );
}

/* ───────────── 4c. aorta probe ───────────── */
const PXCM = 13; const CY = 112;
function AaaProbe() {
  const [seed, setSeed] = useState(1); const [lo, setLo] = useState(-2); const [hi, setHi] = useState(2); const [done, setDone] = useState(false); const [n, setN] = useState(0); const [good, setGood] = useState(0); const c = useMemo(() => makeAaa(seed), [seed]);
  const r = (c.cm * PXCM) / 2, li = r * c.lumen; const mine = round(hi - lo, 1); const near = Math.abs(mine - c.cm) <= 0.4; const k = aaaClass(c.cm, c.sex); const x = (v: number) => c.cx + v * PXCM; const circ = (cx: number, cy: number, q: number) => `M${cx - q},${cy} a${q},${q} 0 1 0 ${2 * q},0 a${q},${q} 0 1 0 ${-2 * q},0Z`;
  const lumenOnly = Math.abs(mine - c.cm * c.lumen) <= 0.4 && c.lumen < 0.8; const spine = Math.min(196, CY + r + 14);
  return (
    <Frame id="aaa-probe" title="Measure the aorta" sub="Set both markers on the OUTER walls, then check." src={['ab-svs', 'ab-rubano', 'ab-nice', 'ab-improve']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><Sector title={done ? `Aorta ${c.cm} cm` : 'Generated cross-section of the aorta'} depthCm={16} background="mid" overlay={<g><g stroke="#ffd166" strokeWidth={2}><path d={`M${x(lo)},${CY - 12} V${CY + 12}`} /><path d={`M${x(hi)},${CY - 12} V${CY + 12}`} /><path d={`M${x(lo)},${CY} H${x(hi)}`} strokeDasharray="3 4" /></g><text x={(x(lo) + x(hi)) / 2} y={CY - 16} fontSize={12} fontWeight={700} fill="#ffd166" textAnchor="middle">{`${mine} cm`}</text>{done && <path d={circ(c.cx, CY, r + 1.5)} fill="none" stroke="#4ade80" strokeWidth={2} strokeDasharray="5 3" />}</g>}>
          <Echo level="dark" d={blob(94, 66, 26, 0.4, 3, 1.6)} o={0.6} /><Echo level="bright" d={blob(206, 60, 16, 0.5, 6, 1.7)} o={0.35} />
          <Shadow x={c.cx} y={spine} w={56} /><EchoLine d={`M${c.cx - 32},${spine + 7} Q${c.cx},${spine - 9} ${c.cx + 32},${spine + 7}`} w={5} />
          <Echo level="anechoic" d={`M${c.cx - r - 31},${CY + 8} a13,9 0 1 0 26,0 a13,9 0 1 0 -26,0Z`} />
          <path d={circ(c.cx, CY, r)} fill="#4a5056" stroke="#eef2f5" strokeWidth={2.6} /><path d={circ(c.cx + (r - li) * 0.35, CY - (r - li) * 0.3, li)} fill="#050607" />
        </Sector>
          <p className="mt-1 text-xs text-muted-foreground">Bright arc at the bottom: spine. Small black oval: vena cava. Gray ring inside the wall: old clot.</p></div>
        <div className="min-w-0 space-y-3">
          <p className="rounded-xl bg-muted/60 p-2.5 text-sm"><b>{c.sex === 'f' ? 'Woman' : 'Man'}, {c.age}.</b> {c.story}</p>
          <Slider label="Left marker" value={lo} min={-6} max={-0.2} step={0.1} unit=" cm" onChange={(v) => { setLo(round(v, 1)); }} /><Slider label="Right marker" value={hi} min={0.2} max={6} step={0.1} unit=" cm" onChange={(v) => { setHi(round(v, 1)); }} />
          <div className="flex flex-wrap items-center gap-2"><Button disabled={done} onClick={() => { setDone(true); setN(n + 1); if (near) setGood(good + 1); }}>Check</Button><Button variant="outline" onClick={() => { setSeed(seed + 1); setDone(false); setLo(-2); setHi(2); }}><Shuffle className="h-4 w-4" /> Next patient</Button><span className="text-xs text-muted-foreground" aria-live="polite">{good} of {n} within 4 mm</span></div>
          {done && <div className="fade-in space-y-2"><Verdict tone={near ? 'ok' : 'warn'} title={near ? `Good: true width ${c.cm} cm` : `True width ${c.cm} cm, you had ${mine}`}>{lumenOnly && !near ? 'You measured the black channel. The clot belongs to the aneurysm: go to the outer walls.' : 'Outer wall to outer wall, straight across the vessel.'}</Verdict>
            <Verdict tone={c.unstable ? 'stop' : k.id === 'repair' ? 'warn' : k.id === 'normal' ? 'ok' : 'info'} title={c.unstable ? 'Aneurysm plus shock: rupture' : k.name}>{c.unstable ? 'Vascular team now, repair within 90 minutes of the door. Blood ready. If awake with a pulse at the wrist, do not push the pressure up; no exact number is proven. No free fluid on your scan means nothing.' : `${k.plan} Yearly rupture risk: ${k.risk}.`}</Verdict></div>}
        </div>
      </div>
      <div className="mt-4"><div className="mb-1 text-xs font-semibold">Rupture per year in men unfit for repair (ADAM), and what the guideline does with each width</div>
        <svg viewBox="0 0 340 120" className="h-auto w-full" role="img" aria-label="Rupture risk and plan by width"><title>{'Rupture risk and plan by width'}</title>{[['3.0', 'every 3 y', 0], ['4.0', '12 mo', 0], ['5.0', '6 mo', 0], ['5.5', 'repair', 9], ['6.0', 'repair', 10], ['7.0+', 'repair', 33]].map(([a, b, v], i) => { const on = done && [c.cm >= 3 && c.cm < 4, c.cm >= 4 && c.cm < 5, c.cm >= 5 && c.cm < 5.5, c.cm >= 5.5 && c.cm < 6, c.cm >= 6 && c.cm < 7, c.cm >= 7][i]; return <g key={a as string}><rect x={6 + i * 56} y={86 - (v as number) * 2} width={48} height={Math.max(3, (v as number) * 2)} rx={3} fill={on ? RED : (v as number) ? AMBER : GREEN} />{(v as number) > 0 && <text x={30 + i * 56} y={82 - (v as number) * 2} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{v}%</text>}<text x={30 + i * 56} y={99} fontSize={11} textAnchor="middle" fill="currentColor" fontWeight={on ? 700 : 400}>{a} cm</text><text x={30 + i * 56} y={113} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{b}</text></g>; })}</svg></div>
      <Note>Women: consider repair from 5.0 cm. Newer pooled figures are lower (5.3% a year at 5.5 to 7.0 cm, 6.3% above 7). Any width with new belly or back pain needs a surgeon today.</Note>
    </Frame>
  );
}

export const TOOLS_AB: Record<string, () => ReactElement> = {
  'belly-map': () => <BellyMap />,
  'belly-desk': () => <BellyDesk />,
  'film-belly': () => <FilmBelly />,
  'appendix-hours': () => <AppendixHours />,
  'append-score': () => <AppendScore />,
  'ruq-scan': () => <RuqScan />,
  'tokyo-grade': () => <TokyoGrade />,
  'gbs-lab': () => <GbsLab />,
  'bleed-run': () => <BleedRun />,
  'child-blood': () => <ChildBlood />,
  'bowel-block': () => <BowelBlock />,
  'gut-ischemia': () => <GutIschemia />,
  'aaa-probe': () => <AaaProbe />,
};
