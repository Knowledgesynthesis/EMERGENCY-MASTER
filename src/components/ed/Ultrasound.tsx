import { useId, type ReactNode } from 'react';

export type Probe = 'curved' | 'phased' | 'linear';
const LEVEL = { anechoic: '#050607', dark: '#2b2f33', mid: '#62686d', bright: '#b4babf', white: '#f4f6f8' } as const;
export type EchoLevel = keyof typeof LEVEL;

/** A generated ultrasound window, 300 x 240. Draw the anatomy as children in those coordinates with Echo, Shadow and Enhance;
 *  the speckle, the sector edges and the depth scale are added on top. */
export function Sector({ probe = 'curved', depthCm = 16, title, background = 'mid', children, overlay }: { probe?: Probe; depthCm?: number; title: string; background?: EchoLevel; children: ReactNode; overlay?: ReactNode }) {
  const id = useId().replace(/:/g, '');
  const shape = probe === 'linear' ? 'M40,14 H260 V232 H40Z' : probe === 'phased' ? 'M146,12 L154,12 L276,196 Q150,268 24,196Z' : 'M104,20 Q150,34 196,20 L286,186 Q150,276 14,186Z';
  const n = depthCm > 10 ? 4 : 5;
  return (
    <svg viewBox="0 0 300 240" className="mx-auto h-auto w-full max-w-md" role="img" aria-label={title}>
      <title>{title}</title>
      <defs>
        <clipPath id={`${id}c`}><path d={shape} /></clipPath>
        <filter id={`${id}s`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.32 0.75" numOctaves="2" seed="7" /><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.6 -1.05" /></filter>
        <linearGradient id={`${id}f`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.45" /></linearGradient>
      </defs>
      <rect width={300} height={240} rx={10} fill="#000" />
      <g clipPath={`url(#${id}c)`}>
        <rect width={300} height={240} fill={LEVEL[background]} />
        {children}
        <rect width={300} height={240} filter={`url(#${id}s)`} opacity={0.75} />
        <rect width={300} height={240} fill={`url(#${id}f)`} />
      </g>
      <g stroke="#cfd6dc" strokeWidth={1} opacity={0.8}>{Array.from({ length: n + 1 }, (_, i) => <line key={i} x1={290} x2={296} y1={16 + (i * 208) / n} y2={16 + (i * 208) / n} />)}</g>
      <text x={286} y={228} fontSize={9} fill="#cfd6dc" textAnchor="end">{depthCm} cm</text>
      {overlay}
    </svg>
  );
}
/** A structure by echo level: fluid is anechoic, liver mid, wall bright, bone and stone white. */
export const Echo = ({ d, level, o = 1, edge }: { d: string; level: EchoLevel; o?: number; edge?: EchoLevel }) => <path d={d} fill={LEVEL[level]} opacity={o} stroke={edge ? LEVEL[edge] : 'none'} strokeWidth={edge ? 2 : 0} />;
/** Bright line: capsule, pleura, needle. */
export const EchoLine = ({ d, w = 2, o = 1 }: { d: string; w?: number; o?: number }) => <path d={d} fill="none" stroke="#f4f6f8" strokeWidth={w} opacity={o} strokeLinecap="round" />;
/** Dark band behind bone, stone or gas. */
export const Shadow = ({ x, y, w }: { x: number; y: number; w: number }) => <path d={`M${x - w / 2},${y} L${x + w / 2},${y} L${x + w * 0.72},240 L${x - w * 0.72},240Z`} fill="#020303" opacity={0.85} />;
/** Bright band behind fluid. */
export const Enhance = ({ x, y, w }: { x: number; y: number; w: number }) => <path d={`M${x - w / 2},${y} L${x + w / 2},${y} L${x + w * 0.6},240 L${x - w * 0.6},240Z`} fill="#fff" opacity={0.18} />;
