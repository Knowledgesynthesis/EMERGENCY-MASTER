import type { KeyboardEvent, ReactNode } from 'react';
import { FACE, FACE_LINES, FACE_NAME } from '@/lib/face';
import { TONES, clampTone, lesionColor, mix, type Hue } from '@/lib/skin';
import { useProgress } from '@/store/progress';
import { cn } from '@/lib/utils';

/** Flat face chart. Same contract as BodyMap: marks by region id (lib/face.ts), onPick, chosen. Children draw on top in 0..200 by 0..230. */
export function FaceMap({ marks = {}, hue = 'red', title, onPick, chosen = [], tone, className, children }: {
  marks?: Record<string, number>; hue?: Hue; title: string; onPick?: (id: string) => void; chosen?: string[]; tone?: number; className?: string; children?: ReactNode;
}) {
  const stored = useProgress((s) => s.tone); const T = clampTone(tone ?? stored); const t = TONES[T];
  return (
    <svg viewBox="0 0 200 230" className={cn('mx-auto h-auto w-full max-w-[260px]', className)} role={onPick ? 'group' : 'img'} aria-label={title}>
      <title>{title}</title>
      <path d="M40,72 C42,18 158,18 160,72 L162,98 C162,150 146,186 130,202 C112,218 88,218 70,202 C54,186 38,150 38,98 Z" fill={t.base} stroke={t.line} strokeWidth={0.8} />
      {FACE.map(([id, paths]) => {
        const m = Math.min(1, Math.max(0, marks[id] ?? 0)); const on = chosen.includes(id);
        const base = id === 'vermilion' ? mix('#c46a6a', t.base, T > 3 ? 0.55 : 0.25) : id === 'hairline' ? mix(t.base, '#1d1310', 0.55) : t.base;
        return (
          <g key={id} fill={m > 0 ? lesionColor(T, hue, m < 0.05 ? 0.14 : 0.35 + 0.65 * m) : base} stroke={on ? 'hsl(var(--primary))' : t.line} strokeWidth={on ? 1.8 : 0.45} strokeLinejoin="round"
            {...(onPick ? { role: 'button', tabIndex: 0, 'aria-pressed': on, 'aria-label': `${FACE_NAME[id]}${m > 0 ? ', affected' : ''}`, className: 'cursor-pointer outline-none focus-visible:stroke-[2.5px]', onClick: () => onPick(id), onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(id); } } } : {})}>
            <title>{FACE_NAME[id]}</title>
            {paths.map((d, i) => <path key={i} d={d} />)}
          </g>
        );
      })}
      <g fill="none" stroke={mix(t.line, '#000000', 0.35)} strokeWidth={1.4} strokeLinecap="round" pointerEvents="none">{FACE_LINES.map((d) => <path key={d} d={d} />)}</g>
      {children}
    </svg>
  );
}
