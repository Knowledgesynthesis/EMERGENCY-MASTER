import type { Pillar, Topic } from './types';
import { DOMAINS } from './all';

export const PILLARS: Record<Pillar, { name: string; blurb: string; hue: number }> = {
  first: { name: 'The first minutes', blurb: 'Triage, vital signs by age, the sick child, cardiac arrest, shock, oxygen, anaphylaxis, and when a test helps', hue: 350 },
  chest: { name: 'Chest, breath and rhythm', blurb: 'Chest pain, heart attack, aorta, embolism, asthma, pneumonia, collapsed lung, fast and slow rhythms, fainting', hue: 12 },
  brain: { name: 'Head, brain and nerves', blurb: 'Headache, dizziness, stroke, seizure, confusion, weakness and back pain with red flags', hue: 265 },
  belly: { name: 'Belly, pelvis and pregnancy', blurb: 'Belly pain by region and age, bleeding, dead or blocked bowel, stones, torsion, early and late pregnancy', hue: 32 },
  fever: { name: 'Fever and sepsis', blurb: 'The young infant, the febrile child, sepsis and meningitis', hue: 18 },
  metabolic: { name: 'Sugar, salts and hormones', blurb: 'DKA and HHS, low glucose, adrenal and thyroid crises, potassium, sodium and the anion gap', hue: 150 },
  trauma: { name: 'Injury', blurb: 'The first survey, bleeding, head, neck and torso, broken bones at every age, wounds, bites, numbing and pain relief', hue: 215 },
  poison: { name: 'Poison and environment', blurb: 'Toxidromes, overdoses and antidotes, heat, cold, water, altitude, venom, smoke and carbon monoxide', hue: 88 },
  face: { name: 'Eyes, ears, nose, throat and teeth', blurb: 'Red eye, lost vision, eye injury, nosebleed, throat emergencies, teeth and jaw', hue: 192 },
  child: { name: 'Children', blurb: 'Croup to bronchiolitis, vomiting, limp, crying and BRUE, and injuries that do not fit the story', hue: 325 },
  craft: { name: 'The craft of the department', blurb: 'Bedside ultrasound, agitation and capacity, handoff and a safe way home', hue: 172 },
};

export const PILLAR_ORDER: Pillar[] = ['first', 'chest', 'brain', 'belly', 'fever', 'metabolic', 'trauma', 'poison', 'face', 'child', 'craft'];

/** Topics in teaching order: grouped by pillar, domain order within a pillar. */
export const TOPICS: Topic[] = PILLAR_ORDER.flatMap((p) => DOMAINS.flatMap((d) => d.topics).filter((t) => t.pillar === p));
export const TOPIC: Record<string, Topic> = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
