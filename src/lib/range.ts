import type { CSSProperties } from 'react';

/** Colored part of a range input, up to the thumb. */
export const rangeFill = (v: number, min: number, max: number, accent?: string) =>
  ({ '--acc': accent, '--pct': `${max > min ? Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100)) : 0}%` } as CSSProperties);
