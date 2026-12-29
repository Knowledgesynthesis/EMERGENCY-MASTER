import { BODY_H, BODY_W, REGION_NAME, regions, type Age, type Shape, type View } from '@/lib/body';
import { TONES, clampTone, lesionColor, type Hue } from '@/lib/skin';
import { useProgress } from '@/store/progress';
import { useLabelScale } from '@/lib/svgScale';
import { cn } from '@/lib/utils';

const draw = (s: Shape, k: number) => {
  const transform = s.rot ? `rotate(${s.rot[0]} ${s.rot[1]} ${s.rot[2]})` : undefined;
  return s.t === 'r' ? <rect key={k} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} transform={transform} /> : <ellipse key={k} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} transform={transform} />;
};

/**
 * Distribution chart. marks: region id to 0..1 (how strongly it is affected); region ids are in lib/body.ts.
 * With onPick every region is a button. chosen outlines the picked regions.
 */
export function BodyMap({ marks = {}, age = 'adult', hue = 'red', title, onPick, chosen = [], views = ['front', 'back'], tone, className }: {
  marks?: Record<string, number>; age?: Age; hue?: Hue; title: string; onPick?: (id: string) => void; chosen?: string[]; views?: View[]; tone?: number; className?: string;
}) {
  const stored = useProgress((s) => s.tone); const T = clampTone(tone ?? stored); const t = TONES[T];
  const [ref, k] = useLabelScale(BODY_W * views.length);
  return (
    <svg ref={ref} viewBox={`0 0 ${BODY_W * views.length} ${BODY_H + 3 + 9 * k}`} className={cn('mx-auto h-auto w-full max-w-[330px]', className)} role={onPick ? 'group' : 'img'} aria-label={title}>
      <title>{title}</title>
      {views.map((v, i) => (
        <g key={v} transform={`translate(${i * BODY_W} 0)`}>
          {regions(age, v).map((r) => {
            const m = Math.min(1, Math.max(0, marks[r.id] ?? 0)); const on = chosen.includes(r.id);
            return (
              <g key={r.id} fill={m > 0 ? lesionColor(T, hue, 0.35 + 0.65 * m) : t.base} stroke={on ? 'hsl(var(--primary))' : t.line} strokeWidth={on ? 2 : 0.6}
                {...(onPick ? { role: 'button', tabIndex: 0, 'aria-pressed': on, 'aria-label': `${REGION_NAME[r.id]}${m > 0 ? ', affected' : ''}`, className: 'cursor-pointer outline-none focus-visible:stroke-[3px]', onClick: () => onPick(r.id), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(r.id); } } } : {})}>
                <title>{REGION_NAME[r.id]}</title>
                {r.shapes.map(draw)}
              </g>
            );
          })}
          <text x={BODY_W / 2} y={BODY_H + 1 + 8 * k} textAnchor="middle" fontSize={9 * k} className="fill-current text-muted-foreground">{v}</text>
        </g>
      ))}
    </svg>
  );
}
