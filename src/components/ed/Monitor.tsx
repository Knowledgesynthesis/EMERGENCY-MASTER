import { useMemo } from 'react';
import { strip, tracePath, type RhythmSpec, type StripSpec } from '@/lib/ecg';
import { cn } from '@/lib/utils';

export interface Vitals { hr: number; sbp: number; dbp: number; spo2: number; rr: number; tempC?: number; etco2?: number; gcs?: number }
export type Alarm = Partial<Record<'hr' | 'bp' | 'spo2' | 'rr' | 'temp' | 'etco2' | 'gcs', boolean>>;
const G = '#4ade80', R = '#f87171', B = '#38bdf8', Y = '#facc15', W = '#e2e8f0';

function Num({ label, value, unit, color, alarm }: { label: string; value: string | number; unit?: string; color: string; alarm?: boolean }) {
  return (
    <div className={cn('min-w-0 rounded-md px-1.5 py-1', alarm && 'bg-red-600/35 ring-1 ring-red-400')}>
      <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider" style={{ color }}>{label}{alarm && <span aria-label="alarm">!</span>}</div>
      <div className={cn("whitespace-nowrap font-bold leading-none tabular-nums sm:text-2xl", String(value).length > 5 ? "text-[17px] tracking-tight" : "text-xl")} style={{ color }}>{value}{unit && <span className="ml-0.5 text-[10px] font-medium opacity-70">{unit}</span>}</div>
    </div>
  );
}
const f = (v: number | undefined, d = 0) => (v !== undefined && Number.isFinite(v) ? v.toFixed(d) : '--');

/** Bedside monitor, always dark. Traces are generated from the numbers: rhythm (any ECG recipe), pulse wave, breaths and, if given, capnogram.
 *  Alarms are the caller's choice, because limits depend on age. pulse=false flattens the pulse wave (arrest). */
export function Monitor({ v, rhythm, alarm = {}, pulse = true, seed = 1, label = 'Patient monitor' }: { v: Vitals; rhythm?: RhythmSpec | StripSpec; alarm?: Alarm; pulse?: boolean; seed?: number; label?: string }) {
  const hr = Math.min(280, Math.max(0, Number.isFinite(v.hr) ? v.hr : 0)), rr = Math.min(90, Math.max(0, Number.isFinite(v.rr) ? v.rr : 0));
  const spec = rhythm ?? (hr < 5 ? { kind: 'asystole' as const } : { kind: 'sinus' as const, rate: hr });
  const key = JSON.stringify(spec);
  const ms = 5000, w = 320;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ecg = useMemo(() => tracePath(strip(spec, 'II', ms, seed, 8), { x0: 0, y0: 30, pxPerMs: w / ms, pxPerMv: 18, clipMv: 1.6 }), [key, seed]);
  const line = (n: number, g: (sec: number) => number) => Array.from({ length: n + 1 }, (_, i) => `${i ? 'L' : 'M'}${((i / n) * w).toFixed(1)},${g((i / n) * (ms / 1000)).toFixed(1)}`).join('');
  const amp = !pulse || hr < 5 ? 0 : Math.min(1, Math.max(0.12, (v.sbp - v.dbp) / 45));
  const pleth = line(200, (s) => { const p = hr > 0 ? (s * hr) / 60 % 1 : 0; return 70 - 14 * amp * (p < 0.18 ? Math.sin((p / 0.18) * (Math.PI / 2)) : Math.exp(-(p - 0.18) * 3.4) + 0.12 * Math.exp(-(((p - 0.45) / 0.07) ** 2))); });
  const shows = v.etco2 !== undefined;
  const resp = line(160, (s) => { if (rr < 1) return 96; const p = (s * rr) / 60 % 1; if (!shows) return 96 - 9 * Math.max(0, Math.sin(p * Math.PI * 2)); const h = Math.min(22, Math.max(0, (v.etco2 ?? 0) / 60 * 22)); return 100 - (p < 0.45 ? 0 : p < 0.5 ? h * ((p - 0.45) / 0.05) * 0.88 : p < 0.93 ? h * (0.88 + 0.12 * ((p - 0.5) / 0.43)) : h * (1 - (p - 0.93) / 0.07)); });
  const map = Math.round((v.sbp + 2 * v.dbp) / 3);
  return (
    <div className="w-full max-w-xl overflow-hidden rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-white" role="group" aria-label={label}>
      <svg viewBox="0 0 320 106" className="h-auto w-full" aria-hidden>
        <path d={ecg} fill="none" stroke={G} strokeWidth={1.6} strokeLinejoin="round" />
        <path d={pleth} fill="none" stroke={B} strokeWidth={1.6} strokeLinejoin="round" />
        <path d={resp} fill="none" stroke={shows ? W : Y} strokeWidth={1.5} strokeLinejoin="round" />
      </svg>
      <div className="mt-1.5 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        <Num label="HR" value={f(hr)} color={G} alarm={alarm.hr} />
        <Num label="BP" value={pulse && v.sbp > 0 ? `${f(v.sbp)}/${f(v.dbp)}` : '--'} color={R} alarm={alarm.bp} />
        <Num label="MAP" value={pulse && v.sbp > 0 ? map : '--'} color={R} />
        <Num label="SpO2" value={f(v.spo2)} unit="%" color={B} alarm={alarm.spo2} />
        <Num label="RR" value={f(rr)} color={Y} alarm={alarm.rr} />
        {shows && <Num label="EtCO2" value={f(v.etco2)} color={W} alarm={alarm.etco2} />}
        {v.tempC !== undefined && <Num label="Temp" value={f(v.tempC, 1)} unit="°C" color={W} alarm={alarm.temp} />}
        {v.gcs !== undefined && <Num label="GCS" value={f(v.gcs)} color={W} alarm={alarm.gcs} />}
      </div>
    </div>
  );
}
