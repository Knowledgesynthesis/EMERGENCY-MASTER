import { useId, type ReactNode } from 'react';
import { boneFragments, boneOutline, type BoneShape, type FractureKind } from '@/lib/bones';

/** A radiograph view box: dark film in light and dark mode, side marker, soft tissue behind the bones. */
export function XrayFrame({ w = 220, h = 260, title, marker = 'L', children, className }: { w?: number; h?: number; title: string; marker?: string; children: ReactNode; className?: string }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className ?? 'mx-auto h-auto w-full max-w-xs'} role="img" aria-label={title}>
      <title>{title}</title>
      <rect width={w} height={h} rx={10} fill="#07090c" />
      {children}
      {marker && <text x={w - 14} y={18} fontSize={13} fontWeight={700} fill="#e8edf2" textAnchor="middle">{marker}</text>}
    </svg>
  );
}
/** Soft tissue: a hazy gray silhouette. */
export const Soft = ({ d, k = 0.2 }: { d: string; k?: number }) => <path d={d} fill="#9fb0c0" opacity={k} />;
/** Any bony outline in film gray with a bright cortex. */
export const Cortex = ({ d, o = 1, sw = 1.8 }: { d: string; o?: number; sw?: number }) => <path d={d} fill="#aeb8c1" fillOpacity={0.55 * o} stroke="#f2f5f8" strokeWidth={sw} strokeOpacity={o} strokeLinejoin="round" />;

export interface Fracture {
  kind: FractureKind;
  /** fraction of the length from the proximal end */
  at: number;
  /** sideways shift of the distal fragment in px (+ = right) */
  shift?: number;
  /** angulation of the distal fragment in degrees (+ = distal end swings to the left) */
  angle?: number;
  /** px the distal fragment is pulled away (+) or overlaps (-) */
  gap?: number;
}
/** A long bone placed at (x, y) = its proximal end, rotated about that point, with an optional break. */
export function LongBone({ shape, x, y, rot = 0, fx }: { shape: BoneShape; x: number; y: number; rot?: number; fx?: Fracture }) {
  const place = `translate(${x} ${y}) rotate(${rot})`;
  if (!fx || fx.kind === 'none') return <g transform={place}><Cortex d={boneOutline(shape)} /></g>;
  const yc = fx.at * shape.len; const { shift = 0, angle = 0, gap = 0 } = fx;
  if (fx.kind === 'torus') return <g transform={place}><Cortex d={boneOutline(shape, yc, shape.shaft * 0.38)} /></g>;
  if (fx.kind === 'greenstick') {
    // one cortex broken, the other bent: the distal part hinges on the intact side
    const f = boneFragments(shape, fx.at, 'transverse'); const s = angle >= 0 ? 1 : -1;
    return (
      <g transform={place}>
        <g transform={`rotate(${angle} ${-s * f.w} ${f.y})`}><Cortex d={f.lower} sw={1.4} /></g>
        <Cortex d={f.upper} sw={1.4} />
        <rect x={-s * f.w - 2} y={f.y - 7} width={4} height={14} rx={2} fill="#dfe5ea" />
      </g>
    );
  }
  const f = boneFragments(shape, fx.at, fx.kind);
  return (
    <g transform={place}>
      <Cortex d={f.upper} />
      <g transform={`translate(${shift} ${gap}) rotate(${angle} 0 ${f.y})`}><Cortex d={f.lower} /></g>
      {f.butterfly && <g transform={`translate(${shift * 0.6 + f.w * 0.9} ${gap / 2}) rotate(${12 + angle / 2} 0 ${f.y})`}><Cortex d={f.butterfly} sw={1.3} /></g>}
    </g>
  );
}

