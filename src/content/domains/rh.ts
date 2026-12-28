import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Rhythm: too fast, too slow, and fainting.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `rh-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `rh-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `rh-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
const data = (rows: D[]) => rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) }));

const AHA = 'https://cpr.heart.org/-/media/CPR-Files/CPR-Guidelines-Files';
const sources: Source[] = [
  S('als25', 'American Heart Association. Part 9: adult advanced life support, 2025 guidelines', 2025, 'https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-advanced-life-support'),
  S('brady25', 'American Heart Association. Adult bradycardia algorithm, 2025', 2025, `${AHA}/2025-Algorithms/Algorithm-ACLS-Bradycardia-250514.pdf?sc_lang=en`),
  S('pbrady25', 'American Heart Association. Pediatric bradycardia with a pulse algorithm, 2025', 2025, `${AHA}/2025-Accessible/Algorithm-PALS-Bradycardia-LngDscrp-250729-Ed.pdf`),
  S('torsades', 'Drew BJ and others. Prevention of torsade de pointes in hospital settings. Circulation 2010', 2010, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3056123/'),
  S('brady18', 'ACC. Guidelines made simple: 2018 ACC/AHA/HRS bradycardia and conduction delay', 2018, 'https://www.acc.org/-/media/Non-Clinical/Files-PDFs-Excel-MS-Word-etc/Guidelines/2018/Guidelines_Made_Simple_2018_Bradycardia.pdf', 'official ACC summary'),
  S('msdblock', 'MSD Manual Professional. Atrioventricular block', 2026, 'https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrioventricular-block'),
  S('lyme', 'CDC. Clinical care of Lyme carditis', 2026, 'https://cdc.gov/lyme/hcp/clinical-care/lyme-carditis.html'),
  S('silc', 'Besant G and others. Suspicious index in Lyme carditis (SILC). Clin Cardiol 2018', 2018, 'https://doi.org/10.1002/clc.23102', 'abstract only'),
  S('ukka', 'UK Kidney Association. Management of hyperkalaemia in adults, July 2026', 2026, 'https://www.ukkidney.org/sites/default/files/documents/FINAL%20VERSION%20-%20UKKA%20CLINICAL%20PRACTICE%20GUIDELINE%20-%20MANAGEMENT%20OF%20HYPERKALAEMIA%20IN%20ADULTS%20-%20UPDATED%20JULY%202026_0.pdf'),
  S('childk', 'Scottish Paediatric Renal and Urology Network. Hyperkalaemia guideline', 2025, 'https://www.nn.nhs.scot/sprun/wp-content/uploads/sites/19/2025/09/NSD610-026.02-SPRUN-Hyperkalaemia-Guideline-V1.pdf'),
  S('tcp', 'San Francisco EMS Agency. Transcutaneous pacing protocol, August 2026', 2026, 'https://media.api.sf.gov/documents/EMSA-Transcutaneous-Pacing-EMSAC-August-2026.pdf', 'regional EMS protocol'),
  S('sync17', 'Shen WK and others. ACC/AHA/HRS guideline for syncope 2017', 2017, 'https://hrsonline.org/documents/2017-acc-aha-hrs-syncope-guidelinepdf/download', 'sections 1 to 4 read'),
  S('sync17ex', 'Shen WK and others. ACC/AHA/HRS guideline for syncope 2017: executive summary', 2017, 'https://hrsonline.org/documents/2017-acc-aha-hrs-syncope-guideline-executive-summarypdf-0/download'),
  S('sync18', 'Brignole M and others. ESC guidelines for syncope 2018', 2018, 'https://boris.unibe.ch/125913/1/ehy037.pdf', 'author repository copy, read in part'),
  S('sync18prac', 'Brignole M and others. Practical instructions for the 2018 ESC syncope guidelines', 2018, 'https://flore.unifi.it/bitstream/2158/1146557/1/Practical%20instructions%20ESC%20guidelines%20on%20syncope.pdf', 'author repository copy, read in part'),
  S('esctable', 'ESC 2018 high-risk and low-risk syncope features, table 1 of an open syncope unit study', 2025, 'https://www.explorationpub.com/Journals/Tables/1012114/t1', 'secondary table adapted from the guideline'),
  S('acep', 'ACEP clinical policy: adult ED patients with syncope. Ann Emerg Med 2007', 2007, 'https://www.mayo.edu/research/documents/clin-pol-crit-issuespdf/DOC-10026672'),
  S('csrs', 'Thiruganasambandamoorthy V and others. Development of the Canadian Syncope Risk Score. CMAJ 2016', 2016, 'https://doi.org/10.1503/cmaj.151469'),
  S('csrsval', 'Thiruganasambandamoorthy V and others. Validation of the Canadian Syncope Risk Score. JAMA Intern Med 2020', 2020, 'https://doi.org/10.1001/jamainternmed.2020.0288', 'abstract only'),
  S('csrspts', 'American Family Physician. Canadian Syncope Risk Score: points and risk table', 2021, 'https://www.aafp.org/pubs/afp/issues/2021/0315/p375.html'),
  S('monitor', 'Thiruganasambandamoorthy V and others. Duration of ECG monitoring of ED patients with syncope. Circulation 2019', 2019, 'https://doi.org/10.1161/CIRCULATIONAHA.118.036088', 'abstract only'),
  S('sfsr', 'Quinn JV and others. Derivation of the San Francisco Syncope Rule. Ann Emerg Med 2004', 2004, 'https://doi.org/10.1016/s0196-0644(03)00823-0', 'abstract only'),
  S('seed', 'Reed MJ and others. Syncope in European EDs (SEED). Eur J Emerg Med 2024', 2024, 'https://doi.org/10.1097/MEJ.0000000000001101', 'abstract only'),
  S('presync', 'Mirfazaelian H and others. Serious outcomes in ED patients with presyncope. Acad Emerg Med 2026', 2026, 'https://doi.org/10.1111/acem.14943', 'abstract only'),
  S('sheldon', 'Sheldon R and others. Historical criteria that distinguish syncope from seizures. J Am Coll Cardiol 2002', 2002, 'https://doi.org/10.1016/s0735-1097(02)01940-x', 'abstract only'),
  S('sheldonpts', 'Point table of the Sheldon score, table 3 of an open review (PMC4931808)', 2016, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4931808/table/T3'),
  S('brugada', 'Antzelevitch C and others. J-wave syndromes expert consensus. Heart Rhythm 2016', 2016, 'https://doi.org/10.1016/j.hrthm.2016.05.024'),
  S('arvc', 'Marcus FI and others. Diagnosis of arrhythmogenic right ventricular cardiomyopathy: revised criteria. Circulation 2010', 2010, 'https://doi.org/10.1161/CIRCULATIONAHA.108.840827'),
  S('qt', 'Rautaharju PM and others. AHA/ACCF/HRS ECG recommendations, part IV: ST, T, U and QT. Circulation 2009', 2009, 'https://doi.org/10.1161/CIRCULATIONAHA.108.191096'),
  S('childsync', 'Pediatric syncope in the emergency department: a risk-stratified pathway (PMC13077949)', 2026, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13077949/'),
  S('qldsync', 'Children’s Health Queensland. Syncope and collapse in children: guideline', 2024, 'https://www.childrens.health.qld.gov.au/__data/assets/pdf_file/0012/180210/gdl-00772.pdf', 'hospital guideline'),
  S('childreview', 'Relias Media. Evaluation of syncope in the pediatric emergency department', 2023, 'https://www.clinician.com/articles/evaluation-of-syncope-in-the-pediatric-emergency-department', 'review article; year not shown on the page we read'),
  S('iron', 'Zehetner AA and others. Iron for breath-holding attacks in children. Cochrane 2010', 2010, 'https://doi.org/10.1002/14651858.CD008132.pub2', 'abstract only'),
  S('pregsync', 'Chatur S and others. Incidence of syncope during pregnancy. J Am Heart Assoc 2019', 2019, 'https://doaj.org/article/067af390514e46cf9ef7c52950f6cdb0', 'abstract only'),
];

/* ───────────── slow-rhythms ───────────── */
const slow: Topic = {
  id: 'slow-rhythms', name: 'Too slow', short: 'Too slow', pillar: 'chest', hue: 45, icon: 'Timer',
  oneLiner: 'Name the block, find the cause, and know which patients will not wait for the cardiologist.',
  bigIdeas: [
    'A slow pulse matters when the brain, heart or kidneys go short. An athlete asleep at 38 needs nothing.',
    'In a child slow means short of breath until proven otherwise. Open the airway and ventilate before any drug.',
    'Where the block sits decides the danger. In the AV node the backup is narrow and fairly steady; below it, wide, slow and unreliable.',
    'Think of what you can undo: potassium, drugs, ischemia, cold, low oxygen, Lyme disease.',
    'A pacing spike is not a heartbeat. Feel a pulse for every wide beat.',
  ],
  tools: ['block-lab', 'slow-causes', 'pace-capture'],
  facts: [
    F('The words', '- Bradycardia: under 50/min in an adult in the guideline; what is slow in a child depends on age ([[vital-signs]]).\n- PR interval: start of P to start of QRS, up to 200 ms in an adult.\n- AV block: atrial beats that reach the ventricles late or not at all.\n- Escape rhythm: a lower backup focus that takes over.\n- Sinus pause: over 3 s without atrial activity.\n- Capture: a pacing impulse that makes the ventricle fire (electrical) and pump (mechanical).\n- Sinus node disease: a tired sinus node with pauses, slow rates, or slow and fast by turns.', ['brady18', 'brady25', 'tcp']),
    F('The blocks', '- First degree: PR over 200 ms, every P conducts.\n- Mobitz I (Wenckebach): PR grows until a P is dropped. Nearly always in the node.\n- Mobitz II: PR stays the same and a P is suddenly dropped. Always below the node.\n- 2:1: every second P is dropped. One strip cannot tell you the level.\n- High grade: two or more P waves in a row blocked, with some still conducting.\n- Third degree: P waves and QRS complexes each keep their own time.', ['brady18', 'msdblock']),
    F('Read the escape', 'Narrow at 35 to 50/min: the backup sits in the junction. Wide at 20 to 40/min: it sits in the ventricles and can stop without warning. A new wide escape goes to a monitored bed with pacing pads on, even if the patient chats with you.', ['msdblock', 'brady18']),
    F('Is the slow rate the problem?', 'Look for low blood pressure, new confusion, shock, ischemic chest pain and acute heart failure. If none is present, monitor, get a 12-lead ECG and look for the cause. If one is present, support oxygen and breathing, get a line, and treat while you search.', ['brady25', 'als25']),
    F('Adult drugs', '- Atropine 1 mg IV, repeat every 3 to 5 min, total 3 mg.\n- Dopamine 5 to 20 mcg/kg/min, or epinephrine 2 to 10 mcg/min, when atropine fails.\n- Pads and pacing through the skin while a transvenous wire is set up.\nIn an unstable high-grade block without a line, pace at once.', ['brady25', 'als25'], { updated: 'Updated 2025' }),
    F('Where atropine fails', 'Atropine lifts the vagal brake on the sinus and AV nodes. It helps in sinus bradycardia and block inside the node. It often does nothing for Mobitz II or a wide escape, because the trouble sits lower. Do not lose time on a second and third dose there. A transplanted heart has no vagal nerve supply: the guideline says not to use it.', ['brady18', 'als25']),
    F('Pacing through the skin', '- Pads front and back, or front and side. Pain relief: see Sedation.\n- Rate 60 to 80/min in an adult, about 100/min in a child.\n- Raise the current by 10 mA at a time if awake, 20 mA if unconscious, until each spike has a wide QRS and a T wave. Most need 50 to 100 mA.\n- Feel the femoral pulse with each beat. Jerking muscle fakes a carotid pulse.\n- Then add 5 to 10 mA.\n- Nothing at 120 mA: move the pads, and treat acidosis, potassium and low oxygen.', ['tcp']),
    F('Children: breathing first', 'Most slow hearts in children come from low oxygen.\n- Open the airway, give oxygen, ventilate.\n- Still under 60/min with poor perfusion: start chest compressions.\n- Epinephrine 0.01 mg/kg IV or IO (max 1 mg), every 3 to 5 min.\n- Atropine 0.02 mg/kg (min 0.1 mg, max 0.5 mg), once more if needed, for vagal tone or a primary block.\n- Pacing for complete block or sinus node disease that does not answer.', ['pbrady25']),
    F('Complete block in a baby', 'Mothers with anti-Ro (SSA) or anti-La (SSB) antibodies, often without symptoms, can have a baby whose AV node is scarred before birth. After heart surgery it is another cause. The P waves are normal and fast, the QRS slow and unrelated. Call pediatric cardiology early: atropine rarely helps.', ['msdblock', 'pbrady25']),
    F('Slow, wide and weak: think potassium', 'Kidney disease, a slow rhythm without P waves and a wide QRS mean high potassium until the lab says no. Give calcium before the result when the ECG shows it.\n- Adult: 30 mL of 10% calcium gluconate over 10 min, or 10 mL of 10% calcium chloride over 5 min through a good line.\n- Child: 10% calcium gluconate 0.5 mL/kg (max 30 mL) over 5 to 10 min.\nThe July 2026 UK update lowered the strength of this advice to a suggestion, since trials are missing. Next steps: [[potassium]].', ['ukka', 'childk'], { updated: 'Updated 2026' }),
    F('Drugs that slow the heart', 'Beta-blockers, diltiazem, verapamil, digoxin, amiodarone and other rhythm drugs, clonidine, lithium, ivabradine. Ask about a new drug, a changed dose, failing kidneys, and children or older people with someone else’s tablets. Low glucose hints at a beta-blocker, high glucose at a calcium channel blocker. Antidotes and doses: [[poisoning]].', ['brady18', 'msdblock']),
    F('Lyme carditis', 'Think of it in a person under 50 with a new block and time outdoors in a Lyme area. It makes up about 1% of reported Lyme cases. Admit if there are symptoms with a PR of 300 ms or more, or any second or third degree block: ceftriaxone 2 g IV daily (child 50 to 75 mg/kg, max 2 g). Most recover in 1 to 6 weeks, so a temporary wire is enough. In one review 6 of 11 permanent pacemakers proved unnecessary.', ['lyme', 'silc']),
    F('Ischemia, cold and pressure', '- Lower-wall heart attack: block in the node, often short-lived ([[acute-coronary]]).\n- Front-wall heart attack: block below the node, with a large infarct.\n- Hypothermia: slow rate that fits the temperature. Warm, do not chase the rate ([[heat-cold]]).\n- High pressure in the skull: slow pulse, high blood pressure, irregular breathing ([[head-injury]]).\n- Low thyroid, sleep apnea and infection of the heart are on the list too.', ['brady18', 'msdblock']),
    F('Who goes home, who gets a pacemaker', 'Home: no symptoms, sinus bradycardia, first degree or Mobitz I in a fit person or in sleep. Admit: Mobitz II, high grade, third degree, new block with syncope, block with a bundle branch block, or any slow rhythm with instability. Acquired Mobitz II, high-grade and third-degree block without a cause you can undo gets a permanent pacemaker even without symptoms. Sinus bradycardia without symptoms does not.', ['brady18']),
  ],
  traps: [
    'Reaching for atropine in a gray child before opening the airway.',
    'Calling a 2:1 block “Mobitz II” from one strip. It could be either.',
    'Reading the monitor’s number during pacing. It can count spikes; count pulses.',
    'Missing high potassium because the rhythm is “only slow”.',
    'Sending home a chatty patient with a new Mobitz II.',
  ],
};
const slowQ = [
  Q('slow-rhythms', 1, 'A 4-year-old with bronchiolitis and fatigue has a heart rate of 48, SpO2 71% and cap refill 5 s. What comes first?', ['Atropine 0.02 mg/kg IV, repeated once', 'Bag-mask ventilation with oxygen', 'Epinephrine 0.01 mg/kg IV or IO', 'Skin pacing at 100/min'], 1, 'The heart is slow because oxygen is low, so ventilate first. If the rate stays under 60 with poor perfusion after good breaths, start compressions and then give epinephrine. Atropine and pacing are for vagal causes or a primary block and would leave the cause untouched.', ['pbrady25']),
  Q('slow-rhythms', 2, 'A 77-year-old who nearly fainted has P waves at 80/min. PR is 170 ms in every conducted beat, and every fourth P has no QRS. QRS is 140 ms. Which statement is right?', ['Vagal tone explains it; discharge after an hour', 'It is Wenckebach, so no pacemaker is needed', 'Atropine will settle it for the night', 'It is Mobitz II and needs a pacemaker'], 3, 'A fixed PR with sudden dropped beats is Mobitz II, which sits below the node and can turn into complete block. A permanent pacemaker is advised even without symptoms once reversible causes are out. In Wenckebach the PR would grow. Atropine works on the node and may do nothing here.', ['brady18', 'msdblock']),
  Q('slow-rhythms', 3, 'A 63-year-old missed two dialysis sessions. Rate 38, no P waves, QRS 170 ms, BP 84/50. The lab needs 40 minutes. What do you give now?', ['Calcium IV, before the potassium result', 'Atropine 1 mg, then wait for the lab result', 'Amiodarone 150 mg for the wide QRS', 'Furosemide 80 mg IV as the only step'], 0, 'Slow, wide and without P waves in a dialysis patient is high potassium. Calcium steadies the heart within minutes; treat on the ECG. Atropine does not touch the cause. Amiodarone slows conduction further, and furosemide does little without kidneys.', ['ukka']),
  Q('slow-rhythms', 4, 'During pacing through the skin at 60 mA the monitor shows a spike and a wide QRS each second and reads 70/min. The patient stays gray. What do you check first?', ['The battery of the pacing unit', 'Carotid pulse, which is easiest to reach', 'Femoral pulse with every paced beat', 'A second 12-lead ECG'], 2, 'Electrical capture is visible, but the heart must also pump. Feel the femoral pulse, or see the pulse wave or the heart on ultrasound. Muscle twitching makes the carotid misleading. If there is no pulse with the beats, treat as pulseless electrical activity.', ['tcp']),
  Q('slow-rhythms', 5, 'A 29-year-old forest worker is dizzy. PR 340 ms with dropped beats, and three weeks ago he had a round, spreading rash. Best plan?', ['Oral doxycycline and a clinic review in a week', 'Admit, monitor, ceftriaxone 2 g IV daily', 'Permanent pacemaker the next morning', 'Exercise test before any treatment'], 1, 'Dizzy, with a PR over 300 ms and second degree block, he meets the criteria for admission and IV ceftriaxone. Oral drugs suit mild first degree block only. Most cases clear in 1 to 6 weeks, so a permanent device can be avoided. An exercise test is unsafe now.', ['lyme', 'silc']),
  Q('slow-rhythms', 6, 'A 24-year-old rower is in the ED for a wrist sprain. Rate 41, sinus rhythm, PR grows and a beat drops when she dozes. BP 112/68. What do you do?', ['Atropine 1 mg to test the response', 'Admit for telemetry overnight', 'Start dopamine at 5 mcg/kg/min', 'Treat the wrist and reassure her'], 3, 'Sinus bradycardia and Wenckebach in sleep are common in trained people and need no treatment without symptoms. The guideline advises against pacing here. Atropine and dopamine carry risk and answer no question.', ['brady18']),
  Q('slow-rhythms', 7, 'A newborn of 2 days feeds well. Rate 54, P waves at 140/min with no relation to narrow QRS complexes. What should you ask the mother about?', ['Joint pain, dry eyes or known anti-Ro antibodies', 'Folic acid intake before conception', 'The type of formula and vitamin K dose', 'A family history of cystic fibrosis'], 0, 'Independent P waves and QRS complexes mean complete AV block. In a newborn the classic cause is maternal anti-Ro or anti-La antibody, often in a mother who has no diagnosis yet. The other answers have no link with block. Call pediatric cardiology today.', ['msdblock']),
];
const slowC = C('slow-rhythms', [
  ['First degree AV block', 'PR over 200 ms, every P conducts.'],
  ['Mobitz I (Wenckebach)', 'PR grows until a beat is dropped; nearly always in the AV node.'],
  ['Mobitz II', 'Constant PR, then a sudden dropped beat; below the node. Pacemaker, even without symptoms.'],
  ['High-grade AV block', 'Two or more P waves in a row do not conduct, but some still do.'],
  ['Junctional or ventricular escape', 'Junctional: narrow, 35 to 50/min. Ventricular: wide, 20 to 40/min.'],
  ['Atropine in an adult and in a child', 'Adult 1 mg every 3 to 5 min, max 3 mg. Child 0.02 mg/kg, min 0.1 mg, max 0.5 mg, may repeat once.'],
  ['Infusions for a slow heart in an adult', 'Dopamine 5 to 20 mcg/kg/min or epinephrine 2 to 10 mcg/min.'],
  ['Child under 60/min with poor perfusion after good breaths', 'Start chest compressions, then epinephrine 0.01 mg/kg.'],
  ['Electrical and mechanical capture', 'Electrical: every spike has a wide QRS and T. Mechanical: a femoral pulse with each of them.'],
  ['When Lyme carditis needs admission', 'Symptoms with PR 300 ms or more, or second or third degree block.'],
]);
const slowCases: CaseFile[] = [
  { id: 'case-slow-rhythms-1', topic: 'slow-rhythms', title: 'She went quiet', setting: 'Pediatric ED. Amara, 3 years, 14 kg, brown skin, has had an asthma attack for six hours.', src: ['rh-pbrady25'], takeaway: 'A slow heart in a child is the last sign of low oxygen. Air first, compressions under 60, then epinephrine.',
    steps: [
      { prompt: 'She was crying ten minutes ago. Now she is limp and her inner lips look gray.', data: data([['HR', '52', 'low'], ['RR', '8', 'low'], ['SpO2', '68%', 'low'], ['Cap refill', '5 s', 'high']]), choices: [
        { text: 'Open the airway and ventilate with a bag', correct: true, feedback: 'Right. She has stopped moving enough air. Two hands on the mask, slow breaths, 100% oxygen.' },
        { text: 'Atropine 0.02 mg/kg while a mask is found', feedback: 'The vagus is not the cause. Oxygen is.' },
        { text: 'Another nebulizer and a 12-lead ECG', feedback: 'She hardly breathes, so a nebulizer reaches nothing, and the ECG can wait.' },
      ] },
      { prompt: 'Good chest rise for 30 seconds. SpO2 84%, rate 50, weak pulse, still limp.', choices: [
        { text: 'Keep ventilating and check again in 5 minutes', feedback: 'With a rate under 60 and poor perfusion the heart no longer moves enough blood.' },
        { text: 'Start chest compressions', correct: true, feedback: 'Right. Under 60/min with poor perfusion in spite of ventilation: compress.' },
        { text: 'Pace through the skin', feedback: 'Pacing does not help a heart that lacks oxygen.' },
      ] },
      { prompt: 'A line is in the shin bone. Drug and dose?', choices: [
        { text: 'Epinephrine 1.4 mg IO', feedback: 'Ten times too much. The dose is 0.01 mg/kg.' },
        { text: 'Atropine 1 mg IO, then wait 5 minutes', feedback: 'The adult dose, and the wrong drug for low oxygen.' },
        { text: 'Epinephrine 0.14 mg IO', correct: true, feedback: 'Right: 0.01 mg/kg x 14 kg, 1.4 mL of 0.1 mg/mL.' },
      ] },
      { prompt: 'One minute later: rate 128, strong pulse, SpO2 95% with the bag. What now?', choices: [
        { text: 'Stop the bag and see if she copes', feedback: 'She is worn out. Taking the breaths away brings the slow heart back.' },
        { text: 'Keep ventilating and treat the asthma', correct: true, feedback: 'Right. The heart is fixed only as long as the lungs are. See Intubation if she stays tired.' },
        { text: 'Atropine drip to keep the rate up', feedback: 'The rate is normal for her now.' },
      ] },
    ] },
  { id: 'case-slow-rhythms-2', topic: 'slow-rhythms', title: 'Two falls and a slow pulse', setting: 'Rural ED. Mr. Okafor, 79, dark brown skin, fell twice today. His wife says that he “just drops”.', src: ['rh-brady18', 'rh-brady25', 'rh-tcp', 'rh-msdblock', 'rh-als25'], takeaway: 'Wide escape plus syncope means pads on now. Atropine may do nothing, and capture is proven by a pulse.',
    steps: [
      { prompt: 'He is awake and pale at the palms.', data: data([['HR', '31', 'low'], ['BP', '86/44', 'low'], ['P waves', '84/min, no link to QRS'], ['QRS', '160 ms, wide', 'high']]), choices: [
        { text: 'Second degree AV block, Mobitz I type', feedback: 'There the PR grows and the rest conducts. Here nothing conducts.' },
        { text: 'Sinus bradycardia', feedback: 'The sinus node runs at 84. The ventricles do not hear it.' },
        { text: 'Complete AV block, ventricular escape', correct: true, feedback: 'Right. Independent P waves, wide and slow QRS.' },
      ] },
      { prompt: 'Pads are on. A nurse holds atropine 1 mg.', choices: [
        { text: 'Give it once while you set up pacing', correct: true, feedback: 'Right. One dose is reasonable, but the block is low and it may not work. Do not wait for it.' },
        { text: 'Give 3 mg in one push', feedback: 'The dose is 1 mg every 3 to 5 min, up to 3 mg in total.' },
        { text: 'Send him to the cath lab 90 minutes away first', feedback: 'He needs a safe pulse before the road.' },
      ] },
      { prompt: 'No change. At 70 mA each spike has a wide QRS and a T wave.', choices: [
        { text: 'Turn the current down for comfort', feedback: 'You would lose capture. Treat the pain instead.' },
        { text: 'Feel the femoral pulse with the beats', correct: true, feedback: 'Right. A wave on the screen is not a pulse. Then set the current 5 to 10 mA higher.' },
        { text: 'Trust the monitor, which reads 70/min', feedback: 'It counts electricity, not blood flow.' },
      ] },
      { prompt: 'Pulse 70, BP 118/66. What do you look for before calling this wear and tear?', choices: [
        { text: 'Vitamin D and iron', feedback: 'Neither causes a block.' },
        { text: 'Cholesterol, and an echo as an outpatient', feedback: 'Useful later, not for the cause tonight.' },
        { text: 'Potassium, troponin, drug list, Lyme risk', correct: true, feedback: 'Right. Each can be undone and might spare him a permanent device.' },
      ] },
      { prompt: 'No reversible cause. The helicopter is 40 minutes out.', choices: [
        { text: 'Keep pacing, epinephrine drip ready', correct: true, feedback: 'Right. Skin pacing is a bridge. The drip, 2 to 10 mcg/min, is your backup if capture fails.' },
        { text: 'Switch the pacer off to see his own rhythm for a while', feedback: 'The escape can be gone. Do not test it on the road.' },
        { text: 'Cancel the transfer: he feels fine', feedback: 'He needs a permanent pacemaker.' },
      ] },
    ] },
];

/* ───────────── syncope ───────────── */
const faint: Topic = {
  id: 'syncope', name: 'Fainting', short: 'Fainting', pillar: 'chest', hue: 280, icon: 'Activity',
  oneLiner: 'Most faints are harmless. The story, the exam and one ECG find the few that are not.',
  bigIdeas: [
    'A faint is short, complete and over by itself. If the patient is still confused, it was something else.',
    'Ask the witness. Ten good questions beat every blood test you could send.',
    'Fainting during exercise, lying down or without warning is cardiac until shown otherwise, at any age.',
    'Every patient gets an ECG, and you read it with a list in your head: rate, block, PR, QT, V1 to V3, size.',
    'A near-faint carries about the same risk as a faint. Do not downgrade it.',
    'Blood loss faints too: think of the pregnancy, the gut and the aorta before you say “vasovagal”.',
  ],
  tools: ['faint-ecg', 'csrs', 'faint-or-fit'],
  facts: [
    F('The words', '- Syncope: sudden, complete, brief loss of consciousness with loss of tone, from low blood flow to the brain, with quick full recovery.\n- Presyncope: the same warning signs without blacking out.\n- Prodrome: the warning, such as nausea, warmth, sweating, gray vision.\n- Reflex (vasovagal) syncope: a nerve reflex drops the vessels, the heart rate or both.\n- Orthostatic hypotension: a fall of 20 mmHg systolic or 10 diastolic within 3 min of standing.\n- POTS: pulse up by 30/min on standing (40 at 12 to 19 years), with symptoms and no pressure fall.\n- Cardiac syncope: a rhythm or a blocked outflow stops the output.', ['sync17', 'sync18']),
    F('The three groups', '- Reflex: standing, heat, pain, blood, cough, passing urine. Young, warned, many past episodes.\n- Orthostatic: on rising, with pressure drugs, dehydration, bleeding or autonomic disease.\n- Cardiac: slow or fast rhythm, aortic stenosis, hypertrophic cardiomyopathy, tamponade, dissection, pulmonary embolism (covered in Cardio Master).\nBrain disease rarely gives a true faint. Exceptions to remember are a bleed under the arachnoid, which starts with a headache ([[headache]]), and a seizure.', ['sync17', 'sync18']),
    F('Story that points to the heart', 'Age over 60, known heart disease, during exertion or lying flat, palpitations just before, a warning under 10 s or none, one or two episodes only, an injury to the face, sudden death in the family before 50. Points away: long standing, heat, pain, nausea and sweat first, many similar faints over years.', ['sync17', 'esctable']),
    F('Work-up for everyone', 'A near-faint gets the same work-up: 4 to 27% had a serious outcome in a review of five ED studies.\n- History with the witness, drug list, family history.\n- Exam: heart murmur, pulses, belly, stool color if bleeding is possible, tongue, injuries.\n- Blood pressure lying, at once on standing, and after 3 min.\n- 12-lead ECG, and the ambulance strip.\n- Pregnancy test when it could apply. Glucose if recovery was slow.\nNo routine blood panel, head CT, EEG, carotid scan or echo. Order them for a finding, not for the word “syncope”.', ['sync17', 'acep', 'childsync', 'presync']),
    F('The ECG checklist', '- Rate under 40 awake, pause over 3 s, Mobitz II or complete block ([[slow-rhythms]]).\n- Bundle branch block or QRS of 120 ms or more.\n- PR under 120 ms with a slurred start of the QRS: accessory pathway.\n- QTc over 460 ms on repeated tracings.\n- V1 to V2: coved ST rise of 2 mm or more with an inverted T: Brugada type 1.\n- V1 to V3: inverted T over age 14, or a small wave after the QRS: ARVC.\n- Tall voltage with deep narrow Q waves: hypertrophic cardiomyopathy.\n- New ST or T change: ischemia.', ['esctable', 'sync18', 'brugada', 'arvc']),
    F('Measuring the QT', 'QTc = QT divided by the square root of RR in seconds (Bazett), or by its cube root (Fridericia). Bazett reads too long above 85/min, so use Fridericia there. Long is over 450 ms in men and 460 in women. Over 500 ms the risk of torsades is 2 to 3 times higher. In AF average the shortest and the longest RR. With a wide QRS part of the QT belongs to the block.', ['qt', 'torsades']),
    F('Canadian Syncope Risk Score', 'For patients of 16 and over, back to normal, with no serious cause found in the ED.\n- Vasovagal setting (heat, standing, fear, pain) -1\n- Heart disease +1\n- Any systolic under 90 or over 180 +2\n- Troponin above the 99th percentile +2\n- QRS axis under -30 or over 100 degrees +1\n- QRS over 130 ms +1\n- QTc over 480 ms +2\n- ED diagnosis: vasovagal -2, cardiac +2\nThe 2016 abstract prints an upper axis limit of 100 degrees; tables in the same paper print 110.', ['csrs', 'csrspts']),
    F('What the score means', 'Serious outcome within 30 days in the validation (3,819 patients): -3 or -2 about 0.2%, -1 or 0 0.7%, 1 to 3 8%, 4 to 5 19%, 6 and over 51%. A cut at -1 found 97.8% (95% CI 93.8 to 99.6) with a specificity of 44%. Low scores go home. Half of the hidden rhythm problems showed within 2 hours in low-risk patients and within 6 hours in the rest. A 15-day monitor is worth it for selected medium-risk and all high-risk patients who leave.', ['csrsval', 'csrspts', 'monitor']),
    F('Other rules, other countries', 'San Francisco rule: abnormal ECG, short of breath, hematocrit under 30%, systolic under 90, heart failure. It found 96% of 7-day events where it was made; do not rest a discharge on it alone. The European list of high-risk features is wide: in 41 European EDs it marked 75% as high risk, while the Canadian score called 69% of the same patients low risk. Use the score to support your judgment on the story and the ECG.', ['sfsr', 'seed'], { varies: true }),
    F('Faint or seizure', '- Jerks: about 10 or fewer, irregular, after the fall in a faint; 20 to 100, rhythmic, in a seizure.\n- Time out: under 30 s against over 1 min.\n- Tongue: tip in a faint, side in a seizure.\n- After: clear within seconds against confused for many minutes.\n- Wetting tells you nothing.\nThe Sheldon score adds the clues: 1 point or more means seizure, with 94% sensitivity and specificity in 539 patients of known cause. Seizure care: [[seizure]].', ['sync18prac', 'sheldon', 'sheldonpts']),
    F('Children and teenagers', 'Vasovagal in about 52 to 74%, POTS in 13%, cardiac in about 4%. ECG and family history for every child. Red flags: during exercise, lying down, a loud noise or cold water as trigger, no warning, chest pain or palpitations first, known heart disease, early sudden death or deafness in the family, abnormal exam. No red flag and a normal ECG: home with advice, no blood panel. A faint in the middle of exercise: no sport until cardiology has seen the child.', ['childsync', 'sync17ex', 'qldsync', 'childreview']),
    F('Breath-holding spells', 'Age 6 months to 6 years. A cry from anger or pain, then no breath, blue or pale, limp for seconds, sometimes a few jerks, then well. Get one ECG, since long QT can look alike. Check for iron lack: iron 5 mg/kg/day for 16 weeks cut the number of spells in two small trials (87 children; OR 76, with a very wide 95% CI of 16 to 374). Parents need to hear that the child will breathe again.', ['qldsync', 'iron']),
    F('Pregnancy', 'About 1% of pregnancies have a faint, a third of them first in the first trimester. Early on, a faint with belly pain or bleeding is a ruptured ectopic until ultrasound says otherwise ([[early-pregnancy]]). Late on, turn her to the left side, then look for bleeding ([[late-pregnancy]]). Preterm birth was a little more frequent after a first-trimester faint (18.3% against 15.0%).', ['pregsync']),
    F('Older adults', 'An unexplained fall is a faint until shown otherwise, and many patients do not recall blacking out. Causes add up: pressure drugs, a small meal, a hot room, a stiff valve. Check standing pressure, heart murmur, new drugs, and injuries of the head and hip. A vasovagal label at 80 needs a very good story.', ['sync17', 'esctable']),
    F('Home, and how to stop the next one', 'Home: a clear reflex or postural story, normal exam, normal ECG, a low score. Teach: sit or lie down at the first warning, cross the legs and tense, drink more, add salt if no heart or pressure disease forbids it, review drugs. Beta-blockers do not help children. Midodrine is a clinic decision. Admit or observe: any red flag, bleeding, ischemia, block, pathway, long QT, or a score of 4 or more.', ['sync17ex', 'csrsval', 'childsync']),
    F('Driving', 'US expert advice for private drivers: single reflex faint with none in the past year, no limit; 1 to 6 a year, wait 1 month; unknown cause, 1 month; untreated slow or fast rhythm, no driving; after a pacemaker, 1 week. Commercial drivers and pilots fall under federal rules, and states differ. Tell the patient and write it down.', ['sync17ex'], { varies: true }),
  ],
  traps: [
    'Calling a faint in mid-sprint “dehydration”.',
    'Diagnosing a seizure from a few jerks and wet trousers.',
    'Trusting the machine’s QTc. Measure it by hand, in lead II or V5.',
    'Sending a head CT for a simple faint, and no pregnancy test.',
    'Using the Canadian score in a patient with black stools or a fresh murmur. It is for people with no cause found.',
    'Filing away a Brugada pattern seen during fever because “the fever explains it”.',
  ],
};
const faintQ = [
  Q('syncope', 1, 'A 15-year-old collapses in the middle of a 400 m race and wakes after 20 seconds. Exam and ECG look normal. What is right?', ['Home with salt and water advice', 'Head CT and an EEG within the week, then sport', 'No sport until cardiology has cleared him', 'Beta-blocker and back to training'], 2, 'A faint during exertion is a red flag at any age, and a normal ECG does not exclude an abnormal coronary artery, cardiomyopathy or an exercise-triggered arrhythmia. Salt and water are for reflex faints. A head CT or EEG has no yield here, and beta-blockers should not be started blind.', ['childsync', 'qldsync', 'sync17']),
  Q('syncope', 2, 'A 31-year-old faints with lower belly pain. BP 92/54, pulse 116, normal ECG. Which test must come first?', ['Pregnancy test', 'CT of the head', 'Tilt-table test', 'High-sensitivity troponin'], 0, 'Fainting with belly pain, a fast pulse and low pressure is bleeding, and at 31 that means a ruptured ectopic until the test is negative. Do bedside ultrasound at the same time. Head CT, tilt test and troponin do not answer the question and cost time.', ['pregsync', 'childsync']),
  Q('syncope', 3, 'A 22-year-old faints during blood drawing. A nurse saw 6 irregular jerks of the arms, 15 seconds out, awake and clear at once. Diagnosis?', ['Generalized tonic-clonic seizure', 'Complete heart block', 'Psychogenic spell', 'Vasovagal faint with jerks'], 3, 'A trigger, few irregular jerks, under 30 seconds and a clear mind at once describe a faint. A generalized seizure has 20 to 100 rhythmic jerks, lasts over a minute and leaves confusion. Heart block has no such trigger, and psychogenic spells last many minutes.', ['sync18prac', 'sheldonpts']),
  Q('syncope', 4, 'A 58-year-old with heart failure fainted at the table. BP 132/76, troponin normal, QRS 142 ms, axis 20 degrees, QTc 440 ms. No cause found; your diagnosis is cardiac syncope. What is the Canadian score?', ['1', '4', '6', '8'], 1, 'Heart disease +1, QRS over 130 ms +1, ED diagnosis of cardiac syncope +2: total 4, high risk, 19% in the validation. Pressure, troponin, axis and QTc add nothing here. A score of 6 or 8 would need two or more of those items as well.', ['csrs', 'csrspts']),
  Q('syncope', 5, 'A 35-year-old faints in bed with a fever of 39.4°C. V1 and V2 show a coved ST rise of 3 mm with inverted T waves. What do you do?', ['Call it pericarditis; give ibuprofen, home', 'Activate the cath lab for an anterior infarct', 'Treat the fever, monitor, call cardiology', 'Repeat the ECG next month when well'], 2, 'This is a type 1 Brugada pattern with syncope, brought out by fever: high risk for ventricular fibrillation. Lower the temperature, keep the patient on a monitor and admit. Pericarditis has widespread ST rise. No chest pain and no reciprocal change argue against an infarct. Waiting ignores the danger.', ['brugada', 'esctable']),
  Q('syncope', 6, 'A 2-year-old cries after a fall on a toy, stops breathing, turns blue, goes limp for 10 seconds and then plays. The ECG is normal. What else is worth doing?', ['Check for iron deficiency', 'Start levetiracetam', 'CT of the head', 'Admit for 48 hours of telemetry'], 0, 'This is a breath-holding spell. Iron lack is linked to it, and iron cut the number of spells in two small trials. An anticonvulsant treats nothing here, a CT adds radiation without a reason, and telemetry is not needed after a typical story and a normal ECG.', ['qldsync', 'iron']),
  Q('syncope', 7, 'An 84-year-old has had three falls in a month without recall. She takes amlodipine, a diuretic and a new alpha-blocker. Which step has the best yield?', ['MRI of the brain with contrast', 'Ultrasound of both carotid arteries', 'EEG with a sleep recording', 'Lying and standing pressure'], 3, 'Unexplained falls without recall are often faints. A postural pressure drop from three drugs is the likely cause and takes four minutes to show. Brain MRI, carotid scan and EEG are not advised without focal signs or features of a seizure.', ['sync17']),
];
const faintC = C('syncope', [
  ['Syncope in one line', 'Sudden, complete, short loss of consciousness and tone from low brain blood flow, with quick full recovery.'],
  ['Orthostatic hypotension', 'A fall of 20 mmHg systolic or 10 diastolic within 3 minutes of standing.'],
  ['POTS', 'Pulse up by 30/min (40 at 12 to 19 years) on standing, with symptoms and no pressure fall.'],
  ['Red flags in the story', 'Exertion, lying down, no warning, palpitations or chest pain first, early sudden death in the family.'],
  ['Brugada type 1', 'Coved ST rise of 2 mm or more with an inverted T in V1 to V3 leads. Fever brings it out.'],
  ['QTc: long, and very long', 'Over 450 ms in men, over 460 in women. Over 500: torsades risk 2 to 3 times higher.'],
  ['Canadian score: the two diagnosis items', 'ED diagnosis of vasovagal syncope -2; of cardiac syncope +2.'],
  ['Canadian score: 30-day risk', '-3 to -2: 0.2%. -1 to 0: 0.7%. 1 to 3: 8%. 4 to 5: 19%. 6 or more: 51%.'],
  ['Sheldon score cut-off', '1 point or more: seizure. Below 1: syncope.'],
  ['Breath-holding spell', '6 months to 6 years: cry, no breath, blue or pale, limp for seconds, well again. One ECG; check iron.'],
]);
const faintCases: CaseFile[] = [
  { id: 'case-syncope-1', topic: 'syncope', title: 'The alarm clock', setting: 'Children’s ED. Noor, 13, light brown skin, collapsed when the fire alarm went off at school.', src: ['rh-childsync', 'rh-childreview', 'rh-qldsync', 'rh-qt', 'rh-sync17ex', 'rh-torsades'], takeaway: 'Startle, swimming and exertion are cardiac triggers. Measure the QT by hand and protect the child before you name the gene.',
    steps: [
      { prompt: 'She was sitting. No warning. Out for about 30 seconds, then clear. She has had one other “faint”, in the pool.', data: data([['HR', '64'], ['BP', '108/66'], ['Exam', 'normal'], ['Glucose', '92 mg/dL (5.1 mmol/L)']]), choices: [
        { text: 'Typical teenage faint, so advise breakfast and water', feedback: 'She sat, had no warning, and both triggers are warning signs.' },
        { text: 'ECG now and a family history', correct: true, feedback: 'Right. Ask for sudden death, drowning, epilepsy that did not respond to treatment, and deafness.' },
        { text: 'EEG as the first test', feedback: 'She was clear at once, which speaks against a seizure.' },
      ] },
      { prompt: 'An aunt drowned at 19. QT 520 ms, RR 940 ms. What is the QTc by Bazett?', choices: [
        { text: 'About 536 ms', correct: true, feedback: 'Right: 520 divided by the square root of 0.94 (0.97). Well over 500.' },
        { text: 'About 460 ms', feedback: 'You would need a QT of 446 ms for that.' },
        { text: 'About 489 ms', feedback: 'That is QT times RR. Divide by the square root of RR.' },
      ] },
      { prompt: 'The machine report says “normal ECG”.', choices: [
        { text: 'Trust it; the software is approved', feedback: 'Machines misread the end of the T wave. You measured it.' },
        { text: 'Repeat it in six months at the clinic', feedback: 'She has fainted twice with this QT.' },
        { text: 'Monitor, K and Mg, cardiology', correct: true, feedback: 'Right. Correct what lengthens the QT and stop any drug that does.' },
      ] },
      { prompt: 'She feels sick. The nurse offers ondansetron.', choices: [
        { text: 'Give it; one dose does nothing', feedback: 'It lengthens the QT in a child who already has a dangerous one.' },
        { text: 'Pick a drug without QT effect', correct: true, feedback: 'Right. Mark the chart so that the next shift does the same.' },
        { text: 'Double the dose so that it lasts longer', feedback: 'Worse. The effect grows with the dose.' },
      ] },
      { prompt: 'Disposition?', choices: [
        { text: 'Home, no gym this week, clinic in a month', feedback: 'Two faints and a QTc over 500 need a monitored bed.' },
        { text: 'Home on salt tablets', feedback: 'Salt helps reflex faints.' },
        { text: 'Admit; ECGs for parents and siblings', correct: true, feedback: 'Right. The condition is often inherited, so relatives need an ECG too.' },
      ] },
    ] },
  { id: 'case-syncope-2', topic: 'syncope', title: 'It was only the heat', setting: 'Suburban ED. Mr. Delacroix, 66, medium brown skin, fainted in line at the pharmacy.', src: ['rh-csrs', 'rh-csrspts', 'rh-csrsval', 'rh-monitor', 'rh-sync17', 'rh-acep'], takeaway: 'Search for a cause first, score second. The score sizes the leftover risk; it does not replace the exam.',
    steps: [
      { prompt: 'It was hot, he stood for 20 minutes, felt sick and sweaty, then woke on the floor, clear.', data: data([['HR', '72'], ['BP', '128/74'], ['SpO2', '98%'], ['Past', 'bypass surgery 2019']]), choices: [
        { text: 'Discharge: the story is classic', feedback: 'It may be, but he has heart disease and you have no ECG yet.' },
        { text: 'Exam, standing pressure, 12-lead ECG', correct: true, feedback: 'Right. Listen for aortic stenosis, ask about black stools, look at the drug list.' },
        { text: 'Head CT, full blood panel, carotid scan', feedback: 'Low yield without a finding that points there.' },
      ] },
      { prompt: 'No murmur, no pressure drop. ECG: sinus, axis -42 degrees, QRS 104 ms, QTc 432 ms. Troponin normal. You judge it vasovagal. Canadian score?', choices: [
        { text: '-1', correct: true, feedback: 'Right: setting -1, heart disease +1, axis under -30 +1, vasovagal diagnosis -2.' },
        { text: '-3', feedback: 'That leaves out his heart disease and the axis.' },
        { text: '+2', feedback: 'You forgot the two minus items.' },
      ] },
      { prompt: 'What does -1 mean?', choices: [
        { text: 'No risk at all', feedback: 'Low is not zero: 0.7% had a serious outcome within 30 days.' },
        { text: 'High risk, so admit him to telemetry', feedback: 'High starts at 4.' },
        { text: 'Low risk, about 0.7% in 30 days', correct: true, feedback: 'Right. No low-risk patient in the validation died.' },
      ] },
      { prompt: 'He has been on the monitor for 2 hours without an event.', choices: [
        { text: 'Keep him on telemetry overnight to be safe', feedback: 'Little to gain: after 2 hours the leftover rhythm risk in low-risk patients was 0.2%.' },
        { text: 'Home with advice on warning signs', correct: true, feedback: 'Right. A single reflex faint needs no driving limit in the US advice. Sit down at the first warning; come back for exertion, palpitations or no warning.' },
        { text: 'Start a beta-blocker', feedback: 'No role after one faint.' },
      ] },
    ] },
];

// Turn the order of the choices so that the right one moves about.
const spread = (c: CaseFile, k: number): CaseFile => ({ ...c, steps: c.steps.map((s, i) => { const t = (i * 2 + k) % s.choices.length; return { ...s, choices: [...s.choices.slice(t), ...s.choices.slice(0, t)] }; }) });

export const DOMAIN: Domain = {
  sources,
  topics: [slow, faint],
  questions: [...slowQ, ...faintQ],
  flashcards: [...slowC, ...faintC],
  cases: [...slowCases, ...faintCases].map(spread),
  notConfirmed: [
    'The Canadian Syncope Risk Score: the 2016 paper prints the upper limit of the QRS axis as 100 degrees in the abstract and 110 in its tables. The site uses 100, as the published point table does.',
    'The validation paper gives 0.3% for the very low risk group in its abstract, but 3 of 1,631 is 0.2%, the figure used here.',
    'The Sheldon score items were read in a review table; the 2002 paper was open only as an abstract.',
    'The ESC 2018 list of high-risk ECG findings was read in a table adapted by a later study, because the copy of the guideline was cut short.',
    'The current steps for pacing through the skin come from one regional EMS protocol. Follow your own device.',
    'Low glucose with beta-blockers and high glucose with calcium channel blockers is standard teaching and was not re-read here.',
    'Block in a front-wall infarct, the slow pulse of high skull pressure, the QT effect of ondansetron and turning a pregnant patient to her left side are standard teaching and were not re-read for this page.',
    'Generated ECGs and pacing thresholds are teaching models, not recordings.',
  ],
};
