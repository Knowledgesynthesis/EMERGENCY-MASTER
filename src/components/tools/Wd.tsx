/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { BodyMap } from '@/components/skin/BodyMap';
import { FaceMap } from '@/components/skin/FaceMap';
import { SkinPatch, ToneBar } from '@/components/skin/Patch';
import { Monitor } from '@/components/ed/Monitor';
import { Echo, EchoLine, Sector } from '@/components/ed/Ultrasound';
import { pathOf } from '@/lib/plot';
import { rng } from '@/lib/skin';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  ANIMALS, CALL_NAME, CURVES, LOCALS, MME, SITES, biteRx, clamp, closure, curveAt, irrigation, lastSim, lipid, localMax, mme, painPlan, pickFrom, rabies, rabiesPlan, round, rxCheck, stacked, stitch, stitchCount, tetanus,
  type Acts, type Animal, type Avail, type Bite, type Call, type Contact, type LastAct, type LocalId, type Opioid, type PainIn, type RabiesIn, type Site, type StitchIn, type StitchKind, type TetHist, type WoundIn,
} from '@/lib/clinical/wd';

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
const NextBtn = ({ onClick, label }: { onClick: () => void; label: string }) => <Button variant="soft" onClick={onClick}><Shuffle className="h-4 w-4" /> {label}</Button>;

/* ───────────── 1a. suture lab ───────────── */
const PX = 9; const SY = 62; const CX = 170;
function StitchSection({ i }: { i: StitchIn }) {
  const r = stitch(i); const g = Math.min(12, r.gap) * PX / 2; const b = i.bite * PX; const d = clamp(i.depth, 1, 10) * PX;
  const top = (x: number) => { const k = Math.abs(x - CX) - g; return SY - r.evert * 13 * Math.exp(-((Math.max(0, k) / 24) ** 2)); };
  const side = (s: 1 | -1) => { const e = CX + s * g; const far = s < 0 ? 0 : 340; const pts: string[] = []; for (let n = 0; n <= 24; n += 1) { const x = e + (far - e) * (n / 24) ** 1.6; pts.push(`${x.toFixed(1)},${top(x).toFixed(1)}`); } return { e, far, pts }; };
  const layer = (s: 1 | -1, off: number) => { const q = side(s); const low = Math.max(0.6, 1 - off / 130); return `M${q.pts.map((p) => { const [x, y] = p.split(',').map(Number); return `${x},${(y + off).toFixed(1)}`; }).join(' L')} L${q.far},204 L${CX},204 L${CX + s * g * low * 0.4},${152} Z`; };
  const el = CX - g - b, er = CX + g + b; const half = (b + g) * (1 + 0.42 * i.flare); const yb = SY + d;
  const loop = `M${el},${top(el)} C${CX - half},${SY + d * 0.35} ${CX - half},${yb} ${CX},${yb} C${CX + half},${yb} ${CX + half},${SY + d * 0.35} ${er},${top(er)}`;
  const near = g + 1.6 * PX;
  const buried = { w: Math.max(12, b * 0.55), y: SY + 12, b: SY + Math.max(26, d * 0.8) };
  const thread = 'hsl(255 75% 55%)';
  return (
    <svg viewBox="0 0 340 204" className="h-auto w-full rounded-xl bg-muted/40" role="img" aria-label={`Cut through the skin: edges ${r.edge}`}>
      <title>{`Cut through the skin: edges ${r.edge}`}</title>
      <rect x={0} y={150} width={340} height={54} fill="hsl(44 80% 72%)" />
      {([-1, 1] as const).map((s) => (
        <g key={s}>
          <path d={layer(s, 0)} fill="hsl(18 45% 46%)" />
          <path d={layer(s, 4)} fill="hsl(10 55% 74%)" />
          <path d={layer(s, 40)} fill="hsl(44 80% 72%)" />
        </g>
      ))}
      {g < 1 && <path d={`M${CX},${top(CX)} V150`} stroke="hsl(355 60% 34%)" strokeWidth={1.6} />}
      {[[24, 170], [58, 186], [96, 176], [140, 190], [206, 182], [246, 172], [286, 188], [318, 174]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={8} fill="none" stroke="hsl(40 55% 55%)" strokeWidth={0.8} />)}
      {r.pale && i.kind !== 'deep' && <ellipse cx={CX} cy={SY + 12} rx={b * 0.8 + g} ry={16} fill="hsl(210 15% 88%)" opacity={0.72} />}
      <g fill="none" stroke={thread} strokeWidth={2.4} strokeLinecap="round">
        {i.kind === 'deep' ? (
          <>
            <path d={`M${CX - 4},${buried.b} C${CX - g - buried.w * 1.6},${buried.b} ${CX - g - buried.w * 1.3},${buried.y} ${CX - g - 1},${buried.y + 4} M${CX + g + 1},${buried.y + 4} C${CX + g + buried.w * 1.3},${buried.y} ${CX + g + buried.w * 1.6},${buried.b} ${CX + 4},${buried.b}`} />
            <path d={`M${CX - g - 1},${buried.y + 4} H${CX + g + 1}`} />
            <circle cx={CX} cy={buried.b} r={3.4} fill={thread} />
          </>
        ) : i.kind === 'mattress' ? (
          <>
            <path d={loop} />
            <path d={`M${CX - near},${top(CX - near)} Q${CX},${SY + 26} ${CX + near},${top(CX + near)}`} />
            <path d={`M${er},${top(er)} Q${(er + CX + near) / 2},${SY - 14} ${CX + near},${top(CX + near)} M${el},${top(el)} Q${(el + CX - near) / 2},${SY - 14} ${CX - near},${top(CX - near)}`} strokeDasharray="4 3" />
            <circle cx={el - 2} cy={top(el) - 4} r={3.4} fill={thread} />
          </>
        ) : (
          <>
            <path d={loop} />
            <path d={`M${el},${top(el)} Q${CX},${Math.min(top(CX - g), SY) - 12} ${er},${top(er)}`} strokeDasharray="4 3" />
            <circle cx={el} cy={top(el) - 3} r={3.4} fill={thread} />
          </>
        )}
      </g>
      <g fontSize={10} fill="hsl(20 40% 18%)"><text x={6} y={SY + 27}>dermis</text><text x={6} y={148}>fat</text></g>
      <g fontSize={10} fill="currentColor"><text x={6} y={18}>view from the side of the cut</text>
        {i.kind !== 'deep' && <g><path d={`M${CX + g},${30} V${36} M${CX + g},${33} H${er} M${er},30 V36`} stroke="currentColor" strokeWidth={1} /><text x={(CX + g + er) / 2} y={26} textAnchor="middle">{`${i.bite} mm`}</text></g>}
      </g>
    </svg>
  );
}
function StitchTop({ i, space }: { i: StitchIn; space: number }) {
  const r = stitch(i); const L = 270; const x0 = 35; const y = 62; const n = stitchCount(30, space); const mid = x0 + L / 2; const b = i.bite * PX * 0.75;
  const xs = Array.from({ length: n }, (_, k) => mid + (k - (n - 1) / 2) * space * PX);
  const slack = clamp((space / Math.max(1, i.bite) - 1.4) * 4, 0, 9); const g = Math.min(12, r.gap) * 3 + slack;
  const nodes = [x0, ...xs, x0 + L];
  return (
    <SkinPatch lesions={[]} title={`Wound from above, ${n} stitches`} w={340} h={124} mm={38}>
      {nodes.slice(0, -1).map((a, k) => { const z = nodes[k + 1]; const h = k === 0 || k === nodes.length - 2 ? g * 0.6 : g; return h > 0.8 ? <path key={k} d={`M${a},${y} Q${(a + z) / 2},${y - h - 2} ${z},${y} Q${(a + z) / 2},${y + h + 2} ${a},${y}Z`} fill="hsl(355 65% 38%)" /> : <path key={k} d={`M${a},${y} L${z},${y}`} stroke="hsl(355 55% 34%)" strokeWidth={1.6} />; })}
      {r.edge === 'raised' && <path d={`M${x0},${y - 3} H${x0 + L}`} stroke="#fff" strokeWidth={2} opacity={0.35} />}
      {r.edge === 'rolled in' && <path d={`M${x0},${y} H${x0 + L}`} stroke="#000" strokeWidth={5} opacity={0.4} />}
      {i.kind !== 'deep' && xs.map((x) => (
        <g key={x} stroke="hsl(255 85% 62%)" strokeWidth={2} fill="none" strokeLinecap="round">
          {r.pale && <ellipse cx={x} cy={y} rx={7} ry={b} fill="#e9eef2" opacity={0.65} stroke="none" />}
          {i.kind === 'mattress' ? <path d={`M${x},${y - b} V${y - 14} M${x},${y + b} V${y + 14}`} /> : <path d={`M${x},${y - b} V${y + b}`} />}
          <path d={`M${x},${y - b} l-4,-5 M${x},${y - b} l4,-5`} />
        </g>
      ))}
    </SkinPatch>
  );
}
function CornerStitch() {
  const [deep, setDeep] = useState(true); const [pull, setPull] = useState(35);
  const dead = !deep || pull > 70; const loose = pull < 15;
  const tip = { x: 170, y: loose ? 78 : 84 };
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <SkinPatch lesions={[]} title={dead ? 'Corner flap with a pale tip' : 'Corner flap with a living tip'} w={300} h={190}>
        <path d={`M40,20 L150,90 L260,20`} transform="translate(0 4)" fill="none" stroke="hsl(355 60% 36%)" strokeWidth={loose ? 6 : 2.5} />
        <path d={`M${tip.x - 20 - 44},${tip.y - 34} L${tip.x - 20},${tip.y} L${tip.x - 20 + 44},${tip.y - 34} Q${tip.x - 20},${tip.y - 46} ${tip.x - 64},${tip.y - 34}Z`} fill={dead ? '#d7dde2' : 'hsl(355 60% 55%)'} opacity={dead ? 0.8 : 0.18} />
        <g stroke="hsl(255 85% 62%)" fill="none" strokeWidth={2.4}>
          <path d="M128,150 L122,106" /><path d="M172,150 L178,106" /><path d="M128,150 H172" />
          <path d={deep ? 'M122,106 Q150,64 178,106' : 'M122,106 L138,70 M178,106 L162,70'} strokeDasharray={deep ? '4 3' : undefined} />
          <circle cx={150} cy={150} r={3} fill="hsl(255 85% 62%)" />
        </g>
        <text x={150} y={176} textAnchor="middle" fontSize={11} fill="#fff" stroke="#000" strokeWidth={0.4}>{deep ? 'dashes: thread hidden in the dermis' : 'thread over the skin of the tip'}</text>
      </SkinPatch>
      <div className="space-y-3">
        <Segmented label="In the tip the thread runs" value={deep ? 'd' : 's'} options={[{ v: 'd', l: 'In the deep dermis' }, { v: 's', l: 'Over the skin' }]} onChange={(v) => setDeep(v === 'd')} />
        <Slider label="Pull on the knot" value={pull} min={0} max={100} step={5} unit="%" onChange={setPull} />
        <Verdict tone={dead ? 'stop' : loose ? 'warn' : 'ok'} title={dead ? 'The tip dies' : loose ? 'The corner is not held' : 'The tip sits and lives'}>
          {!deep ? 'A corner is fed only from its base. Thread across the top squeezes the last vessels.' : pull > 70 ? 'Too tight: the corner buckles and pales.' : loose ? 'Tie until the tip just touches.' : 'Enter 6 to 8 mm from the corner, catch the tip in its deep dermis about 4 mm from the point, leave on the other side.'}
        </Verdict>
      </div>
    </div>
  );
}
function SutureLab() {
  const [k, setK] = useState<StitchKind | 'corner'>('simple'); const [i, setI] = useState({ bite: 5, depth: 4, flare: -0.5, pull: 45, width: 4 }); const [space, setSpace] = useState(5);
  const inp: StitchIn = { kind: k === 'corner' ? 'simple' : k, ...i }; const r = stitch(inp); const ratio = space / Math.max(1, i.bite); const far = ratio > 1.5, near = ratio < 0.6;
  const set = (p: Partial<typeof i>) => setI({ ...i, ...p });
  return (
    <Frame id="suture-lab" title="Suture lab" sub="Move the needle and see what the edges do. Goal: a slight ridge, no gap, no pale skin." src={['wd-stitch', 'wd-mattress']}>
      <Presets items={[{ l: 'Rolled-in edges', v: 0 }, { l: 'A good simple stitch', v: 1 }, { l: 'Gaping shin', v: 2 }, { l: 'Tied too tight', v: 3 }]} onPick={(v) => { setK('simple'); setSpace(v === 2 ? 9 : 5); setI([{ bite: 5, depth: 4, flare: -0.5, pull: 45, width: 4 }, { bite: 5, depth: 6, flare: 0.5, pull: 40, width: 4 }, { bite: 6, depth: 7, flare: 0.4, pull: 55, width: 12 }, { bite: 5, depth: 6, flare: 0.4, pull: 95, width: 5 }][v]); }} />
      <div className="mb-3"><Segmented label="Stitch" value={k} options={[{ v: 'simple', l: 'Simple' }, { v: 'mattress', l: 'Vertical mattress' }, { v: 'deep', l: 'Buried' }, { v: 'corner', l: 'Corner' }]} onChange={setK} /></div>
      {k === 'corner' ? <CornerStitch /> : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="min-w-0 space-y-2"><StitchSection i={inp} /><StitchTop i={inp} space={space} /></div>
          <div className="min-w-0 space-y-3">
            <Slider label="Needle enters this far from the edge" value={i.bite} min={2} max={10} unit=" mm" onChange={(bite) => set({ bite })} />
            <Slider label="Depth of the loop" value={i.depth} min={1} max={10} unit=" mm" onChange={(depth) => set({ depth })} />
            <Segmented label="Shape of the loop at the bottom" value={i.flare < -0.2 ? 'n' : i.flare > 0.2 ? 'w' : 'e'} options={[{ v: 'n', l: 'Narrower' }, { v: 'e', l: 'Same' }, { v: 'w', l: 'Wider' }]} onChange={(v) => set({ flare: v === 'n' ? -0.5 : v === 'w' ? 0.5 : 0 })} />
            <Slider label="Pull on the knot" value={i.pull} min={0} max={100} step={5} unit="%" onChange={(pull) => set({ pull })} />
            <Slider label="Edges stand apart before closing" value={i.width} min={0} max={14} unit=" mm" onChange={(width) => set({ width })} />
            <Slider label="Distance between stitches" value={space} min={2} max={15} unit=" mm" onChange={setSpace} />
            <Verdict tone={r.good && !far && !near ? 'ok' : r.pale || r.edge === 'open' ? 'stop' : 'warn'} title={`Edges: ${r.edge}${r.pale ? ', skin pale' : ''}${r.gap > 0 ? `, gap ${r.gap} mm` : ''}`}>
              <Bullets items={[...r.why, far ? 'Stitches too far apart: the wound gapes between them. Space them about as far apart as the needle sits from the edge.' : near ? 'Stitches crowded: more holes and less blood flow for no extra strength.' : `Spacing fits: ${stitchCount(30, space)} stitches for 3 cm, the first in the middle.`, ...(k === 'mattress' ? ['Vertical mattress: far bites 4 to 8 mm, near bites 1 to 2 mm. Rail marks are the price, so not for a face.'] : k === 'deep' ? ['Buried: enter deep, leave shallow, cross, enter shallow, leave deep. The knot ends at the bottom. The surface still needs glue, strips or fine thread.'] : [])]} />
            </Verdict>
          </div>
        </div>
      )}
      <ToneBar className="mt-3" />
      <p className="mt-2 text-xs text-muted-foreground">A model of the skin edge: directions are true, millimeters and percent are for practice.</p>
    </Frame>
  );
}

