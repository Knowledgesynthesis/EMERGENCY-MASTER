import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Trauma: the first five minutes, bleeding, torso, head, neck and spine.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `tm-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `tm-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `tm-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
const data = (rows: D[]) => rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) }));

const sources: Source[] = [
  S('atls11', 'Advanced trauma life support 2025: a brief review of updates. Injury 2026', 2026, 'https://doi.org/10.1016/j.injury.2026.113079', 'abstract only; the ATLS manual itself is closed'),
  S('atlssum', 'JournalFeed. New ATLS update: what you need to know', 2026, 'https://journalfeed.org/article-a-day/2026/new-atls-update-what-you-need-to-know/', 'summary of the Injury 2026 review'),
  S('triage', 'Newgard CD and others. National guideline for the field triage of injured patients, 2021. J Trauma Acute Care Surg 2022', 2022, 'https://doi.org/10.1097/TA.0000000000003627'),
  S('sipa', 'Acker SN and others. Pediatric specific shock index accurately identifies severely injured children. J Pediatr Surg 2015', 2015, 'https://doi.org/10.1016/j.jpedsurg.2014.08.009', 'abstract only'),
  S('fast', 'Stengel D and others. Point-of-care ultrasonography for thoracoabdominal injuries in blunt trauma. Cochrane 2018', 2018, 'https://doi.org/10.1002/14651858.CD012669.pub2', 'abstract only'),
  S('react2', 'Sierink JC and others. Immediate total-body CT versus selective CT in severe trauma (REACT-2). Lancet 2016', 2016, 'https://doi.org/10.1016/S0140-6736(16)30932-1', 'abstract only'),
  S('edt', 'Seamon MJ and others. Patient selection for emergency department thoracotomy: EAST guideline. J Trauma Acute Care Surg 2015', 2015, 'https://doi.org/10.1097/TA.0000000000000648', 'abstract only'),
  S('preg', 'Murphy NJ, Quinlan JD. Trauma in pregnancy. Am Fam Physician 2014', 2014, 'https://www.aafp.org/afp/2014/1115/p717.html'),
  S('classes', 'Review table of hemorrhage classes after the ATLS course (PMC5451618)', 2017, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5451618/', 'table only; it cites the 2004 ATLS edition'),
  S('childblood', 'Massive transfusion in children: review of blood volumes, shock and product doses (PMC6513149)', 2019, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6513149/'),
  S('proppr', 'Holcomb JB and others. 1:1:1 versus 1:1:2 plasma, platelets and red cells (PROPPR). JAMA 2015', 2015, 'https://doi.org/10.1001/jama.2015.12', 'abstract only'),
  S('prommtt', 'Holcomb JB and others. PROMMTT: ratios over time and mortality. JAMA Surg 2013', 2013, 'https://doi.org/10.1001/2013.jamasurg.387', 'abstract only'),
  S('crash2', 'CRASH-2 collaborators. Tranexamic acid in bleeding trauma patients. Lancet 2010', 2010, 'https://doi.org/10.1016/S0140-6736(10)60835-5', 'abstract only'),
  S('crash2time', 'CRASH-2 collaborators. Early treatment with tranexamic acid: exploratory analysis by time. Lancet 2011', 2011, 'https://doi.org/10.1016/S0140-6736(11)60278-X', 'abstract only'),
  S('euro', 'Rossaint R and others. European guideline on major bleeding and coagulopathy after trauma, 6th edition. Crit Care 2023', 2023, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9977110/'),
  S('crash3', 'CRASH-3 collaborators. Tranexamic acid in acute traumatic brain injury. Lancet 2019', 2019, 'https://doi.org/10.1016/S0140-6736(19)32233-0', 'abstract only'),
  S('patch', 'Gruen RL and others. Prehospital tranexamic acid for severe trauma (PATCH). N Engl J Med 2023', 2023, 'https://doi.org/10.1056/NEJMoa2215457', 'abstract only'),
  S('txachild', 'NHS Greater Glasgow and Clyde. Tranexamic acid in paediatric surgery and trauma', 2023, 'https://clinicalguidelines.scot.nhs.uk/nhsggc-guidelines/nhsggc-guidelines/cardiac/tranexamic-acid-in-paediatric-surgery-and-trauma/', 'hospital guideline; the children’s dose has no completed outcome trial'),
  S('swift', 'Prehospital whole blood in traumatic hemorrhage (SWiFT). N Engl J Med 2026', 2026, 'https://doi.org/10.1056/NEJMoa2516043', 'abstract only'),
  S('towar', 'Sperry JL and others. Prehospital type O whole blood for trauma and hemorrhage (TOWAR). N Engl J Med 2026', 2026, 'https://doi.org/10.1056/NEJMoa2602167', 'abstract only'),
  S('cryostat', 'Davenport R and others. Early empirical high-dose cryoprecipitate (CRYOSTAT-2). JAMA 2023', 2023, 'https://doi.org/10.1001/jama.2023.21019', 'abstract only'),
  S('reboa', 'Jansen JO and others. Balloon occlusion of the aorta in the ED (UK-REBOA). JAMA 2023', 2023, 'https://doi.org/10.1001/jama.2023.20850', 'abstract only'),
  S('jts', 'Joint Trauma System. Damage control resuscitation quick reference guide', 2023, 'https://jts.health.mil/assets/docs/damage_control/Damage_Control_Resus_Quick_Reference_Guide_Physicians_Providers_Nurses_2023.pdf', 'US military guide'),
  S('calcium', 'Calcium gluconate injection label. DailyMed', 2024, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=13d7cfc9-ff7a-437e-8c21-d9709ac07d48'),
  S('cacl', 'Calcium chloride 10% injection label. American Regent', 2024, 'https://americanregent.com/media/3g1br4ah/10-calcium-chloride-insert-rq1071-a-rev-03-2024.pdf'),
  S('abc', 'Nunez TC and others. Early prediction of massive transfusion in trauma (ABC score). J Trauma 2009', 2009, 'https://doi.org/10.1097/TA.0b013e3181961c35', 'abstract only'),
  S('citrate', 'Citrate content of blood components and calcium loss in trauma. Transfusion 2024', 2024, 'https://doi.org/10.1111/trf.18029', 'abstract only'),
  S('andexxa', 'FDA. Revocation of the Andexxa biologics license. Federal Register 2026', 2026, 'https://public-inspection.federalregister.gov/2026-24603.pdf'),
  S('kcentra', 'Kcentra (4-factor prothrombin complex concentrate) label. FDA', 2023, 'https://www.fda.gov/media/85512/download'),
  S('acc2020', 'Tomaselli GF and others. ACC expert consensus pathway on bleeding with oral anticoagulants. J Am Coll Cardiol 2020', 2020, 'https://www.jacc.org/doi/10.1016/j.jacc.2020.04.053'),
  S('praxbind', 'Praxbind (idarucizumab) label', 2023, 'https://www.drugs.com/pro/praxbind.html'),
  S('protamine', 'Protamine sulfate injection label', 2023, 'https://www.drugs.com/pro/protamine-sulfate-injection.html'),
  S('tension', 'Merck Manual Professional. Tension pneumothorax', 2025, 'https://www.merckmanuals.com/professional/injuries-poisoning/thoracic-trauma/pneumothorax-tension'),
  S('hemothorax', 'Merck Manual Professional. Hemothorax', 2025, 'https://www.merckmanuals.com/professional/injuries-poisoning/thoracic-trauma/hemothorax'),
  S('bci', 'Clancy K and others. Screening for blunt cardiac injury: EAST guideline. J Trauma Acute Care Surg 2012', 2012, 'https://doi.org/10.1097/TA.0b013e318270193a', 'abstract only'),
  S('aorta', 'Fox N and others. Blunt traumatic aortic injury: EAST guideline. J Trauma Acute Care Surg 2015', 2015, 'https://doi.org/10.1097/TA.0000000000000470', 'abstract only'),
  S('nexuschest', 'Rodriguez RM and others. NEXUS Chest validation. JAMA Surg 2013', 2013, 'https://doi.org/10.1001/jamasurg.2013.2757', 'abstract only'),
  S('ribs', 'Bulger EM and others. Rib fractures in the elderly. J Trauma 2000', 2000, 'https://doi.org/10.1097/00005373-200006000-00007', 'abstract only'),
  S('pecabd', 'Holmes JF and others. Children at very low risk of clinically important blunt abdominal injuries (PECARN). Ann Emerg Med 2013', 2013, 'https://doi.org/10.1016/j.annemergmed.2012.11.009', 'abstract only'),
  S('pecval', 'Holmes JF and others. PECARN rules for CT in blunt abdominal or minor head trauma: validation. Lancet Child Adolesc Health 2024', 2024, 'https://doi.org/10.1016/S2352-4642(24)00029-4', 'abstract only'),
  S('seatbelt', 'Borgialli DA and others. Seat belt sign and intra-abdominal injuries in children. Acad Emerg Med 2014', 2014, 'https://doi.org/10.1111/acem.12506', 'abstract only'),
  S('apsa', 'Williams RF and others. Updated APSA guidelines for blunt liver and spleen injuries. J Pediatr Surg 2023', 2023, 'https://researchexperts.utmb.edu/en/publications/updated-apsa-guidelines-for-the-management-of-blunt-liver-and-spl/', 'summary of the abstract'),
  S('chmn', 'Children’s Minnesota. Solid organ injury management guideline', 2023, 'https://www.childrensmn.org/references/cds/solid-organ-injury-management-guideline.pdf', 'hospital guideline'),
  S('pelvis', 'Coccolini F and others. Pelvic trauma: WSES classification and guidelines. World J Emerg Surg 2017', 2017, 'https://doi.org/10.1186/s13017-017-0117-6'),
  S('aua', 'American Urological Association. Urotrauma guideline, amended 2020', 2020, 'https://www.auanet.org/guidelines/guidelines/urotrauma-guideline'),
  S('pechead', 'Kuppermann N and others. Children at very low risk of clinically important brain injuries (PECARN). Lancet 2009', 2009, 'https://doi.org/10.1016/S0140-6736(09)61558-0', 'abstract only'),
  S('pecrisk', 'WikEM. PECARN head trauma rule: risk at each branch', 2026, 'https://wikem.org/wiki/PECARN_head_trauma_rule', 'secondary summary of the 2009 paper'),
  S('observe', 'Nigrovic LE and others. Observation and CT use after blunt head trauma in children. Pediatrics 2011', 2011, 'https://doi.org/10.1542/peds.2010-3373', 'abstract only'),
  S('scalp', 'Dayan PS and others. Isolated scalp hematomas under 24 months. Ann Emerg Med 2014', 2014, 'https://doi.org/10.1016/j.annemergmed.2014.02.003', 'abstract only'),
  S('ctcancer', 'UC Davis Health. Imaging radiation and brain tumors in children (Miglioretti DL and others, JAMA 2026)', 2026, 'https://health.ucdavis.edu/news/headlines/children-exposed-to-more-radiation-from-medical-scans-may-face-higher-brain-tumor-risk/2026/11', 'news release by the authors’ university'),
  S('cthead', 'Stiell IG and others. Canadian CT Head Rule and New Orleans Criteria compared. JAMA 2005', 2005, 'https://jamanetwork.com/journals/jama/article-abstract/201596', 'abstract only'),
  S('cchr', 'American Family Physician. Canadian CT head rule (summary of Stiell, Lancet 2001)', 2001, 'https://www.aafp.org/afp/2001/1201/p1886a.html', 'summary'),
  S('acep', 'Valente JH and others. ACEP clinical policy: adults with mild traumatic brain injury. Ann Emerg Med 2023', 2023, 'https://doi.org/10.1016/j.annemergmed.2023.01.014'),
  S('acstbi', 'American College of Surgeons. Best practices guidelines: management of traumatic brain injury', 2024, 'https://ww2.facs.org/media/vgfgjpfk/best-practices-guidelines-traumatic-brain-injury.pdf'),
  S('prehosp', 'Lulla A and others. Prehospital guidelines for traumatic brain injury, 3rd edition. Prehosp Emerg Care 2023', 2023, 'https://doi.org/10.1080/10903127.2023.2187905'),
  S('btf', 'Brain Trauma Foundation. Severe traumatic brain injury, 4th edition, executive summary', 2016, 'https://braintrauma.org/s/Management_of_Severe_TBI_ExecSmry_4th_Edition.pdf'),
  S('big', 'Joseph B and others. The BIG (brain injury guidelines) project. J Trauma Acute Care Surg 2014', 2014, 'https://doi.org/10.1097/TA.0000000000000161', 'abstract only'),
  S('sport', 'Patricios JS and others. Consensus statement on concussion in sport, Amsterdam 2022. Br J Sports Med 2023', 2023, 'https://doi.org/10.1136/bjsports-2023-106898'),
  S('cdcmtbi', 'Lumba-Brown A and others. CDC guideline on mild traumatic brain injury among children. JAMA Pediatr 2018', 2018, 'https://doi.org/10.1001/jamapediatrics.2018.2853'),
  S('exercise', 'Leddy JJ and others. Rest and exercise early after sport-related concussion. Br J Sports Med 2023', 2023, 'https://doi.org/10.1136/bjsports-2022-106676', 'abstract only'),
  S('florida', 'Florida Legislature. HB 291 (2012), youth athletes: concussion and head injury', 2012, 'https://flsenate.gov/Session/Bill/2012/291/BillText/er/PDF'),
  S('nexus', 'Hoffman JR and others. Clinical criteria to rule out cervical spine injury (NEXUS). N Engl J Med 2000', 2000, 'https://doi.org/10.1056/NEJM200007133430203', 'abstract only'),
  S('ccr', 'Stiell IG and others. The Canadian C-spine rule. JAMA 2001', 2001, 'https://doi.org/10.1001/jama.286.15.1841', 'abstract only'),
  S('ccrdef', 'Canadian C-spine rule figure and definitions. CMAJ 2010', 2010, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2917929/', 'figure caption'),
  S('pecneck', 'Leonard JC and others. PECARN cervical spine prediction rule for children. Lancet Child Adolesc Health 2024', 2024, 'https://doi.org/10.1016/S2352-4642(24)00104-4'),
  S('smr', 'ACS Committee on Trauma, ACEP and NAEMSP. Spinal motion restriction in the trauma patient: joint position statement', 2018, 'https://www.ena.org/sites/default/files/2025-08/Spinal%20Motion%20Restriction%20in%20the%20Trauma%20Patient.pdf'),
  S('aomap', 'AO Spine and Praxis guidelines for acute spinal cord injury: overview. Global Spine J 2024', 2024, 'https://doi.org/10.1177/21925682231189928'),
  S('cord', 'Merck Manual Professional. Spinal trauma', 2025, 'https://www.merckmanuals.com/professional/injuries-poisoning/spinal-trauma/spinal-trauma'),
  S('neurogenic', 'StatPearls. Neurogenic shock', 2025, 'https://www.statpearls.com/point-of-care/28979'),
  S('bcvi', 'Kim DY and others. Blunt cerebrovascular injury: EAST guideline. J Trauma Acute Care Surg 2020', 2020, 'https://doi.org/10.1097/TA.0000000000002668', 'abstract only'),
  S('denver', 'Screening criteria for blunt cerebrovascular injury, table 1 (PMC7306436)', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7306436/', 'table only'),
  S('childfilm', 'Yamamoto LG. Cervical spine malalignment: true or pseudosubluxation? University of Hawaii', 1994, 'https://www.hawaii.edu/medicine/pediatrics/pemxray/v1c05.html', 'teaching page'),
  S('rsna', 'Lustrin ES and others. Pediatric cervical spine: normal anatomy, variants and trauma. RadioGraphics 2003', 2003, 'https://doi.org/10.1148/rg.233025121', 'abstract and figure captions only'),
];

/* ───────────── 1. trauma-survey ───────────── */
const survey: Topic = {
  id: 'trauma-survey', name: 'The first five minutes of trauma', short: 'Trauma survey', pillar: 'trauma', hue: 215, icon: 'Shield',
  oneLiner: 'x, A, B, C, D, E: find what kills first, fix it on the spot, look again.',
  bigIdeas: [
    'The order is the order of death: a spurting limb artery kills before a blocked airway, and a blocked airway before a brain bleed.',
    'Treat each killer when you find it. The survey stops at the problem and restarts after the fix.',
    'A normal blood pressure rules nothing out. Heart rate, skin, breathing and mental state change first, most of all in children.',
    'The primary survey uses hands, eyes, a monitor, a chest film, a pelvic film and an ultrasound probe. CT comes after it.',
    'If the patient needs a center you are not, start the transfer call now. A scan that delays the transfer helps nobody.',
  ],
  tools: ['survey-run', 'field-triage'],
  facts: [
    F('The words', '- Primary survey: a fixed, repeated search for injuries that kill in minutes, each treated when found.\n- Resuscitation: the treatment given during that survey.\n- Adjuncts: monitor, chest and pelvic film, eFAST, blood gas, type and crossmatch.\n- Secondary survey: head-to-toe exam plus history, once the patient responds to treatment.\n- Tertiary survey: a repeat full exam within a day to catch missed fractures and tendon injuries.\n- Major trauma: injury that threatens life or limb and needs a trauma center.', ['atls11', 'triage']),
    F('x comes first', 'The 11th ATLS edition (2025) puts x, exsanguinating external bleeding, before the airway. Look for blood on the floor, in the clothes and under the patient. Direct pressure, then a tourniquet on a limb, packing in the groin, armpit or neck, and a binder for a suspected unstable pelvis. Details: [[bleeding]].', ['atls11', 'atlssum'], { updated: 'Updated 2025' }),
    F('What each letter kills with', '- A: obstruction by blood, vomit, tongue, swelling or a broken larynx.\n- B: tension pneumothorax, open pneumothorax, massive hemothorax, flail chest with contusion.\n- C: blood loss into chest, belly, pelvis, thighs or floor; cardiac tamponade.\n- D: a brain bleed with a rising pressure; low glucose that mimics it.\n- E: hypothermia, and the wound on the back that nobody saw.', ['tension', 'hemothorax', 'atlssum']),
    F('Ask one question', '“What is your name and what happened?” A clear answer in a normal voice tells you that the airway is open, breath is enough to speak, and the brain gets enough blood to think. Hoarse or noisy speech, two-word answers or no answer send you to A, B or D at once. For airway drugs and technique see Intubation.', ['atls11']),
    F('Red field criteria: vital signs', '- Any age: cannot follow commands (motor GCS below 6), breathing under 10 or over 29, respiratory distress, SpO2 under 90% on room air.\n- 0 to 9 years: systolic pressure under 70 + 2 x age.\n- 10 to 64 years: systolic under 90, or heart rate above systolic pressure.\n- 65 and over: systolic under 110, or heart rate above systolic pressure.\nOne red item sends the patient to the highest-level center the region has.', ['triage']),
    F('Red field criteria: injuries', '- Penetrating wound of head, neck, torso or upper arm and thigh\n- Skull deformity or suspected skull fracture\n- Suspected spine injury with new weakness or numbness\n- Unstable or deformed chest wall\n- Suspected pelvic fracture\n- Two or more broken long bones above elbow or knee\n- Crushed, degloved, mangled or pulseless limb\n- Amputation above wrist or ankle\n- Bleeding that needs a tourniquet or packing', ['triage']),
    F('Yellow field criteria', 'Ejection, death in the same compartment, intrusion over 12 inches at the seat (over 18 anywhere), an unrestrained child under 10, a rider thrown from a vehicle, a pedestrian or cyclist run over or thrown, a fall over 10 feet. Plus judgment: a low fall with head impact at age 5 or under or 65 and over, anticoagulants, suspected abuse, pregnancy over 20 weeks, burns with trauma. Go to a trauma center, which need not be the highest level.', ['triage']),
    F('Children: what is different', '- A big head and lax neck: head injury is common and the spine breaks high.\n- Soft ribs: the lung bruises under a normal rib cage. A broken rib in a child means a lot of force.\n- Liver and spleen sit below the ribs and are exposed.\n- Pressure stays normal until late ([[bleeding]]).\n- A large surface for the weight: heat loss is fast, so warm the room and the fluids.\nUse a length-based tape for size and doses, and let a parent stay.', ['childblood', 'pecneck', 'triage']),
    F('Shock index in children (SIPA)', 'Heart rate divided by systolic pressure. Too high: over 1.22 at 4 to 6 years, over 1.0 at 7 to 12, over 0.9 at 13 to 16. It was built in 543 children with blunt trauma and an injury severity score above 15. A high value picks out children more likely to need blood; a normal value does not clear the child.', ['sipa']),
    F('Pregnancy', 'After about 20 weeks the uterus presses on the vena cava: tilt the whole body 25 to 30 degrees to the left or push the uterus over by hand. Blood volume is up by 30 to 50%, so signs of loss come late and the fetus suffers first. Treat the mother first. After she is stable: at least 4 hours of contraction and heart-rate monitoring, 24 hours if there are 6 or more contractions in 4 hours, and a Kleihauer-Betke test in major trauma. Rh-negative mothers get Rh immune globulin.', ['preg']),
    F('Older adults', 'A systolic pressure under 110 counts as low from age 65. Beta blockers hide tachycardia, anticoagulants turn a low fall into a brain bleed, and three broken ribs can end in pneumonia. Triage by age and drugs, not by how bad the crash looked.', ['triage', 'ribs']),
    F('Adjuncts, and whole-body CT', 'eFAST finds chest injury well (sensitivity 96%) and belly injury less well (68%). A positive scan in an unstable patient sends them to the operating room; a negative one does not clear the belly ([[pocus-trauma]]). Immediate whole-body CT did not lower deaths against selective CT in REACT-2 (16% in both arms, adults with severe trauma), so scan by findings when the patient allows it.', ['fast', 'react2']),
    F('Thoracotomy in the ED', 'EAST reviewed 10,238 patients who arrived without a pulse. Survival was 21.3% after a penetrating chest wound with signs of life, 8.3% without them, 4.6% after blunt injury with signs of life and 0.7% without. Strong advice for the first group, conditional for the middle ones, against for the last. It needs a surgeon who can finish the operation.', ['edt']),
  ],
  traps: [
    'Moving on to B because the pressure is normal while a scalp or groin wound soaks the sheet.',
    'Waiting for a chest film when the patient is hypotensive with no breath sounds on one side.',
    'Forgetting to roll the patient and look at the back, armpits and perineum.',
    'Undressing a small child and leaving the child bare under a cold air vent.',
    'Repeating a full set of CTs before calling the center that will operate.',
    'Reading a heart rate of 80 as calm in a patient who takes a beta blocker.',
  ],
};
const surveyQ: Question[] = [
  Q('trauma-survey', 1, 'A 29-year-old motorcyclist arrives with a mangled left thigh. Bright blood pumps through the dressing. He groans, breathes 28 times a minute and has a pulse of 134. What is the first action?', ['High-flow oxygen through a tight mask', 'Two large intravenous lines', 'Jaw thrust and suction', 'A tourniquet high on the thigh', 'Pelvic film and eFAST'], 3, 'Arterial limb bleeding is x in xABCDE and empties the circulation before the airway fails, so it is stopped first. Oxygen, lines and jaw thrust all follow within the next minute, handed to other team members. Imaging waits until the bleeding you can see has stopped.', ['atls11', 'atlssum']),
  Q('trauma-survey', 2, 'Paramedics call about a 6-year-old hit by a car. Systolic pressure is 78, heart rate 150, SpO2 96%, and he follows commands. Which statement fits the 2021 field triage guideline?', ['Red: his systolic is under 82', 'Yellow: pressure is normal for his age', 'Red only if his GCS falls under 13', 'Local hospital: he follows commands', 'Yellow: pedestrian injuries are always yellow'], 0, 'For ages 0 to 9 the red limit is a systolic pressure under 70 + 2 x age, here 82, so 78 is red and he goes to the highest-level pediatric-capable center. Being struck by a car is a yellow criterion on its own, but one red criterion outranks it. The mental status limit is the motor score, not a total of 13.', ['triage']),
  Q('trauma-survey', 3, 'A 71-year-old man fell down four stairs. Systolic pressure is 104, heart rate 76, and he takes metoprolol. Which reading of these numbers is right?', ['Normal, because his pulse stays under 100', 'Low pressure at his age', 'Compensated only if lactate is raised', 'Normal, because systolic is over 90'], 1, 'From 65 years the field triage limit is 110, so 104 is a red criterion. The pulse of 76 is no comfort, because the beta blocker blocks the response to blood loss. The limit of 90 belongs to patients aged 10 to 64.', ['triage']),
  Q('trauma-survey', 4, 'A woman at 32 weeks lies flat on a board after a crash. Pressure is 84/50, pulse 118, and she has no visible bleeding. Two lines are in and blood is ordered. What else should happen in the next seconds?', ['Emergency cesarean delivery at once', 'Kleihauer-Betke test before other steps', 'Push the uterus to the left or tilt her', 'Head-down position to raise the pressure', 'Fetal ultrasound before any treatment'], 2, 'The uterus compresses the vena cava when she lies flat; displacing it by hand or tilting her 25 to 30 degrees to the left restores venous return within seconds. Cesarean delivery is for arrest without return of circulation at 4 to 5 minutes, not for hypotension that has a simple fix. The Kleihauer-Betke test and fetal monitoring follow once the mother is stable.', ['preg']),
  Q('trauma-survey', 5, 'A 5-year-old has blunt trauma, heart rate 150 and systolic pressure 104. What is his shock index and what does it mean?', ['0.69, normal for a boy of his age', '1.44, over the cutoff', '1.44, below the cutoff of 1.5', '1.04, borderline for any child'], 1, 'Shock index is heart rate over systolic pressure: 150 / 104 = 1.44, above the SIPA cutoff of 1.22 for ages 4 to 6. He is losing blood until shown otherwise, although his pressure is normal. The inverse ratio, 0.69, is a common slip and would falsely reassure.', ['sipa']),
  Q('trauma-survey', 6, 'A 24-year-old collapses in the ambulance bay after a stab wound beside the sternum. He has electrical activity at 40 and moves his arm, then loses his pulse. A trauma surgeon is present. What does EAST advise?', ['Compressions for 10 minutes, then stop', 'Emergency department thoracotomy', 'CT angiography of the chest first', 'No thoracotomy, since survival is under 1%'], 1, 'Penetrating chest injury with signs of life and recent loss of pulse has the best outcome of all groups, 21.3% survival, and EAST strongly recommends thoracotomy. The figure of 0.7% belongs to blunt trauma without signs of life. CT has no place in a patient without a pulse.', ['edt']),
  Q('trauma-survey', 7, 'A community hospital receives a stable 40-year-old with an open skull fracture. The trauma center is 50 minutes away. The scanner is free in 40 minutes. What is the best plan?', ['Call and transfer now, sending images later', 'Scan the head, then decide on transfer', 'Scan head, neck, chest and belly, then call', 'Admit locally and repeat the exam hourly'], 0, 'He already has a reason for transfer: a suspected skull fracture is a red criterion and needs a neurosurgical center. A scan that does not change the destination only costs time and is often repeated. Scanning first makes sense only when it changes what you do before departure or causes no delay.', ['triage']),
];
const surveyC = C('trauma-survey', [
  ['xABCDE', 'eXsanguinating bleeding, Airway (with neck protection), Breathing, Circulation, Disability, Exposure and warmth. ATLS 11, 2025.'],
  ['Red triage: low systolic pressure by age', '0 to 9 years: under 70 + 2 x age. 10 to 64: under 90. 65 and over: under 110.'],
  ['Red triage: respiratory and mental limits, any age', 'Rate under 10 or over 29, SpO2 under 90% on room air, distress, or motor GCS under 6.'],
  ['Adult red triage sign that needs only the monitor', 'Heart rate higher than systolic pressure (age 10 and over).'],
  ['SIPA cutoffs', 'Heart rate / systolic pressure over 1.22 (4 to 6 y), over 1.0 (7 to 12 y), over 0.9 (13 to 16 y).'],
  ['Fall height that is a yellow criterion', 'Over 10 feet, at any age.'],
  ['Secondary survey: when?', 'After the primary survey is complete and the patient is responding to treatment.'],
  ['Pregnant trauma patient over 20 weeks, first extra step', 'Displace the uterus left by hand or tilt the whole body 25 to 30 degrees.'],
  ['ED thoracotomy: best and worst group', 'Best: penetrating chest with signs of life, 21.3% survive. Worst: blunt without signs of life, 0.7%.'],
  ['Whole-body CT versus selective CT (REACT-2)', 'In-hospital deaths 16% in both arms; adults with severe trauma.'],
]);
const surveyCases: CaseFile[] = [
  { id: 'case-trauma-survey-1', topic: 'trauma-survey', title: 'The quiet cyclist', setting: 'Level II trauma center, evening. Ana, 8 years old, 25 kg, brown skin, was thrown from her bike by a car.', src: ['tm-triage', 'tm-sipa', 'tm-fast', 'tm-pecabd', 'tm-childblood'], takeaway: 'In a child the pulse and the skin speak first. A shock index above the age cutoff with a normal pressure is blood loss until proved otherwise.',
    steps: [
      { prompt: 'She says her name in a small voice. No blood on the clothes. Your first survey numbers are up.', data: data([['HR', '148', 'high'], ['BP', '100/70'], ['RR', '30', 'high'], ['SpO2', '97% on air'], ['Palms and gums', 'pale, cool; capillary refill 4 s', 'high']]), choices: [
        { text: 'Reassuring: the pressure is normal for a child of 8 years', feedback: 'Pressure is the last sign to change in a child. Look at the pulse, the skin and the refill time.' },
        { text: 'Shock with a normal pressure', correct: true, feedback: 'Right. Shock index is 148 / 100 = 1.48, above the cutoff of 1.0 for ages 7 to 12, and the skin agrees. On brown skin, read pallor at the palms, gums and conjunctivae.' },
        { text: 'Pain and fear explain all of it, so give analgesia and watch', feedback: 'Pain raises the pulse, but it does not make refill 4 seconds. Treat the pain and look for blood.' },
      ] },
      { prompt: 'Airway open, breath sounds equal. You suspect bleeding you cannot see. Where can it be?', choices: [
        { text: 'Chest, belly, pelvis, thighs, or the scene', correct: true, feedback: 'Right. Five places. A chest film, a pelvic look, an eFAST and a hand on each thigh cover four; ask the crew about the fifth.' },
        { text: 'Inside the skull, since she was thrown from a bike', feedback: 'An 8-year-old with closed fontanelles does not go into shock from blood in the head. Look for a second injury.' },
        { text: 'The spine', feedback: 'Neurogenic shock gives a slow pulse and warm skin, the opposite of this child.' },
      ] },
      { prompt: 'eFAST shows no free fluid. She has a handlebar mark under the left ribs and flinches when you touch it.', data: data([['HR after 10 mL/kg fluid', '140', 'high'], ['BP', '98/66'], ['Hemoglobin', '11.2 g/dL']]), choices: [
        { text: 'The negative scan clears the belly, so observe', feedback: 'In children ultrasound finds only about 63% of thoracoabdominal injuries. A negative scan cannot overrule this exam.' },
        { text: 'Ask for blood, call surgery, CT with contrast if she holds', correct: true, feedback: 'Right. Abdominal wall trauma and tenderness are both PECARN risk items, and she has not settled with fluid. An early hemoglobin near normal means nothing, since whole blood was lost.' },
        { text: 'Repeat the eFAST and the hemoglobin in 2 hours and decide then', feedback: 'Serial scans help a stable child. She is not stable.' },
      ] },
      { prompt: 'During the CT ride her pressure drops to 78/40.', data: data([['HR', '165', 'high'], ['BP', '78/40', 'low'], ['Limit for 8 y', '86']]), choices: [
        { text: 'Finish the scan first: it takes only 4 minutes more', feedback: 'A crash in the scanner is hard to treat. Go back to where you can act.' },
        { text: 'Turn back, transfuse, and call for the operating room', correct: true, feedback: 'Right. Below 70 + 2 x 8 = 86 she is decompensated and has lost a large part of her roughly 1,750 mL. Give red cells, plasma and platelets by weight.' },
        { text: 'Give another 20 mL/kg of saline and go on', feedback: 'More salt water dilutes clotting factors and cools her. She needs blood and a surgeon.' },
      ] },
    ] },
  { id: 'case-trauma-survey-2', topic: 'trauma-survey', title: 'Four stairs', setting: 'Community ED. Mr. Boateng, 74, dark brown skin, slipped on the stairs. He takes metoprolol and apixaban.', src: ['tm-triage', 'tm-ribs', 'tm-acep', 'tm-acc2020'], takeaway: 'Age, a beta blocker and an anticoagulant turn a small fall into major trauma. Decide the destination early.',
    steps: [
      { prompt: 'He sits up and jokes. The nurse asks whether he can go to the fast track.', data: data([['HR', '72'], ['BP', '106/60', 'low'], ['RR', '24', 'high'], ['SpO2', '92%', 'low'], ['GCS', '15']]), choices: [
        { text: 'Fast track: GCS is 15 and he is talking and joking', feedback: 'His pressure is under the limit for his age, his breathing is fast and his saturation is low.' },
        { text: 'Resuscitation room: pressure is under 110 at age 74', correct: true, feedback: 'Right. Systolic under 110 is a red criterion from 65, and metoprolol hides the pulse response.' },
        { text: 'Waiting room with a repeat set in 1 hour', feedback: 'An hour is long when an anticoagulated man may be bleeding.' },
      ] },
      { prompt: 'The left chest is tender with crepitus. Film: fractures of ribs 5 to 8, no air, a blunted left base.', choices: [
        { text: 'Oral analgesia and home with a breathing exercise sheet', feedback: 'At 65 and over, rib fractures carried 22% mortality in the Harborview series, and each extra rib raised the risk of death by 19%.' },
        { text: 'Admit, regional block, watch the hemothorax', correct: true, feedback: 'Right. Four fractures at 74 with a small hemothorax on apixaban needs monitored care and strong regional pain relief so that he can cough.' },
        { text: 'Chest strapping to stop the ribs moving', feedback: 'Strapping limits breathing and leads to collapse and pneumonia.' },
      ] },
      { prompt: 'He mentions that his head hit the wall. He remembers it all and has no headache.', choices: [
        { text: 'No scan, since he did not pass out', feedback: 'The Canadian rule was not built for people on anticoagulants, and age 65 alone is a high-risk item in it.' },
        { text: 'Head CT now', correct: true, feedback: 'Right. Age and apixaban are enough reason. If the scan and exam are normal, ACEP does not advise routine repeat CT for the anticoagulant alone.' },
        { text: 'Two head CTs 12 hours apart, whatever the first shows', feedback: 'Delayed bleeds are uncommon and rarely need surgery; ACEP advises against routine repeat scans after a normal CT and exam.' },
      ] },
      { prompt: 'CT: a 9 mm acute subdural with 4 mm shift. Your hospital has no neurosurgeon.', choices: [
        { text: 'Reverse, call the neurosurgical center, transfer now', correct: true, feedback: 'Right. Four-factor prothrombin complex concentrate is the US option for apixaban now that andexanet is gone. Send the images electronically while the crew loads.' },
        { text: 'Repeat the CT in 6 hours and transfer if it grows', feedback: 'The bleed is already large enough for transfer. Waiting for growth on apixaban costs brain.' },
        { text: 'Transfer first and let the receiving team handle the reversal', feedback: 'The transfer takes time and the drug works all the way. Reverse before departure.' },
      ] },
    ] },
];

/* ───────────── 2. bleeding ───────────── */
const bleeding: Topic = {
  id: 'bleeding', name: 'Bleeding to death', short: 'Bleeding', pillar: 'trauma', hue: 0, icon: 'Droplets',
  oneLiner: 'Stop the hole, replace blood with blood, keep it warm, and feed it calcium.',
  bigIdeas: [
    'Pressure falls late: after about 30% loss in a healthy adult and later still in a child.',
    'Stopping the bleeding is the treatment. Everything in the bag only buys time for hands, tourniquet, binder, embolization or surgery.',
    'Blood in near-equal parts, little salt water. Every liter of crystalloid thins the clotting factors and cools the patient.',
    'Tranexamic acid works early: give it within 3 hours or not at all.',
    'Citrate in every bag binds calcium. Low calcium weakens the heart and the clot together.',
    'Accept a systolic of 80 to 90 until the bleeding stops, except when the brain is injured.',
  ],
  tools: ['hemorrhage-lab', 'mtp-lab', 'reversal-table'],
  facts: [
    F('The words', '- Hemorrhagic shock: blood loss so large that tissue does not get enough oxygen.\n- Massive transfusion: classically 10 or more red cell units in 24 hours; in children more than 40 mL/kg of blood products.\n- Damage control resuscitation: early blood in balanced ratio, low pressure target, warmth and calcium, with surgery limited to stopping bleeding.\n- Trauma coagulopathy: poor clotting that starts with the injury itself, before dilution.\n- Lethal triad: cold, acid, not clotting. Add low calcium and it is a diamond.', ['childblood', 'atls11', 'euro']),
    F('Classes of blood loss', 'For a 70 kg adult with about 5 L:\n- I: up to 15% (750 mL). Few signs.\n- II: 15 to 30% (to 1,500 mL). Pulse over 100, narrow pulse pressure, anxious.\n- III: 30 to 40% (to 2,000 mL). Pulse over 120, pressure falls, confused.\n- IV: over 40%. Pulse over 140, then slow; drowsy, cold.\nReal patients break the table: trust the trend and the injury.', ['classes']),
    F('Children hide it longer', 'A child has about 70 mL/kg of blood, a young infant 80 to 90 mL/kg. A 10 kg toddler holds 700 mL: a soaked towel is a large share. Tachycardia, cool skin, slow refill and a narrow pulse pressure come first. Low pressure is late and means that arrest is near. Read SIPA in [[trauma-survey]].', ['childblood', 'sipa']),
    F('Who else hides it', '- Beta blocker or pacemaker: the pulse stays at 70.\n- Pregnancy: 30 to 50% more blood, so signs come late while the placenta is starved.\n- Athletes: a pulse of 90 may be double the normal one.\n- Older adults with hypertension: 110 may be shock.', ['preg', 'triage']),
    F('Stop what you can reach', '- Press hard on the exact point.\n- Limb: tourniquet above the wound, tight until bleeding and the distal pulse stop; write the time; a second one above it if blood still comes.\n- Groin, armpit, neck: pack the wound to the bottom with gauze and hold pressure.\n- Pelvis: a binder over the greater trochanters ([[torso-trauma]]).\n- Scalp: staples or a running stitch. In a small child a scalp wound can cause shock.', ['atlssum', 'euro', 'pelvis']),
    F('Pressure target', 'Until the bleeding is controlled: systolic 80 to 90, a present radial pulse and a patient who answers. With brain injury this is wrong: aim for a systolic of at least 110, or a mean pressure of at least 80 when GCS is 8 or less. For children no trial supports a low target, so keep the normal pressure for age.', ['euro', 'prehosp', 'jts'], { varies: true }),
    F('Blood in equal parts', 'PROPPR (680 adults) compared 1:1:1 with 1:1:2 plasma, platelets and red cells. Death at 24 hours was 12.7% against 17.0% (difference -4.2 points, 95% CI -9.6 to 1.1): not a proven gain. Death from bleeding was lower, 9.2% against 14.6%. In PROMMTT (observational) ratios under 1:2 went with 3 to 4 times the early deaths. Under 30 kg, one published protocol gives red cells 30, plasma 20 and platelets 20 mL/kg.', ['proppr', 'prommtt', 'childblood']),
    F('Whole blood: two large trials', 'Low-titer group O whole blood is quick and simple, and ATLS 11 allows it. Two 2026 trials of up to 2 units before hospital found no survival gain over components. SWiFT: death or massive transfusion 48.7% against 47.7%. TOWAR: 30-day death 25.9% against 20.5%, adjusted odds ratio 1.24 (0.87 to 1.76). Use what you can hang fastest. More on products: Transfusion Master.', ['swift', 'towar', 'atlssum'], { updated: 'New trials 2026' }),
    F('Tranexamic acid', '- Adult: 1 g IV over 10 minutes, then 1 g over 8 hours, started within 3 hours of injury. Within the first hour is best; after 3 hours deaths from bleeding went up (relative risk 1.44, 1.12 to 1.84).\n- Child: 15 mg/kg (max 1 g) over 10 minutes, then 2 mg/kg/h.\nCRASH-2 (20,211 adults): death 14.5% against 16.0%, relative risk 0.91 (0.85 to 0.97). PATCH (2023) showed no gain in good recovery at 6 months. The US military gives 2 g at once.', ['euro', 'crash2', 'crash2time', 'patch', 'txachild', 'jts'], { varies: true }),
    F('Calcium', 'One unit of plasma carries about 5 mmol of citrate, a red cell unit 1.3, whole blood 7.4. Keep ionized calcium at 1.1 to 1.3 mmol/L. The military rule is 1 g of calcium after the first unit and after every 4 units. 10 mL of 10% calcium chloride holds 270 mg of elemental calcium (6.8 mmol), three times that of 10 mL of calcium gluconate (93 mg, 2.3 mmol). Chloride burns small veins. Never run calcium in the blood line.', ['citrate', 'euro', 'jts', 'calcium', 'cacl']),
    F('Who needs the big pack?', 'ABC score, one point each: penetrating injury, systolic 90 or less on arrival, pulse 120 or more on arrival, positive FAST. Two or more: 75% sensitive and 86% specific for massive transfusion in adults. Do not wait for the score when you see the bleeding. The score was built in adults and misses many children.', ['abc']),
    F('Targets while it runs', 'Hemoglobin 7 to 9 g/dL, platelets over 50,000 (over 100,000 with brain injury), fibrinogen over 1.5 g/L with 3 to 4 g given when it is low, temperature 36 to 37 °C (97 to 99 °F). Cryoprecipitate given blind to everyone did not help (CRYOSTAT-2: 28-day death 25.3% against 26.1%). A balloon in the aorta (REBOA) placed in the ED did worse than standard care in UK-REBOA: 90-day death 54% against 42%.', ['euro', 'cryostat', 'reboa']),
    F('Reversal in 2026', '- Warfarin: 4-factor concentrate 25, 35 or 50 units/kg for INR 2 to under 4, 4 to 6, over 6 (max 2,500, 3,500, 5,000 units) plus vitamin K, up to 10 mg IV over 15 to 30 minutes.\n- Apixaban, rivaroxaban, edoxaban: 4-factor concentrate, 2,000 units is a reasonable fixed dose (off label).\n- Dabigatran: idarucizumab 5 g IV.\n- Heparin: protamine 1 mg per 100 units, max 50 mg, slowly.\nAndexanet is gone: the FDA revoked its license effective December 23, 2025.', ['kcentra', 'acc2020', 'praxbind', 'protamine', 'andexxa'], { updated: 'Updated 2026' }),
  ],
  traps: [
    'Calling a hemoglobin of 13 normal in the first hour. Whole blood was lost, so the concentration has not changed yet.',
    'Pouring in 3 liters of saline to reach a normal pressure and washing the clot away.',
    'Giving tranexamic acid at 5 hours because it “cannot hurt”. Late treatment gave more deaths from bleeding in CRASH-2 analyses.',
    'A tourniquet that is only tight enough to stop the veins: the limb bleeds more.',
    'Six units of blood and no calcium.',
    'Low pressure targets in a patient who also has a head injury.',
  ],
};
const bleedingQ: Question[] = [
  Q('bleeding', 1, 'A 34-year-old, 70 kg, has a pelvic fracture. Pulse 126, pressure 82/54, confused, breathing 32 times a minute. About how much blood is gone?', ['Under 750 mL', 'About 1,000 mL', '1,500 to 2,000 mL', 'More than 3,500 mL'], 2, 'Confusion, a pulse over 120 and a falling pressure fit class III, 30 to 40% of about 5 L. At 1,000 mL (class II) the pressure usually holds. A loss of 3,500 mL is class IV far beyond 40%, with a patient near arrest.', ['classes']),
  Q('bleeding', 2, 'A stabbed 22-year-old arrives 40 minutes after injury with systolic pressure 84, pulse 128 and a positive FAST. What is his ABC score, and what follows?', ['1: wait for the first hemoglobin', '2: type and screen only', '3: observe for a falling lactate', '4: activate massive transfusion'], 3, 'Penetrating injury, systolic of 90 or less, pulse of 120 or more and positive FAST make 4 of 4; the cutoff is 2. The first hemoglobin does not fall for hours, so waiting for it costs time. The score had 75% sensitivity, so a low value would not have cleared him.', ['abc']),
  Q('bleeding', 3, 'A 20 kg child is bleeding from the liver 1 hour after a crash. What dose of tranexamic acid is used?', ['200 mg over 10 minutes', '300 mg over 10 minutes', '1,000 mg over 10 minutes', '300 mg over 8 hours only'], 1, 'The loading dose in children is 15 mg/kg, here 300 mg, over 10 minutes (maximum 1 g), then 2 mg/kg/h. The 1,000 mg dose is for adults and would be 50 mg/kg here. Giving only a slow infusion delays the effect when the bleeding is at its worst.', ['txachild']),
  Q('bleeding', 4, 'Paramedics bring a 45-year-old whose thigh wound bled for 4 hours at a remote cabin. He is pale, and the wound is now controlled. Someone draws up tranexamic acid. What do you say?', ['Give 1 g: later is still useful', 'Give 2 g to make up for lost time', 'Do not give it: past 3 hours', 'Give half the dose, more slowly'], 2, 'The benefit exists within 3 hours of injury, and the CRASH-2 analysis by time found more deaths from bleeding when it was started later (4.4% against 3.1%). A bigger or a smaller dose does not change the timing problem. Blood, warmth and calcium still help him.', ['crash2time', 'euro']),
  Q('bleeding', 5, 'After 5 units of red cells and 4 of plasma, a patient has weak pulses, a long QT interval and wounds that ooze again. Ionized calcium is 0.82 mmol/L. What is the best treatment now?', ['Calcium chloride 1 g through a good vein', 'Potassium chloride 20 mmol over an hour', 'Lactated Ringer’s 2 L wide open', 'More plasma, and calcium at the end'], 0, 'Citrate in the products has bound his calcium; both heart and clot need it, so give calcium now, in a line without blood. Ringer’s lactate holds too little calcium to matter and dilutes him. More plasma carries more citrate and makes it worse.', ['citrate', 'jts', 'cacl']),
  Q('bleeding', 6, 'A 63-year-old on apixaban, last dose 5 hours ago, has a spreading retroperitoneal bleed in Florida, December 2026. Which reversal can you order?', ['Andexanet alfa, low-dose regimen', 'Idarucizumab 5 g', '4-factor prothrombin complex', 'Protamine 50 mg'], 2, 'Four-factor concentrate, 2,000 units as a fixed dose, is the reasonable US option for factor Xa inhibitors, although off label. Andexanet left the US market, and its license was revoked effective December 23, 2025. Idarucizumab binds only dabigatran, and protamine works on heparin.', ['acc2020', 'andexxa']),
  Q('bleeding', 7, 'A 30-year-old has a splenic rupture and a severe head injury with GCS 7. His pressure is 88/50 on the way to the operating room. Which target is right?', ['Systolic 80 to 90 until the spleen is out', 'Mean pressure of at least 80', 'Systolic of 60 with a radial pulse', 'Systolic over 160 to protect the brain'], 1, 'Permissive low pressure is for patients without brain injury. With GCS 8 or less the European guideline asks for a mean pressure of at least 80 to keep the brain perfused. A systolic over 160 adds bleeding from the spleen without a benefit for the brain.', ['euro', 'prehosp']),
];
const bleedingC = C('bleeding', [
  ['Class III hemorrhage', '30 to 40% of blood volume (1,500 to 2,000 mL in a 70 kg adult): pulse over 120, pressure falls, confusion.'],
  ['Blood volume by age', 'Term baby to 3 months 80 to 90 mL/kg; older child and adult about 70 mL/kg.'],
  ['Massive transfusion in a child', 'More than 40 mL/kg of blood products in 24 hours.'],
  ['ABC score', 'Penetrating injury, systolic 90 or less, pulse 120 or more, positive FAST. Two or more: activate.'],
  ['Tranexamic acid, adult', '1 g IV over 10 minutes then 1 g over 8 hours, within 3 hours of injury.'],
  ['Tranexamic acid, child', '15 mg/kg (max 1 g) IV over 10 minutes, then 2 mg/kg/h.'],
  ['Lethal triad (diamond)', 'Hypothermia, acidosis, coagulopathy, plus low calcium.'],
  ['Ionized calcium target in bleeding', '1.1 to 1.3 mmol/L.'],
  ['Pressure target before control, no brain injury', 'Systolic 80 to 90 mmHg.'],
  ['Kcentra dose by INR', 'INR 2 to under 4: 25 units/kg. 4 to 6: 35. Over 6: 50. Max 2,500, 3,500, 5,000 units. Weight capped at 100 kg.'],
]);
const bleedingCases: CaseFile[] = [
  { id: 'case-bleeding-1', topic: 'bleeding', title: 'The dirt bike', setting: 'Level I pediatric center. Leo, 13 years, 50 kg, light skin, crashed 35 minutes ago. His left thigh is laid open.', src: ['tm-atlssum', 'tm-txachild', 'tm-jts', 'tm-childblood', 'tm-citrate', 'tm-euro'], takeaway: 'Tourniquet, blood, tranexamic acid, calcium, warmth, surgeon. In that order, within ten minutes.',
    steps: [
      { prompt: 'A towel over the thigh is soaked and dripping. He is pale and asks for water.', data: data([['HR', '142', 'high'], ['BP', '92/70'], ['RR', '30', 'high'], ['SpO2', '98%']]), choices: [
        { text: 'Add more towels on top and wrap them with an elastic bandage', feedback: 'Towels hide the bleeding and spread the pressure. You need point pressure or a tourniquet.' },
        { text: 'Tourniquet above the wound, tight until the pulse stops', correct: true, feedback: 'Right. Write the time. If it still bleeds, place a second one just above the first.' },
        { text: 'Clamp the artery blindly in the wound', feedback: 'Blind clamping crushes nerves and healthy vessels.' },
      ] },
      { prompt: 'The bleeding stops. His blood volume is about 3,500 mL. The pulse is still 138 and he is getting drowsy.', choices: [
        { text: 'Two liters of warm saline, then a hemoglobin', feedback: 'That is 40 mL/kg of fluid without red cells or clotting factors.' },
        { text: 'Red cells, plasma and platelets in near-equal parts', correct: true, feedback: 'Right. At 50 kg the adult unit ratio works. Send type and crossmatch before the first emergency unit when it costs no time.' },
        { text: 'Norepinephrine by a small vein until systolic reaches 120', feedback: 'Squeezing an empty circulation raises the number and lowers the flow.' },
      ] },
      { prompt: 'It is 50 minutes since the crash. Tranexamic acid?', choices: [
        { text: '750 mg over 10 minutes, then 100 mg an hour', correct: true, feedback: 'Right. 15 x 50 = 750 mg, below the 1 g maximum, then 2 mg/kg/h.' },
        { text: '1,500 mg as a push', feedback: 'That is 30 mg/kg, a dose from a pilot trial, and a fast push can drop the pressure.' },
        { text: 'None: the drug has only been approved and tried in adults', feedback: 'The proof is from adults, but pediatric trauma guidelines use it within the same 3 hours.' },
      ] },
      { prompt: 'Third unit is running.', data: data([['Temp', '34.9 °C', 'low'], ['Ionized Ca', '0.94 mmol/L', 'low'], ['Lactate', '6.1 mmol/L', 'high'], ['Fibrinogen', '1.2 g/L', 'low']]), choices: [
        { text: 'Calcium, blood warmer, fibrinogen replacement', correct: true, feedback: 'Right. Each of the three is a reason why he still oozes. Calcium goes through a line without blood.' },
        { text: 'Bicarbonate for the lactate', feedback: 'The lactate falls when oxygen delivery returns. Bicarbonate also lowers ionized calcium.' },
        { text: 'Stop plasma, since citrate is the problem', feedback: 'He needs plasma and calcium, not less plasma.' },
      ] },
      { prompt: 'The operating room is ready. The nurse asks about the tourniquet.', choices: [
        { text: 'Loosen it for 5 minutes now to rest the leg', feedback: 'Letting go before the surgeon can control the artery restarts the bleeding.' },
        { text: 'Leave it on; the surgeon takes it down', correct: true, feedback: 'Right. Hand over the exact time it went on.' },
        { text: 'Move it below the wound', feedback: 'Below the wound it does nothing for arterial inflow.' },
      ] },
    ] },
  { id: 'case-bleeding-2', topic: 'bleeding', title: 'Warfarin and a ladder', setting: 'Rural ED. Mrs. Okafor, 69, 80 kg, dark brown skin, fell 8 feet from a ladder. She takes warfarin for a mechanical mitral valve.', src: ['tm-kcentra', 'tm-pelvis', 'tm-triage', 'tm-acc2020', 'tm-euro'], takeaway: 'Bind the pelvis, reverse by INR and weight, give blood early, and move.',
    steps: [
      { prompt: 'The pelvis hurts and the legs lie turned outward.', data: data([['HR', '104', 'high'], ['BP', '98/58', 'low'], ['RR', '22'], ['GCS', '15']]), choices: [
        { text: 'Rock the pelvis firmly to test stability', feedback: 'Rocking adds bleeding and tells little. One gentle squeeze at most, or none.' },
        { text: 'Binder over the greater trochanters', correct: true, feedback: 'Right. Over the trochanters, not the iliac crests. Then one pelvic film.' },
        { text: 'Sit her up for comfort', feedback: 'Sitting loads the broken ring.' },
      ] },
      { prompt: 'INR returns at 4.8. What do you order?', choices: [
        { text: '2,800 units of 4-factor concentrate and vitamin K IV', correct: true, feedback: 'Right. INR 4 to 6 means 35 units/kg x 80 kg = 2,800 units, under the 3,500 maximum. Vitamin K holds the effect once the factors are used up.' },
        { text: '2,000 units of the concentrate, as you would for apixaban', feedback: 'The label doses warfarin reversal by INR and weight. The fixed 2,000 units belongs to the factor Xa inhibitors.' },
        { text: 'No reversal because of the valve', feedback: 'A bleeding pelvis kills in hours; a valve clot is a risk over days. Reverse, and call cardiology.' },
      ] },
      { prompt: 'FAST is negative. Pressure 84/50. Red cells and plasma are running.', choices: [
        { text: 'Laparotomy on the spot', feedback: 'No belly fluid on two looks makes the pelvis the likely source, and opening the belly does not reach it.' },
        { text: 'Move her to a center with embolization and pelvic packing', correct: true, feedback: 'Right. Pelvic bleeding is mostly venous; binder, packing and embolization treat it.' },
        { text: 'Admit to the local ICU and transfuse until the pressure settles', feedback: 'Transfusion without control of the source fails.' },
      ] },
      { prompt: 'The helicopter is 20 minutes away. What pressure do you aim for?', choices: [
        { text: 'Systolic 80 to 90 with an alert patient', correct: true, feedback: 'Right, since she has no head injury. At her age keep a close eye on her mental state and aim for the upper end.' },
        { text: 'Systolic 130, which is her usual value at home', feedback: 'A high target before control means more bleeding and more dilution.' },
        { text: 'No target: only the hemoglobin matters', feedback: 'Hemoglobin lags. Pressure, mental state and lactate guide you.' },
      ] },
    ] },
];

/* ───────────── 3. torso-trauma ───────────── */
const torso: Topic = {
  id: 'torso-trauma', name: 'Chest, belly and pelvis injuries', short: 'Torso', pillar: 'trauma', hue: 190, icon: 'Layers',
  oneLiner: 'Air, blood or a squeezed heart: feel, listen, look with the probe, and act before the film.',
  bigIdeas: [
    'A finger, a tube and a needle solve most chest emergencies. Few patients need the surgeon for the chest.',
    'Hypotension after blunt trauma is bleeding until proved otherwise. Tension and tamponade come next.',
    'A positive FAST in an unstable patient means operating room. A negative FAST in a child means nothing.',
    'Most torn livers and spleens heal without surgery. The patient’s numbers decide, not the grade on the CT.',
    'A seat belt mark on the belly points to bowel and spine injuries that look mild on day one.',
  ],
  tools: ['chest-injury', 'belly-rule', 'pelvis-ring'],
  facts: [
    F('The words', '- Tension pneumothorax: air enters the chest by a one-way valve and presses on lung and great veins.\n- Open pneumothorax: a chest wall hole that sucks air.\n- Hemothorax: blood in the pleural space; massive means 1,500 mL or more.\n- Flail chest: 3 or more neighboring ribs broken in 2 places, so that a piece moves the wrong way.\n- Tamponade: blood in the pericardium that keeps the heart from filling.\n- Contusion: bruised lung that leaks and stiffens over a day.\n- Hollow organ: stomach, bowel, bladder. Solid organ: liver, spleen, kidney, pancreas.', ['tension', 'hemothorax']),
    F('Tension pneumothorax', 'Distress, no breath sounds on one side, a hyperresonant chest, then low pressure. The shifted windpipe and full neck veins come late, and the veins stay flat if the patient has bled. Treat on the exam: finger thoracostomy or a 14 to 16 gauge needle in the 4th or 5th space at the midaxillary line, then a chest tube. After a needle fails, use the finger. More: [[pneumothorax]].', ['tension']),
    F('Hemothorax', 'About 500 mL must collect before an upright film shows it; ultrasound sees less. Drain with a 14 Fr pigtail or a 28 to 32 Fr tube, 5th space, midaxillary line. Call the surgeon for thoracotomy at 1,500 mL out at once, or more than 200 mL an hour for 2 to 4 hours in a patient who needs blood or stays unstable. For children no single validated number exists; compare the loss with 70 mL/kg.', ['hemothorax', 'childblood']),
    F('Open wound and flail', 'Open: cover the hole with a vented dressing or one taped on three sides, then place a tube at another site. If the patient worsens after you cover it, lift the dressing. Flail: the bruised lung beneath causes the low oxygen, not the moving wall. Oxygen, strong regional pain relief, careful fluids. No strapping.', ['atlssum', 'ribs']),
    F('Tamponade', 'A stab between the nipples or beside the sternum, a fast pulse and a falling pressure, full neck veins if there is blood left to fill them. The probe shows a dark rim around the heart with a right side that folds in. Treatment is surgical: open the pericardium. A needle drain only bridges to the surgeon.', ['fast', 'edt']),
    F('Ribs after 65', 'In a series of 277 patients aged 65 or over, 22% died and 31% got pneumonia, against 10% and 17% in younger adults with similar injuries. Each extra rib raised the risk of death by 19%. Admit early, block the pain, watch cough and oxygen.', ['ribs']),
    F('Blunt cardiac injury', 'Think of it after a hard hit to the sternum. ECG and troponin I together: both normal rules it out (EAST). A new ECG change or a raised troponin means monitored care. Echo only for low pressure or arrhythmia. A sternal fracture alone does not predict it.', ['bci']),
    F('Aorta', 'Rapid deceleration tears it just past the left subclavian artery, and 80% die before a trauma center. A wide mediastinum on the film is a hint; contrast CT is the test. While waiting: control pressure and pulse, once other bleeding is dealt with. Repair is by stent graft, and delay is accepted while pressure is controlled.', ['aorta']),
    F('Who needs chest imaging?', 'NEXUS Chest, for blunt trauma over 14 years. No imaging when all seven are absent: age over 60, rapid deceleration, chest pain, intoxication, abnormal alertness, a painful distracting injury, chest wall tenderness. Sensitivity 98.8% for any injury and 99.7% for major ones, specificity 13.3%: a positive item is weak evidence of injury.', ['nexuschest']),
    F('The PECARN belly rule', 'Children under 18 with blunt torso trauma. Very low risk when all seven are true: no belt sign or belly wall mark, GCS over 13, no belly tenderness, no chest wall injury, no belly pain, normal breath sounds, no vomiting. Sensitivity 97% in 2013, and 145 of 145 in the 2024 validation. A positive item does not order a CT; it means think, test, watch.', ['pecabd', 'pecval'], { updated: 'Validated 2024' }),
    F('Seat belt sign and handlebars', 'Children with a belt mark across the belly had 11% bowel or mesentery injury against 1% without. Even with no pain and no tenderness 5.7% had an injury inside: observe, test, often scan. Look for a flexion fracture of the lumbar spine. A round handlebar bruise points to pancreas, duodenum or spleen.', ['seatbelt']),
    F('Liver and spleen', 'Graded I to V by the depth of tear and the vessels involved. Stable patients are watched, whatever the grade. In children: ICU only for abnormal vital signs after fluid, transfuse for low hemoglobin or signs of bleeding, embolize or operate for bleeding that goes on, go home on clinical signs, no routine repeat scan. Usual rest from contact sport: grade plus 2 weeks. One guideline calls more than 40 mL/kg or 4 units a failure of watching.', ['apsa', 'chmn'], { updated: 'APSA 2023' }),
    F('Pelvis and urine', 'Binder over the greater trochanters, off within 24 to 48 hours. One in three patients who arrive in shock from a pelvic fracture dies. Bleeding is about 80% venous.\n- Blood at the meatus: retrograde urethrogram before a catheter.\n- Pelvic fracture with gross hematuria: retrograde cystogram.\n- Gross hematuria, or microscopic with systolic under 90: contrast CT of the kidneys. That pressure limit is for adults.', ['pelvis', 'aua']),
  ],
  traps: [
    'Sending a hypotensive patient with a silent chest for a film.',
    'Trusting a negative FAST in a child with a tender belly.',
    'Reading a widened mediastinum on a supine film as proof of a torn aorta, or a normal one as proof against it.',
    'Placing the binder over the iliac crests, where it opens the ring further.',
    'Pushing a urinary catheter past blood at the meatus.',
    'Sending a 78-year-old with four broken ribs home on acetaminophen.',
  ],
};
const torsoQ: Question[] = [
  Q('torso-trauma', 1, 'A 26-year-old was kicked in the chest. He is agitated and blue at the lips, with pressure 76/40, pulse 140, no breath sounds on the right and a tight, drum-like chest. What now?', ['Portable chest film at the bedside', 'Pericardial needle drain', 'Two units of red cells', 'Right finger thoracostomy'], 3, 'Shock with a silent, hyperresonant side is tension pneumothorax, a diagnosis by exam. Decompress in the 4th or 5th space at the midaxillary line and follow with a tube. The film costs the minutes he does not have; tamponade does not silence one lung.', ['tension']),
  Q('torso-trauma', 2, 'A chest tube for a stab wound drains 1,650 mL of blood at once. Pressure is 88/52 with blood running. What is the next step?', ['Clamp the tube and scan the chest', 'Second tube on the same side', 'Urgent thoracotomy by the surgeon', 'Watch the hourly output for 4 hours'], 2, 'An immediate output above 1,500 mL is the classic trigger for thoracotomy. Watching the rate (200 mL an hour for 2 to 4 hours) is for smaller first outputs. Clamping hides the bleeding and can bring back tension.', ['hemothorax']),
  Q('torso-trauma', 3, 'A 10-year-old belted passenger has a red-brown band across the lower belly. He denies pain, has no tenderness, and GCS is 15. eFAST is negative. What is the best plan?', ['Discharge with written return advice', 'Discharge if the urine shows no blood', 'Diagnostic laparotomy the same day', 'Observe, test, low threshold for CT'], 3, 'Children like him still had a 5.7% rate of intra-abdominal injury (95% CI 2.9 to 9.9%), mostly bowel, which takes hours to show. A negative ultrasound in a child has a sensitivity of about 63% and cannot clear him. Laparotomy needs peritonitis, free air or uncontrolled bleeding.', ['seatbelt', 'fast']),
  Q('torso-trauma', 4, 'Which patient may skip chest imaging by NEXUS Chest?', ['A 66-year-old who fell on ice, no pain', 'A 30-year-old, alert, low-speed bump, no pain or tenderness', 'A 25-year-old with alcohol on board, no pain', 'A 40-year-old with chest wall tenderness only', 'A 12-year-old who fell off a swing'], 1, 'Only the 30-year-old has none of the seven items and is over 14. Age over 60, intoxication and tenderness each fail the rule. The 12-year-old falls outside the age range the rule was tested in, so the rule says nothing about him.', ['nexuschest']),
  Q('torso-trauma', 5, 'A 9-year-old has a grade IV splenic laceration on CT. After 10 mL/kg of blood the pulse is 98, pressure 104/66 and hemoglobin 9.1 g/dL, stable for 12 hours. What does the 2023 APSA guideline support?', ['Splenectomy because of the grade', 'Embolization before the ward', 'Watching without surgery', 'Repeat CT each day until healed'], 2, 'Physiology, not grade, decides, and he has responded. Embolization or surgery is for bleeding that continues after resuscitation. Routine repeat imaging is not advised; scan again only for symptoms.', ['apsa', 'chmn']),
  Q('torso-trauma', 6, 'A 35-year-old was thrown from a horse. The film shows a wide symphysis. There is a drop of blood at the urethral meatus. Which order is right?', ['Urinary catheter first, then the binder', 'Binder, then retrograde urethrogram', 'Cystogram through a catheter first', 'Pelvic rocking, then the binder'], 1, 'Close the ring first, since bleeding kills; then image the urethra before any catheter, as blood at the meatus suggests a tear. A blind catheter can turn a partial tear into a complete one. Rocking the pelvis dislodges clots.', ['pelvis', 'aua']),
  Q('torso-trauma', 7, 'After a steering-wheel impact a 50-year-old has sternal pain, a normal ECG and a normal troponin I. The film shows a sternal fracture without displacement. What does EAST say about blunt cardiac injury?', ['Ruled out by the two tests', 'Likely because of the fracture', 'Needs an echo before discharge', 'Needs 24 hours on a monitor'], 0, 'A normal ECG plus a normal troponin I had a negative predictive value of 100% in the studies EAST reviewed. A sternal fracture alone does not predict cardiac injury. Echo is for hypotension or arrhythmia, not for screening.', ['bci']),
];
const torsoC = C('torso-trauma', [
  ['Tension pneumothorax: where to decompress', '4th or 5th intercostal space, midaxillary line; finger thoracostomy or a 14 to 16 gauge needle, then a tube.'],
  ['Massive hemothorax', '1,500 mL or more in the pleural space.'],
  ['Thoracotomy triggers after a chest tube', 'Over 1,500 mL at once, or over 200 mL/h for 2 to 4 hours with instability or ongoing transfusion.'],
  ['Flail chest', 'Three or more neighboring ribs each broken in two places; the segment moves inward on breathing in.'],
  ['Blunt cardiac injury ruled out by', 'Normal ECG and normal troponin I together (EAST 2012).'],
  ['eFAST in children', 'Sensitivity 63%, specificity 91%. A negative scan does not clear the belly.'],
  ['PECARN belly rule, seven items', 'Belly wall mark or belt sign, GCS 13 or less, belly tenderness, chest wall injury, belly pain, decreased breath sounds, vomiting. None present: very low risk.'],
  ['Seat belt sign in a child', 'Bowel or mesentery injury 11% against 1% without the sign.'],
  ['Pelvic binder', 'Over the greater trochanters; remove within 24 to 48 hours.'],
  ['Pelvic fracture plus gross hematuria', 'Retrograde cystogram (AUA).'],
]);
const torsoCases: CaseFile[] = [
  { id: 'case-torso-trauma-1', topic: 'torso-trauma', title: 'The handlebar', setting: 'Children’s ED. Noah, 7 years, 23 kg, light brown skin, fell on his handlebar 6 hours ago. Now he vomits.', src: ['tm-pecabd', 'tm-fast', 'tm-seatbelt', 'tm-apsa', 'tm-chmn'], takeaway: 'A small round bruise can hide a torn pancreas, duodenum or spleen. The rule sorts risk; the exam over time finds the injury.',
    steps: [
      { prompt: 'There is a coin-size bruise above the navel. He has belly pain and has vomited twice.', data: data([['HR', '122', 'high'], ['BP', '102/64'], ['GCS', '15']]), choices: [
        { text: 'Very low risk by PECARN, go home', feedback: 'He fails three items: belly wall mark, belly pain and vomiting.' },
        { text: 'Not very low risk: test and observe or scan', correct: true, feedback: 'Right. A positive rule does not prove injury. It says that the 99.9% reassurance does not apply.' },
        { text: 'Injury proved: call the operating room now', feedback: 'Only 203 of 12,044 children in the study needed an acute intervention. The rule excludes; it does not confirm.' },
      ] },
      { prompt: 'eFAST: no free fluid. The resident wants to send him home.', choices: [
        { text: 'Agree: no fluid means no injury', feedback: 'Duodenum and pancreas lie behind the peritoneum, where FAST does not look, and sensitivity in children is about 63%.' },
        { text: 'Disagree: contrast CT for pain, bruise and vomiting', correct: true, feedback: 'Right. Lipase and liver enzymes help, but a central bruise with persistent vomiting needs a picture.' },
        { text: 'Keep him overnight and repeat the FAST at 24 hours', feedback: 'A day is too long with an evolving belly.' },
      ] },
      { prompt: 'CT: a grade II splenic tear and a hematoma in the wall of the duodenum. No free air.', choices: [
        { text: 'Splenectomy and bypass tonight', feedback: 'Both injuries usually settle without surgery in a stable child.' },
        { text: 'Admit to the surgical ward, nothing by mouth, serial exams', correct: true, feedback: 'Right. The ward is enough, since his vital signs are normal after fluid.' },
        { text: 'ICU, as for every child with a splenic injury of any grade', feedback: 'APSA 2023 bases ICU care on abnormal vital signs after resuscitation, not on the finding alone.' },
      ] },
      { prompt: 'Day 4: he eats and walks, hemoglobin 11.4 g/dL. His father asks about soccer.', choices: [
        { text: 'Back tomorrow if he feels well', feedback: 'The spleen feels healed long before it is.' },
        { text: 'No contact sport for 4 weeks', correct: true, feedback: 'Right: grade II plus 2 weeks. No repeat scan unless he has symptoms. Return for new pain, pallor or fainting.' },
        { text: 'No sport for a year, with a monthly CT', feedback: 'That adds radiation and helps nobody.' },
      ] },
    ] },
  { id: 'case-torso-trauma-2', topic: 'torso-trauma', title: 'Beside the sternum', setting: 'City ED. Mr. Ruiz, 31, brown skin, has a 2 cm stab wound left of the sternum.', src: ['tm-tension', 'tm-hemothorax', 'tm-edt', 'tm-fast', 'tm-abc'], takeaway: 'With a wound in the box, look at the heart first. Tamponade needs an opening, not a needle.',
    steps: [
      { prompt: 'He is restless and sweating.', data: data([['HR', '132', 'high'], ['BP', '86/70', 'low'], ['SpO2', '95%'], ['Breath sounds', 'equal'], ['Neck veins', 'full', 'high']]), choices: [
        { text: 'eFAST, heart view first', correct: true, feedback: 'Right. Narrow pulse pressure, full veins and equal breath sounds point to the pericardium.' },
        { text: 'Needle in the left chest', feedback: 'Equal breath sounds argue against tension, and the probe answers in 20 seconds.' },
        { text: 'CT angiography of the chest', feedback: 'He is too unstable to travel.' },
      ] },
      { prompt: 'A black rim surrounds the heart and the right ventricle folds inward.', choices: [
        { text: 'Surgeon and operating room now, blood running', correct: true, feedback: 'Right. Preload keeps him alive; the opening of the pericardium saves him.' },
        { text: 'Pericardial drain by needle, then the ward', feedback: 'Clotted blood does not drain through a needle and the hole in the heart is still there. A drain is only a bridge.' },
        { text: 'Diuretic for the full neck veins', feedback: 'The heart cannot fill; less volume brings arrest.' },
      ] },
      { prompt: 'In the elevator he becomes unresponsive with a rate of 50 and no pulse. He gasps.', choices: [
        { text: 'Emergency thoracotomy by the surgeon', correct: true, feedback: 'Right. Penetrating chest injury with signs of life: 21.3% survival in the EAST review, the best group.' },
        { text: 'Compressions and epinephrine for 20 minutes', feedback: 'Compressions cannot fill a squeezed heart.' },
        { text: 'Stop: he has no pulse', feedback: 'He just lost it, he still gasps, and the cause can be fixed.' },
      ] },
      { prompt: 'The pericardium is opened and a finger covers a 1 cm hole. The pulse is back.', choices: [
        { text: 'Balanced blood, calcium, warmth, operating room', correct: true, feedback: 'Right. Damage control starts now.' },
        { text: 'Three liters of cold saline', feedback: 'Cold and dilution bring the lethal triad.' },
        { text: 'CT of the whole body to look for other injuries', feedback: 'Repair first; scan later.' },
      ] },
    ] },
];

/* ───────────── 4. head-injury ───────────── */
const head: Topic = {
  id: 'head-injury', name: 'Head injury and concussion', short: 'Head injury', pillar: 'trauma', hue: 265, icon: 'Brain',
  oneLiner: 'Who needs the scan, who can be watched, and how to keep a hurt brain alive until surgery.',
  bigIdeas: [
    'Two jobs: find the rare bleed that needs surgery, and prevent the second hit from low oxygen or low pressure.',
    'In children the PECARN rule tells you who does not need a CT. A positive item opens a discussion, not the scanner door.',
    'Watching for 4 to 6 hours is a test. It lowers CT use without missing important injuries.',
    'A blown pupil with a falling GCS is herniation: raise the head, give an osmotic drug, call surgery, scan.',
    'A concussion has a normal CT. The treatment is one or two easier days and then a stepwise return.',
  ],
  tools: ['pecarn-head', 'ct-bleeds', 'icp-lab', 'concussion-steps'],
  facts: [
    F('The words', '- Traumatic brain injury (TBI) by GCS after resuscitation: mild 13 to 15, moderate 9 to 12, severe 3 to 8.\n- Concussion: mild TBI with symptoms and normal standard imaging.\n- Primary injury: done at impact. Secondary injury: low oxygen, low pressure, swelling, seizures, fever afterward.\n- Epidural, subdural, subarachnoid, intraparenchymal: outside the dura, under it, in the fluid spaces, in the brain.\n- Cerebral perfusion pressure (CPP): mean arterial pressure minus intracranial pressure (ICP).\n- Herniation: brain pushed through an opening by pressure.', ['btf', 'sport', 'acstbi']),
    F('PECARN, under 2 years', 'For GCS 14 to 15 within 24 hours of injury.\n- GCS 14, altered behavior, or a palpable skull fracture: 4.4% have an important injury. CT.\n- Scalp hematoma that is not frontal, 5 seconds or more unconscious, severe mechanism, or not acting normally to the parent: about 0.9%. Watch or CT.\n- None: no CT. None of 1,176 such children in the 2009 validation and none of 2,940 in 2024 had one.', ['pechead', 'pecrisk', 'pecval'], { updated: 'Validated 2024' }),
    F('PECARN, 2 to 17 years', '- GCS 14, altered behavior, or signs of a basal skull fracture: 4.3%. CT.\n- Any loss of consciousness, vomiting, severe mechanism, severe headache: about 0.9%. Watch or CT.\n- None: no CT. In 2024 the rule found 168 of 170 injuries (98.8%, 95% CI 95.8 to 99.9%); the two missed children needed no surgery.\nSevere mechanism: a fall over 3 feet (under 2 years) or over 5 feet, ejection, rollover, a death in the crash, a pedestrian or unhelmeted cyclist hit by a vehicle, a hard object to the head.', ['pechead', 'pecrisk', 'pecval']),
    F('Watch or scan?', 'Lean to watching when there is one middle item, symptoms are fading and the parents agree. Lean to CT with several items, worsening, age under 3 months, or no safe observer. Isolated vomiting carried a risk of about 0.2%. Observed children had fewer CTs (31.1% against 35.0%) and as many important injuries as the rest. The usual watch is 4 to 6 hours from the injury.', ['observe', 'pecrisk', 'pechead']),
    F('The price of a scan', 'A study of 3.7 million North American children (JAMA, November 2026) linked the dose of one head CT to 1.8 times the risk of a brain tumor: about one extra tumor by age 21 per 1,266 head CTs. The absolute risk is small and should not stop a scan that is needed.', ['ctcancer'], { updated: 'New 2026' }),
    F('Baby scalps and child protection', 'A soft swelling over the side or back of an infant’s head is a fracture sign. With an isolated scalp swelling under 24 months, 0.4% had an important injury and none needed surgery; the risk rises with younger age, larger size and a site that is not frontal. A bleed or fracture without a matching story needs the child protection team: [[child-protection]]. PECARN is not made for suspected abuse.', ['scalp', 'pecval']),
    F('Canadian CT head rule', 'Adults (16 and over) with GCS 13 to 15 after loss of consciousness, amnesia or disorientation. CT for any of:\n- GCS under 15 at 2 hours\n- Suspected open or depressed skull fracture\n- Any sign of a basal skull fracture\n- Two or more vomits\n- Age 65 or over\n- Amnesia for more than 30 minutes before impact\n- Dangerous mechanism: pedestrian hit, ejected, fall over 3 feet or 5 stairs\nNot for patients on anticoagulants, with a seizure, or pregnant. At GCS 15 it was 100% sensitive with specificity 50.6%, against 12.7% for the New Orleans criteria.', ['cchr', 'cthead', 'acep']),
    F('Anticoagulants', 'Scan early, even after a small bump: the rules excluded these patients. If the CT and the exam are normal, ACEP (2023) advises against routine repeat scans or admission for the drug alone. Delayed bleeds were found in 0.6 to 6% across studies and rarely needed surgery. Send home with clear return advice, a fall review and a companion. Reversal: [[bleeding]].', ['acep']),
    F('Read the shape', '- Lens shape, stops at sutures: epidural, often the middle meningeal artery under a temporal fracture; the patient may talk, then crash.\n- Crescent that crosses sutures: subdural, torn bridging veins; older and anticoagulated patients, infants.\n- White in the fissures and grooves: subarachnoid.\n- White patches at the frontal and temporal poles: contusions, which grow over a day.\n- Blood fades: white now, gray at one to three weeks, dark after that.\nBrain Injury Guidelines (BIG) sort small bleeds by exam, drugs and size; in the first series only the largest class, BIG 3, needed surgery.', ['acstbi', 'btf', 'big']),
    F('Keep the brain alive', 'Adult targets (ACS 2024): SpO2 94% or more, PaCO2 35 to 45, systolic 100 or more (prehospital guideline: 110), glucose 100 to 180 mg/dL, normal temperature, ICP under 22, CPP 60 to 70 mmHg.\nChildren, lowest systolic before hospital: over 70 up to 28 days, 84 at 1 to 12 months, 90 at 1 to 5 years, 100 from 6 years. ICP under 20; CPP over 40 at 0 to 5 years and over 50 at 6 to 17.', ['acstbi', 'prehosp']),
    F('Herniation: the first ten minutes', 'Signs: one or both pupils wide and fixed, posturing, a GCS drop of 2 or more, slow pulse with high pressure and irregular breathing (Cushing triad).\n- Head up 30 degrees, neck straight, collar loose.\n- Mannitol 0.25 to 1 g/kg IV, not if hypotensive; or 3% saline. Child: 3% saline 2 to 5 mL/kg over 10 to 20 minutes.\n- Hyperventilate to an end-tidal CO2 of 30 to 35 only while these signs last.\n- No steroids: they raised mortality.', ['prehosp', 'acstbi', 'btf']),
    F('Seizure drugs, TXA, blood tests', '- Preventive seizure medicine after severe TBI: 1 week, then stop.\n- Tranexamic acid: CRASH-3 found no overall gain (relative risk 0.94, 0.86 to 1.02), with a signal at GCS 9 to 15 (0.78, 0.64 to 0.95).\n- GFAP and UCH-L1: from age 18, GCS 13 to 15, within 24 hours. Both low (under 30 and under 360 pg/mL) helps to skip a CT. Not cleared for children.', ['acstbi', 'crash3'], { varies: true, updated: 'ACS 2024' }),
    F('Concussion: rest, school, sport', 'Out of play the same day. Relative rest for 24 to 48 hours with little screen time, then walking and light exercise, even with mild symptoms (up to 2 points worse on a 10-point scale, for less than an hour). Early exercise shortened recovery by 4.6 days. School first, then six sport steps of at least 24 hours each; contact only when symptom-free and cleared. Mean return to sport: 19.8 days. Over 4 weeks: refer. Florida law requires removal from play and written medical clearance for youth athletes.', ['sport', 'exercise', 'cdcmtbi', 'florida']),
  ],
  traps: [
    'Reading a positive PECARN item as an order for CT.',
    'Using the Canadian rule in a patient on apixaban.',
    'Blaming alcohol for a GCS of 13 that does not climb.',
    'Giving mannitol to a hypotensive trauma patient: it drains the volume he needs.',
    'Hyperventilating every head injury “just in case”. Low CO2 closes the vessels of the injured brain.',
    'Dark-room rest for two weeks after a concussion. It slows recovery.',
  ],
};
const headQ: Question[] = [
  Q('head-injury', 1, 'A 9-month-old rolled off a changing table (3.5 feet) 2 hours ago. No loss of consciousness; she smiles, feeds and acts as usual. There is a 1 cm frontal bruise and no palpable fracture. What does PECARN say?', ['Head CT now, since she is under 1 year', 'No risk item: send her home', 'Severe mechanism: watch or CT', 'Skull film, then decide'], 2, 'Under 2 years a fall over 3 feet counts as a severe mechanism, so she has one middle item with a risk of about 0.9%. A frontal hematoma does not count, and she acts normally, so watching for 4 to 6 hours suits her well. Skull films are not advised for diagnosing brain injury in children.', ['pechead', 'pecrisk', 'cdcmtbi']),
  Q('head-injury', 2, 'A 7-year-old fell from a scooter. He vomited three times in the first hour, has a mild headache, GCS 15, a normal exam, and now eats a cracker. The parents worry about radiation. Best plan?', ['Head CT, since he vomited three times', 'Observe to 4 to 6 hours from injury', 'Discharge right now without advice', 'MRI under anesthesia'], 1, 'Vomiting is one middle item; alone it carried a risk of about 0.2%. Observation cut CT use without raising the rate of missed important injury. The number of vomits (two or more) is an item in the adult Canadian rule, not in PECARN.', ['pecrisk', 'observe']),
  Q('head-injury', 3, 'A 68-year-old on rivaroxaban fell from standing. GCS is 15, the exam is normal, and the CT shows no bleed. Her daughter will stay with her. What does the 2023 ACEP policy support?', ['Admit for 24 hours, repeat the CT', 'Reverse rivaroxaban, then discharge', 'Discharge with return advice', 'Repeat the CT at 6 hours in the ED'], 2, 'With a normal CT and a normal exam ACEP advises against routine repeat imaging or admission for the anticoagulant alone. Delayed bleeds occur in a few percent and rarely need surgery. Reversal without bleeding only adds clot risk.', ['acep']),
  Q('head-injury', 4, 'A 19-year-old was struck by a bat at the temple. He passed out, woke, talked, and 40 minutes later is drowsy with a wide right pupil. Which CT do you expect?', ['Right lens-shaped collection', 'Left crescent across the sutures', 'Blood only in the basal cisterns', 'Normal CT', 'Dark right crescent'], 0, 'A temporal blow, a lucid interval and a pupil on the same side describe an epidural hematoma, usually from the middle meningeal artery. A crescent is subdural blood from veins, and a dark crescent is weeks old. Blood in the cisterns alone does not push the third nerve this fast after a blow.', ['acstbi', 'btf']),
  Q('head-injury', 5, 'A 20 kg child with severe TBI blows one pupil. Pressure is 104/60. What is the right osmotic treatment?', ['0.9% saline 60 mL/kg as fast as possible', 'Dexamethasone 10 mg IV every 6 hours', 'Mannitol 5 g/kg over an hour', '3% saline 60 mL over 15 minutes'], 3, 'The range is 2 to 5 mL/kg of 3% saline over 10 to 20 minutes, which is 40 to 100 mL for 20 kg. Mannitol is dosed at 0.25 to 1 g/kg, not 5. Steroids raised deaths in the CRASH trial and have no place.', ['acstbi', 'btf']),
  Q('head-injury', 6, 'Mean arterial pressure is 78 mmHg and intracranial pressure 28 mmHg in a 40-year-old with severe TBI. Which statement is right?', ['CPP is 50, below target', 'CPP is 106, which is above target', 'CPP is 50, which is the adult target', 'CPP cannot be found without CVP'], 0, 'CPP is mean arterial pressure minus ICP: 78 - 28 = 50. Adults need 60 to 70 mmHg, so both the ICP (over 22) and the perfusion need treatment. Values above 40 to 50 are targets for children.', ['acstbi', 'btf']),
  Q('head-injury', 7, 'A 15-year-old soccer player had a concussion yesterday. She has a mild headache. What do you advise?', ['Bed rest in the dark until all symptoms are gone', 'Easy walks from today; no contact play', 'Full practice tomorrow if a CT is normal', 'No school for 2 weeks'], 1, 'Relative rest lasts 24 to 48 hours and allows walking; light aerobic exercise then speeds recovery by about 4.6 days. Strict rest until symptom-free does not help. Contact comes only after full recovery and, for Florida youth athletes, written medical clearance.', ['sport', 'exercise', 'florida']),
];
const headC = C('head-injury', [
  ['TBI severity by GCS', 'Mild 13 to 15, moderate 9 to 12, severe 3 to 8.'],
  ['CPP', 'Mean arterial pressure minus ICP. Adult target 60 to 70 mmHg.'],
  ['PECARN under 2: the two CT items', 'GCS 14 or altered behavior, and a palpable skull fracture (4.4% risk).'],
  ['PECARN 2 and over: the four middle items', 'Any loss of consciousness, vomiting, severe mechanism, severe headache (about 0.9%).'],
  ['Severe fall height in PECARN', 'Over 3 feet under age 2; over 5 feet from age 2.'],
  ['Epidural versus subdural on CT', 'Epidural: lens, stops at sutures, arterial. Subdural: crescent, crosses sutures, bridging veins.'],
  ['Mannitol dose', '0.25 to 1 g/kg IV bolus; avoid in hypotension.'],
  ['3% saline for a child with raised ICP', '2 to 5 mL/kg over 10 to 20 minutes.'],
  ['Cushing triad', 'High blood pressure, slow pulse, irregular breathing: late sign of herniation.'],
  ['Mild symptom exacerbation in concussion', 'Up to 2 points worse on a 0 to 10 scale for less than an hour: activity may go on.'],
]);
const headCases: CaseFile[] = [
  { id: 'case-head-injury-1', topic: 'head-injury', title: 'Off the couch', setting: 'Community ED. Zuri, 5 months, 7 kg, dark brown skin. Her mother says that she rolled off a couch this morning.', src: ['tm-pechead', 'tm-pecrisk', 'tm-scalp', 'tm-pecval', 'tm-prehosp'], takeaway: 'Feel every baby’s scalp. A boggy swelling at the side changes the plan, and a story that does not fit the child calls for the protection team.',
    steps: [
      { prompt: 'She is alert and smiling. She feeds. The couch is 18 inches high.', data: data([['GCS', '15'], ['HR', '138'], ['RR', '34'], ['SpO2', '99%']]), choices: [
        { text: 'Low fall and a happy baby: home now', feedback: 'You have not touched the scalp yet.' },
        { text: 'Undress her and feel the whole scalp', correct: true, feedback: 'Right. Hair and skin color can hide a swelling. Look at the ears, mouth and trunk too.' },
        { text: 'CT for every infant under 6 months', feedback: 'Most infants with minor injury have normal scans and carry the radiation for life.' },
      ] },
      { prompt: 'Over the right parietal bone is a soft, boggy swelling of 4 cm. No step can be felt.', choices: [
        { text: 'Not frontal: a middle item, and she is very young', correct: true, feedback: 'Right. Young age, large size and a parietal site each raise the risk. Here many would scan.' },
        { text: 'A hematoma never matters if you cannot feel a step', feedback: 'Boggy swelling often covers the edge of a fracture so that you cannot feel it.' },
        { text: 'Frontal and parietal hematomas count the same', feedback: 'In PECARN only non-frontal swellings count.' },
      ] },
      { prompt: 'CT: a linear parietal fracture and a thin subdural. Surgeons advise no operation.', choices: [
        { text: 'Discharge, since no surgery is needed', feedback: 'A subdural in an infant after an 18-inch fall needs an explanation and admission.' },
        { text: 'Admit and call the child protection team', correct: true, feedback: 'Right. A low fall seldom explains a subdural. Speak calmly and openly: “With this injury we always look for all causes.” The report is a legal duty on reasonable suspicion.' },
        { text: 'Ask the mother to confess before you call', feedback: 'Your job is medical care, a neutral record in quotation marks, and a report, not an interrogation.' },
      ] },
      { prompt: 'In the ward she becomes sleepy. Pressure is 78/44.', data: data([['HR', '170', 'high'], ['BP', '78/44', 'low'], ['Lowest systolic, 1 to 12 months with TBI', '84']]), choices: [
        { text: 'Fine: over 70 is enough at this age', feedback: '70 is the general limit for hypotension. With a hurt brain the prehospital guideline asks for more than 84 at 1 to 12 months.' },
        { text: 'Restore pressure, repeat CT, call neurosurgery', correct: true, feedback: 'Right. Low pressure and new drowsiness are both dangers. Check glucose, and look for blood loss elsewhere.' },
        { text: 'Dexamethasone, head up, and look again in an hour', feedback: 'Steroids do not help brain injury.' },
      ] },
    ] },
  { id: 'case-head-injury-2', topic: 'head-injury', title: 'He was talking a minute ago', setting: 'Regional ED without neurosurgery. Mr. Lindqvist, 27, 80 kg, pale skin, fell from a horse against a fence.', src: ['tm-cchr', 'tm-acstbi', 'tm-prehosp', 'tm-btf'], takeaway: 'Talk and deteriorate means epidural until the scan says otherwise. Buy time with head up, osmotic drug and brief hyperventilation, and move.',
    steps: [
      { prompt: 'He was out for a minute, now talks, GCS 14 at 2 hours after the fall.', choices: [
        { text: 'CT head now', correct: true, feedback: 'Right. GCS under 15 at 2 hours is a high-risk item, and a fall over 3 feet a second one.' },
        { text: 'Watch another 2 hours', feedback: 'Two hours have passed already; that is the point where the rule sends him to CT.' },
        { text: 'Skull film', feedback: 'A film shows bone, not the bleed.' },
      ] },
      { prompt: 'On the scanner table he stops talking. The left pupil is 6 mm and fixed.', data: data([['GCS', '7', 'low'], ['HR', '52', 'low'], ['BP', '186/98', 'high'], ['RR', '9, irregular', 'low']]), choices: [
        { text: 'Lower the blood pressure with labetalol', feedback: 'The high pressure keeps the brain perfused against a high ICP. Dropping it can finish the stroke.' },
        { text: 'Head up, assist breathing, mannitol 80 g', correct: true, feedback: 'Right. 1 g/kg is 80 g, or 400 mL of 20% solution. He is not hypotensive. Airway: see Intubation.' },
        { text: 'Lumbar puncture', feedback: 'With a mass in the skull this can be fatal.' },
      ] },
      { prompt: 'He is ventilated. What end-tidal CO2 do you choose while the pupil is wide?', choices: [
        { text: '20 to 25 mmHg', feedback: 'That closes vessels so far that the brain starves.' },
        { text: '30 to 35 mmHg, for now', correct: true, feedback: 'Right. A short bridge while herniation signs last, then back to 35 to 45.' },
        { text: '50 to 55 mmHg', feedback: 'High CO2 opens vessels and raises the pressure.' },
      ] },
      { prompt: 'CT: left epidural, 3.5 cm, shift 11 mm. The neurosurgical center is 45 minutes by air.', choices: [
        { text: 'Launch now and call the surgeon to surgeon line', correct: true, feedback: 'Right. Send the images ahead. Every step from here is time to the burr hole or craniotomy.' },
        { text: 'Repeat the CT in an hour to see whether it grows', feedback: 'He needs a surgeon, not another picture.' },
        { text: 'Admit to the local ICU for ICP drugs', feedback: 'Drugs do not remove the clot.' },
      ] },
    ] },
];

/* ───────────── 5. neck-spine ───────────── */
const neck: Topic = {
  id: 'neck-spine', name: 'Neck and spine injury', short: 'Neck and spine', pillar: 'trauma', hue: 240, icon: 'GitBranch',
  oneLiner: 'Clear most necks with your hands and a rule. In the rest, protect the cord with alignment, oxygen and pressure.',
  bigIdeas: [
    'Three rules, three groups: NEXUS and the Canadian rule for adults, the PECARN rule for children.',
    'A rule can clear a neck without films. It cannot diagnose an injury.',
    'In adults the picture is CT. In most children it is plain films first, and CT only for high-risk signs.',
    'A cord exam is a map: strength by key muscle, pain and light touch by level, and the anus last.',
    'Low pressure in a patient with a cord injury is bleeding until you have looked.',
  ],
  tools: ['clear-neck', 'cord-syndromes', 'child-neck-film'],
  facts: [
    F('The words', '- Spinal motion restriction: keeping the spine in line on a stretcher, with or without a collar. It replaced “immobilization”.\n- Clearing a neck: deciding that no collar and no further imaging are needed.\n- Complete cord injury: no sensation or movement at the lowest sacral level.\n- Spinal shock: limp, reflexless limbs below the injury for days to weeks. A reflex state, not a blood pressure problem.\n- Neurogenic shock: low pressure with a slow pulse from lost sympathetic tone.\n- SCIWORA: spinal cord injury without abnormality on film or CT; MRI often shows it.', ['smr', 'cord', 'neurogenic', 'pecneck']),
    F('NEXUS', 'No imaging if all five are true: no midline tenderness, no focal deficit, normal alertness, no intoxication, no painful distracting injury. In 34,069 patients it found 810 of 818 injuries (99.0%, 95% CI 98.0 to 99.6%), with a specificity of 12.9%. Few of them were small children or very old, so be careful at both ends.', ['nexus', 'pecneck']),
    F('Canadian C-spine rule', 'Alert (GCS 15), stable adults.\n1. High risk (65 or over, dangerous mechanism, tingling limbs)? Image.\n2. Any low-risk sign (simple rear-end crash, sitting in the ED, walked at any time, late onset of pain, no midline tenderness)? If none, image.\n3. Turns the head 45 degrees left and right? Yes: cleared, even if it hurts.\nSensitivity 100% (98 to 100%), specificity 42.5%, 8,924 adults.', ['ccr', 'ccrdef']),
    F('What counts as dangerous', 'A fall over 3 feet or 5 stairs, a load on top of the head such as diving, a crash over 100 km/h (62 mph), a rollover, ejection, a motorized recreational vehicle, or a bicycle collision. A rear-end hit is not simple if the car was pushed into traffic, rolled over, or was struck by a bus, a large truck or a fast vehicle.', ['ccrdef']),
    F('The PECARN neck rule for children', 'From 22,430 children under 18 with blunt trauma.\n- CT: GCS 3 to 8 or unresponsive, abnormal airway, breathing or circulation, or a focal deficit (12.7% had an injury).\n- Plain films: GCS 9 to 14 or other altered state, neck pain, midline tenderness, major head or torso injury.\n- None: clear by exam.\nSensitivity 94.3% (90.7 to 97.9%), negative predictive value 99.9%. Following it would have cut CT from 17.2 to 6.9%.', ['pecneck'], { updated: 'New 2024' }),
    F('Why children differ', 'The head is heavy, the ligaments are loose and the joints between the vertebrae lie flat, so small children bend at C1 to C3 and tear ligament rather than bone. From about 8 to 10 years the pattern turns adult, at C5 to C7. A normal film does not exclude a cord injury in a child with weakness or tingling, even if it has passed: get an MRI.', ['rsna', 'childfilm', 'pecneck']),
    F('Normal films that look broken', '- C2 sits forward on C3 in up to one third of lateral films in children. If the line along the back arches of C1 and C3 passes within 1 to 2 mm of the C2 arch, it is pseudosubluxation.\n- The gap between C1 and the dens may be 4 to 5 mm in a child, about 2 mm in an adult.\n- Straight neck, wedge-shaped C3, and a gap between growing bone parts are common.\n- Soft tissue in front of the spine swells when a baby cries or bends the neck; repeat in extension.', ['childfilm', 'rsna'], { varies: true }),
    F('Collars: when and when not', 'Use: midline pain, deficit, altered state, deformity, or a distracting injury after blunt trauma; in children also torticollis, a high-risk crash, diving, major torso injury. Not for penetrating trauma: it delays care and hides wounds. Take patients off the backboard on arrival. A collar raises the pressure in the head, hurts the skin and scares toddlers. Remove it as soon as the neck is cleared.', ['smr']),
    F('Cord syndromes', '- Complete: no power, no feeling below the level.\n- Central: arms weaker than legs, after hyperextension in a narrow canal.\n- Anterior: power, pain and temperature lost; position and vibration kept.\n- Brown-Séquard: weakness and lost position sense on the injured side, lost pain and temperature on the other.\n- Cauda equina: patchy leg weakness, numb saddle, full bladder ([[back-pain]]).', ['cord']),
    F('Find the level', 'Muscles: C5 elbow flexion, C6 wrist extension, C7 elbow extension, C8 finger flexion, T1 small finger out, L2 hip flexion, L3 knee extension, L4 ankle up, L5 big toe up, S1 ankle down. Skin: C6 thumb, C7 middle finger, C8 little finger, T4 nipple line, T10 navel, L4 inner shin, S1 outer foot. An injury at C5 or above threatens the diaphragm: watch breathing and vital capacity, not just SpO2.', ['cord']),
    F('Neurogenic shock', 'From an injury above T6: systolic often under 90 with a pulse under 80, warm and dry skin. Seen in about 19% of isolated cord injuries in one cohort. Exclude bleeding first; both can be present. Fluid to a normal volume, then norepinephrine. Phenylephrine alone can slow the heart further. Atropine for a slow pulse with suctioning.', ['neurogenic']),
    F('Pressure and surgery', 'The 2024 AO Spine and Praxis guideline suggests a mean arterial pressure with a lower limit of 75 to 80 and an upper limit of 90 to 95 mmHg for 3 to 7 days. The older target was 85 to 90 for 7 days. Decompression within 24 hours is recommended for ongoing compression. High-dose steroids are not routine: trials showed no clear gain and more infection.', ['aomap', 'cord'], { updated: 'Updated 2024', varies: true }),
    F('Neck vessels', 'A blunt tear of a carotid or vertebral artery can throw a clot hours later. CT angiography for a deficit the head CT does not explain, a neck bruit or growing hematoma, arterial bleeding from nose or mouth, a cervical spine fracture, a fracture through the carotid canal or petrous bone, Le Fort II or III, diffuse axonal injury, near-hanging. Antithrombotic drugs lowered stroke (odds ratio 0.20, 0.06 to 0.65). Timing against bleeding is a team decision.', ['bcvi', 'denver']),
  ],
  traps: [
    'Testing neck rotation before you have ruled out the high-risk items.',
    'Calling C2 on C3 a fracture in a 4-year-old without drawing the posterior line.',
    'Accepting hypotension as neurogenic with an unexamined belly.',
    'Putting a collar on a stab wound to the neck.',
    'Sending a child home whose arms tingled “for just a minute”.',
    'Leaving a patient on the hard board while waiting for CT.',
  ],
};
const neckQ: Question[] = [
  Q('neck-spine', 1, 'A 34-year-old was hit from behind at a traffic light. She walked at the scene. GCS is 15 and she has neck pain with some midline tenderness. She turns her head 45 degrees both ways. By the Canadian rule, what next?', ['CT because of midline tenderness', 'Plain films in three views', 'No imaging: the neck is cleared', 'MRI for ligament injury'], 2, 'There is no high-risk item, a simple rear-end crash and walking are low-risk signs, and she rotates 45 degrees, so no imaging is needed. Midline tenderness fails NEXUS but does not fail the Canadian rule on its own. Use one rule from start to end, not pieces of both.', ['ccr', 'ccrdef']),
  Q('neck-spine', 2, 'A 6-year-old in a high-speed crash is alert, says that his neck hurts, and moves all limbs with normal feeling. Airway, breathing and circulation are normal. By the 2024 PECARN rule, which imaging?', ['Plain films of the neck', 'CT of the neck', 'No imaging', 'MRI first'], 0, 'Neck pain is one of the lower-risk items, for which the algorithm uses plain films. CT is for GCS 3 to 8, abnormal airway, breathing or circulation, or a focal deficit. No imaging would need all nine items to be absent.', ['pecneck']),
  Q('neck-spine', 3, 'A 70-year-old with neck arthritis falls on his chin. He cannot lift his arms or grip, yet he can raise both legs. Which syndrome?', ['Brown-Séquard', 'Anterior cord', 'Central cord', 'Cauda equina'], 2, 'Hyperextension in a narrow canal injures the center of the cord, where arm fibers suffer most: arms weaker than legs. Brown-Séquard splits by side, not by arms and legs. Anterior cord injury takes power from the legs too, and the cauda equina does not reach the arms.', ['cord']),
  Q('neck-spine', 4, 'After a diving injury a 19-year-old has no movement below the shoulders. Pressure is 78/44, pulse 52, skin warm. eFAST, chest film and pelvic film are normal. After 1 L of crystalloid pressure is 80/46. Best drug?', ['Phenylephrine alone', 'Labetalol', 'Dexamethasone', 'Norepinephrine'], 3, 'Bleeding has been looked for and the slow pulse with warm skin fits neurogenic shock; norepinephrine restores tone and supports the heart rate. Phenylephrine acts on the vessels alone and can slow the pulse further. Labetalol would worsen both numbers, and steroids do not treat shock.', ['neurogenic', 'aomap']),
  Q('neck-spine', 5, 'The lateral film of a 4-year-old shows C2 lying 3 mm forward on C3. A line from the front of the C1 arch to the front of the C3 arch passes 0.5 mm from the C2 arch. No tenderness, normal exam. What is this?', ['Hangman fracture of the C2 arch', 'Normal pseudosubluxation', 'Facet dislocation', 'Rotary subluxation of C1'], 1, 'In up to a third of children’s films C2 slides on C3; when the arches line up within 1 to 2 mm the finding is a normal variant. A hangman fracture moves the body forward but leaves the arch behind, so the C2 arch falls behind the line. Facet dislocation would come with pain and more displacement.', ['childfilm', 'rsna']),
  Q('neck-spine', 6, 'A 28-year-old has a stab wound to the side of the neck. He speaks and moves all limbs. The crew placed a rigid collar. What do you do with it?', ['Keep it until the CT has been reported', 'Change it for a soft collar', 'Remove it and look at the wound', 'Add a backboard'], 2, 'The joint position statement gives spinal motion restriction no role in penetrating trauma. A collar hides bleeding, a growing hematoma and a shifted windpipe. A board adds pressure injury without protecting anything.', ['smr']),
  Q('neck-spine', 7, 'A 41-year-old has a C2 fracture after a crash. An hour later the left arm is weak. The head CT is normal. Which test finds the likely cause?', ['CT angiography of the neck', 'Repeat head CT in 6 hours', 'Electroencephalogram', 'Lumbar puncture', 'Flexion and extension films'], 0, 'A high cervical fracture plus a deficit that the head CT does not explain points to a torn carotid or vertebral artery with a clot. Both are screening criteria for CT angiography. Bending films of an unstable neck are dangerous.', ['bcvi', 'denver']),
];
const neckC = C('neck-spine', [
  ['NEXUS: the five', 'No midline tenderness, no focal deficit, normal alertness, no intoxication, no painful distracting injury.'],
  ['Canadian C-spine rule: high-risk items', 'Age 65 or over, dangerous mechanism, tingling in the limbs.'],
  ['Canadian C-spine rule: last step', 'Active rotation of 45 degrees left and right.'],
  ['PECARN neck: signs that go to CT', 'GCS 3 to 8 or unresponsive, abnormal airway, breathing or circulation, focal deficit.'],
  ['SCIWORA', 'Spinal cord injury without abnormality on film or CT. MRI is the test.'],
  ['Central cord syndrome', 'Arms weaker than legs, often after hyperextension in a narrow canal.'],
  ['Brown-Séquard syndrome', 'Same side: weakness, lost position sense. Opposite side: lost pain and temperature.'],
  ['Spinal shock versus neurogenic shock', 'Spinal: limp and reflexless below the injury. Neurogenic: low pressure, slow pulse, warm skin; injury above T6.'],
  ['Mean pressure goal in cord injury, 2024', 'Lower limit 75 to 80, upper limit 90 to 95 mmHg, for 3 to 7 days.'],
  ['Posterior cervical line', 'Joins the front of the C1 and C3 arches; C2 within 1 to 2 mm means pseudosubluxation.'],
]);
const neckCases: CaseFile[] = [
  { id: 'case-neck-spine-1', topic: 'neck-spine', title: 'It tingled for a minute', setting: 'Children’s ED. Mateo, 9 years, tan skin, landed on his head at gymnastics. His hands tingled, then it passed.', src: ['tm-pecneck', 'tm-smr', 'tm-childfilm', 'tm-aomap'], takeaway: 'A symptom that has passed is still a cord symptom. Films and CT can be normal; MRI answers.',
    steps: [
      { prompt: 'He is alert, a bit pale, and says that his neck is fine now.', data: data([['HR', '96'], ['BP', '106/62'], ['GCS', '15'], ['Tingling', 'both hands, 10 minutes, gone']]), choices: [
        { text: 'Symptoms gone, neck free of pain: clear him', feedback: 'Tingling counts as a neurologic deficit. It can be the only sign of a cord that was stretched.' },
        { text: 'Collar on, full neurologic exam, imaging', correct: true, feedback: 'Right. A focal deficit, including tingling, is a high-risk item in the PECARN rule.' },
        { text: 'Ask him to roll his head around', feedback: 'Movement testing is the last step of an adult rule, after high-risk items are excluded.' },
      ] },
      { prompt: 'Strength is full except for a weak grip on both sides.', choices: [
        { text: 'CT of the neck', correct: true, feedback: 'Right. A focal deficit sends a child to CT in the PECARN algorithm.' },
        { text: 'Flexion and extension films', feedback: 'Do not bend a neck with a deficit.' },
        { text: 'No imaging, review in a week', feedback: 'He has a cord sign now.' },
      ] },
      { prompt: 'CT is read as normal.', choices: [
        { text: 'Remove the collar: the scan is normal', feedback: 'CT shows bone. In a child ligament and cord can be injured with normal bones.' },
        { text: 'Keep the collar and get an MRI', correct: true, feedback: 'Right. This is the setting of SCIWORA.' },
        { text: 'Repeat the CT with thinner slices', feedback: 'More radiation, same blind spot.' },
      ] },
      { prompt: 'MRI: swelling of the cord at C5 to C6, no compression.', choices: [
        { text: 'Discharge with a soft collar', feedback: 'A swollen cord can worsen over the next days.' },
        { text: 'Admit, spine team, avoid low pressure', correct: true, feedback: 'Right. Avoid hypotension and low oxygen. The 75 to 95 mmHg range comes from adults; use the normal range for his age, set with the team.' },
        { text: 'High-dose methylprednisolone as routine', feedback: 'Trials showed no clear benefit and more infection.' },
      ] },
    ] },
  { id: 'case-neck-spine-2', topic: 'neck-spine', title: 'Warm and low', setting: 'Trauma bay. Ms. Haddad, 38, olive skin, driver in a rollover. She cannot move her legs.', src: ['tm-neurogenic', 'tm-aomap', 'tm-cord', 'tm-bcvi', 'tm-denver'], takeaway: 'A slow pulse and warm skin suggest neurogenic shock, but the belly must be cleared first. Many patients have both.',
    steps: [
      { prompt: 'She talks clearly. Breathing is shallow, with the belly moving and the chest still.', data: data([['HR', '58', 'low'], ['BP', '82/48', 'low'], ['RR', '26', 'high'], ['Skin', 'warm, dry']]), choices: [
        { text: 'Neurogenic shock: start norepinephrine and stop looking', feedback: 'You may be right, but a rollover can also tear the spleen, and with a cord injury she will not feel the pain.' },
        { text: 'Look for bleeding first: eFAST, chest, pelvis', correct: true, feedback: 'Right. Neurogenic shock is a diagnosis of exclusion in trauma.' },
        { text: 'Atropine and observe', feedback: 'It speeds the heart but does not find or fix the cause.' },
      ] },
      { prompt: 'eFAST shows fluid between liver and kidney.', choices: [
        { text: 'Blood products and the operating room', correct: true, feedback: 'Right. Two kinds of shock at once. Bleeding comes first.' },
        { text: 'CT of the whole spine before anything else', feedback: 'She is unstable with a positive scan. The spine is protected by alignment meanwhile.' },
        { text: 'More norepinephrine, no blood', feedback: 'That hides the blood loss.' },
      ] },
      { prompt: 'The spleen is out. Arms: elbow bends and wrist lifts are strong, elbow straightening is weak, fingers do not move. What is the lowest normal key muscle level?', choices: [
        { text: 'C6', correct: true, feedback: 'Right. C5 elbow flexion and C6 wrist extension are strong, C7 elbow extension is weak.' },
        { text: 'C4', feedback: 'At C4 she could not bend her elbows.' },
        { text: 'T1', feedback: 'T1 spreads the fingers, and hers do not move.' },
      ] },
      { prompt: 'CT: C6 to C7 fracture dislocation with cord compression. What belongs in the plan?', choices: [
        { text: 'Mean pressure 75 to 95, surgery within 24 hours, CT angiography', correct: true, feedback: 'Right. The guideline gives a range for 3 to 7 days, early decompression is recommended, and a cervical fracture is a reason to look at the neck arteries.' },
        { text: 'Mean pressure above 110, surgery next week when the swelling is down', feedback: 'No evidence supports so high a target, and delay lowers the chance of recovery.' },
        { text: 'Steroids for 7 days, then decide', feedback: 'That adds infection and bleeding without a proven gain.' },
      ] },
    ] },
];

// Turn the order of the choices so that the right one moves about.
const spread = (c: CaseFile, k: number): CaseFile => ({ ...c, steps: c.steps.map((s, i) => { const t = (i * 2 + k) % s.choices.length; return { ...s, choices: [...s.choices.slice(t), ...s.choices.slice(0, t)] }; }) });

export const DOMAIN: Domain = {
  sources,
  topics: [survey, bleeding, torso, head, neck],
  questions: [...surveyQ, ...bleedingQ, ...torsoQ, ...headQ, ...neckQ],
  flashcards: [...surveyC, ...bleedingC, ...torsoC, ...headC, ...neckC],
  cases: [...surveyCases, ...bleedingCases, ...torsoCases, ...headCases, ...neckCases].map(spread),
  notConfirmed: [
    'The ATLS 11th edition manual (2025) is closed. Its changes come from a 2026 review abstract and two summaries.',
    'The blood-loss classes come from a table that cites an older ATLS edition; real patients overlap between classes.',
    'PECARN head rule risks for each branch (4.4%, 4.3%, 0.9%, isolated vomiting 0.2%) were read in a secondary summary; the 2009 abstract confirms the items and the overall performance.',
    'The JAMA 2026 study of CT dose and brain tumors was read in the university news release, not in the journal.',
    'Tranexamic acid doses for children come from a hospital guideline and a pilot trial. No large trial in injured children has reported a survival benefit.',
    'Key muscles and skin levels follow the standard international cord chart, which was not opened; the Merck chapter confirms the pattern in part.',
    'Distances on a child’s neck film (1 to 2 mm for the posterior line, 4 to 5 mm in front of the dens) come from a teaching page; the RadioGraphics review was open only as abstract and captions.',
    'The dose of 4-factor concentrate for factor Xa inhibitors (2,000 units) is expert consensus and off label.',
    'A midline shift of 5 mm as a common trigger for surgery (CT tool) is general neurosurgical practice and was not checked in a guideline text.',
    'No validated chest-tube volume (mL per kg) that calls for thoracotomy in children was found, so none is given.',
  ],
};
