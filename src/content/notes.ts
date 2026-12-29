// Pages that carry guideline links and the author's own text. Edit the text in ./notes/<id>.md.
import type { Pillar } from './types';
import fast from './notes/fast-rhythms.md?raw';
import intubation from './notes/intubation.md?raw';
import poisoning from './notes/poisoning.md?raw';
import sedation from './notes/sedation.md?raw';

export interface NoteLink { label: string; url: string }
export interface Note { id: string; name: string; pillar: Pillar; blurb: string; icon: string; hue: number; text: string; links: NoteLink[]; more?: NoteLink[] }

const clean = (s: string) => s.replace(/<!--[\s\S]*?-->/g, '').trim();

export const NOTES: Note[] = [
  {
    id: 'intubation', name: 'Intubation', pillar: 'first', blurb: "Guideline links and the author's notes", icon: 'Stethoscope', hue: 230, text: clean(intubation),
    links: [
      { label: 'Difficult Airway Society 2025 guidelines for management of unanticipated difficult tracheal intubation in adults', url: 'https://das.uk.com/new-das-2025-intubation-guidelines/' },
      { label: 'Society of Critical Care Medicine 2023. Guidelines for rapid sequence intubation in the critically ill adult patient', url: 'https://www.sccm.org/clinical-resources/guidelines/guidelines/guidelines-rapid-sequence-intubation' },
      { label: 'American Society of Anesthesiologists 2022. Practice guidelines for management of the difficult airway', url: 'https://pubmed.ncbi.nlm.nih.gov/34762729/' },
      { label: 'Difficult Airway Society and partners 2018. Guidelines for the management of tracheal intubation in critically ill adults', url: 'https://pubmed.ncbi.nlm.nih.gov/29406182/' },
      { label: 'ESAIC and British Journal of Anaesthesia. Airway management in neonates and infants: joint guidelines', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10720842' },
    ],
  },
  {
    id: 'sedation', name: 'Sedation', pillar: 'first', blurb: "Guideline links and the author's notes", icon: 'Pill', hue: 275, text: clean(sedation),
    links: [
      { label: 'Society of Critical Care Medicine 2025. Focused update of the PADIS guidelines for adults in the ICU', url: 'https://www.sccm.org/clinical-resources/guidelines/guidelines/focused-update-padis-guideline' },
      { label: 'Society of Critical Care Medicine 2018. PADIS guidelines for adults in the ICU', url: 'https://sccm.org/clinical-resources/guidelines/guidelines/guidelines-for-the-prevention-and-management-of-pa' },
      { label: 'Society of Critical Care Medicine 2022. PANDEM guidelines for infants and children', url: 'https://sccm.org/clinical-resources/guidelines/guidelines/pandem-guidelines-for-infants-and-children' },
    ],
    more: [{ label: 'Delirium, on Neuro Master', url: 'https://neuro-master.vercel.app/learn/delirium' }],
  },
  {
    id: 'fast-rhythms', name: 'Fast heart rhythms', pillar: 'chest', blurb: "Algorithms, guidelines and the author's notes", icon: 'Zap', hue: 5, text: clean(fast),
    links: [
      { label: 'American Heart Association 2025. Adult tachyarrhythmia with a pulse, algorithm', url: 'https://cpr.heart.org/-/media/CPR-Files/CPR-Guidelines-Files/2025-Algorithms/Algorithm-ACLS-Tachycardia-250514.pdf?sc_lang=en' },
      { label: 'American Heart Association 2025. Adult advanced life support', url: 'https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-advanced-life-support' },
      { label: 'ACC, AHA, ACCP and HRS 2023. Guideline for the diagnosis and management of atrial fibrillation', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11095842/' },
      { label: 'ACC, AHA and HRS 2015. Guideline for the management of adults with supraventricular tachycardia', url: 'https://pubmed.ncbi.nlm.nih.gov/26409259/' },
    ],
    more: [{ label: 'Tachycardias, on Cardio Master', url: 'https://cardio-master.vercel.app/learn/tachy' }, { label: 'Atrial fibrillation, on Cardio Master', url: 'https://cardio-master.vercel.app/learn/af' }],
  },
  {
    id: 'poisoning', name: 'Poisoning', pillar: 'poison', blurb: "Poison Help, guideline links and the author's notes", icon: 'FlaskConical', hue: 88, text: clean(poisoning),
    links: [
      { label: 'Poison Help, 1-800-222-1222: the poison center for your area, day and night, for families and for clinicians', url: 'https://poisonhelp.hrsa.gov/poison-centers/index.html' },
      { label: 'American Heart Association 2023. Focused update on the management of patients with cardiac arrest or life-threatening toxicity due to poisoning', url: 'https://pubmed.ncbi.nlm.nih.gov/37721023/' },
      { label: "America's Poison Centers", url: 'https://poisoncenters.org/get-poison-help' },
    ],
    more: [{ label: '988 Suicide and Crisis Lifeline, for anyone in danger from themselves', url: 'https://988lifeline.org' }],
  },
];

/** Where a subject this site leaves out is covered, shown on the topic it belongs to and on the Sources page. */
export const ELSEWHERE: Record<string, { text: string; links: NoteLink[] }> = {
  'chest-pain': { text: 'Pulmonary embolism, from who to scan to treatment, is not covered here.', links: [{ label: 'See the pulmonary embolism topic on Cardio Master', url: 'https://cardio-master.vercel.app/learn/pe' }] },
  'cardiac-arrest': { text: 'Short first-hour drills for eight emergencies have a site of their own.', links: [{ label: 'See Emergency Command', url: 'https://emergency-command.vercel.app' }] },
  'acute-coronary': { text: 'ECG reading, heart failure and long-term care of the heart are taught in depth elsewhere.', links: [{ label: 'See Cardio Master', url: 'https://cardio-master.vercel.app' }] },
  'late-pregnancy': { text: 'Pregnancy, birth and gynecology are taught in depth elsewhere.', links: [{ label: 'See OB/GYN Master', url: 'https://obgyn-master.vercel.app' }] },
  'wound-repair': { text: 'Burns, necrotizing infection and rashes in the sick patient are taught elsewhere.', links: [{ label: 'See Derm Master', url: 'https://derm-master.vercel.app/learn/burns-erythroderma' }] },
};