/* ───────────── 1b. closure picker ───────────── */
const REGION_SITE: Record<string, Site> = { scalp: 'scalp', scalpB: 'scalp', nape: 'scalp', forehead: 'face', cheeks: 'face', midface: 'face', chin: 'face', neck: 'face', chest: 'trunk', abdomen: 'trunk', groin: 'trunk', axilla: 'trunk', upperBack: 'trunk', lowerBack: 'trunk', buttocks: 'trunk', armF: 'arm', armB: 'arm', forearmF: 'arm', forearmB: 'arm', wrist: 'arm', palm: 'sole', sole: 'sole', handB: 'hand', antecubital: 'joint', elbow: 'joint', knee: 'joint', popliteal: 'joint', ankle: 'joint', thighF: 'leg', thighB: 'leg', shin: 'leg', calf: 'leg', foot: 'leg' };
type Method = ReturnType<typeof closure>['method'];
const METHOD: { v: Method; l: string }[] = [{ v: 'close', l: 'Stitches' }, { v: 'glue', l: 'Glue' }, { v: 'strips', l: 'Strips' }, { v: 'hair', l: 'Hair twist or staples' }, { v: 'nothing', l: 'Nothing' }, { v: 'open', l: 'Leave open' }, { v: 'refer', l: 'Specialist' }];
const SITE_KEYS = Object.keys(SITES) as Site[];
function randomWound(seed: number): WoundIn {
  const R = rng(seed * 131 + 9); const site = pickFrom(SITE_KEYS, R()); const b = R();
  return { site, age: Math.round(1 + R() * 88), hours: Math.round(1 + R() * R() * 34), len: round(0.5 + R() * R() * 9, 1), dirty: R() < 0.28, bite: b < 0.7 ? 'none' : b < 0.82 ? 'dog' : b < 0.92 ? 'cat' : 'human', diabetes: R() < 0.12, gaping: R() < 0.3 };
}
const BITE_WORD: Record<Bite, string> = { none: 'a sharp edge', dog: 'a dog bite', cat: 'a cat bite', human: 'a human bite' };
function PlanCard({ w }: { w: WoundIn }) {
  const p = closure(w); const [lo, hi] = irrigation(w.len); const s = SITES[w.site];
  return (
    <div className="space-y-2">
      <Verdict tone={p.method === 'open' || p.method === 'refer' ? 'warn' : 'ok'} title={p.title}>{p.why}</Verdict>
      <div className="grid grid-cols-2 gap-2"><Stat label="Thread" value={<span className="text-sm">{p.thread}</span>} /><Stat label="Out" value={<span className="text-sm">{p.out}</span>} /><Stat label="Wash with" value={`${lo} to ${hi} mL`} /><Stat label="Site" value={<span className="text-sm">{s.name}</span>} /></div>
      {p.risks.length > 0 && (
        <svg viewBox={`0 0 340 ${20 + p.risks.length * 20}`} className="h-auto w-full" role="img" aria-label="Infection risk factors"><title>{'Infection risk factors'}</title>
          <text x={0} y={11} fontSize={10} fill="currentColor">infection risk against a wound without the factor</text>
          {p.risks.map((r, k) => <g key={r.label}><rect x={118} y={19 + k * 20} width={r.rr * 40} height={13} rx={3} fill={r.rr > 2.8 ? RED : AMBER} /><text x={114} y={30 + k * 20} textAnchor="end" fontSize={10} fill="currentColor">{r.label}</text><text x={124 + r.rr * 40} y={30 + k * 20} fontSize={10} fill="currentColor">{`${r.rr} times`}</text></g>)}
          <path d={`M158,16 V${18 + p.risks.length * 20}`} stroke="currentColor" strokeDasharray="3 2" />
        </svg>
      )}
      <Bullets items={p.notes} />
    </div>
  );
}
function ClosurePicker() {
  const [mode, setMode] = useState<'plan' | 'guess'>('guess'); const [w, setW] = useState<WoundIn>({ site: 'leg', age: 45, hours: 5, len: 7, dirty: true, bite: 'none', diabetes: true, gaping: true }); const q = useQuiz<Method>(3);
  const set = (p: Partial<WoundIn>) => setW({ ...w, ...p }); const g = useMemo(() => randomWound(q.seed), [q.seed]);
  const marks = (s: Site) => Object.fromEntries(Object.entries(REGION_SITE).filter(([, v]) => v === s).map(([k]) => [k, 0.8]));
  const cur = mode === 'plan' ? w : g; const face = ['lip', 'eyelid', 'ear'].includes(cur.site);
  return (
    <Frame id="closure-picker" title="Close it, glue it, or leave it?" sub="Endless wounds, or build your own by tapping the body." src={['wd-lac', 'wd-quinn', 'wd-hand', 'wd-glue', 'wd-bites']}>
      <div className="mb-3"><Segmented value={mode} options={[{ v: 'guess', l: 'Guess first' }, { v: 'plan', l: 'Build a wound' }]} onChange={setMode} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <BodyMap title={`Wound site: ${SITES[cur.site].name}`} age={cur.age < 2 ? 'infant' : cur.age < 13 ? 'child' : 'adult'} marks={face ? { cheeks: 0.8, midface: 0.4 } : marks(cur.site)} onPick={mode === 'plan' ? (id) => set({ site: REGION_SITE[id] ?? 'trunk' }) : undefined} />
          {mode === 'plan' && <div className="mt-2 flex flex-wrap justify-center gap-1.5">{(['lip', 'eyelid', 'ear'] as Site[]).map((s) => <Chip key={s} on={w.site === s} onClick={() => set({ site: s })}>{SITES[s].name}</Chip>)}</div>}
        </div>
        {mode === 'guess' ? (
          <div className="min-w-0 space-y-3">
            <div className="rounded-xl border-2 border-dashed p-3 text-sm"><b>{g.age}-year-old{g.diabetes ? ' with diabetes' : ''}.</b> {SITES[g.site].name}, {g.len} cm, from {BITE_WORD[g.bite]}, {g.hours} hour{g.hours === 1 ? '' : 's'} ago. {g.gaping ? 'The edges gape.' : 'The edges lie close.'} {g.dirty ? 'Dirt in the wound.' : 'It looks clean.'} Nerves, tendons and blood flow are normal.</div>
            <Guess q={q} ask="What do you do after washing?" options={METHOD} right={closure(g).method} />
            {q.guess && <><PlanCard w={g} /><NextBtn onClick={q.next} label="Next wound" /></>}
          </div>
        ) : (
          <div className="min-w-0 space-y-3">
            <Slider label="Age" value={w.age} min={0} max={95} unit=" years" onChange={(age) => set({ age })} />
            <Slider label="Hours since the injury" value={w.hours} min={0} max={48} unit=" h" onChange={(hours) => set({ hours })} />
            <Slider label="Length" value={w.len} min={0.5} max={15} step={0.5} unit=" cm" onChange={(len) => set({ len })} />
            <Segmented label="Cause" value={w.bite} options={[{ v: 'none', l: 'Edge' }, { v: 'dog', l: 'Dog' }, { v: 'cat', l: 'Cat' }, { v: 'human', l: 'Human' }]} onChange={(bite) => set({ bite })} />
            <div className="grid gap-2 sm:grid-cols-3"><Toggle label="Gapes" on={w.gaping} onChange={(gaping) => set({ gaping })} /><Toggle label="Dirt" on={w.dirty} onChange={(dirty) => set({ dirty })} /><Toggle label="Diabetes" on={w.diabetes} onChange={(diabetes) => set({ diabetes })} /></div>
            <PlanCard w={w} />
          </div>
        )}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">The hours, 2 cm and 5 cm limits come from the sources. How they combine is this site’s teaching order; judgment at the bedside wins.</p>
    </Frame>
  );
}

