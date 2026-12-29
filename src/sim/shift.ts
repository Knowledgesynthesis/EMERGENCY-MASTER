// One simulated ED shift. Turn based and pure: time only moves when the doctor does something or waits.
import type { Vitals } from '@/components/ed/Monitor';
import { rng } from '@/lib/skin';
import { PATIENTS, type Act, type ShiftPatient } from './patients';

export interface Done { t: number; back: number; early: boolean }
export interface Live { p: ShiftPatient; bed: number; arr: number; done: Record<string, Done>; stage: number; stageAt: number[]; left?: { id: string; t: number; ok: boolean } }
export interface LogLine { t: number; bed: number; text: string; tone: 'info' | 'bad' | 'good' }
export interface Shift { seed: number; now: number; pts: Live[]; log: LogLine[]; over: boolean }
export const LENGTH = 240;
export const COUNT = 8;

const shuffle = <T,>(a: T[], R: () => number) => { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };

/** Eight patients: three that cannot wait, two with a hidden danger, two that can wait, one more of the first two kinds. */
export function newShift(seed: number): Shift {
  const R = rng(seed);
  const pick = (c: 1 | 2 | 3, n: number) => shuffle(PATIENTS.filter((p) => p.crit === c), R).slice(0, n);
  const a = pick(1, 4), b = pick(2, 2), c = pick(3, 2);
  const mixed = shuffle([...a.slice(1), ...b.slice(1), c[1]], R);
  const first = shuffle([a[0], b[0], c[0]], R);
  const pts = [...first, ...mixed].map((p, i): Live => ({ p, bed: i + 1, arr: i < 3 ? 0 : 0, done: {}, stage: 0, stageAt: [] }));
  let t = 0;
  pts.forEach((x, i) => { if (i >= 3) { t += 10 + Math.floor(R() * 16); x.arr = t; } });
  return { seed, now: 0, pts, over: false, log: [{ t: 0, bed: 0, text: 'Shift starts. Three patients are already here.', tone: 'info' }] };
}
export const here = (s: Shift, x: Live) => x.arr <= s.now;
export const keys = (p: ShiftPatient) => p.acts.filter((a) => a.kind === 'key');
export const safe = (x: Live) => keys(x.p).every((a) => x.done[a.id]);
/** Minutes after arrival when the last key act was done, or null. */
export function keyTime(x: Live): number | null { return safe(x) ? Math.max(...keys(x.p).map((a) => x.done[a.id].t)) - x.arr : null; }
export const resultBack = (s: Shift, x: Live, a: Act) => { const d = x.done[a.id]; return !!d && s.now >= d.back; };
export function vitals(x: Live): Vitals { return x.p.worse.slice(0, x.stage).reduce<Vitals>((v, w) => ({ ...v, ...w.v }), { ...x.p.v }); }

function advance(s: Shift, minutes: number): Shift {
  const now = Math.min(LENGTH, s.now + minutes); const log = [...s.log];
  const pts = s.pts.map((x) => {
    if (x.arr > s.now && x.arr <= now) log.push({ t: x.arr, bed: x.bed, text: `New: ${x.p.who}. ${x.p.line}`, tone: 'info' });
    for (const a of x.p.acts) { const d = x.done[a.id]; if (d && a.back && d.back > s.now && d.back <= now && !x.left) log.push({ t: d.back, bed: x.bed, text: `Result: ${a.label}. ${a.out}`, tone: 'info' }); }
    if (x.left || safe(x)) return x;
    let stage = x.stage; const stageAt = [...x.stageAt];
    while (stage < x.p.worse.length && now - x.arr >= x.p.worse[stage].at) { const at = x.arr + x.p.worse[stage].at; stageAt.push(at); log.push({ t: at, bed: x.bed, text: x.p.worse[stage].text, tone: 'bad' }); stage++; }
    return stage === x.stage ? x : { ...x, stage, stageAt };
  });
  return { ...s, now, pts, log: log.sort((a, b) => a.t - b.t), over: now >= LENGTH || pts.every((x) => x.left) };
}
export const wait = (s: Shift, m: number) => (s.over ? s : advance(s, m));

export function act(s: Shift, bed: number, id: string): Shift {
  const x = s.pts.find((q) => q.bed === bed); const a = x?.p.acts.find((q) => q.id === id);
  if (s.over || !x || !a || x.left || !here(s, x) || x.done[id]) return s;
  const pre = a.after ? x.done[a.after] : undefined;
  const early = !!a.after && (!pre || s.now < pre.back);
  // calling a team too early costs the time and achieves nothing; giving a drug too early is done and counted as an error
  const refuse = early && /ask|want|You do not have/.test(a.early ?? '');
  const n = advance(s, a.min); const t = n.now;
  const line: LogLine = { t, bed, text: early ? a.early ?? '' : a.back ? `${a.label}: sent, back in ${a.back} minutes.` : `${a.label}. ${a.out}`, tone: early || a.kind === 'harm' ? 'bad' : 'info' };
  return { ...n, log: [...n.log, line], pts: n.pts.map((q) => (q.bed === bed && !refuse ? { ...q, done: { ...q.done, [id]: { t, back: t + (a.back ?? 0), early } } } : q)) };
}
export function leave(s: Shift, bed: number, id: string): Shift {
  const x = s.pts.find((q) => q.bed === bed); const l = x?.p.leave.find((q) => q.id === id);
  if (s.over || !x || !l || x.left || !here(s, x)) return s;
  const n = advance({ ...s, pts: s.pts.map((q) => (q.bed === bed ? { ...q, left: { id, t: s.now + 1, ok: !!l.ok } } : q)) }, 1);
  return { ...n, over: n.over || n.pts.every((q) => q.left), log: [...n.log, { t: n.now, bed, text: `Leaves for: ${l.label}.`, tone: 'info' }] };
}

export interface Score { total: number; speed: number; place: number; clean: number; keyMin: number | null; late: boolean; errors: string[]; waste: number }
/** 0 to 100 for one patient: 60 for the key acts (30 if late), 25 for the right place, 15 for no harmful or premature act. */
export function score(x: Live): Score {
  const k = keyTime(x); const share = keys(x.p).filter((a) => x.done[a.id]).length / Math.max(1, keys(x.p).length);
  const late = k === null || k > x.p.goal || x.stage > 0;
  const speed = k === null ? Math.round(20 * share) : late ? 30 : 60;
  const errors = x.p.acts.filter((a) => x.done[a.id] && (a.kind === 'harm' || x.done[a.id].early)).map((a) => a.label);
  const place = x.left?.ok ? 25 : 0; const clean = Object.keys(x.done).length === 0 ? 0 : Math.max(0, 15 - 15 * errors.length);
  return { total: speed + place + clean, speed, place, clean, keyMin: k, late, errors, waste: x.p.acts.filter((a) => a.kind === 'waste' && x.done[a.id]).length };
}
/** Whole shift, weighted: a patient who cannot wait counts three times one who can. */
export function shiftScore(s: Shift) {
  const w = (x: Live) => 4 - x.p.crit; const sum = s.pts.reduce((a, x) => a + w(x), 0);
  return Math.round(s.pts.reduce((a, x) => a + w(x) * score(x).total, 0) / Math.max(1, sum));
}
