/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Monitor } from '@/components/ed/Monitor';
import { FaceMap } from '@/components/skin/FaceMap';
import { XrayFrame } from '@/components/ed/Xray';
import { rng } from '@/lib/skin';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  DRUMS, FILMS, LOSSES, MEDIA, NOSE_CASES, NOSE_CTL, NOSE_START, STREP_BAND, ageM, amoxEar, amoxStrep, aomPlan, azithro, benzathine, c1inh, canBurn, cephalexin, clinda, clamp, dexaThroat, frontTooth, hear, jawPos, mcIsaac, midWeight, noseFlow, noseStep, noseVitals, postTest, pvLimit, pvLimitCt, r1, rinne, rootAlive, rootClass, strepBand, weber,
  type Drum, type Film, type Loss, type Medium, type NoseCtl, type NoseSim, type Pack, type Pinch,
} from '@/lib/clinical/en';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
const BLUE = 'hsl(212 75% 52%)';
const VIOLET = 'hsl(275 55% 56%)';
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
function Chip({ on, onClick, children, disabled, tone }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong' }) {
  return <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
}
const Bullets = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
/** Running score for guess-first tools. */
function useQuiz<T extends string>(first = 1) {
  const [seed, setSeed] = useState(first); const [guess, setGuess] = useState<T | null>(null); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
  return { seed, guess, n, ok, answer: (g: T, right: T | T[]) => { if (guess) return; setGuess(g); setN((v) => v + 1); if (Array.isArray(right) ? right.includes(g) : g === right) setOk((v) => v + 1); }, next: () => { setSeed((s) => s + 1); setGuess(null); } };
}
function Guess<T extends string>({ q, options, right, ask }: { q: ReturnType<typeof useQuiz<T>>; options: { v: T; l: string }[]; right: T | T[]; ask: string }) {
  const is = (v: T) => (Array.isArray(right) ? right.includes(v) : v === right);
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm"><span className="font-medium">{ask}</span><span className="shrink-0 text-xs text-muted-foreground" aria-live="polite">{q.ok} of {q.n} right</span></div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => <Chip key={o.v} on={q.guess === o.v} disabled={!!q.guess} tone={q.guess ? (is(o.v) ? 'right' : o.v === q.guess ? 'wrong' : undefined) : undefined} onClick={() => q.answer(o.v, right)}>{o.l}</Chip>)}
      </div>
    </div>
  );
}
/** Endless order without repeats inside one round of the list. */
function pickFrom<T>(list: T[], seed: number): T {
  const n = list.length, round = Math.floor((seed - 1) / n), R = rng(round * 31 + 7); const idx = list.map((_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return list[idx[(((seed - 1) % n) + n) % n]];
}

/* ───────────── 1a. nosebleed run ───────────── */
function NoseCut({ back, k, flow, clot }: { back: boolean; k: NoseCtl; flow: number; clot: number }) {
  const w = clamp(flow * 0.9, 0, 9), wet = flow > 0.15;
  const toBack = back ? 0.7 : k.lean === 'back' ? 0.8 : 0.1, toFront = 1 - toBack;
  const px = back ? 246 : 88, py = back ? 122 : 127;
  const v = (d: string, sw: number) => <path key={d} d={d} fill="none" stroke="hsl(352 75% 48%)" strokeWidth={sw} strokeLinecap="round" />;
  return (
    <svg viewBox="0 0 340 236" className="h-auto w-full" role="img" aria-label="Side cut of the nose with the wall between the nostrils">
      <title>{`Nose cut open from the side. Bleeding point at the ${back ? 'back' : 'front'}. ${wet ? 'Blood is running' : 'Dry'}.`}</title>
      <path d="M112,34 C90,74 60,104 44,130 C38,146 54,158 80,157 L84,176 L262,172 L276,234 L320,234 L312,60 C250,34 170,28 112,34Z" fill="hsl(18 45% 72%)" fillOpacity={0.55} stroke="hsl(18 35% 50%)" strokeWidth={1} />
      <path d="M114,42 C94,80 68,108 54,130 C50,142 62,150 78,150 L96,155 L258,159 L262,60 C210,46 160,40 114,42Z" fill="hsl(355 65% 82%)" stroke="hsl(355 45% 62%)" strokeWidth={1} />
      <path d="M264,62 C276,60 288,66 292,80 L304,234 L284,234 L268,168 L262,158Z" fill="hsl(355 40% 40%)" fillOpacity={0.55} />
      <path d="M114,42 C94,80 88,88 84,92 L112,96 L132,44Z" fill="hsl(40 30% 90%)" fillOpacity={0.75} stroke="hsl(40 20% 60%)" strokeWidth={0.7} />
      {v('M172,46 C164,78 134,104 96,122', 1.8)}{v('M218,52 C210,78 196,92 172,100', 1.3)}
      {v('M262,120 C222,112 160,114 98,128', 2.8)}{v('M250,120 C230,136 190,140 150,136', 1.5)}{v('M208,159 C172,152 132,148 98,135', 1.8)}{v('M76,150 C78,142 82,136 88,131', 1.5)}
      {[[84, 122], [92, 120], [98, 127], [91, 132], [83, 130]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={5} fill="none" stroke="hsl(352 75% 48%)" strokeWidth={1.2} />)}
      {k.pack !== 'none' && <path d={k.pack === 'balloon' ? 'M64,120 C62,140 70,148 84,148 L128,150 L128,116 L86,112Z' : 'M64,122 C62,142 70,149 86,149 L176,152 L180,116 L90,110Z'} fill={k.pack === 'resorb' ? 'hsl(45 60% 88%)' : 'hsl(0 0% 96%)'} fillOpacity={0.94} stroke="hsl(210 15% 45%)" strokeWidth={1.2} />}
      {k.pack === 'balloon' && <><path d="M128,136 L254,142" stroke="hsl(35 80% 55%)" strokeWidth={4} /><circle cx={266} cy={136} r={19} fill="hsl(35 85% 72%)" fillOpacity={0.95} stroke="hsl(30 70% 40%)" strokeWidth={1.3} /></>}
      {wet && <g fill="none" stroke="hsl(356 85% 38%)" strokeLinecap="round">
        {toFront * w > 0.25 && <path d={`M${px},${py} C${back ? '190,150 120,150' : '82,138 76,144'} 68,152 L68,228`} strokeWidth={Math.max(1.2, toFront * w)} />}
        {toBack * w > 0.25 && <path d={`M${px},${py} C${back ? '252,140 262,150' : '140,152 220,156'} 268,162 C282,182 290,206 294,232`} strokeWidth={Math.max(1.2, toBack * w)} />}
      </g>}
      <circle cx={px} cy={py} r={k.burn && !back ? 5 : 4.5} fill={k.burn && !back ? 'hsl(220 8% 62%)' : clot >= 1 ? 'hsl(350 60% 24%)' : 'hsl(356 90% 45%)'} stroke="#fff" strokeWidth={1.3} />
      {k.pinch !== 'none' && <g transform={k.pinch === 'soft' ? 'translate(70 118) rotate(-52)' : 'translate(100 68) rotate(-62)'}><rect x={-27} y={-14} width={54} height={28} rx={14} fill={k.pinch === 'soft' ? 'hsl(150 60% 40%)' : 'hsl(38 92% 46%)'} fillOpacity={0.55} stroke="#fff" strokeWidth={1.5} /></g>}
      <g fontSize={10} fill="currentColor">
        <path d="M150,196 L98,136" stroke="currentColor" strokeWidth={0.8} strokeOpacity={0.6} /><text x={104} y={208}>Front network (Kiesselbach):</text><text x={104} y={220}>at least 9 of 10 bleeds start in front</text>
        <text x={8} y={16}>Bone</text><path d="M34,18 L96,62" stroke="currentColor" strokeWidth={0.8} strokeOpacity={0.6} /><text x={4} y={84}>Soft</text><text x={4} y={96}>third</text><path d="M26,98 L56,122" stroke="currentColor" strokeWidth={0.8} strokeOpacity={0.6} />
        <text x={186} y={20}>Sphenopalatine artery,</text><text x={186} y={31}>comes in at the back</text><path d="M246,34 L240,112" stroke="currentColor" strokeWidth={0.8} strokeOpacity={0.6} /><text x={306} y={200} fontSize={9.5}>throat</text>
      </g>
    </svg>
  );
}
function NosebleedRun() {
  const [ci, setCi] = useState(0); const c = NOSE_CASES[ci] ?? NOSE_CASES[0];
  const [k, setK] = useState<NoseCtl>(NOSE_CTL); const [s, setS] = useState<NoseSim>(NOSE_START); const [run, setRun] = useState(false); const [tip, setTip] = useState('');
  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => { if (!document.hidden) setS((v) => (v.t >= 60 ? v : noseStep(v, c, k, 0.2))); }, 400);
    return () => clearInterval(id);
  }, [run, c, k]);
  const load = (i: number) => { setCi(i); setK(NOSE_CTL); setS(NOSE_START); setRun(false); setTip(''); };
  const set = (p: Partial<NoseCtl>) => { setK({ ...k, ...p }); setTip(''); };
  const skip = () => setS((v) => { let x = v; for (let i = 0; i < 5 && x.t < 60; i++) x = noseStep(x, c, k, 0.2); return x; });
  const flow = noseFlow(c, k, s.clot); const vit = noseVitals(c, s); const dry = flow < 0.25; const free = k.pinch === 'none';
  const burn = () => { if (k.burn) return; if (canBurn(c, k, s.clot)) { setK({ ...k, burn: true }); setTip('The point turns gray and stays dry. Touch only the bleeding spot, never the same place on both sides of the wall: the cartilage lives off its lining.'); } else setTip(c.back ? 'You see no point in front to touch. Cautery without a visible point only burns healthy lining.' : 'The field is too wet. Silver nitrate washes off in running blood. Pinch and spray first, suck out the clot, numb it, then look again.'); };
  return (
    <Frame id="nosebleed-run" title="Stop the nosebleed" sub="Place the fingers, watch the clock, then add only what is needed. Blood that runs back is swallowed, not gone." src={['en-epistaxis', 'en-nopac', 'en-oxy']}>
      <div className="mb-3 flex flex-wrap gap-1.5">{NOSE_CASES.map((x, i) => <Chip key={x.id} on={i === ci} onClick={() => load(i)}>{x.name}</Chip>)}</div>
      <p className="mb-3 text-sm">{c.story}</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <NoseCut back={c.back} k={k} flow={flow} clot={s.clot} />
          <div className="mt-2 grid grid-cols-3 gap-2"><Stat label="Clock" value={`${Math.floor(s.t)} min`} /><Stat label="Flow, mL/min" value={r1(flow)} tone={dry ? GREEN : RED} /><Stat label="Lost / swallowed" value={`${Math.round(s.out + s.swallowed)} / ${Math.round(s.swallowed)}`} /></div>
          <div className="mt-2"><div className="mb-1 flex justify-between text-xs"><span>Clot at the point</span><span>{Math.round(s.clot * 100)}%</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full" style={{ width: `${s.clot * 100}%`, background: s.clot >= 1 ? GREEN : AMBER }} /></div></div>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-2"><Button variant="soft" onClick={() => setRun(!run)}>{run ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Run</>}</Button><Button variant="outline" onClick={skip}><SkipForward className="h-4 w-4" /> 1 minute</Button><Button variant="outline" onClick={() => load(ci)}><RotateCcw className="h-4 w-4" /> Reset</Button></div>
          <Segmented<Pinch> label="Fingers" value={k.pinch} onChange={(v) => set({ pinch: v })} options={[{ v: 'none', l: 'Off' }, { v: 'soft', l: 'Soft lower third' }, { v: 'bone', l: 'Bony bridge' }]} />
          <Segmented label="Head" value={k.lean} onChange={(v) => set({ lean: v as NoseCtl['lean'] })} options={[{ v: 'forward', l: 'Sits, leans forward' }, { v: 'back', l: 'Tipped back' }]} />
          <Toggle label="Oxymetazoline spray" on={k.spray} onChange={(v) => set({ spray: v })} hint="Clear the clot first. Under 6 years the label says ask a doctor." />
          <Toggle label="Tranexamic acid on cotton" on={k.txa} onChange={(v) => { set({ txa: v }); if (v) setTip('Nothing changes in the model. In NoPAC, 43.7% needed a pack with tranexamic acid and 41.3% with placebo.'); }} />
          <div className="flex flex-wrap items-center gap-2"><Button variant="outline" onClick={burn}>Silver nitrate to the point</Button></div>
          <Segmented<Pack> label="Pack" value={k.pack} onChange={(v) => set({ pack: v })} options={[{ v: 'none', l: 'None' }, { v: 'resorb', l: 'Dissolving' }, { v: 'foam', l: 'Sponge, to remove' }, { v: 'balloon', l: 'Front and back balloon' }]} />
        </div>
      </div>
      {tip && <p className="mt-3 rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite">{tip}</p>}
      <div className="mt-3"><Monitor v={{ hr: vit.hr, sbp: vit.sbp, dbp: vit.dbp, spo2: vit.spo2, rr: vit.rr }} label="Patient with nosebleed" /></div>
      <div className="mt-3">
        {k.pinch === 'bone' ? <Verdict tone="warn" title="Wrong place">Bone cannot be squeezed shut. Slide down to the soft third below it, both sides, firm.</Verdict>
          : k.pinch === 'soft' && c.back ? <Verdict tone="warn" title="Still running down the throat">The fingers press the front. This point sits behind, near the sphenopalatine artery. It needs a back balloon, an airway-minded eye and ENT.</Verdict>
            : k.pack === 'balloon' && c.back ? <Verdict tone="ok" title="Balloon behind, pack in front: dry">Admit with a monitor and pulse oximeter, and call ENT about tying or blocking the artery. A back pack is painful and can lower the oxygen.</Verdict>
              : k.pack === 'foam' && c.thinner ? <Verdict tone="warn" title="Dry, but pulling this sponge out can restart the bleed">On an anticoagulant or antiplatelet drug the guideline asks for a dissolving pack.</Verdict>
                : k.pack === 'foam' || (k.pack === 'resorb' && !c.back) ? <Verdict tone="ok" title="Packed and dry">Tell the patient which pack it is. One that must come out needs a date: usually 2 to 3 days, never more than 5.</Verdict>
                  : c.back && k.pack === 'resorb' ? <Verdict tone="stop" title="Blood keeps running back">A front pack does not reach this point. Move to the balloon.</Verdict>
                    : k.burn ? <Verdict tone="ok" title="Sealed">Watch a while, then home with nasal saline or ointment, no nose blowing and a clear plan for a rebleed. His anticoagulant is not stopped for a bleed that first steps controlled.</Verdict>
                      : k.pinch === 'soft' ? <Verdict tone="info" title={s.clot >= 1 ? 'Now let go and look' : `Hold: ${r1(s.held)} of ${c.need} minutes without a peek`}>{s.clot >= 1 ? 'The clot has formed. Release, look inside, and find the point.' : 'The guideline asks for 5 minutes or longer. Letting go early tears the young clot and the clock starts again.'}</Verdict>
                        : free && s.clot >= 1 ? (dry ? <Verdict tone="ok" title="It stopped with fingers alone">Look inside for the point, moisten the lining, teach the grip and the lean, and send home.</Verdict> : <Verdict tone="warn" title="Slower, but it oozes">You can see the point now. Spray, then silver nitrate, or a dissolving pack.</Verdict>)
                          : <Verdict tone="stop" title="Bleeding freely">Sit the patient up, lean forward, spit into a bowl. Gloves, eye cover, light, suction.</Verdict>}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Flow, clot time and vital signs come from a simple teaching model. The steps, minutes and pack choice come from the cited guideline.</p>
    </Frame>
  );
}

