import { useId, type ReactNode } from 'react';

export type Bleed = 'none' | 'epidural' | 'subdural' | 'sah' | 'iph' | 'ivh' | 'infarct';
/** A generated axial head CT at the level of the lateral ventricles. side = the PATIENT's side (patient right is drawn on the left).
 *  size 0 to 1; age sets the density of blood; shift (mm) moves the midline away from the lesion. */
export function HeadCt({ bleed = 'none', side = 'left', size = 0.5, age = 'acute', shift = 0, atrophy = 0, swelling = 0, title, children }: { bleed?: Bleed; side?: 'left' | 'right'; size?: number; age?: 'acute' | 'subacute' | 'chronic'; shift?: number; atrophy?: number; swelling?: number; title?: string; children?: ReactNode }) {
  const id = useId().replace(/:/g, '');
  const q = (v: number, d: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : d));
  const s = q(size, 0.5), sw = q(swelling, 0), at = q(atrophy, 0), mm = q(shift, 0, 0, 20);
  const m = side === 'left' ? 1 : -1; // +1: right half of the film
  const white = age === 'acute' ? '#f3f5f7' : age === 'subacute' ? '#8f979e' : '#474e55';
  const dx = -m * mm * 1.15; // px, about 1.15 px per mm at this scale
  const X = (v: number) => 120 + m * v;
  const vent = (k: 1 | -1) => { const f = (1 + at * 0.8) * (1 - sw * 0.75) * (k === m && mm > 0 ? Math.max(0.35, 1 - mm / 16) : 1); const c = 120 + dx + k * 4; return `M${c},112 C${c + k * 6 * f},104 ${c + k * 17 * f},88 ${c + k * 22 * f},84 C${c + k * 21 * f},98 ${c + k * 13 * f},112 ${c + k * 9 * f},124 C${c + k * 12 * f},146 ${c + k * 22 * f},160 ${c + k * 25 * f},172 C${c + k * 12 * f},164 ${c + k * 3},140 ${c},112Z`; };
  const th = 8 + 26 * s;
  const name = title ?? `Generated head CT: ${bleed === 'none' ? 'no bleed' : bleed}${['none', 'sah', 'ivh'].includes(bleed) ? '' : `, patient's ${side}`}`;
  return (
    <svg viewBox="0 0 240 270" className="mx-auto h-auto w-full max-w-xs" role="img" aria-label={name}>
      <title>{name}</title>
      <defs>
        <clipPath id={`${id}b`}><ellipse cx={120} cy={135} rx={92} ry={115} /></clipPath>
        <filter id={`${id}n`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="4" /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.35 -0.08" /></filter>
        <filter id={`${id}g`}><feGaussianBlur stdDeviation="2.2" /></filter>
      </defs>
      <rect width={240} height={270} rx={10} fill="#050608" />
      <ellipse cx={120} cy={135} rx={102} ry={126} fill="#2b3036" />
      <ellipse cx={120} cy={135} rx={97} ry={120} fill="#ffffff" />
      <g clipPath={`url(#${id}b)`}>
        <rect width={240} height={270} fill="#0c0f12" />
        <ellipse cx={120} cy={135} rx={91 - at * 5} ry={114 - at * 5} fill="#7a828a" />
        <g transform={`translate(${dx * 0.5} 0)`} fill="#646c74" filter={`url(#${id}g)`}>{[1, -1].map((k) => <path key={k} d={`M${120 + k * 12},60 C${120 + k * 60},66 ${120 + k * 74},120 ${120 + k * 62},186 C${120 + k * 40},212 ${120 + k * 20},204 ${120 + k * 12},190 C${120 + k * 32},150 ${120 + k * 34},110 ${120 + k * 12},60Z`} />)}</g>
        <g stroke="#171b20" fill="none" strokeWidth={(1.5 + at * 3) * (1 - sw * 0.85)} strokeLinecap="round">
          {Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2 + 0.12; const l = 12 + (i % 3) * 5; return <path key={i} d={`M${120 + Math.cos(a) * 90},${135 + Math.sin(a) * 113} q${-Math.cos(a) * l * 0.6 + Math.sin(a) * 5},${-Math.sin(a) * l * 0.6 - Math.cos(a) * 5} ${-Math.cos(a) * l},${-Math.sin(a) * l}`} />; })}
        </g>
        <path d={`M120,22 Q${120 + dx * 1.7},135 120,248`} stroke="#aab2b9" strokeWidth={1.4} fill="none" />
        <g fill="#12161a"><path d={vent(1)} /><path d={vent(-1)} /></g>
        {[1, -1].map((k) => <ellipse key={k} cx={120 + dx + k * 24} cy={140} rx={12} ry={17} fill="#8a929a" />)}
        {bleed === 'infarct' && <path d={`M${X(26)},128 L${X(94)},${92 - 26 * s} L${X(98)},${168 + 24 * s} L${X(40)},158Z`} fill={age === 'acute' ? '#5e666e' : '#2b3138'} opacity={0.9} filter={`url(#${id}g)`} />}
        {bleed === 'epidural' && <path d={`M${X(80)},${135 - 58 * (0.5 + s / 2)} Q${X(112)},135 ${X(80)},${135 + 58 * (0.5 + s / 2)} Q${X(82 - th * 1.5)},135 ${X(80)},${135 - 58 * (0.5 + s / 2)}Z`} fill={white} />}
        {bleed === 'subdural' && <path d={`M${X(14)},24 C${X(74)},30 ${X(96)},90 ${X(94)},140 C${X(94)},190 ${X(62)},238 ${X(18)},247 C${X(58)},${226 - 4 * s} ${X(88 - th * 0.8)},184 ${X(90 - th * 0.85)},138 C${X(90 - th * 0.8)},92 ${X(64)},44 ${X(14)},24Z`} fill={white} />}
        {bleed === 'iph' && <><ellipse cx={X(40)} cy={134} rx={(12 + 24 * s) * 1.25} ry={(14 + 26 * s) * 1.25} fill="#4f575f" filter={`url(#${id}g)`} /><ellipse cx={X(40)} cy={134} rx={10 + 22 * s} ry={12 + 24 * s} fill={white} /></>}
        {bleed === 'ivh' && <g fill={white} opacity={0.4 + 0.6 * s}><path d={vent(1)} /><path d={vent(-1)} /></g>}
        {bleed === 'sah' && <g stroke={white} fill="none" strokeWidth={2 + 3.4 * s} strokeLinecap="round" opacity={0.55 + 0.45 * s}>
          <path d="M120,24 L120,96" /><path d="M116,150 C92,140 70,132 34,130" /><path d="M124,150 C148,140 170,132 206,130" /><path d="M104,166 L120,154 L136,166 L128,184 L112,184Z" />
          {s > 0.4 && Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + 0.3; return <path key={i} d={`M${120 + Math.cos(a) * 88},${135 + Math.sin(a) * 111} l${-Math.cos(a) * 16},${-Math.sin(a) * 16}`} />; })}
        </g>}
        <rect width={240} height={270} filter={`url(#${id}n)`} opacity={0.28} />
      </g>
      <text x={10} y={20} fontSize={12} fill="#cfd6dc">R</text><text x={230} y={20} fontSize={12} fill="#cfd6dc" textAnchor="end">L</text>
      {children}
    </svg>
  );
}
