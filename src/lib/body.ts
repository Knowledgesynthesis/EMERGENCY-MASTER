// A plain mannequin chart, front and back, drawn from proportions (not a likeness of anyone).
export type Age = 'infant' | 'child' | 'adult';
export type View = 'front' | 'back';
export interface Region { id: string; view: View; shapes: Shape[] }
export type Shape = { t: 'r'; x: number; y: number; w: number; h: number; rx: number; rot?: [number, number, number] } | { t: 'e'; cx: number; cy: number; rx: number; ry: number; rot?: [number, number, number] };

export const REGION_NAME: Record<string, string> = {
  scalp: 'scalp', forehead: 'forehead', cheeks: 'cheeks', midface: 'nose and folds beside it', chin: 'around the mouth and chin', neck: 'neck (front)', chest: 'chest', abdomen: 'abdomen', groin: 'groin or diaper area',
  axilla: 'armpits', armF: 'inner upper arms', antecubital: 'elbow creases', forearmF: 'inner forearms', wrist: 'wrists', palm: 'palms', thighF: 'front of thighs', knee: 'knees', shin: 'shins', ankle: 'ankles', foot: 'tops of feet',
  scalpB: 'back of scalp', nape: 'nape', upperBack: 'upper back', lowerBack: 'lower back', buttocks: 'buttocks', armB: 'outer upper arms', elbow: 'elbows', forearmB: 'outer forearms', handB: 'backs of hands', thighB: 'back of thighs', popliteal: 'knee creases', calf: 'calves', sole: 'heels and soles',
};
export const REGION_IDS = Object.keys(REGION_NAME);

const P: Record<Age, { head: number; neck: number; torso: number; shoulder: number; limb: number }> = {
  // shares of standing height; infants have a quarter of their length in the head
  infant: { head: 0.25, neck: 0.012, torso: 0.4, shoulder: 0.225, limb: 0.072 },
  child: { head: 0.175, neck: 0.025, torso: 0.36, shoulder: 0.22, limb: 0.07 },
  adult: { head: 0.13, neck: 0.035, torso: 0.345, shoulder: 0.245, limb: 0.066 },
};
export const BODY_W = 130;
export const BODY_H = 250;

/** Regions of the chart for one age and view. */
export function regions(age: Age, view: View): Region[] {
  const p = P[age]; const H = BODY_H - 10; const c = BODY_W / 2; const y0 = 5;
  const hh = H * p.head, hw = hh * (age === 'infant' ? 0.44 : 0.38); // half width
  const headB = y0 + hh; const neckB = headB + H * p.neck; const torB = neckB + H * p.torso; const footB = y0 + H;
  const sw = H * p.shoulder / 2; const lw = H * p.limb; const legH = footB - torB;
  const two = (f: (s: 1 | -1) => Shape): Shape[] => [f(-1), f(1)];
  const armLen = H * (age === 'infant' ? 0.36 : 0.4); const ax = (s: number) => c + s * (sw + lw * 0.5); const rot = (s: number): [number, number, number] => [-s * 9, ax(s), neckB + 4];
  const arm = (a: number, b: number, k = 1) => two((s) => ({ t: 'r', x: ax(s) - (lw * k) / 2, y: neckB + 3 + armLen * a, w: lw * k, h: armLen * (b - a), rx: b - a < 0.12 ? 1.5 : 3.2, rot: rot(s) }));
  const lx = (s: number) => c + s * sw * 0.52; const leg = (a: number, b: number, k = 1) => two((s) => ({ t: 'r', x: lx(s) - (lw * 1.3 * k) / 2, y: torB + legH * a, w: lw * 1.3 * k, h: legH * (b - a), rx: b - a < 0.13 && b < 1 ? 1.5 : 3.2 }));
  const torso = (a: number, b: number, k: number): Shape => ({ t: 'r', x: c - sw * k, y: neckB + (torB - neckB) * a, w: sw * 2 * k, h: (torB - neckB) * (b - a), rx: a === 0 ? 8 : 3 });
  const neck: Shape = { t: 'r', x: c - hw * 0.42, y: headB - hh * 0.06, w: hw * 0.84, h: H * p.neck + hh * 0.06 + 3, rx: 3 };
  if (view === 'front') return [
    { id: 'neck', view, shapes: [neck] },
    { id: 'scalp', view, shapes: [{ t: 'e', cx: c, cy: y0 + hh * 0.42, rx: hw, ry: hh * 0.42 }] },
    { id: 'chin', view, shapes: [{ t: 'e', cx: c, cy: y0 + hh * 0.68, rx: hw * 0.8, ry: hh * 0.31 }] },
    { id: 'forehead', view, shapes: [{ t: 'e', cx: c, cy: y0 + hh * 0.36, rx: hw * 0.72, ry: hh * 0.12 }] },
    { id: 'cheeks', view, shapes: two((s) => ({ t: 'e', cx: c + s * hw * 0.47, cy: y0 + hh * 0.67, rx: hw * 0.27, ry: hh * 0.1 })) },
    { id: 'midface', view, shapes: [{ t: 'e', cx: c, cy: y0 + hh * 0.6, rx: hw * 0.15, ry: hh * 0.1 }] },
    { id: 'chest', view, shapes: [torso(0, 0.42, 1)] },
    { id: 'abdomen', view, shapes: [torso(0.42, 0.83, 0.9)] },
    { id: 'groin', view, shapes: [torso(0.83, 1.02, 0.93)] },
    { id: 'axilla', view, shapes: two((s) => ({ t: 'e', cx: c + s * sw * 0.9, cy: neckB + (torB - neckB) * 0.2, rx: 3.6, ry: 5 })) },
    { id: 'armF', view, shapes: arm(0, 0.38) }, { id: 'antecubital', view, shapes: arm(0.38, 0.48) }, { id: 'forearmF', view, shapes: arm(0.48, 0.78, 0.92) }, { id: 'wrist', view, shapes: arm(0.78, 0.84, 0.8) }, { id: 'palm', view, shapes: arm(0.84, 1, 1.08) },
    { id: 'thighF', view, shapes: leg(0.01, 0.4, 1.12) }, { id: 'knee', view, shapes: leg(0.4, 0.52) }, { id: 'shin', view, shapes: leg(0.52, 0.86, 0.9) }, { id: 'ankle', view, shapes: leg(0.86, 0.92, 0.74) }, { id: 'foot', view, shapes: leg(0.92, 1, 1.05) },
  ];
  return [
    { id: 'nape', view, shapes: [neck] },
    { id: 'scalpB', view, shapes: [{ t: 'e', cx: c, cy: y0 + hh * 0.49, rx: hw, ry: hh * 0.49 }] },
    { id: 'upperBack', view, shapes: [torso(0, 0.45, 1)] }, { id: 'lowerBack', view, shapes: [torso(0.45, 0.76, 0.9)] }, { id: 'buttocks', view, shapes: [torso(0.76, 1.03, 0.93)] },
    { id: 'armB', view, shapes: arm(0, 0.38) }, { id: 'elbow', view, shapes: arm(0.38, 0.49) }, { id: 'forearmB', view, shapes: arm(0.49, 0.84, 0.92) }, { id: 'handB', view, shapes: arm(0.84, 1, 1.08) },
    { id: 'thighB', view, shapes: leg(0.03, 0.41, 1.12) }, { id: 'popliteal', view, shapes: leg(0.41, 0.51) }, { id: 'calf', view, shapes: leg(0.51, 0.88, 0.94) }, { id: 'sole', view, shapes: leg(0.88, 1, 1) },
  ];
}
