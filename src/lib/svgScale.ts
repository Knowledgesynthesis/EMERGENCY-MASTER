import { useEffect, useRef, useState } from 'react';

/** Factor that keeps small labels readable when a drawing is shown small: 1 at full size, larger as the drawing shrinks. */
export function useLabelScale(viewWidth: number, max = 2.4) {
  const ref = useRef<SVGSVGElement>(null); const [k, setK] = useState(1);
  useEffect(() => {
    const el = ref.current; if (!el || typeof ResizeObserver === 'undefined') return;
    const read = () => { const px = el.getBoundingClientRect().width; if (px > 0) setK(Math.round(Math.min(max, Math.max(1, viewWidth / px)) * 20) / 20); };
    const ro = new ResizeObserver(read); ro.observe(el); read(); return () => ro.disconnect();
  }, [viewWidth, max]);
  return [ref, k] as const;
}