export type ChestFinding = 'normal' | 'pneumothorax' | 'tension' | 'effusion' | 'consolidation' | 'edema' | 'wide-mediastinum' | 'free-air' | 'cardiomegaly' | 'hyperinflation' | 'rib-fractures' | 'coin';
/** A generated frontal chest radiograph. side = the PATIENT's side of the finding (patient right is drawn on the left). size 0 to 1. */
export function ChestFilm({ finding = 'normal', side = 'right', size = 0.5, zone = 'lower', child = false, title, children }: { finding?: ChestFinding; side?: 'left' | 'right'; size?: number; zone?: 'upper' | 'middle' | 'lower'; child?: boolean; title?: string; children?: ReactNode }) {
  const id = useId().replace(/:/g, '');
  const s = Math.min(1, Math.max(0, Number.isFinite(size) ? size : 0.5));
  const m = side === 'right' ? 1 : -1; // 1: drawn on the left half
  const flat = finding === 'hyperinflation' ? 16 : 0;
  const push = finding === 'tension' ? m * (12 + 16 * s) : 0; // mediastinum moves away from the side of the air
  const lung = (k: 1 | -1) => { // k 1 = left half of the film
    const X = (v: number) => 130 - k * v;
    return `M${X(20)},52 C${X(48)},38 ${X(74)},60 ${X(88)},108 C${X(98)},150 ${X(100)},186 ${X(98)},${196 + flat} C${X(82)},${170 + flat * 1.2} ${X(46)},${168 + flat * 1.2} ${X(24)},${190 + flat} C${X(22)},150 ${X(22)},90 ${X(20)},52Z`;
  };
  const bad = lung(m as 1 | -1);
  const X = (v: number) => 130 - m * v;
  const fr = 34 + 52 * (1 - s); // lung edge distance from the hilum when air is present
  const collapsed = `M${X(20)},${70 + 26 * s} C${X(20 + fr * 0.6)},${62 + 40 * s} ${X(20 + fr)},120 ${X(18 + fr * 0.94)},${182 - 22 * s} C${X(40)},${178 - 16 * s} ${X(26)},${184 - 14 * s} ${X(22)},180Z`;
  const heart = finding === 'cardiomegaly' ? 1.45 : child ? 1.15 : 1;
  const cy = zone === 'upper' ? 82 : zone === 'middle' ? 124 : 160;
  const name = title ?? `Generated chest radiograph: ${finding === 'normal' ? 'normal' : `${finding.replace('-', ' ')}${['edema', 'cardiomegaly', 'wide-mediastinum', 'free-air', 'hyperinflation', 'coin'].includes(finding) ? '' : `, patient's ${side}`}`}`;
  return (
    <svg viewBox="0 0 260 250" className="mx-auto h-auto w-full max-w-sm" role="img" aria-label={name}>
      <title>{name}</title>
      <defs>
        <clipPath id={`${id}c`}><path d={bad} /></clipPath>
        <clipPath id={`${id}l`}><path d={`${lung(1)} ${lung(-1)}`} /></clipPath>
        <filter id={`${id}b`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="6" /></filter>
        <filter id={`${id}s`}><feGaussianBlur stdDeviation="1.6" /></filter>
      </defs>
      <rect width={260} height={250} rx={10} fill="#07090c" />
      <path d="M22,250 C10,150 22,76 58,48 C84,34 104,34 112,14 L148,14 C156,34 176,34 202,48 C238,76 250,150 238,250Z" fill="#7d8891" opacity={0.62} />
      <g fill="#10151a" opacity={0.93} filter={`url(#${id}s)`}><path d={lung(1)} /><path d={lung(-1)} /></g>
      <g clipPath={`url(#${id}l)`} stroke="#8d99a3" fill="none" opacity={0.5}>
        {[1, -1].flatMap((k) => [0, 1, 2, 3, 4, 5].map((i) => <path key={`${k}${i}`} d={`M${130 - k * 22},${112 + (i - 2) * 6} q${-k * 22},${(i - 2) * 9} ${-k * (40 + i * 3)},${(i - 2.4) * 22}`} strokeWidth={1.1} />))}
      </g>
      {(finding === 'pneumothorax' || finding === 'tension') && (
        <g clipPath={`url(#${id}c)`}>
          <path d={bad} fill="#030507" />
          <path d={collapsed} fill={finding === 'tension' ? '#3c464e' : '#1c242b'} stroke="#dfe6ec" strokeWidth={1.5} />
        </g>
      )}
      <g stroke="#c9d2d9" fill="none" opacity={0.42} strokeWidth={4}>
        {[1, -1].flatMap((k) => Array.from({ length: 8 }, (_, i) => <path key={`${k}${i}`} d={`M${130 - k * 12},${50 + i * 17} C${130 - k * 50},${34 + i * 17} ${130 - k * (74 + i * 3)},${52 + i * 18} ${130 - k * (78 + i * 3.4)},${78 + i * 18}`} />))}
      </g>
      {finding === 'rib-fractures' && [3, 4, 5].map((i) => <g key={i}><rect x={X(74 + i * 3) - 5} y={48 + i * 18 + 6} width={10} height={6} fill="#10151a" transform={`rotate(${m * -20} ${X(74 + i * 3)} ${57 + i * 18})`} /><path d={`M${X(70 + i * 3)},${50 + i * 18} l${-m * 8},9`} stroke="#f2f5f8" strokeWidth={3} /></g>)}
      {finding === 'edema' && <g clipPath={`url(#${id}l)`}>{[1, -1].map((k) => <ellipse key={k} cx={130 - k * 40} cy={122} rx={24 + 26 * s} ry={34 + 34 * s} fill="#e3e9ee" opacity={0.35 + 0.35 * s} filter={`url(#${id}b)`} />)}{[1, -1].flatMap((k) => [0, 1, 2, 3].map((i) => <line key={`${k}${i}`} x1={130 - k * 97} x2={130 - k * 86} y1={158 + i * 8} y2={157 + i * 8} stroke="#e8edf2" strokeWidth={1} opacity={0.8} />))}</g>}
      {finding === 'consolidation' && <g clipPath={`url(#${id}c)`}><ellipse cx={X(60)} cy={cy} rx={22 + 22 * s} ry={16 + 20 * s} fill="#e8edf2" opacity={0.78} filter={`url(#${id}b)`} />{[0, 1, 2].map((i) => <path key={i} d={`M${X(34)},${cy - 6 + i * 4} q${-m * 14},${(i - 1) * 8} ${-m * 28},${(i - 1) * 13}`} stroke="#1a2127" strokeWidth={2} fill="none" opacity={0.65} />)}</g>}
      <g transform={`translate(${push} 0)`} fill="#d5dce2">
        <path d={finding === 'wide-mediastinum' ? `M${108 - 12 * s},46 L${152 + 14 * s},46 C${158 + 14 * s},78 ${152 + 8 * s},96 150,112 L110,112 C${106 - 6 * s},92 ${104 - 10 * s},78 ${108 - 12 * s},46Z` : `M116,44 L144,44 C152,58 158,68 150,86 L148,112 L112,112 C112,88 112,66 116,44Z`} opacity={0.82} />
        <path d={`M112,104 C${112 - 16 * heart},122 ${114 - 20 * heart},160 116,186 C140,194 ${150 + 32 * heart},192 ${150 + 36 * heart},180 C${150 + 38 * heart},150 160,116 148,104Z`} opacity={0.86} />
        <rect x={124} y={18} width={9} height={76} rx={4} fill="#1b2127" opacity={0.8} />
      </g>
      {finding === 'effusion' && <g clipPath={`url(#${id}c)`}><path d={`M${X(10)},250 L${X(10)},${196 - 92 * s} Q${X(56)},${204 - 92 * s} ${X(106)},${172 - 104 * s} L${X(110)},250Z`} fill="#dde4ea" opacity={0.92} /></g>}
      <path d={`M22,250 L22,${200 + flat} C60,${166 + flat} 96,${164 + flat} 116,${190 + flat} L130,200 L146,${194 + flat} C170,${172 + flat} 204,${172 + flat} 238,${206 + flat} L238,250Z`} fill="#c3ccd3" opacity={0.8} />
      {finding === 'free-air' && <path d={`M${50 - 8 * s},188 C68,${167 + 0 * s} 92,166 110,183 C92,${174 + 8 * s} 68,${174 + 10 * s} ${50 - 8 * s},188Z`} fill="#050709" transform="translate(0 4)" />}
      {finding === 'coin' && <circle cx={128} cy={52} r={11} fill="#ffffff" />}
      {[1, -1].map((k) => <path key={k} d={`M${130 - k * 10},46 C${130 - k * 40},36 ${130 - k * 62},46 ${130 - k * 92},38`} stroke="#eef2f5" strokeWidth={6} fill="none" opacity={0.75} strokeLinecap="round" />)}
      <text x={244} y={20} fontSize={13} fontWeight={700} fill="#e8edf2" textAnchor="middle">L</text>
      {children}
    </svg>
  );
}
