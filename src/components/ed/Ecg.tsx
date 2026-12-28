import { useId, useMemo } from 'react';
import { LEADS, strip, tracePath, twelveLead, type Lead, type RhythmSpec, type StripSpec } from '@/lib/ecg';

const Paper = ({ id, w, h, mm }: { id: string; w: number; h: number; mm: number }) => (
  <>
    <defs>
      <pattern id={`${id}s`} width={mm} height={mm} patternUnits="userSpaceOnUse"><path d={`M${mm},0H0V${mm}`} fill="none" stroke="#d9534f" strokeOpacity={0.22} strokeWidth={0.4} /></pattern>
      <pattern id={`${id}b`} width={mm * 5} height={mm * 5} patternUnits="userSpaceOnUse"><path d={`M${mm * 5},0H0V${mm * 5}`} fill="none" stroke="#d9534f" strokeOpacity={0.5} strokeWidth={0.6} /></pattern>
    </defs>
    <rect width={w} height={h} fill="#fff8f6" /><rect width={w} height={h} fill={`url(#${id}s)`} /><rect width={w} height={h} fill={`url(#${id}b)`} />
  </>
);
/** One lead on ECG paper, 25 mm/s and 10 mm/mV, light paper in both themes. */
export function EcgStrip({ spec, lead = 'II', ms = 6000, seed = 1, title, mm = 3, heightMm = 34 }: { spec: RhythmSpec | StripSpec; lead?: Lead; ms?: number; seed?: number; title: string; mm?: number; heightMm?: number }) {
  const id = useId().replace(/:/g, '');
  const key = JSON.stringify(spec);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const d = useMemo(() => tracePath(strip(spec, lead, ms, seed, 5), { x0: 0, y0: heightMm * mm * 0.54, pxPerMs: (25 * mm) / 1000, pxPerMv: 10 * mm, clipMv: (heightMm * 0.44) / 10 }), [key, lead, ms, seed, mm, heightMm]);
  const W = (ms / 1000) * 25 * mm, H = heightMm * mm;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full rounded-lg border" role="img" aria-label={title}>
      <title>{title}</title>
      <Paper id={id} w={W} h={H} mm={mm} />
      <path d={d} fill="none" stroke="#111827" strokeWidth={1.3} strokeLinejoin="round" />
      <text x={6} y={13} fontSize={11} fontWeight={700} fill="#111827">{lead}</text>
    </svg>
  );
}
/** Twelve leads in the usual 3 x 4 layout, 2.5 seconds each. Scrolls sideways on a phone when `wide`. */
export function TwelveLead({ spec, seed = 1, title, mark }: { spec: RhythmSpec | StripSpec; seed?: number; title: string; mark?: Lead[] }) {
  const id = useId().replace(/:/g, ''); const mm = 2; const cw = 62.5 * mm, ch = 26 * mm;
  const key = JSON.stringify(spec);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const all = useMemo(() => twelveLead(spec, 2500, seed, 5), [key, seed]);
  return (
    <svg viewBox={`0 0 ${cw * 4} ${ch * 3}`} className="h-auto w-full rounded-lg border" role="img" aria-label={title}>
      <title>{title}</title>
      <Paper id={id} w={cw * 4} h={ch * 3} mm={mm} />
      {LEADS.map((l, i) => {
        const col = Math.floor(i / 3), row = i % 3;
        return (
          <g key={l}>
            {mark?.includes(l) && <rect x={col * cw} y={row * ch} width={cw} height={ch} fill="#f59e0b" opacity={0.18} />}
            <path d={tracePath(all[l], { x0: col * cw, y0: row * ch + ch * 0.62, pxPerMs: (25 * mm) / 1000, pxPerMv: 10 * mm, clipMv: 1.5 })} fill="none" stroke="#111827" strokeWidth={1.1} strokeLinejoin="round" />
            <text x={col * cw + 4} y={row * ch + 10} fontSize={9} fontWeight={700} fill="#111827">{l}</text>
          </g>
        );
      })}
    </svg>
  );
}
