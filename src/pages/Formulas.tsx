import { useEffect } from 'react';
import { Cite } from '@/components/ui/Cite';
import { TOOLS } from '@/components/tools';
import { useProgress } from '@/store/progress';

interface F { name: string; formula: string; example: string; note?: string }
const GROUPS: { title: string; src: string[]; items: F[] }[] = [
  { title: 'Pressure, pulse and shock', src: ['tr-pals', 'tr-sipa', 'rs-sscped', 'tm-btf'], items: [
    { name: 'Lowest systolic by age', formula: '70 + 2 x age in years, from 1 to 10 years', example: 'Age 6: 82 mmHg', note: 'Newborn 60, 1 to 12 months 70, over 10 years 90. Under the line a child is late in shock.' },
    { name: 'Mean arterial pressure', formula: '(systolic + 2 x diastolic) / 3', example: '90/50: 63 mmHg' },
    { name: 'Shock index', formula: 'pulse / systolic pressure', example: '118 / 96 = 1.23', note: 'Over 0.9 warns in adults. Children: over 1.22 at 4 to 6 years, 1.0 at 7 to 12, 0.9 at 13 to 16.' },
    { name: 'Cerebral perfusion pressure', formula: 'mean arterial pressure - intracranial pressure', example: '80 - 25 = 55 mmHg' },
  ] },
  { title: 'Doses you give before you look them up', src: ['rs-wao', 'mt-saem', 'pd-croup-aafp', 'tm-txachild', 'hd-tnk'], items: [
    { name: 'Epinephrine in anaphylaxis', formula: '0.01 mg/kg into the outer thigh, 1 mg/mL; 0.3 mg at most in a child, 0.5 mg in an adult', example: '18 kg: 0.18 mg = 0.18 mL' },
    { name: 'Glucose for a child', formula: '0.25 to 0.5 g/kg = 2.5 to 5 mL/kg of 10% dextrose', example: '10 kg: 25 to 50 mL' },
    { name: 'Croup', formula: 'dexamethasone 0.6 mg/kg by mouth, 12 mg at most', example: '12 kg: 7.2 mg' },
    { name: 'Tranexamic acid, child', formula: '15 mg/kg over 10 minutes, 1 g at most, within 3 hours of the injury', example: '20 kg: 300 mg', note: 'Adult 1 g over 10 minutes, then 1 g over 8 hours.' },
    { name: 'Tenecteplase in stroke', formula: 'about 0.25 mg/kg by weight band, 25 mg at most, one push', example: '82 kg: 22.5 mg = 4.5 mL', note: 'The heart attack dose is about twice as high.' },
  ] },
  { title: 'Drips, needles and immune globulin', src: ['rs-cmn', 'wd-lido', 'wd-hrig', 'pd-cdc-ors'], items: [
    { name: 'Infusion rate', formula: 'mL/h = dose (mcg/kg/min) x weight x 60 / concentration (mcg/mL)', example: 'Epinephrine 0.05 mcg/kg/min, 20 kg, 4 mcg/mL: 15 mL/h' },
    { name: 'Lidocaine', formula: 'mL allowed = weight x mg/kg limit / (10 x percent)', example: '20 kg child, 1% plain at 4.5 mg/kg: 9 mL', note: 'With epinephrine 7 mg/kg. Ceilings 300 and 500 mg. Under 6 months cut by 30%.' },
    { name: 'Rabies immune globulin', formula: '20 IU/kg / IU per mL on the vial (150 or 300)', example: '20 kg: 400 IU = 1.3 mL of the 300 strength' },
    { name: 'Oral rehydration', formula: '50 to 100 mL/kg over 2 to 4 hours, starting with 5 mL every 5 minutes', example: '10 kg: 500 to 1,000 mL' },
  ] },
  { title: 'Sugar, salts and acid', src: ['mt-ada24', 'mt-winter', 'mt-delta', 'mt-osm', 'mt-afpna'], items: [
    { name: 'Corrected sodium', formula: 'sodium + 1.6 x (glucose - 100) / 100', example: '128 at glucose 600: 136 mEq/L' },
    { name: 'Effective osmolality', formula: '2 x sodium + glucose / 18', example: '136 and 600: 305 mOsm/kg', note: 'Over 300 is one of the HHS criteria since the 2024 report.' },
    { name: 'Anion gap', formula: 'sodium - chloride - bicarbonate', example: '138 - 98 - 10 = 30', note: 'Modern machines: normal 3 to 9. Add 2.5 for each 1 g/dL the albumin is under 4.' },
    { name: 'Winter', formula: 'expected pCO2 = 1.5 x bicarbonate + 8, plus or minus 2', example: 'Bicarbonate 10: 23 mmHg' },
    { name: 'Free water deficit', formula: 'body water x (sodium / 140 - 1), body water 0.6 x weight in men and children', example: '10 kg child at 160: 0.86 L' },
  ] },
  { title: 'Reading a scan and a tube', src: ['hd-abc2', 'cr-bladder', 'fv-tapwbc', 'ev-acepco'], items: [
    { name: 'Volume of a brain bleed', formula: 'A x B x C / 2 in cm', example: '4 x 3 x 3 cm: 18 mL' },
    { name: 'Bladder volume', formula: 'width x depth x height x 0.52', example: '10 x 8 x 9 cm: 374 mL', note: 'Measured bladders fit 0.72 better: the simple formula reads low.' },
    { name: 'Bloody spinal tap', formula: 'white cells - red cells / 500 to 1,000 (877 in infants)', example: '40 white, 20,000 red: 20 to 0 left', note: 'The correction lowers sensitivity. When in doubt, treat.' },
    { name: 'Carbon monoxide washout', formula: 'level x 0.5 ^ (minutes / half-life)', example: '24% after 170 minutes on a tight mask (half-life 85): 6%' },
  ] },
];

