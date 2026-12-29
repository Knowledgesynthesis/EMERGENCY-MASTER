import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Stones and urine, the testicle and other pelvic clocks, early and late pregnancy in the emergency department.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `gu-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `gu-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `gu-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
const data = (rows: D[]) => rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) }));

const sources: Source[] = [
  S('stone', 'Moore CL and others. Derivation and validation of the STONE score. BMJ 2014', 2014, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3966515/'),
  S('stoneval', 'Wang RC and others. External validation of the STONE score. Ann Emerg Med 2016', 2016, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4808407/'),
  S('usct', 'Smith-Bindman R and others. Ultrasonography versus CT for suspected nephrolithiasis. N Engl J Med 2014', 2014, 'https://doi.org/10.1056/NEJMoa1404446', 'abstract only'),
  S('imaging', 'Moore CL and others. Imaging in suspected renal colic: ACEP, ACR and AUA consensus 2019', 2019, 'https://profiles.wustl.edu/en/publications/imaging-in-suspected-renal-colic-systematic-review-of-the-literat-2/', 'abstract only'),
  S('width', 'Jendeberg J and others. Size matters: width and location of a ureteral stone predict passage. Eur Radiol 2017', 2017, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5635101/'),
  S('coll', 'Coll DM and others. Spontaneous passage by stone size and location on CT. AJR 2002', 2002, 'https://doi.org/10.2214/ajr.178.1.1780101', 'abstract only'),
  S('tams', 'Meltzer AC and others. Effect of tamsulosin on passage of symptomatic ureteral stones. JAMA Intern Med 2018', 2018, 'https://doi.org/10.1001/jamainternmed.2018.2259', 'abstract only'),
  S('aua16', 'AUA and Endourology Society. Surgical management of stones, 2016', 2016, 'https://www.auanet.org/guidelines/guidelines/kidney-stones-surgical-management-guideline'),
  S('aua26', 'AUA. Surgical management of kidney and ureteral stones, 2026, part II. J Urol 2026', 2026, 'https://doi.org/10.1097/JU.0000000000004843', 'abstract only; its statements were not open'),
  S('drain', 'Borofsky MS and others. Surgical decompression and mortality in sepsis with ureteral calculi. J Urol 2013', 2013, 'https://doi.org/10.1016/j.juro.2012.09.088', 'abstract only'),
  S('colic', 'Pathan SA and others. Analgesia for renal colic in the emergency department. Lancet 2016', 2016, 'https://doi.org/10.1016/S0140-6736(16)00652-8', 'abstract only'),
  S('ketorolac', 'Ketorolac tromethamine injection label. DailyMed', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8accbb78-fc64-45d5-69b0-35c23a1d2a2e'),
  S('tamslabel', 'Tamsulosin capsules label. DailyMed', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=339c3b57-a339-4578-bfd7-46b25d911ff6'),
  S('idsa', 'American Family Physician. Management of complicated UTI: guidelines from the IDSA (2025)', 2026, 'https://www.aafp.org/afp/2026/1200/practice-guidelines-complicated-uti', 'summary of the IDSA 2025 guideline'),
  S('pyelo', 'Herness J and others. Acute pyelonephritis in adults: rapid evidence review. Am Fam Physician 2020', 2020, 'https://aafp.org/afp/2020/0801/p173.html'),
  S('aap26', 'Alverson BK and others. AAP guideline: urinary tract infection in children 8 days to 5 years. Pediatrics 2026', 2026, 'https://doi.org/10.1542/peds.2026-078565', 'abstract only; numbers confirmed from two news summaries'),
  S('aapnews', 'Healio. New AAP guidance on UTIs prefers shorter antibiotic courses', 2026, 'https://www.healio.com/news/pediatrics/20261008/new-aap-guidance-on-utis-prefers-shorter-antibiotic-courses', 'interview with the lead author'),
  S('aapsum', 'Epocrates. New AAP UTI guideline backs shorter antibiotic courses, fewer invasive tests', 2026, 'https://www.epocrates.com/online/article/new-aap-uti-guideline-backs-shorter-antibiotic-courses-fewer-invasive-tests', 'summary of the guideline'),
  S('prev', 'Shaikh N and others. Prevalence of urinary tract infection in childhood: meta-analysis. Pediatr Infect Dis J 2008', 2008, 'https://doi.org/10.1097/INF.0b013e31815e4122', 'abstract only'),
  S('prevsum', 'NEJM Journal Watch. Prevalence of pediatric urinary tract infection (summary of Shaikh 2008)', 2008, 'https://clinician.nejm.org/JW200804220000004', 'summary; rates in boys of 3 to 12 months'),
  S('renko', 'Renko M and others. Meta-analysis of the risk factors for urinary tract infection in children. Pediatr Infect Dis J 2022', 2022, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9508987'),
  S('vumc', 'Monroe Carell Jr. Children’s Hospital at Vanderbilt. Urinary tract infection practice guideline, June 2026', 2026, 'https://www.vumc.org/childrens-quality-safety/sites/default/files/public_files/Urinary-Tract-Infection-Practice-Guideline_06.2026.pdf', 'hospital guideline; dose maximums'),
  S('signs', 'Shaikh N and others. Does this child have a urinary tract infection? JAMA 2007', 2007, 'https://doi.org/10.1001/jama.298.24.2895', 'abstract only'),
  S('uticalc', 'Shaikh N and others. Reassessment of the role of race in calculating the risk for UTI (UTICalc). JAMA Pediatr 2022', 2022, 'https://doi.org/10.1001/jamapediatrics.2022.0700', 'abstract only'),
  S('cps', 'Canadian Paediatric Society. Management of urinary tract infections, August 2026', 2026, 'https://cps.ca/en/documents/position/management-urinary-tract-infections'),
  S('bag', 'American Family Physician. Fever in infants and young children 2020', 2020, 'https://aafp.org/pubs/afp/issues/2020/0901/p278.pdf'),
  S('scout', 'Zaoutis T and others. Short-course therapy for UTI in children (SCOUT). JAMA Pediatr 2023', 2023, 'https://doi.org/10.1001/jamapediatrics.2023.1979', 'abstract only'),
  S('pod', 'Halbgewachs C, Domes T. Postobstructive diuresis. Can Fam Physician 2015', 2015, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4325860/'),
  S('twist', 'Qin KR, Qu LG. Diagnosing with a TWIST: meta-analysis of a testicular torsion risk score. J Urol 2022', 2022, 'https://doi.org/10.1097/JU.0000000000002496', 'abstract only'),
  S('twisted', 'TWIST score and point-of-care ultrasound for paediatric testicular torsion. Emerg Med J 2026', 2026, 'https://doi.org/10.1136/emermed-2025-215067', 'abstract only'),
  S('twistadult', 'Validation of the TWIST score for testicular torsion in adults. Int Urol Nephrol 2021', 2021, 'https://doi.org/10.1007/s11255-020-02618-4', 'abstract only'),
  S('hours', 'Mellick LB and others. Testicle survival time after a torsion event: systematic review. Pediatr Emerg Care 2019', 2019, 'https://doi.org/10.1097/PEC.0000000000001287', 'abstract only'),
  S('turns', 'Sessions AE and others. Testicular torsion: direction, degree, duration and disinformation. J Urol 2003', 2003, 'https://doi.org/10.1097/01.ju.0000047381.36380.0e', 'abstract only'),
  S('torsafp', 'Sharp VJ and others. Testicular torsion: diagnosis, evaluation and management. Am Fam Physician 2013', 2013, 'https://aafp.org/afp/2013/1215/p835.html'),
  S('scrotfl', 'Johns Hopkins All Children’s Hospital (Florida). Acute scrotal pain clinical pathway, May 2026', 2026, 'https://www.hopkinsmedicine.org/-/media/files/allchildrens/clinical-pathways/acute-scrotal-pain-clinical-pathway--5_11_26.pdf', 'hospital pathway'),
  S('door', 'Gold DD and others. Door to detorsion time determines testicular survival. Urology 2019', 2019, 'https://doi.org/10.1016/j.urology.2019.08.003', 'abstract only'),
  S('epid', 'CDC. STI treatment guidelines: epididymitis', 2021, 'https://www.cdc.gov/std/treatment-guidelines/epididymitis.htm'),
  S('priap', 'AUA and SMSNA. Acute ischemic priapism guideline, unabridged', 2021, 'https://auanet.org/documents/Guidelines/PDF/priapism/Acute%20Ischemic%20Priapism%20an%20AUASMSNA%20Guideline%20Unabridged%20%5Bpdf%5D%202021.pdf'),
  S('para', 'Merck Manual Professional. How to do paraphimosis reduction without dorsal slit', 2025, 'https://www.merckmanuals.com/professional/genitourinary-disorders/how-to-do-genitourinary-procedures/how-to-do-paraphimosis-reduction-without-dorsal-slit'),
  S('acog783', 'ACOG Committee Opinion 783. Adnexal torsion in adolescents. Obstet Gynecol 2019', 2019, 'https://doi.org/10.1097/AOG.0000000000003373', 'abstract only'),
  S('adnexal', 'Merck Manual Professional. Adnexal torsion', 2025, 'https://www.merckmanuals.com/professional/gynecology-and-obstetrics/benign-gynecologic-lesions/adnexal-torsion'),
  S('hernia', 'Elective surgery cancellations and pediatric inguinal hernia complications. Surgery 2022', 2022, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9374501'),
  S('acep', 'ACEP. Clinical policy: patients presenting to the ED in early pregnancy. Ann Emerg Med 2017', 2017, 'https://www.acep.org/siteassets/new-pdfs/clinical-policies/cp-earlypregnancy-doc.pdf'),
  S('pb191', 'ACOG Practice Bulletin 191 and 193. Tubal ectopic pregnancy. Obstet Gynecol 2018', 2018, 'https://pubmed.ncbi.nlm.nih.gov/29470343/', 'read in a hosted copy by the sister app; the journal page is closed'),
  S('rise', 'Barnhart KT and others. Differences in serum hCG rise in early pregnancy by race and value at presentation. Obstet Gynecol 2016', 2016, 'https://pubmed.ncbi.nlm.nih.gov/27500326/'),
  S('fall', 'Butts SF and others. Predicting the decline in hCG in a resolving pregnancy of unknown location. Obstet Gynecol 2013', 2013, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3752097'),
  S('zone', 'Connolly A and others. Reevaluation of discriminatory and threshold levels for serum hCG. Obstet Gynecol 2013', 2013, 'https://pubmed.ncbi.nlm.nih.gov/23262929/', 'abstract only'),
  S('bleed', 'Hendriks E and others. First trimester bleeding: evaluation and management. Am Fam Physician 2019', 2019, 'https://www.aafp.org/pubs/afp/issues/2019/0201/p166.html'),
  S('words', 'Society of Radiologists in Ultrasound. First trimester ultrasound lexicon 2024', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11366677/'),
  S('rh', 'ASRM. Rho(D) immune globulin in the first trimester, 2026 (with the ACOG 2024 update)', 2026, 'https://www.asrm.org/practice-guidance/practice-committee-documents/position-statement-on-rhod-immune-globulin-administration-in-the-first-trimester-2026/'),
  S('prefair', 'Schreiber CA and others. Mifepristone pretreatment for early pregnancy loss. N Engl J Med 2018', 2018, 'https://pubmed.ncbi.nlm.nih.gov/29874535/', 'abstract only'),
  S('mifelabel', 'Mifepristone label. FDA 2023', 2023, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2023/020687s025lbl.pdf'),
  S('puqe', 'RCOG Green-top Guideline 69. Nausea, vomiting and hyperemesis gravidarum 2024', 2024, 'https://pubmed.ncbi.nlm.nih.gov/38311315/'),
  S('hyper', 'Hyperemesis gravidarum: review of diagnosis and treatment (PMC11019608)', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11019608/'),
  S('ondan', 'MHRA. Ondansetron: small increased risk of oral clefts in the first 12 weeks', 2020, 'https://www.gov.uk/drug-safety-update/ondansetron-small-increased-risk-of-oral-clefts-following-use-in-the-first-12-weeks-of-pregnancy'),
  S('florida', 'Florida Statutes 743.065. Unwed pregnant minor: consent to medical services', 2025, 'https://florida.public.law/statutes/fla._stat._743.065', 'statute mirror, current through fall 2025'),
  S('test', 'American Family Physician. Acute abdominal pain in adults 2023', 2023, 'https://www.aafp.org/pubs/afp/issues/2023/0600/acute-abdominal-pain-adults.html'),
  S('pb222', 'ACOG Practice Bulletin 222. Gestational hypertension and preeclampsia 2020', 2020, 'https://kansaspqc.kdhe.ks.gov/acog-gestation-htn-and-preeclampsia-practice-bulletin', 'hosted by the Kansas perinatal quality program'),
  S('hdp24', 'American Family Physician. Hypertensive disorders of pregnancy 2024', 2024, 'https://www.aafp.org/afp/2024/0300/hypertensive-disorders-of-pregnancy.pdf'),
  S('magpie', 'Magpie Trial. Magnesium sulphate for women with pre-eclampsia. Lancet 2002', 2002, 'https://doi.org/10.1016/S0140-6736(02)08778-0', 'abstract only'),
  S('ectrial', 'Eclampsia Trial Collaborative Group. Which anticonvulsant for women with eclampsia? Lancet 1995', 1995, 'https://pubmed.ncbi.nlm.nih.gov/7769899/', 'abstract only'),
  S('nice133', 'NICE NG133. Hypertension in pregnancy', 2023, 'https://www.nice.org.uk/guidance/NG133/chapter/Recommendations'),
  S('previa', 'Merck Manual Professional. Placenta previa', 2025, 'https://www.merckmanuals.com/professional/gynecology-and-obstetrics/abnormalities-of-pregnancy/placenta-previa'),
  S('abrupt', 'Placental abruption: review (PMC10176440)', 2023, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10176440/'),
  S('trauma', 'Murphy NJ, Quinlan JD. Trauma in pregnancy. Am Fam Physician 2014', 2014, 'https://www.aafp.org/pubs/afp/issues/2014/1115/p717.html'),
  S('who', 'WHO, FIGO and ICM. Consolidated guidelines on postpartum haemorrhage 2025', 2025, 'https://www.ncbi.nlm.nih.gov/books/NBK619233/'),
  S('pphafp', 'Evensen A and others. Postpartum hemorrhage: prevention and treatment. Am Fam Physician 2017', 2017, 'https://www.aafp.org/pubs/afp/issues/2017/0401/p442.html'),
  S('causes', 'Causes of postpartum haemorrhage: systematic review. Lancet 2025', 2025, 'https://pubmed.ncbi.nlm.nih.gov/40188841/', 'abstract only'),
  S('woman', 'WOMAN trial. Tranexamic acid in postpartum haemorrhage. Lancet 2017', 2017, 'https://pubmed.ncbi.nlm.nih.gov/28456509/', 'abstract only'),
  S('methergine', 'Methylergonovine maleate injection label', 2025, 'https://drugs.com/pro/methylergonovine-maleate-injection.html'),
  S('carbo', 'Carboprost tromethamine injection label. DailyMed', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3d282998-ff0c-480a-bd80-155606ef0a65'),
  S('txch', 'Texas Children’s Hospital. OB hemorrhage checklist 2024', 2024, 'https://www.texaschildrens.org/sites/tc/files/uploads/documents/OB%20Hemorrhage%20%20Checklist%2010_01_2024.pdf', 'hospital protocol'),
  S('shoulder', 'American Family Physician. Shoulder dystocia 2020', 2020, 'https://www.aafp.org/pubs/afp/issues/2020/0715/p84.html'),
  S('nrp', 'AHA and AAP. 2025 guidelines, part 5: neonatal resuscitation', 2025, 'https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/neonatal-resuscitation'),
  S('arrest', 'AHA. 2025 algorithm: cardiac arrest in pregnancy', 2025, 'https://cpr.heart.org/-/media/CPR-Files/CPR-Guidelines-Files/2025-Algorithms/Algorithm-SC-ACLS-CA-in-Pregnancy-250620.pdf?sc_lang=en'),
  S('pphead', 'Postpartum headache: review (PMC8069772)', 2021, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8069772'),
];

/* ───────────── kidney-stone ───────────── */
const stone: Topic = {
  id: 'kidney-stone', name: 'Flank pain and urine infection', short: 'Stone, UTI', pillar: 'belly', hue: 200, icon: 'Droplets',
  oneLiner: 'Most stones pass on their own. A blocked kidney with infection needs a drain today.',
  bigIdeas: [
    'Ask two questions of every stone: is there infection behind it, and is there a second working kidney? A wrong answer to either means urology now.',
    'A first flank pain over 60 is an aortic aneurysm until a probe or a CT shows the aorta.',
    'Width and place decide passage: under 3.5 mm nearly all pass, at 6.5 mm or more about 1 in 10 does.',
    'An anti-inflammatory is the first pain drug. Morphine comes second.',
    'In a febrile infant without a source, the bladder is the commonest place for a hidden bacterial infection. Collect the urine well once.',
    'A UTI that stays in the bladder and a UTI with fever are two diseases with different drugs and days.',
  ],
  tools: ['stone-journey', 'stone-score', 'uti-child'],
  facts: [
    F('The words', '- Renal colic: waves of flank pain from a ureter stretched by a blockage.\n- Hydronephrosis: urine backed up and widening the kidney’s collecting system, black on ultrasound.\n- UVJ: the ureterovesical junction, where the ureter enters the bladder; the narrowest gate.\n- Pyuria: white cells in the urine.\n- Cystitis: infection inside the bladder, no fever.\n- Pyelonephritis: infection of the kidney, usually with fever or flank pain.\n- Decompression: a stent or a nephrostomy tube that lets trapped urine out.', ['stone', 'idsa', 'drain']),
    F('Why it hurts, and where', 'The stone does not cut its way down. Pressure behind it stretches the capsule and the ureter wall, and the wall squeezes in waves.\n- Upper ureter: flank and back.\n- Middle: front of the belly, can look like appendicitis.\n- Lower ureter and UVJ: groin, testicle or labia, with urgency and frequency.\nThe patient paces. A patient who lies still has peritonitis until shown otherwise: see [[belly-pain]].', ['width'], {}),
    F('Mimics that kill', '- Aortic aneurysm: first “colic” over 60, or any faint. Put a probe on the aorta before the label. See [[aortic]].\n- Ectopic pregnancy: test every patient who can be pregnant. See [[early-pregnancy]].\n- Torsion of a testicle or ovary: examine the groin. See [[testicle-groin]].\n- Appendicitis and a perforated bowel.\nIn the STONE cohorts, another important cause turned up in 0.3% and 1.6% of the high-score patients, and in 5.8% to 7.6% of the others in a wider test.', ['stone', 'stoneval']),
    F('How likely is a stone? The STONE score', 'Adults only, 0 to 13 points: Sex male 2; Timing under 6 hours 3, 6 to 24 hours 1; Origin non-Black 3; Nausea alone 1, vomiting 2; Erythrocytes on the dipstick 3.\n- 0 to 5: stone in 9% at first validation, 14% in nine other EDs.\n- 6 to 9: 51% and 32%.\n- 10 to 13: 89% and 73%.\nIt was built without patients who had fever, white cells in the urine, trauma, cancer or kidney disease. A high score misses about half of the stones (sensitivity 53%, 48 to 59) and does not replace imaging. The origin item reflects who came to two EDs, not biology.', ['stone', 'stoneval'], { varies: true }),
    F('Imaging: ultrasound first', 'In 2,759 adults, starting with ultrasound instead of CT missed no more dangerous diagnoses (0.4% in all arms), gave less radiation, and led to the same number of return visits.\n- Children and pregnant patients: ultrasound first.\n- Known stone former, typical pain that settles, no fever: ultrasound or no imaging is accepted.\n- Low-dose CT without contrast when the answer would change the plan: first episode in an older adult, pain that does not settle, fever, one kidney.\nHydronephrosis plus a jet missing on that side supports a blocking stone. A dry patient may show none.', ['usct', 'imaging']),
    F('Pain: an anti-inflammatory first', '- Ketorolac 30 mg IV once. Give 15 mg if 65 or older, under 50 kg or with reduced kidney function. Correct dehydration first. Not in advanced kidney disease, bleeding, late pregnancy or labor.\n- Acetaminophen 1 g IV or oral when an anti-inflammatory is barred.\n- Morphine 0.1 mg/kg IV if pain stays.\nOf 1,644 adults, pain halved in 30 minutes in 68% with diclofenac, 66% with IV acetaminophen and 61% with morphine.\n- Child: ibuprofen 10 mg/kg by mouth from 6 months. The US ketorolac label gives no dose under 17 years.\nExtra IV fluid does not flush a stone out; give fluid for dehydration.', ['ketorolac', 'colic']),
    F('Will it pass?', 'Passage within 20 weeks by width on CT (392 adults):\n- under 3.5 mm: 98%\n- 3.5 to 4.4 mm: 81%\n- 4.5 to 5.4 mm: 65%\n- 5.5 to 6.4 mm: 33%\n- 6.5 mm and over: 9%\nBy place: upper ureter 55%, middle 78%, lower 92%, UVJ 94%. At four weeks the same places gave 52%, 62%, 84% and 91%.\nReports often give the longest side. The width, the smallest measured diameter, predicts better.', ['width', 'coll']),
    F('Tamsulosin: who gains', 'The AUA offers an alpha blocker for a stone up to 10 mm in the lower ureter. For small stones it does little: in 512 ED adults with stones averaging 3.8 mm, 50% passed with tamsulosin and 47% with placebo. The gain, if any, is in the 5 to 10 mm group.\n- Adult: tamsulosin 0.4 mg once daily for up to 4 weeks, off label. Warn about dizziness on standing. Tell a patient awaiting cataract surgery to inform the eye surgeon.\n- Child: the AUA allows it for stones up to 10 mm; the label does not. Leave that choice to pediatric urology.\nA stone that has not moved out in 4 to 6 weeks needs a procedure. This is the 2016 text; a 2026 edition is out, so check it for changes.', ['aua16', 'aua26', 'tams', 'tamslabel'], { varies: true }),
    F('Infected and blocked: drain today', 'Fever, chills, low pressure or white cells with a blocking stone is pus under pressure. Antibiotics cannot reach a kidney that does not drain.\n- Cultures, ceftriaxone 1 to 2 g IV (or broader by local resistance), fluids by [[sepsis]] rules.\n- Call urology and interventional radiology at once: stent or nephrostomy. The stone waits.\nIn 1,712 patients with a stone and sepsis, 19.2% died without drainage and 8.8% with it.\nDrain or admit also for one kidney, both sides blocked, rising creatinine, or pain and vomiting that do not stop.', ['drain', 'aua16', 'pyelo']),
    F('Adult urine infection: two boxes', 'IDSA redrew the line. Uncomplicated: confined to the bladder, no fever, woman or man. Complicated: beyond the bladder, which means pyelonephritis, fever, bacteremia or a catheter.\n- Pyelonephritis, well and keeping fluids down: culture, then levofloxacin 750 mg daily for 5 days or ciprofloxacin 500 mg twice daily for 7 days. Give ceftriaxone 1 g first where resistance passes 10%.\n- Any other effective drug: 7 days once improving. Bacteremia: 7 days, not 14.\n- Never nitrofurantoin or fosfomycin for the kidney.\n- Admit: pregnancy, vomiting, blockage, sepsis, failed oral drug.\n- Image: sepsis, suspected stone, new kidney failure, or no better in 48 to 72 hours.', ['idsa', 'pyelo'], { updated: 'Updated 2025' }),
    F('Febrile child: who has a UTI?', 'About 7% of febrile infants. Girls: 7.5% at 0 to 3 months, 5.7% at 3 to 6, 8.3% at 6 to 12, then 2.1%. Boys under 3 months: 20.1% if uncircumcised, 2.4% if circumcised; at 3 to 6 months 3.3% in all boys; at 6 to 12 months 7.3% if uncircumcised.\nWhat raises the odds: earlier UTI (likelihood ratio 2.3 to 2.9), over 40 °C or 104 °F (3.2), suprapubic tenderness (4.4), over 39 °C for more than 48 hours with no source (4.0). A clear other source with under 39 °C lowers them (0.37).\nThe UTICalc tool found 95 to 97 of 100 infections at a 2% testing threshold; its 2022 version replaced race with earlier UTI and days of fever. Under 90 days the fever itself needs a plan: [[infant-fever]].', ['prev', 'prevsum', 'renko', 'signs', 'uticalc']),
    F('Child: collect, decide, treat', '- Collect: toilet-trained, clean catch. In diapers, catheter for culture. A bag may screen; never culture it (88% to 99% of positive bag cultures are false).\n- UTI = white cells in urine plus growth: 10,000 CFU/mL or more by catheter, 100,000 by clean catch.\n- Oral drug from the start if over 28 days and drinking; IV first at 8 to 28 days.\n- Febrile: cephalexin 100 mg/kg/day in 4 doses (up to 4 g a day), 5 to 7 days. No fever, 2 years and over: 50 mg/kg/day, 3 to 5 days.\n- Vomiting or ill: ceftriaxone 50 mg/kg IV or IM once daily (up to 1 g).\n- Kidney and bladder ultrasound after a first febrile UTI. No routine cystogram if it is normal.\nCanada still asks for at least 7 days with fever and 50,000 CFU/mL by catheter.', ['aapnews', 'aapsum', 'aap26', 'cps', 'vumc', 'bag'], { updated: 'Updated 2026', varies: true }),
    F('Cannot pass urine', 'Retention is a full bladder that will not empty. Scan it, pass a catheter, record the volume.\n- Then watch the hourly output: more than 200 mL/hour for 2 hours, or more than 3 L in a day, is postobstructive diuresis. Check electrolytes and replace only part of the loss.\n- Ask about new leg weakness, numb saddle or back pain: cord or cauda equina pressure, see [[back-pain]].\n- Children: constipation, infection, a drug, or a sacral problem. A baby boy with a weak stream may have urethral valves.\nCatheter details: Uroflow Master.', ['pod']),
  ],
  traps: [
    'Calling first flank pain at 68 a stone without looking at the aorta.',
    'Sending home a febrile patient with a 4 mm stone because “4 mm always passes”.',
    'Ruling out a stone because the dipstick shows no blood, or ruling one in because it does.',
    'Nitrofurantoin for fever with flank pain.',
    'Treating a positive bag culture in a baby.',
    'Hydronephrosis on one side read as normal because the creatinine is normal. One healthy kidney keeps the creatinine down.',
  ],
};
const stoneQ: Question[] = [
  Q('kidney-stone', 1, 'A 52-year-old woman has left flank pain, temperature 39.1 °C (102.4 °F), pressure 92/54 and a 5 mm stone in the lower left ureter with hydronephrosis. Antibiotics are running. What must happen next?', ['Tamsulosin and a urology visit in two weeks', 'Shock wave treatment of the stone tonight', 'Urgent stent or nephrostomy drainage', 'A second antibiotic and a repeat CT in 24 hours'], 2, 'Infection behind a blockage needs drainage at once; the drug does not reach a kidney that makes no urine. In sepsis with a ureteral stone, 19.2% died without drainage and 8.8% with it. Breaking the stone while infected spreads bacteria, so the stone waits.', ['drain', 'aua16']),
  Q('kidney-stone', 2, 'A 71-year-old man with hypertension has his first left flank pain and felt faint in the shower. Urine dipstick shows blood. What comes first?', ['Bedside ultrasound of the aorta', 'Ketorolac and discharge with a strainer', 'STONE score to decide on CT', 'Ultrasound of the kidneys by radiology tomorrow'], 0, 'First colic at his age with a faint is a leaking aneurysm until the aorta is seen, and a probe does that in a minute. Blood in the urine does not exclude it. The STONE score sorts stone odds and says nothing about an aorta.', ['stone', 'imaging']),
  Q('kidney-stone', 3, 'CT shows a stone 3 mm wide at the bladder junction in a 34-year-old man with no fever and settled pain. He asks for the drug that makes it pass. What does the evidence say?', ['Tamsulosin doubles his chance of passing it', 'Tamsulosin is contraindicated under 40', 'He needs ureteroscopy this week', 'It will very likely pass without a drug'], 3, 'Stones under 3.5 mm passed in 98% and stones at the junction in 94%. In 512 ED patients with small stones, tamsulosin gave 50% against 47% with placebo. An alpha blocker is worth offering for 5 to 10 mm in the lower ureter.', ['width', 'tams', 'aua16']),
  Q('kidney-stone', 4, 'A 9-month-old girl has 39.6 °C (103.3 °F) for three days and no source. A bag urine shows leukocyte esterase. What is the right next step?', ['Send the bag urine for culture', 'Collect a catheter sample for culture', 'Start nitrofurantoin for 10 days', 'Repeat the bag sample in 24 hours if fever stays'], 1, 'A bag may be used to screen, but 88% to 99% of positive bag cultures are false, so a positive screen needs a catheter sample. Nitrofurantoin does not treat a kidney. Waiting a day in a girl under 1 year with three days of high fever leaves a likely UTI untreated.', ['bag', 'cps', 'signs']),
  Q('kidney-stone', 5, 'A 27-year-old woman, not pregnant, has right flank pain, 38.6 °C (101.5 °F), normal pressure, and drinks well. Local resistance to fluoroquinolones is 14%. Which plan fits?', ['Nitrofurantoin 100 mg twice daily for 5 days', 'Fosfomycin 3 g by mouth once', 'Ceftriaxone 1 g now, then ciprofloxacin 7 days', 'Hospital admission for 14 days of IV ceftriaxone'], 2, 'Pyelonephritis in a well patient is treated at home. Where resistance to the oral drug passes 10%, one parenteral dose covers the gap until the culture is back. Nitrofurantoin and fosfomycin do not reach the kidney tissue, and 14 IV days is far more than she needs.', ['pyelo', 'idsa']),
  Q('kidney-stone', 6, 'Which patient with a 4 mm stone cannot go home today?', ['Normal vitals, pain controlled, 4 mm in the upper ureter', 'Pain controlled, only one kidney', 'Blood in the urine and mild hydronephrosis', 'A third stone in five years'], 1, 'One kidney with a blocked ureter means no working kidney. Mild hydronephrosis and blood are expected with a stone. An upper stone passes less often, but with controlled pain and no infection it can be watched for 4 to 6 weeks.', ['aua16', 'width']),
  Q('kidney-stone', 7, 'A 3-year-old has burning urine, no fever, and a clean catch with white cells. Under the 2026 AAP guideline, how long should the antibiotic last?', ['1 day', '3 to 5 days', '10 to 14 days', '7 to 10 days'], 1, 'Afebrile cystitis from 2 years of age needs 3 to 5 days; most febrile infections need 5 to 7. Ten days was the older habit. In SCOUT, failure was 4.2% with 5 days and 0.6% with 10 days, low in both groups.', ['aapsum', 'scout']),
];
const stoneC = C('kidney-stone', [
  ['Hydronephrosis', 'A collecting system widened by backed-up urine; black branching space on ultrasound.'],
  ['Infected obstructed kidney: treatment', 'Antibiotics plus urgent drainage by stent or nephrostomy. The stone is treated later.'],
  ['Passage by width: under 3.5 mm, about 5 mm, 6.5 mm and over', '98%, 65%, 9% within 20 weeks.'],
  ['Passage by place: upper ureter and UVJ', '55% and 94% within 20 weeks.'],
  ['Ketorolac dose for renal colic, adult', '30 mg IV once; 15 mg if 65 or over, under 50 kg or reduced kidney function.'],
  ['Who may gain from tamsulosin', 'Adults with a 5 to 10 mm stone in the lower ureter: 0.4 mg daily, up to 4 weeks, off label.'],
  ['Complicated UTI (IDSA 2025)', 'Infection beyond the bladder: pyelonephritis, fever, bacteremia, or a catheter. Usual course 7 days.'],
  ['UTI in a child: definition (AAP 2026)', 'White cells in urine plus 10,000 CFU/mL or more by catheter, or 100,000 by clean catch.'],
  ['UTI rate in febrile boys under 3 months', '20.1% if uncircumcised, 2.4% if circumcised.'],
  ['Postobstructive diuresis', 'More than 200 mL/hour for 2 hours, or more than 3 L in 24 hours, after retention is relieved.'],
]);
const stoneCases: CaseFile[] = [
  { id: 'case-kidney-stone-1', topic: 'kidney-stone', title: 'Three days of fever, no source', setting: 'Pediatric ED, morning. Inaya, 8 months, 8 kg, brown skin. Fever for three days, drinks half her bottles, no cough, no rash.', src: ['gu-prev', 'gu-signs', 'gu-aapsum', 'gu-aapnews', 'gu-cps', 'gu-bag'], takeaway: 'High fever for two days without a source in a girl under 1 year: get a clean urine sample, treat by mouth, scan the kidneys later.',
    steps: [
      { prompt: 'You find nothing on the exam. How likely is a UTI?', data: data([['Temp', '39.7 °C (103.5 °F)', 'high'], ['HR', '158', 'high'], ['RR', '38'], ['Capillary refill', '2 s'], ['Exam', 'no source']]), choices: [
        { text: 'About 1%: she has no urinary symptoms', feedback: 'Babies do not report symptoms. Fever is the symptom.' },
        { text: 'Roughly one in four', correct: true, feedback: 'Right. The baseline for girls of 6 to 12 months is 8.3%. Over 39 °C for more than 48 hours without a source carries a likelihood ratio of 4.0, which gives about 27%.' },
        { text: 'So likely that you can treat without a sample', feedback: 'Three of four such babies do not have a UTI. Without a sample you will never know.' },
      ] },
      { prompt: 'She wears diapers. How do you collect?', choices: [
        { text: 'Catheter sample for dipstick and culture', correct: true, feedback: 'Right. Her odds are high, so go straight to a sample you can culture.' },
        { text: 'Bag sample for culture', feedback: 'Most positive bag cultures are false. A bag can only screen, and only when the odds are low.' },
        { text: 'Cotton balls in the diaper, sent for culture', feedback: 'Heavy contamination. It cannot confirm an infection.' },
      ] },
      { prompt: 'The dipstick shows leukocyte esterase 3+. She takes her bottle and looks well. Treatment?', data: data([['Leukocyte esterase', '3+', 'high'], ['Nitrite', 'negative'], ['White cells', '40 per field', 'high']]), choices: [
        { text: 'Admit for IV antibiotics', feedback: 'Not needed. Over 28 days, drinking and well means an oral drug from the start.' },
        { text: 'Wait for the culture', feedback: 'Pyuria with this fever is enough to start. Delay risks scarring.' },
        { text: 'Cephalexin 200 mg by mouth four times daily', correct: true, feedback: 'Right. 100 mg/kg/day x 8 kg = 800 mg a day, in 4 doses of 200 mg. A negative nitrite does not argue against UTI in a baby who empties the bladder often.' },
        { text: 'Nitrofurantoin by mouth, four times a day for 7 days', feedback: 'It treats the bladder only. A febrile UTI may be in the kidney.' },
      ] },
      { prompt: 'Culture: E. coli, 60,000 CFU/mL, sensitive. She is afebrile on day 2. What do you plan?', choices: [
        { text: 'Finish 5 to 7 days and book a kidney ultrasound', correct: true, feedback: 'Right. The count passes the catheter threshold, and the scan follows a first febrile UTI.' },
        { text: 'Cystogram next week, as after every first febrile UTI', feedback: 'Only if the ultrasound is abnormal or a febrile UTI comes back.' },
        { text: 'Stop now, because the count is under 100,000', feedback: 'That limit is for a clean catch. By catheter the threshold is 10,000 in the US and 50,000 in Canada.' },
      ] },
    ] },
  { id: 'case-kidney-stone-2', topic: 'kidney-stone', title: 'The stone with a chill', setting: 'Community ED, 11 pm. Mr. Alvarez, 58, light brown skin, diabetes. Right flank pain since noon, now shaking.', src: ['gu-drain', 'gu-aua16', 'gu-ketorolac', 'gu-width', 'gu-usct'], takeaway: 'Fever changes a stone from a wait-and-see problem to a drain-tonight problem, whatever its size.',
    steps: [
      { prompt: 'First look.', data: data([['Temp', '38.9 °C (102 °F)', 'high'], ['HR', '118', 'high'], ['BP', '101/58'], ['Glucose', '244 mg/dL', 'high'], ['Lactate', '3.1 mmol/L', 'high']]), choices: [
        { text: 'Bedside ultrasound of aorta and kidneys, cultures, antibiotics', correct: true, feedback: 'Right. The probe answers two questions in two minutes: is it the aorta, and is the kidney blocked?' },
        { text: 'STONE score first', feedback: 'The score was built without febrile patients. It does not apply to him.' },
        { text: 'Pain relief, fluids, and antibiotics once the urine culture is back', feedback: 'He meets sepsis criteria. Waiting costs him.' },
      ] },
      { prompt: 'Aorta 2 cm. The right kidney shows a wide black branching center. Low-dose CT: 5 mm stone in the upper ureter. Who do you call?', choices: [
        { text: 'Nobody yet: 5 mm passes in two of three', feedback: 'That number is for clean urine. Behind this stone is infected urine under pressure.' },
        { text: 'The ward, for IV antibiotics and a new look in the morning', feedback: 'Without drainage, deaths were 19.2% against 8.8% with it.' },
        { text: 'Urology and radiology, for drainage tonight', correct: true, feedback: 'Right. Stent or nephrostomy, whichever is faster in your hospital. If neither is possible, transfer now.' },
      ] },
      { prompt: 'He asks for pain relief. Creatinine is 1.9 mg/dL (168 µmol/L), it was 0.9.', data: data([['Creatinine', '1.9 mg/dL', 'high'], ['Pain', '9 of 10', 'high']]), choices: [
        { text: 'Ketorolac 30 mg IV', feedback: 'New kidney injury with low volume bars it. In a healthy adult it would be first.' },
        { text: 'Small IV doses of morphine, with acetaminophen', correct: true, feedback: 'Right. The kidney is injured and he is dry, so avoid the anti-inflammatory.' },
        { text: 'No analgesic until urology has examined him tonight', feedback: 'Pain relief hides nothing that matters here.' },
      ] },
      { prompt: 'A stent drains cloudy urine. Two days later he is well and asks about the stone.', choices: [
        { text: 'It was dissolved by the stent', feedback: 'A stent goes past the stone. It dissolves nothing.' },
        { text: 'It is removed later, after treatment of the infection', correct: true, feedback: 'Right. Drain first, stone later. Make sure he knows the stent must come out, and by when.' },
        { text: 'It should be broken up today while he is still asleep', feedback: 'Manipulating a stone in infected urine can bring the sepsis back.' },
      ] },
    ] },
];

/* ───────────── testicle-groin ───────────── */
const groin: Topic = {
  id: 'testicle-groin', name: 'Torsion and other pelvic clocks', short: 'Torsion', pillar: 'belly', hue: 260, icon: 'Timer',
  oneLiner: 'Organs on a stalk, and tissue in a ring: each has hours, and the ED uses most of them.',
  bigIdeas: [
    'Sudden pain in one testicle is torsion until a surgeon, a clear exam or a good Doppler says otherwise.',
    'With a high TWIST score call urology first. The ultrasound may happen only if it delays nothing.',
    'After 6 hours the testicle is not lost: 79% survived at 7 to 12 hours. Never let the clock talk you out of the operating room.',
    'Boys with belly pain or vomiting hide the real place out of shame. Examine the scrotum in every boy with belly pain.',
    'Flow on Doppler does not exclude an ovarian torsion, and an ovary without a cyst can twist in a girl.',
    'Priapism, a trapped foreskin and an irreducible hernia are the same problem: blood goes in, cannot get out, tissue dies.',
  ],
  tools: ['torsion-clock', 'twist-score', 'scrotum-sorter'],
  facts: [
    F('The words', '- Testicular torsion: the spermatic cord twists and closes first its veins, then its artery.\n- Bell-clapper deformity: the testicle hangs free inside its lining, so it can spin. It is on both sides in up to 80%.\n- Detorsion: untwisting, by hand or in surgery. Orchiopexy: stitching the testicle in place.\n- Appendix testis: a tiny tag on the testicle that can twist on its own, painful but harmless.\n- Cremasteric reflex: stroking the inner thigh lifts the testicle of that side.\n- Paraphimosis: a retracted foreskin stuck behind the glans.\n- Priapism: an erection over 4 hours without sexual stimulation.\n- Incarcerated hernia: cannot be pushed back. Strangulated: its blood supply is cut.', ['torsafp', 'priap']),
    F('Who gets a torsion', 'About 3.8 per 100,000 boys and men under 18 each year, with two peaks: around birth and at puberty. In a Florida hospital pathway, 65% of cases fall between 12 and 18 years. Adults get it too.\nAmong 238 boys with an acute scrotum, 16% had torsion, 46% a twisted appendix and 35% epididymitis.\nTypical: sudden pain on one side, vomiting, a hard, high testicle and no cremasteric reflex. Pain that came and went before points to a testicle that twists and frees itself: refer that boy even when he is well.', ['torsafp', 'scrotfl']),
    F('TWIST score', 'Swelling 2, hard testicle 2, absent cremasteric reflex 1, nausea or vomiting 1, high-riding testicle 1. Total 0 to 7.\n- 5 to 7: specificity 97.5%. Urology and the operating room, no imaging needed.\n- 3 to 4: Doppler now, urology told.\n- 0 to 2: torsion unlikely; sensitivity of the cutoff 98.4% in 1,060 children.\nScored by emergency doctors in 512 children it missed more: a cutoff of 3 caught 91% (80 to 97). Use it to sort speed, not to send home a boy whose story fits. In 68 adults none of 23 with 0 to 2 points had torsion.', ['twist', 'twisted', 'twistadult', 'scrotfl'], { updated: 'Updated 2026' }),
    F('The hours', 'Testicles alive after treatment, by hours of pain (1,283 patients):\n- 0 to 6: 97%\n- 7 to 12: 79%\n- 13 to 18: 61%\n- 19 to 24: 43%\n- 25 to 48: 24%\n- over 48: 7%\nThese count survival at surgery. Some shrink later: 27% in one series of 200. The count starts with the pain, and the ED adds to it: median door-to-untwisting time was 107 minutes for testicles that lived and 160 for those that did not.', ['hours', 'turns', 'door']),
    F('Doppler ultrasound', 'It looks for flow in the testicle and a whirlpool in the cord. Sensitivity 88.9% and specificity 98.8% in one review; hospital ranges run from 69% to 100%.\n- No flow, or a whirlpool: surgery.\n- Normal flow: a partial or a just-released twist can look like this. If the story fits, urology still sees him.\n- More flow than the other side: infection, a twisted appendix, or a testicle that has just untwisted.\nSmall testicles before puberty have little flow to see. Compare the two sides.', ['torsafp', 'scrotfl', 'twisted']),
    F('Untwisting by hand', 'For a wait before surgery, never in place of it. Give an IV opioid or a cord block by someone trained.\n- Start medial to lateral, like opening a book: the patient’s right testicle turns counterclockwise seen from his feet, the left clockwise.\n- One turn is often too little: the median was 360 degrees, and up to 1,080 was found.\n- If pain gets worse, turn the other way. A third of 162 testicles had twisted laterally.\n- Success: the pain stops, the testicle drops, flow returns.\nHe still goes to surgery now: 32% kept some twist after it, and the other side needs fixing.', ['turns', 'torsafp']),
    F('Newborn torsion', 'The whole cord twists, often before birth. A hard, dark, swollen, usually painless side in a newborn. Only about 9% are saved.\nCall urology or pediatric surgery at once all the same: a twist after birth can be saved, and the other side is at risk. On dark skin the color change is easy to miss; feel for a hard, fixed mass.\nA reflex missing under 6 months means nothing.', ['torsafp', 'scrotfl']),
    F('Appendix testis and epididymitis', '- Appendix testis: school age, pain builds, one tender point at the upper pole, sometimes a blue dot through the skin (hard to see on dark skin). Reflex present, flow normal or increased. Rest, ibuprofen, heals in days.\n- Epididymitis: pain over a day or more, tender behind the testicle, fever or burning.\nCDC drugs: chlamydia or gonorrhea likely: ceftriaxone 500 mg IM once (1 g from 150 kg) + doxycycline 100 mg twice daily for 10 days. Insertive anal sex: ceftriaxone + levofloxacin 500 mg daily for 10 days. Bowel bacteria only, for example after instruments: levofloxacin 10 days.\nTest for gonorrhea, chlamydia, HIV and syphilis; treat partners of the last 60 days; recheck if no better in 72 hours. In a child before puberty, culture the urine and look for torsion again.', ['epid', 'scrotfl', 'torsafp']),
    F('Erection over 4 hours', 'Low-flow (ischemic) priapism is painful and rigid; the blood inside has pO2 under 30, pCO2 over 60 mmHg and pH under 7.25. High-flow, after an injury, is less rigid, painless and can wait.\n- Aspirate old blood through a needle in the side of the shaft after a block.\n- Phenylephrine 100 to 500 mcg in 1 mL into the shaft, repeat after 5 minutes or more, watching pressure and pulse. The guideline sets no maximum count; stop if the pressure climbs.\n- No success after about 1 hour: urology for a shunt. Over 36 hours drugs often fail.\nSickle cell disease: treat the shaft at the same time as the crisis, and use no cold saline. Boys get this too: the dose is urology’s.', ['priap']),
    F('Trapped foreskin', 'Paraphimosis is often made by a hospital: someone pulled the foreskin back for a catheter and left it.\n- Anesthetic gel 20 to 30 minutes, or a ring block without epinephrine.\n- Squeeze the swelling in your palm for 5 to 10 minutes.\n- Push the glans back with both thumbs while the fingers draw the foreskin forward over it.\n- Still stuck: small needle punctures to let fluid out, then a slit by someone trained.\nSugar takes hours, so not when the tip is dark. In a child, never force back a foreskin that does not retract; that is normal.', ['para']),
    F('Twisted ovary', 'Sudden pelvic pain that comes and goes, with nausea or vomiting. Risk: an ovary over 4 cm, a cyst, fertility drugs, pregnancy, an earlier torsion.\n- Pregnancy test, then ultrasound for a large ovary on one side.\n- No scan confirms or excludes it, and Doppler flow must not decide. Up to 46% of young patients have no cyst or mass.\n- Suspicion is enough for laparoscopy, though half of those operated do not have torsion.\n- Surgeons untwist and keep even a dark ovary.\nIt happens before the first period too. Do not call it appendicitis without looking at the ovary.', ['acog783', 'adnexal']),
    F('Groin lumps', 'In babies a hernia gets stuck early: 10.3% of 571 infants with an inguinal hernia, 6.6% of all children in the same study.\n- Soft, no fever, well: opioid, calm, gentle steady pressure toward the ring. Then surgery soon, not a visit in months.\n- Red, hard, fever, green vomiting, or sick: do not push. Surgeon now, see [[bowel-vessels]].\n- In a girl the lump may be the ovary.\n- Hard groin lump and an empty side of the scrotum: torsion of an undescended testicle.', ['hernia', 'torsafp']),
    F('Skin that hurts more than it looks', 'Pain beyond the redness, crackling, dark or numb skin of the scrotum or perineum in an ill patient, often with diabetes, is necrotizing infection (Fournier). Surgeon first, broad antibiotics, no wait for a CT. Derm Master covers the drugs. CDC lists it among the reasons to doubt a simple epididymitis.', ['epid']),
    F('Teenagers and privacy', 'Ask the parent to step out for part of the visit. Explain each step, offer a chaperone, uncover one part at a time.\nSay it plainly: “Belly pain sometimes starts in a testicle, so I check that in everyone.” He may have waited hours to mention it. Write down the hour when the pain began, not the hour when he told someone.', ['scrotfl']),
  ],
  traps: [
    'Waiting for an ultrasound with a TWIST score of 6.',
    'Giving up at 10 hours of pain.',
    'Belly pain and vomiting in a 14-year-old boy, scrotum not examined.',
    'Letting him go home because untwisting by hand worked.',
    'Reading Doppler flow as proof that the ovary is safe.',
    'Forgetting to pull the foreskin forward after placing a catheter.',
  ],
};
const groinQ: Question[] = [
  Q('testicle-groin', 1, 'A 14-year-old has 3 hours of right testicular pain and vomited twice. The testicle is swollen, hard and high, and the cremasteric reflex is absent. What is the next step?', ['Doppler ultrasound in radiology', 'Ceftriaxone and doxycycline', 'Urology now for surgery', 'Urinalysis, then decide'], 2, 'His TWIST score is 7 of 7, and 5 or more has a specificity of 97.5%. Imaging only spends time. Urine and antibiotics belong to epididymitis, which builds slower and rarely lifts and hardens the testicle.', ['twist', 'scrotfl']),
  Q('testicle-groin', 2, 'A 16-year-old comes 11 hours after the pain began. A colleague says it is too late to call the surgeon. What does the pooled evidence show at 7 to 12 hours?', ['About 79% survive', 'About 43% survive', 'About 24% survive', 'Under 10% survive the first day'], 0, 'In 1,283 patients, 79.3% of testicles survived at 7 to 12 hours. The 43% belongs to 19 to 24 hours and 24% to 25 to 48 hours. Even after a day some survive, so time never cancels the operation.', ['hours']),
  Q('testicle-groin', 3, 'The nearest urologist is 90 minutes away. You turn the left testicle outward and the pain gets much worse. What now?', ['Stop; the diagnosis was wrong', 'Turn it the other way', 'Give more opioid and turn further outward', 'Send him for a Doppler first'], 1, 'In one third of 162 torsions the testicle had twisted laterally, so outward turning tightens it. Worse pain is the signal to reverse. Going further outward adds a turn, and stopping leaves the cord closed for 90 more minutes.', ['turns']),
  Q('testicle-groin', 4, 'A 12-year-old girl has had waves of right lower pain and vomiting since the morning. Ultrasound: right ovary 5.5 cm, left 2.4 cm, arterial flow present on both sides. What is correct?', ['Flow excludes torsion', 'CT to look for appendicitis', 'Discharge with a repeat scan in 6 weeks', 'Gynecology now for laparoscopy'], 3, 'ACOG says that Doppler flow alone must not guide the decision, and a one-sided large ovary with this story is enough for surgery. Up to 46% of young patients have no mass at all. CT and waiting cost the ovary.', ['acog783', 'adnexal']),
  Q('testicle-groin', 5, 'A man with sickle cell disease has had a painful rigid erection for 6 hours. Blood from the shaft is dark: pH 7.10, pO2 18, pCO2 78. Which treatment is right?', ['Fluids, opioids and exchange transfusion first', 'Aspiration and phenylephrine into the shaft', 'Irrigation with cold saline', 'Observation, since flow is high'], 1, 'The gas shows trapped, starved blood, so the shaft is treated now. Crisis care runs alongside and does not replace it. Cold saline can trigger sickling, and high-flow priapism would show near-arterial blood.', ['priap']),
  Q('testicle-groin', 6, 'An 8-year-old has had 2 days of scrotal pain, a tender point at the upper pole, a normal cremasteric reflex and no vomiting. Doppler shows more flow on that side. What is it?', ['Testicular torsion', 'Twisted appendix testis', 'Strangulated inguinal hernia', 'Testicular cancer'], 1, 'Point tenderness at the upper pole, a present reflex and increased flow fit a twisted appendix testis, the commonest cause in boys (46% in one series). It heals with rest and ibuprofen. Torsion would lower the flow and lift the testicle.', ['scrotfl', 'torsafp']),
];
const groinC = C('testicle-groin', [
  ['Bell-clapper deformity', 'The testicle hangs free inside its lining and can spin. Both sides in up to 80%.'],
  ['TWIST items', 'Swelling 2, hard 2, no cremasteric reflex 1, nausea or vomiting 1, high-riding 1.'],
  ['TWIST bands', '0 to 2 unlikely; 3 to 4 Doppler now; 5 to 7 urology and surgery without imaging.'],
  ['Testicular survival at 0-6, 7-12, 19-24 and over 48 hours', '97%, 79%, 43%, 7%.'],
  ['Manual detorsion: direction', 'Medial to lateral first, like opening a book. Worse pain: reverse. One third twist the other way.'],
  ['After successful manual detorsion', 'Surgery still follows at once: 32% keep some twist, and the other side needs fixing.'],
  ['Ischemic priapism on a shaft blood gas', 'pO2 under 30, pCO2 over 60 mmHg, pH under 7.25.'],
  ['Phenylephrine for priapism, adult', '100 to 500 mcg in 1 mL into the shaft, at least 5 minutes apart, with pressure and pulse monitored.'],
  ['Ovarian torsion and Doppler', 'Flow does not exclude it. The diagnosis is made at laparoscopy.'],
  ['Epididymitis, chlamydia or gonorrhea likely', 'Ceftriaxone 500 mg IM once + doxycycline 100 mg twice daily for 10 days.'],
]);
const groinCases: CaseFile[] = [
  { id: 'case-testicle-groin-1', topic: 'testicle-groin', title: 'Belly pain at practice', setting: 'Rural ED, 8 pm. Malik, 13, 50 kg, dark brown skin. Triage note: “lower belly pain, vomited once.” His father is in the room.', src: ['gu-twist', 'gu-hours', 'gu-turns', 'gu-scrotfl', 'gu-torsafp'], takeaway: 'Look under the gown of every boy with belly pain, call urology on the score, untwist by hand while the car is on its way.',
    steps: [
      { prompt: 'The belly is soft. He looks at the floor when you ask where it began.', data: data([['HR', '112', 'high'], ['Temp', '36.8 °C (98.2 °F)'], ['BP', '124/70'], ['Belly', 'soft, no focal tenderness']]), choices: [
        { text: 'CT of the belly with contrast to look for appendicitis', feedback: 'Radiation and an hour, and the scan may not include the answer.' },
        { text: 'Ask his father to step out, then examine the groin', correct: true, feedback: 'Right. With his father outside he says it began in the left testicle at 4:30 pm. That is 3 and a half hours.' },
        { text: 'Ondansetron, fluids and a recheck in two hours', feedback: 'Two hours is a third of the best window.' },
      ] },
      { prompt: 'The left side is swollen and higher than the right. The testicle is firm but not hard. No reflex. TWIST?', data: data([['Swelling', 'yes'], ['Hard', 'no'], ['High-riding', 'yes'], ['Reflex', 'absent', 'low'], ['Vomiting', 'yes']]), choices: [
        { text: '3', feedback: 'Swelling counts 2. Add the high position, the reflex and the vomiting.' },
        { text: '5', correct: true, feedback: 'Right. 2 + 1 + 1 + 1 = 5, the high band.' },
        { text: '7', feedback: 'That needs a hard testicle too (2 more points).' },
      ] },
      { prompt: 'Urology is 70 minutes away by road. Radiology can scan him in 45 minutes. What do you do?', choices: [
        { text: 'Doppler first, so that the surgeon has proof', feedback: 'A score of 5 is the proof the surgeon needs. You would lose 45 minutes.' },
        { text: 'Call urology, book the transfer, and untwist while you wait', correct: true, feedback: 'Right. The three run at the same time.' },
        { text: 'Antibiotics for epididymitis and a urology visit tomorrow morning', feedback: 'By tomorrow fewer than half survive.' },
      ] },
      { prompt: 'After IV fentanyl you turn the left testicle outward. After one and a half turns the pain stops and it drops.', choices: [
        { text: 'Cancel the transfer; urology clinic this week', feedback: 'One third keep part of the twist, and it can twist again tonight.' },
        { text: 'Keep the transfer and keep him fasting', correct: true, feedback: 'Right. Surgery confirms the untwisting and fixes both sides. Tell the surgeon the time of onset, the turns and the time of relief.' },
        { text: 'Observe for 6 hours, then discharge', feedback: 'Watching does not fix a bell-clapper testicle.' },
      ] },
    ] },
  { id: 'case-testicle-groin-2', topic: 'testicle-groin', title: 'Six hours, and he waited in the car', setting: 'City ED, 5 am. Mr. Tran, 41, light skin, on trazodone for sleep. Painful erection since 11 pm.', src: ['gu-priap'], takeaway: 'Over 4 hours, painful and rigid: gas, aspirate, phenylephrine, and a surgeon by the end of the first hour.',
    steps: [
      { prompt: 'The shaft is rigid and tender, the tip soft. What tells you which type it is?', choices: [
        { text: 'A blood gas from the shaft', correct: true, feedback: 'Right. A gas is quick and settles the type.' },
        { text: 'A drug screen', feedback: 'It may explain the cause later. It does not change the next hour.' },
        { text: 'An MRI of the pelvis with contrast', feedback: 'Too slow. The tissue is starving.' },
      ] },
      { prompt: 'Read the gas.', data: data([['pH', '7.02', 'low'], ['pO2', '14 mmHg', 'low'], ['pCO2', '88 mmHg', 'high'], ['BP', '142/84'], ['HR', '92']]), choices: [
        { text: 'High flow: it can wait for clinic', feedback: 'High-flow blood looks arterial. This blood has been trapped for hours.' },
        { text: 'Low flow: treat now', correct: true, feedback: 'Right. All three values are past the limits: pO2 under 30, pCO2 over 60, pH under 7.25.' },
        { text: 'Normal venous blood', feedback: 'Mixed venous blood has a pH near 7.35 and a pO2 near 40.' },
      ] },
      { prompt: 'Block done, 40 mL of dark blood aspirated. The erection returns. Next?', choices: [
        { text: 'Epinephrine 1 mg into the shaft', feedback: 'That is an arrest dose. It can cause a dangerous pressure surge.' },
        { text: 'Oral pseudoephedrine, a warm bath and a recheck', feedback: 'Not a treatment for a 6-hour ischemic priapism.' },
        { text: 'Phenylephrine 200 mcg in 1 mL, on a monitor', correct: true, feedback: 'Right. 100 to 500 mcg per dose, at least 5 minutes apart, with pressure and pulse after each one.' },
      ] },
      { prompt: 'After an hour of doses and aspiration it is still rigid. Pressure 168/98.', data: data([['BP', '168/98', 'high'], ['HR', '58', 'low']]), choices: [
        { text: 'Double the phenylephrine', feedback: 'The pressure is up and the pulse down: the drug is reaching the body. Stop it.' },
        { text: 'Stop the drug and hand over for a shunt', correct: true, feedback: 'Right. An hour without success is the guideline’s point to move to surgery. Tell him about the risk to later erections.' },
        { text: 'Send him home to return if it lasts till evening', feedback: 'Every hour adds scar tissue.' },
      ] },
    ] },
];

/* ───────────── early-pregnancy ───────────── */
const early: Topic = {
  id: 'early-pregnancy', name: 'Bleeding or pain in early pregnancy', short: 'Early preg.', pillar: 'belly', hue: 330, icon: 'ScanSearch',
  oneLiner: 'Find the pregnancy. If you cannot find it, it stays an ectopic on follow-up until proven otherwise.',
  bigIdeas: [
    'Every patient who could be pregnant and has pain, bleeding, a faint or shock gets a pregnancy test in the first minutes.',
    'The scan asks one question: is there a yolk sac or an embryo inside the uterus? Yes nearly ends the search for an ectopic.',
    'No hCG level is too low for a scan, and no level rules an ectopic in or out.',
    'Positive test, shock and free fluid: operating room and blood, not radiology.',
    'Half of ectopic pregnancies have no risk factor.',
    'One hCG value tells little. Two values 48 hours apart tell a trend, and a normal trend still does not show the place.',
  ],
  tools: ['early-scan', 'hcg-48', 'pregnant-shock'],
  facts: [
    F('The words', '- hCG: the pregnancy hormone made by the placental tissue, in mIU/mL (same as IU/L).\n- Ectopic pregnancy: one growing outside the uterine cavity, mostly in a tube.\n- Pregnancy of unknown location: positive test, nothing seen inside or outside. A holding label, not a diagnosis.\n- Heterotopic: one inside and one outside at the same time.\n- Gestational sac, yolk sac, embryo: the order in which a normal pregnancy appears.\n- Early pregnancy loss: the 2024 radiology term for miscarriage and “failed” pregnancy.\n- Complete, incomplete: tissue passed, or part of it left. Threatened: bleeding with a pregnancy that still has cardiac activity.', ['words', 'bleed', 'pb191']),
    F('How often', 'Ectopic pregnancy is about 2% of all pregnancies but up to 13% to 18% of ED patients with first trimester pain or bleeding.\n- Risk: an earlier ectopic (about 10% recur), tubal surgery or infection, fertility treatment, smoking, and a pregnancy despite an IUD or tubal ligation.\n- Half of all patients have none of these.\nTest teenagers too, and test patients who use contraception.', ['acep', 'pb191', 'test']),
    F('What counts as a pregnancy inside', '- Yolk sac or embryo in the uterine cavity: yes.\n- A round sac with a bright rim but no yolk sac: probable. Repeat the scan; do not start methotrexate.\n- Fluid in the middle of the cavity: not a pregnancy sign.\nOrder of appearance after the last period: sac at 4 to 5 weeks, yolk sac 5.5, embryo 6, cardiac activity 6.5.\nMeasure the muscle around the sac: a pregnancy that sits at the edge with a thin or missing mantle may be in the wrong place.', ['words', 'bleed']),
    F('Ultrasound first, at any hCG', 'ACEP: do or get a pelvic ultrasound in every pregnant patient with symptoms, whatever the hCG. Ectopics have shown up from 85 to 26,000 mIU/mL.\n- Do not use hCG to exclude an ectopic when the scan is unclear.\n- The old “discriminatory zone” of 1,500 to 2,000 is retired: 99% of normal sacs were visible only from 3,510. ACOG sets any such level as high as 3,500.\n- An empty uterus at 2,000 may still be a wanted normal pregnancy, or twins.', ['acep', 'zone', 'pb191'], { updated: 'Corrected' }),
    F('hCG over 48 hours', 'The slowest 1% of normal pregnancies rise by at least:\n- 49% when the first value is under 1,500\n- 40% at 1,500 to 3,000\n- 33% over 3,000\nBelow that line the pregnancy is probably abnormal: an ectopic or a loss. Above it, an ectopic is less likely but possible.\nA falling value is a resolving pregnancy only if it falls fast enough: at least 35% in 2 days from 250, 42% from 1,000, 50% from 5,000 (slowest 5%). An ectopic can fall, plateau or rise, and can rupture while it falls.', ['rise', 'fall']),
    F('Unstable: the straight path', 'Shock and a positive test. Do these together, in the room:\n- two large IVs, O-negative blood or massive transfusion, crossmatch\n- probe on the right upper belly: a black stripe between liver and kidney is blood\n- gynecology and the operating room by phone now\nHeart rate may stay under 100 with blood in the belly. Shoulder tip pain is blood under the diaphragm. No methotrexate, no hCG wait, no trip to radiology. Blood rules: [[bleeding]].', ['pb191', 'acep']),
    F('Stable ectopic: who can have methotrexate', 'Gynecology decides; the ED checks the bars.\n- Never: unstable, ruptured, strong pain, a pregnancy inside, breastfeeding, liver, kidney, marrow or active lung disease, active ulcer, weak immune system, cannot come back.\n- Weak candidates: cardiac activity, mass over 4 cm, high hCG. Failure is 14.3% or more above 5,000 against 3.7% below.\n- Dose: 50 mg/m² IM once; hCG on days 4 and 7. A fall under 15% between them means another dose or surgery.\n- Advice: no folic acid, no NSAID, no alcohol; pain on days 2 to 3 is common, but any strong pain is a rupture until scanned.', ['pb191', 'acep']),
    F('Pregnancy of unknown location, stable', 'Nobody leaves without a plan.\n- Gynecology is told and agrees.\n- Repeat hCG in 48 hours in the same laboratory, with a name, a place and a time.\n- Return at once for worse pain, a faint, shoulder pain, or two full pads an hour for two hours.\n- Write “ectopic not excluded” in the discharge papers.\nIf the patient cannot return or lives far away, admit or transfer.', ['acep', 'mifelabel']),
    F('Loss: when it is certain', 'By transvaginal scan:\n- embryo of 7 mm or more without cardiac activity\n- mean sac diameter 25 mm or more without an embryo\n- no embryo with cardiac activity 14 days after a sac without yolk sac, or 11 days after a sac with one\nLess than this is “possible”: repeat in 7 to 10 days. A wanted pregnancy has been ended by a measurement of one day.', ['bleed', 'words']),
    F('Loss: care', '- Heavy bleeding or shock: speculum, remove tissue at the cervix, gynecology for suction. Tissue in the cervix can itself slow the pulse and drop the pressure.\n- Stable: three ways, the patient chooses. Wait; mifepristone 200 mg by mouth, then misoprostol 800 mcg in the vagina a day later (84% complete after one round, 67% without mifepristone); or suction.\n- Infection: fever and a tender uterus need antibiotics and emptying at once.\nUse plain words, say that nothing they did caused it, and offer a private room.', ['prefair', 'bleed']),
    F('Rh immune globulin', 'Before 12 weeks, ACOG (2024) and ASRM (2026) no longer advise routine Rh testing or immune globulin for a loss or abortion. It may be given if the patient wants it.\nFrom 12 weeks 0 days: test, and give it to Rh-negative patients as before.\nACEP’s older text asked for 50 mcg in every first-trimester loss; NICE gives it only after surgical treatment of an ectopic or a miscarriage. Know what your hospital follows.', ['rh', 'acep'], { varies: true, updated: 'Updated 2024' }),
    F('IVF: two pregnancies at once', 'Heterotopic pregnancy is rare after natural conception (1 in 4,000 to 30,000) and up to 1 in 100 after IVF. So after fertility treatment a pregnancy inside does not end the search. Look at both sides and behind the uterus, and call gynecology for pain. The ACEP policy leaves these patients out of its rules for this reason.', ['pb191', 'acep']),
    F('Vomiting that does not stop', 'Hyperemesis: symptoms start before 16 weeks, the patient cannot eat or drink normally and daily life stops. Rate it with PUQE-24: up to 6 mild, 7 to 12 moderate, 13 to 15 severe. Urine ketones do not measure dehydration.\n- Saline with potassium by the blood result.\n- Thiamine 100 mg BEFORE any dextrose, to prevent Wernicke encephalopathy.\n- Doxylamine-pyridoxine 10/10 mg, or an antihistamine or phenothiazine first; metoclopramide 10 mg every 8 hours or ondansetron 4 mg every 8 hours next.\nOndansetron in the first 12 weeks: 14 clefts per 10,000 births against 11. Scan for twins or a molar pregnancy if none has been done.', ['puqe', 'hyper', 'ondan']),
    F('Teenagers and consent in Florida', 'Florida law (743.065) lets an unwed pregnant minor consent to medical or surgical care related to her pregnancy as an adult would; it does not change the state’s separate abortion law (chapter 390). An emergency needs no one’s signature. See the patient alone, ask about safety at home and about the partner, and follow [[child-protection]] when the answers call for a report.', ['florida'], { varies: true }),
  ],
  traps: [
    '“The hCG is only 400, no need to scan.”',
    '“A normal rise, so it is not an ectopic.”',
    'Calling fluid in the cavity a gestational sac.',
    'Sending a patient with a pulse of 88 and shoulder pain to radiology.',
    'A teenager with belly pain and a CT order, but no pregnancy test.',
    'Dextrose before thiamine after weeks of vomiting.',
  ],
};
const earlyQ: Question[] = [
  Q('early-pregnancy', 1, 'A 24-year-old has cramping, light bleeding, normal vital signs and an hCG of 620 mIU/mL. When should she have an ultrasound?', ['When hCG passes 1,500', 'When hCG passes 3,500', 'Now, at this level', 'Only if a second hCG rises slowly'], 2, 'ACEP asks for a pelvic ultrasound at any hCG when a pregnant patient has symptoms, since ectopics present at almost any level. Waiting for a threshold has delayed diagnosis until rupture. The second hCG helps only after an unclear scan.', ['acep']),
  Q('early-pregnancy', 2, 'hCG is 1,000 on Monday and 1,560 on Wednesday, 48 hours apart. The uterus is empty. What does the rise mean?', ['Above the minimum of 49%, location still unknown', 'Normal rise, ectopic excluded', 'Below the minimum of 66%, so give methotrexate today', 'It must double, so it is a loss'], 0, 'The rise is 56%, over the 49% floor for a start under 1,500. A rise above the floor makes a normal pregnancy possible and does not show where it is. The old doubling rule calls some normal pregnancies abnormal.', ['rise', 'pb191']),
  Q('early-pregnancy', 3, 'A 31-year-old faints at work. Pulse 96, pressure 84/48, test positive. Your probe shows black fluid between liver and kidney. What is the next move?', ['Quantitative hCG, then a formal scan in radiology', 'Operating room with blood running', 'CT with contrast', 'Methotrexate 50 mg/m² IM'], 1, 'Shock, a positive test and free fluid mean a ruptured ectopic. Surgery stops the bleeding, and blood buys the minutes. A pulse under 100 does not argue against it. Methotrexate is barred in rupture and instability.', ['pb191', 'acep']),
  Q('early-pregnancy', 4, 'A patient 7 weeks pregnant after IVF has new right-sided pain. Your scan shows an embryo with cardiac activity in the uterus and fluid behind it. What is true?', ['The pregnancy inside excludes an ectopic', 'Fluid is always normal at 7 weeks', 'Pain at 7 weeks is most often round ligament pain', 'A second pregnancy in the tube is possible'], 3, 'After IVF up to 1 in 100 pregnancies are heterotopic, against 1 in 4,000 to 30,000 naturally. A pregnancy inside therefore does not close the case. Free fluid with pain needs gynecology now.', ['pb191']),
  Q('early-pregnancy', 5, 'A transvaginal scan shows an embryo of 5 mm without cardiac activity. The patient is stable and hopes to keep the pregnancy. What do you say?', ['The pregnancy has ended', 'It is ectopic', 'Repeat the scan in 7 to 10 days', 'Take misoprostol tonight, as the loss is certain'], 2, 'Loss is certain only from 7 mm without cardiac activity. At 5 mm it is possible, not proven, so a repeat scan decides. Medicine tonight could end a normal early pregnancy.', ['bleed']),
  Q('early-pregnancy', 6, 'A patient who is Rh negative has a complete loss at 8 weeks. Under current ACOG and ASRM advice, what about Rh immune globulin?', ['Not routine before 12 weeks', '300 mcg within 72 hours is required', '50 mcg is required', 'Only if the father is Rh positive'], 0, 'ACOG in 2024 and ASRM in 2026 stopped routine testing and treatment before 12 weeks 0 days, though it may be offered on request. The 50 mcg dose in every loss is from the older ACEP text. From 12 weeks the usual practice stands.', ['rh', 'acep']),
  Q('early-pregnancy', 7, 'A 26-year-old at 10 weeks has vomited for 3 weeks and lost 6 kg. She is slightly confused and her gait is unsteady. What goes in first?', ['Dextrose 5% with saline', 'Ondansetron 8 mg', 'Lorazepam 1 mg', 'Thiamine 100 mg IV'], 3, 'Confusion and an unsteady gait after weeks of vomiting are Wernicke encephalopathy, and dextrose before thiamine can worsen it. The full triad of eye signs, gait and confusion is present in only 60%. Antiemetics follow.', ['hyper']),
];
const earlyC = C('early-pregnancy', [
  ['Pregnancy of unknown location', 'Positive test, no pregnancy seen inside or outside the uterus. A label for follow-up, not a diagnosis.'],
  ['Scan proof of a pregnancy in the uterus', 'A yolk sac or an embryo in the cavity.'],
  ['Minimum hCG rise in 48 hours', '49% under 1,500; 40% at 1,500 to 3,000; 33% over 3,000.'],
  ['hCG level that excludes an ectopic', 'None. Ectopics have been found from 85 to 26,000 mIU/mL.'],
  ['Ectopic share of ED patients with early pain or bleeding', 'Up to 13% to 18%, against 2% of all pregnancies.'],
  ['Methotrexate, single dose', '50 mg/m² IM; hCG days 4 and 7; the fall between them must reach 15%.'],
  ['Certain early pregnancy loss: two sizes', 'Embryo 7 mm or more without cardiac activity; mean sac 25 mm or more without embryo.'],
  ['Rh immune globulin for a loss', 'Not routine before 12 weeks 0 days (ACOG 2024, ASRM 2026).'],
  ['Heterotopic pregnancy', 'One inside and one outside. Up to 1 in 100 after IVF.'],
  ['Hyperemesis: before dextrose', 'Thiamine 100 mg.'],
]);
const earlyCases: CaseFile[] = [
  { id: 'case-early-pregnancy-1', topic: 'early-pregnancy', title: 'Seventeen and “just cramps”', setting: 'Pediatric ED, Florida, 4 pm. Camila, 17, light brown skin, came with her aunt. Lower belly pain since last night.', src: ['gu-test', 'gu-acep', 'gu-pb191', 'gu-florida', 'gu-rise'], takeaway: 'Ask alone, test early, scan at any hCG, and never send an unknown location home without a time and a place for the second hCG.',
    steps: [
      { prompt: 'In front of her aunt she says she has never had sex. Next?', data: data([['HR', '94'], ['BP', '112/68'], ['Temp', '37.0 °C (98.6 °F)'], ['Pain', '5 of 10']]), choices: [
        { text: 'Believe the answer and order a CT', feedback: 'She answered in front of family. The test costs nothing and comes before any radiation.' },
        { text: 'See her alone and explain that everyone gets the test', correct: true, feedback: 'Right. Alone, she says her period is two weeks late. The urine test is positive.' },
        { text: 'Ask the aunt for permission to run a pregnancy test', feedback: 'The question itself could break her privacy.' },
      ] },
      { prompt: 'She asks whether you need her mother’s signature for the scan and the blood test.', choices: [
        { text: 'Yes, a parent must sign because she is under 18', feedback: 'Florida law makes an exception for care related to pregnancy.' },
        { text: 'No. She may consent to care for her pregnancy', correct: true, feedback: 'Right. Section 743.065 treats her consent as an adult’s for this care. Ask who she wants to tell, and whether she is safe.' },
        { text: 'Only a judge can decide', feedback: 'Not for a scan, a blood test or emergency treatment.' },
      ] },
      { prompt: 'Transvaginal scan: empty uterus, normal ovaries seen, no free fluid. hCG 1,240.', data: data([['hCG', '1,240 mIU/mL'], ['Hemoglobin', '12.6 g/dL'], ['HR', '88']]), choices: [
        { text: 'Too low to see anything, so reassure her', feedback: 'It may be too early, or it may be ectopic. The level cannot tell you.' },
        { text: 'Treat as ectopic with methotrexate now', feedback: 'She may have a normal pregnancy of 5 weeks. Methotrexate would end it.' },
        { text: 'Unknown location: gynecology and a second hCG in 48 hours', correct: true, feedback: 'Right. Give the appointment, the return signs, and a way to reach her privately.' },
      ] },
      { prompt: 'After 48 hours: hCG 1,520, more pain on the left, pulse 92.', data: data([['hCG', '1,520 mIU/mL'], ['Rise', '23%', 'low'], ['Pain', 'worse', 'high']]), choices: [
        { text: 'Rising, so repeat in another 48 hours', feedback: 'A rise of 23% is under the 49% floor, and she has more pain.' },
        { text: 'New scan and gynecology today', correct: true, feedback: 'Right. The scan now shows a 2 cm ring beside the left ovary. She is stable, so gynecology offers methotrexate or surgery.' },
        { text: 'Certain miscarriage: discharge', feedback: 'A slow rise fits both a loss and an ectopic. Only finding it tells which.' },
      ] },
    ] },
  { id: 'case-early-pregnancy-2', topic: 'early-pregnancy', title: 'The normal pulse', setting: 'Community ED at night. Mrs. Adeyemi, 33, 62 kg, dark brown skin. Fainted in the bathroom, now awake. Left shoulder hurts.', src: ['gu-pb191', 'gu-acep', 'gu-rh'], takeaway: 'Shoulder pain and a faint in a patient of childbearing age: test, probe, blood, operating room. A calm pulse proves nothing.',
    steps: [
      { prompt: 'She looks tired and grey around the lips; her palms are pale. What do you want within two minutes?', data: data([['HR', '82'], ['BP', '88/50', 'low'], ['SpO2', '98%'], ['Skin', 'cool, palms pale', 'low']]), choices: [
        { text: 'ECG, troponin, a chest film and a head CT for the faint', feedback: 'An ECG is fine, but it is not the first question in this patient.' },
        { text: 'Pregnancy test, a probe on the belly, two IV lines', correct: true, feedback: 'Right. If she cannot pass urine, send blood for hCG and scan without waiting.' },
        { text: 'Orthostatic blood pressures', feedback: 'She is already hypotensive lying down. Do not stand her up.' },
      ] },
      { prompt: 'Test positive. Black stripe between liver and kidney. The pulse is still 82.', choices: [
        { text: 'Pulse normal, so there is time for a formal scan', feedback: 'Blood in the belly can keep the pulse slow. Pressure, skin and the probe say shock.' },
        { text: 'Call gynecology and the operating room, start blood', correct: true, feedback: 'Right. O-negative blood now, crossmatched when it comes. Keep her warm, watch calcium.' },
        { text: 'Two liters of saline and recheck', feedback: 'Saline thins what clotting she has left. She needs blood and a clamp.' },
      ] },
      { prompt: 'The surgeon asks for the quantitative hCG before coming.', choices: [
        { text: 'Hold the case until the lab calls', feedback: 'It takes 40 minutes and changes nothing.' },
        { text: '“The test is positive, she is in shock and her belly is full of blood”', correct: true, feedback: 'Right. Those three facts are the indication. Send the tube, but do not wait for it.' },
        { text: 'Send her to radiology to fill the time', feedback: 'The least safe place in the hospital for her.' },
      ] },
      { prompt: 'She is Rh negative, about 7 weeks. The student asks about immune globulin.', choices: [
        { text: 'It must run before surgery', feedback: 'Nothing delays the surgery, least of all this.' },
        { text: 'Ask gynecology afterwards; before 12 weeks routine use has ended', correct: true, feedback: 'Right. The 2024 and 2026 statements address loss and abortion before 12 weeks. A ruptured ectopic is gynecology’s decision, after the bleeding stops.' },
        { text: 'Rh type never matters', feedback: 'It decides which blood she receives, and it matters from 12 weeks on.' },
      ] },
    ] },
];

/* ───────────── late-pregnancy ───────────── */
const late: Topic = {
  id: 'late-pregnancy', name: 'Late pregnancy and after birth', short: 'Late preg.', pillar: 'belly', hue: 345, icon: 'HeartPulse',
  oneLiner: 'Pressure of 160 or 110, bleeding, a seizure, or a head at the door: four clocks that start in the ED.',
  bigIdeas: [
    'Ask every woman of childbearing age two questions at triage: are you pregnant, and were you pregnant in the last 6 weeks?',
    'A pressure of 160 systolic or 110 diastolic that lasts 15 minutes needs a drug within 30 to 60 minutes, before and after birth.',
    'Magnesium prevents and treats seizures. It does not treat the pressure.',
    'Bleeding after 20 weeks: hands off the cervix until a scan shows where the placenta lies.',
    'The best care for the fetus is a treated mother. Lift the uterus off her great veins and treat her as any other patient.',
    'After a birth in the ED look at both: a dry warm baby that breathes, and a uterus that is hard.',
  ],
  tools: ['pressure-60', 'severe-features', 'ed-birth', 'ob-bleed'],
  facts: [
    F('The words', '- Preeclampsia: new high pressure after 20 weeks with protein in the urine or organ damage.\n- Eclampsia: seizures in that setting, with no other cause.\n- HELLP: hemolysis, elevated liver enzymes, low platelets.\n- Previa: the placenta covers the cervix. Abruption: it peels off before birth.\n- Vasa previa: fetal vessels cross the cervix unprotected; a small bleed can kill the fetus.\n- Atony: a uterus that does not contract after birth.\n- Postpartum: the time after birth. Preeclampsia can first appear in it, mostly in the first week, up to 6 weeks.', ['pb222', 'previa', 'abrupt']),
    F('Preeclampsia: the criteria', 'Pressure 140 systolic or 90 diastolic or more, twice, at least 4 hours apart, after 20 weeks, in a patient with normal pressure before. At 160 or 110, confirm within minutes, not hours.\nPlus ONE of:\n- protein: 300 mg in 24 hours, or a protein/creatinine ratio of 0.3; dipstick 2+ only when nothing else is available\n- any severe feature from the next card\nProtein is not required when an organ is failing.', ['pb222', 'hdp24'], { updated: 'Corrected' }),
    F('Severe features', '- Pressure 160 or 110 or more\n- Platelets under 100,000/µL\n- Creatinine over 1.1 mg/dL (97 µmol/L) or doubled\n- AST or ALT over twice the upper limit, or strong lasting pain under the right ribs or in the epigastrium\n- Fluid in the lungs\n- New headache that medicine does not relieve and nothing else explains\n- Visual disturbance\nHELLP by ACOG: LDH 600 U/L or more, AST and ALT over twice the limit, platelets under 100,000. About 30% begins after birth, and up to 15% have neither high pressure nor protein. Right-sided upper pain in late pregnancy is not “just the gallbladder”.', ['pb222']),
    F('160 over 110: the hour', 'Repeat at 15 minutes with the right cuff, sitting. Still there: give a drug at once, within 30 to 60 minutes at the latest.\n- Labetalol IV 20 mg, then 40, then 80, every 10 minutes (total up to 300 mg). Not in asthma, slow heart, heart block or failing heart.\n- Hydralazine IV 5 mg, then 5 to 10 mg every 20 minutes (total up to 20 mg).\n- Nifedipine immediate release by mouth 10 mg, then 20, then 20, every 20 minutes. No IV needed.\nAim under 160/110, not at a normal pressure: a sudden fall starves the placenta. The first drug is the one you can reach fastest.', ['hdp24', 'pb222']),
    F('Magnesium', '- With severe features or a seizure: 4 to 6 g IV over 20 to 30 minutes, then 1 to 2 g per hour.\n- No IV: 10 g IM, 5 g in each buttock.\n- Creatinine 1.0 to 1.5 mg/dL or little urine: full load, then 1 g per hour.\n- Watch knee reflexes, breathing rate and urine. Reflexes go above 9 mg/dL, breathing above 12.\n- Too much: stop it, support breathing, give IV calcium.\n- Never in myasthenia gravis.\nIn 10,141 women it cut eclampsia from 1.9% to 0.8%. After a seizure, 13.2% had another on magnesium against 27.9% on diazepam. UK: 4 g over 5 to 15 minutes, then 1 g per hour.', ['pb222', 'magpie', 'ectrial', 'nice133'], { varies: true }),
    F('A seizure after 20 weeks or after birth', 'Eclampsia until shown otherwise. Turn her on her left side, oxygen, glucose, magnesium at once, then the pressure. A second 2 g if it happens again; then the usual drugs in [[seizure]].\n20% to 38% have no classic warning signs.\nCT or MRI of the head: focal signs, no response to magnesium, or first seizure more than 48 to 72 hours after birth. Look for a bleed, a clotted vein or a stretched artery wall.\nEpilepsy in pregnancy exists: ask, but give magnesium while you ask.', ['pb222', 'ectrial']),
    F('Headache after birth', 'Up to 4 in 10 have one. In one hospital series: tension 39%, preeclampsia 24%, dural puncture 16%, migraine 11%, bleeding or a vessel problem 10%.\n- Take the pressure first.\n- Worse upright, better flat within 15 minutes, 1 to 4 days after an epidural: puncture headache.\n- Thunderclap, focal, seizure, or worse lying down: scan with the vessels, see [[headache]].\nAcetaminophen first. Ibuprofen is allowed after birth, with preeclampsia too.', ['pphead', 'pb222']),
    F('Bleeding after 20 weeks', '- Two IVs, blood, crossmatch, Rh type, clotting with fibrinogen, fetal monitor, obstetrics.\n- NO finger in the cervix until a scan shows the placenta. Transvaginal scan and a gentle speculum are safe.\n- Previa: painless, bright, often in waves.\n- Abruption: pain, a hard uterus, fetal distress. The blood may stay hidden, and ultrasound finds only 24% of cases. A normal scan does not exclude it.\n- Uterine rupture: old cesarean scar, sudden pain, shock, fetal parts easy to feel.\n- Vasa previa: small bleed as the waters break and the fetal heart crashes.\nA fibrinogen of 200 mg/dL is low here: normal at term is 400 to 600.', ['previa', 'abrupt', 'trauma']),
    F('Trauma past 20 weeks', 'Treat the mother by [[trauma-survey]].\n- Uterus at the navel or higher: push it left by hand or tilt the board 25 to 30 degrees.\n- Her pressure stays normal until much blood is lost; the fetus shows distress first.\n- Do every film and CT she needs.\n- Monitor the fetus and contractions for at least 4 hours after even a minor blow; 24 hours if there are 6 contractions or more in those 4 hours, pain, bleeding or a serious injury.\n- Rh negative: immune globulin, with a test for the amount of fetal blood.\n- Ask alone about violence at home.', ['trauma']),
    F('A birth in the ED', '- Head crowning: stay. Call obstetrics and a newborn team, warm the room, open the kit. One hand slows the head, the other supports below.\n- Cord round the neck: slip it over.\n- Shoulders stuck: legs hard back against her belly (McRoberts), a helper pushes above the pubic bone, never on top of the uterus. McRoberts alone frees up to 42%; the first maneuvers free 95% within 4 minutes.\n- Baby on her skin, dried, covered. Clamp the cord after 60 seconds or more if the baby breathes.\n- Oxytocin 10 units IM to the mother. Placenta: steady gentle pull only when it separates.\n- Note both times.', ['shoulder', 'nrp', 'who']),
    F('The first minute of the newborn', 'Term, good tone, breathing or crying: skin to skin. Anything else: warmth, dry, open the airway, stimulate.\n- Gasping, not breathing, or heart rate under 100: mask breaths within 60 seconds of birth, 30 to 60 per minute, 20 to 30 cm H2O, room air from 35 weeks.\n- The chest does not move: correct mask, head, mouth, pressure. This step saves most.\n- Heart rate under 60 after 30 seconds of breaths that move the chest: compressions 3 to 1, with 100% oxygen.\n- Still under 60 after 60 seconds: epinephrine 0.01 to 0.03 mg/kg IV.\nKeep 36.5 to 37.5 °C (97.7 to 99.5 °F). Preterm: plastic wrap and a hat.', ['nrp'], { updated: 'Updated 2025' }),
    F('Bleeding after birth', 'Weigh the pads. WHO 2025: act at 300 mL with a pulse over 100, shock index over 1 or pressure under 100/60, or at 500 mL. The US definition is 1,000 mL or signs of blood loss within 24 hours.\nAll of these within 15 minutes:\n- rub the uterus until hard, empty the bladder\n- oxytocin 10 units IV over 1 to 2 minutes, then 10 to 20 units over 4 hours\n- tranexamic acid 1 g IV over 10 minutes, within 3 hours of birth; again if bleeding after 30 minutes\n- look for tears, count the placenta, think of clotting\nNext: methylergonovine 0.2 mg IM (not with high pressure), or carboprost 250 mcg IM every 15 to 90 minutes (not in asthma, up to 2 mg). Then a balloon or suction device, blood, operating room.', ['who', 'pphafp', 'woman', 'methergine', 'carbo', 'txch'], { updated: 'Updated 2025', varies: true }),
    F('Cardiac arrest: birth by 5 minutes', 'Usual compressions, usual shocks, usual drugs, plus:\n- A helper pushes the uterus to her left when the top is at the navel or higher.\n- IV above the diaphragm.\n- Magnesium running: stop it, give calcium.\n- Call obstetrics and a newborn team in the first minute. No pulse: open where she lies, so that birth is complete by 5 minutes. This is done for her circulation, whatever the fetal heart shows.\nThe rest is in [[cardiac-arrest]].', ['arrest', 'trauma']),
    F('Look elsewhere', '- Pregnancy raises the risk of a clot in the lung; Cardio Master covers the work-up.\n- Fever after birth: uterus, breast, wound, urine. A sick patient gets [[sepsis]] care at once.\n- Low mood, fear of harming the baby, or confusion after birth is an emergency too: see [[agitation-capacity]].\n- Delivery timing, long treatment and placenta details: OBGYN Master.', ['pb222', 'who']),
  ],
  traps: [
    'A headache and 168/104 six days after birth, treated as migraine.',
    'Waiting 4 hours for the second pressure when the first was 170/115.',
    'Magnesium alone for a pressure of 180.',
    'A finger in the cervix to “check the bleeding”.',
    'A normal ultrasound used to exclude abruption.',
    'Methylergonovine in a patient with preeclampsia; carboprost in asthma.',
  ],
};
const lateQ: Question[] = [
  Q('late-pregnancy', 1, 'Nine days after birth a 34-year-old has a headache. Pressure is 172/112, and 168/110 after 15 minutes. What do you do?', ['Ibuprofen and a clinic visit tomorrow', 'Drug for the pressure now, and magnesium', 'CT of the head before any drug', 'Lisinopril 10 mg by mouth and discharge home'], 1, 'Severe pressure that lasts 15 minutes is treated within 30 to 60 minutes after birth just as before it, and a new headache makes it a severe feature, so magnesium goes in too. CT follows for focal signs, no response or a late seizure. A pill for later does nothing in the hour that matters.', ['hdp24', 'pb222']),
  Q('late-pregnancy', 2, 'A 29-year-old with asthma at 35 weeks has 176/114 twice. The IV has just failed. Which drug first?', ['Labetalol 200 mg by mouth', 'Labetalol 20 mg IM', 'Methyldopa 500 mg by mouth', 'Nifedipine immediate release 10 mg by mouth'], 3, 'Immediate-release nifedipine works by mouth, needs no line and is safe in asthma. Labetalol is avoided in asthma. Methyldopa is too slow for an emergency.', ['pb222', 'hdp24']),
  Q('late-pregnancy', 3, 'At 33 weeks a woman has painless bright bleeding, 200 mL, and is stable. She has had no scan. What is forbidden for now?', ['Digital examination of the cervix', 'Transvaginal ultrasound', 'A gentle speculum look', 'Fetal monitoring'], 0, 'A finger can tear a placenta that covers the cervix and cause a flood. The vaginal probe stays away from the canal and is safe, as is a gentle speculum look. Monitoring is needed.', ['previa']),
  Q('late-pregnancy', 4, 'A driver at 30 weeks has belly pain after a 25 mph crash. The uterus is hard, there is no vaginal blood, and the ultrasound is normal. What is right?', ['Abruption is excluded by the scan', 'Discharge after one hour of normal monitoring', 'Abruption is still likely; keep monitoring', 'MRI before calling obstetrics'], 2, 'Ultrasound finds only 24% of abruptions, and the blood may stay behind the placenta. A hard painful uterus after a blow is the sign. At least 4 hours of monitoring is the rule for anyone past 20 weeks, longer with contractions or pain.', ['trauma', 'abrupt']),
  Q('late-pregnancy', 5, 'Eight minutes after a birth in your ED the pads weigh 550 mL more than dry. Pulse 112, pressure 104/62, uterus soft. What do you give now?', ['Oxytocin and tranexamic acid', 'Methylergonovine only', 'Nothing until 1,000 mL', 'Oxytocin 20 units as a fast push'], 0, 'She passed the WHO trigger, so massage, oxytocin given slowly, tranexamic acid, fluids and a search for tears all start within 15 minutes. Waiting for 1,000 mL costs time. A rapid oxytocin push can drop the pressure.', ['who', 'woman']),
  Q('late-pregnancy', 6, 'A term baby born in the waiting room is limp and does not breathe after drying. Heart rate is 70. What next?', ['Compressions 3 to 1', 'Epinephrine 0.02 mg/kg', 'Suction and wait another minute', 'Mask breaths with room air'], 3, 'Under 100 and not breathing calls for mask breaths within 60 seconds of birth, starting with 21% oxygen at term. Compressions start under 60, and only after 30 seconds of breaths that move the chest. Epinephrine comes after both.', ['nrp']),
  Q('late-pregnancy', 7, 'A woman at 32 weeks loses her pulse in the resuscitation room. After 4 minutes of good CPR there is no pulse. What now?', ['Move her to the operating room for cesarean', 'Open the uterus here, birth by 5 minutes', 'Check the fetal heart to decide', 'Tilt her 90 degrees left'], 1, 'Emptying the uterus frees her great veins and lets compressions work; it is done on the spot for the mother. Moving wastes the minutes, and the fetal heart does not change the indication. Full side tilt ruins compressions: a helper pushes the uterus left.', ['arrest', 'trauma']),
];
const lateC = C('late-pregnancy', [
  ['Severe-range pressure in pregnancy', '160 systolic or 110 diastolic or more. If it lasts 15 minutes, treat within 30 to 60 minutes.'],
  ['Labetalol steps', '20, 40, 80 mg IV, 10 minutes apart. Up to 300 mg. Not in asthma, heart block or a failing heart.'],
  ['Nifedipine steps', 'Immediate release by mouth: 10, 20, 20 mg, 20 minutes apart.'],
  ['Hydralazine steps', '5 mg IV, then 5 to 10 mg every 20 minutes. Up to 20 mg.'],
  ['Magnesium load', '4 to 6 g IV over 20 to 30 minutes, then 1 to 2 g/hour. No IV: 5 g IM in each buttock.'],
  ['HELLP numbers', 'LDH 600 U/L or more, AST and ALT over twice the limit, platelets under 100,000.'],
  ['First magnesium warning sign', 'Lost knee reflexes, above about 9 mg/dL. Then breathing slows, above 12.'],
  ['Previa or abruption?', 'Previa: painless, visible blood, soft uterus. Abruption: pain, hard uterus, blood may be hidden.'],
  ['Tranexamic acid after birth', '1 g IV over 10 minutes, within 3 hours of birth. Repeat once after 30 minutes if still bleeding.'],
  ['Newborn heart rate limits', 'Under 100: breaths. Under 60 after 30 seconds of good breaths: compressions 3 to 1.'],
]);
const lateCases: CaseFile[] = [
  { id: 'case-late-pregnancy-1', topic: 'late-pregnancy', title: 'Six days after the birth', setting: 'General ED triage, noon. Mrs. Haddad, 38, olive skin. “Bad headache.” The triage note says migraine.', src: ['gu-pb222', 'gu-hdp24', 'gu-pphead', 'gu-magpie'], takeaway: 'Ask about birth in the last 6 weeks. 160/110 for 15 minutes starts a one-hour clock, with a pressure drug and magnesium.',
    steps: [
      { prompt: 'Which question changes everything?', data: data([['BP', '174/108', 'high'], ['HR', '84'], ['SpO2', '98%'], ['Pain', '8 of 10', 'high']]), choices: [
        { text: '“Were you pregnant in the last 6 weeks?”', correct: true, feedback: 'Right. She gave birth six days ago, with normal pressures all through pregnancy.' },
        { text: '“Do you get flashes before your migraines?”', feedback: 'She has never had one. The pressure is the clue.' },
        { text: '“Did you take ibuprofen at home?”', feedback: 'It will not explain 174/108.' },
      ] },
      { prompt: 'What now?', choices: [
        { text: 'Second pressure in 4 hours, to confirm the diagnosis by the book', feedback: 'The 4-hour rule is for mild pressures. Severe ones are confirmed in 15 minutes.' },
        { text: 'Second pressure at 15 minutes, IV, blood tests, drug drawn up', correct: true, feedback: 'Right. 170/110 on repeat. The clock runs from the first severe value.' },
        { text: 'Quiet room, dark light, prochlorperazine', feedback: 'That treats a migraine nobody has proved.' },
      ] },
      { prompt: 'No asthma, pulse 84. You choose labetalol 20 mg IV. Ten minutes later: 166/108. Next?', data: data([['BP', '166/108', 'high'], ['HR', '76']]), choices: [
        { text: 'Labetalol 40 mg IV, and start magnesium 4 to 6 g', correct: true, feedback: 'Right. The next step after 10 minutes, and magnesium because a new severe headache with severe pressure is a severe feature.' },
        { text: 'Magnesium only, since it will bring the pressure down too', feedback: 'Magnesium protects against seizures. It does not treat the pressure.' },
        { text: 'Wait an hour before another dose', feedback: 'Strokes happen in that hour.' },
      ] },
      { prompt: 'After the third step: 148/94. Platelets 88,000, AST 210, LDH 720. What is this?', data: data([['BP', '148/94'], ['Platelets', '88,000/µL', 'low'], ['AST', '210 U/L', 'high'], ['ALT', '180 U/L', 'high'], ['LDH', '720 U/L', 'high']]), choices: [
        { text: 'Migraine with a viral hepatitis', feedback: 'All three HELLP numbers are met.' },
        { text: 'HELLP after birth; admit to obstetrics', correct: true, feedback: 'Right. About 30% begins after birth. Magnesium runs for 24 hours, and platelets are repeated since they can keep falling for a day.' },
        { text: 'Normal after birth; home with nifedipine', feedback: 'She can bleed, seize or rupture her liver. She stays.' },
      ] },
    ] },
  { id: 'case-late-pregnancy-2', topic: 'late-pregnancy', title: 'No time for the elevator', setting: 'Community ED without obstetrics, 3 am. Destiny, 16, dark brown skin. “I need to push.” She has told nobody at home.', src: ['gu-nrp', 'gu-who', 'gu-shoulder', 'gu-pphafp', 'gu-florida'], takeaway: 'Two patients, two teams: warmth and breath for the baby, a hard uterus and weighed pads for the mother.',
    steps: [
      { prompt: 'You see hair between pushes.', data: data([['HR', '108', 'high'], ['BP', '128/76'], ['Contractions', 'every 2 min']]), choices: [
        { text: 'Ambulance to the maternity hospital, 25 minutes', feedback: 'She will give birth in the ambulance.' },
        { text: 'Stay, warm the room, call for two teams and the kit', correct: true, feedback: 'Right. One team for her, one for the baby. Ask: how many babies, how far, any bleeding, any illness?' },
        { text: 'Ask her to hold on and close her legs', feedback: 'It does not stop a birth and it harms.' },
      ] },
      { prompt: 'The head is out and pulls back tightly against her. Next push: nothing moves.', choices: [
        { text: 'Pull the head down hard', feedback: 'That is how nerves of the arm tear.' },
        { text: 'Push on the top of the uterus', feedback: 'It wedges the shoulder and can rupture the uterus.' },
        { text: 'Call the time, legs back to her belly, press above the pubic bone', correct: true, feedback: 'Right. McRoberts with pressure above the bone. The shoulder comes after 50 seconds.' },
      ] },
      { prompt: 'The baby is dried on her chest: weak tone, no breaths, heart rate 80 at 40 seconds.', data: data([['HR', '80', 'low'], ['Breathing', 'none', 'low'], ['Tone', 'weak']]), choices: [
        { text: 'Clamp now, move to the warmer, mask breaths in room air', correct: true, feedback: 'Right. Not breathing overrides the 60-second cord delay. After 30 seconds the chest moves, heart rate 130, then a cry.' },
        { text: 'Keep the cord intact and wait for 60 seconds to pass', feedback: 'The delay is for babies who breathe. This one needs air within the first minute.' },
        { text: 'Compressions at once, since the heart rate is under 100', feedback: 'Only under 60, after 30 seconds of good breaths.' },
      ] },
      { prompt: 'Placenta out, complete. Pads: 620 mL. The uterus is soft and high.', data: data([['HR', '118', 'high'], ['BP', '102/60'], ['Blood loss', '620 mL', 'high']]), choices: [
        { text: 'Massage, oxytocin slowly IV, tranexamic acid 1 g, empty bladder', correct: true, feedback: 'Right. All in the first 15 minutes. Then look for tears and call for transfer with blood.' },
        { text: 'Observe: under 1,000 mL is normal', feedback: 'Over 500 mL is the WHO trigger, and her pulse is already 118.' },
        { text: 'Pack the vagina with gauze', feedback: 'It hides the blood and does not make the uterus contract.' },
      ] },
      { prompt: 'Both are stable. She begs you not to call her parents.', choices: [
        { text: 'Call them now, because she is a minor and they decide', feedback: 'Florida law lets her consent to her own pregnancy care and to care for her child. Talk with her first.' },
        { text: 'Discharge her quietly in the morning', feedback: 'She bled, and she has a newborn and no plan. She needs both teams and support.' },
        { text: 'See her alone, ask about safety, involve social work', correct: true, feedback: 'Right. Section 743.065 covers her care and her baby’s. Ask who the father is and whether anyone hurt her; a report may be required.' },
      ] },
    ] },
];

/** Moves the right answer around without touching the authoring order. */
const spread = (c: CaseFile, k: number): CaseFile => ({ ...c, steps: c.steps.map((s, i) => { const t = (i * 2 + k) % s.choices.length; return { ...s, choices: [...s.choices.slice(t), ...s.choices.slice(0, t)] }; }) });

export const DOMAIN: Domain = {
  sources,
  topics: [stone, groin, early, late],
  questions: [...stoneQ, ...groinQ, ...earlyQ, ...lateQ],
  flashcards: [...stoneC, ...groinC, ...earlyC, ...lateC],
  cases: [...stoneCases, ...groinCases, ...earlyCases, ...lateCases].map(spread),
  notConfirmed: [
    'The AAP 2026 guideline on urinary infection in children was open only as an abstract. Its culture limits, days and ultrasound advice come from two news summaries; its algorithms could not be read.',
    'The 2026 AUA stone guideline was open only as an abstract. Drainage, observation and alpha blocker advice comes from the 2016 edition.',
    'UTICalc’s formula was not in the open abstract, so the child tool uses published rates and likelihood ratios instead and says so.',
    'Where the pain sits for each stone level is standard teaching and was not checked in a study.',
    'The TWIST meta-analysis, the hours-to-survival review, the direction-of-twist series and ACOG 783 were read as abstracts.',
    'No confirmed phenylephrine dose for boys with priapism was found, so none is given.',
    'That preeclampsia can first appear up to 6 weeks after birth is standard teaching; the bulletin’s own text stresses the first days.',
    'ACOG bulletins 191 and 222 were read in hosted copies; the journal pages are closed.',
    'A slow pulse with blood in the belly and the bleeding patterns of previa and abruption are standard teaching; individual patients differ.',
  ],
};
