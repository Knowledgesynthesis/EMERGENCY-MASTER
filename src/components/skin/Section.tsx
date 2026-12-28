/* eslint-disable react-refresh/only-export-components */
import { useId, type ReactNode } from 'react';
import { TONES, clampTone, mix, rng } from '@/lib/skin';
import { useProgress } from '@/store/progress';
import { cn } from '@/lib/utils';

export type SplitLevel = 'subcorneal' | 'intraepidermal' | 'suprabasal' | 'junction' | 'sublamina';
export type LayerId = 'corneum' | 'granular' | 'spinous' | 'basal' | 'papillary' | 'reticular' | 'fat';
export const LAYER_NAME: Record<LayerId, string> = { corneum: 'stratum corneum', granular: 'granular layer', spinous: 'spinous layer', basal: 'basal layer', papillary: 'papillary dermis', reticular: 'reticular dermis', fat: 'subcutaneous fat' };

export interface SectionProps {
  title: string;
  /** multipliers, 1 = normal */
  corneum?: number; epidermis?: number;
  /** depth of the rete ridges, 0 flat to 2 long */
  rete?: number;
  /** nuclei kept in the corneum */
  parakeratosis?: boolean;
  /** 0 to 1, fluid between keratinocytes */
  spongiosis?: number;
  /** blister level and height (0 to 1) */
  split?: SplitLevel; splitSize?: number;
  /** what fills the blister */
  fill?: 'clear' | 'neutrophils' | 'blood' | 'acantholytic';
  /** 0 to 1 */
  infiltrate?: 'none' | 'perivascular' | 'band' | 'nodular' | 'septal' | 'lobular'; dilated?: boolean;
  /** immunofluorescence picture (dark field) */
  glow?: 'none' | 'intercellular' | 'linear' | 'granular';
  /** melanin in the basal layer, 0 none to 2 heavy; default follows the tone */
  melanin?: number;
  hair?: boolean; sweat?: boolean;
  labels?: boolean; highlight?: LayerId; onPick?: (l: LayerId) => void;
  tone?: number; className?: string; children?: ReactNode;
}
const W = 360, H = 240;

