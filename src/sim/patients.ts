import type { Vitals } from '@/components/ed/Monitor';
import type { SourceId } from '@/content/types';

/** One thing the learner can do for a patient. */
export interface Act {
  id: string; label: string;
  /** minutes of the doctor's own time */
  min: number;
  /** minutes until the result is back, after the order */
  back?: number;
  /** what comes back or what happens */
  out: string;
  kind: 'key' | 'ok' | 'waste' | 'harm';
  /** act that must have come back first; doing this one earlier is an error */
  after?: string; early?: string;
}
export interface ShiftPatient {
  id: string; topic: string; who: string; line: string; hint: string;
  v: Vitals; alarm?: ('hr' | 'bp' | 'spo2' | 'rr' | 'temp' | 'gcs')[];
  /** 1 cannot wait, 2 hidden danger, 3 can wait */
  crit: 1 | 2 | 3;
  /** minutes from arrival by which every key act should be done */
  goal: number;
  /** true when the goal is a published target; otherwise it is a game setting */
  published?: boolean;
  goalText: string;
  worse: { at: number; text: string; v: Partial<Vitals> }[];
  acts: Act[];
  leave: { id: string; label: string; ok?: boolean }[];
  why: string;
  src: SourceId[];
}

export const PATIENTS: ShiftPatient[] = [
  {
    id: 'stemi', topic: 'acute-coronary', who: 'Woman, 61', line: 'Tired, sick to her stomach, jaw ache for an hour.', hint: 'No chest pain, she says. "Just give me something for the nausea."',
    v: { hr: 58, sbp: 104, dbp: 62, spo2: 96, rr: 20, tempC: 36.6 }, crit: 1, goal: 10, published: true, goalText: 'ECG within 10 minutes, then the catheter team at once',
    worse: [{ at: 50, text: 'She is gray and clammy. Pressure falling.', v: { hr: 44, sbp: 84, dbp: 50 } }, { at: 100, text: 'She collapsed. The team got her back, with a large part of the heart lost.', v: { hr: 112, sbp: 78, dbp: 46, spo2: 91 } }],
    acts: [
      { id: 'ecg', label: '12-lead ECG', min: 2, out: 'ST elevation in II, III and aVF, ST depression in aVL. An inferior infarct.', kind: 'key' },
      { id: 'cath', label: 'Call the catheter team', min: 3, out: 'Team on the way. First contact to open artery: 90 minutes at most.', kind: 'key', after: 'ecg', early: 'They ask for the ECG. You do not have one yet.' },
      { id: 'asa', label: 'Aspirin, chewed', min: 1, out: 'Given, 324 mg.', kind: 'ok' },
      { id: 'v4r', label: 'Right-sided lead V4R', min: 2, out: 'No elevation. The right ventricle is spared.', kind: 'ok' },
      { id: 'tropwait', label: 'Troponin, then decide', min: 1, back: 60, out: 'Raised. The ECG would have told you an hour ago.', kind: 'waste' },
      { id: 'anti', label: 'Ondansetron and a chair in the waiting room', min: 1, out: 'The nausea is better. The artery is still shut.', kind: 'waste' },
    ],
    leave: [{ id: 'cathlab', label: 'Catheter lab', ok: true }, { id: 'ward', label: 'Telemetry bed' }, { id: 'home', label: 'Home' }],
    why: 'Women, older people and people with diabetes often have no chest pain. The ECG costs two minutes; missing it costs muscle.', src: ['cp-acs2025', 'cp-ecdp2022'],
  },
  {
    id: 'anaph', topic: 'anaphylaxis', who: 'Boy, 7, 24 kg', line: 'Hives and vomiting 15 minutes after a cookie at school.', hint: 'His voice sounds different, says the teacher.',
    v: { hr: 142, sbp: 92, dbp: 50, spo2: 94, rr: 32, tempC: 36.9 }, alarm: ['hr', 'rr'], crit: 1, goal: 6, goalText: 'Epinephrine in the thigh at once',
    worse: [{ at: 10, text: 'Loud wheeze and stridor now. He is scared and drooling.', v: { hr: 160, spo2: 88, rr: 42, sbp: 78, dbp: 40 } }, { at: 20, text: 'He went limp. Compressions, epinephrine, a long night in intensive care.', v: { hr: 60, sbp: 50, dbp: 25, spo2: 70, rr: 8 } }],
    acts: [
      { id: 'epi', label: 'Epinephrine 0.24 mg in the thigh', min: 1, out: 'Voice clearer within five minutes, wheeze fading, pulse 118.', kind: 'key' },
      { id: 'lie', label: 'Lay him flat, oxygen, line, fluid ready', min: 3, out: 'Done. Pressure holds.', kind: 'ok' },
      { id: 'dph', label: 'Diphenhydramine and wait', min: 1, out: 'The itch eases. Airway and pressure do not care about it.', kind: 'waste' },
      { id: 'ster', label: 'Steroid first', min: 1, out: 'It works in hours, if at all.', kind: 'waste' },
      { id: 'pens', label: 'Two auto-injectors, written plan, practice with the parents', min: 6, out: 'They can show you how it works.', kind: 'ok' },
    ],
    leave: [{ id: 'obs', label: 'Observe, then home with two devices', ok: true }, { id: 'home', label: 'Home when the hives fade' }, { id: 'icu', label: 'Intensive care for everyone' }],
    why: 'Skin plus gut plus voice change after a food: that is anaphylaxis, and epinephrine is the treatment. All else comes after it.', src: ['rs-wao', 'rs-param'],
  },
  {
    id: 'neonate', topic: 'infant-fever', who: 'Girl, 18 days old', line: 'Felt warm at home, 38.3 °C at the desk. Feeding well.', hint: 'She looks fine, and the mother is a little embarrassed for coming.',
    v: { hr: 158, sbp: 78, dbp: 44, spo2: 99, rr: 44, tempC: 38.3 }, alarm: ['temp'], crit: 2, goal: 90, goalText: 'Full set of cultures with spinal fluid, then antibiotics',
    worse: [{ at: 150, text: 'She will not feed and her skin is mottled.', v: { hr: 190, sbp: 62, dbp: 34, rr: 62 } }],
    acts: [
      { id: 'cult', label: 'Catheter urine, blood culture, markers', min: 4, back: 45, out: 'Urine clean. White cells raised.', kind: 'key' },
      { id: 'lp', label: 'Spinal tap', min: 15, back: 45, out: 'Clear fluid. 6 white cells, no germs on the stain, herpes test sent.', kind: 'key' },
      { id: 'abx', label: 'Antibiotics by vein for her age', min: 2, out: 'Running.', kind: 'key', after: 'cult', early: 'Antibiotics went in before any culture. Now nobody will know what grew.' },
      { id: 'apap', label: 'Acetaminophen, recheck the temperature', min: 1, out: '37.2 °C. That tells you nothing about her blood.', kind: 'waste' },
      { id: 'resp', label: 'Nose swab for viruses', min: 1, back: 40, out: 'Rhinovirus. At this age it changes nothing.', kind: 'waste' },
    ],
    leave: [{ id: 'ward', label: 'Admit', ok: true }, { id: 'home', label: 'Home, recheck tomorrow' }],
    why: 'From 8 to 21 days a well look does not lower the risk enough: urine, blood, spinal fluid, antibiotics and a bed for every fever.', src: ['fv-aap21', 'fv-choc'],
  },
  {
    id: 'torsion', topic: 'testicle-groin', who: 'Boy, 13', line: 'Belly pain and vomiting since this morning, four hours.', hint: 'He looks at the floor. His mother does most of the talking.',
    v: { hr: 104, sbp: 124, dbp: 74, spo2: 99, rr: 18, tempC: 36.8 }, crit: 2, goal: 45, goalText: 'Find it, and call urology without waiting for a scan',
    worse: [{ at: 120, text: 'The pain has eased. That is not good news: more than six hours have passed.', v: {} }],
    acts: [
      { id: 'exam', label: 'Ask to speak with him alone and examine all of him', min: 5, out: 'The left testicle is high, hard and tender. No cremasteric reflex.', kind: 'key' },
      { id: 'uro', label: 'Call urology: torsion, operating room now', min: 3, out: 'On the way. The room is being prepared.', kind: 'key', after: 'exam', early: 'Urology asks what you found. You have not looked.' },
      { id: 'pain', label: 'Pain relief by vein', min: 1, out: 'Better.', kind: 'ok' },
      { id: 'us', label: 'Doppler ultrasound first', min: 1, back: 60, out: 'No flow on the left. The hour went by as well.', kind: 'waste' },
      { id: 'ct', label: 'CT of the belly for appendicitis', min: 1, back: 75, out: 'Normal appendix. The scan ended above the problem.', kind: 'waste' },
    ],
    leave: [{ id: 'or', label: 'Operating room', ok: true }, { id: 'ward', label: 'Ward, surgeons in the morning' }, { id: 'home', label: 'Home with return advice' }],
    why: 'Boys say belly when they mean testicle. Six hours of pain is the window in which nearly all are saved.', src: ['gu-hours', 'gu-torsafp'],
  },
  {
    id: 'ectopic', topic: 'early-pregnancy', who: 'Woman, 26', line: 'Fainted at work. Low belly pain. "I just had my period, I think."', hint: 'She is pale at the lips and palms and asks for water.',
    v: { hr: 108, sbp: 98, dbp: 60, spo2: 99, rr: 20, tempC: 36.7 }, alarm: ['hr'], crit: 1, goal: 30, goalText: 'Pregnancy test, scan at the bedside, gynecology',
    worse: [{ at: 35, text: 'She cannot sit up. Her belly is tight and her shoulder hurts.', v: { hr: 134, sbp: 76, dbp: 44, rr: 28 } }, { at: 70, text: 'She arrested on the way to the CT scanner.', v: { hr: 150, sbp: 50, dbp: 30, spo2: 85, rr: 36 } }],
    acts: [
      { id: 'hcg', label: 'Bedside pregnancy test', min: 1, back: 4, out: 'Positive.', kind: 'key' },
      { id: 'fast', label: 'Ultrasound at the bedside', min: 4, out: 'Free fluid beside the liver. The uterus is empty.', kind: 'key' },
      { id: 'gyn', label: 'Call gynecology for the operating room', min: 3, out: 'They come now.', kind: 'key', after: 'fast', early: 'They want to know what the scan shows.' },
      { id: 'blood', label: 'Two large lines, blood, type and cross', min: 3, out: 'Blood is hanging.', kind: 'ok' },
      { id: 'quant', label: 'Wait for the exact hCG level', min: 1, back: 60, out: '1,150. Under every old cutoff, and she was bleeding all along.', kind: 'waste' },
      { id: 'ct', label: 'CT of the belly', min: 1, back: 50, out: 'Blood everywhere, as the probe would have shown.', kind: 'waste' },
    ],
    leave: [{ id: 'or', label: 'Operating room', ok: true }, { id: 'ward', label: 'Ward' }, { id: 'home', label: 'Home, repeat hCG in two days' }],
    why: 'Anyone who can be pregnant and faints gets a test and a probe first. No hCG level is low enough to rule an ectopic out.', src: ['gu-acep', 'gu-pb191'],
  },
  {
    id: 'stroke', topic: 'stroke', who: 'Man, 70, 82 kg', line: 'Sudden trouble speaking and a weak right hand at breakfast, 70 minutes ago.', hint: 'The right side of his face droops. His wife has his tablets: a water pill, no blood thinner.',
    v: { hr: 84, sbp: 168, dbp: 92, spo2: 97, rr: 16, tempC: 36.7 }, crit: 1, goal: 25, published: true, goalText: 'Glucose, then CT within 25 minutes of arrival',
    worse: [{ at: 60, text: 'The right leg is weak as well now.', v: { sbp: 176 } }, { at: 150, text: 'He is drowsy. The time for clot treatment is running out.', v: { gcs: 12 } }],
    acts: [
      { id: 'glu', label: 'Fingerstick glucose', min: 1, out: '118 mg/dL. Not a low sugar.', kind: 'key' },
      { id: 'ct', label: 'CT with CT angiogram, stroke team', min: 3, back: 15, out: 'No blood. A clot in the left middle cerebral artery.', kind: 'key' },
      { id: 'tnk', label: 'Tenecteplase 22.5 mg', min: 3, out: 'Given as one push. The thrombectomy team is told.', kind: 'ok', after: 'ct', early: 'Lysis before the CT. If this had been a bleed, it would have killed him.' },
      { id: 'bp', label: 'Lower the pressure to 120', min: 2, out: 'He speaks worse. Before lysis under 185/110 is enough.', kind: 'harm' },
      { id: 'mri', label: 'MRI instead, next free slot', min: 1, back: 120, out: 'It shows the stroke. All of it.', kind: 'waste' },
      { id: 'asa', label: 'Aspirin and wait', min: 1, out: 'Now he has aspirin and the same clot.', kind: 'waste' },
    ],
    leave: [{ id: 'cathlab', label: 'Thrombectomy, then the stroke unit', ok: true }, { id: 'ward', label: 'Ward' }, { id: 'home', label: 'Home, clinic this week' }],
    why: 'Left brain, right face and hand, lost words. Glucose, CT and the vessels in one trip.', src: ['hd-ais26', 'hd-tnk'],
  },
  {
    id: 'sepsis', topic: 'sepsis', who: 'Woman, 78', line: '"Not herself" since last night. Sent in from her care home.', hint: 'Her note says dementia. Her daughter says she did the crossword yesterday.',
    v: { hr: 112, sbp: 94, dbp: 48, spo2: 93, rr: 26, tempC: 37.4 }, alarm: ['hr', 'bp', 'rr'], crit: 1, goal: 60, published: true, goalText: 'Antibiotics within the first hour, cultures before',
    worse: [{ at: 60, text: 'Skin mottled at the knees. She answers with sounds.', v: { hr: 126, sbp: 78, dbp: 40, rr: 32 } }, { at: 130, text: 'She needs a pressor and has stopped making urine.', v: { hr: 134, sbp: 66, dbp: 34, spo2: 88 } }],
    acts: [
      { id: 'cult', label: 'Lactate, blood and urine cultures', min: 3, back: 20, out: 'Lactate 4.1 mmol/L. Urine full of white cells.', kind: 'key' },
      { id: 'abx', label: 'Broad antibiotic by vein', min: 2, out: 'Running.', kind: 'key' },
      { id: 'fluid', label: 'Fluid bolus, look again after it', min: 3, out: 'Pressure 104/56 after the first liter. Lungs clear.', kind: 'ok' },
      { id: 'ct', label: 'CT of the head first', min: 1, back: 60, out: 'Old age. No bleed. An hour gone.', kind: 'waste' },
      { id: 'hold', label: 'No fever, so repeat the vital signs in an hour', min: 1, out: 'Older people with sepsis often run no fever. The breathing rate told you.', kind: 'waste' },
    ],
    leave: [{ id: 'icu', label: 'Intensive care or step-down', ok: true }, { id: 'ward', label: 'Back to the care home with tablets' }, { id: 'home', label: 'Social admission' }],
    why: 'New confusion, fast breathing and low pressure are organ failure until shown otherwise, with or without a fever.', src: ['fv-ssc26', 'fv-seymour'],
  },
  {
    id: 'dka', topic: 'dka-hhs', who: 'Girl, 9, 30 kg', line: 'Vomiting for a day. "Stomach bug, her brother had it."', hint: 'She breathes deep and fast, and asks for water between breaths. She has wet the bed this week.',
    v: { hr: 134, sbp: 100, dbp: 62, spo2: 99, rr: 36, tempC: 36.8 }, alarm: ['hr', 'rr'], crit: 1, goal: 45, goalText: 'Glucose and ketones, then slow fluid, then insulin',
    worse: [{ at: 90, text: 'She is hard to wake.', v: { hr: 146, rr: 44, gcs: 13 } }],
    acts: [
      { id: 'glu', label: 'Fingerstick glucose and ketones', min: 1, out: 'Glucose 486 mg/dL, ketones 5.8 mmol/L.', kind: 'key' },
      { id: 'gas', label: 'Venous gas and electrolytes', min: 1, back: 10, out: 'pH 7.11, bicarbonate 7, potassium 4.6.', kind: 'key' },
      { id: 'fluid', label: 'Saline 10 mL/kg over 30 minutes, then the plan', min: 3, out: 'Pulse 118. Neuro checks every hour are set.', kind: 'key' },
      { id: 'ins', label: 'Insulin infusion an hour after the fluid began', min: 2, out: 'Set to start on the clock. No bolus.', kind: 'ok', after: 'gas', early: 'Insulin before you know the potassium. That can stop a heart.' },
      { id: 'insb', label: 'Insulin push now', min: 1, out: 'Glucose drops, potassium drops, and she has a headache.', kind: 'harm' },
      { id: 'ond', label: 'Ondansetron and a sip of juice', min: 1, out: 'She keeps the juice down. The sugar is 540 now.', kind: 'waste' },
    ],
    leave: [{ id: 'icu', label: 'Pediatric intensive care', ok: true }, { id: 'ward', label: 'Short stay for rehydration' }, { id: 'home', label: 'Home with a stomach bug' }],
    why: 'Vomiting without diarrhea plus deep breathing: check the sugar. One drop of blood takes one minute.', src: ['mt-ispad', 'mt-cps'],
  },
  {
    id: 'epidural', topic: 'head-injury', who: 'Man, 19', line: 'Hit above the ear by a softball two hours ago. Knocked out briefly, now talking.', hint: '"I am fine. Headache, that is all." He has vomited twice.',
    v: { hr: 68, sbp: 138, dbp: 78, spo2: 99, rr: 16, tempC: 36.8, gcs: 15 }, crit: 2, goal: 60, goalText: 'CT within the hour, neurosurgery at once',
    worse: [{ at: 70, text: 'He does not wake for the nurse. The right pupil is wide.', v: { hr: 48, sbp: 184, dbp: 96, rr: 10, gcs: 7 } }],
    acts: [
      { id: 'ct', label: 'CT of the head', min: 2, back: 20, out: 'A lens of blood under the right temple. The midline has begun to move.', kind: 'key' },
      { id: 'nsx', label: 'Call neurosurgery', min: 3, out: 'Operating room in 20 minutes.', kind: 'key', after: 'ct', early: 'They ask for the scan.' },
      { id: 'check', label: 'Neuro checks every 15 minutes, head up', min: 2, out: 'Set. The nurse has your number.', kind: 'ok' },
      { id: 'advice', label: 'Concussion leaflet', min: 3, out: 'A good leaflet, for another patient.', kind: 'waste' },
      { id: 'film', label: 'Skull film', min: 1, back: 25, out: 'A thin line in the temporal bone. It still does not show the blood.', kind: 'waste' },
    ],
    leave: [{ id: 'or', label: 'Operating room', ok: true }, { id: 'ward', label: 'Overnight observation' }, { id: 'home', label: 'Home with a friend' }],
    why: 'A blow to the temple, a blackout, repeated vomiting: the clear hours in between are part of the disease.', src: ['tm-acstbi', 'tm-btf'],
  },
  {
    id: 'kidhead', topic: 'head-injury', who: 'Boy, 4', line: 'Fell off the couch, cried at once. Bump on the forehead.', hint: 'He is busy taking the bed apart.',
    v: { hr: 100, sbp: 98, dbp: 60, spo2: 100, rr: 22, tempC: 36.7, gcs: 15 }, crit: 3, goal: 240, goalText: 'Home without a scan',
    worse: [],
    acts: [
      { id: 'rule', label: 'Exam and the PECARN questions', min: 4, out: 'Normal behavior, no fracture signs, no vomiting, no blackout, a low fall. None present: no CT.', kind: 'key' },
      { id: 'talk', label: 'Show the parents what to watch for', min: 3, out: 'They repeat it back.', kind: 'ok' },
      { id: 'ct', label: 'CT, to be safe', min: 2, back: 40, out: 'Normal, as expected. Radiation for nothing.', kind: 'harm' },
    ],
    leave: [{ id: 'home', label: 'Home with advice', ok: true }, { id: 'ward', label: 'Admit overnight' }],
    why: 'With none of the PECARN findings, the chance of an important injury is far below the harm of a scan.', src: ['tm-pechead', 'tm-pecval'],
  },
  {
    id: 'cauda', topic: 'back-pain', who: 'Woman, 44', line: 'Back pain for two weeks, worse today. Here last Tuesday for the same.', hint: 'She says sitting on the toilet feels "like someone else is sitting there."',
    v: { hr: 88, sbp: 132, dbp: 80, spo2: 98, rr: 16, tempC: 36.8 }, crit: 2, goal: 90, goalText: 'Bladder scan, saddle exam, MRI and the spine surgeon today',
    worse: [{ at: 180, text: 'She has wet herself without feeling it.', v: {} }],
    acts: [
      { id: 'exam', label: 'Power, reflexes and saddle sensation', min: 5, out: 'Numb between the legs. Ankle jerks gone on both sides.', kind: 'key' },
      { id: 'pvr', label: 'Bladder scan after she empties', min: 2, out: '420 mL left behind.', kind: 'key' },
      { id: 'mri', label: 'MRI of the lower spine now, spine surgeon', min: 4, back: 60, out: 'A large disc fills the canal at L4/5.', kind: 'key' },
      { id: 'film', label: 'Plain film of the back', min: 1, back: 25, out: 'Mild wear. It cannot show nerves.', kind: 'waste' },
      { id: 'pills', label: 'Stronger tablets', min: 1, out: 'Less pain. Same bladder.', kind: 'waste' },
    ],
    leave: [{ id: 'or', label: 'Spine surgery', ok: true }, { id: 'home', label: 'Home, clinic MRI' }, { id: 'ward', label: 'Ward for pain control' }],
    why: 'A second visit, a numb seat and a bladder that does not empty. The back pain is the least of it.', src: ['nw-acr'],
  },
  {
    id: 'aaa', topic: 'bowel-vessels', who: 'Man, 74', line: '"Kidney stone." Left flank pain for two hours, first one in his life.', hint: 'Smoker. He nearly fainted in the car.',
    v: { hr: 98, sbp: 106, dbp: 64, spo2: 97, rr: 20, tempC: 36.5 }, crit: 1, goal: 20, goalText: 'Probe on the aorta before the label sticks',
    worse: [{ at: 40, text: 'He is white and sweating. The belly is tense.', v: { hr: 124, sbp: 74, dbp: 42 } }, { at: 75, text: 'No pulse. He did not come back.', v: { hr: 0, sbp: 0, dbp: 0, spo2: 0, rr: 0 } }],
    acts: [
      { id: 'us', label: 'Bedside ultrasound of the aorta', min: 3, out: '7.4 cm wide, outer wall to outer wall.', kind: 'key' },
      { id: 'vasc', label: 'Call the vascular team', min: 3, out: 'Straight to the operating room.', kind: 'key', after: 'us', early: 'They ask how wide it is.' },
      { id: 'blood', label: 'Two lines, blood ready, no chasing a normal pressure', min: 3, out: 'He talks to you at 92 systolic. That is enough.', kind: 'ok' },
      { id: 'ua', label: 'Urine dipstick, then wait', min: 1, back: 20, out: 'A trace of blood. It fits a stone, and it fits this too.', kind: 'waste' },
      { id: 'fluid', label: 'Three liters of saline, fast', min: 2, out: 'Pressure 150, then the clot lets go.', kind: 'harm' },
    ],
    leave: [{ id: 'or', label: 'Operating room', ok: true }, { id: 'home', label: 'Home with a strainer' }, { id: 'ward', label: 'Urology ward' }],
    why: 'A first "stone" after 60 is an aneurysm until the probe says no.', src: ['ab-svs', 'ab-rubano'],
  },
  {
    id: 'croup', topic: 'child-breathing', who: 'Boy, 2, 12 kg', line: 'Barking cough since midnight.', hint: 'You hear him breathe in from the desk, while he sleeps on his father’s shoulder.',
    v: { hr: 138, sbp: 94, dbp: 56, spo2: 95, rr: 38, tempC: 38.1 }, alarm: ['rr'], crit: 1, goal: 30, goalText: 'Steroid, epinephrine mist, and a calm lap',
    worse: [{ at: 60, text: 'He is tired. The noise is softer, and the pulling is not.', v: { hr: 164, spo2: 88, rr: 48 } }],
    acts: [
      { id: 'dex', label: 'Dexamethasone 0.6 mg/kg by mouth', min: 1, out: '7.2 mg, swallowed.', kind: 'key' },
      { id: 'neb', label: 'Nebulized epinephrine, on the lap', min: 3, out: 'Stridor only when he cries now. Clock started: watch 2 to 4 hours.', kind: 'key' },
      { id: 'film', label: 'Neck film', min: 1, back: 25, out: 'A steeple. You knew that from the door, and he cried through it.', kind: 'waste' },
      { id: 'iv', label: 'IV line and blood tests', min: 6, out: 'He screams. The stridor doubles.', kind: 'harm' },
      { id: 'mist', label: 'Steam in the bathroom', min: 1, out: 'Pleasant. Not a treatment.', kind: 'waste' },
    ],
    leave: [{ id: 'obs', label: 'Watch, home if quiet at rest', ok: true }, { id: 'home', label: 'Home right after the mist' }, { id: 'icu', label: 'Intensive care now' }],
    why: 'Stridor at rest is the line between a dose and a dose plus the mist. The mist wears off by 2 hours.', src: ['pd-croup-cps', 'pd-croup-aafp'],
  },
  {
    id: 'asthma', topic: 'asthma-copd', who: 'Girl, 11, 38 kg', line: 'Asthma. Out of her inhaler since the weekend.', hint: 'Two words, a breath, two words.',
    v: { hr: 136, sbp: 112, dbp: 66, spo2: 90, rr: 38, tempC: 36.8 }, alarm: ['hr', 'spo2', 'rr'], crit: 1, goal: 20, goalText: 'Three back-to-back treatments and a steroid within the first hour',
    worse: [{ at: 40, text: 'The wheeze is gone. So is the air. She is sleepy.', v: { hr: 152, spo2: 84, rr: 18 } }, { at: 70, text: 'She stopped breathing. A tube, a ventilator, ten days in hospital.', v: { hr: 70, spo2: 65, rr: 4, sbp: 80, dbp: 40 } }],
    acts: [
      { id: 'neb', label: 'Albuterol with ipratropium, three in a row, oxygen', min: 3, out: 'Air entry better at both bases. 94% on oxygen.', kind: 'key' },
      { id: 'ster', label: 'Steroid by mouth', min: 1, out: 'Down. It will work in hours, which is why it goes in now.', kind: 'key' },
      { id: 'mg', label: 'Magnesium by vein if still severe', min: 3, out: 'She speaks in phrases.', kind: 'ok' },
      { id: 'film', label: 'Chest film before treatment', min: 1, back: 30, out: 'Big lungs. Thirty minutes older.', kind: 'waste' },
      { id: 'abx', label: 'Antibiotics', min: 1, out: 'No fever, no infection, no use.', kind: 'waste' },
    ],
    leave: [{ id: 'ward', label: 'Admit if not clearly better after the first hours', ok: true }, { id: 'home', label: 'Home with albuterol alone' }],
    why: 'A quiet chest and a drowsy child are the last warning. And nobody leaves on albuterol alone.', src: ['sb-gina', 'sb-cps'],
  },
  {
    id: 'glaucoma', topic: 'red-eye', who: 'Woman, 66', line: 'Worst headache in years, vomiting since the movie ended.', hint: 'She sees rings around the lights and keeps one eye shut.',
    v: { hr: 92, sbp: 158, dbp: 88, spo2: 98, rr: 18, tempC: 36.6 }, crit: 2, goal: 75, goalText: 'Measure the eye pressure, start the drops, call the eye doctor',
    worse: [{ at: 180, text: 'She cannot count your fingers with that eye.', v: {} }],
    acts: [
      { id: 'eye', label: 'Look at the eye, acuity and pressure', min: 5, out: 'Hazy cornea, fixed mid-wide pupil, pressure 58 mmHg.', kind: 'key' },
      { id: 'drops', label: 'Pressure-lowering drops and acetazolamide, eye doctor', min: 4, out: 'Pressure 34 mmHg after an hour. Laser tonight.', kind: 'key', after: 'eye', early: 'Drops for an eye you have not measured.' },
      { id: 'mig', label: 'Migraine cocktail', min: 2, out: 'She sleeps. The eye does not.', kind: 'waste' },
      { id: 'ct', label: 'CT of the head', min: 1, back: 45, out: 'Normal brain.', kind: 'waste' },
    ],
    leave: [{ id: 'eye', label: 'Eye doctor now', ok: true }, { id: 'home', label: 'Home, headache clinic' }, { id: 'ward', label: 'Ward for vomiting' }],
    why: 'Headache with vomiting and one red eye: put a number on the eye before you scan the head.', src: ['ey-ppp', 'ey-msdangle'],
  },
  {
    id: 'mening', topic: 'meningitis', who: 'Man, 20', line: 'Fever and headache since last night. Roommate drove him in.', hint: 'He keeps his eyes shut and answers slowly. Three dark spots on one shin.',
    v: { hr: 122, sbp: 98, dbp: 54, spo2: 97, rr: 24, tempC: 39.4 }, alarm: ['hr', 'temp'], crit: 1, goal: 60, published: true, goalText: 'Antibiotics within an hour of arrival',
    worse: [{ at: 60, text: 'Purple patches on both legs now.', v: { hr: 142, sbp: 72, dbp: 38, rr: 32, gcs: 12 } }, { at: 110, text: 'He died in intensive care the next morning.', v: { hr: 150, sbp: 48, dbp: 24, spo2: 84 } }],
    acts: [
      { id: 'mask', label: 'Mask and single room', min: 1, out: 'Done. The roommate goes on the contact list.', kind: 'ok' },
      { id: 'cult', label: 'Blood cultures', min: 2, back: 5, out: 'Drawn. Gram-negative pairs by evening.', kind: 'key' },
      { id: 'abx', label: 'Dexamethasone and antibiotics now', min: 2, out: 'In, 40 minutes ahead of the scan.', kind: 'key' },
      { id: 'lp', label: 'Spinal tap when he is stable', min: 15, back: 40, out: 'Cloudy.', kind: 'ok' },
      { id: 'ctfirst', label: 'CT, then tap, then treat', min: 2, back: 70, out: 'The scan is normal. It usually is.', kind: 'waste' },
      { id: 'flu', label: 'Flu swab, fluids, wait', min: 2, back: 40, out: 'Negative.', kind: 'waste' },
    ],
    leave: [{ id: 'icu', label: 'Intensive care', ok: true }, { id: 'ward', label: 'Ward' }, { id: 'home', label: 'Student health tomorrow' }],
    why: 'Spots that do not fade, fever and a slow mind. If the tap has to wait, the drugs do not.', src: ['fv-ng240', 'fv-escmid'],
  },
  {
    id: 'intuss', topic: 'child-vomiting', who: 'Boy, 8 months, 9 kg', line: 'Vomiting since noon. Sleepy.', hint: 'Every quarter hour he draws up his legs and screams, then he goes quiet and pale.',
    v: { hr: 152, sbp: 88, dbp: 50, spo2: 98, rr: 34, tempC: 37.2 }, crit: 2, goal: 60, goalText: 'Ultrasound, then the air enema with a surgeon near',
    worse: [{ at: 150, text: 'Green vomit and a stool like red jelly. The belly is hard.', v: { hr: 182, sbp: 72, dbp: 38 } }],
    acts: [
      { id: 'us', label: 'Ultrasound of the belly', min: 2, back: 25, out: 'A target, 3 cm wide, in the right upper belly.', kind: 'key' },
      { id: 'enema', label: 'Radiology and surgery for an enema', min: 3, out: 'Reduced on the second try.', kind: 'key', after: 'us', early: 'Radiology asks for the ultrasound first.' },
      { id: 'iv', label: 'Line, glucose, fluid 10 to 20 mL/kg', min: 4, out: 'Glucose 71 mg/dL. Pinker after the bolus.', kind: 'ok' },
      { id: 'film', label: 'Plain film only', min: 1, back: 25, out: 'Not much gas on the right. It can look normal.', kind: 'waste' },
      { id: 'ond', label: 'Ondansetron and an oral trial', min: 1, out: 'He is too sleepy to drink. That is the clue, not a nuisance.', kind: 'waste' },
    ],
    leave: [{ id: 'obs', label: 'Enema, then watch', ok: true }, { id: 'home', label: 'Home with a stomach bug' }],
    why: 'Pain in waves with a pale, sleepy baby in between. Red jelly is late and often never comes.', src: ['pd-intuss-rch', 'pd-intuss-review'],
  },
  {
    id: 'hyperk', topic: 'potassium', who: 'Man, 63', line: 'Weak legs. Missed two dialysis sessions because of the storm.', hint: 'He walked in holding the wall.',
    v: { hr: 46, sbp: 142, dbp: 78, spo2: 96, rr: 20, tempC: 36.4 }, alarm: ['hr'], crit: 1, goal: 15, goalText: 'ECG, then calcium before the lab calls',
    worse: [{ at: 35, text: 'The complexes are wide and strange. He feels faint.', v: { hr: 34, sbp: 88, dbp: 50 } }, { at: 60, text: 'Arrest. Calcium brought him back.', v: { hr: 0, sbp: 0, dbp: 0, spo2: 70, rr: 0 } }],
    acts: [
      { id: 'ecg', label: '12-lead ECG', min: 2, out: 'No P waves, wide QRS, tall narrow T waves.', kind: 'key' },
      { id: 'ca', label: 'Calcium by vein', min: 2, out: 'The QRS narrows while you watch.', kind: 'key' },
      { id: 'shift', label: 'Insulin with glucose, albuterol', min: 3, out: 'Given. Glucose checks set.', kind: 'ok' },
      { id: 'hd', label: 'Call for dialysis', min: 2, out: 'Machine in an hour.', kind: 'ok' },
      { id: 'lab', label: 'Send potassium and wait for the number', min: 1, back: 45, out: '8.1 mEq/L. The ECG said so 45 minutes earlier.', kind: 'waste' },
    ],
    leave: [{ id: 'icu', label: 'Dialysis and a monitored bed', ok: true }, { id: 'home', label: 'Dialysis clinic tomorrow' }, { id: 'ward', label: 'Ward' }],
    why: 'Missed dialysis, weakness, slow pulse: the ECG decides, not the lab.', src: ['mt-ukka', 'mt-afp23k'],
  },
  {
    id: 'ankle', topic: 'leg-injuries', who: 'Woman, 24', line: 'Rolled her ankle on the stairs.', hint: 'She limped in on her own.',
    v: { hr: 76, sbp: 118, dbp: 72, spo2: 99, rr: 14, tempC: 36.6 }, crit: 3, goal: 240, goalText: 'Ottawa rule, no film',
    worse: [],
    acts: [
      { id: 'rule', label: 'Press the four Ottawa points and watch four steps', min: 3, out: 'No bone tenderness, and she takes four steps. No film needed.', kind: 'key' },
      { id: 'wrap', label: 'Brace, ice, early movement', min: 2, out: 'She leaves walking.', kind: 'ok' },
      { id: 'film', label: 'Ankle film', min: 1, back: 40, out: 'Normal. She held a bed for an hour.', kind: 'waste' },
    ],
    leave: [{ id: 'home', label: 'Home', ok: true }, { id: 'ortho', label: 'Orthopedics tonight' }],
    why: 'A rule that takes three minutes frees a room for an hour.', src: ['bo-oarcrit', 'bo-oar'],
  },
  {
    id: 'throat', topic: 'throat-neck', who: 'Girl, 16', line: 'Sore throat, runny nose and cough for three days.', hint: 'Her mother wants antibiotics before the dance on Saturday.',
    v: { hr: 82, sbp: 112, dbp: 68, spo2: 99, rr: 16, tempC: 37.3 }, crit: 3, goal: 240, goalText: 'Look, reassure, no test',
    worse: [],
    acts: [
      { id: 'look', label: 'Look, feel the neck, count the score', min: 3, out: 'Cough, no fever, no pus, no nodes. Score 0: no swab.', kind: 'key' },
      { id: 'plan', label: 'Ibuprofen, honey, what to come back for', min: 2, out: 'The mother nods. The dance is safe.', kind: 'ok' },
      { id: 'abx', label: 'Amoxicillin to be kind', min: 1, out: 'A virus, a rash and a false allergy label on Monday.', kind: 'harm' },
      { id: 'swab', label: 'Strep swab', min: 1, back: 15, out: 'Positive. With this score about one in ten is, and it may be only a carrier. Now what?', kind: 'waste' },
    ],
    leave: [{ id: 'home', label: 'Home', ok: true }, { id: 'ward', label: 'ENT tonight' }],
    why: 'Cough and a runny nose are the test. She can wait, and you can say so kindly in one minute.', src: ['en-idsa25', 'en-cdc-gas'],
  },
  {
    id: 'stone', topic: 'kidney-stone', who: 'Man, 35', line: 'Right flank pain in waves, third stone in five years.', hint: 'He cannot sit still.',
    v: { hr: 96, sbp: 146, dbp: 86, spo2: 99, rr: 20, tempC: 36.7 }, crit: 3, goal: 90, goalText: 'Pain relief early, no fever, no CT needed',
    worse: [],
    acts: [
      { id: 'nsaid', label: 'Ketorolac by vein', min: 1, out: 'From 9 out of 10 to 3 in twenty minutes.', kind: 'key' },
      { id: 'ua', label: 'Urine, temperature, bedside ultrasound of the kidney', min: 5, out: 'Blood, no white cells, no fever. The kidney is a little full.', kind: 'key' },
      { id: 'ct', label: 'CT of the kidneys', min: 1, back: 60, out: 'A 4 mm stone low in the ureter. It will pass. So would the wait.', kind: 'waste' },
      { id: 'plan', label: 'Strainer, NSAID, come back for fever', min: 3, out: 'He knows the drill.', kind: 'ok' },
    ],
    leave: [{ id: 'home', label: 'Home, urology visit', ok: true }, { id: 'or', label: 'Urologist tonight' }],
    why: 'A young man with a known stone and no fever needs relief and a dipstick. Fever would change everything.', src: ['gu-stone', 'gu-imaging', 'gu-usct'],
  },
  {
    id: 'chin', topic: 'wound-repair', who: 'Girl, 6', line: 'Split her chin at the pool two hours ago.', hint: 'She does not want a needle. She has said so eleven times.',
    v: { hr: 98, sbp: 102, dbp: 62, spo2: 100, rr: 20, tempC: 36.7 }, crit: 3, goal: 200, goalText: 'Clean it, close it, no needle',
    worse: [],
    acts: [
      { id: 'jaw', label: 'Check teeth, bite and jaw joints', min: 2, out: 'Bite even, mouth opens wide.', kind: 'ok' },
      { id: 'wash', label: 'Tap water rinse', min: 2, out: 'Clean, straight, 2 cm, no pull.', kind: 'key' },
      { id: 'glue', label: 'Skin glue', min: 4, out: 'Closed. She is a little disappointed it is not pink.', kind: 'key', after: 'wash', early: 'You glued the pool in.' },
      { id: 'abx', label: 'Antibiotics', min: 1, out: 'A clean face does not need them.', kind: 'waste' },
      { id: 'film', label: 'Film of the jaw', min: 1, back: 40, out: 'Normal, like the exam.', kind: 'waste' },
    ],
    leave: [{ id: 'home', label: 'Home', ok: true }, { id: 'plastics', label: 'Plastic surgeon tonight' }],
    why: 'She can wait an hour in a chair with a popsicle. The man in bed 2 cannot.', src: ['wd-glue', 'wd-lac'],
  },
];