const CALCS: string[] = ['vitals-by-age', 'kid-weight', 'news2-lab', 'pressor-drip', 'epi-clock', 'heart-score', 'troponin-path', 'add-rs', 'pram-score', 'asthma-doses', 'cap-site', 'csrs', 'nihss-lab', 'lytic-window', 'ich-care', 'migraine-doses', 'gcs-lab', 'append-score', 'gbs-lab', 'stone-score', 'twist-score', 'hcg-48', 'infant-doses', 'phoenix-lab', 'antipyretic-dose', 'mening-doses', 'child-dka-fluids', 'sugar-fix', 'k-replete', 'free-water', 'reversal-table', 'pecarn-head', 'local-max', 'tetanus-table', 'bite-antibiotic', 'opioid-math', 'strep-path', 'croup-dose', 'rehydrate', 'hip-rule', 'bladder-volume'];

export default function Formulas() {
  const visit = useProgress((s) => s.visit);
  useEffect(() => visit('formulas'), [visit]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Formulas</h1>
        <p className="mt-1 text-muted-foreground">The arithmetic of a shift, each with a worked example. The calculators from across the site are collected at the bottom.</p>
      </div>
      {GROUPS.map((g) => (
        <section key={g.title}>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{g.title}</h2><Cite ids={g.src} /></div>
          <div className="overflow-hidden rounded-2xl border">
            {g.items.map((f) => (
              <div key={f.name} className="grid gap-1 border-b p-3 last:border-b-0 sm:grid-cols-[11rem_1fr]">
                <div className="text-sm font-semibold">{f.name}</div>
                <div className="space-y-0.5 text-sm">
                  <code className="block rounded bg-muted px-2 py-1 font-mono text-[13px]">{f.formula}</code>
                  <div className="text-muted-foreground">e.g. {f.example}</div>
                  {f.note && <div className="text-xs text-muted-foreground">{f.note}</div>}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Calculators</h2>
        {CALCS.map((k) => <div key={k}>{TOOLS[k]?.()}</div>)}
      </section>
    </div>
  );
}