/* ───────────── 1c. tetanus table ───────────── */
type TetAns = 'none' | 'vax' | 'both' | 'tig';
const TET_OPT: { v: TetAns; l: string }[] = [{ v: 'none', l: 'Nothing' }, { v: 'vax', l: 'Vaccine' }, { v: 'both', l: 'Vaccine and globulin' }, { v: 'tig', l: 'Globulin only' }];
const tetAns = (o: ReturnType<typeof tetanus>): TetAns => (o.vaccine ? (o.tig ? 'both' : 'vax') : o.tig ? 'tig' : 'none');
const DIRTY = ['stepped on a nail through a shoe', 'was bitten by a dog', 'has a crushed fingertip', 'fell on gravel and soil sits in the wound', 'has a burn with dead skin', 'has frostbitten toes'];
const CLEANW = ['has a paper-clean kitchen knife cut', 'cut a finger on a washed glass', 'has a shallow razor nick', 'has a clean surgical blade cut'];
function tetPerson(seed: number) {
  const R = rng(seed * 57 + 3); const age = R() < 0.35 ? Math.round(1 + R() * 5) : Math.round(7 + R() * 80); const dirty = R() < 0.6; const h = R(); let hist: TetHist = h < 0.2 ? 'unknown' : h < 0.42 ? 'under3' : 'full'; if (age < 1.5 && hist === 'full') hist = 'under3';
  const years = Math.round(R() * Math.min(18, Math.max(0, age < 7 ? age - 1 : age < 20 ? age * 0.6 : 18))); const immune = R() < 0.14;
  return { age, dirty, hist, years, immune, story: pickFrom(dirty ? DIRTY : CLEANW, R()) };
}
function TetanusTable() {
  const q = useQuiz<TetAns>(4); const p = useMemo(() => tetPerson(q.seed), [q.seed]); const o = tetanus(p);
  const [cell, setCell] = useState<{ r: number; d: boolean }>({ r: 0, d: true });
  const rows: { l: string; hist: TetHist; years: number }[] = [{ l: 'Unknown, or fewer than 3 doses', hist: 'under3', years: 0 }, { l: '3 or more, last under 5 years ago', hist: 'full', years: 3 }, { l: '3 or more, last 5 to 9 years ago', hist: 'full', years: 7 }, { l: '3 or more, last 10 years ago or more', hist: 'full', years: 12 }];
  const live = q.guess ? { r: p.hist !== 'full' ? 0 : p.years < 5 ? 1 : p.years < 10 ? 2 : 3, d: p.dirty } : null; const sel = live ?? cell; const show = tetanus({ age: 30, dirty: sel.d, hist: rows[sel.r].hist, years: rows[sel.r].years, immune: false });
  return (
    <Frame id="tetanus-table" title="Tetanus: who needs what" sub="Guess for the patient, then see which box they fall in. Or tap any box." src={['wd-tet', 'wd-tetvax']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border-2 border-dashed p-3 text-sm"><b>{p.age === 1 ? '1-year-old' : `${p.age}-year-old`}</b> who {p.story}. {p.hist === 'unknown' ? 'Nobody knows the vaccine history.' : p.hist === 'under3' ? 'Had two tetanus doses.' : `Full series, last dose ${p.years === 0 ? 'under a year' : `${p.years} year${p.years === 1 ? '' : 's'}`} ago.`}{p.immune ? ' Has a severe immune deficiency.' : ''}</div>
          <Guess q={q} ask="What goes in today?" options={TET_OPT} right={tetAns(o)} />
          {q.guess && <><Verdict tone={q.guess === tetAns(o) ? 'ok' : 'stop'} title={o.vaccine ? `${o.product}${o.tig ? ', and immune globulin 250 units IM in another limb' : ''}` : o.tig ? 'Immune globulin 250 units IM' : 'Covered, nothing today'}>{o.why}</Verdict><NextBtn onClick={q.next} label="Next patient" /></>}
        </div>
        <div className="min-w-0">
          <div className="grid grid-cols-[1.2fr_1fr_1fr] gap-1 text-xs">
            <span /><span className="p-1 text-center font-semibold">Clean, minor</span><span className="p-1 text-center font-semibold">Dirty or major</span>
            {rows.map((r, k) => [
              <span key={`l${r.l}`} className="flex items-center p-1">{r.l}</span>,
              ...[false, true].map((d) => { const c = tetanus({ age: 30, dirty: d, hist: r.hist, years: r.years, immune: false }); const on = sel.r === k && sel.d === d; return (
                <button key={`${r.l}${String(d)}`} type="button" aria-pressed={on} onClick={() => setCell({ r: k, d })} className={cn('rounded-lg border p-2 text-center font-semibold transition', on && 'ring-2 ring-primary')} style={{ background: c.tig ? 'hsl(350 72% 50% / .2)' : c.vaccine ? 'hsl(212 75% 52% / .18)' : 'hsl(150 60% 38% / .14)' }}>{c.tig ? 'Vaccine + globulin' : c.vaccine ? 'Vaccine' : 'None'}</button>); }),
            ])}
          </div>
          {!live && <p className="mt-2 text-sm" aria-live="polite">{show.why}</p>}
          <p className="mt-2 text-xs text-muted-foreground">Dirty or major: soil, feces, saliva, puncture, crush, burn, frostbite, dead tissue. HIV or severe immune deficiency with such a wound: add globulin in every row. Under 7 years the vaccine is DTaP.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2a. maximum dose ───────────── */
function Syringes({ allowed, used }: { allowed: number; used: number }) {
  const total = Math.max(allowed, used, 1); const size = total <= 10 ? 1 : total <= 50 ? 5 : 10; const n = Math.min(12, Math.ceil(total / size)); const cols = 6; const rows = Math.ceil(n / cols);
  return (
    <svg viewBox={`0 0 340 ${rows * 96 + 14}`} className="h-auto w-full" role="img" aria-label={`Allowed ${allowed} mL, planned ${used} mL`}>
      <title>{`Allowed ${allowed} mL, planned ${used} mL`}</title>
      {Array.from({ length: n }, (_, k) => {
        const x = 12 + (k % cols) * 54, y = 12 + Math.floor(k / cols) * 96; const from = k * size; const lv = (v: number) => clamp((v - from) / size, 0, 1); const a = lv(allowed), u = lv(used); const h = 56;
        return (
          <g key={k}>
            <path d={`M${x + 18},${y - 8} V${y}`} stroke="currentColor" strokeWidth={1.4} />
            <rect x={x + 5} y={y} width={26} height={h} rx={3} fill="none" stroke="currentColor" strokeOpacity={0.5} />
            <rect x={x + 6} y={y + 1} width={24} height={Math.max(0, h * a - 1)} fill="hsl(150 60% 45%)" opacity={0.28} />
            <rect x={x + 6} y={y + 1} width={24} height={Math.max(0, h * Math.min(a, u) - 1)} fill={BLUE} opacity={0.75} />
            {u > a && <rect x={x + 6} y={y + h * a} width={24} height={h * (u - a)} fill={RED} opacity={0.85} />}
            {[0.2, 0.4, 0.6, 0.8].map((m) => <path key={m} d={`M${x + 5},${y + h * m} h7`} stroke="currentColor" strokeOpacity={0.6} />)}
            <path d={`M${x + 18},${y + h} v10 M${x + 8},${y + h + 10} h20`} stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} />
            <text x={x + 18} y={y + h + 22} textAnchor="middle" fontSize={9} fill="currentColor">{`${from + size} mL`}</text>
          </g>
        );
      })}
    </svg>
  );
}
interface LQ { kg: number; id: LocalId; pct: number; opts: number[]; right: number }
function localQuiz(seed: number): LQ {
  const R = rng(seed * 91 + 17); const kid = R() < 0.65; const kg = kid ? Math.round(9 + R() * 32) : Math.round(45 + R() * 60); const ids: LocalId[] = kid ? ['lido', 'lidoEpi'] : ['lido', 'lidoEpi', 'bupi']; const id = pickFrom(ids, R()); const pct = pickFrom(LOCALS[id].pct, R()); const right = localMax(id, kg, pct).ml;
  const near = [right, round(right * 2, 1), round(right / 2, 1), round(right * 10 / 7 + 0.3, 1)]; const k = Math.floor(R() * 4); return { kg, id, pct, right, opts: [...near.slice(k), ...near.slice(0, k)] };
}
function LocalMax() {
  const [mode, setMode] = useState<'calc' | 'quiz'>('calc'); const [kg, setKg] = useState(20); const [id, setId] = useState<LocalId>('lido'); const [pct, setPct] = useState(1); const [baby, setBaby] = useState(false); const [n, setN] = useState(9); const [each, setEach] = useState(2);
  const d = LOCALS[id]; const infant = baby && kg <= 10; const m = localMax(id, kg, pct, infant); const used = round(n * each, 1); const share = m.ml > 0 ? used / m.ml : 0; const over = used > m.ml;
  const q = useQuiz<string>(2); const c = useMemo(() => localQuiz(q.seed), [q.seed]);
  const alt = localMax('lidoEpi', kg, 0.5, infant).ml;
  return (
    <Frame id="local-max" title="How many mL may I give?" sub="The syringes show what is allowed and what you plan." src={['wd-lido', 'wd-bupi', 'wd-aapd', 'wd-infil']}>
      <div className="mb-3"><Segmented value={mode} options={[{ v: 'calc', l: 'Your patient' }, { v: 'quiz', l: 'Quick drill' }]} onChange={setMode} /></div>
      {mode === 'quiz' ? (
        <div className="space-y-3">
          <div className="rounded-xl border-2 border-dashed p-3 text-sm"><b>{c.kg} kg.</b> {LOCALS[c.id].name} {c.pct}%. Work it out, then tap.</div>
          <Guess q={q} ask="Largest volume?" options={c.opts.map((v) => ({ v: String(v), l: `${v} mL` }))} right={String(c.right)} />
          {q.guess && <><Syringes allowed={c.right} used={0} /><p className="text-sm">{`${c.kg} kg x ${LOCALS[c.id].perKg} mg/kg = ${round(c.kg * LOCALS[c.id].perKg, 1)} mg${c.kg * LOCALS[c.id].perKg > LOCALS[c.id].max ? `, held at the ceiling of ${LOCALS[c.id].max} mg` : ''}. ${c.pct}% holds ${c.pct * 10} mg per mL. So ${c.right} mL.`}</p><NextBtn onClick={q.next} label="Next patient" /></>}
        </div>
      ) : (
        <>
          <Presets items={[{ l: 'Nine cuts, 20 kg', v: 0 }, { l: 'Baby, 5 kg', v: 1 }, { l: 'Adult leg, 80 kg', v: 2 }, { l: 'Frail, 45 kg, long block', v: 3 }]} onPick={(v) => { const x = [{ kg: 20, id: 'lido', pct: 1, b: false, n: 9, e: 2 }, { kg: 5, id: 'lido', pct: 0.5, b: true, n: 1, e: 2 }, { kg: 80, id: 'lidoEpi', pct: 1, b: false, n: 2, e: 10 }, { kg: 45, id: 'bupi', pct: 0.25, b: false, n: 1, e: 30 }][v]; setKg(x.kg); setId(x.id as LocalId); setPct(x.pct); setBaby(x.b); setN(x.n); setEach(x.e); }} />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="min-w-0 space-y-3">
              <Slider label="Weight" value={kg} min={3} max={130} unit=" kg" onChange={setKg} />
              {kg <= 10 && <Toggle label="Under 6 months old" hint="cuts the limit by 30%" on={baby} onChange={setBaby} />}
              <div className="flex flex-wrap gap-1.5">{(Object.keys(LOCALS) as LocalId[]).map((k) => <Chip key={k} on={id === k} onClick={() => { setId(k); if (!LOCALS[k].pct.includes(pct)) setPct(LOCALS[k].pct[0]); }}>{LOCALS[k].name}</Chip>)}</div>
              <Segmented label="Strength" value={String(pct)} options={d.pct.map((v) => ({ v: String(v), l: `${v}% = ${v * 10} mg/mL` }))} onChange={(v) => setPct(Number(v))} />
              <Slider label="Wounds or injections" value={n} min={1} max={15} onChange={setN} />
              <Slider label="Volume for each" value={each} min={0.5} max={40} step={0.5} unit=" mL" onChange={setEach} />
            </div>
            <div className="min-w-0 space-y-3">
              <Syringes allowed={m.ml} used={used} />
              <p className="text-xs text-muted-foreground">Green: allowed. Blue: planned. Red: over the limit.</p>
              <div className="grid grid-cols-3 gap-2"><Stat label="Most, mg" value={m.mg} /><Stat label="Most, mL" value={m.ml} tone={GREEN} /><Stat label="Planned, mL" value={used} tone={over ? RED : undefined} /></div>
              <p className="text-sm">{`${kg} kg x ${d.perKg} mg/kg${infant ? ' x 0.7' : ''} = ${round(kg * d.perKg * (infant ? 0.7 : 1), 1)} mg${m.capped ? `, held at ${d.max} mg` : ''}. Divided by ${m.mgml} mg/mL = ${m.ml} mL, rounded down.`}</p>
              <Verdict tone={over ? 'stop' : share > 0.7 ? 'warn' : 'ok'} title={over ? `${round(used - m.ml, 1)} mL too much` : `${round(share * 100)}% of the limit`}>
                {over ? <>Change the plan, not the limit. {id !== 'lidoEpi' || pct !== 0.5 ? `Lidocaine 0.5% with epinephrine would allow ${alt} mL. ` : ''}Use gel first, glue where it holds, or <Go id="numbing">block the nerve</Go>.</> : `Works in: ${d.onset}. Lasts ${d.lasts}. Gel and top-ups count against the same limit.`}
                {d.minAge && kg < 40 ? ' The US label does not recommend bupivacaine under 12 years.' : ''}
              </Verdict>
            </div>
          </div>
        </>
      )}
    </Frame>
  );
}
/* ───────────── 2b. block map ───────────── */
type Nerve = 'median' | 'ulnar' | 'radial' | 'digital';
const NC: Record<Nerve, string> = { median: 'hsl(212 75% 55%)', ulnar: 'hsl(38 90% 50%)', radial: 'hsl(150 55% 42%)', digital: 'hsl(320 60% 55%)' };
const FING = [{ x: 20, y: 56, h: 52, f: 'little' }, { x: 45, y: 36, h: 70, f: 'ring' }, { x: 70, y: 26, h: 80, f: 'middle' }, { x: 95, y: 38, h: 68, f: 'index' }];
function HandChart({ back, on }: { back: boolean; on: Nerve }) {
  const cell = (key: string, n: Nerve | null, el: ReactNode) => { const hit = n === on; return <g key={key} fill={hit ? NC[on] : 'hsl(25 40% 80%)'} stroke="hsl(20 30% 30%)" strokeWidth={0.8}>{el}</g>; };
  const zones: ReactNode[] = [];
  const dig = on === 'digital';
  // palm view of a right hand: thumb on the right. The back is its mirror image.
  zones.push(cell('pu', dig ? null : 'ulnar', <path d={back ? 'M20,108 H70 V178 H34 Q20,168 20,150Z' : 'M20,108 H57 V178 H34 Q20,168 20,150Z'} />));
  zones.push(cell('pm', dig ? null : back ? 'radial' : 'median', <path d={back ? 'M70,108 H117 V160 Q116,172 102,178 H70Z' : 'M57,108 H117 V160 Q116,172 102,178 H57Z'} />));
  zones.push(cell('th', dig ? null : back ? 'radial' : 'median', <rect x={112} y={92} width={23} height={66} rx={11} transform="rotate(32 118 158)" />));
  FING.forEach(({ x, y, h, f }) => {
    if (f === 'little') zones.push(cell(f, dig ? null : 'ulnar', <rect x={x} y={y} width={22} height={h} rx={10} />));
    else if (f === 'ring') { zones.push(cell('ru', dig ? null : 'ulnar', <path d={`M${x + 11},${y} a11,10 0 0 0 -11,10 V${y + h} h11Z`} />)); zones.push(cell('rm', dig ? null : back ? 'radial' : 'median', <path d={`M${x + 11},${y} a11,10 0 0 1 11,10 V${y + h} h-11Z`} />)); if (back) zones.push(cell('rt', dig ? null : 'median', <path d={`M${x + 11},${y} a11,10 0 0 1 11,10 V${y + 28} h-11Z`} />)); }
    else { const n: Nerve | null = dig ? (f === 'middle' ? 'digital' : null) : back ? 'radial' : 'median'; zones.push(cell(f, n, <rect x={x} y={y} width={22} height={h} rx={10} />)); if (back && !dig) zones.push(cell(`${f}t`, 'median', <path d={`M${x},${y + 30} V${y + 10} a11,10 0 0 1 22,0 V${y + 30}Z`} />)); }
  });
  return (
    <svg viewBox="0 0 172 200" className="h-auto w-full" role="img" aria-label={`${back ? 'Back' : 'Palm'} of a right hand, numb area of the ${on} block`}>
      <title>{`${back ? 'Back' : 'Palm'} of a right hand, numb area of the ${on} block`}</title>
      <g transform={back ? 'translate(172 0) scale(-1 1)' : undefined}>{zones}{back && FING.map(({ x, y, f }) => <rect key={f} x={x + 5} y={y + 4} width={12} height={12} rx={4} fill="hsl(20 60% 88%)" stroke="hsl(20 30% 40%)" strokeWidth={0.6} />)}</g>
      <text x={86} y={194} textAnchor="middle" fontSize={11} fill="currentColor">{back ? 'back' : 'palm'}</text>
    </svg>
  );
}
function WristCut({ n }: { n: Nerve }) {
  const needle = n === 'median' ? [214, 14, 199, 62] : n === 'ulnar' ? [142, 14, 108, 66] : [330, 26, 302, 64];
  return (
    <svg viewBox="0 0 340 172" className="h-auto w-full rounded-xl bg-muted/40" role="img" aria-label={`Slice through the right wrist, palm side up, needle to the ${n} nerve`}>
      <title>{`Slice through the right wrist, palm side up, needle to the ${n} nerve`}</title>
      <path d="M30,92 C30,46 90,36 170,36 C260,36 316,50 316,92 C316,128 250,138 170,138 C90,138 30,130 30,92Z" fill="hsl(10 45% 78%)" stroke="hsl(20 40% 45%)" strokeWidth={3} />
      <ellipse cx={118} cy={106} rx={42} ry={19} fill="hsl(45 45% 90%)" stroke="hsl(40 25% 50%)" /><ellipse cx={226} cy={104} rx={56} ry={23} fill="hsl(45 45% 90%)" stroke="hsl(40 25% 50%)" />
      <text x={118} y={110} textAnchor="middle" fontSize={10} fill="hsl(20 30% 25%)">ulna</text><text x={226} y={108} textAnchor="middle" fontSize={10} fill="hsl(20 30% 25%)">radius</text>
      <circle cx={84} cy={58} r={7} fill="hsl(45 60% 82%)" stroke="hsl(40 30% 40%)" /><circle cx={184} cy={48} r={5} fill="hsl(45 60% 82%)" stroke="hsl(40 30% 40%)" /><circle cx={222} cy={54} r={7} fill="hsl(45 60% 82%)" stroke="hsl(40 30% 40%)" />
      <circle cx={122} cy={66} r={4.5} fill={RED} /><circle cx={258} cy={64} r={4.5} fill={RED} />
      {(['ulnar', 'median', 'radial'] as Nerve[]).map((k) => { const [x, y] = k === 'ulnar' ? [104, 68] : k === 'median' ? [198, 66] : [301, 68]; return <g key={k}>{k === n && <circle cx={x} cy={y} r={14} fill={NC[k]} opacity={0.35} />}<circle cx={x} cy={y} r={k === 'radial' ? 4 : 6} fill={NC[k]} stroke="#222" strokeWidth={0.7} /></g>; })}
      <path d={`M${needle[0]},${needle[1]} L${needle[2]},${needle[3]}`} stroke="currentColor" strokeWidth={2} />
      <g fontSize={9.5} fill="currentColor"><text x={62} y={30} textAnchor="middle">flexor ulnaris</text><path d="M68,33 L80,50" stroke="currentColor" strokeWidth={0.7} /><text x={176} y={26} textAnchor="middle">palmaris</text><path d="M180,29 L183,42" stroke="currentColor" strokeWidth={0.7} /><text x={262} y={28} textAnchor="middle">flexor radialis</text><path d="M242,31 L226,47" stroke="currentColor" strokeWidth={0.7} /><text x={8} y={164}>little finger side</text><text x={332} y={164} textAnchor="end">thumb side</text></g>
      <g fontSize={9.5} fill="currentColor"><circle cx={122} cy={156} r={4} fill={RED} /><text x={130} y={160}>artery</text><circle cx={176} cy={156} r={4} fill={NC[n]} /><text x={184} y={160}>target nerve</text></g>
    </svg>
  );
}
function FingerCut() {
  return (
    <svg viewBox="0 0 340 172" className="h-auto w-full rounded-xl bg-muted/40" role="img" aria-label="Slice through the base of a finger with its four nerves"><title>{'Slice through the base of a finger with its four nerves'}</title>
      <ellipse cx={170} cy={84} rx={84} ry={66} fill="hsl(10 45% 78%)" stroke="hsl(20 40% 45%)" strokeWidth={3} />
      <ellipse cx={170} cy={76} rx={34} ry={25} fill="hsl(45 45% 90%)" stroke="hsl(40 25% 50%)" /><text x={170} y={80} textAnchor="middle" fontSize={10} fill="hsl(20 30% 25%)">bone</text>
      <path d="M142,40 Q170,28 198,40" fill="none" stroke="hsl(45 60% 82%)" strokeWidth={7} /><ellipse cx={170} cy={120} rx={24} ry={11} fill="hsl(45 60% 82%)" stroke="hsl(40 30% 40%)" /><text x={170} y={123} textAnchor="middle" fontSize={9} fill="hsl(20 30% 25%)">flexors</text>
      {[[112, 56], [228, 56]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={4.5} fill={NC.digital} stroke="#222" strokeWidth={0.6} />)}{[[116, 114], [224, 114]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r={6.5} fill={NC.digital} stroke="#222" strokeWidth={0.6} /><circle cx={x < 170 ? x - 11 : x + 11} cy={y - 7} r={4} fill={RED} /></g>)}
      <path d="M62,14 L104,102" stroke="currentColor" strokeWidth={2} /><g fontSize={9.5} fill="currentColor"><text x={66} y={12}>from the back, beside the bone</text><text x={264} y={58}>small back nerve</text><text x={264} y={112}>main palm nerve</text><text x={264} y={124}>and its artery</text></g>
    </svg>
  );
}
const HANDB: Record<Nerve, { how: string; vol: string; area: string }> = {
  median: { how: 'Palm up. Between the two middle tendons at the wrist crease, 45 degrees toward the fingers, through the tough band until it gives.', vol: '5 to 10 mL by landmark, 2 to 5 mL by ultrasound', area: 'Palm side from thumb to half the ring finger, and the fingertips on the back, nail beds too.' },
  ulnar: { how: 'Palm up. 2 cm above the crease, just thumb-side of the tendon on the little finger side. The artery lies beside the nerve: aspirate.', vol: '5 to 10 mL by landmark, 2 to 5 mL by ultrasound', area: 'Little finger and half the ring finger, front and back.' },
  radial: { how: 'Thumb side up. A raised line under the skin, 1 to 2 cm above the radial styloid, toward the back of the wrist.', vol: '5 to 10 mL: it is a field, not a point', area: 'Back of thumb, index, middle and half the ring finger. Not the nail beds.' },
  digital: { how: 'From the back at the web: 0.5 to 1 mL under the skin, slide past the bone until the palm skin tents, 0.5 to 1 mL more. Repeat on the other side.', vol: '2 to 4 mL for the finger', area: 'The whole finger. Thumb and little finger need all four nerves; the middle three do with the two palm-side ones.' },
};
type FaceN = 'brow' | 'infra' | 'mental';
const FACEB: Record<FaceN, { name: string; marks: Record<string, number>; pts: [number, number][]; how: string; vol: string }> = {
  brow: { name: 'Forehead (supraorbital, supratrochlear)', marks: { forehead: 0.8, glabella: 0.7 }, pts: [[72, 78], [84, 78], [116, 78], [128, 78]], how: 'Notch in the brow bone in line with the pupil, 2.5 cm from the midline, and a second nerve 1 cm nearer the nose. One line of drug along the brow takes both.', vol: '2 to 4 mL a side' },
  infra: { name: 'Infraorbital', marks: { lowerlid: 0.7, fold: 0.8, upperlip: 0.8, vermilion: 0.25 }, pts: [[70, 114], [130, 114]], how: 'Just under the rim of the eye socket, in line with the pupil. Through the gum: along the second premolar, one finger on the rim, never deeper than 2.5 cm. Best for the upper lip, because the border keeps its shape.', vol: '1 to 3 mL a side' },
  mental: { name: 'Mental', marks: { chin: 0.8, vermilion: 0.25 }, pts: [[77, 180], [123, 180]], how: 'Below the second premolar, 1 cm under the gum line. Through the lip fold, near the hole in the bone but not into it. For the midline do both sides.', vol: '1 to 2 mL inside the mouth, 2 to 4 mL from outside' },
};
function HipBlock({ ml, setMl }: { ml: number; setMl: (v: number) => void }) {
  const s = clamp(ml / 40, 0, 1); const h = 3 + 20 * s; const x0 = 118 - 62 * s, x1 = 158 + 34 * s;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <svg viewBox="0 0 300 240" className="h-auto w-full rounded-xl bg-muted/40" role="img" aria-label="Bony landmarks of the right hip"><title>{'Bony landmarks of the right hip'}</title>
        <path d="M40,40 Q92,18 134,46 Q150,84 196,120 Q226,134 250,132 L252,154 Q206,160 170,146 Q160,176 128,180 Q94,176 84,146 Q58,96 40,40Z" fill="hsl(45 40% 86%)" stroke="hsl(40 25% 50%)" />
        <circle cx={112} cy={156} r={20} fill="hsl(45 40% 92%)" stroke="hsl(40 25% 50%)" /><path d="M98,168 L66,186 L70,238 H100 L104,196 L122,176Z" fill="hsl(45 40% 92%)" stroke="hsl(40 25% 50%)" />
        <path d="M46,50 L240,136" stroke="currentColor" strokeWidth={2} strokeDasharray="6 4" />
        {[[46, 50], [110.7, 78.7], [175.3, 107.3], [240, 136]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={4} fill="currentColor" />)}
        <path d="M186,96 Q178,150 168,238" stroke={RED} strokeWidth={9} fill="none" opacity={0.8} /><path d="M200,102 Q194,156 184,238" stroke={BLUE} strokeWidth={9} fill="none" opacity={0.7} /><path d="M172,96 Q160,150 148,226" stroke="hsl(50 90% 50%)" strokeWidth={5} fill="none" />
        <circle cx={104} cy={94} r={8} fill={GREEN} stroke="#fff" strokeWidth={2} />
        <g fontSize={11} fill="currentColor"><text x={8} y={24}>front hip spine</text><text x={296} y={122} textAnchor="end">pubic tubercle</text><text x={12} y={122} fontWeight={700}>needle</text><path d="M52,118 L94,100" stroke="currentColor" /><text x={210} y={206}>vein</text><text x={118} y={230} textAnchor="end">nerve</text><text x={206} y={232}>artery, middle</text></g>
      </svg>
      <div className="min-w-0">
        <Sector probe="linear" depthCm={4} title={`Groin on ultrasound with ${ml} mL under the fascia iliaca`} background="mid" overlay={<g fontSize={10} fill="#fff"><text x={48} y={34}>skin, fat</text><text x={50} y={190}>iliacus muscle</text><text x={198} y={142} fill="#ffb4b4">artery</text><text x={48} y={76} fill="#ffe9a8">fascia iliaca</text></g>}>
          <Echo d="M40,14 H260 V58 H40Z" level="bright" o={0.55} /><EchoLine d="M40,60 Q150,56 260,62" w={2} />
          <Echo d="M40,84 Q120,86 180,140 Q210,160 260,164 V232 H40Z" level="dark" />
          <Echo d="M192,104 a22,22 0 1 1 44,0 a22,22 0 1 1 -44,0" level="anechoic" edge="bright" />
          <Echo d={`M${x0},${88} Q${(x0 + x1) / 2},${84 - h * 0.35} ${x1},${112 + 6 * s} Q${(x0 + x1) / 2},${96 + h * 1.5} ${x0},88Z`} level="anechoic" />
          <EchoLine d={`M40,82 Q${120 - 10 * s},${80 - h * 0.45} 176,118 Q210,146 260,150`} w={3} />
          <Echo d="M150,112 L182,122 L168,136Z" level="white" /><EchoLine d="M44,40 L128,92" w={1.6} />
        </Sector>
        <Slider label="Volume in" value={ml} min={0} max={40} step={5} unit=" mL" onChange={setMl} hint="Watch the drug lift the fascia and run toward the nerve" />
      </div>
    </div>
  );
}
function BlockMap() {
  const [part, setPart] = useState<'hand' | 'face' | 'hip'>('hand'); const [n, setN] = useState<Nerve>('median'); const [f, setF] = useState<FaceN>('infra'); const [ml, setMl] = useState(30); const [kg, setKg] = useState(48);
  const fb = FACEB[f]; const cap = round(Math.min(2 * kg, 175)); const uk = kg > 50 ? 40 : 30; const vol = Math.floor(Math.min(uk, cap / 2.5));
  return (
    <Frame id="block-map" title="One needle, one nerve" sub="Pick a nerve: see what goes numb, where the needle goes and how much." src={['wd-wrist', 'wd-infil', 'wd-rcemfib', 'wd-rchfib']}>
      <div className="mb-3"><Segmented value={part} options={[{ v: 'hand', l: 'Hand' }, { v: 'face', l: 'Face' }, { v: 'hip', l: 'Hip' }]} onChange={setPart} /></div>
      {part === 'hand' && (
        <div className="space-y-3">
          <Segmented value={n} options={[{ v: 'median', l: 'Median' }, { v: 'ulnar', l: 'Ulnar' }, { v: 'radial', l: 'Radial' }, { v: 'digital', l: 'Finger' }]} onChange={setN} />
          <div className="grid gap-3 md:grid-cols-2"><div className="grid grid-cols-2 gap-2"><HandChart back={false} on={n} /><HandChart back on={n} /></div><div className="min-w-0">{n === 'digital' ? <FingerCut /> : <WristCut n={n} />}</div></div>
          <Verdict tone="info" title={HANDB[n].area}>{HANDB[n].how} <b>{HANDB[n].vol}.</b> Test and record feeling before you inject.</Verdict>
        </div>
      )}
      {part === 'face' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <FaceMap title={`Numb area of the ${fb.name} block, both sides`} marks={fb.marks} hue="blue">{fb.pts.map(([x, y]) => <g key={x}><circle cx={x} cy={y} r={4.5} fill="hsl(48 95% 55%)" stroke="#222" strokeWidth={1} /></g>)}</FaceMap>
          <div className="space-y-3"><div className="flex flex-wrap gap-1.5">{(Object.keys(FACEB) as FaceN[]).map((k) => <Chip key={k} on={f === k} onClick={() => setF(k)}>{FACEB[k].name}</Chip>)}</div><Verdict tone="info" title={fb.vol}>{fb.how}</Verdict><p className="text-sm text-muted-foreground">Yellow dots: where the nerve leaves the bone. Tell parents that a child may chew a numb lip.</p></div>
        </div>
      )}
      {part === 'hip' && (
        <div className="space-y-3">
          <HipBlock ml={ml} setMl={setMl} />
          <Slider label="Patient weight (adult)" value={kg} min={30} max={120} unit=" kg" onChange={setKg} />
          <Verdict tone={ml > vol ? 'stop' : 'ok'} title={`Bupivacaine 0.25%: ${vol} mL = ${round(vol * 2.5)} mg`}>{`UK plan: 40 mL above 50 kg, 30 mL at or under, and never above 2 mg/kg (${cap} mg here). ${ml > vol ? `Your ${ml} mL is over this patient’s limit.` : 'Aspirate every 5 mL.'} Works in 15 to 30 minutes. Watch for an hour. Not with INR above 1.5, platelets under 100 or infected skin.`}</Verdict>
          <p className="text-sm text-muted-foreground">Child: ropivacaine 3 mg/kg or bupivacaine 2 mg/kg, diluted to 0.8 mL/kg. The hip itself: <Go id="leg-injuries">leg injuries</Go>.</p>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 2c. toxicity drill ───────────── */
const ACTS: { id: LastAct; l: string; good: boolean; why: string }[] = [
  { id: 'stop', l: 'Stop injecting', good: true, why: 'Every mL still in the syringe is a mL she does not get.' },
  { id: 'help', l: 'Call for help and lipid', good: true, why: 'The bag takes a minute to arrive. Call at the first odd word.' },
  { id: 'airway', l: 'Airway and oxygen', good: true, why: 'Low oxygen and acid trap more drug in brain and heart.' },
  { id: 'benzo', l: 'Benzodiazepine', good: true, why: 'Stops the seizure and the acid it makes.' },
  { id: 'lipid', l: 'Lipid 20% bolus', good: true, why: 'Shuttles the drug from heart and brain to muscle and liver.' },
  { id: 'drip', l: 'Lipid infusion', good: true, why: 'Keeps it up while the tissue empties.' },
  { id: 'epi', l: 'Epinephrine 1 mcg/kg', good: true, why: 'Small pushes hold the pressure without worsening the rhythm.' },
  { id: 'epi1', l: 'Epinephrine 1 mg', good: false, why: 'Too much: it drives rhythm trouble and works against the lipid.' },
  { id: 'lido', l: 'Lidocaine for the rhythm', good: false, why: 'More of the same drug on the same blocked channel.' },
  { id: 'ct', l: 'CT of the head', good: false, why: 'The timing explains it. The scanner is no place for this heart.' },
];
const PHASE = { well: 'Well', warning: 'Mouth numb, metal taste, restless', seizure: 'Seizure', heart: 'Heart: slow, wide, low pressure', arrest: 'Cardiac arrest' } as const;
function LastDrill() {
  const c = useClock({ rate: 4, max: 600 }); const [a, setA] = useState<Acts>({}); const [kg, setKg] = useState(52); const [msg, setMsg] = useState<string>('Press run. You are giving a hip block; act when something looks wrong.');
  const s = lastSim(c.t, a); const L = lipid(kg); const now = Math.floor(c.t); const ready = a.help !== undefined && now >= a.help + 60; const over = now >= 600 || (s.phase === 'arrest' && now > 420) || (now > 300 && s.phase === 'well');
  const hist = useMemo(() => Array.from({ length: 61 }, (_, k): [number, number] => [k * 10, lastSim(k * 10, a).load]).filter(([x]) => x <= now + 5), [a, now]);
  const act = (x: (typeof ACTS)[number]) => {
    if (a[x.id] !== undefined) return;
    if ((x.id === 'lipid' || x.id === 'drip') && !ready) { setMsg(a.help === undefined ? 'Nobody has fetched the lipid yet. Call for it.' : `The lipid is on its way: ${a.help + 60 - now} seconds.`); return; }
    if (x.id === 'drip' && a.lipid === undefined) { setMsg('Bolus first, then the infusion.'); return; }
    setA({ ...a, [x.id]: now }); setMsg(x.why);
  };
  const reset = () => { c.reset(); setA({}); setMsg('Press run. Act when something looks wrong.'); };
  const col = s.phase === 'well' ? GREEN : s.phase === 'warning' ? AMBER : RED;
  return (
    <Frame id="last-drill" title="Too much local anesthetic: the drill" sub="Time runs four times as fast. Pause whenever you like." src={['wd-last', 'wd-lastrev']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Monitor v={{ hr: s.hr, sbp: s.sbp, dbp: s.dbp, spo2: s.spo2, rr: s.rr }} pulse={s.phase !== 'arrest'} alarm={{ hr: s.hr < 50 || s.hr > 120, bp: s.sbp < 90, spo2: s.spo2 < 92, rr: s.rr < 8 }} />
          <div className="flex items-center justify-between gap-2 text-sm"><span className="font-semibold" style={{ color: col }} aria-live="polite">{s.phase === 'seizure' && !s.fits ? 'Seizure stopped, drowsy' : PHASE[s.phase]}</span><span className="tabular-nums">{Math.floor(now / 60)}:{String(now % 60).padStart(2, '0')} · QRS {s.qrs} ms</span></div>
          <Plot w={340} h={150} x={[0, 600]} y={[0, 130]} xLabel="seconds since the first mL" yLabel="drug effect" xTicks={[0, 120, 240, 360, 480, 600]} yTicks={[]} title="Drug effect over time">
            {(sx, sy) => <>
              {[{ v: 20, l: 'warning', c: AMBER }, { v: 45, l: 'seizure', c: RED }, { v: 75, l: 'heart', c: VIOLET }, { v: 110, l: 'arrest', c: 'currentColor' }].map((z) => <g key={z.l}><path d={`M${sx(0)},${sy(z.v)} H${sx(600)}`} stroke={z.c} strokeDasharray="4 3" strokeOpacity={0.7} /><text x={sx(600)} y={sy(z.v) - 3} textAnchor="end" fontSize={9.5} fill={z.c}>{z.l}</text></g>)}
              {hist.length > 1 && <path d={pathOf(hist, sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.5} />}
              {ACTS.filter((x) => a[x.id] !== undefined).map((x) => <circle key={x.id} cx={sx(a[x.id] ?? 0)} cy={sy(lastSim(a[x.id] ?? 0, a).load)} r={4} fill={x.good ? GREEN : RED} stroke="#fff" />)}
            </>}
          </Plot>
          <div className="flex flex-wrap gap-2"><Button variant="soft" disabled={over} onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Run</>}</Button><Button variant="outline" onClick={() => c.setT(Math.min(600, now + 30))}>+30 s</Button><Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" /> Reset</Button></div>
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Ideal weight" value={kg} min={8} max={110} unit=" kg" onChange={setKg} />
          <div className="flex flex-wrap gap-1.5">{ACTS.map((x) => <Chip key={x.id} on={a[x.id] !== undefined} tone={a[x.id] === undefined ? undefined : x.good ? 'right' : 'wrong'} onClick={() => act(x)}>{x.l}{a[x.id] !== undefined ? ` ${a[x.id]} s` : ''}</Chip>)}</div>
          <Verdict tone="info" title={msg} />
          <div className="grid grid-cols-2 gap-2"><Stat label="Lipid 20% bolus, 2 to 3 min" value={`${L.bolus} mL`} /><Stat label={L.heavy ? 'Then 250 mL in 15 to 20 min' : 'Then 0.25 mL/kg/min'} value={`${L.rate} mL/min`} /><Stat label="Most in all, 12 mL/kg" value={`${L.max} mL`} /><Stat label="Epinephrine, at most" value={`${L.epi} mcg`} /></div>
          <Bullets items={['Still unstable: repeat the bolus, double the infusion.', 'Keep the infusion going 15 minutes after the pressure holds.', 'Watch 2 hours after a seizure, 4 to 6 after a circulation problem.', 'No vasopressin, beta-blocker or calcium channel blocker.']} />
          {over && <Verdict tone={s.phase === 'well' || s.phase === 'warning' ? 'ok' : 'stop'} title={s.phase === 'well' || s.phase === 'warning' ? 'She made it' : 'Not yet stable'}>{`Peak effect ${s.worst}. ${a.airway === undefined ? 'The airway was never opened: that alone deepens the block. ' : ''}${a.lipid === undefined ? 'No lipid was given. ' : `Lipid went in at ${a.lipid} s. `}${ACTS.some((x) => !x.good && a[x.id] !== undefined) ? 'One of your steps made it worse. ' : ''}Prolonged CPR is worth it here: the drug leaves.`}</Verdict>}
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">The course is a model. Real cases can start after 10 minutes or skip the warning signs: a seizure comes first in about half.</p>
    </Frame>
  );
}
/* ───────────── 3a. rabies ───────────── */
const CONTACT_L: Record<Contact, string> = { bite: 'bit an arm or leg', head: 'bit the face or neck', saliva: 'licked an open wound', intact: 'licked whole skin', room: 'was found in the bedroom of someone asleep' };
const AVAIL_L: Record<Avail, string> = { watch: 'It is healthy and can be kept.', test: 'It was caught and can be tested.', gone: 'It is gone.' };
function rabiesCase(seed: number): RabiesIn {
  const R = rng(seed * 77 + 5); const animal = pickFrom(Object.keys(ANIMALS) as Animal[], R()); const g = ANIMALS[animal].group;
  const contact: Contact = animal === 'bat' && R() < 0.55 ? 'room' : pickFrom(['bite', 'bite', 'bite', 'head', 'saliva', 'intact'] as Contact[], R());
  const avail: Avail = g === 'pet' ? (R() < 0.8 ? 'watch' : 'gone') : g === 'wild' ? (R() < 0.6 ? 'gone' : 'test') : g === 'stray' ? (R() < 0.5 ? 'gone' : 'watch') : 'gone';
  return { animal, contact, avail, before: R() < 0.12, weak: R() < 0.1, kg: Math.round(8 + R() * 85) };
}
function DoseLine({ kg, before, weak, iu }: { kg: number; before: boolean; weak: boolean; iu: number }) {
  const p = rabiesPlan(kg, before, weak, iu); const x = (d: number) => 24 + d * 10.4;
  return (
    <svg viewBox="0 0 340 92" className="h-auto w-full" role="img" aria-label={`Vaccine on days ${p.days.join(', ')}`}>
      <title>{`Vaccine on days ${p.days.join(', ')}`}</title>
      <path d="M18,58 H326" stroke="currentColor" strokeWidth={1.4} />
      {[0, 7, 14, 21, 28].map((d) => <path key={d} d={`M${x(d)},54 v8`} stroke="currentColor" />)}
      {!before && <g><rect x={x(0) - 2} y={66} width={x(7) - x(0) + 4} height={7} rx={3} fill={VIOLET} opacity={0.35} /><circle cx={x(0)} cy={69.5} r={5} fill={VIOLET} /><text x={x(7) + 8} y={74} fontSize={9.5} fill="currentColor">globulin once, day 0; no later than day 7</text></g>}
      {p.days.map((d) => <g key={d}><path d={`M${x(d)},52 V34`} stroke={BLUE} strokeWidth={2} /><rect x={x(d) - 5} y={16} width={10} height={18} rx={2} fill={BLUE} /><text x={x(d)} y={11} textAnchor="middle" fontSize={10} fontWeight={700} fill="currentColor">{`day ${d}`}</text></g>)}
      <text x={18} y={89} fontSize={9.5} fill="currentColor">{before ? 'vaccinated before: two boosters, no globulin' : 'each syringe: 1 mL in the deltoid, small child outer thigh'}</text>
    </svg>
  );
}
function RabiesResult({ i, iu, setIu }: { i: RabiesIn; iu: number; setIu: (v: number) => void }) {
  const r = rabies(i); const p = rabiesPlan(i.kg, i.before, i.weak, iu); const treat = r.call !== 'none';
  return (
    <div className="space-y-3">
      <Verdict tone={r.call === 'start' ? 'stop' : r.call === 'none' ? 'ok' : 'warn'} title={CALL_NAME[r.call]}>{r.why}</Verdict>
      {treat && (
        <>
          <div className="text-sm font-medium">{r.call === 'start' ? 'The series' : 'If the series is needed'}</div>
          <DoseLine kg={i.kg} before={i.before} weak={i.weak} iu={iu} />
          {!i.before && <><Segmented label="Globulin vial" value={String(iu)} options={[{ v: '300', l: '300 IU/mL' }, { v: '150', l: '150 IU/mL' }]} onChange={(v) => setIu(Number(v))} /><p className="text-sm">{`20 IU/kg x ${i.kg} kg = ${p.iu} IU = `}<b>{p.ml} mL</b>. In and around the wound, the rest IM far from the vaccine.</p></>}
          <p className="text-sm text-muted-foreground">Wash now, for 5 to 10 minutes at least. In Florida call the county health department whatever you decide.</p>
        </>
      )}
    </div>
  );
}
function RabiesCall() {
  const [mode, setMode] = useState<'quiz' | 'own'>('quiz'); const [iu, setIu] = useState(300); const q = useQuiz<Call>(2); const g = useMemo(() => rabiesCase(q.seed), [q.seed]);
  const [o, setO] = useState<RabiesIn>({ animal: 'bat', contact: 'room', avail: 'gone', before: false, weak: false, kg: 15 }); const set = (p: Partial<RabiesIn>) => setO({ ...o, ...p });
  return (
    <Frame id="rabies-call" title="Rabies: treat, test, watch or leave" sub="Florida rules. Endless callers, or your own patient." src={['wd-pep', 'wd-flrab', 'wd-flmed', 'wd-hrig', 'wd-bat']}>
      <div className="mb-3"><Segmented value={mode} options={[{ v: 'quiz', l: 'Guess first' }, { v: 'own', l: 'My patient' }]} onChange={setMode} /></div>
      {mode === 'quiz' ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="min-w-0 space-y-3">
            <div className="rounded-xl border-2 border-dashed p-3 text-sm"><b>{ANIMALS[g.animal].name}</b> {CONTACT_L[g.contact]}. {AVAIL_L[g.avail]} The patient weighs {g.kg} kg{g.before ? ', had a full rabies series years ago' : ''}{g.weak ? ', takes drugs that weaken immunity' : ''}.</div>
            <Guess q={q} ask="Your call" options={(Object.keys(CALL_NAME) as Call[]).map((v) => ({ v, l: CALL_NAME[v] }))} right={rabies(g).call} />
          </div>
          <div className="min-w-0 space-y-3">{q.guess ? <><RabiesResult i={g} iu={iu} setIu={setIu} /><NextBtn onClick={q.next} label="Next caller" /></> : <Bullets items={['Was there a way in: bite, open wound, eye, nose or mouth?', 'Which species, and in which country?', 'Can the animal be watched (dog, cat, ferret) or tested?', 'How close to the brain?', 'Vaccinated before? Weak immunity?']} />}</div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap gap-1.5">{(Object.keys(ANIMALS) as Animal[]).map((k) => <Chip key={k} on={o.animal === k} onClick={() => set({ animal: k })}>{ANIMALS[k].name}</Chip>)}</div>
            <div className="text-sm font-medium">It...</div><div className="flex flex-wrap gap-1.5">{(Object.keys(CONTACT_L) as Contact[]).map((k) => <Chip key={k} on={o.contact === k} onClick={() => set({ contact: k })}>{CONTACT_L[k]}</Chip>)}</div>
            <Segmented label="The animal" value={o.avail} options={[{ v: 'watch', l: 'Healthy, kept' }, { v: 'test', l: 'Can be tested' }, { v: 'gone', l: 'Gone' }]} onChange={(avail) => set({ avail })} />
            <Slider label="Weight" value={o.kg} min={3} max={130} unit=" kg" onChange={(kg) => set({ kg })} />
            <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Vaccinated before" on={o.before} onChange={(before) => set({ before })} /><Toggle label="Weak immunity" on={o.weak} onChange={(weak) => set({ weak })} /></div>
          </div>
          <div className="min-w-0"><RabiesResult i={o} iu={iu} setIu={setIu} /></div>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 3b. fight bite ───────────── */
function FightBite() {
  const [flex, setFlex] = useState(10); const [seen, setSeen] = useState(false); const bend = (v: number) => { setFlex(v); if (v >= 70) setSeen(true); }; const k = flex / 85; const J = { x: 176, y: 112 };
  // holes sit at 48 degrees on the knuckle in the fist; cartilage stays with the metacarpal, skin slides a little, tendon more
  const at = (deg: number, r: number) => ({ x: J.x + r * Math.sin((deg * Math.PI) / 180), y: J.y - r * Math.cos((deg * Math.PI) / 180) });
  const skinA = 48 - 20 * (1 - k), tenA = 48 - 52 * (1 - k), boneA = 48; const sk = at(skinA, 47), te = at(tenA, 35), bo = at(boneA, 24);
  const open = Math.abs(skinA - tenA) < 9 && Math.abs(skinA - boneA) < 9; 
  const arc = (r: number) => { const e = at(flex, r); const far = { x: e.x + 118 * Math.cos((flex * Math.PI) / 180), y: e.y + 118 * Math.sin((flex * Math.PI) / 180) }; return `M20,${J.y - r} H${J.x} A${r},${r} 0 0 1 ${e.x.toFixed(1)},${e.y.toFixed(1)} L${far.x.toFixed(1)},${far.y.toFixed(1)}`; };
  const hole = (p: { x: number; y: number }, deg: number, w: number, h: number, c: string) => <ellipse cx={p.x} cy={p.y} rx={w} ry={h} fill={c} transform={`rotate(${deg.toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)})`} />;
  const probe = at(skinA, open ? 26 : 38), start = at(skinA, 84);
  return (
    <Frame id="fight-bite" title="The tooth hole that hides" sub="A small cut over a knuckle. Open and close the fist, and look down the hole." src={['wd-fight', 'wd-bitecoch']}>
      <div className="grid gap-4 md:grid-cols-2">
        <svg viewBox="0 0 340 260" className="h-auto w-full rounded-xl bg-muted/40" role="img" aria-label={`Knuckle from the side, bent ${flex} degrees`}>
          <title>{`Knuckle from the side, bent ${flex} degrees`}</title>
          <path d={`${arc(26)}`} fill="none" stroke="hsl(18 50% 76%)" strokeWidth={76} strokeLinejoin="round" opacity={0.55} />
          <path d={`M20,${J.y - 13} H${J.x - 18} Q${J.x - 4},${J.y - 25} ${J.x + 6},${J.y - 23} A24,24 0 0 1 ${J.x + 4},${J.y + 23} Q${J.x - 8},${J.y + 22} ${J.x - 18},${J.y + 14} H20Z`} fill="hsl(45 45% 90%)" stroke="hsl(40 25% 50%)" strokeWidth={1.4} />
          <g transform={`rotate(${flex} ${J.x} ${J.y})`}><path d={`M${J.x + 27},${J.y - 21} Q${J.x + 20},${J.y} ${J.x + 27},${J.y + 21} L${J.x + 48},${J.y + 12} H${J.x + 128} V${J.y - 12} H${J.x + 48}Z`} fill="hsl(45 45% 90%)" stroke="hsl(40 25% 50%)" strokeWidth={1.4} /></g>
          <path d={arc(35)} fill="none" stroke="hsl(210 35% 72%)" strokeWidth={7} strokeLinejoin="round" />
          <path d={arc(47)} fill="none" stroke="hsl(20 45% 48%)" strokeWidth={6} strokeLinejoin="round" />
          {hole(bo, boneA, 7, 4, RED)}{hole(te, tenA, 7, 5, RED)}{hole(sk, skinA, 7, 5, RED)}
          <path d={`M${start.x},${start.y} L${probe.x},${probe.y}`} stroke={open ? GREEN : AMBER} strokeWidth={3} strokeLinecap="round" />
          <text x={start.x + 4} y={Math.max(12, start.y - 4)} fontSize={11} fontWeight={700} fill={open ? GREEN : AMBER} textAnchor="middle">{open ? 'into the joint' : 'stops at the tendon'}</text>
          <g fontSize={10} fill="currentColor"><text x={22} y={56}>skin</text><text x={22} y={90}>tendon</text><text x={22} y={116}>hand bone</text></g>
          {!open && <text x={12} y={252} fontSize={10} fill="currentColor">red: three holes from one tooth</text>}
        </svg>
        <div className="min-w-0 space-y-3">
          <Slider label="Bend at the knuckle" value={flex} min={0} max={85} step={5} unit="°" onChange={bend} />
          <div className="flex flex-wrap gap-1.5"><Chip on={flex === 0} onClick={() => bend(0)}>Open hand, as on the stretcher</Chip><Chip on={flex === 85} onClick={() => bend(85)}>Fist, as in the fight</Chip></div>
          <Verdict tone={open ? 'stop' : 'warn'} title={open ? 'Three holes in line: the joint is open' : 'It looks shallow. It is not.'}>{open ? 'This is how the tooth went in. Germs were left on the cartilage.' : 'The tendon has slid back over the hole in the joint and sealed it. A probe meets smooth tendon and you would write “superficial”.'}</Verdict>
          <Bullets items={seen ? ['More than half of these wounds reach the joint.', 'Film: tooth chip, fracture, gas.', 'Wash, leave open, splint, amoxicillin-clavulanate; hand surgeon if joint or tendon is open.', 'Late, hot, painful to move: washout and IV antibiotics today.', 'Antibiotic after hand bites: treat 4 to spare one infection (95% CI 2 to 50).'] : ['Make a fist to see what happened.']} />
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">A sketch: how far each layer slides is drawn to show the idea, not measured.</p>
    </Frame>
  );
}

/* ───────────── 3c. bite antibiotic ───────────── */
const GERMS = ['Pasteurella (cat, dog)', 'Eikenella (human)', 'Staphylococcus', 'Streptococcus', 'Anaerobes'];
const COVER: { d: string; c: number[] }[] = [{ d: 'Amoxicillin-clavulanate', c: [1, 1, 1, 1, 1] }, { d: 'Doxycycline or TMP-SMX', c: [1, 1, 1, 0, 0] }, { d: 'Clindamycin', c: [0, 0, 1, 1, 1] }, { d: 'Cephalexin', c: [0, 0, 1, 1, 0] }];
type BSite = 'hand' | 'face' | 'limb' | 'joint';
function BiteAntibiotic() {
  const [an, setAn] = useState<Exclude<Bite, 'none'>>('cat'); const [site, setSite] = useState<BSite>('hand'); const [skin, setSkin] = useState(true); const [late, setLate] = useState(false); const [weak, setWeak] = useState(false); const [inf, setInf] = useState(false); const [adult, setAdult] = useState(false); const [kg, setKg] = useState(18); const [all, setAll] = useState(false); const [sec, setSec] = useState<'tmp' | 'doxy'>('doxy');
  const why = [an === 'cat' ? 'cat bite through the skin' : '', an === 'human' && site !== 'face' ? 'human bite' : '', site !== 'limb' ? (site === 'hand' ? 'hand or foot' : site === 'face' ? 'face' : 'near a joint') : '', late ? 'more than 8 hours old' : '', weak ? 'weak immunity' : ''].filter(Boolean);
  const give = skin && (inf || why.length > 0); const rx = biteRx(kg, adult, all, sec); const rows = all ? [1, 2] : [0];
  return (
    <Frame id="bite-antibiotic" title="Does this bite need an antibiotic?" sub="Animal, place, patient: then the drug and the dose." src={['wd-bites', 'wd-bitechild', 'wd-bitecoch']}>
      <Presets items={[{ l: 'Cat, hand, 6-year-old', v: 0 }, { l: 'Dog, calf, healthy adult', v: 1 }, { l: 'Knuckle, penicillin allergy', v: 2 }]} onPick={(v) => { const x = [{ an: 'cat', s: 'hand', ad: false, kg: 20, al: false }, { an: 'dog', s: 'limb', ad: true, kg: 75, al: false }, { an: 'human', s: 'joint', ad: true, kg: 82, al: true }][v]; setAn(x.an as 'cat'); setSite(x.s as BSite); setAdult(x.ad); setKg(x.kg); setAll(x.al); setSkin(true); setLate(false); setWeak(false); setInf(false); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Teeth of a" value={an} options={[{ v: 'dog', l: 'Dog' }, { v: 'cat', l: 'Cat' }, { v: 'human', l: 'Human' }]} onChange={setAn} />
          <Segmented label="Where" value={site} options={[{ v: 'hand', l: 'Hand, foot' }, { v: 'joint', l: 'Over a joint' }, { v: 'face', l: 'Face' }, { v: 'limb', l: 'Elsewhere' }]} onChange={setSite} />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Skin broken" on={skin} onChange={setSkin} /><Toggle label="Over 8 hours old or dirty" on={late} onChange={setLate} /><Toggle label="Weak immunity, no spleen" on={weak} onChange={setWeak} /><Toggle label="Already infected" on={inf} onChange={setInf} /></div>
          <Segmented label="Patient" value={adult ? 'a' : 'c'} options={[{ v: 'c', l: 'Child' }, { v: 'a', l: 'Adult' }]} onChange={(v) => { setAdult(v === 'a'); setKg(v === 'a' ? 70 : 18); }} />
          {!adult && <Slider label="Weight" value={kg} min={5} max={60} unit=" kg" onChange={setKg} />}
          <Toggle label="Serious penicillin allergy" on={all} onChange={setAll} />
          {all && <Segmented label="First of the two drugs" value={sec} options={[{ v: 'doxy', l: 'Doxycycline' }, { v: 'tmp', l: 'TMP-SMX' }]} onChange={setSec} />}
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={give ? 'warn' : 'ok'} title={!skin ? 'No antibiotic: the skin held' : give ? (inf ? 'Treat for 7 days' : 'Prevent: 3 days') : 'Wash and watch'}>{!skin ? 'A bruise from teeth is not infected.' : inf ? 'Look for a joint, a tendon sheath and an abscess first. Those need a surgeon, not only a tablet.' : give ? `Because: ${why.join(', ')}.` : 'A fresh dog bite away from hand, face and joints, in a healthy person. Return if it gets hot, swollen or painful.'}</Verdict>
          {give && rx.map((r) => <div key={r.drug} className="rounded-xl border p-3 text-sm"><b>{r.drug}: {r.mg} mg</b> {r.every}<div className="text-xs text-muted-foreground">{r.note}</div></div>)}
          <div className="overflow-x-auto"><svg viewBox="0 0 340 150" className="h-auto w-full" role="img" aria-label="Which drug covers which mouth germ"><title>{'Which drug covers which mouth germ'}</title>
            {COVER.map((d, k) => { const on = give && rows.includes(k); return <g key={d.d} opacity={on || !give ? 1 : 0.4}><text x={176 + k * 42} y={12} textAnchor="middle" fontSize={9} fontWeight={on ? 700 : 400} fill="currentColor">{['Amox-', 'Doxy or', 'Clinda-', 'Cepha-'][k]}</text><text x={176 + k * 42} y={23} textAnchor="middle" fontSize={9} fontWeight={on ? 700 : 400} fill="currentColor">{['clav', 'TMP-SMX', 'mycin', 'lexin'][k]}</text>{d.c.map((c, j) => c ? <circle key={GERMS[j]} cx={176 + k * 42} cy={40 + j * 23} r={7} fill={GREEN} /> : <circle key={GERMS[j]} cx={176 + k * 42} cy={40 + j * 23} r={6.4} fill="none" stroke={RED} strokeWidth={1.8} strokeDasharray="3 2" />)}</g>; })}
            {GERMS.map((g, j) => <text key={g} x={2} y={44 + j * 23} fontSize={10} fill="currentColor">{g}</text>)}
          </svg></div>
          <p className="text-xs text-muted-foreground">Full: reliable. Broken ring: gaps. Allergic patients need two drugs so that the full circles add up. Avoid TMP-SMX in the first and last thirds of pregnancy.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4a. pain planner ───────────── */
const CURVE_OF: Record<string, string> = { infent: 'infent', apap: 'apap', ibu: 'ibu', oxy: 'oxy', morphine: 'morphine' };
function CurvePlot({ ids, max, sum, mark }: { ids: string[]; max: number; sum: boolean; mark?: number }) {
  const T = Array.from({ length: 91 }, (_, k) => (k * max) / 90);
  return (
    <Plot w={340} h={190} x={[0, max]} y={[0, 1.05]} xLabel="minutes after the dose" yLabel="relief" xTicks={[0, 1, 2, 3, 4].map((v) => Math.round((v * max) / 4))} yTicks={[]} title={`Relief over ${max} minutes`}>
      {(sx, sy) => <>
        {CURVES.filter((c) => ids.includes(c.id)).map((c) => <path key={c.id} d={pathOf(T.map((t): [number, number] => [t, curveAt(c, t)]), sx, sy)} fill="none" stroke={`hsl(${c.hue} 70% 48%)`} strokeWidth={2.2} />)}
        {sum && ids.length > 1 && <path d={pathOf(T.map((t): [number, number] => [t, stacked(ids, t)]), sx, sy)} fill="none" stroke="currentColor" strokeWidth={3} strokeDasharray="6 4" />}
        {mark !== undefined && <path d={`M${sx(mark)},${sy(0)} V${sy(1.05)}`} stroke={RED} strokeWidth={1.4} />}
      </>}
    </Plot>
  );
}
const Legend = ({ ids, sum }: { ids: string[]; sum: boolean }) => <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">{CURVES.filter((c) => ids.includes(c.id)).map((c) => <span key={c.id} className="flex items-center gap-1"><span className="inline-block h-1.5 w-4 rounded" style={{ background: `hsl(${c.hue} 70% 48%)` }} />{c.name}, {c.route}</span>)}{sum && ids.length > 1 && <span className="flex items-center gap-1"><span className="inline-block w-4 border-t-[3px] border-dashed border-current" />all together</span>}</div>;
const P0: PainIn = { months: 84, kg: 24, kidney: false, preg: 0, bleed: false, pain: 'severe', airwayRisk: false, feeding: false };
function PainPlanner() {
  const [i, setI] = useState<PainIn>(P0); const set = (p: Partial<PainIn>) => setI({ ...i, ...p }); const p = painPlan(i); const ids = p.give.map((g) => CURVE_OF[g.id]).filter((x): x is string => !!x); const adult = i.months >= 216;
  const ages = [0, 1, 3, 6, 9, 12, 18, 24, 36, 48, 60, 84, 108, 144, 168, 192, 216, 300, 420, 540, 660, 780, 900, 1020]; const ai = Math.max(0, ages.indexOf(i.months));
  const typical = [3.4, 4.4, 6, 7.6, 9, 10, 11, 12, 14, 16, 18, 24, 29, 41, 51, 60, 70, 75, 80, 80, 78, 74, 68, 62];
  const lab = i.months < 24 ? `${i.months} month${i.months === 1 ? '' : 's'}` : `${i.months / 12} years`;
  return (
    <Frame id="pain-planner" title="Build the pain plan" sub="Who hurts, how much, and what is in the way." src={['wd-rchpain', 'wd-rchinf', 'wd-motovket', 'wd-vaket', 'wd-aap', 'wd-morph']}>
      <Presets items={[{ l: 'Broken arm, 7 years', v: P0 }, { l: 'Heel stick, 1 month', v: { ...P0, months: 1, kg: 4.4, pain: 'mild' as const } }, { l: 'Sprain, 28 weeks pregnant', v: { ...P0, months: 300, kg: 75, preg: 28, pain: 'moderate' as const } }, { l: 'Hip, 75 years, weak kidneys', v: { ...P0, months: 900, kg: 62, kidney: true } }]} onPick={setI} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <label className="block"><span className="flex justify-between text-sm"><span className="font-medium">Age</span><span className="text-base font-semibold">{lab}</span></span><input type="range" className="mt-1 w-full" aria-label="Age" aria-valuetext={lab} min={0} max={ages.length - 1} value={ai} onChange={(e) => { const k = clamp(Number(e.target.value), 0, ages.length - 1); set({ months: ages[k], kg: typical[k], preg: ages[k] >= 168 && ages[k] <= 540 ? i.preg : 0, feeding: ages[k] >= 168 && ages[k] <= 540 && i.feeding }); }} /></label>
          <Slider label="Weight" value={i.kg} min={2} max={130} step={i.kg < 12 ? 0.2 : 1} unit=" kg" onChange={(kg) => set({ kg: round(kg, 1) })} />
          <Segmented label="Pain" value={i.pain} options={[{ v: 'mild', l: 'Mild' }, { v: 'moderate', l: 'Moderate' }, { v: 'severe', l: 'Severe' }]} onChange={(pain) => set({ pain })} />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Weak kidneys or dehydrated" on={i.kidney} onChange={(kidney) => set({ kidney })} /><Toggle label="Ulcer, bleeding, blood thinner" on={i.bleed} onChange={(bleed) => set({ bleed })} /></div>
          {i.months >= 168 && i.months <= 540 && <><Slider label="Weeks pregnant (0 = no)" value={i.preg} min={0} max={41} onChange={(preg) => set({ preg })} /><Toggle label="Breastfeeding" on={i.feeding} onChange={(feeding) => set({ feeding })} /></>}
          {i.months >= 144 && !adult && <Toggle label="Obesity, sleep apnea or lung disease" on={i.airwayRisk} onChange={(airwayRisk) => set({ airwayRisk })} />}
        </div>
        <div className="min-w-0 space-y-2">
          {([1, 2, 3] as const).map((st) => { const g = p.give.filter((x) => x.step === st); return g.length === 0 ? null : <div key={st}><div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{st === 1 ? 'Now, for everyone' : st === 2 ? 'Fast, on top' : 'If that is not enough'}</div><div className="space-y-1.5">{g.map((x) => <div key={x.id} className="rounded-xl border-l-4 bg-muted/50 p-2.5 text-sm" style={{ borderColor: st === 1 ? GREEN : st === 2 ? BLUE : VIOLET }}><b>{x.name}: {x.dose}</b> {x.route}, {x.every}.<div className="text-xs text-muted-foreground">{x.why}</div></div>)}</div></div>; })}
          {p.avoid.length > 0 && <Verdict tone="stop" title="Leave out"><Bullets items={p.avoid} /></Verdict>}
          {ids.length > 0 && <><CurvePlot ids={ids} max={240} sum /><Legend ids={ids} sum /></>}
          <p className="text-sm text-muted-foreground">Also: splint, cool, a parent’s lap, and <Go id="numbing">a block</Go> where one fits. Ask again at 15 to 30 minutes.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4b. curves ───────────── */
function AnalgesicCurves() {
  const [ids, setIds] = useState<string[]>(['infent', 'apap', 'ibu']); const [max, setMax] = useState(240); const [t, setT] = useState(45); const mark = Math.min(t, max);
  const now = CURVES.filter((c) => ids.includes(c.id)).map((c) => ({ c, v: curveAt(c, mark) })); const tot = stacked(ids, mark); const start = now.length ? Math.min(...now.map((x) => x.c.onset)) : 0; const fast = ids.some((x) => ['infent', 'morphine', 'ivapap'].includes(x)), slow = ids.some((x) => ['apap', 'ibu', 'ivapap'].includes(x));
  return (
    <Frame id="analgesic-curves" title="When does it start, when does it stop?" sub="Lay drugs over each other and look for the gap." src={['wd-rchpain', 'wd-rchinf', 'wd-morph']}>
      <Presets items={[{ l: 'Nose only', v: ['infent'] }, { l: 'Nose, then tablets take over', v: ['infent', 'apap', 'ibu'] }, { l: 'Tablets only', v: ['apap', 'ibu'] }, { l: 'Mouth against vein', v: ['apap', 'ivapap'] }]} onPick={setIds} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2"><CurvePlot ids={ids} max={max} sum mark={mark} /><Legend ids={ids} sum /><Slider label="Look at minute" value={mark} min={0} max={max} step={5} unit=" min" onChange={setT} /><Segmented value={String(max)} options={[{ v: '60', l: '1 hour' }, { v: '240', l: '4 hours' }, { v: '420', l: '7 hours' }]} onChange={(v) => setMax(Number(v))} /></div>
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-1.5">{CURVES.map((c) => <Chip key={c.id} on={ids.includes(c.id)} onClick={() => setIds(ids.includes(c.id) ? ids.filter((x) => x !== c.id) : [...ids, c.id])}>{c.name}, {c.route}</Chip>)}</div>
          {ids.length === 0 ? <Verdict tone="stop" title="Nothing given">Pick a drug.</Verdict> : <Verdict tone={tot > 0.55 ? 'ok' : tot > 0.25 ? 'warn' : 'stop'} title={mark < start ? 'Still waiting' : tot > 0.55 ? 'Good cover at this minute' : 'Thin cover at this minute'}>{!fast ? 'Tablets alone: about half an hour without relief. For bad pain add a fast route.' : !slow ? 'Fast but short: pain returns when it fades. Give a tablet at the same moment.' : 'The fast drug bridges the first half hour, the tablets carry on.'}</Verdict>}
          <Bullets items={CURVES.filter((c) => ids.includes(c.id)).map((c) => `${c.name}, ${c.route}: ${c.note}`)} />
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Start, peak and repeat times are from hospital guidelines and labels. Height and shape between them are a sketch: do not compare strength by height.</p>
    </Frame>
  );
}

/* ───────────── 4c. opioid math ───────────── */
type RxAns = 'ok' | 'warn' | 'stop';
function rxCase(seed: number) {
  const R = rng(seed * 43 + 11); const d = pickFrom(['oxycodone', 'oxycodone', 'hydrocodone', 'hydromorphone', 'codeine', 'tramadol', 'morphine'] as Opioid[], R()); const kid = R() < 0.35;
  return { d, mg: pickFrom(MME[d].tabs, R()), per: pickFrom([2, 3, 4, 6], R()), days: pickFrom([2, 3, 3, 5, 7, 10], R()), age: kid ? Math.round(6 + R() * 11) : Math.round(19 + R() * 60), ex: R() < 0.35 };
}
const worst = (f: { tone: RxAns }[]): RxAns => (f.some((x) => x.tone === 'stop') ? 'stop' : f.some((x) => x.tone === 'warn') ? 'warn' : 'ok');
function RxView({ d, mg, per, days, age, ex }: { d: Opioid; mg: number; per: number; days: number; age: number; ex: boolean }) {
  const day = mme(d, mg, per); const f = rxCheck(d, mg, per, days, age, ex); const x = (v: number) => 12 + Math.min(120, v) * 2.6;
  return (
    <div className="space-y-3">
      <svg viewBox="0 0 340 74" className="h-auto w-full" role="img" aria-label={`${day} morphine equivalents a day`}><title>{`${day} morphine equivalents a day`}</title>
        <rect x={x(0)} y={30} width={x(30) - x(0)} height={16} fill={GREEN} opacity={0.5} /><rect x={x(30)} y={30} width={x(50) - x(30)} height={16} fill={AMBER} opacity={0.55} /><rect x={x(50)} y={30} width={x(120) - x(50)} height={16} fill={RED} opacity={0.45} />
        <path d={`M${x(day)},28 l-6,-10 h12Z M${x(day)},28 V48`} fill="currentColor" stroke="currentColor" /><text x={clamp(x(day), 60, 270)} y={12} textAnchor="middle" fontSize={11} fontWeight={700} fill="currentColor">{`${day} MME a day`}</text>
        {[0, 20, 30, 50, 90, 120].map((v) => <text key={v} x={x(v)} y={59} textAnchor="middle" fontSize={9.5} fill="currentColor">{v === 120 ? '120+' : v}</text>)}<text x={x(0)} y={72} fontSize={9.5} fill="currentColor">20 to 30: usual start</text><text x={x(120)} y={72} textAnchor="end" fontSize={9.5} fill="currentColor">50 and up: stop and think</text>
      </svg>
      <p className="text-sm">{`${mg} mg x ${per} a day x ${MME[d].f} = ${day} MME a day. In all: ${per * days} tablets.`}</p>
      <div className="space-y-1.5">{f.map((k) => <Verdict key={k.text} tone={k.tone} title={k.text} />)}</div>
    </div>
  );
}
function OpioidMath() {
  const [mode, setMode] = useState<'quiz' | 'own'>('own'); const [d, setD] = useState<Opioid>('oxycodone'); const [mg, setMg] = useState(5); const [per, setPer] = useState(4); const [days, setDays] = useState(5); const [age, setAge] = useState(45); const [ex, setEx] = useState(false);
  const q = useQuiz<RxAns>(3); const g = useMemo(() => rxCase(q.seed), [q.seed]);
  return (
    <Frame id="opioid-math" title="Read this prescription" sub="Morphine equivalents, days, age: does it pass?" src={['wd-cdcmme', 'wd-flop', 'wd-aap']}>
      <div className="mb-3"><Segmented value={mode} options={[{ v: 'own', l: 'Write one' }, { v: 'quiz', l: 'Check others' }]} onChange={setMode} /></div>
      {mode === 'quiz' ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="min-w-0 space-y-3">
            <div className="rounded-xl border-2 p-3 font-mono text-sm">Age {g.age}<br />{g.d} {g.mg} mg<br />1 tablet {g.per} times a day<br />{g.days} days{g.ex ? <><br />ACUTE PAIN EXCEPTION</> : null}</div>
            <Guess q={q} ask="Acute pain, takes no opioids, Florida" options={[{ v: 'ok' as RxAns, l: 'Fine' }, { v: 'warn' as RxAns, l: 'Allowed, but trim it' }, { v: 'stop' as RxAns, l: 'Do not sign' }]} right={worst(rxCheck(g.d, g.mg, g.per, g.days, g.age, g.ex))} />
            {q.guess && <NextBtn onClick={q.next} label="Next prescription" />}
          </div>
          <div className="min-w-0">{q.guess ? <RxView d={g.d} mg={g.mg} per={g.per} days={g.days} age={g.age} ex={g.ex} /> : <Bullets items={['mg x times a day x factor = MME a day', 'oxycodone 1.5; hydrocodone and morphine 1; hydromorphone 5; codeine 0.15; tramadol 0.2', 'Then look at age, days and the words on the paper.']} />}</div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap gap-1.5">{(Object.keys(MME) as Opioid[]).map((k) => <Chip key={k} on={d === k} onClick={() => { setD(k); setMg(MME[k].tabs[0]); }}>{k}</Chip>)}</div>
            <Segmented label="Tablet" value={String(mg)} options={MME[d].tabs.map((v) => ({ v: String(v), l: `${v} mg` }))} onChange={(v) => setMg(Number(v))} />
            <Slider label="Times a day" value={per} min={1} max={6} onChange={setPer} /><Slider label="Days" value={days} min={1} max={14} onChange={setDays} /><Slider label="Age" value={age} min={2} max={95} unit=" years" onChange={setAge} />
            <Toggle label="“ACUTE PAIN EXCEPTION” written, reason charted" on={ex} onChange={setEx} />
          </div>
          <div className="min-w-0"><RxView d={d} mg={mg} per={per} days={days} age={age} ex={ex} /></div>
        </div>
      )}
      <p className="mt-2 text-xs text-muted-foreground">MME compares risk between prescriptions. Never use it to switch a patient from one opioid to another. First both simple drugs, then ask whether an opioid is needed at all.</p>
    </Frame>
  );
}
export const TOOLS_WD: Record<string, () => ReactElement> = {
  'suture-lab': () => <SutureLab />,
  'closure-picker': () => <ClosurePicker />,
  'tetanus-table': () => <TetanusTable />,
  'local-max': () => <LocalMax />,
  'block-map': () => <BlockMap />,
  'last-drill': () => <LastDrill />,
  'rabies-call': () => <RabiesCall />,
  'bite-antibiotic': () => <BiteAntibiotic />,
  'fight-bite': () => <FightBite />,
  'pain-planner': () => <PainPlanner />,
  'analgesic-curves': () => <AnalgesicCurves />,
  'opioid-math': () => <OpioidMath />,
};