/* ───────────── 1b. eardrum ───────────── */
const DRUM_INFO: Record<Drum, { name: string; see: string; act: string; stories: { m: number; t: string }[] }> = {
  normal: { name: 'Normal drum', see: 'Pearl gray and see-through. The hammer handle shows and the light cone points down and forward.', act: 'No ear infection. Look for another cause of the pain: teeth, throat, jaw joint, neck.', stories: [{ m: 30, t: 'Cries after a long flight; runny nose for a week.' }, { m: 420, t: 'Ear pain for three days, worse on chewing. Hearing normal.' }] },
  aom: { name: 'Acute ear infection', see: 'The drum bulges toward you like a doughnut, yellow-red and cloudy. The handle and the light cone are lost, and it does not move with a puff of air.', act: 'Treat the pain today in everyone. Then use age, side and severity to choose drug or watching.', stories: [{ m: 14, t: 'Up all night, fever, pulls at one ear.' }, { m: 50, t: 'Cold for four days, now sharp ear pain.' }] },
  ome: { name: 'Fluid without infection', see: 'Amber fluid with a level or bubbles. The drum is flat or pulled in, not bulging, and there is no fever or strong pain.', act: 'No antibiotic. Fluid is common after a cold or a treated infection. Recheck; test hearing if it lasts 3 months.', stories: [{ m: 40, t: 'Turns the TV up. Ear infection three weeks ago, no pain now.' }, { m: 74, t: 'Feels blocked after a cold. No fever.' }] },
  perf: { name: 'Hole in the drum', see: 'A dark gap with a clean rim, and the space behind it in view.', act: 'Keep the ear dry. Never flush. If pus runs, use quinolone drops, which do not harm the inner ear. Most small tears close; ENT if not. Refer now for vertigo, facial weakness or deafness.', stories: [{ m: 200, t: 'Slapped on the ear, sudden pain, a drop of blood, hears less.' }, { m: 96, t: 'Pain, then sudden relief as fluid ran out on the pillow.' }] },
  chol: { name: 'Cholesteatoma', see: 'A white pearl or crust high at the back of the drum, above the hammer: skin growing where it does not belong, eating bone.', act: 'Not for drops alone. ENT within days; the same day for facial weakness, vertigo, fever or headache.', stories: [{ m: 132, t: 'Smelly ear on and off for a year, hears less.' }, { m: 480, t: 'Painless foul discharge that comes back after every course of drops.' }] },
  aoe: { name: 'Swimmer\'s ear', see: 'The canal itself is red, swollen and full of wet debris. The drum is hard to see. Pulling the ear or pushing the tragus hurts.', act: 'Clean the canal, wick if swollen shut, antibiotic drops for 7 days, pain relief. No antibiotic by mouth unless it spreads beyond the canal or the patient has diabetes or weak immunity.', stories: [{ m: 108, t: 'Swim camp in Orlando all week. Screams when the ear is touched.' }, { m: 260, t: 'Surfs daily, cleans the ears with cotton swabs.' }] },
};
function DrumPic({ kind, left, seed }: { kind: Drum; left: boolean; seed: number }) {
  const R = rng(seed * 13 + 5); const lvl = 100 + R() * 26, hx = 118 + R() * 18, hy = 134 + R() * 12, hr = 13 + R() * 9;
  const col = { normal: 'hsl(205 14% 82%)', aom: 'hsl(14 72% 62%)', ome: 'hsl(36 52% 70%)', perf: 'hsl(205 14% 80%)', chol: 'hsl(205 12% 76%)', aoe: 'hsl(10 30% 66%)' }[kind];
  return (
    <svg viewBox="0 0 220 220" className="mx-auto h-auto w-full max-w-[250px]" role="img" aria-label="View through the otoscope">
      <title>{`Otoscope view, ${left ? 'left' : 'right'} ear`}</title>
      <circle cx={110} cy={110} r={106} fill="#0b0d10" />
      <g transform={left ? 'translate(220 0) scale(-1 1)' : undefined}>
        <circle cx={110} cy={110} r={100} fill={kind === 'aoe' ? 'hsl(2 62% 58%)' : 'hsl(18 48% 66%)'} />
        <circle cx={112} cy={112} r={80} fill={col} stroke="hsl(30 30% 88%)" strokeWidth={3} />
        {kind === 'ome' && <><path d={`M36,${lvl} Q112,${lvl + 12} 188,${lvl} A80,80 0 0 1 36,${lvl}Z`} fill="hsl(34 78% 50%)" fillOpacity={0.55} /><path d={`M36,${lvl} Q112,${lvl + 12} 188,${lvl}`} fill="none" stroke="hsl(34 90% 34%)" strokeWidth={1.6} />{[[72, 20], [90, 26], [140, 22]].map(([x, d]) => <circle key={x} cx={x} cy={lvl + d} r={6} fill="hsl(45 60% 88%)" fillOpacity={0.6} stroke="hsl(34 80% 34%)" strokeWidth={1} />)}</>}
        {kind === 'aom' && <>
          <circle cx={112} cy={114} r={70} fill="hsl(46 82% 68%)" fillOpacity={0.55} /><circle cx={98} cy={96} r={44} fill="hsl(48 90% 84%)" fillOpacity={0.5} />
          <circle cx={112} cy={114} r={74} fill="none" stroke="hsl(4 74% 46%)" strokeWidth={8} strokeOpacity={0.5} /><path d="M104,104 Q112,96 122,106 Q118,116 108,114Z" fill="hsl(8 65% 42%)" fillOpacity={0.5} />
          {[0, 50, 95, 140, 190, 235, 290, 330].map((a) => { const r = (a * Math.PI) / 180; return <path key={a} d={`M${(112 + 78 * Math.cos(r)).toFixed(1)},${(112 + 78 * Math.sin(r)).toFixed(1)} Q${(112 + 60 * Math.cos(r + 0.2)).toFixed(1)},${(112 + 60 * Math.sin(r + 0.2)).toFixed(1)} ${(112 + 46 * Math.cos(r)).toFixed(1)},${(112 + 46 * Math.sin(r)).toFixed(1)}`} fill="none" stroke="hsl(355 78% 42%)" strokeWidth={1.8} />; })}
        </>}
        {kind !== 'aom' && kind !== 'aoe' && <>
          <path d="M126,44 Q124,82 112,116" fill="none" stroke="hsl(40 45% 92%)" strokeWidth={8} strokeLinecap="round" /><path d="M126,44 Q124,82 112,116" fill="none" stroke="hsl(35 25% 62%)" strokeWidth={1} />
          <circle cx={127} cy={46} r={6} fill="hsl(40 45% 94%)" stroke="hsl(35 25% 60%)" strokeWidth={1} />
          {(kind === 'normal' || kind === 'chol') && <path d="M113,118 L142,176 L162,162Z" fill="#fff" fillOpacity={kind === 'normal' ? 0.85 : 0.35} />}
        </>}
        {kind === 'perf' && <><ellipse cx={hx - 30} cy={hy} rx={hr * 1.25} ry={hr} fill="hsl(355 40% 20%)" stroke="hsl(38 40% 92%)" strokeWidth={3} /><ellipse cx={hx - 26} cy={hy + 3} rx={hr * 0.5} ry={hr * 0.35} fill="hsl(350 45% 46%)" /></>}
        {kind === 'chol' && <><path d="M58,54 Q72,34 100,40 Q110,58 96,72 Q74,82 60,72Z" fill="hsl(45 30% 95%)" stroke="hsl(38 40% 55%)" strokeWidth={1.8} /><path d="M66,56 Q80,48 94,52 M68,66 Q82,58 96,62" stroke="hsl(35 50% 52%)" strokeWidth={1.6} fill="none" /></>}
        {kind === 'aoe' && <><path d="M110,10 A100,100 0 1 0 110.1,10Z M104,72 C136,66 150,92 138,118 C130,146 96,146 84,122 C74,96 82,76 104,72Z" fillRule="evenodd" fill="hsl(2 66% 60%)" stroke="hsl(2 60% 42%)" strokeWidth={1.5} />{[[86, 84, 11], [128, 128, 13], [96, 132, 9], [134, 92, 8]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="hsl(52 55% 80%)" fillOpacity={0.92} stroke="hsl(46 45% 55%)" strokeWidth={0.8} />)}</>}
      </g>
      <text x={110} y={216} textAnchor="middle" fontSize={11} fill="#e8edf2" fontWeight={600}>{left ? 'Left ear' : 'Right ear'}</text>
    </svg>
  );
}
function EarDrum() {
  const q = useQuiz<Drum>(); const kind = pickFrom(DRUMS, q.seed); const info = DRUM_INFO[kind];
  const R = rng(q.seed * 7 + 3); const left = R() > 0.5; const st = info.stories[Math.floor(R() * info.stories.length)] ?? info.stories[0];
  const [months, setMonths] = useState(14); const [kg, setKg] = useState(11); const [both, setBoth] = useState(false); const [severe, setSevere] = useState(false); const [pus, setPus] = useState(false);
  const p = aomPlan({ months, both, severe, pus }); const d = amoxEar(kg);
  const dropsAge = st.m >= 156;
  return (
    <Frame id="ear-drum" title="Read the drum, then dose it" sub="A new ear each time. Name it, then see what it needs." src={['en-aap-aom', 'en-ahrq', 'en-cmn-aom', 'en-aoe', 'en-oflox']}>
      <div className="grid gap-4 md:grid-cols-2">
        <DrumPic kind={kind} left={left} seed={q.seed} />
        <div className="min-w-0 space-y-3">
          <p className="text-sm"><b>Age {ageM(st.m)}.</b> {st.t}</p>
          <Guess q={q} right={kind} ask="What is it?" options={DRUMS.map((v) => ({ v, l: DRUM_INFO[v].name }))} />
          {q.guess && <div className="fade-in space-y-2"><Verdict tone={q.guess === kind ? 'ok' : 'warn'} title={info.name}>{info.see}</Verdict><p className="text-sm"><b>Do:</b> {info.act}</p>
            {kind === 'aoe' && <p className="text-sm"><b>Drops for this patient:</b> ofloxacin 0.3%, {dropsAge ? '10' : '5'} drops once a day for 7 days ({dropsAge ? '13 years and older' : '6 months to 12 years'}).</p>}
            <Button onClick={q.next}><Shuffle className="h-4 w-4" /> Next ear</Button></div>}
        </div>
      </div>
      <div className="mt-4 rounded-xl border p-3">
        <div className="mb-2 font-semibold">Acute ear infection: treat or watch, and how much</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Slider label="Age" value={months} min={1} max={144} unit=" months" onChange={(v) => { setMonths(v); setKg(clamp(midWeight(v), 3, 60)); }} hint={months >= 24 ? ageM(months) : undefined} />
          <Slider label="Weight" value={kg} min={3} max={60} unit=" kg" onChange={setKg} />
          <Toggle label="Both ears" on={both} onChange={setBoth} /><Toggle label="Pus runs from the canal" on={pus} onChange={setPus} />
          <Toggle label="Severe" on={severe} onChange={setSevere} hint="Moderate or strong pain, pain 48 hours or more, or 39 °C (102.2 °F)" />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Verdict tone={p.act === 'treat' ? 'stop' : 'info'} title={p.act === 'treat' ? 'Antibiotic now' : 'Antibiotic or watch: decide with the parent'}>{p.why}</Verdict>
          <div className="grid grid-cols-2 gap-2"><Stat label="Amoxicillin, each dose" value={`${d.mg} mg`} /><Stat label="At 400 mg/5 mL" value={`${d.ml} mL`} /><Stat label="How often" value="2 a day" /><Stat label="How long" value={p.days} /></div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{kg} kg × 45 mg/kg = {Math.round(kg * 45)} mg{kg * 45 > 2000 ? ', capped at 2,000 mg a dose' : ''}. Amoxicillin in the last 30 days, or pink eyes with pus: use amoxicillin-clavulanate at the same amoxicillin dose. Better by 72 hours, or change the drug.</p>
      </div>
    </Frame>
  );
}