/** Skin in cross-section, drawn from numbers. Every boundary moves with the disease. */
export function SkinSection({ title, corneum = 1, epidermis = 1, rete = 1, parakeratosis, spongiosis = 0, split, splitSize = 0.7, fill = 'clear', infiltrate = 'none', dilated, glow = 'none', melanin, hair, sweat, labels = true, highlight, onPick, tone, className, children }: SectionProps) {
  const stored = useProgress((s) => s.tone); const T = clampTone(tone ?? stored); const t = TONES[T];
  const g = `s${useId().replace(/[^a-zA-Z0-9]/g, '')}`; const dark = glow !== 'none';
  const cl = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
  const sc = 9 * cl(corneum, 0.2, 4), ep = 40 * cl(epidermis, 0.3, 2.4), rt = 13 * cl(rete, 0, 2.4), R = labels ? 268 : W;
  const top = 34; const wave = (x: number) => Math.pow((1 + Math.cos((x / 42) * Math.PI * 2)) / 2, 1.3) * rt * 1.7;
  const b0 = [() => top, () => top + sc, () => top + sc + ep * 0.18, () => top + sc + ep * 0.5, (x: number) => top + sc + ep - 9 + wave(x), (x: number) => top + sc + ep + wave(x), (x: number) => top + sc + ep + 2.5 + wave(x)];
  const at = split ? { subcorneal: 1, intraepidermal: 3, suprabasal: 4, junction: 5, sublamina: 6 }[split] : 99;
  const dome = (x: number) => { const u = (x - R * 0.5) / (R * 0.3); return split && Math.abs(u) < 1 ? 30 * cl(splitSize, 0, 1) * Math.sqrt(1 - u * u) : 0; };
  const xs = Array.from({ length: 91 }, (_, i) => (i / 90) * R);
  const yy = (i: number, x: number) => b0[i](x) - (i <= at ? dome(x) : 0);
  const path = (f: (x: number) => number, rev = false) => (rev ? [...xs].reverse() : xs).map((x) => `${x.toFixed(1)},${f(x).toFixed(1)}`).join(' L');
  const band = (a: (x: number) => number, b: (x: number) => number) => `M${path(a)} L${path(b, true)}Z`;
  const papB = (x: number) => Math.max(top + sc + ep + 30 + Math.sin(x / 40) * 3, yy(6, x) + 6); const fatT = (x: number) => 196 + Math.sin(x / 26) * 5;
  const epi = dark ? '#0c1a14' : '#e9b7c6'; const inkT = melanin ?? 0.25 + T * 0.32;
  const L: [LayerId, string, string][] = [
    ['corneum', band((x) => yy(0, x), (x) => yy(1, x)), dark ? '#0a1511' : mix('#f3d8c8', t.base, 0.25)],
    ['granular', band((x) => yy(1, x) + (at === 1 ? 2 * dome(x) - dome(x) : 0), (x) => yy(2, x)), dark ? epi : '#c983a3'],
    ['spinous', band((x) => yy(2, x), (x) => yy(4, x)), epi],
    ['basal', band((x) => yy(4, x) + (at === 4 ? dome(x) : 0), (x) => yy(5, x)), dark ? '#0f2119' : mix('#b86a92', '#3a1d14', cl(inkT * 0.35, 0, 0.75))],
    ['papillary', band((x) => b0[5](x), papB), dark ? '#07100c' : '#f7dcdc'],
    ['reticular', band(papB, fatT), dark ? '#060d0a' : '#f1c9cb'],
    ['fat', band(fatT, () => H), dark ? '#050a08' : '#f8e6b6'],
  ];
  const rand = rng(17); const cells = Array.from({ length: 150 }, () => ({ x: rand() * R, u: rand() }));
  const inf = infiltrate === 'none' ? [] : Array.from({ length: infiltrate === 'band' ? 170 : 130 }, (_, i) => { const a = rand(), b = rand(); const c = [R * 0.22, R * 0.55, R * 0.82][i % 3];
    if (infiltrate === 'band') return { x: a * R, y: papB(a * R) - 14 + b * 18 };
    if (infiltrate === 'perivascular') return { x: c + (a - 0.5) * 34, y: 128 + (b - 0.5) * 24 };
    if (infiltrate === 'nodular') return { x: R * 0.5 + (a - 0.5) * 110, y: 150 + (b - 0.5) * 46 };
    if (infiltrate === 'septal') return { x: [R * 0.3, R * 0.68][i % 2] + (a - 0.5) * 10, y: 200 + b * 38 };
    return { x: R * 0.5 + (a - 0.5) * 150, y: 206 + b * 30 }; });
  const cav = split ? band((x) => yy(at, x), (x) => b0[at](x)) : ''; const top5 = (x: number) => yy(5, x);
  const lab: [LayerId, number][] = [['corneum', top + sc / 2], ['granular', top + sc + ep * 0.12 + 5], ['spinous', top + sc + ep * 0.5 + 6], ['basal', top + sc + ep + 6], ['papillary', top + sc + ep + 24], ['reticular', 160], ['fat', 220]];
  for (let i = 1; i < lab.length; i++) lab[i][1] = Math.max(lab[i][1], lab[i - 1][1] + 13);
  const mid = (id: LayerId) => ({ corneum: (yy(0, R - 2) + yy(1, R - 2)) / 2, granular: (yy(1, R - 2) + yy(2, R - 2)) / 2, spinous: (yy(2, R - 2) + yy(4, R - 2)) / 2, basal: (yy(4, R - 2) + yy(5, R - 2)) / 2, papillary: (b0[5](R - 2) + papB(R - 2)) / 2, reticular: 160, fat: 220 }[id]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={cn('h-auto w-full rounded-xl', className)} role={onPick ? 'group' : 'img'} aria-label={title}>
      <title>{title}</title>
      <defs><clipPath id={`${g}c`}><rect x={0} y={0} width={R} height={H} /></clipPath>{split && <clipPath id={`${g}v`}><path d={cav} /></clipPath>}</defs>
      <g clipPath={`url(#${g}c)`}>
        {dark && <rect width={R} height={H} fill="#030705" />}
        {L.map(([id, d, c]) => (
          <path key={id} d={d} fill={c} stroke={highlight === id ? 'hsl(var(--primary))' : 'none'} strokeWidth={2} opacity={highlight && highlight !== id ? 0.55 : 1}
            {...(onPick ? { role: 'button', tabIndex: 0, 'aria-label': LAYER_NAME[id], className: 'cursor-pointer', onClick: () => onPick(id), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(id); } } } : {})} />
        ))}
        <g pointerEvents="none">
          {!dark && [0.33, 0.66].map((q) => <path key={q} d={`M${path((x) => yy(0, x) + (yy(1, x) - yy(0, x)) * q)}`} fill="none" stroke="#b98a78" strokeWidth={0.6} opacity={0.8} />)}
          {!dark && cells.map((c, i) => { const y1 = yy(2, c.x) + 2, y2 = yy(4, c.x); return <ellipse key={i} cx={c.x} cy={y1 + (y2 - y1) * c.u} rx={2.4} ry={1.8} fill="#6d3b66" opacity={0.75} />; })}
          {!dark && Array.from({ length: Math.floor(R / 6) }, (_, i) => { const x = 3 + i * 6; return <ellipse key={i} cx={x} cy={yy(5, x) - 4 + (at === 4 ? dome(x) : 0)} rx={1.7} ry={2.8} fill={mix('#5b2a58', '#20100b', cl(inkT * 0.5, 0, 0.9))} />; })}
          {!dark && inkT > 0.05 && Array.from({ length: Math.floor(R / 30) }, (_, i) => { const x = 16 + i * 30; const y = yy(5, x) - 4 + (at === 4 ? dome(x) : 0); return <g key={i} stroke="#2a130c" strokeWidth={0.8} opacity={0.75}><circle cx={x} cy={y} r={2.4} fill="#f7e7ea" /><path d={`M${x - 2},${y - 2} l-5,-6 M${x},${y - 2.4} l1,-8 M${x + 2},${y - 2} l5,-6`} fill="none" /></g>; })}
          {parakeratosis && !dark && Array.from({ length: Math.floor(R / 9) }, (_, i) => { const x = 5 + i * 9; return <ellipse key={i} cx={x} cy={(yy(0, x) + yy(1, x)) / 2 + (i % 3) * 2 - 2} rx={2.6} ry={0.9} fill="#6d3b66" />; })}
          {spongiosis > 0 && !dark && Array.from({ length: Math.round(46 * cl(spongiosis, 0, 1)) }, (_, i) => { const x = (i * 37.3) % R; const y1 = yy(2, x), y2 = yy(4, x); return <ellipse key={i} cx={x} cy={y1 + ((i * 0.317) % 1) * (y2 - y1)} rx={2 + spongiosis * 4} ry={1.4 + spongiosis * 2.4} fill="#fff" opacity={0.85} />; })}
          {!dark && [R * 0.22, R * 0.55, R * 0.82].map((x) => <g key={x}><ellipse cx={x} cy={128} rx={dilated ? 10 : 6} ry={dilated ? 6 : 3.4} fill="#f6b4b0" stroke="#b3383c" strokeWidth={1.4} /><path d={`M${x},${122} Q${x + 4},${(papB(x) + top5(x)) / 2} ${x},${b0[5](x) + 9} Q${x - 5},${(papB(x) + top5(x)) / 2} ${x - 4},122`} fill="none" stroke="#c8484a" strokeWidth={dilated ? 2.6 : 1.3} /></g>)}
          {!dark && Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${(i * 53) % R},${142 + (i % 5) * 11} q14,-6 28,0 t26,2`} fill="none" stroke="#d99aa3" strokeWidth={1.6} opacity={0.6} />)}
          {!dark && Array.from({ length: 26 }, (_, i) => <circle key={i} cx={(i % 13) * 22 + (i > 12 ? 11 : 0)} cy={i > 12 ? 230 : 211} r={10.5} fill="#fdf3d4" stroke="#dfc27a" strokeWidth={0.8} />)}
          {hair && !dark && <g><path d={`M${R * 0.37},${yy(0, R * 0.37)} q-2,70 10,132`} stroke="#c983a3" strokeWidth={13} fill="none" strokeLinecap="round" opacity={0.85} /><path d={`M${R * 0.37 - 6},${yy(0, R * 0.37) - 28} Q${R * 0.37 - 2},${110} ${R * 0.37 + 10},${yy(0, R * 0.37) + 130}`} stroke="#2a130c" strokeWidth={3} fill="none" /><ellipse cx={R * 0.37 + 18} cy={112} rx={9} ry={14} fill="#fbeec2" stroke="#d9b45f" /><path d={`M${R * 0.37 + 46},${b0[6](R * 0.37 + 46) + 8} L${R * 0.37 + 8},150`} stroke="#b56a6a" strokeWidth={3} /></g>}
          {sweat && !dark && <g fill="none" stroke="#6f8fb5" strokeWidth={3}><path d={`M${R * 0.7},${yy(0, R * 0.7)} q4,40 -2,80 t4,58`} /><path d={`M${R * 0.7 + 2},172 q-14,4 -8,12 t14,2 t-10,12 t12,2`} /></g>}
          {inf.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={1.7} fill="#4a2a78" opacity={0.85} />)}
          {split && <><path d={cav} fill={dark ? '#000' : fill === 'blood' ? '#8e1d26' : '#fdf6e4'} stroke={dark ? '#0b2a1d' : '#b98a78'} strokeWidth={0.8} />{!dark && <g clipPath={`url(#${g}v)`}>{Array.from({ length: fill === 'clear' || fill === 'blood' ? 0 : 60 }, (_, i) => { const x = R * 0.22 + ((i * 29.7) % (R * 0.56)); const y = b0[at](x) - ((i * 0.618) % 1) * dome(x); return fill === 'neutrophils' ? <circle key={i} cx={x} cy={y} r={1.5} fill="#5b2f86" /> : i % 3 ? null : <g key={i}><circle cx={x} cy={y} r={3.6} fill="#eab7cc" stroke="#a65d85" strokeWidth={0.6} /><circle cx={x} cy={y} r={1.6} fill="#5b2a58" /></g>; })}</g>}</>}
          {glow === 'linear' && <path d={`M${path((x) => yy(5, x))}`} fill="none" stroke="#5dff9b" strokeWidth={3} />}
          {glow === 'granular' && Array.from({ length: Math.floor(R / 3.2) }, (_, i) => { const x = i * 3.2 + 1; return <circle key={i} cx={x} cy={yy(5, x) + 2 + (i % 3)} r={0.9 + (i % 4) * 0.35} fill="#5dff9b" />; })}
          {glow === 'intercellular' && Array.from({ length: Math.floor(R / 11) }, (_, i) => { const x = i * 11 + 5; const y1 = yy(2, x), y2 = yy(5, x); const n = Math.max(1, Math.floor((y2 - y1) / 8)); return Array.from({ length: n }, (__, k) => <ellipse key={`${i}-${k}`} cx={x + (k % 2) * 5.5} cy={y1 + 4 + k * 8} rx={5.4} ry={4.2} fill="none" stroke="#5dff9b" strokeWidth={1.1} opacity={0.9} />); })}
        </g>
        {children}
      </g>
      {labels && lab.map(([id, y]) => <g key={id} className={cn('text-foreground', highlight && highlight !== id && 'opacity-50')}><path d={`M${R - 2},${mid(id)} L${R + 8},${y}`} stroke="currentColor" strokeWidth={0.7} /><text x={R + 11} y={y + 3} fontSize={9.5} fill="currentColor" fontWeight={highlight === id ? 700 : 400}>{LAYER_NAME[id].replace('stratum ', '').replace('subcutaneous ', '')}</text></g>)}
    </svg>
  );
}