/* ───────────── 1c. objects in holes ───────────── */
type Way = 'blow' | 'grab' | 'hook' | 'flush' | 'drown' | 'now' | 'ent';
const WAYS: { v: Way; l: string }[] = [{ v: 'blow', l: 'Parent\'s kiss (positive pressure)' }, { v: 'grab', l: 'Alligator forceps' }, { v: 'hook', l: 'Right-angle hook or suction' }, { v: 'flush', l: 'Flush with warm water' }, { v: 'drown', l: 'Oil or lidocaine first, then remove' }, { v: 'now', l: 'Out this minute, no water, ENT if it sticks' }, { v: 'ent', l: 'Hands off, ENT with a microscope' }];
interface Hole { name: string; who: string; site: 'nose' | 'ear'; shape: 'bead' | 'battery' | 'bug' | 'bean' | 'foam' | 'magnet' | 'sand' | 'glass' | 'cotton'; ok: Way[]; speed: string; tone: 'ok' | 'warn' | 'stop'; why: string }
const HOLES: Hole[] = [
  { name: 'Smooth plastic bead', who: 'Girl, 3 years, told her brother.', site: 'nose', shape: 'bead', ok: ['blow', 'hook'], speed: 'Today', tone: 'ok', why: 'Forceps slide off and push a round bead deeper. The parent seals the child\'s mouth, closes the free nostril and gives a short puff. It worked in 59.9% (91 of 152) with no harm reported. A hook or suction catheter comes next, two tries at most.' },
  { name: 'Button battery', who: 'Boy, 2 years. Black discharge from one nostril.', site: 'nose', shape: 'battery', ok: ['now'], speed: 'Now', tone: 'stop', why: 'Current at the lining makes alkali that melts tissue, even in a flat battery. In 176 children, 31 had a hole in the septum, one after a single hour. No drops, no saline. Look at both sides of the septum after removal.' },
  { name: 'Live cockroach', who: 'Man, 34 years. Scratching noise, frantic.', site: 'ear', shape: 'bug', ok: ['drown'], speed: 'Now, for comfort', tone: 'warn', why: 'Kill it first: mineral oil or lidocaine in the canal, if the drum is whole. Then lift it out with forceps or suction. A live insect grips and scratches the drum.' },
  { name: 'Dried bean', who: 'Boy, 4 years.', site: 'ear', shape: 'bean', ok: ['hook'], speed: 'Today', tone: 'ok', why: 'Water makes seeds and beans swell and wedge. Pass a hook or loop behind it and draw it out. One failed try in an ear is enough: refer.' },
  { name: 'Piece of sponge', who: 'Girl, 4 years. Foul discharge from one nostril for two weeks.', site: 'nose', shape: 'foam', ok: ['grab'], speed: 'Today', tone: 'ok', why: 'One-sided foul discharge in a child is an object until you have looked. Soft and with an edge: forceps hold it well.' },
  { name: 'Two magnets across the septum', who: 'Girl, 13 years, copied a video.', site: 'nose', shape: 'magnet', ok: ['now'], speed: 'Now', tone: 'stop', why: 'They pinch the septum between them and cut off its blood. Slide them apart with instruments in both nostrils, at once.' },
  { name: 'Beach sand', who: 'Boy, 9 years, Clearwater. Drum seen and whole.', site: 'ear', shape: 'sand', ok: ['flush'], speed: 'Today', tone: 'ok', why: 'Small, loose and dry: water at body temperature floats it out. Cold water causes vertigo. Never flush when a hole in the drum is possible.' },
  { name: 'Glass splinter against the drum', who: 'Woman, 25 years, car window.', site: 'ear', shape: 'glass', ok: ['ent'], speed: 'Today, by ENT', tone: 'warn', why: 'Sharp and deep. Each blind pass cuts the canal or the drum. ENT takes glass, anything touching the drum, and every failed try.' },
  { name: 'Button battery', who: 'Boy, 5 years. Ear pain, hearing aid open on the table.', site: 'ear', shape: 'battery', ok: ['now'], speed: 'Now', tone: 'stop', why: 'Damage within a few hours. Water speeds it up, so never flush. If it does not lift out easily, call ENT at once.' },
  { name: 'Cotton tip', who: 'Man, 58 years.', site: 'ear', shape: 'cotton', ok: ['grab'], speed: 'Today', tone: 'ok', why: 'It has an edge to hold. Look for a scratch or a hole after it is out.' },
];
function ObjShape({ s, x, y }: { s: Hole['shape']; x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {s === 'bead' && <><circle r={11} fill="hsl(205 85% 52%)" stroke="hsl(210 80% 30%)" /><circle cx={-3} cy={-4} r={3} fill="#fff" fillOpacity={0.7} /></>}
      {s === 'battery' && <><rect x={-7} y={-14} width={14} height={28} rx={3} fill="hsl(210 8% 74%)" stroke="hsl(210 10% 34%)" /><path d="M-1,-14 V14" stroke="hsl(210 10% 40%)" /><path d="M-14,-10 q-5,10 0,20 M14,-10 q5,10 0,20" stroke="hsl(20 90% 45%)" strokeWidth={2} fill="none" /></>}
      {s === 'bug' && <><ellipse rx={15} ry={7} fill="hsl(22 60% 28%)" /><circle cx={14} r={5} fill="hsl(22 60% 22%)" /><path d="M-8,6 l-5,7 M0,7 l0,8 M8,6 l5,7 M-8,-6 l-5,-7 M0,-7 l0,-8 M8,-6 l5,-7 M18,-2 l9,-6 M18,2 l9,6" stroke="hsl(22 60% 22%)" strokeWidth={1.5} /></>}
      {s === 'bean' && <path d="M-13,-3 C-10,-13 10,-13 13,-3 C15,7 6,8 0,4 C-6,8 -15,7 -13,-3Z" fill="hsl(18 55% 42%)" stroke="hsl(18 55% 26%)" />}
      {s === 'foam' && <><path d="M-13,-9 L10,-12 L14,8 L-10,12Z" fill="hsl(52 85% 66%)" stroke="hsl(46 70% 40%)" />{[[-5, -3], [4, -5], [1, 4], [8, 3], [-7, 6]].map(([a, b]) => <circle key={`${a}${b}`} cx={a} cy={b} r={1.8} fill="hsl(46 60% 42%)" />)}</>}
      {s === 'magnet' && <><rect x={-12} y={-14} width={9} height={26} rx={2} fill="hsl(0 70% 50%)" stroke="#444" /><rect x={3} y={-14} width={9} height={26} rx={2} fill="hsl(215 70% 50%)" stroke="#444" /><path d="M-3,-1 H3" stroke="hsl(355 45% 50%)" strokeWidth={24} strokeOpacity={0.35} /></>}
      {s === 'sand' && [[-14, 6], [-8, 8], [-2, 5], [4, 8], [10, 6], [15, 9], [0, 10], [-11, 10], [7, 10]].map(([a, b]) => <circle key={`${a}${b}`} cx={a} cy={b} r={2.2} fill="hsl(40 60% 62%)" stroke="hsl(36 45% 38%)" strokeWidth={0.6} />)}
      {s === 'glass' && <path d="M-12,8 L2,-12 L12,4 L0,10Z" fill="hsl(190 60% 84%)" fillOpacity={0.85} stroke="hsl(190 60% 36%)" strokeWidth={1.4} />}
      {s === 'cotton' && <><ellipse rx={12} ry={8} fill="#fafafa" stroke="hsl(210 10% 60%)" /><path d="M-10,0 h-10" stroke="hsl(210 10% 60%)" strokeWidth={3} /></>}
    </g>
  );
}
function HoleObjects() {
  const q = useQuiz<Way>(); const h = pickFrom(HOLES, q.seed); const nose = h.site === 'nose'; const right = !!q.guess && h.ok.includes(q.guess);
  return (
    <Frame id="hole-objects" title="Something is in there" sub="The object decides the tool and the hurry." src={['en-fb', 'en-kiss', 'en-battery', 'en-earfb']}>
      <div className="grid gap-4 md:grid-cols-2">
        <svg viewBox="0 0 300 170" className="h-auto w-full rounded-xl bg-muted/50" role="img" aria-label={nose ? 'Nostril cut from the side' : 'Ear canal cut lengthwise'}>
          <title>{`${h.name} in the ${h.site}`}</title>
          {nose ? <>
            <path d="M96,14 C74,58 36,88 26,112 C20,132 40,142 70,138 L282,146 L282,30 C220,14 150,8 96,14Z" fill="hsl(18 45% 70%)" fillOpacity={0.6} stroke="hsl(18 35% 48%)" />
            <path d="M104,28 C88,66 56,94 46,112 C44,124 56,128 72,126 L276,132 L276,40 C220,28 160,24 104,28Z" fill="hsl(355 55% 28%)" fillOpacity={0.85} />
            {['M112,58 C160,46 220,50 262,62 C220,72 160,70 112,58Z', 'M96,86 C150,74 220,78 264,90 C220,102 150,100 96,86Z'].map((d) => <path key={d} d={d} fill="hsl(355 60% 74%)" stroke="hsl(355 45% 52%)" />)}
            <ObjShape s={h.shape} x={92} y={112} />
            <g fontSize={11} fill="currentColor"><text x={8} y={160}>nostril</text><text x={222} y={162}>throat, airway</text></g><path d="M170,158 h40" stroke="currentColor" strokeWidth={1.2} strokeDasharray="4 3" /><text x={106} y={162} fontSize={11} fill="currentColor">can fall back</text>
          </> : <>
            <path d="M8,20 C40,16 48,44 62,50 L238,42 L238,126 L62,118 C48,126 36,150 8,150Z" fill="hsl(18 45% 70%)" fillOpacity={0.6} stroke="hsl(18 35% 48%)" />
            <path d="M8,54 C36,56 52,62 66,64 C120,54 180,62 232,54 L226,114 C180,104 120,112 66,104 C52,106 36,114 8,116Z" fill="hsl(20 35% 30%)" fillOpacity={0.85} />
            <path d="M233,52 Q222,84 226,116" stroke="hsl(40 45% 88%)" strokeWidth={5} fill="none" /><path d="M236,58 L292,58 L292,112 L232,112" fill="hsl(355 35% 40%)" fillOpacity={0.5} />
            <ObjShape s={h.shape} x={h.shape === 'glass' ? 206 : h.shape === 'cotton' ? 120 : 158} y={h.shape === 'sand' ? 90 : 84} />
            <g fontSize={11} fill="currentColor"><text x={8} y={166}>opening</text><text x={196} y={146}>drum</text><path d="M212,134 L224,116" stroke="currentColor" /><text x={242} y={136}>middle</text><text x={242} y={149}>ear</text></g>
          </>}
        </svg>
        <div className="min-w-0 space-y-3">
          <p className="text-sm"><b>{h.name}, {h.site}.</b> {h.who}</p>
          <Guess q={q} right={h.ok} ask="First move?" options={WAYS} />
        </div>
      </div>
      {q.guess && <div className="fade-in mt-3 space-y-2"><Verdict tone={right ? 'ok' : h.tone === 'stop' ? 'stop' : 'warn'} title={`${right ? 'Right.' : 'Not first.'} ${WAYS.filter((w) => h.ok.includes(w.v)).map((w) => w.l).join(', or ')}`}>{h.why}</Verdict>
        <div className="flex flex-wrap items-center gap-3"><Stat label="How fast" value={h.speed} tone={h.tone === 'stop' ? RED : h.tone === 'warn' ? AMBER : GREEN} /><Button onClick={q.next}><Shuffle className="h-4 w-4" /> Next object</Button></div></div>}
    </Frame>
  );
}

/* ───────────── 1d. tuning fork ───────────── */
type Place = 'mid' | 'boneR' | 'airR' | 'boneL' | 'airL';
const LOSS_NAME: Record<Loss, string> = { none: 'Normal hearing', condR: 'Right ear blocked (conductive)', condL: 'Left ear blocked (conductive)', snR: 'Right inner ear or nerve', snL: 'Left inner ear or nerve' };
const LOSS_ACT: Record<Loss, string> = {
  none: 'Both tests normal. Look again at the story: ringing, vertigo, blocked feeling.',
  condR: 'Sound cannot get through canal, drum or little bones. Look with the otoscope: wax, fluid, a hole, swimmer\'s ear. Not an emergency by itself.',
  condL: 'Sound cannot get through canal, drum or little bones. Look with the otoscope: wax, fluid, a hole, swimmer\'s ear. Not an emergency by itself.',
  snR: 'Sudden and with a clean drum, this is an ear emergency. Same-day call to ENT, hearing test as soon as possible and within 14 days, steroid offered within 2 weeks. Any other nerve sign: think stroke.',
  snL: 'Sudden and with a clean drum, this is an ear emergency. Same-day call to ENT, hearing test as soon as possible and within 14 days, steroid offered within 2 weeks. Any other nerve sign: think stroke.',
};
function ForkTest() {
  const q = useQuiz<Loss>(); const loss = pickFrom(LOSSES, q.seed); const [place, setPlace] = useState<Place>('mid'); const [tried, setTried] = useState<Place[]>(['mid']);
  const c = useClock({ rate: 1, start: true }); const h = hear(loss, place); const wob = Math.sin(c.t * 40) * 2;
  const at: Record<Place, [number, number, number]> = { mid: [150, 40, 0], boneR: [52, 128, -62], airR: [34, 112, -20], boneL: [248, 128, 62], airL: [266, 112, 20] };
  const [x, y, rot] = at[place]; const go = (p: Place) => { setPlace(p); if (!tried.includes(p)) setTried([...tried, p]); };
  const say = (v: number) => (v < 0.05 ? 'nothing' : v < 0.35 ? 'faint' : v < 0.65 ? 'clear' : 'loud');
  const next = () => { q.next(); setPlace('mid'); setTried(['mid']); };
  const w = weber(loss);
  return (
    <Frame id="fork-test" title="One fork, two tests, one answer" sub="Weber: fork on the forehead. Rinne: behind the ear on bone, then beside the canal. Listen through the patient." src={['en-fork', 'en-ssnhl', 'en-msd-ssnhl']}>
      <div className="grid gap-4 md:grid-cols-2">
        <svg viewBox="0 0 300 230" className="h-auto w-full" role="img" aria-label="Face chart with tuning fork">
          <title>{`Fork at ${place === 'mid' ? 'the forehead' : place.startsWith('bone') ? 'the bone behind the ear' : 'the ear opening'}`}</title>
          <path d="M92,92 C92,44 208,44 208,92 L206,140 C200,180 172,204 150,206 C128,204 100,180 94,140Z" fill="hsl(24 40% 66%)" stroke="hsl(20 30% 42%)" />
          {[[82, 116, 'R'], [218, 116, 'L']].map(([ex, ey, id]) => <ellipse key={id} cx={Number(ex)} cy={Number(ey)} rx={11} ry={21} fill="hsl(24 40% 60%)" stroke="hsl(20 30% 42%)" />)}
          <g fill="none" stroke="hsl(20 30% 34%)" strokeWidth={2} strokeLinecap="round"><path d="M118,112 h20 M162,112 h20 M150,120 v22 l-7,4 M132,170 q18,10 36,0" /></g>
          {(['R', 'L'] as const).map((s) => { const v = h[s], ex = s === 'R' ? 82 : 218, dir = s === 'R' ? -1 : 1; return <g key={s}>{[1, 2, 3].map((i) => <path key={i} d={`M${ex + dir * (8 + i * 9)},${116 - i * 7} q${dir * 8},${i * 7} 0,${i * 14}`} fill="none" stroke={v > 0.65 ? RED : BLUE} strokeWidth={3} strokeOpacity={v * 3 >= i - 0.6 ? 0.9 : 0.1} />)}</g>; })}
          <g transform={`translate(${x} ${y}) rotate(${rot})`}><path d={`M${-9 + wob * 0.5},-32 V-8 Q${-9},2 0,2 Q9,2 9,-8 V-32`} fill="none" stroke="hsl(210 12% 45%)" strokeWidth={4.5} strokeLinecap="round" /><path d="M0,2 V22" stroke="hsl(210 12% 45%)" strokeWidth={5} strokeLinecap="round" /></g>
          <g fontSize={12} fill="currentColor" textAnchor="middle"><text x={40} y={180} fontWeight={700}>Right ear</text><text x={40} y={196}>{say(h.R)}</text><text x={260} y={180} fontWeight={700}>Left ear</text><text x={260} y={196}>{say(h.L)}</text></g>
        </svg>
        <div className="min-w-0 space-y-3">
          <div><div className="mb-1 text-sm font-medium">Put the 512 Hz fork</div><div className="flex flex-wrap gap-1.5">{([['mid', 'Forehead'], ['boneR', 'Bone, right'], ['airR', 'Air, right'], ['boneL', 'Bone, left'], ['airL', 'Air, left']] as [Place, string][]).map(([p, l]) => <Chip key={p} on={place === p} onClick={() => go(p)}>{l}{tried.includes(p) ? ' ✓' : ''}</Chip>)}</div></div>
          <Button variant="outline" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Still</> : <><Play className="h-4 w-4" /> Vibrate</>}</Button>
          <Guess q={q} right={loss} ask="Where is the fault?" options={LOSSES.map((v) => ({ v, l: LOSS_NAME[v] }))} />
        </div>
      </div>
      {q.guess && <div className="fade-in mt-3 space-y-2">
        <Verdict tone={q.guess === loss ? 'ok' : 'warn'} title={LOSS_NAME[loss]}>Weber {w === 'middle' ? 'stays in the middle' : `goes to the ${w === 'R' ? 'right' : 'left'} ear`}{loss.startsWith('cond') ? ', the bad one: a blocked ear hears its own bone better' : loss.startsWith('sn') ? ', the good one: the bad side cannot hear bone or air' : ''}. Rinne: right {rinne(loss, 'R') ? 'air louder (normal)' : 'bone louder (blocked)'}, left {rinne(loss, 'L') ? 'air louder (normal)' : 'bone louder (blocked)'}.</Verdict>
        <p className="text-sm">{LOSS_ACT[loss]}</p><Button onClick={next}><Shuffle className="h-4 w-4" /> Next patient</Button></div>}
    </Frame>
  );
}

/* ───────────── 2a. neck spaces ───────────── */
type Space = 'pta' | 'rpa' | 'ppa' | 'ludwig';
interface SpaceInfo { name: string; where: string; who: string; voice: number; jaw: number; stiff: number; air: number; look: string; test: string; drug: string; drain: string; home: string }
const SPACE: Record<Space, SpaceInfo> = {
  pta: { name: 'Beside the tonsil (peritonsillar)', where: 'Between the tonsil and the muscle wall of the throat.', who: 'Teens and adults, most often 20 to 40 years.', voice: 3, jaw: 3, stiff: 0, air: 1, look: 'One tonsil pushed in and down, soft palate full, uvula pointing to the other side. Hot-potato voice, ear pain, drool.', test: 'Your eyes. Ultrasound through the mouth tells pus from swelling. CT with contrast when unsure or when it may have spread.', drug: 'Adult: ampicillin-sulbactam 3 g IV every 6 hours, then amoxicillin-clavulanate 875 mg twice a day; 10 to 14 days in all. Penicillin allergy: clindamycin 900 mg IV every 8 hours or 300 to 450 mg by mouth every 8 hours. Dexamethasone 10 mg once eases pain.', drain: 'Needle or small cut work equally well. Needle no deeper than 8 mm: the carotid lies about 2 cm behind and to the side. Under 1 cm with an open mouth and a normal voice: drugs alone can do.', home: 'Most go home if they drink after drainage. See again in 24 to 36 hours. It comes back in 10 to 15%.' },
  rpa: { name: 'Behind the throat (retropharyngeal)', where: 'Between the back wall of the throat and the spine, in lymph nodes that shrink after about age 5.', who: 'Three of four are under 5 years. In an adult: a bone, a scope or a stab injury.', voice: 2, jaw: 1, stiff: 3, air: 2, look: 'Fever, will not look up or turn the head, drools, noisy breath. Looks like meningitis or croup, but the child refuses to extend the neck.', test: 'Side film in a stable child, neck extended, breathing in: over 7 mm at C2 or 14 mm at C6. CT with contrast shows pus and its size.', drug: 'Ceftriaxone 50 to 75 mg/kg IV once a day, or clindamycin; add cover for resistant staph where common.', drain: 'Small ones often heal on antibiotics, for about 3 weeks. Operating room for over 3 cm, a threatened airway, weak immunity, or no gain on drugs.', home: 'Admit all. ENT and anesthesia know early.' },
  ppa: { name: 'Side of the throat (parapharyngeal)', where: 'The fat triangle beside the throat. Its back half holds the carotid, the jugular vein and four nerves.', who: 'Any age, after a tonsil or tooth infection.', voice: 1, jaw: 2, stiff: 2, air: 2, look: 'Front half: locked jaw, hard swelling at the jaw angle, tonsil pushed in but not itself inflamed. Back half: little trismus, rigors, a droopy lid with a small pupil, hoarse voice, bleeding.', test: 'CT of the neck with contrast, always.', drug: 'IV ceftriaxone, ampicillin-sulbactam (adult 3 g every 6 hours) or clindamycin.', drain: 'Usually needs surgery.', home: 'Admit. Rigors plus a tender cord along the neck: think of a clotted, infected jugular vein (Lemierre).' },
  ludwig: { name: 'Under the tongue and jaw (Ludwig)', where: 'Both sides, above and below the muscle floor of the mouth. The tongue has only one way to go: up and back.', who: 'Adults with a rotten second or third lower molar.', voice: 3, jaw: 2, stiff: 1, air: 3, look: 'Floor of the mouth hard as wood, tongue lifted, both sides swollen under the jaw, drool, cannot lie flat. No lump to feel: it is spreading cellulitis.', test: 'Airway plan first, CT after. Do not send a patient who cannot lie flat to the scanner alone.', drug: 'Ampicillin-sulbactam 3 g IV every 6 hours in adults, or clindamycin 900 mg IV every 8 hours. Take out the tooth.', drain: 'Surgeon for pus, gas or no quick gain.', home: 'Intensive care. The airway team comes to the patient, awake and upright (see Intubation).' },
};
const Dots = ({ label, n, words }: { label: string; n: number; words: string[] }) => (
  <div className="flex items-center justify-between gap-2 text-sm"><span>{label}</span><span className="flex items-center gap-1"><span className="text-xs text-muted-foreground">{words[n]}</span>{[1, 2, 3].map((i) => <span key={i} className="inline-block h-3 w-3 rounded-full border" style={{ background: i <= n ? (n === 3 ? RED : AMBER) : 'transparent' }} />)}</span></div>
);
function NeckCut({ sp, k }: { sp: Space | null; k: number }) {
  const s = k / 10; const pta = sp === 'pta' ? s : 0, rpa = sp === 'rpa' ? s : 0, ppa = sp === 'ppa' ? s : 0;
  const shift = pta * 20 + ppa * 14; const ax = 170 + shift * 0.55, ay = 146 - rpa * 16, rx = 27 - shift * 0.55, ry = 15 - rpa * 9;
  return (
    <svg viewBox="0 0 340 300" className="h-auto w-full" role="img" aria-label="Neck cut across at tonsil height, front at the top">
      <title>{`Cross-section at the tonsils${sp ? `, pus: ${SPACE[sp].name}` : ''}`}</title>
      <path d="M170,14 C262,14 326,86 322,176 C318,252 250,290 170,290 C90,290 22,252 18,176 C14,86 78,14 170,14Z" fill="hsl(20 45% 76%)" stroke="hsl(18 35% 50%)" />
      <path d="M58,178 C50,112 88,42 170,36 C252,42 290,112 282,178" fill="none" stroke="hsl(44 40% 88%)" strokeWidth={15} strokeLinecap="round" /><path d="M58,178 C50,112 88,42 170,36 C252,42 290,112 282,178" fill="none" stroke="hsl(40 25% 55%)" strokeWidth={1} />
      <ellipse cx={170} cy={90} rx={64} ry={42} fill="hsl(352 48% 58%)" stroke="hsl(352 40% 42%)" /><path d="M170,52 V128" stroke="hsl(352 40% 46%)" />
      {[84, 256].map((x) => <ellipse key={x} cx={x} cy={138} rx={14} ry={36} fill={sp === 'pta' && x === 84 ? `hsl(5 ${50 + 30 * s}% 45%)` : 'hsl(5 45% 50%)'} stroke="hsl(5 40% 34%)" />)}
      {[[108, 160], [232, 160]].map(([x, y]) => <path key={x} d={`M${x},${y - 30} L${x + 15},${y + 20} L${x - 15},${y + 20}Z`} fill="hsl(46 70% 76%)" stroke="hsl(42 45% 56%)" />)}
      {[[102, 196, 'hsl(355 75% 50%)', 8], [84, 204, 'hsl(215 60% 50%)', 10], [238, 196, 'hsl(355 75% 50%)', 8], [256, 204, 'hsl(215 60% 50%)', 10]].map(([x, y, f, r]) => <circle key={`${x}`} cx={Number(x) - (sp === 'ppa' && Number(x) < 170 ? s * 6 : 0)} cy={Number(y) + (sp === 'ppa' && Number(x) < 170 ? s * 9 : 0)} r={Number(r)} fill={String(f)} stroke="#fff" strokeWidth={1} />)}
      {[146, 194].map((x) => <ellipse key={x} cx={x} cy={207} rx={21} ry={10} fill="hsl(5 40% 52%)" stroke="hsl(5 35% 38%)" />)}
      <ellipse cx={170} cy={236} rx={36} ry={21} fill="hsl(44 40% 88%)" stroke="hsl(40 25% 55%)" /><circle cx={170} cy={270} r={11} fill="hsl(50 60% 90%)" stroke="hsl(40 25% 55%)" />
      <path d="M118,190 Q170,180 222,190" fill="none" stroke="hsl(205 60% 45%)" strokeWidth={1.4} strokeDasharray="4 3" />
      <path d={`M${ax - rx - 5},${ay - 22} C${ax - rx - 22},${ay} ${ax - rx - 6},${ay + 24} ${ax},${ay + ry + 6} C${ax + rx + 10},${ay + 24} ${ax + rx + 20},${ay} ${ax + rx + 5},${ay - 22}Z`} fill="hsl(352 55% 66%)" />
      <ellipse cx={ax} cy={ay} rx={Math.max(5, rx)} ry={Math.max(4, ry)} fill="#0b0d10" />
      <ellipse cx={128 + shift} cy={142 - rpa * 12} rx={14} ry={19} fill={pta ? 'hsl(355 75% 48%)' : 'hsl(352 58% 60%)'} stroke="hsl(352 50% 38%)" /><ellipse cx={212 + shift * 0.1} cy={142 - rpa * 12} rx={14} ry={19} fill="hsl(352 58% 60%)" stroke="hsl(352 50% 38%)" />
      <circle cx={ax + (pta ? 5 : 0)} cy={ay - 6} r={5} fill="hsl(352 60% 64%)" stroke="hsl(352 50% 38%)" />
      {pta > 0 && <ellipse cx={112} cy={138} rx={4 + 14 * s} ry={6 + 18 * s} fill="hsl(58 70% 62%)" stroke="hsl(50 75% 34%)" strokeWidth={2} />}
      {rpa > 0 && <ellipse cx={160} cy={181 - 6 * s} rx={8 + 30 * s} ry={3 + 14 * s} fill="hsl(58 70% 62%)" stroke="hsl(50 75% 34%)" strokeWidth={2} />}
      {ppa > 0 && <ellipse cx={105} cy={164} rx={5 + 15 * s} ry={6 + 18 * s} fill="hsl(58 70% 62%)" stroke="hsl(50 75% 34%)" strokeWidth={2} />}
      <g fontSize={10} fill="hsl(20 40% 14%)" fontWeight={600}><text x={170} y={82} textAnchor="middle">tongue</text><text x={170} y={239} textAnchor="middle">spine</text><text x={224} y={110}>jaw muscle</text><text x={218} y={222}>carotid, vein</text><text x={170} y={30} textAnchor="middle" fontSize={9.5}>jaw bone</text><text x={208} y={130} fontSize={9.5}>tonsil</text></g>
      <text x={6} y={12} fontSize={10} fill="currentColor">front</text><text x={6} y={296} fontSize={10} fill="currentColor">back</text>
    </svg>
  );
}
function FloorCut({ k }: { k: number }) {
  const s = k / 10; const up = 34 * s;
  return (
    <svg viewBox="0 0 340 300" className="h-auto w-full" role="img" aria-label="Mouth cut from ear to ear, seen from the front">
      <title>{`Floor of the mouth, swelling ${k} of 10`}</title>
      <path d="M34,30 H306 V180 C306,236 246,276 170,278 C94,276 34,236 34,180Z" fill="hsl(20 45% 76%)" stroke="hsl(18 35% 50%)" />
      <path d="M52,52 Q170,26 288,52" fill="none" stroke="hsl(44 40% 88%)" strokeWidth={10} /><path d="M72,58 Q170,36 268,58 L262,118 H78Z" fill="#0b0d10" />
      <path d={`M94,${142 - up * 0.3} C86,${96 - up * 0.9} 128,${78 - up} 170,${78 - up} C212,${78 - up} 254,${96 - up * 0.9} 246,${142 - up * 0.3} C220,154 120,154 94,${142 - up * 0.3}Z`} fill="hsl(352 48% 58%)" stroke="hsl(352 40% 42%)" />
      <path d="M78,138 C112,160 140,170 170,172 C200,170 228,160 262,138" fill="none" stroke="hsl(5 50% 42%)" strokeWidth={9} />
      {s > 0 && <><path d={`M90,136 C130,${152 - 10 * s} 210,${152 - 10 * s} 250,136 C222,158 196,164 170,164 C144,164 118,158 90,136Z`} fill="hsl(58 70% 62%)" fillOpacity={0.3 + 0.6 * s} stroke="hsl(50 75% 34%)" strokeWidth={1.5} /><path d={`M74,154 C112,182 140,186 170,186 C200,186 228,182 266,154 C${272 + 10 * s},${184 + 30 * s} 214,${200 + 36 * s} 170,${202 + 38 * s} C126,${200 + 36 * s} ${68 - 10 * s},${184 + 30 * s} 74,154Z`} fill="hsl(14 78% 56%)" fillOpacity={0.25 + 0.5 * s} stroke="hsl(5 70% 40%)" strokeWidth={1.5} /></>}
      {[62, 278].map((x) => <g key={x}><rect x={x - 14} y={104} width={28} height={58} rx={12} fill="hsl(44 40% 88%)" stroke="hsl(40 25% 55%)" /><path d={`M${x - 9},106 L${x - 8},84 Q${x},78 ${x + 8},84 L${x + 9},106 L${x + 4},130 L${x},112 L${x - 4},130Z`} fill={x === 62 ? 'hsl(32 45% 62%)' : 'hsl(48 40% 95%)'} stroke="hsl(40 25% 45%)" />{x === 62 && <circle cx={x} cy={90} r={5} fill="hsl(24 60% 22%)" />}</g>)}
      <path d="M140,250 Q170,262 200,250" fill="none" stroke="hsl(44 40% 88%)" strokeWidth={8} strokeLinecap="round" />
      <g fontSize={10} fontWeight={600} fill="hsl(20 40% 14%)"><text x={170} y={120} textAnchor="middle">tongue</text><text x={170} y={274} textAnchor="middle">hyoid bone</text><text x={170} y={180} textAnchor="middle" fill="hsl(5 60% 24%)">muscle floor</text></g>
      <text x={8} y={18} fontSize={10} fill="currentColor">roof of the mouth</text><text x={8} y={296} fontSize={10} fill="currentColor">decayed lower molar, left of the picture</text>
    </svg>
  );
}
const SPACE_Q: { t: string; a: Space; why: string }[] = [
  { t: 'Boy, 3 years. Fever 39.4 °C (102.9 °F), drools, holds his head still and cries when asked to look up at the ceiling.', a: 'rpa', why: 'Age under 5 and a neck that will not extend.' },
  { t: 'Woman, 24 years. Five days of sore throat, now worse on the left. Opens her mouth two fingers. Uvula points right.', a: 'pta', why: 'Trismus and a uvula pushed away from the full side.' },
  { t: 'Man, 47 years, diabetes, toothache for a week. Sits forward, tongue lifted, skin under the jaw hard on both sides.', a: 'ludwig', why: 'Both sides, wood-hard, tongue up, bad lower molar.' },
  { t: 'Man, 31 years. After a molar infection: locked jaw, hard swelling at the jaw angle, tonsil pushed in but pale. Now a small pupil and droopy lid on that side.', a: 'ppa', why: 'The nerves beside the carotid are hit: the back half of the parapharyngeal space.' },
  { t: 'Girl, 16 years. Hot-potato voice, ear pain on the right, foul breath, soft palate bulging above the right tonsil.', a: 'pta', why: 'The bulge sits above the tonsil and the voice is muffled.' },
  { t: 'Man, 58 years. Fish bone removed three days ago. Severe neck pain, fever, normal tonsils, back wall of the throat bulges to one side.', a: 'rpa', why: 'In adults an injury to the back wall seeds the space.' },
  { t: 'Woman, 19 years. Sore throat a week ago. Now rigors, a tender cord along the front edge of the neck muscle, and cough with chest pain.', a: 'ppa', why: 'Infected clot in the jugular vein with seeding to the lung: Lemierre syndrome.' },
  { t: 'Woman, 36 years, two days after a lower wisdom tooth was pulled. Drools, cannot swallow, floor of the mouth like a board.', a: 'ludwig', why: 'Board-hard floor of the mouth after a lower molar.' },
];
function NeckSpaces() {
  const [mode, setMode] = useState<'map' | 'quiz'>('map'); const [sp, setSp] = useState<Space>('pta'); const [k, setK] = useState(6);
  const q = useQuiz<Space>(); const it = pickFrom(SPACE_Q, q.seed); const show: Space | null = mode === 'map' ? sp : q.guess ? it.a : null; const S = show ? SPACE[show] : null; const size = mode === 'map' ? k : 7;
  const open = show === null ? 100 : Math.max(8, Math.round(100 - size * (show === 'ludwig' ? 9 : show === 'rpa' ? 7.5 : 5.5)));
  return (
    <Frame id="neck-spaces" title="Where is the pus?" sub="Fill a space and watch what it pushes: that push is the exam." src={['en-pta', 'en-rpa', 'en-ppa', 'en-ludwig', 'en-film']}>
      <Segmented value={mode} onChange={(v) => setMode(v as 'map' | 'quiz')} options={[{ v: 'map', l: 'Fill a space' }, { v: 'quiz', l: 'Guess from the bedside' }]} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">{show === 'ludwig' ? <FloorCut k={size} /> : <NeckCut sp={show} k={size} />}
          <div className="mt-2"><div className="mb-1 flex justify-between text-xs"><span>Airway left open (drawing)</span><span className="font-semibold" aria-live="polite">{open}%</span></div><div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full transition-all" style={{ width: `${open}%`, background: open > 65 ? GREEN : open > 40 ? AMBER : RED }} /></div></div>
        </div>
        <div className="min-w-0 space-y-3">
          {mode === 'map' ? <>
            <div className="flex flex-wrap gap-1.5">{(Object.keys(SPACE) as Space[]).map((x) => <Chip key={x} on={sp === x} onClick={() => setSp(x)}>{SPACE[x].name}</Chip>)}</div>
            <Slider label="Amount of pus or swelling" value={k} min={0} max={10} unit=" of 10" onChange={setK} />
          </> : <><p className="rounded-xl border-2 border-dashed p-3 text-sm font-medium">{it.t}</p><Guess q={q} right={it.a} ask="Which space?" options={(Object.keys(SPACE) as Space[]).map((v) => ({ v, l: SPACE[v].name }))} />{q.guess && <><Verdict tone={q.guess === it.a ? 'ok' : 'warn'} title={SPACE[it.a].name}>{it.why}</Verdict><Button onClick={q.next}><Shuffle className="h-4 w-4" /> Next patient</Button></>}</>}
          {S && <div className="space-y-1.5 rounded-xl border p-3"><Dots label="Muffled voice" n={S.voice} words={['no', 'a little', 'yes', 'marked']} /><Dots label="Jaw will not open" n={S.jaw} words={['no', 'a little', 'yes', 'marked']} /><Dots label="Neck stiff" n={S.stiff} words={['no', 'a little', 'yes', 'marked']} /><Dots label="Airway threat" n={S.air} words={['low', 'watch', 'real', 'first problem']} /></div>}
        </div>
      </div>
      {S && <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">{([['Where', S.where], ['Who', S.who], ['Look', S.look], ['Test', S.test], ['Antibiotic', S.drug], ['Drain', S.drain], ['Next', S.home]] as [string, string][]).map(([a, b]) => <p key={a} className="rounded-xl bg-muted/50 p-2.5"><b>{a}.</b> {b}</p>)}</div>}
    </Frame>
  );
}

/* ───────────── 2b. strep path ───────────── */
function StrepPath() {
  const [age, setAge] = useState(8); const [kg, setKg] = useState(26); const [fever, setFever] = useState(true); const [noCough, setNoCough] = useState(true); const [nodes, setNodes] = useState(true); const [tonsil, setTonsil] = useState(false);
  const [viral, setViral] = useState(false); const [risk, setRisk] = useState(false); const [allergy, setAllergy] = useState<'none' | 'mild' | 'severe'>('none');
  const score = mcIsaac({ age, fever, noCough, nodes, tonsil }); const b = strepBand(score); const am = amoxStrep(kg); const az = azithro(kg);
  const load = (a: number, w: number, s: boolean[]) => { setAge(a); setKg(w); setFever(s[0]); setNoCough(s[1]); setNodes(s[2]); setTonsil(s[3]); setViral(s[4]); setRisk(false); };
  const res: { tone: 'ok' | 'warn' | 'stop' | 'info'; t: string; b: string; test: boolean } = viral && !risk ? { tone: 'ok', t: 'Virus signs: no strep test', b: 'Cough, runny nose, hoarse voice, mouth ulcers or red eyes point to a virus. A positive test here usually finds a harmless carrier.', test: false }
    : age < 3 && !risk ? { tone: 'ok', t: 'Under 3 years: no strep test as a rule', b: 'Strep throat and rheumatic fever are rare at this age, and the score was not made for it. Test if a brother, sister or parent has proven strep.', test: false }
      : b === 0 && !risk ? { tone: 'ok', t: `Score ${score}: skip the test`, b: 'About 1 in 8 to 1 in 13 would test positive, and part of those are carriers. Treat the pain.', test: false }
        : { tone: b === 2 ? 'warn' : 'info', t: `${risk && b === 0 ? 'High risk: test in spite of the score' : `Score ${score}: swab`}`, b: `Give an antibiotic only for a positive test. ${age >= 3 && age < 18 ? 'Rapid antigen test negative in a child: send a throat culture.' : 'Adults: a negative rapid test ends it, no culture.'}`, test: true };
  const drugs: [string, string][] = allergy === 'none' ? [['Amoxicillin by mouth', `${am.mg} mg once a day for 10 days (${am.ml} mL at 400 mg/5 mL). 50 mg/kg, max 1,000 mg.`], ['Or one shot: penicillin G benzathine IM', `${benzathine(kg).toLocaleString('en-US')} units once. Under 27 kg 600,000; from 27 kg 1,200,000.`]]
    : allergy === 'mild' ? [['Cephalexin by mouth', `${cephalexin(kg)} mg twice a day for 10 days. 20 mg/kg a dose, max 500 mg. Not after hives or anaphylaxis to penicillin.`]]
      : [['Clindamycin by mouth', `${clinda(kg)} mg three times a day for 10 days. 7 mg/kg a dose, max 300 mg.`], ['Or azithromycin', `${az[0]} mg on day 1, then ${az[1]} mg once a day on days 2 to 5. Resistance varies by region.`]];
  return (
    <Frame id="strep-path" title="Sore throat: swab or skip?" sub="The 2025 guideline asks for a score before a swab, to spare the low-risk patients the test." src={['en-idsa25', 'en-cdc-gas', 'en-dexa']}>
      <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs"><span className="text-muted-foreground">Try:</span>{([['Girl, 8, classic', 8, 26, [true, true, true, true, false]], ['Boy, 5, cough and runny nose', 5, 19, [true, false, false, false, true]], ['Man, 52', 52, 82, [false, true, false, true, false]], ['Toddler, 2', 2, 12, [true, true, false, false, false]]] as [string, number, number, boolean[]][]).map(([l, a, w, s]) => <button key={l} type="button" onClick={() => load(a, w, s)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{l}</button>)}</div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Slider label="Age" value={age} min={1} max={80} unit=" years" onChange={setAge} hint={age < 15 ? 'Age 3 to 14: 1 point' : age >= 45 ? '45 and over: minus 1 point' : '15 to 44: 0 points'} />
          <Slider label="Weight" value={kg} min={8} max={110} unit=" kg" onChange={setKg} />
          <Toggle label="Fever over 38 °C (100.4 °F)" on={fever} onChange={setFever} /><Toggle label="No cough" on={noCough} onChange={(v) => setNoCough(v)} /><Toggle label="Tender nodes in the front of the neck" on={nodes} onChange={setNodes} /><Toggle label="Tonsils swollen or with pus" on={tonsil} onChange={setTonsil} />
          <Toggle label="Clear virus signs" on={viral} onChange={setViral} hint="Runny nose, hoarse, mouth ulcers, red eyes" /><Toggle label="High risk" on={risk} onChange={setRisk} hint="Strep at home, past rheumatic fever, scarlet rash, possible abscess" />
        </div>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 320 176" className="h-auto w-full" role="img" aria-label="Chance of a positive strep test by score">
            <title>{`McIsaac score ${score}: ${STREP_BAND[b].lo} to ${STREP_BAND[b].hi} percent positive`}</title>
            {[0, 20, 40, 60, 80].map((v) => <g key={v}><line x1={34} x2={312} y1={140 - v * 1.5} y2={140 - v * 1.5} stroke="currentColor" strokeOpacity={0.15} /><text x={30} y={143 - v * 1.5} fontSize={10} textAnchor="end" fill="currentColor">{v}%</text></g>)}
            {STREP_BAND.map((x, i) => <g key={x.label}><rect x={52 + i * 90} y={140 - x.hi * 1.5} width={62} height={x.hi * 1.5} rx={5} fill={i === b ? 'hsl(10 75% 52%)' : 'currentColor'} fillOpacity={i === b ? 0.85 : 0.15} /><line x1={52 + i * 90} x2={114 + i * 90} y1={140 - x.lo * 1.5} y2={140 - x.lo * 1.5} stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 3" /><text x={83 + i * 90} y={134 - x.hi * 1.5} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor" stroke="hsl(var(--card))" strokeWidth={4} paintOrder="stroke">{x.lo} to {x.hi}%</text><text x={83 + i * 90} y={155} fontSize={11} textAnchor="middle" fill="currentColor">score {x.label}</text></g>)}
            <text x={173} y={171} fontSize={10} textAnchor="middle" fill="currentColor">positive for strep, across studies</text>
          </svg>
          <Verdict tone={res.tone} title={res.t}>{res.b}</Verdict>
          {res.test && <div className="rounded-xl border p-3"><div className="mb-2 text-sm font-semibold">If the test is positive</div><Segmented label="Penicillin allergy" value={allergy} onChange={(v) => setAllergy(v)} options={[{ v: 'none', l: 'None' }, { v: 'mild', l: 'Mild, late rash' }, { v: 'severe', l: 'Hives, anaphylaxis' }]} /><ul className="mt-2 space-y-1.5 text-sm">{drugs.map(([a, c]) => <li key={a}><b>{a}:</b> {c}</li>)}</ul><p className="mt-2 text-xs text-muted-foreground">Back to school when fever is gone and at least 12 to 24 hours after the first dose.</p></div>}
          <p className="text-sm"><b>Pain that stops drinking (5 years and older):</b> dexamethasone {dexaThroat(kg)} mg by mouth once (0.6 mg/kg, max 10 mg). It works about 5 hours sooner than placebo. Patients with mononucleosis or an abscess were not in those trials.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2c. neck film ───────────── */
const FILM_INFO: Record<Film, { name: string; age: number; t: string; see: string; act: string; c2: number; c6: number }> = {
  epi: { name: 'Epiglottitis', age: 41, t: 'Man, 41 years. One day of the worst sore throat of his life, normal-looking tonsils, drools.', see: 'The epiglottis is a fat thumb instead of a thin leaf, and the air pocket in front of it is gone.', act: 'Sit him up, ICU, ENT and anesthesia at the bedside, ceftriaxone 2 g IV. A child with this story never goes to the film room: operating room first.', c2: 4, c6: 14 },
  rpa: { name: 'Pus behind the throat', age: 3, t: 'Girl, 3 years. Fever, drools, will not look up.', see: 'The gray band in front of the spine is far too wide and pushes the airway forward. The normal curve of the neck is lost.', act: 'CT with contrast, IV antibiotic, ENT. Operating room if the airway is threatened or the pus is large.', c2: 13, c6: 19 },
  normal: { name: 'Normal side film', age: 5, t: 'Boy, 5 years. Said he swallowed a fish bone, now eats toast.', see: 'Thin leaf of an epiglottis, open pocket in front of it, narrow gray band before C2 to C4, a wider one below C4 where the gullet starts.', act: 'A normal film does not show fish bone or plastic. Pain, drool or refusal to drink still needs a look.', c2: 4, c6: 9 },
  croup: { name: 'Croup', age: 2, t: 'Girl, 20 months. Bark and stridor since midnight. Front film.', see: 'The air column narrows evenly to a point just under the cords: a church steeple.', act: 'A bedside diagnosis: the film was not needed. Dexamethasone for every child.', c2: 5, c6: 9 },
  trach: { name: 'Bacterial tracheitis', age: 6, t: 'Boy, 6 years. Three days of "croup", now 40 °C (104 °F), gray and toxic. Epinephrine by nebulizer did nothing. Front film.', see: 'Narrow under the cords with ragged, uneven walls: sheets of pus peel off inside.', act: 'Operating room to clear the airway, vancomycin plus ceftriaxone, ICU.', c2: 5, c6: 9 },
  coin: { name: 'Coin in the gullet', age: 3, t: 'Boy, 3 years. Drools since playing with a purse. Front film.', see: 'A full round disc seen face-on from the front lies in the gullet. A disc in the windpipe usually shows its edge.', act: 'Look at the rim: a double ring or a step means a button battery, and that is an emergency within minutes. A coin with drool or pain comes out now.', c2: 5, c6: 9 },
  bent: { name: 'False widening: neck bent, breathing out', age: 2, t: 'Boy, 2 years. Cried through the film, chin on his chest. Mild cold, moves his neck freely now.', see: 'The band looks wide, but the neck is flexed and the child is breathing out. Loose tissue folds up.', act: 'Repeat with the neck extended while breathing in, before you order a CT.', c2: 9, c6: 15 },
};
function SideFilm({ film, ruler }: { film: Film; ruler: boolean }) {
  const f = FILM_INFO[film]; const child = f.age < 15; const mm = child ? 2.7 : 2; const bodyW = child ? 34 : 38;
  const lean = film === 'bent' ? 1 : film === 'rpa' ? 0.35 : -0.35;
  // front edge of the spine and width of tissue in px at height y
  const fx = (y: number) => 146 + lean * 26 * Math.sin(((y - 50) / 190) * Math.PI) * (film === 'bent' ? 1 : 0.6);
  const pv = (y: number) => { const t = clamp((y - 78) / 142, 0, 1); const step = t < 0.45 ? 0 : clamp((t - 0.45) / 0.18, 0, 1); const base = f.c2 + (f.c6 - f.c2) * step; return (base + (film === 'rpa' ? 6 * Math.sin(clamp(t * 1.6, 0, 1) * Math.PI) : 0)) * mm; };
  const ys = Array.from({ length: 21 }, (_, i) => 46 + i * 11); const back = (y: number) => fx(y) - pv(y); const wid = (y: number) => (film === 'rpa' ? 13 : 20) + (y < 118 ? 8 : 0) - (y > 140 ? 2 : 0);
  const pts = (g: (y: number) => number) => ys.map((y) => `${g(y).toFixed(1)},${y}`);
  const air = `M${pts(back).join(' L')} L${[...ys].reverse().map((y) => `${(back(y) - wid(y)).toFixed(1)},${y}`).join(' L')}Z`;
  const ey = 128, ex = back(ey) - wid(ey);
  const V = [1, 2, 3, 4, 5, 6].map((i) => 48 + i * 28.5);
  const mark = (y: number, l: string, v: number) => <g key={l}><path d={`M${back(y).toFixed(1)},${y} H${fx(y).toFixed(1)}`} stroke="#facc15" strokeWidth={2} /><path d={`M${back(y).toFixed(1)},${y - 5} v10 M${fx(y).toFixed(1)},${y - 5} v10`} stroke="#facc15" strokeWidth={1.5} /><text x={254} y={y - 11} textAnchor="end" fontSize={11} fontWeight={700} fill="#facc15" stroke="#07090c" strokeWidth={3} paintOrder="stroke">{l}: {v} mm</text></g>;
  return (
    <XrayFrame w={260} h={280} title="Side film of the neck, face to the left" marker="">
      <path d="M60,8 C40,30 34,52 40,70 C30,84 46,96 60,104 C66,128 62,170 58,272 L236,272 C232,180 238,80 226,8Z" fill="#9fb0c0" opacity={0.22} />
      <path d="M40,64 C70,82 108,84 128,60 L136,30 L146,30 L140,70 C120,102 74,104 46,86Z" fill="#aeb8c1" fillOpacity={0.55} stroke="#f2f5f8" strokeWidth={1.6} />
      <path d={air} fill="#020304" opacity={0.92} />
      {V.map((y, i) => <g key={y} transform={`translate(${fx(y).toFixed(1)} ${(y - 11).toFixed(1)}) rotate(${(lean * (film === 'bent' ? 13 : 6) * -Math.cos(((y - 50) / 190) * Math.PI)).toFixed(1)})`}>
        <rect width={bodyW} height={22} rx={3.5} fill="#aeb8c1" fillOpacity={0.55} stroke="#f2f5f8" strokeWidth={1.5} /><path d={`M${bodyW + 8},4 L${bodyW + 38},14 L${bodyW + 34},22 L${bodyW + 8},14Z`} fill="#aeb8c1" fillOpacity={0.4} stroke="#f2f5f8" strokeWidth={1} />
        {i === 0 && <path d={`M8,0 V-26 Q${bodyW / 2},-36 ${bodyW - 10},-24 V0`} fill="#aeb8c1" fillOpacity={0.5} stroke="#f2f5f8" strokeWidth={1.4} />}
        <text x={bodyW / 2} y={15} fontSize={10} textAnchor="middle" fill="#10151b" fontWeight={700}>C{i + 2}</text></g>)}
      <path d={`M${ex - 40},${ey + 10} l24,-5 l2,7 l-24,5Z`} fill="#aeb8c1" fillOpacity={0.6} stroke="#f2f5f8" strokeWidth={1.3} />
      {film === 'epi' ? <path d={`M${ex - 6},${ey + 14} C${ex - 10},${ey - 10} ${ex - 2},${ey - 27} ${ex + 11},${ey - 25} C${ex + 21},${ey - 22} ${ex + 19},${ey + 2} ${ex + 9},${ey + 16}Z`} fill="#b9c4ce" stroke="#e8edf2" strokeWidth={1.4} />
        : <path d={`M${ex - 3},${ey + 12} C${ex + 1},${ey - 4} ${ex + 5},${ey - 14} ${ex + 11},${ey - 21} C${ex + 12},${ey - 8} ${ex + 7},${ey + 4} ${ex + 3},${ey + 13}Z`} fill="#b9c4ce" stroke="#e8edf2" strokeWidth={1} />}
      {ruler && <>{mark(76.5, 'C2', f.c2)}{mark(190.5, 'C6', f.c6)}</>}
      <text x={10} y={274} fontSize={10} fill="#e8edf2">{film === 'bent' ? 'Neck flexed' : 'Neck extended'}</text>
    </XrayFrame>
  );
}
function FrontFilm({ film }: { film: Film }) {
  const R = rng(9); const taper = (y: number) => (film === 'croup' ? (y < 92 ? 15 : y < 118 ? 3 + ((y - 92) / 26) * 2 : y < 166 ? 5 + ((y - 118) / 48) * 10 : 15) : film === 'trach' ? (y < 92 ? 14 : y < 190 ? 7 + R() * 7 : 14) : 14);
  const ys = Array.from({ length: 38 }, (_, i) => 60 + i * 5.6); const L = ys.map((y) => `${(130 - taper(y)).toFixed(1)},${y.toFixed(1)}`), Rr = ys.map((y) => `${(130 + taper(y)).toFixed(1)},${y.toFixed(1)}`).reverse();
  return (
    <XrayFrame w={260} h={280} title="Front film of the neck" marker="L">
      <path d="M66,6 C64,60 74,96 72,128 C40,150 12,160 6,186 V272 H254 V186 C248,160 220,150 188,128 C186,96 196,60 194,6Z" fill="#9fb0c0" opacity={0.22} />
      {Array.from({ length: 9 }, (_, i) => <rect key={i} x={104} y={24 + i * 28} width={52} height={22} rx={5} fill="#aeb8c1" fillOpacity={0.3} stroke="#dbe2e8" strokeWidth={1} strokeOpacity={0.6} />)}
      <path d={`M${L.join(' L')} L${Rr.join(' L')}Z`} fill="#020304" opacity={0.86} />
      <path d="M116,92 h9 M135,92 h9" stroke="#dbe2e8" strokeWidth={2} />
      <path d="M22,206 C60,186 90,186 112,198 M238,206 C200,186 170,186 148,198" stroke="#f2f5f8" strokeWidth={7} fill="none" strokeOpacity={0.6} strokeLinecap="round" />
      {film === 'coin' && <circle cx={130} cy={206} r={25} fill="#f8fafc" stroke="#fff" strokeWidth={2} />}
      <text x={10} y={274} fontSize={10} fill="#e8edf2">Front view</text>
    </XrayFrame>
  );
}
function NeckFilm() {
  const q = useQuiz<Film>(); const film = pickFrom(FILMS, q.seed); const f = FILM_INFO[film]; const side = !['croup', 'trach', 'coin'].includes(film); const [ruler, setRuler] = useState(true); const [age, setAge] = useState(4);
  const lim = pvLimit(f.age), a = pvLimit(age), ct = pvLimitCt(age);
  return (
    <Frame id="neck-film" title="Read the neck film" sub="Four looks: epiglottis, tissue in front of the spine, air column, and something that should not be there." src={['en-film', 'en-film-adult', 'en-ct-child', 'en-flex', 'en-epig']}>
      <div className="grid gap-4 md:grid-cols-2">
        {side ? <SideFilm film={film} ruler={ruler} /> : <FrontFilm film={film} />}
        <div className="min-w-0 space-y-3">
          <p className="text-sm">{f.t}</p>
          {side && <Toggle label="Ruler" on={ruler} onChange={setRuler} hint={`Limit on a side film at ${f.age} years: ${lim.c2} mm at C2, ${lim.c6} mm at C6`} />}
          <Guess q={q} right={film} ask="What does it show?" options={FILMS.map((v) => ({ v, l: FILM_INFO[v].name }))} />
          {q.guess && <div className="fade-in space-y-2"><Verdict tone={q.guess === film ? 'ok' : 'warn'} title={f.name}>{f.see}</Verdict><p className="text-sm"><b>Do:</b> {f.act}</p><Button onClick={q.next}><Shuffle className="h-4 w-4" /> Next film</Button></div>}
        </div>
      </div>
      <div className="mt-4 rounded-xl border p-3"><Slider label="Upper limits by age" value={age} min={0} max={60} unit=" years" onChange={setAge} />
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Side film, C2" value={`${a.c2} mm`} /><Stat label="Side film, C6" value={`${a.c6} mm`} /><Stat label="CT, C2" value={`${ct.c2} mm`} /><Stat label="CT, C6" value={`${ct.c6} mm`} /></div>
        <p className="mt-2 text-xs text-muted-foreground">Film and CT limits differ: the CT numbers come from injured patients lying in a collar. Rule of thumb on a film: above C4 the band is under half a vertebral body, below C4 under one whole body.</p></div>
    </Frame>
  );
}

/* ───────────── 2d. two kinds of swelling ───────────── */
type Kind = 'hist' | 'brady';
const DRUG_HIT: { id: string; l: string; path: Kind | 'none'; step: number; note: string }[] = [
  { id: 'epi', l: 'Epinephrine IM', path: 'hist', step: 2, note: 'Tightens leaky vessels, opens the airways and calms mast cells. First drug for anaphylaxis. It does little for bradykinin swelling, but give it if you cannot tell and the airway is at risk.' },
  { id: 'anti', l: 'Antihistamine', path: 'hist', step: 1, note: 'Blocks the histamine receptor. Good for hives. Useless in bradykinin swelling, and never first in anaphylaxis.' },
  { id: 'ster', l: 'Steroid', path: 'hist', step: 0, note: 'Slow effect on allergic swelling. No effect on bradykinin.' },
  { id: 'c1', l: 'C1 inhibitor IV', path: 'brady', step: 0, note: 'Replaces the missing brake on kallikrein in hereditary angioedema: 20 IU/kg IV, adults and children.' },
  { id: 'seb', l: 'Sebetralstat tablet', path: 'brady', step: 0, note: 'Blocks kallikrein by mouth. FDA approval July 2025 for hereditary angioedema from 12 years: 600 mg, again after 3 hours if needed, max 1,200 mg in 24 hours.' },
  { id: 'icat', l: 'Icatibant SC', path: 'brady', step: 2, note: 'Blocks the bradykinin receptor. Hereditary angioedema, 18 years and older in the US: 30 mg SC, again after 6 hours, at most 3 in 24 hours. In ACE inhibitor swelling a trial of 121 patients found no gain over placebo.' },
  { id: 'stop', l: 'Stop the ACE inhibitor', path: 'brady', step: 1, note: 'The drug blocks the enzyme that clears bradykinin. Stop it for life, whatever year it was started.' },
];
const SWELL_Q: { t: string; a: Kind; marks: Record<string, number>; why: string; act: string }[] = [
  { t: 'Woman, 61 years, lisinopril for four years. Tongue and lips swollen over 5 hours. No itch, no hives, normal pressure.', a: 'brady', marks: { upperlip: 0.9, vermilion: 1, chin: 0.5 }, why: 'No hives, slow, ACE inhibitor. It can start after years on the drug.', act: 'Stop lisinopril for life. Front of the tongue, voice change, drool or short breath: airway team now. Epinephrine and antihistamine do little.' },
  { t: 'Boy, 9 years. Ate a cashew 15 minutes ago. Lips swollen, hives, vomits, wheezes.', a: 'hist', marks: { upperlip: 0.9, vermilion: 1, cheek: 0.7, forehead: 0.5 }, why: 'Minutes after food, with hives, gut and lung signs.', act: 'Anaphylaxis: epinephrine into the outer thigh now.' },
  { t: 'Girl, 14 years. Face swollen since the morning, belly cramps all night. Her mother and uncle get the same. Never any hives.', a: 'brady', marks: { cheek: 0.9, upperlid: 0.8, vermilion: 0.7 }, why: 'Family story, belly pain and no hives: hereditary angioedema.', act: `On-demand drug at once: sebetralstat 600 mg by mouth (12 years and older) or C1 inhibitor 20 IU/kg IV (50 kg: ${c1inh(50)} IU). A low C4 supports it.` },
  { t: 'Man, 28 years. Bee sting 10 minutes ago. Eyelids swollen shut, itch all over, light-headed, BP 84/46.', a: 'hist', marks: { upperlid: 1, lowerlid: 1, cheek: 0.6 }, why: 'Sting, itch and a falling pressure within minutes.', act: 'Anaphylaxis: epinephrine IM, legs up, fluid.' },
  { t: 'Man, 72 years, sacubitril-valsartan with a new enalapril by mistake. Voice hoarse, floor of the mouth full. No itch.', a: 'brady', marks: { vermilion: 0.8, submental: 0.9, chin: 0.6 }, why: 'Two drugs that both keep bradykinin from being broken down.', act: 'Hoarse voice plus tongue floor: airway first, awake, with ENT ready. Stop both drugs.' },
  { t: 'Woman, 35 years. Wakes with one swollen lip and itchy welts on the arms. New antibiotic yesterday. Breathing and pressure normal.', a: 'hist', marks: { upperlip: 0.9, vermilion: 0.8 }, why: 'Welts and itch mean mast cells.', act: 'Skin only: second-generation antihistamine, stop the drug, watch. A second organ involved makes it anaphylaxis.' },
];
function SwellingKind() {
  const [drug, setDrug] = useState('icat'); const D = DRUG_HIT.find((x) => x.id === drug) ?? DRUG_HIT[0]; const q = useQuiz<Kind>(); const it = pickFrom(SWELL_Q, q.seed);
  const lanes: { k: Kind; y: number; hue: number; b: string[] }[] = [{ k: 'hist', y: 42, hue: 350, b: ['Mast cell bursts', 'Histamine', 'Vessel leaks'] }, { k: 'brady', y: 128, hue: 275, b: ['Kallikrein cuts', 'Bradykinin builds', 'Vessel leaks'] }];
  return (
    <Frame id="swelling-kind" title="Two kinds of swelling, two sets of drugs" sub="Hives or itch: histamine. None: think bradykinin." src={['en-icat-ace', 'en-icat', 'en-ekterly', 'en-berinert', 'en-ace-ed']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 340 178" className="h-auto w-full" role="img" aria-label="Two pathways to a leaky vessel">
            <title>{`${D.l} acts on the ${D.path === 'hist' ? 'histamine' : 'bradykinin'} path`}</title>
            {lanes.map((L) => <g key={L.k}><text x={6} y={L.y - 26} fontSize={11} fontWeight={700} fill={L.k === 'hist' ? RED : VIOLET}>{L.k === 'hist' ? 'Histamine: minutes, itch, hives' : 'Bradykinin: hours, no itch, no hives'}</text>
              {L.b.map((t, i) => { const hit = D.path === L.k && D.step === i; return <g key={t}><rect x={6 + i * 114} y={L.y - 16} width={98} height={36} rx={10} fill={`hsl(${L.hue} 70% 50%)`} fillOpacity={0.16} stroke={hit ? GREEN : `hsl(${L.hue} 55% 50%)`} strokeWidth={hit ? 3 : 1.2} /><text x={55 + i * 114} y={L.y + 6} fontSize={10.5} textAnchor="middle" fill="currentColor">{t}</text>{i < 2 && <path d={`M${104 + i * 114},${L.y + 2} h12 m-5,-4 l5,4 l-5,4`} fill="none" stroke="currentColor" strokeWidth={1.5} />}{hit && <text x={55 + i * 114} y={L.y + 34} fontSize={11} fontWeight={700} textAnchor="middle" fill={GREEN}>acts here</text>}</g>; })}</g>)}
          </svg>
          <div className="mt-2 flex flex-wrap gap-1.5">{DRUG_HIT.map((x) => <Chip key={x.id} on={drug === x.id} onClick={() => setDrug(x.id)}>{x.l}</Chip>)}</div>
          <p className="mt-2 rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite">{D.note}</p>
        </div>
        <div className="min-w-0 space-y-3">
          <FaceMap marks={it.marks} hue="red" title="Where the face is swollen" className="max-w-[170px]" />
          <p className="text-sm">{it.t}</p>
          <Guess q={q} right={it.a} ask="Which kind?" options={[{ v: 'hist' as Kind, l: 'Histamine' }, { v: 'brady' as Kind, l: 'Bradykinin' }]} />
          {q.guess && <div className="fade-in space-y-2"><Verdict tone={q.guess === it.a ? 'ok' : 'warn'} title={it.a === 'hist' ? 'Histamine' : 'Bradykinin'}>{it.why}</Verdict><p className="text-sm"><b>Do:</b> {it.act}{it.a === 'hist' && <> Doses: <Go id="anaphylaxis">Anaphylaxis</Go>.</>}</p><Button onClick={q.next}><Shuffle className="h-4 w-4" /> Next patient</Button></div>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3a. tooth clock ───────────── */
const TOOTH_OUT = 'M-26,-70 C-30,-44 -26,-18 -20,0 C-16,40 -10,78 0,96 C10,78 16,40 20,0 C26,-18 30,-44 26,-70 C14,-80 -14,-80 -26,-70Z';
function ToothClock() {
  const [age, setAge] = useState(9); const [kind, setKind] = useState<'adult' | 'baby'>('adult'); const [dry, setDry] = useState(10); const [wet, setWet] = useState(30); const [med, setMed] = useState<Medium>('milk');
  const alive = rootAlive(dry, wet, med); const cls = rootClass(dry, wet, med); const M = MEDIA.find((m) => m.id === med) ?? MEDIA[0]; const guess = frontTooth(age); const baby = guess === 'baby' ? true : guess === 'adult' ? false : kind === 'baby';
  const cells = Array.from({ length: 44 }, (_, i) => { const right = i % 2 === 0, t = Math.floor(i / 2) / 21; const y = 8 + t * 84; const x = (right ? 1 : -1) * (22 - 20 * t ** 1.5); return { x, y, live: ((i * 37) % 44) / 44 < alive }; });
  const load = (a: number, k: 'adult' | 'baby', d: number, w: number, m: Medium) => { setAge(a); setKind(k); setDry(d); setWet(w); setMed(m); };
  const steps = baby ? ['Do not put it back: it can harm the adult tooth bud above it.', 'Press gauze on the socket, look for the tooth. Not found and a cough or wheeze: chest film.', 'Check the lip for a hidden piece of tooth.', 'Soft food, soft brush, dentist within days.']
    : ['Hold it by the crown. Never touch or scrub the root.', 'Rinse up to 10 seconds in milk, saline or cold water if dirty.', 'Rinse the clot from the socket, numb if needed, push the tooth in with gentle steady pressure, smooth side out.', 'Bite on gauze. Flexible splint for 2 weeks; 4 weeks if the socket bone is broken.', `Antibiotic by mouth for a week: amoxicillin or penicillin first${age >= 12 ? '; doxycycline is an option from 12 years' : '; no doxycycline under 12 in this guideline'}. Tetanus check.`, 'Soft food 2 weeks, chlorhexidine 0.12% rinse twice a day for 2 weeks, dentist the same or next day. Closed root tip: root canal within 2 weeks. Open tip: wait for new vessels.'];
  return (
    <Frame id="tooth-clock" title="A tooth on the clock" sub="The living skin on the root decides. Every dry minute kills some of it." src={['en-iadt-avul', 'en-msd-tooth', 'en-erupt', 'en-iadt-prim']}>
      <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs"><span className="text-muted-foreground">Try:</span>{([['Soccer, 9 years, milk at once', 9, 'adult', 2, 35, 'milk'], ['Pocket in a tissue, 14 years', 14, 'adult', 5, 80, 'tissue'], ['Toddler, 3 years', 3, 'baby', 10, 20, 'milk'], ['Glass of water, 22 years', 22, 'adult', 10, 40, 'water']] as [string, number, 'adult' | 'baby', number, number, Medium][]).map(([l, a, k, d, w, m]) => <button key={l} type="button" onClick={() => load(a, k, d, w, m)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{l}</button>)}</div>
      <div className="grid gap-4 md:grid-cols-2">
        <svg viewBox="0 0 320 250" className="h-auto w-full" role="img" aria-label="Knocked-out front tooth with living root cells">
          <title>{`${Math.round(alive * 100)} percent of the drawn root cells alive`}</title>
          <g transform="translate(92 106)">
            <path d={TOOTH_OUT} fill="hsl(46 45% 93%)" stroke="hsl(40 25% 52%)" strokeWidth={1.5} /><path d="M-22,-4 Q0,10 22,-4 C16,40 10,78 0,96 C-10,78 -16,40 -22,-4Z" fill="hsl(38 45% 78%)" />
            {!baby && age < 11 && <path d="M-7,84 L7,84 L4,100 L-4,100Z" fill="hsl(var(--card))" />}
            {cells.map((c, i) => <circle key={i} cx={c.x} cy={c.y} r={3.7} fill={c.live ? 'hsl(350 80% 62%)' : 'hsl(210 6% 55%)'} stroke="#fff" strokeWidth={0.6} />)}
            <path d="M40,-72 h12 M46,-72 V-6 M40,-6 h12 M40,4 h12 M46,4 V94 M40,94 h12" stroke="currentColor" strokeOpacity={0.5} /><text x={56} y={-36} fontSize={11} fill="currentColor">crown: hold here</text><text x={56} y={46} fontSize={11} fill="currentColor">root: never touch</text>
          </g>
          <g transform="translate(176 176)"><circle cx={6} cy={0} r={5} fill="hsl(350 80% 62%)" /><text x={16} y={4} fontSize={11} fill="currentColor">living cell</text><circle cx={6} cy={18} r={5} fill="hsl(210 6% 55%)" /><text x={16} y={22} fontSize={11} fill="currentColor">dead cell</text></g>
          <g transform="translate(20 226)"><rect width={280} height={9} rx={4} fill="currentColor" fillOpacity={0.12} /><rect width={280 * clamp((dry + wet * M.slow) / 90, 0, 1)} height={9} rx={4} fill={cls === 'likely' ? GREEN : cls === 'maybe' ? AMBER : RED} />{[[15, '15'], [60, '60 min dry']].map(([v, l]) => <g key={l}><path d={`M${(Number(v) / 90) * 280},-4 v17`} stroke="currentColor" strokeWidth={1.5} /><text x={(Number(v) / 90) * 280} y={-7} fontSize={10} textAnchor="middle" fill="currentColor">{l}</text></g>)}</g>
        </svg>
        <div className="min-w-0 space-y-3">
          <Slider label="Age" value={age} min={1} max={60} unit=" years" onChange={setAge} hint={guess === 'baby' ? 'Front teeth are baby teeth' : guess === 'adult' ? 'Front teeth are permanent' : 'Mixed years: frilled, large and long-rooted means permanent'} />
          {guess === 'either' && <Segmented value={kind} onChange={(v) => setKind(v)} options={[{ v: 'adult', l: 'Permanent tooth' }, { v: 'baby', l: 'Baby tooth' }]} />}
          <Slider label="Dry on the ground" value={dry} min={0} max={90} step={5} unit=" min" onChange={setDry} /><Slider label="Then stored for" value={wet} min={0} max={120} step={5} unit=" min" onChange={setWet} />
          <div><div className="mb-1 text-sm font-medium">Stored in (best first)</div><div className="flex flex-wrap gap-1.5">{MEDIA.map((m) => <Chip key={m.id} on={med === m.id} onClick={() => setMed(m.id)}>{m.rank}. {m.name}</Chip>)}</div></div>
        </div>
      </div>
      <div className="mt-3 space-y-3">
        {baby ? <Verdict tone="stop" title="Baby tooth: never replant">Reassure the parent. The gap closes when the adult tooth comes, at about 5 to 11 years for front teeth.</Verdict>
          : cls === 'likely' ? <Verdict tone="ok" title="Root cells most likely alive: put it back now">Replant before films, before the dentist, before the paperwork.</Verdict>
            : cls === 'maybe' ? <Verdict tone="warn" title="Some cells may still live: put it back now">Stored wet and under an hour dry. Each further minute out of the mouth costs cells.</Verdict>
              : <Verdict tone="warn" title="Root cells are dead, and still: usually replant">The root will slowly fuse with the bone and be replaced. The tooth keeps the space, the bone and the smile for years, so the choice stays open. Decide with the dentist.</Verdict>}
        <div><div className="mb-1 text-sm font-semibold">Steps</div><Bullets items={steps} /></div>
        <p className="text-xs text-muted-foreground">Reasons not to replant: weak immunity, severe heart disease, heavy decay or gum disease, a child who cannot cooperate. The share of living cells is a drawing fitted to the 15 and 60 minute marks, not a measured curve.</p>
      </div>
    </Frame>
  );
}

/* ───────────── 3b. tooth layers ───────────── */
type Hurt = 'enamel' | 'dentin' | 'pulp' | 'root' | 'loose' | 'extr' | 'lat' | 'intr';
const HURTS: Hurt[] = ['dentin', 'pulp', 'enamel', 'intr', 'root', 'lat', 'extr', 'loose'];
const HURT: Record<Hurt, { name: string; see: string; do_: string; when: string; tone: 'ok' | 'warn' | 'stop'; child: string }> = {
  enamel: { name: 'Enamel only', see: 'A white chip, rough to the tongue, no pain with air.', do_: 'File the sharp edge or leave it. Look for the chip in the lip.', when: 'Dentist when convenient', tone: 'ok', child: 'Same in a baby tooth.' },
  dentin: { name: 'Into the dentin', see: 'A yellow core. Cold air and water hurt.', do_: 'Dry it and cover with glass ionomer or another dental cement: the tubes in dentin lead germs to the pulp. Keep the fragment wet, it can be bonded back.', when: 'Dentist in 1 to 2 days', tone: 'warn', child: 'The younger the tooth, the thinner the dentin and the shorter the road to the pulp.' },
  pulp: { name: 'Into the pulp', see: 'A pink spot or a drop of blood in the middle of the break. Wipe it and it comes back.', do_: 'Cover with a wet pad or dental cement, treat pain. No numbing gel on the pulp.', when: 'Dentist today', tone: 'stop', child: 'A young tooth with an open tip can be saved alive by trimming a little pulp and capping it.' },
  root: { name: 'Broken root', see: 'The crown is loose or looks longer. The film shows a line across the root.', do_: 'Push the crown piece back into line, flexible splint for 4 weeks (up to 4 months if the break is near the gum).', when: 'Dentist today', tone: 'warn', child: 'Baby tooth: leave it, or remove only the loose crown piece.' },
  loose: { name: 'Loose, in place', see: 'It wiggles, bleeds at the gum, but has not moved.', do_: 'Soft food. Splint only if very loose or sore to bite, up to 2 weeks.', when: 'Dentist in days', tone: 'ok', child: 'Baby tooth: soft food and watch.' },
  extr: { name: 'Pulled partly out', see: 'The tooth looks too long and swings.', do_: 'Numb, push it gently back up, splint for 2 weeks.', when: 'Dentist today', tone: 'warn', child: 'Baby tooth: remove if it swings in the bite or may be inhaled.' },
  lat: { name: 'Pushed sideways and locked', see: 'Tilted, does not move, high metal sound when tapped: the root tip is stuck in broken bone.', do_: 'Numb, unlock it with finger pressure on the root tip, set it back, splint for 4 weeks.', when: 'Dentist today', tone: 'warn', child: 'Baby tooth: let it drift back unless it blocks the bite.' },
  intr: { name: 'Driven into the bone', see: 'It looks short or missing, does not move. Film before you call it lost.', do_: 'Young tooth with an open tip: let it come down by itself, up to 8 weeks. Grown tooth: under 3 mm wait, over 7 mm surgery.', when: 'Dentist today', tone: 'stop', child: 'Baby tooth: leave it. Most come down again. The adult bud above may be hurt.' },
};
function LayerTooth({ h }: { h: Hurt }) {
  const move = h === 'extr' ? 'translate(0 16)' : h === 'intr' ? 'translate(0 -20)' : h === 'lat' ? 'rotate(17 0 -60)' : h === 'loose' ? 'rotate(3 0 -60)' : undefined;
  const cut = h === 'enamel' ? 'M8,96 L40,68 L40,100 L8,100Z' : h === 'dentin' ? 'M-14,100 L36,34 L42,104Z' : h === 'pulp' ? 'M-40,58 L40,22 L40,104 L-40,104Z' : '';
  return (
    <svg viewBox="0 0 300 270" className="h-auto w-full" role="img" aria-label="Upper front tooth cut lengthwise in its socket">
      <title>{`Tooth injury: ${HURT[h].name}`}</title>
      <rect x={20} y={10} width={200} height={138} rx={12} fill="hsl(36 45% 82%)" stroke="hsl(34 30% 58%)" />{[[40, 40], [60, 90], [48, 122], [198, 38], [186, 84], [200, 120]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={5} fill="hsl(34 35% 70%)" />)}
      <path d="M20,136 C60,150 84,156 92,170 L92,148 H20Z M220,136 C180,150 156,156 148,170 L148,148 H220Z" fill="hsl(350 58% 64%)" stroke="hsl(350 45% 48%)" />
      <path d="M94,152 C92,96 104,40 120,24 C136,40 148,96 146,152Z" fill="hsl(350 45% 40%)" fillOpacity={0.55} />
      <g transform="translate(120 146)"><g transform={move}>
        <path d="M-22,2 C-20,-50 -10,-96 0,-114 C10,-96 20,-50 22,2 C28,20 32,56 28,80 C16,94 -16,94 -28,80 C-32,56 -28,20 -22,2Z" fill="hsl(42 55% 76%)" stroke="hsl(38 35% 48%)" strokeWidth={1.4} />
        <path d="M-22,2 C-28,20 -32,56 -28,80 C-16,94 16,94 28,80 C32,56 28,20 22,2 C22,26 22,48 17,66 C8,76 -8,76 -17,66 C-22,48 -22,26 -22,2Z" fill="hsl(200 35% 94%)" stroke="hsl(205 25% 62%)" />
        <path d="M-2,-110 C-6,-60 -10,-16 -9,14 C-8,34 -4,44 0,48 C4,44 8,34 9,14 C10,-16 6,-60 2,-110Z" fill="hsl(352 75% 58%)" stroke="hsl(352 60% 42%)" />
        {cut && <path d={cut} fill="hsl(var(--card))" />}{h === 'enamel' && <path d="M9,96 L38,71" stroke="hsl(205 40% 55%)" strokeWidth={2} />}{h === 'dentin' && <path d="M-6,90 L28,44" stroke="hsl(42 80% 45%)" strokeWidth={3} />}
        {h === 'pulp' && <><path d="M-30,54 L30,27" stroke="hsl(42 80% 45%)" strokeWidth={3} /><circle cx={0} cy={41} r={6} fill="hsl(356 90% 44%)" /><path d="M0,44 q3,14 0,22 q-4,-8 0,-22Z" fill="hsl(356 90% 40%)" /></>}
        {h === 'root' && <path d="M-17,-52 L-6,-44 L4,-55 L16,-46" stroke="hsl(356 90% 40%)" strokeWidth={3} fill="none" />}
        {h === 'loose' && <path d="M-46,60 q-8,8 0,18 M46,60 q8,8 0,18" stroke={AMBER} strokeWidth={3} fill="none" />}
      </g></g>
      <g fontSize={11} fill="currentColor"><text x={226} y={34}>bone</text><text x={226} y={96}>root, pulp</text><text x={226} y={108}>inside</text><text x={226} y={158}>gum</text><text x={186} y={204}>enamel (white)</text><text x={186} y={218}>dentin (yellow)</text><text x={186} y={232}>pulp (red)</text></g>
    </svg>
  );
}
function ToothLayers() {
  const [mode, setMode] = useState<'map' | 'quiz'>('quiz'); const [pick, setPick] = useState<Hurt>('dentin'); const q = useQuiz<Hurt>(); const h = mode === 'map' ? pick : pickFrom(HURTS, q.seed); const I = HURT[h]; const show = mode === 'map' || !!q.guess;
  return (
    <Frame id="tooth-layers" title="How deep did it break, and did it move?" sub="Color tells the layer: white, yellow, red. Position tells the splint." src={['en-iadt-frac', 'en-msd-tooth', 'en-iadt-prim']}>
      <Segmented value={mode} onChange={(v) => setMode(v)} options={[{ v: 'quiz', l: 'Name it' }, { v: 'map', l: 'Browse all eight' }]} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <LayerTooth h={h} />
        <div className="min-w-0 space-y-3">
          {mode === 'map' ? <div className="flex flex-wrap gap-1.5">{HURTS.map((x) => <Chip key={x} on={pick === x} onClick={() => setPick(x)}>{HURT[x].name}</Chip>)}</div> : <Guess q={q} right={h} ask="Which injury?" options={HURTS.map((v) => ({ v, l: HURT[v].name }))} />}
          {show && <div className="fade-in space-y-2"><Verdict tone={I.tone} title={I.name}>{I.see}</Verdict><p className="text-sm"><b>Do:</b> {I.do_}</p><p className="text-sm"><b>Children:</b> {I.child}</p><Stat label="How fast" value={I.when} tone={I.tone === 'stop' ? RED : I.tone === 'warn' ? AMBER : GREEN} />{mode === 'quiz' && <Button onClick={q.next}><Shuffle className="h-4 w-4" /> Next tooth</Button>}</div>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3c. jaw lab ───────────── */
type Site = 'sym' | 'bodyL' | 'angleL' | 'condL' | 'bodyR' | 'angleR' | 'condR';
const SITE: Record<Site, { l: string; x: number; y: number; pair: Site; rot: number; sign: string }> = {
  sym: { l: 'Chin', x: 170, y: 176, pair: 'condL', rot: 0, sign: 'A fall on the chin sends the force up to the joints. Feel in front of both ears and look for blood in the ear canal.' },
  bodyL: { l: 'Body, left', x: 238, y: 144, pair: 'angleR', rot: 48, sign: 'Step in the lower teeth and a numb lower lip on that side.' },
  bodyR: { l: 'Body, right', x: 102, y: 144, pair: 'angleL', rot: -48, sign: 'Step in the lower teeth and a numb lower lip on that side.' },
  angleL: { l: 'Angle, left', x: 268, y: 96, pair: 'bodyR', rot: 75, sign: 'Pain at the jaw corner, wisdom tooth in the line of the break, trismus.' },
  angleR: { l: 'Angle, right', x: 72, y: 96, pair: 'bodyL', rot: -75, sign: 'Pain at the jaw corner, wisdom tooth in the line of the break, trismus.' },
  condL: { l: 'Joint, left', x: 280, y: 46, pair: 'sym', rot: 90, sign: 'The jaw swings toward the broken side on opening. In a growing child it can stunt the jaw.' },
  condR: { l: 'Joint, right', x: 60, y: 46, pair: 'sym', rot: 90, sign: 'The jaw swings toward the broken side on opening. In a growing child it can stunt the jaw.' },
};
function JawLab() {
  const [mode, setMode] = useState<'reduce' | 'ring'>('reduce'); const [down, setDown] = useState(0); const [back, setBack] = useState(0); const [site, setSite] = useState<Site>('sym'); const [pre, setPre] = useState(40);
  const p = jawPos(down, back); const drop = clamp(down, 0, 10) * 5.5; const cx = p.home ? 106 : 196 - p.moved * 9, cy = p.home ? 72 : 72 + drop - Math.max(0, p.moved - 6) * 5;
  const S = SITE[site], P = SITE[S.pair]; const neg = postTest(pre / 100, 0.95, 0.68, false), pos = postTest(pre / 100, 0.95, 0.68, true);
  const brk = (s: Site, main: boolean) => { const o = SITE[s]; return <g key={s} transform={`translate(${o.x} ${o.y}) rotate(${o.rot})`}><path d="M-3,-15 L4,-6 L-4,3 L3,15" stroke={main ? RED : AMBER} strokeWidth={4} fill="none" strokeLinecap="round" /></g>; };
  return (
    <Frame id="jaw-lab" title="Jaw lab: put it back, or find both breaks" src={['en-jaw', 'en-syringe', 'en-blade', 'en-mandible', 'en-ring']}>
      <Segmented value={mode} onChange={(v) => setMode(v)} options={[{ v: 'reduce', l: 'Dislocated jaw' }, { v: 'ring', l: 'Broken jaw' }]} />
      {mode === 'reduce' ? <div className="mt-3 grid gap-4 md:grid-cols-2">
        <svg viewBox="0 0 350 292" className="h-auto w-full" role="img" aria-label="Jaw joint from the side, face to the right">
          <title>{p.home ? 'Condyle back in the socket' : p.jam ? 'Condyle jammed against the bump' : 'Condyle in front of the bump'}</title>
          <path d="M20,40 C40,20 300,16 336,30 V60 H214 C196,60 184,62 172,70 C160,90 146,96 136,84 C128,62 104,54 88,66 C76,76 74,88 66,94 C48,96 30,84 20,70Z" fill="hsl(44 40% 86%)" stroke="hsl(40 25% 50%)" strokeWidth={1.5} />
          <g transform={`translate(${cx - 106} ${cy - 72})`}><path d="M96,72 C98,60 118,58 122,72 C126,84 122,92 124,104 L132,150 C150,170 200,172 250,170 L252,190 C200,200 140,198 112,182 C98,160 98,120 100,98 C96,90 94,82 96,72Z" fill="hsl(44 45% 78%)" stroke="hsl(40 30% 42%)" strokeWidth={1.6} /><path d="M132,142 C146,126 150,112 160,104 C162,122 156,140 152,162Z" fill="hsl(44 45% 78%)" stroke="hsl(40 30% 42%)" />{[186, 202, 218, 234].map((x) => <path key={x} d={`M${x},172 q-1,-16 7,-17 q8,1 7,17Z`} fill="#fff" stroke="hsl(40 20% 55%)" />)}
            {down > 0 && !p.home && <path d="M170,140 V162 m-7,-8 l7,8 l7,-8" stroke={GREEN} strokeWidth={4} fill="none" />}{back > 0 && !p.home && <path d="M172,212 H128 m8,-7 l-8,7 l8,7" stroke={p.jam ? RED : GREEN} strokeWidth={4} fill="none" />}</g>
          {p.jam && <path d="M168,70 l16,16 m0,-16 l-16,16" stroke={RED} strokeWidth={4} />}
          <g fontSize={11} fill="currentColor"><text x={8} y={284}>back of the head</text><text x={342} y={284} textAnchor="end">front of the face</text></g><g fontSize={11} fontWeight={600} fill="hsl(20 40% 14%)" textAnchor="middle"><text x={104} y={48}>socket</text><text x={154} y={66}>bump</text></g>
        </svg>
        <div className="min-w-0 space-y-3">
          <p className="text-sm">Woman, 38 years. Yawned an hour ago. Mouth stuck open, drools, hollow in front of both ears. Your thumbs sit on the bone ridge beside the back teeth.</p>
          <Slider label="Press down on the back of the jaw" value={down} min={0} max={10} onChange={setDown} accent={GREEN} /><Slider label="Guide backward" value={back} min={0} max={10} onChange={setBack} accent={BLUE} />
          {p.home ? <Verdict tone="ok" title="Clunk: it is home">Do not test with a wide yawn. Soft food, no wide opening for 4 to 6 weeks, a fist under the chin when yawning.</Verdict> : p.jam ? <Verdict tone="stop" title="Stuck: you pull it against the bump">Go down first until the condyle clears the bump, then back. More backward force can break the bone.</Verdict> : p.clear ? <Verdict tone="info" title="It has cleared the bump">Keep the downward press and guide it back.</Verdict> : <Verdict tone="info" title="Down, then back">Slow and steady: the chewing muscles in spasm hold it up. Tired muscle lets go.</Verdict>}
          <Button variant="outline" onClick={() => { setDown(0); setBack(0); }}><RotateCcw className="h-4 w-4" /> Again</Button>
          <p className="text-sm"><b>Try first, without hands in the mouth:</b> a 5 or 10 mL syringe between the back teeth; the patient bites gently and rolls it back and forth. In 31 patients without injury it worked in 30, most within a minute.</p>
          <p className="text-sm"><b>CT before you touch it</b> if a blow caused it: a broken condyle must not be reduced this way.</p>
        </div>
      </div> : <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><svg viewBox="0 0 340 212" className="h-auto w-full" role="img" aria-label="Lower jaw seen from the front and above">
          <title>{`Break at ${S.l}, look also at ${P.l}`}</title>
          <path d="M46,30 C44,18 74,18 74,32 C76,60 82,92 92,112 C108,146 136,160 170,160 C204,160 232,146 248,112 C258,92 264,60 266,32 C266,18 296,18 294,30 C294,70 286,110 270,136 C250,172 210,194 170,194 C130,194 90,172 70,136 C54,110 46,70 46,30Z" fill="hsl(44 40% 84%)" stroke="hsl(40 25% 48%)" strokeWidth={1.6} />
          {Array.from({ length: 14 }, (_, i) => { const a = Math.PI * (0.1 + (0.8 * i) / 13); return <circle key={i} cx={(170 - 82 * Math.cos(a)).toFixed(1)} cy={(104 + 62 * Math.sin(a)).toFixed(1)} r={7} fill="#fff" stroke="hsl(40 20% 55%)" />; })}
          {brk(site, true)}{brk(S.pair, false)}
          <g fontSize={11} fontWeight={600} fill="currentColor"><text x={12} y={12}>right joint</text><text x={328} y={12} textAnchor="end">left joint</text></g>
        </svg>
          <div className="mt-2 flex flex-wrap gap-1.5">{(Object.keys(SITE) as Site[]).map((x) => <Chip key={x} on={site === x} onClick={() => setSite(x)}>{SITE[x].l}</Chip>)}</div>
          <p className="mt-2 text-sm"><span className="font-semibold" style={{ color: RED }}>Red:</span> the break you found. <span className="font-semibold" style={{ color: AMBER }}>Amber:</span> a common partner, {P.l.toLowerCase()}. {S.sign}</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone="info" title="A ring seldom breaks once">In a trauma center series of 181 patients, 60% had more than one break. Chin area 29%, joint 25%, angle 23% of all breaks.</Verdict>
          <div className="rounded-xl border p-3"><div className="mb-1 font-semibold">Tongue blade test</div><p className="mb-2 text-sm">The patient bites a wooden blade on one side while you twist it until it snaps, then the other side. Letting go or crying out before it snaps is a positive test.</p>
            <Slider label="Your guess before the test" value={pre} min={5} max={90} step={5} unit="%" onChange={setPre} />
            <div className="mt-2 grid grid-cols-2 gap-2"><Stat label="Blade snaps, both sides" value={`${r1(neg * 100)}%`} tone={GREEN} /><Stat label="Cannot hold it" value={`${r1(pos * 100)}%`} tone={RED} /></div>
            <p className="mt-2 text-xs text-muted-foreground">Chance of a fracture after the test. Sensitivity 95% (88 to 98), specificity 68% (57 to 77), 190 patients against CT. Children too young to follow the request cannot be cleared this way.</p></div>
          <p className="text-sm"><b>A tear in the gum or a break through a tooth socket is an open fracture:</b> ampicillin-sulbactam or clindamycin, and the surgeon today.</p>
        </div>
      </div>}
    </Frame>
  );
}

export const TOOLS_EN: Record<string, () => ReactElement> = {
  'nosebleed-run': () => <NosebleedRun />,
  'ear-drum': () => <EarDrum />,
  'hole-objects': () => <HoleObjects />,
  'fork-test': () => <ForkTest />,
  'neck-spaces': () => <NeckSpaces />,
  'strep-path': () => <StrepPath />,
  'neck-film': () => <NeckFilm />,
  'swelling-kind': () => <SwellingKind />,
  'tooth-clock': () => <ToothClock />,
  'tooth-layers': () => <ToothLayers />,
  'jaw-lab': () => <JawLab />,
};
